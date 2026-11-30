import "server-only";

import { sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "../db/client";

// Read side of the team dashboard. Every query takes the database explicitly so analytics.test.ts can run the
// exact SQL against PGlite. Results pass through zod because raw rows come back untyped (and drivers differ on
// whether integers arrive as numbers or strings). Bots are excluded everywhere except the bot count.

export const RANGE_KEYS = ["today", "7d", "30d", "all"] as const;
export type RangeKey = (typeof RANGE_KEYS)[number];

export interface Range {
  key: RangeKey;
  from: Date;
  to: Date;
  /** The period before, of the same length, for comparisons; null for "all". */
  previous: { from: Date; to: Date } | null;
  bucket: "hour" | "day";
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const IST_OFFSET = 5.5 * HOUR;

export function parseRange(value: unknown): RangeKey {
  return typeof value === "string" && (RANGE_KEYS as readonly string[]).includes(value) ? (value as RangeKey) : "7d";
}

/** "today" starts at midnight IST and compares with yesterday up to the same time. */
export function resolveRange(key: RangeKey, now: Date): Range {
  const n = now.getTime();
  switch (key) {
    case "today": {
      const from = Math.floor((n + IST_OFFSET) / DAY) * DAY - IST_OFFSET;
      return { key, from: new Date(from), to: now, previous: { from: new Date(from - DAY), to: new Date(n - DAY) }, bucket: "hour" };
    }
    case "7d":
    case "30d": {
      const span = (key === "7d" ? 7 : 30) * DAY;
      return { key, from: new Date(n - span), to: now, previous: { from: new Date(n - 2 * span), to: new Date(n - span) }, bucket: "day" };
    }
    case "all":
      return { key, from: new Date(0), to: now, previous: null, bucket: "day" };
  }
}

// ------------------------------------------------------------------------------------------ plumbing

const int = z.coerce.number().int();
const num = z.coerce.number();
const text = z.string().nullable();
/** Epoch milliseconds; timestamps are selected as float8 so both drivers return a number. */
const ms = z.coerce.number();

function rowsOf(result: unknown): unknown[] {
  if (Array.isArray(result)) return result;
  if (result && typeof result === "object" && "rows" in result && Array.isArray(result.rows)) return result.rows;
  throw new Error("Analytics query result has no rows");
}

async function select<T>(db: Db, query: SQL, row: z.ZodType<T>): Promise<T[]> {
  return z.array(row).parse(rowsOf(await db.execute(query)));
}

const ts = (d: Date) => sql`${d.toISOString()}::timestamptz`;
const epoch = (column: SQL) => sql`(extract(epoch from ${column}) * 1000)::float8`;

// ------------------------------------------------------------------------------------------ headline

export interface Headline {
  visitors: number;
  sessions: number;
  pageviews: number;
  /** Average engaged time per session, ms. */
  engagedPerSession: number;
  /** Share of sessions with at most one pageview, 0 to 1. */
  bounceRate: number;
  returningVisitors: number;
}

export async function headline(db: Db, from: Date, to: Date): Promise<Headline> {
  const [r] = await select(
    db,
    sql`
      with s as (
        select id, visitor_id, started_at from analytics_sessions
        where not is_bot and started_at >= ${ts(from)} and started_at < ${ts(to)}
      )
      select
        (select count(distinct visitor_id) from s)::int as visitors,
        (select count(*) from s)::int as sessions,
        (select count(*) from analytics_events e where e.kind = 'pageview' and not e.is_bot and e.at >= ${ts(from)} and e.at < ${ts(to)})::int as pageviews,
        (select coalesce(sum(e.ms), 0) from analytics_events e where e.kind = 'pageview' and e.session_id in (select id from s))::float8 as engaged,
        (select count(*) from s where (
          select count(*) from analytics_events e where e.session_id = s.id and e.kind = 'pageview'
        ) <= 1)::int as bounces,
        (select count(distinct s.visitor_id) from s where exists (
          select 1 from analytics_sessions p where p.visitor_id = s.visitor_id and p.started_at < s.started_at
        ))::int as returning`,
    z.object({ visitors: int, sessions: int, pageviews: int, engaged: num, bounces: int, returning: int }),
  );
  return {
    visitors: r.visitors,
    sessions: r.sessions,
    pageviews: r.pageviews,
    engagedPerSession: r.sessions > 0 ? r.engaged / r.sessions : 0,
    bounceRate: r.sessions > 0 ? r.bounces / r.sessions : 0,
    returningVisitors: r.returning,
  };
}

export async function botSessions(db: Db, from: Date, to: Date): Promise<number> {
  const [r] = await select(
    db,
    sql`select count(*)::int as n from analytics_sessions where is_bot and started_at >= ${ts(from)} and started_at < ${ts(to)}`,
    z.object({ n: int }),
  );
  return r.n;
}

// ------------------------------------------------------------------------------------------ live

export interface LiveSession {
  id: string;
  path: string | null;
  country: string | null;
  city: string | null;
  device: string;
  browser: string;
  os: string;
  startedAt: number;
  lastSeenAt: number;
}

export const LIVE_WINDOW_MS = 5 * 60_000;

export async function liveSessions(db: Db, now: Date): Promise<LiveSession[]> {
  return select(
    db,
    sql`
      select s.id, s.country, s.city, s.device, s.browser, s.os,
        ${epoch(sql`s.started_at`)} as started_at, ${epoch(sql`s.last_seen_at`)} as last_seen_at,
        (select e.path from analytics_events e where e.session_id = s.id and e.kind = 'pageview' order by e.at desc limit 1) as path
      from analytics_sessions s
      where not s.is_bot and s.last_seen_at >= ${ts(new Date(now.getTime() - LIVE_WINDOW_MS))}
      order by s.last_seen_at desc
      limit 50`,
    z
      .object({ id: z.string(), path: text, country: text, city: text, device: z.string(), browser: z.string(), os: z.string(), started_at: ms, last_seen_at: ms })
      .transform((r) => ({ id: r.id, path: r.path, country: r.country, city: r.city, device: r.device, browser: r.browser, os: r.os, startedAt: r.started_at, lastSeenAt: r.last_seen_at })),
  );
}

// ------------------------------------------------------------------------------------------ traffic

export interface TrafficPoint {
  /** Start of the bucket, epoch ms. Hours and days are cut in IST. */
  at: number;
  visitors: number;
  pageviews: number;
}

export async function traffic(db: Db, range: Range): Promise<TrafficPoint[]> {
  const unit = sql.raw(range.bucket === "hour" ? "'hour'" : "'day'");
  const found = await select(
    db,
    sql`
      select ${epoch(sql`date_trunc(${unit}, e.at at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'`)} as at,
        count(distinct e.visitor_id)::int as visitors, count(*)::int as pageviews
      from analytics_events e
      where e.kind = 'pageview' and not e.is_bot and e.at >= ${ts(range.from)} and e.at < ${ts(range.to)}
      group by 1 order by 1`,
    z.object({ at: ms, visitors: int, pageviews: int }),
  );
  return fillBuckets(found, range);
}

/** Adds the empty hours or days so the chart's x axis is continuous. */
export function fillBuckets(points: TrafficPoint[], range: Range): TrafficPoint[] {
  const step = range.bucket === "hour" ? HOUR : DAY;
  const start = range.key === "all" ? (points[0]?.at ?? null) : Math.floor((range.from.getTime() + IST_OFFSET) / step) * step - IST_OFFSET;
  if (start === null) return [];
  const byAt = new Map(points.map((p) => [p.at, p]));
  const out: TrafficPoint[] = [];
  for (let at = start; at < range.to.getTime() && out.length < 400; at += step) out.push(byAt.get(at) ?? { at, visitors: 0, pageviews: 0 });
  return out;
}

// ------------------------------------------------------------------------------------------ pages

export interface PageRow {
  path: string;
  views: number;
  visitors: number;
  avgEngagedMs: number;
  avgScroll: number;
  exits: number;
}

export async function pages(db: Db, from: Date, to: Date): Promise<PageRow[]> {
  return select(
    db,
    sql`
      with pv as (
        select session_id, visitor_id, path, ms, scroll, at from analytics_events
        where kind = 'pageview' and not is_bot and at >= ${ts(from)} and at < ${ts(to)}
      ),
      last as (select distinct on (session_id) session_id, path from pv order by session_id, at desc)
      select pv.path, count(*)::int as views, count(distinct pv.visitor_id)::int as visitors,
        coalesce(avg(pv.ms), 0)::float8 as avg_ms, coalesce(avg(pv.scroll), 0)::float8 as avg_scroll,
        (select count(*) from last where last.path = pv.path)::int as exits
      from pv group by pv.path order by views desc, pv.path limit 40`,
    z
      .object({ path: z.string(), views: int, visitors: int, avg_ms: num, avg_scroll: num, exits: int })
      .transform((r) => ({ path: r.path, views: r.views, visitors: r.visitors, avgEngagedMs: r.avg_ms, avgScroll: r.avg_scroll, exits: r.exits })),
  );
}

// ------------------------------------------------------------------------------------------ breakdowns

export interface CountRow {
  label: string;
  sessions: number;
  visitors: number;
}

const DIMENSIONS = {
  referrer: sql`coalesce(referrer_host, 'Direct')`,
  campaign: sql`concat_ws(' / ', utm_source, utm_medium, utm_campaign)`,
  country: sql`coalesce(country, 'Unknown')`,
  city: sql`case when city is null then 'Unknown' else city || coalesce(', ' || country, '') end`,
  device: sql`device`,
  os: sql`os`,
  browser: sql`browser`,
  screen: sql`coalesce(screen, 'Unknown')`,
  language: sql`coalesce(language, 'Unknown')`,
  timezone: sql`coalesce(timezone, 'Unknown')`,
} as const satisfies Record<string, SQL>;

export type Dimension = keyof typeof DIMENSIONS;

export async function breakdown(db: Db, dimension: Dimension, from: Date, to: Date, limit = 12): Promise<CountRow[]> {
  const label = DIMENSIONS[dimension];
  const onlyTagged = dimension === "campaign" ? sql`and utm_source is not null` : sql``;
  return select(
    db,
    sql`
      select ${label} as label, count(*)::int as sessions, count(distinct visitor_id)::int as visitors
      from analytics_sessions
      where not is_bot and started_at >= ${ts(from)} and started_at < ${ts(to)} ${onlyTagged}
      group by 1 order by sessions desc, label limit ${limit}`,
    z.object({ label: z.string(), sessions: int, visitors: int }),
  );
}

// ------------------------------------------------------------------------------------------ funnel

export interface Funnel {
  steps: { key: string; label: string; sessions: number }[];
  checkInMs: { p50: number | null; p90: number | null; max: number | null; count: number };
}

export async function funnel(db: Db, from: Date, to: Date): Promise<Funnel> {
  const [r] = await select(
    db,
    sql`
      select
        count(distinct session_id) filter (where kind = 'pageview' and (path = '/' or path like '/judges%'))::int as landing,
        count(distinct session_id) filter (where kind = 'event' and name = 'checkin_started')::int as started,
        count(distinct session_id) filter (where kind = 'event' and name = 'checkin_succeeded')::int as succeeded,
        count(distinct session_id) filter (where kind = 'pageview' and (path like '/pass%' or path like '/me%' or path like '/p/%'))::int as passport,
        count(distinct session_id) filter (where kind = 'event' and name = 'wallet_linked')::int as linked,
        (percentile_cont(0.5) within group (order by ms) filter (where kind = 'event' and name = 'checkin_succeeded' and ms is not null))::float8 as p50,
        (percentile_cont(0.9) within group (order by ms) filter (where kind = 'event' and name = 'checkin_succeeded' and ms is not null))::float8 as p90,
        (max(ms) filter (where kind = 'event' and name = 'checkin_succeeded'))::float8 as max,
        (count(ms) filter (where kind = 'event' and name = 'checkin_succeeded'))::int as timed
      from analytics_events
      where not is_bot and at >= ${ts(from)} and at < ${ts(to)}`,
    z.object({ landing: int, started: int, succeeded: int, passport: int, linked: int, p50: num.nullable(), p90: num.nullable(), max: num.nullable(), timed: int }),
  );
  return {
    steps: [
      { key: "landing", label: "Landing page or judges' desk", sessions: r.landing },
      { key: "started", label: "Check-in started", sessions: r.started },
      { key: "succeeded", label: "Check-in stamped", sessions: r.succeeded },
      { key: "passport", label: "Passport viewed", sessions: r.passport },
      { key: "linked", label: "Wallet linked", sessions: r.linked },
    ],
    checkInMs: { p50: r.p50, p90: r.p90, max: r.max, count: r.timed },
  };
}

// ------------------------------------------------------------------------------------------ events, errors, vitals

export interface EventCount {
  name: string;
  count: number;
  sessions: number;
  lastAt: number;
}

export async function eventCounts(db: Db, from: Date, to: Date): Promise<EventCount[]> {
  return select(
    db,
    sql`
      select name, count(*)::int as count, count(distinct session_id)::int as sessions, ${epoch(sql`max(at)`)} as last_at
      from analytics_events
      where kind = 'event' and not is_bot and at >= ${ts(from)} and at < ${ts(to)}
      group by name order by count desc, name limit 50`,
    z.object({ name: z.string(), count: int, sessions: int, last_at: ms }).transform((r) => ({ name: r.name, count: r.count, sessions: r.sessions, lastAt: r.last_at })),
  );
}

export interface ErrorGroup {
  message: string;
  path: string;
  count: number;
  lastAt: number;
}

export async function errorGroups(db: Db, from: Date, to: Date): Promise<ErrorGroup[]> {
  return select(
    db,
    sql`
      select coalesce(props->>'message', 'Unknown error') as message, path, count(*)::int as count, ${epoch(sql`max(at)`)} as last_at
      from analytics_events
      where kind = 'error' and not is_bot and at >= ${ts(from)} and at < ${ts(to)}
      group by 1, 2 order by count desc, last_at desc limit 30`,
    z.object({ message: z.string(), path: z.string(), count: int, last_at: ms }).transform((r) => ({ message: r.message, path: r.path, count: r.count, lastAt: r.last_at })),
  );
}

export interface VitalRow {
  path: string;
  /** p75 per vital; CLS is stored times 1000. */
  LCP: number | null;
  INP: number | null;
  CLS: number | null;
  TTFB: number | null;
  samples: number;
}

export async function vitals(db: Db, from: Date, to: Date): Promise<VitalRow[]> {
  const found = await select(
    db,
    sql`
      select path, name, (percentile_cont(0.75) within group (order by ms))::float8 as p75, count(*)::int as n
      from analytics_events
      where kind = 'vital' and not is_bot and ms is not null and at >= ${ts(from)} and at < ${ts(to)}
      group by path, name`,
    z.object({ path: z.string(), name: z.enum(["LCP", "INP", "CLS", "TTFB"]), p75: num, n: int }),
  );
  const byPath = new Map<string, VitalRow>();
  for (const r of found) {
    const row = byPath.get(r.path) ?? { path: r.path, LCP: null, INP: null, CLS: null, TTFB: null, samples: 0 };
    row[r.name] = r.p75;
    row.samples = Math.max(row.samples, r.n);
    byPath.set(r.path, row);
  }
  return [...byPath.values()].sort((a, b) => b.samples - a.samples || a.path.localeCompare(b.path)).slice(0, 30);
}

// ------------------------------------------------------------------------------------------ sessions

export interface SessionSummary {
  id: string;
  visitorId: string;
  startedAt: number;
  lastSeenAt: number;
  pages: number;
  engagedMs: number;
  entryPath: string;
  country: string | null;
  region: string | null;
  city: string | null;
  device: string;
  os: string;
  browser: string;
  referrer: string | null;
  checkedIn: boolean;
  wallet: string | null;
  screen: string | null;
  language: string | null;
  timezone: string | null;
  utm: string | null;
  isBot: boolean;
}

const sessionRow = z
  .object({
    id: z.string(),
    visitor_id: z.string(),
    started_at: ms,
    last_seen_at: ms,
    pages: int,
    engaged: num,
    entry_path: z.string(),
    country: text,
    region: text,
    city: text,
    device: z.string(),
    os: z.string(),
    browser: z.string(),
    referrer_host: text,
    checked_in: z.boolean(),
    wallet: text,
    screen: text,
    language: text,
    timezone: text,
    utm: text,
    is_bot: z.boolean(),
  })
  .transform(
    (r): SessionSummary => ({
      id: r.id,
      visitorId: r.visitor_id,
      startedAt: r.started_at,
      lastSeenAt: r.last_seen_at,
      pages: r.pages,
      engagedMs: r.engaged,
      entryPath: r.entry_path,
      country: r.country,
      region: r.region,
      city: r.city,
      device: r.device,
      os: r.os,
      browser: r.browser,
      referrer: r.referrer_host,
      checkedIn: r.checked_in,
      wallet: r.wallet,
      screen: r.screen,
      language: r.language,
      timezone: r.timezone,
      utm: r.utm,
      isBot: r.is_bot,
    }),
  );

const sessionColumns = sql`
  s.id, s.visitor_id, ${epoch(sql`s.started_at`)} as started_at, ${epoch(sql`s.last_seen_at`)} as last_seen_at,
  (select count(*) from analytics_events e where e.session_id = s.id and e.kind = 'pageview')::int as pages,
  (select coalesce(sum(e.ms), 0) from analytics_events e where e.session_id = s.id and e.kind = 'pageview')::float8 as engaged,
  s.entry_path, s.country, s.region, s.city, s.device, s.os, s.browser, s.referrer_host, s.checked_in, s.wallet,
  s.screen, s.language, s.timezone, nullif(concat_ws(' / ', s.utm_source, s.utm_medium, s.utm_campaign), '') as utm, s.is_bot`;

export async function recentSessions(db: Db, from: Date, to: Date, limit = 50): Promise<SessionSummary[]> {
  return select(
    db,
    sql`
      select ${sessionColumns} from analytics_sessions s
      where not s.is_bot and s.started_at >= ${ts(from)} and s.started_at < ${ts(to)}
      order by s.started_at desc limit ${limit}`,
    sessionRow,
  );
}

export async function getSession(db: Db, id: string): Promise<SessionSummary | null> {
  const [row] = await select(db, sql`select ${sessionColumns} from analytics_sessions s where s.id = ${id}`, sessionRow);
  return row ?? null;
}

export interface TimelineItem {
  id: string;
  kind: string;
  name: string;
  path: string;
  props: Record<string, unknown> | null;
  ms: number | null;
  scroll: number | null;
  at: number;
}

export async function sessionTimeline(db: Db, id: string): Promise<TimelineItem[]> {
  return select(
    db,
    sql`
      select id, kind, name, path, props, ms, scroll, ${epoch(sql`at`)} as at
      from analytics_events where session_id = ${id}
      order by at, received_at,
        case kind when 'pageview' then 0 when 'click' then 1 when 'event' then 2 when 'error' then 3 else 4 end, id
      limit 2000`,
    z.object({
      id: z.string(),
      kind: z.string(),
      name: z.string(),
      path: z.string(),
      props: z.record(z.string(), z.unknown()).nullable(),
      ms: int.nullable(),
      scroll: int.nullable(),
      at: ms,
    }),
  );
}

// ------------------------------------------------------------------------------------------ export

export async function exportSessions(db: Db, from: Date, to: Date): Promise<SessionSummary[]> {
  return select(
    db,
    sql`
      select ${sessionColumns} from analytics_sessions s
      where s.started_at >= ${ts(from)} and s.started_at < ${ts(to)}
      order by s.started_at desc limit 50000`,
    sessionRow,
  );
}

export interface ExportEvent extends TimelineItem {
  sessionId: string;
  visitorId: string;
  isBot: boolean;
}

export async function exportEvents(db: Db, from: Date, to: Date): Promise<ExportEvent[]> {
  return select(
    db,
    sql`
      select id, session_id, visitor_id, kind, name, path, props, ms, scroll, is_bot, ${epoch(sql`at`)} as at
      from analytics_events where at >= ${ts(from)} and at < ${ts(to)}
      order by at desc limit 100000`,
    z
      .object({
        id: z.string(),
        session_id: z.string(),
        visitor_id: z.string(),
        kind: z.string(),
        name: z.string(),
        path: z.string(),
        props: z.record(z.string(), z.unknown()).nullable(),
        ms: int.nullable(),
        scroll: int.nullable(),
        is_bot: z.boolean(),
        at: ms,
      })
      .transform((r) => ({ id: r.id, sessionId: r.session_id, visitorId: r.visitor_id, kind: r.kind, name: r.name, path: r.path, props: r.props, ms: r.ms, scroll: r.scroll, isBot: r.is_bot, at: r.at })),
  );
}

import "server-only";

import { createHash } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { getAddress, isAddress } from "viem";
import { cleanErrorMessage, cleanLabel, cleanPath, maskSecrets } from "@/lib/analytics/sanitize";
import type { Database, Statement } from "../db/client";
import { analyticsEvents, analyticsSessions } from "../db/analytics-schema";
import type { ValidBatch } from "./schema";
import { parseUserAgent } from "./ua";

// Turns one validated batch plus what the server knows about the request into rows, then writes them in one
// transaction. Building rows is pure (tested in ingest.test.ts); only writeBatch touches the database.

export interface Geo {
  country: string | null;
  region: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface RequestFacts {
  userAgent: string;
  ip: string;
  geo: Geo;
  now: Date;
}

function header(headers: Headers, name: string, pattern: RegExp): string | null {
  const value = headers.get(name)?.trim();
  return value && pattern.test(value) ? value : null;
}

function coordinate(headers: Headers, name: string, limit: number): number | null {
  const raw = headers.get(name);
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) && Math.abs(value) <= limit ? value : null;
}

/** Vercel's geo headers. The city is URL encoded by Vercel; anything malformed is dropped. */
export function geoFrom(headers: Headers): Geo {
  let city: string | null = null;
  const rawCity = headers.get("x-vercel-ip-city");
  if (rawCity) {
    try {
      const decoded = decodeURIComponent(rawCity).trim();
      city = decoded && decoded.length <= 80 && !/[<>"\u0000-\u001f]/.test(decoded) ? decoded : null;
    } catch {
      // Not valid percent encoding: keep the session without a city.
      city = null;
    }
  }
  return {
    country: header(headers, "x-vercel-ip-country", /^[A-Z]{2}$/),
    region: header(headers, "x-vercel-ip-country-region", /^[A-Za-z0-9]{1,8}$/),
    city,
    latitude: coordinate(headers, "x-vercel-ip-latitude", 90),
    longitude: coordinate(headers, "x-vercel-ip-longitude", 180),
  };
}

/** Salted SHA-256 of the IP and the UTC date, so the same address hashes differently every day. */
export function hashIp(ip: string, salt: string, now: Date): string {
  const day = now.toISOString().slice(0, 10);
  return createHash("sha256").update(`${salt}|${day}|${ip}`).digest("hex");
}

const MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** Client clocks are wrong often enough: anything in the future or older than a day is stamped with server time. */
export function clampTime(t: number, now: Date): Date {
  const n = now.getTime();
  return t > n + 60_000 || t < n - MAX_AGE_MS ? now : new Date(Math.min(t, n));
}

export type SessionRow = typeof analyticsSessions.$inferInsert;
export type EventRow = typeof analyticsEvents.$inferInsert;
export interface Engagement {
  pageviewId: string;
  ms: number;
  scroll: number;
}

export interface Rows {
  session: SessionRow;
  events: EventRow[];
  engagements: Engagement[];
}

export function buildRows(batch: ValidBatch, facts: RequestFacts, salt: string): Rows {
  const agent = parseUserAgent(facts.userAgent);
  const events: EventRow[] = [];
  const engagements: Engagement[] = [];
  let pageviews = 0;
  let checkedIn = false;
  let wallet: string | null = null;
  let first: Date | null = null;
  let last: Date | null = null;
  let entryPath: string | null = null;

  for (const item of batch.e) {
    const at = clampTime(item.t, facts.now);
    if (!first || at < first) first = at;
    if (!last || at > last) last = at;
    // The browser already cleaned the path; the same rules run again because the browser is not trusted.
    const path = cleanPath(item.p).path;
    const row: EventRow = { id: item.id, sessionId: batch.s, visitorId: batch.v, kind: item.k, name: item.k, path, isBot: agent.isBot, at };

    switch (item.k) {
      case "pageview":
        pageviews++;
        entryPath ??= path;
        events.push({ ...row, ms: 0, scroll: 0 });
        break;
      case "engage":
        engagements.push({ pageviewId: item.id, ms: item.ms, scroll: item.sc });
        break;
      case "event": {
        const props = item.props ? cleanProps(item.props) : null;
        if (item.n === "checkin_succeeded") checkedIn = true;
        if (item.n === "wallet_connect_succeeded" && props && typeof props.address === "string") {
          wallet = isAddress(props.address, { strict: false }) ? getAddress(props.address).toLowerCase() : null;
        }
        events.push({ ...row, name: item.n, props, ms: item.ms ?? null });
        break;
      }
      case "click": {
        const href = item.href ? cleanClickTarget(item.href) : undefined;
        events.push({ ...row, props: { role: item.role, label: cleanLabel(item.label), ...(href ? { href } : {}) } });
        break;
      }
      case "error":
        events.push({ ...row, props: { message: cleanErrorMessage(item.msg) } });
        break;
      case "vital":
        events.push({ ...row, name: item.n, ms: item.v });
        break;
    }
  }

  const now = facts.now;
  const session: SessionRow = {
    id: batch.s,
    visitorId: batch.v,
    startedAt: first ?? now,
    lastSeenAt: last ?? now,
    entryPath: entryPath ?? cleanPath(batch.e[0].p).path,
    referrerHost: batch.c.ref ? maskSecrets(batch.c.ref).toLowerCase() : null,
    utmSource: batch.c.utm.source ?? null,
    utmMedium: batch.c.utm.medium ?? null,
    utmCampaign: batch.c.utm.campaign ?? null,
    ...facts.geo,
    device: agent.device,
    os: agent.os,
    browser: agent.browser,
    screen: batch.c.screen,
    viewport: batch.c.viewport,
    language: batch.c.lang || null,
    timezone: batch.c.tz || null,
    theme: batch.c.theme,
    isBot: agent.isBot,
    ipHash: hashIp(facts.ip, salt, now),
    pageviews,
    checkedIn,
    wallet,
  };
  return { session, events, engagements };
}

/** The tracker sends a path on this site or the host of another site; anything else is dropped. */
function cleanClickTarget(href: string): string | undefined {
  if (href.startsWith("/")) return cleanPath(href).path;
  return /^[a-z0-9.-]{1,100}(:\d{1,5})?$/i.test(href) ? href.toLowerCase() : undefined;
}

function cleanProps(props: Record<string, string | number | boolean | null>): Record<string, string | number | boolean | null> {
  const out: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(props)) out[key] = typeof value === "string" ? maskSecrets(value) : value;
  return out;
}

/** Writes one batch in a single transaction: the session upsert, new events, then engagement updates. */
export async function writeBatch(database: Database, rows: Rows): Promise<void> {
  const { db } = database;
  const s = analyticsSessions;
  const statements: Statement[] = [
    db
      .insert(s)
      .values(rows.session)
      .onConflictDoUpdate({
        target: s.id,
        set: {
          startedAt: sql`least(${s.startedAt}, excluded.started_at)`,
          lastSeenAt: sql`greatest(${s.lastSeenAt}, excluded.last_seen_at)`,
          pageviews: sql`${s.pageviews} + excluded.pageviews`,
          checkedIn: sql`${s.checkedIn} or excluded.checked_in`,
          wallet: sql`coalesce(excluded.wallet, ${s.wallet})`,
        },
        // A session id belongs to the visitor that created it; another visitor cannot write into it.
        setWhere: eq(s.visitorId, rows.session.visitorId),
      }),
  ];
  if (rows.events.length > 0) statements.push(db.insert(analyticsEvents).values(rows.events).onConflictDoNothing());
  for (const e of rows.engagements) {
    statements.push(
      db
        .update(analyticsEvents)
        .set({
          ms: sql`greatest(coalesce(${analyticsEvents.ms}, 0), ${e.ms})`,
          scroll: sql`greatest(coalesce(${analyticsEvents.scroll}, 0), ${e.scroll})`,
        })
        .where(and(eq(analyticsEvents.id, e.pageviewId), eq(analyticsEvents.sessionId, rows.session.id), eq(analyticsEvents.kind, "pageview"))),
    );
  }
  await database.batch(statements);
}

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { TrackBatch, TrackItem } from "@/lib/analytics/protocol";
import { createTestDatabase } from "../testing/pglite";
import { csvCell, toCsv } from "./csv";
import { buildRows, clampTime, geoFrom, hashIp, writeBatch, type RequestFacts } from "./ingest";
import { pruneAnalytics } from "./prune";
import {
  botSessions,
  breakdown,
  errorGroups,
  eventCounts,
  funnel,
  getSession,
  headline,
  liveSessions,
  pages,
  recentSessions,
  resolveRange,
  sessionTimeline,
  traffic,
  vitals,
} from "./queries";
import { trackBatchSchema } from "./schema";

const NOW = new Date("2026-11-30T12:00:00.000Z");
const MIN = 60_000;
const at = (minutesAgo: number) => NOW.getTime() - minutesAgo * MIN;
const SALT = "test-salt-0123456789";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

const context: TrackBatch["c"] = { screen: "390x844", viewport: "390x700", lang: "en-IN", tz: "Asia/Kolkata", theme: "light", ref: null, utm: {} };

function facts(userAgent: string, country: string, city: string, minutesAgo: number): RequestFacts {
  return { userAgent, ip: "203.0.113.9", geo: { country, region: "KA", city, latitude: 12.97, longitude: 77.59 }, now: new Date(at(minutesAgo)) };
}

function batch(v: string, s: string, e: TrackItem[], c: Partial<TrackBatch["c"]> = {}): TrackBatch {
  return trackBatchSchema.parse({ v, s, c: { ...context, ...c }, e });
}

describe("trackBatchSchema", () => {
  const ok = { v: "visitor0001", s: "session0001", c: context, e: [{ k: "pageview", id: "pageview001", p: "/", t: 1 }] };

  it("accepts a well formed batch", () => {
    expect(trackBatchSchema.safeParse(ok).success).toBe(true);
  });

  it.each([
    ["an unknown top level key", { ...ok, extra: 1 }],
    ["a short id", { ...ok, v: "abc" }],
    ["an id with symbols", { ...ok, s: "session/../0001" }],
    ["a path not starting with /", { ...ok, e: [{ k: "pageview", id: "pageview001", p: "https://x", t: 1 }] }],
    ["an unknown kind", { ...ok, e: [{ k: "keystroke", id: "pageview001", p: "/", t: 1 }] }],
    ["an extra field on an item", { ...ok, e: [{ k: "pageview", id: "pageview001", p: "/", t: 1, value: "typed text" }] }],
    ["a bad event name", { ...ok, e: [{ k: "event", id: "event000001", p: "/", t: 1, n: "Drop Table" }] }],
    ["too many props", { ...ok, e: [{ k: "event", id: "event000001", p: "/", t: 1, n: "x_y", props: Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`k${i}`, i])) }] }],
    ["a nested prop", { ...ok, e: [{ k: "event", id: "event000001", p: "/", t: 1, n: "x_y", props: { a: { b: 1 } } }] }],
    ["a label over 60 characters", { ...ok, e: [{ k: "click", id: "click000001", p: "/", t: 1, role: "link", label: "x".repeat(61) }] }],
    ["an unknown vital", { ...ok, e: [{ k: "vital", id: "vital000001", p: "/", t: 1, n: "FID", v: 10 }] }],
    ["scroll over 100", { ...ok, e: [{ k: "engage", id: "pageview001", p: "/", t: 1, ms: 10, sc: 101 }] }],
    ["more than 40 items", { ...ok, e: Array.from({ length: 41 }, (_, i) => ({ k: "pageview", id: `pageview${String(i).padStart(4, "0")}`, p: "/", t: 1 })) }],
    ["an empty batch", { ...ok, e: [] }],
    ["a bad screen size", { ...ok, c: { ...context, screen: "huge" } }],
  ])("rejects %s", (_, value) => {
    expect(trackBatchSchema.safeParse(value).success).toBe(false);
  });
});

describe("ingest helpers", () => {
  it("hashes the IP with the salt and the UTC day, so it changes daily", () => {
    const a = hashIp("203.0.113.9", SALT, new Date("2026-11-30T23:59:00Z"));
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toContain("203.0.113.9");
    expect(hashIp("203.0.113.9", SALT, new Date("2026-11-30T01:00:00Z"))).toBe(a);
    expect(hashIp("203.0.113.9", SALT, new Date("2026-12-01T00:00:00Z"))).not.toBe(a);
    expect(hashIp("203.0.113.9", "another-salt-0123", new Date("2026-11-30T23:59:00Z"))).not.toBe(a);
  });

  it("reads and validates Vercel geo headers", () => {
    const headers = new Headers({
      "x-vercel-ip-country": "IN",
      "x-vercel-ip-country-region": "KA",
      "x-vercel-ip-city": "Bengaluru%20Urban",
      "x-vercel-ip-latitude": "12.97",
      "x-vercel-ip-longitude": "77.59",
    });
    expect(geoFrom(headers)).toEqual({ country: "IN", region: "KA", city: "Bengaluru Urban", latitude: 12.97, longitude: 77.59 });
    const bad = new Headers({ "x-vercel-ip-country": "<script>", "x-vercel-ip-city": "%E0%A4%A", "x-vercel-ip-latitude": "999" });
    expect(geoFrom(bad)).toEqual({ country: null, region: null, city: null, latitude: null, longitude: null });
  });

  it("stamps implausible client times with server time", () => {
    expect(clampTime(NOW.getTime() - 5 * MIN, NOW).getTime()).toBe(NOW.getTime() - 5 * MIN);
    expect(clampTime(NOW.getTime() + 10 * MIN, NOW)).toEqual(NOW);
    expect(clampTime(0, NOW)).toEqual(NOW);
  });

  it("re-cleans paths and records the wallet only as a public address", () => {
    const rows = buildRows(
      batch("visitor0001", "session0001", [
        { k: "pageview", id: "pageview001", p: "/c/1.2.sig", t: at(1) },
        { k: "event", id: "event000001", p: "/me", t: at(1), n: "wallet_connect_succeeded", props: { address: "0xaaca310b66413ebbf240b59dfe75fb873d903660" } },
      ]),
      facts(IPHONE, "IN", "Pune", 0),
      SALT,
    );
    expect(rows.events[0].path).toBe("/c/[token]");
    expect(rows.session.wallet).toBe("0xaaca310b66413ebbf240b59dfe75fb873d903660");
    expect(rows.session.ipHash).not.toContain("203.0.113.9");
    expect(JSON.stringify(rows)).not.toContain("203.0.113.9");
  });
});

describe("dashboard queries on Postgres", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;

  beforeAll(async () => {
    database = await createTestDatabase();
    const write = (b: TrackBatch, f: RequestFacts) => writeBatch(database, buildRows(b, f, SALT));

    // Visitor A, first session: lands on /, checks in, opens the passport, links a wallet.
    await write(
      batch("visitorAAAA", "sessionA001", [
        { k: "pageview", id: "pvA1xxxxxxx", p: "/", t: at(50) },
        { k: "vital", id: "vitalA1xxxx", p: "/", t: at(50), n: "LCP", v: 1800 },
        { k: "click", id: "clickA1xxxx", p: "/", t: at(49), role: "link", label: "Check in now", href: "/judges" },
        { k: "pageview", id: "pvA2xxxxxxx", p: "/c/[token]", t: at(48) },
        { k: "event", id: "evA1xxxxxxx", p: "/c/[token]", t: at(48), n: "checkin_started", props: { event: "7" } },
        { k: "event", id: "evA2xxxxxxx", p: "/c/[token]", t: at(47), n: "checkin_succeeded", props: { event: "7", via: "relay" }, ms: 4200 },
        { k: "error", id: "errA1xxxxxx", p: "/c/[token]", t: at(47), msg: `Signature 0x${"ab".repeat(65)} rejected` },
        { k: "pageview", id: "pvA3xxxxxxx", p: "/pass", t: at(46) },
        { k: "event", id: "evA3xxxxxxx", p: "/pass/link", t: at(45), n: "wallet_linked" },
      ]),
      facts(IPHONE, "IN", "Bengaluru", 45),
    );
    await write(
      batch("visitorAAAA", "sessionA001", [
        { k: "engage", id: "pvA1xxxxxxx", p: "/", t: at(44), ms: 12_000, sc: 60 },
        { k: "engage", id: "pvA2xxxxxxx", p: "/c/[token]", t: at(44), ms: 8_000, sc: 100 },
      ]),
      facts(IPHONE, "IN", "Bengaluru", 44),
    );
    // Visitor A comes back: a returning visitor, still on the site.
    await write(batch("visitorAAAA", "sessionA002", [{ k: "pageview", id: "pvA4xxxxxxx", p: "/traction", t: at(10) }]), facts(IPHONE, "IN", "Bengaluru", 10));
    await write(batch("visitorAAAA", "sessionA002", [{ k: "engage", id: "pvA4xxxxxxx", p: "/traction", t: at(2), ms: 30_000, sc: 40 }]), facts(IPHONE, "IN", "Bengaluru", 2));
    // Visitor B: one page from a tweet, a bounce.
    await write(
      batch("visitorBBBB", "sessionB001", [{ k: "pageview", id: "pvB1xxxxxxx", p: "/judges", t: at(30) }], { ref: "t.co", utm: { source: "x", campaign: "judges" } }),
      facts(MAC, "US", "San Francisco", 30),
    );
    // A crawler.
    await write(batch("visitorBOTS", "sessionBOT1", [{ k: "pageview", id: "pvBOT1xxxxx", p: "/", t: at(20) }]), facts(GOOGLEBOT, "US", "Mountain View", 20));
  });

  afterAll(async () => {
    await database.close();
  });

  const from = new Date(at(24 * 60));
  const to = NOW;

  it("counts the headline numbers without bots", async () => {
    const h = await headline(database.db, from, to);
    expect(h).toEqual({ visitors: 2, sessions: 3, pageviews: 5, engagedPerSession: (12_000 + 8_000 + 30_000) / 3, bounceRate: 2 / 3, returningVisitors: 1 });
    expect(await botSessions(database.db, from, to)).toBe(1);
  });

  it("lists who is live in the last five minutes, with the current page", async () => {
    const live = await liveSessions(database.db, NOW);
    expect(live.map((s) => [s.id, s.path, s.city, s.device])).toEqual([["sessionA002", "/traction", "Bengaluru", "mobile"]]);
  });

  it("breaks pages down with engaged time, scroll and exits", async () => {
    const rows = await pages(database.db, from, to);
    const byPath = Object.fromEntries(rows.map((r) => [r.path, r]));
    expect(byPath["/"]).toMatchObject({ views: 1, visitors: 1, avgEngagedMs: 12_000, avgScroll: 60, exits: 0 });
    expect(byPath["/c/[token]"]).toMatchObject({ views: 1, avgScroll: 100, exits: 0 });
    expect(byPath["/pass"].exits).toBe(1);
    expect(byPath["/judges"].exits).toBe(1);
    expect(byPath["/traction"].exits).toBe(1);
  });

  it("builds the funnel and the check-in time percentiles", async () => {
    const f = await funnel(database.db, from, to);
    expect(f.steps.map((s) => s.sessions)).toEqual([2, 1, 1, 1, 1]);
    expect(f.checkInMs).toEqual({ p50: 4200, p90: 4200, max: 4200, count: 1 });
  });

  it("groups sources, places and technology", async () => {
    expect(await breakdown(database.db, "referrer", from, to)).toEqual([
      { label: "Direct", sessions: 2, visitors: 1 },
      { label: "t.co", sessions: 1, visitors: 1 },
    ]);
    expect(await breakdown(database.db, "campaign", from, to)).toEqual([{ label: "x / judges", sessions: 1, visitors: 1 }]);
    expect((await breakdown(database.db, "city", from, to)).map((r) => r.label)).toEqual(["Bengaluru, IN", "San Francisco, US"]);
    expect((await breakdown(database.db, "device", from, to)).map((r) => [r.label, r.sessions])).toEqual([
      ["mobile", 2],
      ["desktop", 1],
    ]);
  });

  it("counts events, groups masked errors and computes vitals", async () => {
    expect((await eventCounts(database.db, from, to)).map((e) => [e.name, e.count])).toEqual([
      ["checkin_started", 1],
      ["checkin_succeeded", 1],
      ["wallet_linked", 1],
    ]);
    const [error] = await errorGroups(database.db, from, to);
    expect(error).toMatchObject({ message: "Signature [hex] rejected", path: "/c/[token]", count: 1 });
    expect(await vitals(database.db, from, to)).toEqual([{ path: "/", LCP: 1800, INP: null, CLS: null, TTFB: null, samples: 1 }]);
  });

  it("lists sessions newest first and shows one session's timeline in order", async () => {
    const list = await recentSessions(database.db, from, to);
    expect(list.map((s) => [s.id, s.pages, s.checkedIn])).toEqual([
      ["sessionA002", 1, false],
      ["sessionB001", 1, false],
      ["sessionA001", 3, true],
    ]);
    const session = await getSession(database.db, "sessionA001");
    expect(session).toMatchObject({ entryPath: "/", country: "IN", browser: "Safari", os: "iOS", engagedMs: 20_000 });
    const timeline = await sessionTimeline(database.db, "sessionA001");
    expect(timeline.map((i) => i.kind)).toEqual(["pageview", "vital", "click", "pageview", "event", "event", "error", "pageview", "event"]);
    expect(timeline[2].props).toEqual({ role: "link", label: "Check in now", href: "/judges" });
  });

  it("buckets traffic by IST hour for today, with empty hours filled", async () => {
    const range = resolveRange("today", NOW);
    const points = await traffic(database.db, range);
    expect(points.length).toBe(Math.ceil((NOW.getTime() - range.from.getTime()) / (60 * MIN)));
    expect(points.reduce((sum, p) => sum + p.pageviews, 0)).toBe(5);
  });

  it("will not let another visitor write into a session, or update another session's pageview", async () => {
    await writeBatch(
      database,
      buildRows(
        batch("visitorEVIL", "sessionA001", [
          { k: "event", id: "evEVILxxxxx", p: "/", t: at(1), n: "checkin_succeeded", ms: 1 },
          { k: "engage", id: "pvB1xxxxxxx", p: "/judges", t: at(1), ms: 999_999, sc: 100 },
        ]),
        facts(MAC, "US", "Nowhere", 1),
        SALT,
      ),
    );
    const session = await getSession(database.db, "sessionA001");
    expect(session?.visitorId).toBe("visitorAAAA");
    const judges = (await pages(database.db, from, to)).find((p) => p.path === "/judges");
    expect(judges?.avgEngagedMs).toBe(0);
  });

  it("prunes rows older than 180 days", async () => {
    const old = new Date(NOW.getTime() - 200 * 24 * 60 * MIN);
    await writeBatch(database, buildRows(batch("visitorOLDD", "sessionOLD1", [{ k: "pageview", id: "pvOLD1xxxxx", p: "/", t: old.getTime() }]), { ...facts(MAC, "IN", "Delhi", 0), now: old }, SALT));
    expect(await getSession(database.db, "sessionOLD1")).not.toBeNull();
    await pruneAnalytics(NOW, database);
    expect(await getSession(database.db, "sessionOLD1")).toBeNull();
    expect(await sessionTimeline(database.db, "sessionOLD1")).toEqual([]);
    expect(await getSession(database.db, "sessionA001")).not.toBeNull();
  });
});

describe("csv", () => {
  it("quotes, escapes and defuses formulas", () => {
    expect(csvCell('a "quoted", value')).toBe('"a ""quoted"", value"');
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell(-5)).toBe("-5");
    expect(csvCell(null)).toBe("");
    expect(toCsv(["a", "b"], [[1, true]])).toBe("a,b\r\n1,true\r\n");
  });
});

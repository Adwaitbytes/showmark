import { boolean, doublePrecision, index, integer, jsonb, pgTable, smallint, text, timestamp } from "drizzle-orm/pg-core";

// First-party site analytics for the team dashboard at /admin. No raw IP addresses, no cookies: the visitor id is a
// random value the browser keeps in localStorage, and `ip_hash` is a salted SHA-256 that changes every UTC day.
// Rows older than 180 days are removed by pruneAnalytics() in src/server/analytics/prune.ts.

const time = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

/** One row per browser session (30 minutes of inactivity starts a new one), upserted by /api/track. */
export const analyticsSessions = pgTable(
  "analytics_sessions",
  {
    id: text("id").primaryKey(),
    visitorId: text("visitor_id").notNull(),
    startedAt: time("started_at").notNull(),
    lastSeenAt: time("last_seen_at").notNull(),
    entryPath: text("entry_path").notNull(),
    referrerHost: text("referrer_host"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    country: text("country"),
    region: text("region"),
    city: text("city"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    device: text("device").notNull(),
    os: text("os").notNull(),
    browser: text("browser").notNull(),
    screen: text("screen"),
    viewport: text("viewport"),
    language: text("language"),
    timezone: text("timezone"),
    theme: text("theme"),
    isBot: boolean("is_bot").notNull().default(false),
    ipHash: text("ip_hash").notNull(),
    pageviews: integer("pageviews").notNull().default(0),
    checkedIn: boolean("checked_in").notNull().default(false),
    /** Public wallet address, only after a successful connect. */
    wallet: text("wallet"),
  },
  (t) => [
    index("analytics_sessions_started_idx").on(t.startedAt),
    index("analytics_sessions_last_seen_idx").on(t.lastSeenAt),
    index("analytics_sessions_visitor_idx").on(t.visitorId, t.startedAt),
  ],
);

/**
 * One row per pageview, named event, click, JavaScript error or web vital. A pageview's `ms` (engaged time) and
 * `scroll` (max depth, percent) are raised in place by heartbeats; for other kinds `ms` is the measured value.
 */
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id").notNull(),
    visitorId: text("visitor_id").notNull(),
    kind: text("kind").notNull(),
    name: text("name").notNull(),
    path: text("path").notNull(),
    props: jsonb("props"),
    ms: integer("ms"),
    scroll: smallint("scroll"),
    isBot: boolean("is_bot").notNull().default(false),
    at: time("at").notNull(),
    receivedAt: time("received_at").notNull().defaultNow(),
  },
  (t) => [
    index("analytics_events_at_idx").on(t.at),
    index("analytics_events_session_idx").on(t.sessionId, t.at),
    index("analytics_events_kind_idx").on(t.kind, t.name, t.at),
  ],
);

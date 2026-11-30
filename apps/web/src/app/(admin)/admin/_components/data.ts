import "server-only";

import {
  botSessions,
  breakdown,
  errorGroups,
  eventCounts,
  funnel,
  headline,
  liveSessions,
  pages,
  recentSessions,
  traffic,
  vitals,
  type Range,
} from "@/server/analytics/queries";
import { getDatabase } from "@/server/db/client";
import { isAppError } from "@/server/errors";
import { log } from "@/server/log";

export type Outcome<T> = { ok: true; data: T } | { ok: false; message: string; action: string };

function isDeadline(error: unknown): boolean {
  for (let e: unknown = error, depth = 0; e instanceof Error && depth < 5; e = e.cause, depth++) {
    if (e.name === "TimeoutError" || e.name === "AbortError") return true;
  }
  return false;
}

/** Deliberate server errors and database deadlines become copy for an ErrorState; anything else goes to the boundary. */
export async function attempt<T>(label: string, run: () => Promise<T>): Promise<Outcome<T>> {
  try {
    return { ok: true, data: await run() };
  } catch (error) {
    if (isAppError(error)) return { ok: false, message: error.copy.message, action: error.copy.action };
    if (isDeadline(error)) {
      log.warn("admin.deadline", { label, error });
      return { ok: false, message: "The analytics database took too long to answer.", action: "Reload the page in a few seconds." };
    }
    throw error;
  }
}

export async function loadOverview(range: Range, now: Date) {
  const { db } = getDatabase();
  const { from, to } = range;
  const [current, previous, bots, live, points, pageRows, referrers, campaigns, countries, cities, devices, systems, browsers, screens, languages, timezones, steps, events, errors, vitalRows, sessions] =
    await Promise.all([
      headline(db, from, to),
      range.previous ? headline(db, range.previous.from, range.previous.to) : Promise.resolve(null),
      botSessions(db, from, to),
      liveSessions(db, now),
      traffic(db, range),
      pages(db, from, to),
      breakdown(db, "referrer", from, to),
      breakdown(db, "campaign", from, to),
      breakdown(db, "country", from, to),
      breakdown(db, "city", from, to),
      breakdown(db, "device", from, to, 6),
      breakdown(db, "os", from, to, 8),
      breakdown(db, "browser", from, to, 8),
      breakdown(db, "screen", from, to, 8),
      breakdown(db, "language", from, to, 8),
      breakdown(db, "timezone", from, to, 8),
      funnel(db, from, to),
      eventCounts(db, from, to),
      errorGroups(db, from, to),
      vitals(db, from, to),
      recentSessions(db, from, to),
    ]);
  return {
    current,
    previous,
    bots,
    live,
    points,
    pageRows,
    referrers,
    campaigns,
    countries,
    cities,
    tech: { devices, systems, browsers, screens, languages, timezones },
    steps,
    events,
    errors,
    vitalRows,
    sessions,
  };
}

export type Overview = Awaited<ReturnType<typeof loadOverview>>;

import "server-only";

import { lt } from "drizzle-orm";
import { getDatabase, type Database } from "../db/client";
import { analyticsEvents, analyticsSessions } from "../db/analytics-schema";
import { log } from "../log";

export const ANALYTICS_RETENTION_DAYS = 180;

/**
 * Deletes analytics rows older than 180 days, as promised on /privacy. Safe to run on every cron tick: it is two
 * indexed range deletes. Sessions go by their last activity so a long session is never cut in half.
 */
export async function pruneAnalytics(now: Date = new Date(), database: Database = getDatabase()): Promise<{ cutoff: string }> {
  const cutoff = new Date(now.getTime() - ANALYTICS_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const { db } = database;
  await database.batch([db.delete(analyticsEvents).where(lt(analyticsEvents.at, cutoff)), db.delete(analyticsSessions).where(lt(analyticsSessions.lastSeenAt, cutoff))]);
  log.info("analytics.pruned", { cutoff: cutoff.toISOString() });
  return { cutoff: cutoff.toISOString() };
}

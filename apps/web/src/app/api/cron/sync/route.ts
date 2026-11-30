import type { NextRequest } from "next/server";
import { pruneAnalytics } from "@/server/analytics/prune";
import { assertCronAuthorized, runCron } from "@/server/cron";
import { handle, json } from "@/server/http";
import { log } from "@/server/log";

export const maxDuration = 60;

/** Indexer catch-up and settlement retries for a scheduler. Needs `Authorization: Bearer <CRON_SECRET>`. */
export async function GET(request: NextRequest): Promise<Response> {
  return handle("cron.sync", async () => {
    assertCronAuthorized(request.headers.get("authorization"));
    const result = await runCron();
    // Retention is housekeeping: a failed prune is logged and retried next run, never fails the sync.
    try {
      await pruneAnalytics();
    } catch (error) {
      log.error("analytics.prune_failed", { error: error instanceof Error ? error.message : String(error) });
    }
    return json(result, { status: result.ok ? 200 : 503 });
  });
}

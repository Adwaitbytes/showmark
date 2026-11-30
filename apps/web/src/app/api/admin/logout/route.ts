import type { NextRequest } from "next/server";
import { clearAdminCookieHeader, sameOrigin } from "@/server/analytics/admin-auth";
import { NO_INDEX, isAdmin } from "@/server/analytics/guard";
import { handle } from "@/server/http";
import { log } from "@/server/log";

/** Ends the dashboard session and returns to the sign in form. */
export async function POST(request: NextRequest): Promise<Response> {
  return handle("admin.logout", async () => {
    if (!sameOrigin(request)) return new Response(null, { status: 403, headers: { "cache-control": "no-store", ...NO_INDEX } });
    if (await isAdmin()) log.info("admin.logout", {});
    return new Response(null, {
      status: 303,
      headers: { location: "/admin/login?signed_out=1", "set-cookie": clearAdminCookieHeader(), "cache-control": "no-store", ...NO_INDEX },
    });
  });
}

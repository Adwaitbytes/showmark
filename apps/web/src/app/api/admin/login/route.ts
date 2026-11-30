import type { NextRequest } from "next/server";
import { adminCookieHeader, newAdminSession, passwordMatches, sameOrigin, signAdminSession } from "@/server/analytics/admin-auth";
import { adminPassword, adminSessionSecret } from "@/server/analytics/env";
import { NO_INDEX } from "@/server/analytics/guard";
import { clientIp, handle } from "@/server/http";
import { rateLimiter } from "@/server/kv";
import { log } from "@/server/log";

const MAX_FORM_BYTES = 2_048;

function seeOther(location: string, extra: Record<string, string> = {}): Response {
  return new Response(null, { status: 303, headers: { location, "cache-control": "no-store", ...NO_INDEX, ...extra } });
}

/**
 * The /admin/login form posts here. Five attempts per ten minutes per IP; then the form says how long to wait.
 * Success sets the 12 hour `sm_admin` cookie and goes to /admin. Answers are redirects so the form works without
 * JavaScript.
 */
export async function POST(request: NextRequest): Promise<Response> {
  return handle("admin.login", async () => {
    if (!sameOrigin(request)) return seeOther("/admin/login?error=origin");
    const limit = await rateLimiter("admin-login", 5, "10 m").limit(clientIp(request));
    if (!limit.success) {
      const minutes = Math.max(1, Math.ceil((limit.reset - Date.now()) / 60_000));
      log.warn("admin.login_rate_limited", {});
      return seeOther(`/admin/login?error=limited&wait=${minutes}`);
    }
    const text = await request.text();
    if (Buffer.byteLength(text, "utf8") > MAX_FORM_BYTES) return seeOther("/admin/login?error=wrong");
    const submitted = new URLSearchParams(text).get("password") ?? "";
    if (submitted === "" || !passwordMatches(submitted, adminPassword())) {
      log.warn("admin.login_failed", { remaining: limit.remaining });
      return seeOther("/admin/login?error=wrong");
    }
    const session = newAdminSession(Math.floor(Date.now() / 1000));
    const cookie = await signAdminSession(session, adminSessionSecret());
    log.info("admin.login_ok", {});
    return seeOther("/admin", { "set-cookie": adminCookieHeader(cookie, session.expiresAt - session.issuedAt) });
  });
}

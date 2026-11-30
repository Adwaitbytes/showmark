import { after, type NextRequest } from "next/server";
import { MAX_BATCH_BYTES } from "@/lib/analytics/protocol";
import { analyticsSalt } from "@/server/analytics/env";
import { buildRows, geoFrom, writeBatch } from "@/server/analytics/ingest";
import { trackBatchSchema, type ValidBatch } from "@/server/analytics/schema";
import { getDatabase } from "@/server/db/client";
import { AppError } from "@/server/errors";
import { clientIp, enforceLimit, handle, invalid } from "@/server/http";
import { rateLimiter } from "@/server/kv";
import { log } from "@/server/log";

const TOO_LARGE = { code: "track_too_large", message: "This analytics batch is larger than 8 KB.", action: "Send fewer items per batch." } as const;
const TOO_MANY = { code: "track_rate_limited", message: "Too many analytics batches from this address.", action: "Wait a minute before sending more." } as const;

function noContent(): Response {
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}

/** Do Not Track and Global Privacy Control are honoured here too, in case a page sends without checking. */
function optedOut(headers: Headers): boolean {
  return headers.get("dnt") === "1" || headers.get("sec-gpc") === "1";
}

async function readBatch(request: Request): Promise<ValidBatch> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BATCH_BYTES) throw new AppError(413, TOO_LARGE);
  const text = await request.text();
  if (Buffer.byteLength(text, "utf8") > MAX_BATCH_BYTES) throw new AppError(413, TOO_LARGE);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw invalid();
  }
  const parsed = trackBatchSchema.safeParse(raw);
  if (!parsed.success) throw invalid(parsed.error.issues);
  return parsed.data;
}

let warnedNoSalt = false;

/**
 * First-party analytics from the tracker in src/lib/analytics. Answers 204 at once; the rows are written after the
 * response, so a slow database never holds a visitor's page. The raw IP is used only for the rate limit and the
 * daily salted hash, and is never stored.
 */
export async function POST(request: NextRequest): Promise<Response> {
  return handle("track", async () => {
    if (optedOut(request.headers)) return noContent();
    const salt = analyticsSalt();
    if (!salt) {
      if (!warnedNoSalt) log.warn("analytics.disabled", { reason: "ANALYTICS_SALT is not set" });
      warnedNoSalt = true;
      return noContent();
    }
    const ip = clientIp(request);
    // A venue puts a whole hall behind one Wi-Fi address: 200 phones with a 15 s heartbeat is about 800 a minute.
    await enforceLimit(rateLimiter("track-ip", 1_200, "1 m"), ip, TOO_MANY);
    const batch = await readBatch(request);
    const facts = { userAgent: request.headers.get("user-agent") ?? "", ip, geo: geoFrom(request.headers), now: new Date() };
    after(async () => {
      try {
        await writeBatch(getDatabase(), buildRows(batch, facts, salt));
      } catch (error) {
        log.warn("analytics.write_failed", { error, items: batch.e.length });
      }
    });
    return noContent();
  });
}

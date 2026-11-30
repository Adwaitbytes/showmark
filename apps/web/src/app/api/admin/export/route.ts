import type { NextRequest } from "next/server";
import { z } from "zod";
import { toCsv } from "@/server/analytics/csv";
import { NO_INDEX, requireAdminRequest } from "@/server/analytics/guard";
import { exportEvents, exportSessions, RANGE_KEYS, resolveRange } from "@/server/analytics/queries";
import { getDatabase } from "@/server/db/client";
import { handle, parseWith } from "@/server/http";

const querySchema = z.object({ range: z.enum(RANGE_KEYS).default("7d"), kind: z.enum(["sessions", "events"]).default("sessions") });

const iso = (ms: number) => new Date(ms).toISOString();

/** CSV of sessions or events for the dashboard's selected range. Team only. */
export async function GET(request: NextRequest): Promise<Response> {
  return handle("admin.export", async () => {
    await requireAdminRequest();
    const { range: key, kind } = parseWith(querySchema, Object.fromEntries(request.nextUrl.searchParams));
    const range = resolveRange(key, new Date());
    const { db } = getDatabase();
    let csv: string;
    if (kind === "sessions") {
      const rows = await exportSessions(db, range.from, range.to);
      csv = toCsv(
        ["session_id", "visitor_id", "started_at", "last_seen_at", "pages", "engaged_ms", "entry_path", "country", "region", "city", "device", "os", "browser", "screen", "language", "timezone", "referrer", "utm", "checked_in", "wallet", "bot"],
        rows.map((s) => [s.id, s.visitorId, iso(s.startedAt), iso(s.lastSeenAt), s.pages, Math.round(s.engagedMs), s.entryPath, s.country, s.region, s.city, s.device, s.os, s.browser, s.screen, s.language, s.timezone, s.referrer, s.utm, s.checkedIn, s.wallet, s.isBot]),
      );
    } else {
      const rows = await exportEvents(db, range.from, range.to);
      csv = toCsv(
        ["event_id", "session_id", "visitor_id", "at", "kind", "name", "path", "ms", "scroll", "props", "bot"],
        rows.map((e) => [e.id, e.sessionId, e.visitorId, iso(e.at), e.kind, e.name, e.path, e.ms, e.scroll, e.props ? JSON.stringify(e.props) : null, e.isBot]),
      );
    }
    const stamp = new Date().toISOString().slice(0, 10);
    return new Response(csv, {
      status: 200,
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="showmark-${kind}-${key}-${stamp}.csv"`,
        "cache-control": "private, no-store",
        ...NO_INDEX,
      },
    });
  });
}

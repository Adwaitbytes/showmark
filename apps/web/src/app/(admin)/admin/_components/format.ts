import { DISPLAY_TIME_ZONE, DISPLAY_TIME_ZONE_LABEL, formatCount } from "@/ui/format";

// Formatting for the team dashboard. Times are IST and say so, like everywhere else in Showmark.

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: DISPLAY_TIME_ZONE });
const dayTime = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: DISPLAY_TIME_ZONE });
const hourLabel = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: DISPLAY_TIME_ZONE });
const dayLabel = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: DISPLAY_TIME_ZONE });
const regions = new Intl.DisplayNames(["en"], { type: "region" });

/** "14:02:31" in IST. */
export function formatClock(ms: number): string {
  return clock.format(new Date(ms));
}

/** "30 Nov, 14:02 IST". */
export function formatDayTime(ms: number): string {
  return `${dayTime.format(new Date(ms))} ${DISPLAY_TIME_ZONE_LABEL}`;
}

export function formatBucket(ms: number, bucket: "hour" | "day"): string {
  return bucket === "hour" ? hourLabel.format(new Date(ms)) : dayLabel.format(new Date(ms));
}

/** "45 s", "3 min 20 s", "2 h 5 min". */
export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return seconds % 60 === 0 ? `${minutes} min` : `${minutes} min ${seconds % 60} s`;
  const hours = Math.floor(minutes / 60);
  return minutes % 60 === 0 ? `${hours} h` : `${hours} h ${minutes % 60} min`;
}

/** Milliseconds with one decimal second when short: "840 ms", "2.4 s". */
export function formatMs(ms: number | null): string {
  if (ms === null) return "None yet";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)} s`;
  return formatDuration(ms);
}

/** "India" from "IN"; unknown codes stay as they are. */
export function countryName(code: string | null): string {
  if (!code || code === "Unknown") return "Unknown";
  try {
    return regions.of(code) ?? code;
  } catch {
    // Not a region code Intl knows (for example a private test value): show the code.
    return code;
  }
}

export function place(city: string | null, country: string | null): string {
  const name = countryName(country);
  return city ? `${city}, ${name}` : name;
}

export type Trend = { direction: "up" | "down" | "flat" | "new"; text: string };

/** How a number moved against the previous period, in words. */
export function trend(current: number, previous: number | null, kind: "count" | "share" = "count"): Trend | null {
  if (previous === null) return null;
  if (kind === "share") {
    const points = Math.round((current - previous) * 100);
    if (points === 0) return { direction: "flat", text: "Same as before" };
    return { direction: points > 0 ? "up" : "down", text: `${Math.abs(points)} points ${points > 0 ? "higher" : "lower"}` };
  }
  if (previous === 0) return current === 0 ? { direction: "flat", text: "None before either" } : { direction: "new", text: "None the period before" };
  const change = Math.round(((current - previous) / previous) * 100);
  if (change === 0) return { direction: "flat", text: "Same as before" };
  return { direction: change > 0 ? "up" : "down", text: `${formatCount(Math.abs(change))}% ${change > 0 ? "up" : "down"}` };
}

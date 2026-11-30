import type { TrackUtm } from "./protocol";

// What the tracker is allowed to keep from a URL or a piece of page text. Shared by the browser and the server,
// which runs the same rules again on everything it receives.
//
// - Fragments are dropped: door links carry the ticket key after `#`.
// - The door path /c/{eventId}.{issuedAt}.{doorSig} carries a signature, so it is reduced to /c/[token].
// - Query values are dropped except utm_*, which are returned separately; the keys stay so /deck?notes reads as such.
// - Hex runs longer than an address (signatures, keys, hashes) and long opaque tokens are masked.

const LONG_HEX = /(0x)?[0-9a-fA-F]{41,}/g;
const OPAQUE_SEGMENT = /^[A-Za-z0-9_.~-]{48,}$/;
const UTM_KEYS = ["source", "medium", "campaign", "term", "content"] as const;

export const MAX_PATH = 200;
export const MAX_LABEL = 60;

/** Replaces signatures, keys and hashes with a marker. Wallet addresses (40 hex) are public and kept. */
export function maskSecrets(text: string): string {
  return text.replace(LONG_HEX, "[hex]");
}

function cleanSegment(segment: string): string {
  if (OPAQUE_SEGMENT.test(segment)) return "[token]";
  return maskSecrets(segment);
}

export interface CleanUrl {
  path: string;
  utm: TrackUtm;
}

/** Path for analytics from a pathname and a search string (with or without the leading `?`). */
export function cleanPath(pathname: string, search = ""): CleanUrl {
  const bare = pathname.split("#")[0].split("?")[0] || "/";
  let path: string;
  if (/^\/c\/[^/]+/.test(bare)) path = "/c/[token]";
  else path = bare.split("/").map(cleanSegment).join("/");

  const utm: TrackUtm = {};
  const keys: string[] = [];
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  for (const [key, value] of params) {
    const lower = key.toLowerCase();
    const utmKey = UTM_KEYS.find((k) => lower === `utm_${k}`);
    if (utmKey) {
      const v = maskSecrets(value).trim().slice(0, 80);
      if (v) utm[utmKey] = v;
      continue;
    }
    const safeKey = maskSecrets(key).slice(0, 32);
    if (safeKey && !keys.includes(safeKey)) keys.push(safeKey);
  }
  keys.sort();
  const query = keys.length > 0 ? `?${keys.slice(0, 8).join("&")}` : "";
  return { path: `${path}${query}`.slice(0, MAX_PATH), utm };
}

/** The event id from a door path, `/c/123.1732...` gives `123`, so check-ins can be grouped by event. */
export function doorEventId(pathname: string): string | null {
  const match = /^\/c\/(\d{1,20})\./.exec(pathname);
  return match ? match[1] : null;
}

/** Visible label for a click: whitespace collapsed, secrets masked, at most 60 characters. */
export function cleanLabel(text: string): string {
  const collapsed = maskSecrets(text.replace(/\s+/g, " ").trim());
  return collapsed.length > MAX_LABEL ? `${collapsed.slice(0, MAX_LABEL - 1)}…` : collapsed;
}

/** Host of a referrer URL when it is another site, otherwise null. */
export function referrerHost(referrer: string, ownHost: string): string | null {
  if (!referrer) return null;
  try {
    const host = new URL(referrer).host.toLowerCase();
    return host && host !== ownHost.toLowerCase() ? host.slice(0, 100) : null;
  } catch {
    // Not a URL (some in-app browsers send junk): treat as no referrer.
    return null;
  }
}

/** Where a link points, without query values or fragments: a path on this site, or `host` for another site. */
export function cleanHref(href: string, origin: string): string | undefined {
  try {
    const url = new URL(href, origin);
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    if (url.origin === origin) return cleanPath(url.pathname, url.search).path;
    return url.host.slice(0, 100);
  } catch {
    // Malformed href: record the click without a destination.
    return undefined;
  }
}

/** Error message for the dashboard: first line only, secrets masked, at most 200 characters. */
export function cleanErrorMessage(message: string): string {
  const first = message.split("\n")[0] ?? "";
  return maskSecrets(first).slice(0, 200) || "Unknown error";
}

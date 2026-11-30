// The wire format between the browser tracker and POST /api/track. Types only, so the tracker ships no schema
// library; the server validates every field with zod (src/server/analytics/schema.ts), bound to these types.

export type TrackPrimitive = string | number | boolean | null;
export type TrackProps = Record<string, TrackPrimitive>;

export interface TrackUtm {
  source?: string;
  medium?: string;
  campaign?: string;
  term?: string;
  content?: string;
}

/** Sent with every batch; the server uses it only when the session row is first written. */
export interface TrackContext {
  /** `390x844` */
  screen: string;
  viewport: string;
  lang: string;
  tz: string;
  theme: "light" | "dark";
  /** Host of an external referrer, or null for direct and internal visits. */
  ref: string | null;
  utm: TrackUtm;
}

export const VITALS = ["LCP", "INP", "CLS", "TTFB"] as const;
export type VitalName = (typeof VITALS)[number];

interface Base {
  /** Random id for this item; for `engage` it is the id of the pageview being updated. */
  id: string;
  /** Sanitized path (see sanitize.ts). */
  p: string;
  /** Client time, unix ms. */
  t: number;
}

export type TrackItem =
  | (Base & { k: "pageview" })
  /** Engaged ms and max scroll percent so far for one pageview. */
  | (Base & { k: "engage"; ms: number; sc: number })
  | (Base & { k: "event"; n: string; props?: TrackProps; ms?: number })
  | (Base & { k: "click"; role: "link" | "button"; label: string; href?: string })
  | (Base & { k: "error"; msg: string })
  /** CLS is sent multiplied by 1000 so every vital is a whole number. */
  | (Base & { k: "vital"; n: VitalName; v: number });

export interface TrackBatch {
  /** Visitor id (localStorage). */
  v: string;
  /** Session id (sessionStorage, renewed after 30 minutes idle). */
  s: string;
  c: TrackContext;
  e: TrackItem[];
}

export const TRACK_ENDPOINT = "/api/track";
export const MAX_BATCH_BYTES = 8 * 1024;
export const MAX_BATCH_ITEMS = 40;

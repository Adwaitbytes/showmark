import { z } from "zod";
import { MAX_BATCH_ITEMS, VITALS, type TrackBatch, type TrackItem } from "@/lib/analytics/protocol";
import { MAX_LABEL, MAX_PATH } from "@/lib/analytics/sanitize";

// Validation for POST /api/track. Everything the browser sends is hostile until it passes here: ids have a fixed
// alphabet, strings are bounded, numbers are finite and in range, and unknown keys are rejected.

const id = z.string().regex(/^[A-Za-z0-9_-]{8,40}$/);
const path = z.string().min(1).max(MAX_PATH).startsWith("/");
const time = z.number().int().min(0).max(8_640_000_000_000);
const short = (max: number) => z.string().max(max);
/** Named events are snake_case words, for example `checkin_succeeded`. */
const eventName = z.string().regex(/^[a-z][a-z0-9_]{1,47}$/);
const propValue = z.union([z.string().max(120), z.number().finite(), z.boolean(), z.null()]);
const props = z
  .record(z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,31}$/), propValue)
  .refine((value) => Object.keys(value).length <= 12, "at most 12 props");
const size = z.string().regex(/^\d{1,5}x\d{1,5}$/);

const base = { id, p: path, t: time };

const item = z.discriminatedUnion("k", [
  z.strictObject({ ...base, k: z.literal("pageview") }),
  z.strictObject({ ...base, k: z.literal("engage"), ms: z.number().int().min(0).max(86_400_000), sc: z.number().int().min(0).max(100) }),
  z.strictObject({ ...base, k: z.literal("event"), n: eventName, props: props.optional(), ms: z.number().int().min(0).max(86_400_000).optional() }),
  z.strictObject({ ...base, k: z.literal("click"), role: z.enum(["link", "button"]), label: short(MAX_LABEL), href: short(MAX_PATH).optional() }),
  z.strictObject({ ...base, k: z.literal("error"), msg: short(200) }),
  z.strictObject({ ...base, k: z.literal("vital"), n: z.enum(VITALS), v: z.number().int().min(0).max(600_000) }),
]) satisfies z.ZodType<TrackItem>;

export const trackBatchSchema = z.strictObject({
  v: id,
  s: id,
  c: z.strictObject({
    screen: size,
    viewport: size,
    lang: short(35),
    tz: short(64),
    theme: z.enum(["light", "dark"]),
    ref: short(100).nullable(),
    utm: z.strictObject({
      source: short(80).optional(),
      medium: short(80).optional(),
      campaign: short(80).optional(),
      term: short(80).optional(),
      content: short(80).optional(),
    }),
  }),
  e: z.array(item).min(1).max(MAX_BATCH_ITEMS),
}) satisfies z.ZodType<TrackBatch>;

export type ValidBatch = z.output<typeof trackBatchSchema>;

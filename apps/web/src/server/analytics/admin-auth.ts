import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

// The team dashboard's sign in. One shared password (ADMIN_PASSWORD) and a signed cookie, built the same way as the
// wallet session in src/server/auth/session.ts: `v1.<base64url(payload)>.<base64url(HMAC-SHA256)>` through WebCrypto,
// keyed by ADMIN_SESSION_SECRET. Rotating that secret signs everyone out.

export const ADMIN_COOKIE = "sm_admin";
export const ADMIN_SESSION_SECONDS = 12 * 60 * 60;
export const ADMIN_LOGIN_PATH = "/admin/login";

export interface AdminSession {
  /** Unix seconds when the password was entered. */
  issuedAt: number;
  /** Unix seconds when the cookie stops working. */
  expiresAt: number;
}

const payloadSchema = z.strictObject({ sub: z.literal("admin"), iat: z.number().int().positive(), exp: z.number().int().positive() });

const encoder = new TextEncoder();
const keys = new Map<string, Promise<CryptoKey>>();

function hmacKey(secret: string): Promise<CryptoKey> {
  let key = keys.get(secret);
  if (!key) {
    key = crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
    keys.set(secret, key);
  }
  return key;
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
  const buffer = Buffer.from(text, "base64url");
  const out = new Uint8Array(new ArrayBuffer(buffer.length));
  out.set(buffer);
  return out;
}

/**
 * Compares the submitted password with the configured one in constant time. Both sides are hashed first so the
 * comparison never depends on, or reveals, the length of either.
 */
export function passwordMatches(submitted: string, expected: string): boolean {
  const a = createHash("sha256").update(submitted, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

export function newAdminSession(now: number): AdminSession {
  return { issuedAt: now, expiresAt: now + ADMIN_SESSION_SECONDS };
}

export async function signAdminSession(session: AdminSession, secret: string): Promise<string> {
  const body = Buffer.from(JSON.stringify({ sub: "admin", iat: session.issuedAt, exp: session.expiresAt })).toString("base64url");
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(`v1.${body}`)));
  return `v1.${body}.${Buffer.from(mac).toString("base64url")}`;
}

/** The session when the cookie is authentic and unexpired at `now` (unix seconds), otherwise null. */
export async function verifyAdminSession(cookie: string | undefined, secret: string, now: number): Promise<AdminSession | null> {
  if (!cookie) return null;
  const parts = cookie.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return null;
  const [, body, macText] = parts;
  const mac = fromBase64Url(macText);
  const raw = fromBase64Url(body);
  if (!mac || !raw) return null;
  // crypto.subtle.verify compares in constant time.
  const authentic = await crypto.subtle.verify("HMAC", await hmacKey(secret), mac, encoder.encode(`v1.${body}`));
  if (!authentic) return null;
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder().decode(raw));
  } catch {
    // Authentic but unreadable can only mean a format change: treat as signed out.
    return null;
  }
  const parsed = payloadSchema.safeParse(json);
  if (!parsed.success) return null;
  const { iat, exp } = parsed.data;
  if (now >= exp || exp - iat > ADMIN_SESSION_SECONDS || iat > now + 60) return null;
  return { issuedAt: iat, expiresAt: exp };
}

export function adminCookieHeader(value: string, maxAgeSeconds: number): string {
  return `${ADMIN_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${Math.max(0, maxAgeSeconds)}`;
}

export function clearAdminCookieHeader(): string {
  return `${ADMIN_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

/** Login and logout are form posts; a request whose Origin names another site is refused. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    // An Origin header that is not a URL is not this site.
    return false;
  }
}

import { afterEach, describe, expect, it } from "vitest";
import { MemoryRateLimiter, rateLimiter, resetRateLimiters } from "../kv";
import {
  ADMIN_SESSION_SECONDS,
  adminCookieHeader,
  clearAdminCookieHeader,
  newAdminSession,
  passwordMatches,
  sameOrigin,
  signAdminSession,
  verifyAdminSession,
} from "./admin-auth";

const SECRET = "a-test-secret-that-is-at-least-32-characters-long";
const NOW = 1_795_000_000;

describe("passwordMatches", () => {
  it("accepts the exact password only", () => {
    expect(passwordMatches("correct horse battery", "correct horse battery")).toBe(true);
    expect(passwordMatches("correct horse batter", "correct horse battery")).toBe(false);
    expect(passwordMatches("", "correct horse battery")).toBe(false);
    expect(passwordMatches("Correct horse battery", "correct horse battery")).toBe(false);
  });

  it("compares inputs of any length without throwing", () => {
    expect(passwordMatches("x".repeat(5_000), "short-password")).toBe(false);
  });
});

describe("admin session cookie", () => {
  it("round trips and lasts 12 hours", async () => {
    const session = newAdminSession(NOW);
    const cookie = await signAdminSession(session, SECRET);
    expect(cookie).toMatch(/^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    expect(await verifyAdminSession(cookie, SECRET, NOW + 60)).toEqual(session);
    expect(session.expiresAt - session.issuedAt).toBe(ADMIN_SESSION_SECONDS);
    expect(await verifyAdminSession(cookie, SECRET, session.expiresAt)).toBeNull();
  });

  it("rejects another secret, a tampered body, and garbage", async () => {
    const cookie = await signAdminSession(newAdminSession(NOW), SECRET);
    expect(await verifyAdminSession(cookie, `${SECRET}-rotated`, NOW)).toBeNull();
    const [v, , mac] = cookie.split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "admin", iat: NOW, exp: NOW + 10 * ADMIN_SESSION_SECONDS })).toString("base64url");
    expect(await verifyAdminSession(`${v}.${forged}.${mac}`, SECRET, NOW)).toBeNull();
    expect(await verifyAdminSession("v1.@@.@@", SECRET, NOW)).toBeNull();
    expect(await verifyAdminSession(undefined, SECRET, NOW)).toBeNull();
  });

  it("refuses a correctly signed cookie that claims more than 12 hours", async () => {
    const cookie = await signAdminSession({ issuedAt: NOW, expiresAt: NOW + 2 * ADMIN_SESSION_SECONDS }, SECRET);
    expect(await verifyAdminSession(cookie, SECRET, NOW + 1)).toBeNull();
  });

  it("is httpOnly, Secure and SameSite=Strict on path /", () => {
    const header = adminCookieHeader("value", ADMIN_SESSION_SECONDS);
    expect(header).toBe("sm_admin=value; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200");
    expect(clearAdminCookieHeader()).toContain("Max-Age=0");
  });
});

describe("sameOrigin", () => {
  const post = (headers: Record<string, string>) => new Request("https://showmark.app/api/admin/login", { method: "POST", headers });

  it("allows this site and refuses others", () => {
    expect(sameOrigin(post({ origin: "https://showmark.app" }))).toBe(true);
    expect(sameOrigin(post({ origin: "https://evil.example" }))).toBe(false);
    expect(sameOrigin(post({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(sameOrigin(post({}))).toBe(true);
  });
});

describe("login rate limit", () => {
  afterEach(() => resetRateLimiters());

  it("allows five attempts per ten minutes per IP, then refuses until the window passes", async () => {
    let now = 0;
    const limiter = new MemoryRateLimiter(5, 10 * 60_000, () => now);
    for (let i = 0; i < 5; i++) expect((await limiter.limit("203.0.113.7")).success).toBe(true);
    const blocked = await limiter.limit("203.0.113.7");
    expect(blocked.success).toBe(false);
    expect(blocked.reset).toBe(10 * 60_000);
    expect((await limiter.limit("198.51.100.1")).success).toBe(true);
    now = 10 * 60_000 + 1;
    expect((await limiter.limit("203.0.113.7")).success).toBe(true);
  });

  it("is what the login route builds when Redis is not configured outside production", async () => {
    const limiter = rateLimiter("admin-login", 5, "10 m");
    const results = [];
    for (let i = 0; i < 6; i++) results.push((await limiter.limit("192.0.2.1")).success);
    expect(results).toEqual([true, true, true, true, true, false]);
  });
});

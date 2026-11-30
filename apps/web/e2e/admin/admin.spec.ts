import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

// Each run signs in from its own pretend address so the 5 per 10 minutes login limit never blocks a rerun. Locally
// the server reads x-real-ip; on Vercel the edge overwrites it, so this cannot be used to dodge the limit there.
test.use({ extraHTTPHeaders: { "x-real-ip": `e2e-${randomUUID()}` } });

async function signIn(page: Page, password: string) {
  await page.goto("/admin/login");
  await page.getByLabel("Team password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("team dashboard sign in", () => {
  test("sends a visitor without a session from /admin to the sign in form", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(page.getByRole("heading", { name: "Team dashboard" })).toBeVisible();
  });

  test("marks the dashboard noindex", async ({ page, request }) => {
    await page.goto("/admin/login");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    const exported = await request.get("/api/admin/export?range=today&kind=sessions");
    expect(exported.status()).toBe(401);
    expect(exported.headers()["x-robots-tag"]).toContain("noindex");
  });

  test("rejects a wrong password", async ({ page, context }) => {
    await signIn(page, "definitely-not-the-team-password");
    await expect(page).toHaveURL(/\/admin\/login\?error=wrong$/);
    await expect(page.getByText("That password did not match")).toBeVisible();
    expect((await context.cookies()).find((c) => c.name === "sm_admin")).toBeUndefined();
  });

  test("accepts the right password, then signs out", async ({ page, context }) => {
    const password = process.env.ADMIN_PASSWORD;
    test.skip(!password, "ADMIN_PASSWORD is not in this test process's environment");
    await signIn(page, password ?? "");
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Who is here, and what they do" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Live now" })).toBeVisible();

    const cookie = (await context.cookies()).find((c) => c.name === "sm_admin");
    expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Strict", path: "/" });
    expect((cookie?.expires ?? 0) - Date.now() / 1000).toBeGreaterThan(11.9 * 60 * 60);

    await page.getByRole("link", { name: "7 days" }).click();
    await expect(page).toHaveURL(/range=7d/);
    await expect(page.getByRole("heading", { name: "Headline numbers" })).toBeVisible();

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/admin\/login\?signed_out=1$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });
});

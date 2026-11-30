import { expect, test, type Page } from "@playwright/test";

// The tracker's requests are answered here, so these tests never write to a real database.

interface Batch {
  v: string;
  s: string;
  e: { k: string; p: string }[];
}

async function captureBatches(page: Page): Promise<Batch[]> {
  const batches: Batch[] = [];
  await page.route("**/api/track", async (route) => {
    batches.push(route.request().postDataJSON() as Batch);
    await route.fulfill({ status: 204 });
  });
  return batches;
}

test("posts a pageview once the page is idle, without cookies or the URL fragment", async ({ page, context }) => {
  const batches = await captureBatches(page);
  await page.goto("/privacy?utm_source=e2e&ref=abc#secret-fragment");
  await expect.poll(() => batches.length, { timeout: 20_000 }).toBeGreaterThan(0);

  const pageview = batches.flatMap((b) => b.e).find((item) => item.k === "pageview");
  expect(pageview?.p).toBe("/privacy?ref");
  expect(JSON.stringify(batches)).not.toContain("secret-fragment");
  expect(batches[0].v).toMatch(/^[A-Za-z0-9_-]{8,40}$/);
  expect((await context.cookies()).filter((c) => c.name.startsWith("showmark"))).toEqual([]);
});

for (const [name, property] of [
  ["Do Not Track", "doNotTrack"],
  ["Global Privacy Control", "globalPrivacyControl"],
] as const) {
  test(`sends nothing when ${name} is on`, async ({ page }) => {
    await page.addInitScript((prop) => {
      Object.defineProperty(Navigator.prototype, prop, { get: () => (prop === "doNotTrack" ? "1" : true), configurable: true });
    }, property);
    const batches = await captureBatches(page);
    await page.goto("/privacy");
    // The tracker would have loaded (idle timeout 4 s) and flushed (1 s) well within this window.
    await page.waitForTimeout(8_000);
    expect(batches).toEqual([]);
  });
}

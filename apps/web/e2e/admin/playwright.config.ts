import os from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

/**
 * Team dashboard sign in and the first-party tracker. Run from apps/web with the env loaded, so the test process
 * (and only it) can read ADMIN_PASSWORD:
 *
 *   set -a; . ./.env.local; set +a; pnpm exec playwright test -c e2e/admin/playwright.config.ts
 *
 * Uses a running server at ADMIN_E2E_URL when given, otherwise starts a dev server on port 3220.
 */
const port = Number(process.env.ADMIN_E2E_PORT ?? 3220);
const baseURL = process.env.ADMIN_E2E_URL ?? `http://localhost:${port}`;

export default defineConfig({
  testDir: ".",
  testMatch: /.*\.spec\.ts$/,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  outputDir: path.join(os.tmpdir(), "showmark-admin-e2e"),
  use: { baseURL, trace: "retain-on-failure", ...devices["Desktop Chrome"] },
  webServer: process.env.ADMIN_E2E_URL
    ? undefined
    : {
        command: `pnpm next dev --port ${port}`,
        url: `${baseURL}/privacy`,
        reuseExistingServer: true,
        cwd: "../..",
        timeout: 180_000,
      },
});

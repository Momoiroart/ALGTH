import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { defineConfig } from "@playwright/test";

// Relief hotfix gate (1 Nov): the review specs against a production build served with the hosted site's headers
// (scripts/local-csp-server.mjs), so a CSP break shows locally. PW_PORT default 5178.
// Run from platform/: $env:REVIEW_TOPIC='hotfix-csp'; npx playwright test --config playwright.csp.config.ts --project=desktop
const testPort = Number(process.env.PW_PORT || 5178);
if (!process.env.REVIEW_DIR) {
  const gitDir = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim();
  const stamp = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 16).replace("T", "_").replace(":", "");
  const topic = (process.env.REVIEW_TOPIC || "hotfix-csp").replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
  process.env.REVIEW_DIR = join(dirname(resolve(gitDir)), "review", `${stamp}_${topic}`);
}

export default defineConfig({
  testDir: "./tests/review",
  testMatch: ["**/hotfix-csp.review.ts", "**/hotfix-dark.review.ts", "**/desert-c0-gate.review.ts"],
  outputDir: "./test-results/csp",
  timeout: 600_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: [["list"]],
  globalTeardown: "./tests/review/build-index.ts",
  use: {
    baseURL: `http://127.0.0.1:${testPort}`,
    browserName: "chromium",
    ...(process.env.PW_EXECUTABLE
      ? { launchOptions: { executablePath: process.env.PW_EXECUTABLE } }
      : { channel: "msedge" }),
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "wide", use: { viewport: { width: 1920, height: 1080 } } },
    { name: "tablet", use: { viewport: { width: 834, height: 1112 }, isMobile: true, hasTouch: true } },
    { name: "phone", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: "node scripts/local-csp-server.mjs",
    url: `http://127.0.0.1:${testPort}`,
    reuseExistingServer: false,
    timeout: 600_000,
  },
});
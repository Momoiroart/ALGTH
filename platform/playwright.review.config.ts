import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { defineConfig } from "@playwright/test";

// Browser tests start their own server on PW_PORT (default 5176), so a dev server left running
// on 5176 for the Owner does not block a test run.
const testPort = Number(process.env.PW_PORT || 5176);

// Owner review packs: `pnpm review [topic]` (topic via REVIEW_TOPIC) captures the screens in
// tests/review/*.review.ts at desktop and phone size into <main repo>/review/<date>_<time>_<topic>/
// with an index page. Always the main checkout's review/ folder, even when run from a worktree.
if (!process.env.REVIEW_DIR) {
  const gitDir = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim();
  const stamp = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 16).replace("T", "_").replace(":", "");
  const topic = (process.env.REVIEW_TOPIC || "review").replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
  process.env.REVIEW_DIR = join(dirname(resolve(gitDir)), "review", `${stamp}_${topic}`);
}

export default defineConfig({
  testDir: "./tests/review",
  testMatch: ["**/*.review.ts"],
  outputDir: "./test-results/review",
  timeout: 90_000,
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
    { name: "tablet", use: { viewport: { width: 834, height: 1112 }, isMobile: true, hasTouch: true } },
    { name: "phone", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: "node scripts/local-test-server.mjs",
    url: `http://127.0.0.1:${testPort}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { defineConfig } from "@playwright/test";
import { HostedTargetError, checkReviewDir, hostedTarget, reviewFolderName } from "./scripts/review/hosted-deck";

// Hosted boss-preview review deck (Relief). From platform/, PowerShell:
//   $env:HOSTED_URL = 'https://<site>.netlify.app'; $env:RELEASE_SHA = '<40-hex>'
//   pnpm exec playwright test --config playwright.hosted-review.config.ts
// The public test runs signed out at desktop/tablet/phone. The 'owner' test opens a visible browser: for each role
// (admin, teacher, parent, student) the Owner signs in by hand; the harness never reads or fills a password.
// Dry run of the harness against the local demo: $env:HOSTED_DRY_RUN = '1'; $env:HOSTED_URL = 'http://127.0.0.1:5175'.
// No webServer: this config never starts, stops or resets anything. Anything but the two targets is refused here,
// before any test runs (scripts/review/hosted-deck.ts).
const target = hostedTarget(process.env);
// A failed test would otherwise get error-context.md with an ARIA snapshot of the page, and Playwright's snapshot
// includes the value of <input type="password">. Off for this run (inherited by the workers).
process.env.PLAYWRIGHT_NO_COPY_PROMPT = "1";

// Same pack location as playwright.review.config.ts: <main checkout>/review/<Bangkok date>_<time>_<topic>/, even when
// run from a worktree. Topic from REVIEW_TOPIC (default boss-preview-hosted); a dry run's folder ends in -dry-run.
if (!process.env.REVIEW_DIR) {
  const gitDir = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim();
  process.env.REVIEW_DIR = join(dirname(resolve(gitDir)), "review", reviewFolderName(new Date(), process.env.REVIEW_TOPIC, target.dryRun));
} else {
  checkReviewDir(process.env.REVIEW_DIR, process.env.REVIEW_TOPIC, target.dryRun);
}
// Earlier packs are kept: a folder that already holds captures is never appended to (checked once per run; the
// workers inherit the marker with the folder name).
if (process.env.HOSTED_REVIEW_FRESH !== process.env.REVIEW_DIR) {
  if (existsSync(join(process.env.REVIEW_DIR, "manifest.jsonl"))) throw new HostedTargetError("This review folder already holds captures. Run again in a new minute or give a new REVIEW_DIR; earlier packs are kept. Nothing was run.");
  process.env.HOSTED_REVIEW_FRESH = process.env.REVIEW_DIR;
}

const browser = process.env.PW_EXECUTABLE
  ? { launchOptions: { executablePath: process.env.PW_EXECUTABLE } }
  : { channel: "msedge" };

export default defineConfig({
  testDir: "./tests/review",
  testMatch: ["**/boss-preview-hosted.review.ts"],
  outputDir: "./test-results/hosted-review",
  timeout: 180_000,
  expect: { timeout: 15_000 },
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  globalTeardown: "./tests/review/boss-preview-hosted.teardown.ts",
  use: {
    baseURL: target.url,
    browserName: "chromium",
    ...browser,
    // Only the explicit viewport captures: no trace, video or failure screenshot can hold a sign-in page.
    trace: "off",
    video: "off",
    screenshot: "off",
    reducedMotion: "reduce",
    timezoneId: "Asia/Bangkok",
  },
  projects: [
    { name: "desktop", grep: /@hosted-public/, use: { viewport: { width: 1440, height: 900 } } },
    { name: "tablet", grep: /@hosted-public/, use: { viewport: { width: 834, height: 1112 }, isMobile: true, hasTouch: true } },
    { name: "phone", grep: /@hosted-public/, use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    // One visible browser for the Owner's four sign-ins (headless only in a dry run). Signed-in tablet and phone
    // images are this desktop context resized; the evidence scope says so.
    { name: "owner", grep: /@hosted-owner/, use: { viewport: { width: 1440, height: 900 }, headless: target.dryRun } },
  ],
});

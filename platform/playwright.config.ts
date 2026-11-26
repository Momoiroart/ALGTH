import { defineConfig } from "@playwright/test";

// Browser tests start their own server on PW_PORT (default 5176), so a dev server left running
// on 5176 for the Owner does not block a test run.
const testPort = Number(process.env.PW_PORT || 5176);

export default defineConfig({
  testDir: "./tests",
  testMatch: ["**/foundation.spec.ts", "**/learning.spec.ts", "**/operations.spec.ts", "**/workflow.spec.ts", "**/calendar-errors.spec.ts", "**/teacher-account.spec.ts", "**/ops-auth-refresh.spec.ts", "**/dense-calendar.spec.ts", "**/posn-lesson.spec.ts", "**/posn-batch1.spec.ts", "**/posn-batch2.spec.ts", "**/posn-batch3.spec.ts", "**/posn-batch3b.spec.ts", "**/calendar-cancel.spec.ts", "**/logs-selection.spec.ts", "**/calendar-navigation.spec.ts", "**/calendar-bounds.spec.ts", "**/operations-navigation.spec.ts", "**/urgent-class-options.spec.ts", "**/urgent-new-class.spec.ts", "**/urgent-new-class-live.spec.ts", "**/operations-refresh.spec.ts", "**/class-review.spec.ts", "**/class-decline.spec.ts", "**/class-decline-live.spec.ts", "**/recovery-focus.spec.ts", "**/core-followup-integration.spec.ts", "**/import-staging.spec.ts", "**/ops-first-w4.spec.ts", "**/staff-password-w4.spec.ts", "**/class-browser.spec.ts", "**/payroll-export.spec.ts", "**/admin-default-home.spec.ts", "**/cast-visual.spec.ts"],
  // Payroll export uses read-only browser mocks with real local synthetic sign-in.
  // Class-browser scale checks use synthetic hundreds-class fixtures with exact-ID cleanup.
  // Live staff-password flows use disposable UI-provisioned accounts in the exclusive demo window.
  // Their spec disables screenshots/traces so temporary card passwords stay in memory.
  outputDir: "./test-results/platform",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  workers: 2,
  fullyParallel: true,
  reporter: [
    ["list"],
    ["html", { outputFolder: "test-results/platform-report", open: "never" }],
  ],
  use: {
    baseURL: `http://127.0.0.1:${testPort}`,
    browserName: "chromium",
    channel: "msedge",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "tablet", use: { viewport: { width: 834, height: 1112 }, isMobile: true, hasTouch: true } },
    // Emulation cannot certify a physical phone's keyboard, memory or touch hardware.
    {
      name: "phone",
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: "node scripts/local-test-server.mjs",
    url: `http://127.0.0.1:${testPort}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

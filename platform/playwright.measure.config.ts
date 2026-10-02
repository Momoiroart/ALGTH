import { defineConfig } from '@playwright/test';

// Playwright 1.63 otherwise writes an automatic DOM snapshot on failure even with trace/screenshots off.
// Errors in this harness contain only fixed categories/counts; never persist displayed operation rows.
process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';

// Root owns execution. Existing built public-demo preview only: no webServer, reset, migration or SQL fixture.
export default defineConfig({
  testDir: './tests/measure', testMatch: '**/operations.measure.ts',
  fullyParallel: false, workers: 1, retries: 0, forbidOnly: true,
  timeout: 15 * 60_000, expect: { timeout: 30_000 }, reporter: 'line',
  outputDir: 'test-results/measure',
  use: { baseURL: 'http://127.0.0.1:5175', channel: 'msedge', headless: true,
    trace: 'off', video: 'off', screenshot: 'off', serviceWorkers: 'block', acceptDownloads: false },
});

import { defineConfig } from '@playwright/test';
import base from './playwright.review.config';

// Reuse numbered capture/deck infrastructure against the already-running exact built preview.
// No second dev server and no data reset. Explicit loopback URL prevents hosted execution.
export default defineConfig({
  ...base,
  testMatch: ['**/tranche3-live-after.review.ts'],
  timeout: 90_000,
  use: { ...base.use, baseURL: 'http://127.0.0.1:5176', channel: undefined },
  webServer: undefined,
});

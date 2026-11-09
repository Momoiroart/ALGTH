import { basename, join } from 'node:path';
import { tmpdir } from 'node:os';
import { defineConfig } from '@playwright/test';
import review from './playwright.csp.config';

// Reuse the accepted numbered gallery, capture support and local CSP build server.
// A new pack builds its own candidate. Never silently reuse an older shared bundle.
delete process.env.CSP_REUSE;
const tag = `sleep1109-${basename(process.env.REVIEW_DIR!).replace(/[^a-z0-9-]/gi, '-').slice(0, 90)}`;
process.env.CSP_BUILD_TAG = tag;
process.env.SLEEP1109_BUILD_DIR = join(tmpdir(), tag);

export default defineConfig(review, {
  // Each Sleep1109 spec skips unless REVIEW_TOPIC names it, so one pack holds one gate.
  testMatch: ['**/sleep1109-*.review.ts'],
  outputDir: './test-results/sleep1109',
  use: { ...review.use, screenshot: 'off', video: 'off', trace: 'off' },
  projects: [
    ...review.projects!,
    { name: 'school-laptop', use: { viewport: { width: 1366, height: 657 } } },
  ],
});

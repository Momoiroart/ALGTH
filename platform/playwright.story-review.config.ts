import { defineConfig } from '@playwright/test';
import review from './playwright.review.config';

// Uses the accepted review deck format against an already-built local preview.
// The single allowlisted spec mocks every backend call; no Supabase process is started.
const baseURL = process.env.GATE_URL || 'http://127.0.0.1:5231';
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(baseURL).hostname)) {
  throw new Error('Story review requires a loopback preview.');
}
export default defineConfig({
  ...review,
  testMatch: ['**/story-learning-r12.review.ts'],
  webServer: undefined,
  use: { ...review.use, baseURL },
  projects: [
    ...review.projects!,
    { name: 'user-2048', grep: / - en - /, use: { viewport: { width: 2048, height: 1152 } } },
  ],
});

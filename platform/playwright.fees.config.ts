import base from './playwright.review.config';
// One school fee switch, so the deck runs one test at a time.
export default {
  ...base,
  testMatch: ['**/fees.review.ts'],
  webServer: undefined,
  workers: 1,
  fullyParallel: false,
  use: { ...base.use, baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:5189' },
};

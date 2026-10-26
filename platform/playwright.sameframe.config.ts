import base from './playwright.review.config';
export default {
  ...base,
  testMatch: ['**/same-frame-c.review.ts'],
  webServer: undefined,
  use: { ...base.use, baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:5176' },
};

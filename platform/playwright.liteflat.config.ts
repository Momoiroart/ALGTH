import base from './playwright.review.config';

// Lite flat-world deck on a preview (every backend request is browser-mocked, so any port works).
export default { ...base, testMatch: ['**/lite-flat.review.ts'], webServer: undefined, use: { ...base.use, baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:5193' } };

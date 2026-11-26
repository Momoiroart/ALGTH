import base from './playwright.config';

// Live smoke against the deployed tester site. No local server, no fixtures:
// it uses one of the synthetic tester accounts that already exist on the preview database.
// The destination is hardcoded on purpose — a synthetic password must never follow a redirect.
export default {
  ...base,
  testMatch: ['**/ck-live-smoke.spec.ts'],
  webServer: undefined,
  use: { ...base.use, baseURL: 'https://tester--algth-tester.netlify.app' },
};

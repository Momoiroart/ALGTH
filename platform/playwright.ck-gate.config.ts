import base from './playwright.config';
// Batch 1 B2: the Coding Knight student gate (sign-in -> play -> save -> reload -> complete -> XP once).
// Reuses the functional suite's local test server (local Supabase env, demo-target guard).
export default {
  ...base,
  testMatch: ['**/ck-student-gate.spec.ts'],
};

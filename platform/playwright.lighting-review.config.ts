import { defineConfig } from '@playwright/test';
import review from './playwright.review.config';

const baseURL = process.env.GATE_URL || 'http://127.0.0.1:5231';
process.env.REVIEW_TOPIC = 'journey-lighting-r12';
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(baseURL).hostname)) throw new Error('Lighting diagnostic requires loopback.');
export default defineConfig({
  ...review, testMatch: ['**/journey-lighting-r12.review.ts'], webServer: undefined,
  use: { ...review.use, baseURL }, projects: review.projects!.filter(project => project.name !== 'tablet'),
});

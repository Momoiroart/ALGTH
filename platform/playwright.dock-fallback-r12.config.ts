import { defineConfig } from '@playwright/test';
import review from './playwright.review.config';

const baseURL = process.env.GATE_URL || 'http://127.0.0.1:5231';
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(baseURL).hostname)) throw new Error('Dock fallback review is loopback only.');
export default defineConfig({ ...review, testMatch: ['**/dock-fallback-r12.review.ts'], webServer: undefined,
  use: { ...review.use, baseURL, serviceWorkers: 'block' } });

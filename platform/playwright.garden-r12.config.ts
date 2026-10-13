import { defineConfig } from '@playwright/test';
import review from './playwright.review.config';
const baseURL = process.env.GATE_URL || 'http://127.0.0.1:5231';
if (!['127.0.0.1', 'localhost'].includes(new URL(baseURL).hostname)) throw new Error('Loopback only');
export default defineConfig({ ...review, testMatch: ['**/scene-quality-r11-garden.review.ts', '**/garden-window-r12.review.ts'], webServer: undefined,
  use: { ...review.use, baseURL } });

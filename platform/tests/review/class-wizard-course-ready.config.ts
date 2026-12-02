import { defineConfig } from '@playwright/test';
import { isAbsolute, join } from 'node:path';

const baseURL = process.env.CLASS_WIZARD_BASE_URL;
if (!baseURL || !/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(baseURL) || !new URL(baseURL).port) {
  throw new Error('Set CLASS_WIZARD_BASE_URL to the dedicated loopback Vite URL.');
}
const output = process.env.CLASS_WIZARD_CAPTURE_DIR;
if (!output || !isAbsolute(output)) throw new Error('Set CLASS_WIZARD_CAPTURE_DIR to an absolute output directory.');

export default defineConfig({
  testDir: '.',
  testMatch: '**/class-wizard-course-ready.spec.ts',
  outputDir: join(output, 'playwright-results'),
  reporter: 'list',
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL,
    browserName: 'chromium',
    ...(process.env.PW_EXECUTABLE ? { launchOptions: { executablePath: process.env.PW_EXECUTABLE } } : { channel: 'msedge' }),
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
    colorScheme: 'light',
    timezoneId: 'Asia/Bangkok',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
});

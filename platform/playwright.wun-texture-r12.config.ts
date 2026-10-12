import { defineConfig } from '@playwright/test';
import review from './playwright.review.config';
export default defineConfig({ ...review, testMatch: ['**/journey-wun-texture-r12.review.ts'], webServer: undefined, projects: review.projects?.filter(project => ['desktop', 'phone'].includes(project.name!)) });

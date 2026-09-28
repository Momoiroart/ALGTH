import { defineConfig } from '@playwright/test';
import base from './playwright.config';
export default defineConfig({ ...base, testMatch: ['**/workflow.spec.ts', '**/calendar-errors.spec.ts', '**/teacher-account.spec.ts'], workers: 1, fullyParallel: false,
  outputDir: './test-results/workflow', reporter: [['list'],['html',{outputFolder:'test-results/workflow-report',open:'never'}]],
});

import { defineConfig, devices } from '@playwright/test';
// Browser/device emulation does not exercise a physical iOS/Android software keyboard.
const profiles = ['iPhone 13', 'iPhone 13 landscape', 'iPad (gen 7)', 'iPad (gen 7) landscape', 'Pixel 7'];
export default defineConfig({
  testDir: './tests', testMatch: '**/*.mobile.spec.js', outputDir: './test-results/mobile',
  timeout: 120000, workers: 2,
  use: { baseURL: 'http://127.0.0.1:4176', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: profiles.map(name => ({name, use:{...devices[name]}})),
  webServer: {command:'npm run build && npm run preview -- --port 4176 --strictPort',url:'http://127.0.0.1:4176',timeout:120000,reuseExistingServer:false},
  reporter:'list',
});

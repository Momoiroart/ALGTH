import {defineConfig,devices} from '@playwright/test';

export default defineConfig({
  testDir:'./tests',testMatch:'robot-experience.spec.js',outputDir:'./test-results/robot-experience',
  workers:2,timeout:90000,
  use:{baseURL:'http://127.0.0.1:4177',trace:'retain-on-failure',screenshot:'only-on-failure'},
  projects:[
    {name:'robot-chromium',use:{...devices['Desktop Chrome']}},
    {name:'robot-webkit',use:{...devices['iPhone 13']}},
  ],
  webServer:{command:'npm run build && npm run preview -- --port 4177 --strictPort',url:'http://127.0.0.1:4177',timeout:120000,reuseExistingServer:false},
  reporter:'list',
});

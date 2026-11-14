import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'http://127.0.0.1:5176';
const LESSON_URL = `${BASE_URL}/learn/lesson/f1600000-0000-4000-8000-000000000101`;
const USER = 'demo.student.ready';
const PASS = 'LocalDemo!2026';

const OUT_DIR = path.resolve('test-results/audit-track1');
if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

const VIEWPORTS = [
  { name: 'pc-1920', width: 1920, height: 1080, isMobile: false },
  { name: 'tablet-768', width: 768, height: 1024, isMobile: true },
  { name: 'phone-375', width: 375, height: 812, isMobile: true }
];

const LOCALES = ['en', 'th'];

async function runAudit() {
  console.log('=== STARTING LOCK 3 ADVERSARIAL VISUAL AUDIT: TRACK 1 ===');
  console.log(`Target URL: ${LESSON_URL}`);

  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true
  });

  const auditReport = [];

  for (const vp of VIEWPORTS) {
    for (const loc of LOCALES) {
      console.log(`\n--- Auditing Viewport: ${vp.name} | Locale: ${loc} ---`);
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile,
        hasTouch: vp.isMobile,
        locale: loc === 'th' ? 'th-TH' : 'en-US'
      });

      const page = await context.newPage();

      try {
        // Step 1: Sign in
        console.log('Navigating to /login...');
        await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle', timeout: 30000 });

        // Select language
        const langSwitch = page.locator('.language-switch select');
        if (await langSwitch.count() > 0 && await langSwitch.isVisible()) {
          await langSwitch.selectOption(loc);
        }

        // Reveal sign in form if sheet is closed
        const identifier = page.locator('#login-identifier');
        await identifier.waitFor({ state: 'attached', timeout: 10000 });
        if (!(await identifier.isVisible())) {
          const journeyBtn = page.locator('[data-journey-sign-in]');
          if (await journeyBtn.isVisible()) {
            await journeyBtn.click();
          }
        }
        await identifier.waitFor({ state: 'visible', timeout: 10000 });

        // Select student tab if visible
        const kindBtns = page.locator('.auth-kind button');
        if (await kindBtns.count() > 0 && await kindBtns.nth(0).isVisible()) {
          await kindBtns.nth(0).click();
        }

        // Fill credentials
        await identifier.fill(USER);
        await page.locator('#login-password').fill(PASS);
        await page.locator('form .auth-primary, form button[type="submit"]').click();

        await page.waitForURL(/\/(learn|family|teach|admin)/, { timeout: 15000 });
        console.log('Signed in successfully.');

        // Step 2: Navigate to lesson
        console.log(`Navigating to target lesson: ${LESSON_URL}...`);
        await page.goto(LESSON_URL, { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(2000); // Wait for WebGL & animations

        // Step 3: Inspect DOM & Metrics
        const metrics = await page.evaluate(() => {
          const body = document.body;
          const html = document.documentElement;
          const hasHorizScroll = html.scrollWidth > html.clientWidth || body.scrollWidth > body.clientWidth;

          // Scene checks
          const scene = document.querySelector('.py-scene');
          const sceneBox = scene ? scene.getBoundingClientRect() : null;
          const sceneStyle = scene ? window.getComputedStyle(scene) : null;

          // Canvas checks
          const canvas = document.querySelector('.py-scene canvas, [data-stage3d] canvas');
          const canvasBox = canvas ? canvas.getBoundingClientRect() : null;

          // Trek checks
          const trek = document.querySelector('.trek');
          const trekBox = trek ? trek.getBoundingClientRect() : null;

          // Flat cast or sprite checks
          const flatCast = document.querySelector('.py-scene-flat');
          const flatCastBox = flatCast ? flatCast.getBoundingClientRect() : null;

          // PracticeEntry checks (displacement check)
          const practice = document.querySelector('.practice-entry, [data-practice-entry]');
          const practiceBox = practice ? practice.getBoundingClientRect() : null;
          const player = document.querySelector('.py-player');
          const playerBox = player ? player.getBoundingClientRect() : null;

          // Actor / Pong check
          const pong = document.querySelector('[data-actor="pong"], .pong-cat, [data-actor], .trace-wun');

          return {
            hasHorizScroll,
            scrollWidth: html.scrollWidth,
            clientWidth: html.clientWidth,
            scene: {
              found: !!scene,
              width: sceneBox ? Math.round(sceneBox.width) : 0,
              height: sceneBox ? Math.round(sceneBox.height) : 0,
              minHeight: sceneStyle ? sceneStyle.minHeight : '',
              computedHeight: sceneStyle ? sceneStyle.height : ''
            },
            canvas: {
              found: !!canvas,
              width: canvasBox ? Math.round(canvasBox.width) : 0,
              height: canvasBox ? Math.round(canvasBox.height) : 0
            },
            trek: {
              found: !!trek,
              width: trekBox ? Math.round(trekBox.width) : 0,
              height: trekBox ? Math.round(trekBox.height) : 0
            },
            flatCast: {
              found: !!flatCast,
              height: flatCastBox ? Math.round(flatCastBox.height) : 0
            },
            practice: {
              found: !!practice,
              top: practiceBox ? Math.round(practiceBox.top) : 0
            },
            player: {
              found: !!player,
              top: playerBox ? Math.round(playerBox.top) : 0
            },
            pongFound: !!pong
          };
        });

        console.log('Audited Metrics:', JSON.stringify(metrics, null, 2));

        // Step 4: Capture Screenshot
        const shotPath = path.join(OUT_DIR, `audit-${vp.name}-${loc}.png`);
        await page.screenshot({ path: shotPath, fullPage: false });
        console.log(`Saved screenshot: ${shotPath}`);

        // Verify Assertions
        const passHeight = metrics.scene.height >= 240 || (metrics.canvas.found && metrics.canvas.height >= 240);
        const passScroll = !metrics.hasHorizScroll;
        const passDisplacement = !metrics.practice.found || (metrics.practice.top >= metrics.player.top);

        const resultEntry = {
          viewport: vp.name,
          locale: loc,
          metrics,
          passHeight,
          passScroll,
          passDisplacement,
          screenshot: shotPath
        };
        auditReport.push(resultEntry);

      } catch (err) {
        console.error(`Error during audit of ${vp.name} ${loc}:`, err.message);
        auditReport.push({
          viewport: vp.name,
          locale: loc,
          error: err.message
        });
      } finally {
        await context.close();
      }
    }
  }

  await browser.close();

  const reportPath = path.join(OUT_DIR, 'audit-summary.json');
  fs.writeFileSync(reportPath, JSON.stringify(auditReport, null, 2), 'utf8');
  console.log(`\nAudit complete! Summary saved to ${reportPath}`);
}

runAudit().catch(err => {
  console.error('Fatal audit failure:', err);
  process.exit(1);
});

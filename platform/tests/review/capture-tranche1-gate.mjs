import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PACK_DIR = 'D:/prototype1/review/2026-11-12_0100_tranche1-master-gate';
const DESKTOP_DIR = join(PACK_DIR, 'desktop');
const TABLET_DIR = join(PACK_DIR, 'tablet');
const PHONE_DIR = join(PACK_DIR, 'phone');

mkdirSync(DESKTOP_DIR, { recursive: true });
mkdirSync(TABLET_DIR, { recursive: true });
mkdirSync(PHONE_DIR, { recursive: true });

const manifestEntries = [];

function recordManifest(id, title, check, project, file) {
  manifestEntries.push({ id, title, check, project, file });
}

async function run() {
  console.log('Starting Playwright capture for Tranche 1 Master QA Gate...');
  const browser = await chromium.launch({
    headless: true,
  });

  const viewports = [
    { name: 'desktop', width: 1440, height: 900, dir: DESKTOP_DIR },
    { name: 'tablet', width: 834, height: 1112, dir: TABLET_DIR },
    { name: 'phone', width: 390, height: 844, dir: PHONE_DIR }
  ];

  // MOCK URLs
  const mockP1 = 'file:///D:/prototype1/docs/proposals/2026-11-10-claude-q9-first-slice-mock.html';
  const mockP2 = 'file:///D:/prototype1/docs/proposals/2026-11-10-hkico-desert-island-map-mock.html';
  const mockP3P4 = 'file:///D:/prototype1/docs/proposals/2026-11-11-tranche1-parent-class-wizard-mockup.html';

  for (const vp of viewports) {
    console.log(`Capturing ${vp.name} (${vp.width}x${vp.height})...`);
    const page = await browser.newPage({
      viewport: { width: vp.width, height: vp.height }
    });

    // -------------------------------------------------------------
    // PRIORITY 1: Split 3-Zone Workspace & Stepper Top Bar
    // -------------------------------------------------------------
    for (const locale of ['en', 'th']) {
      await page.goto(`${mockP1}?show=bar-a&lang=${locale}`);
      await page.waitForTimeout(400);

      const shotIdP1 = `01-p1-workspace-stepper-${locale}`;
      const shotFileP1 = `${vp.name}/${shotIdP1}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFileP1), fullPage: false });
      recordManifest(
        shotIdP1,
        `Priority 1: Student 3-Zone Workspace & Stepper Topbar (${locale.toUpperCase()})`,
        `Inspect pinned 56px topbar with 12px blur, active stage node with progress line, auto-play controls, and save status indicator. ${locale === 'th' ? 'ข้อความภาษาไทยตรวจแถบขั้นตอน 3 โซน' : 'English workspace layout.'}`,
        vp.name,
        shotFileP1
      );

      // Loader variant
      await page.goto(`${mockP1}?show=loader-a&lang=${locale}`);
      await page.waitForTimeout(400);
      const shotIdLoader = `02-p1-sand-boat-loader-${locale}`;
      const shotFileLoader = `${vp.name}/${shotIdLoader}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFileLoader), fullPage: false });
      recordManifest(
        shotIdLoader,
        `Priority 1: Sand Boat Loading Stage (${locale.toUpperCase()})`,
        `Inspect authentic Sand Boat illustration navigating dotted trail with animated progress bar and learning tip.`,
        vp.name,
        shotFileLoader
      );
    }

    // -------------------------------------------------------------
    // PRIORITY 2: HKICO Sand Seal Desert Expedition
    // -------------------------------------------------------------
    for (const locale of ['en', 'th']) {
      await page.goto(`${mockP2}?lang=${locale}`);
      await page.waitForTimeout(400);

      const shotIdP2 = `03-p2-hkico-sand-seal-map-${locale}`;
      const shotFileP2 = `${vp.name}/${shotIdP2}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFileP2), fullPage: false });
      recordManifest(
        shotIdP2,
        `Priority 2: HKICO Sand Seal Desert Island Map (${locale.toUpperCase()})`,
        `Inspect authentic HKICO past-paper runner, desert waypoint trail (Camp, Tent, Oasis, Yard), Pong riding the Sand Seal, and telemetry HUD overlay.`,
        vp.name,
        shotFileP2
      );
    }

    // -------------------------------------------------------------
    // PRIORITY 3: Parent Login & Invite Clarification
    // -------------------------------------------------------------
    for (const locale of ['en', 'th']) {
      await page.goto(`${mockP3P4}?lang=${locale}`);
      await page.waitForTimeout(500);

      // Scroll to parent auth section
      await page.evaluate(() => {
        const el = document.getElementById('parent-auth');
        if (el) el.scrollIntoView({ behavior: 'instant' });
      });
      await page.waitForTimeout(250);

      const shotIdP3 = `04-p3-parent-login-invite-${locale}`;
      const shotFileP3 = `${vp.name}/${shotIdP3}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFileP3), fullPage: false });
      recordManifest(
        shotIdP3,
        `Priority 3: Parent Login & Invite Clarification (${locale.toUpperCase()})`,
        `Inspect clear separation between Student Username Card vs Parent Email Account (≥10 chars), rebranded "Issue Replacement Password Card", and secure /invite flow.`,
        vp.name,
        shotFileP3
      );
    }

    // -------------------------------------------------------------
    // PRIORITY 4: Guided 4-Step Class Creation Wizard & Schedule Modes
    // -------------------------------------------------------------
    for (const locale of ['en', 'th']) {
      await page.goto(`${mockP3P4}?lang=${locale}`);
      await page.waitForTimeout(500);

      // Scroll to wizard section
      await page.evaluate(() => {
        const el = document.getElementById('class-wizard');
        if (el) el.scrollIntoView({ behavior: 'instant' });
      });
      await page.waitForTimeout(250);

      const shotIdP4 = `05-p4-guided-class-wizard-${locale}`;
      const shotFileP4 = `${vp.name}/${shotIdP4}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFileP4), fullPage: false });
      recordManifest(
        shotIdP4,
        `Priority 4: Guided 4-Step Class Creation Wizard (${locale.toUpperCase()})`,
        `Inspect prominent '+ Create New Class' wizard with progressive steps (Course, Schedule, Teachers, Review), 3 schedule modes, and live SalaryRevision teacher pay estimate.`,
        vp.name,
        shotFileP4
      );

      // Scroll to schedule modes & dynamic pay preview
      await page.evaluate(() => {
        const el = document.getElementById('schedule-modes');
        if (el) el.scrollIntoView({ behavior: 'instant' });
      });
      await page.waitForTimeout(250);

      const shotIdPay = `06-p4-schedule-modes-pay-${locale}`;
      const shotFilePay = `${vp.name}/${shotIdPay}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFilePay), fullPage: false });
      recordManifest(
        shotIdPay,
        `Priority 4: 3 Schedule Modes & SalaryRevision Pay Estimator (${locale.toUpperCase()})`,
        `Inspect Routine Weekly, Single Specific Date, and Intensive Daily Camp modes alongside real-time SalaryRevision calculation.`,
        vp.name,
        shotFilePay
      );
    }

    await page.close();
  }

  await browser.close();

  // Write manifest.jsonl
  const manifestContent = manifestEntries.map(e => JSON.stringify(e)).join('\n') + '\n';
  writeFileSync(join(PACK_DIR, 'manifest.jsonl'), manifestContent);
  console.log(`Manifest written (${manifestEntries.length} entries).`);
}

run().catch(err => {
  console.error('Capture failed:', err);
  process.exit(1);
});

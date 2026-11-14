import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PACK_DIR = 'D:/prototype1/review/2026-11-12_0330_tranche3-master-gate';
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
  console.log('Starting Playwright capture for Tranche 3 Master QA Gate...');
  const browser = await chromium.launch({
    headless: true,
  });

  const viewports = [
    { name: 'desktop', width: 1440, height: 900, dir: DESKTOP_DIR },
    { name: 'tablet', width: 834, height: 1112, dir: TABLET_DIR },
    { name: 'phone', width: 390, height: 844, dir: PHONE_DIR }
  ];

  const showcaseUrl = 'file:///D:/prototype1/docs/proposals/2026-11-12-tranche3-showcase-mockup.html';

  for (const vp of viewports) {
    console.log(`Capturing ${vp.name} (${vp.width}x${vp.height})...`);
    const page = await browser.newPage({
      viewport: { width: vp.width, height: vp.height }
    });

    for (const locale of ['en', 'th']) {
      await page.goto(`${showcaseUrl}?lang=${locale}`);
      await page.waitForTimeout(400);

      // TARGET 01: Priority 9 HKICO Authentic Curriculum & 5-Point Contract (Q5-Q10)
      await page.evaluate(() => {
        const el = document.getElementById('hkico-curriculum');
        if (el) el.scrollIntoView({ behavior: 'instant' });
      });
      await page.waitForTimeout(250);

      const shotIdP9 = `01-p9-hkico-curriculum-${locale}`;
      const shotFileP9 = `${vp.name}/${shotIdP9}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFileP9), fullPage: false });
      recordManifest(
        shotIdP9,
        `Priority 9: Full HKICO Past-Paper Course Integration (${locale.toUpperCase()})`,
        `Inspect Questions 5-10 interactive tabs, 5-point contract (Do, Have, Done-When, Check, Learn), Python solution trace, and live telemetry. ${locale === 'th' ? 'ตรวจสอบสัญญาการเรียนรู้ 5 ประการภาษาไทย' : 'English 5-point contract inspection.'}`,
        vp.name,
        shotFileP9
      );

      // TARGET 02: Priority 10 Island & Expedition Game Progression
      await page.evaluate(() => {
        const el = document.getElementById('island-progression');
        if (el) el.scrollIntoView({ behavior: 'instant' });
      });
      await page.waitForTimeout(250);

      const shotIdP10 = `02-p10-island-progression-${locale}`;
      const shotFileP10 = `${vp.name}/${shotIdP10}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFileP10), fullPage: false });
      recordManifest(
        shotIdP10,
        `Priority 10: Island & Desert Expedition Game Progression (${locale.toUpperCase()})`,
        `Inspect SVG journey map with stage waypoint nodes, star rating evaluations, unlocked paths, and milestone achievement badges (Dune Crosser, Desert Navigator, Sand-Boat Engineer).`,
        vp.name,
        shotFileP10
      );

      // TARGET 03: Priority 11 Teacher & Admin Multi-Period Operations Automation
      await page.evaluate(() => {
        const el = document.getElementById('ops-automation');
        if (el) el.scrollIntoView({ behavior: 'instant' });
      });
      await page.waitForTimeout(250);

      const shotIdP11 = `03-p11-ops-automation-${locale}`;
      const shotFileP11 = `${vp.name}/${shotIdP11}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFileP11), fullPage: false });
      recordManifest(
        shotIdP11,
        `Priority 11: Teacher & Admin Operations Automation (${locale.toUpperCase()})`,
        `Inspect batch multi-period attendance confirmation with 44px hit targets, post-grading session lock, intelligent reschedule collision solver, and immutable operations audit log.`,
        vp.name,
        shotFileP11
      );

      // TARGET 04: Priority 12 End-to-End Billing & Payroll Ledger Finalization
      await page.evaluate(() => {
        const el = document.getElementById('billing-payroll');
        if (el) el.scrollIntoView({ behavior: 'instant' });
      });
      await page.waitForTimeout(250);

      const shotIdP12 = `04-p12-billing-payroll-${locale}`;
      const shotFileP12 = `${vp.name}/${shotIdP12}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFileP12), fullPage: false });
      recordManifest(
        shotIdP12,
        `Priority 12: End-to-End Billing & Payroll Ledger (${locale.toUpperCase()})`,
        `Inspect itemized teacher payslip statement, multi-rate dispute reconciliation, net payable calculations, and RFC 4180 CSV bank export button with formula injection protection.`,
        vp.name,
        shotFileP12
      );
    }

    await page.close();
  }

  await browser.close();

  // Write manifest.jsonl
  const manifestPath = join(PACK_DIR, 'manifest.jsonl');
  const manifestContent = manifestEntries.map(e => JSON.stringify(e)).join('\n');
  writeFileSync(manifestPath, manifestContent + '\n', 'utf-8');
  console.log(`Manifest written to ${manifestPath} (${manifestEntries.length} entries).`);
}

run().catch(err => {
  console.error('Capture failed:', err);
  process.exit(1);
});

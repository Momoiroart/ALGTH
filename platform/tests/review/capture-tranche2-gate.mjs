import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PACK_DIR = 'D:/prototype1/review/2026-11-12_0200_tranche2-master-gate';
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
  console.log('Starting Playwright capture for Tranche 2 Master QA Gate...');
  const browser = await chromium.launch({
    headless: true,
  });

  const viewports = [
    { name: 'desktop', width: 1440, height: 900, dir: DESKTOP_DIR },
    { name: 'tablet', width: 834, height: 1112, dir: TABLET_DIR },
    { name: 'phone', width: 390, height: 844, dir: PHONE_DIR }
  ];

  const showcaseUrl = 'file:///D:/prototype1/docs/proposals/2026-11-12-tranche2-showcase-mockup.html';

  for (const vp of viewports) {
    console.log(`Capturing ${vp.name} (${vp.width}x${vp.height})...`);
    const page = await browser.newPage({
      viewport: { width: vp.width, height: vp.height }
    });

    for (const locale of ['en', 'th']) {
      await page.goto(`${showcaseUrl}?lang=${locale}`);
      await page.waitForTimeout(400);

      // TARGET 01: Priority 5 HKICO Authentic Question & 5-Point Contract
      await page.evaluate(() => {
        const el = document.getElementById('hkico-questions');
        if (el) el.scrollIntoView({ behavior: 'instant' });
      });
      await page.waitForTimeout(250);

      const shotIdP5 = `01-p5-hkico-contract-${locale}`;
      const shotFileP5 = `${vp.name}/${shotIdP5}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFileP5), fullPage: false });
      recordManifest(
        shotIdP5,
        `Priority 5: Authentic HKICO Past Paper & 5-Point Contract (${locale.toUpperCase()})`,
        `Inspect 5-point contract (Do, Have, Done-When, Check, Learn), interactive question tabs (Q1-Q4), Python execution trace, and live telemetry HUD. ${locale === 'th' ? 'ข้อความภาษาไทยตรวจข้อสัญญา 5 ประการ' : 'English contract inspection.'}`,
        vp.name,
        shotFileP5
      );

      // TARGET 02: Priority 6 2.5D Sand Seal Simulation Canvas
      await page.evaluate(() => {
        const el = document.getElementById('sand-seal-canvas');
        if (el) el.scrollIntoView({ behavior: 'instant' });
      });
      await page.waitForTimeout(250);

      const shotIdP6 = `02-p6-sand-seal-simulation-${locale}`;
      const shotFileP6 = `${vp.name}/${shotIdP6}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFileP6), fullPage: false });
      recordManifest(
        shotIdP6,
        `Priority 6: 2.5D Sand Seal Simulation Canvas (${locale.toUpperCase()})`,
        `Inspect multi-layer SVG canvas with atmospheric dusk sky, glowing sun flare, parallax dunes, pulse rings, oasis expanding ripple waves, sand wake trail, and compass rose HUD.`,
        vp.name,
        shotFileP6
      );

      // TARGET 03: Priority 7 Teacher Studio Attendance Flow
      await page.evaluate(() => {
        const el = document.getElementById('teacher-attendance');
        if (el) el.scrollIntoView({ behavior: 'instant' });
      });
      await page.waitForTimeout(250);

      const shotIdP7 = `03-p7-teacher-studio-attendance-${locale}`;
      const shotFileP7 = `${vp.name}/${shotIdP7}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFileP7), fullPage: false });
      recordManifest(
        shotIdP7,
        `Priority 7: Teacher Studio Attendance & Grading Flow (${locale.toUpperCase()})`,
        `Inspect conflict-free roster deduplication, 4 status chips (Present, Late, Absent, Excused) with 44px hit targets, 3-tier mastery stars, and pupil notes.`,
        vp.name,
        shotFileP7
      );

      // TARGET 04: Priority 8 Admin SalaryRevision Dynamic Rate Calculator
      await page.evaluate(() => {
        const el = document.getElementById('salary-calculator');
        if (el) el.scrollIntoView({ behavior: 'instant' });
      });
      await page.waitForTimeout(250);

      const shotIdP8 = `04-p8-salary-revision-calc-${locale}`;
      const shotFileP8 = `${vp.name}/${shotIdP8}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFileP8), fullPage: false });
      recordManifest(
        shotIdP8,
        `Priority 8: Admin SalaryRevision Dynamic Calculator (${locale.toUpperCase()})`,
        `Inspect dynamic pay calculation across 3 schedule modes, SalaryRevision validation rules, and unpriced session warning banner.`,
        vp.name,
        shotFileP8
      );

      // TARGET 05: Priority 8 Multi-Mode Payroll Preview Summary & CSV Export
      await page.evaluate(() => {
        const el = document.querySelector('.payroll-table');
        if (el) el.scrollIntoView({ behavior: 'instant' });
      });
      await page.waitForTimeout(250);

      const shotIdCsv = `05-p8-payroll-summary-csv-${locale}`;
      const shotFileCsv = `${vp.name}/${shotIdCsv}.png`;
      await page.screenshot({ path: join(PACK_DIR, shotFileCsv), fullPage: false });
      recordManifest(
        shotIdCsv,
        `Priority 8: Multi-Mode Payroll Summary & CSV Export (${locale.toUpperCase()})`,
        `Inspect school payroll summary table with status badges (Confirmed vs Unpriced Alert) and RFC 4180 CSV export controls.`,
        vp.name,
        shotFileCsv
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

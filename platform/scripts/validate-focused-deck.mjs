import { chromium, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const dir = 'D:/prototype1/review/2026-11-12_0420_teacher-focused-correction';
const browser = await chromium.launch();
try {
  for (const [project, width, height] of [['desktop', 1440, 900], ['phone', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`file:///${dir}/accounts.html`);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('article')).toHaveCount(4);
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    if (scrollWidth > clientWidth) throw new Error(`ACCOUNTS_HORIZONTAL_OVERFLOW_${project}`);

    await page.goto(`file:///${dir}/index.html`);
    await expect(page.locator('#focused-evidence-status')).toBeVisible();
    await expect(page.locator('a[href="accounts.html"]').first()).toBeVisible();
    await expect(page.locator('a[href="verification.json"]').first()).toBeVisible();

    const links = await page.locator('.shots a').all();
    if (links.length !== 18) throw new Error('SHOT_LINKS_COUNT_MISMATCH');
    for (const link of links) {
      const href = await link.getAttribute('href');
      if (!href) throw new Error('MISSING_HREF');
      const target = path.join(dir, href);
      if (!fs.existsSync(target) || fs.statSync(target).size === 0) throw new Error(`BROKEN_LINK_${href}`);
    }
  }
  console.log(JSON.stringify({ deckChecks: 'ACCOUNTS_AND_INDEX_VALIDATED', result: 'PASS' }));
} finally { await browser.close(); }

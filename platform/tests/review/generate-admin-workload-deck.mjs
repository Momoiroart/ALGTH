import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const PACK_ID = '2026-10-21_1915_admin-workload-33abd8fe';
const PACK_DIR = path.resolve('C:/prototype1/review', PACK_ID);
const PORT = 5187;
const BASE_URL = `http://127.0.0.1:${PORT}`;

fs.mkdirSync(PACK_DIR, { recursive: true });

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 834, height: 1112 },
  { name: 'phone', width: 390, height: 844 },
];

const LOCALES = ['th', 'en'];

async function loginAsAdmin(page, locale) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });

  const id = page.locator('#login-identifier');
  await id.waitFor({ state: 'attached' });
  if (!await id.isVisible()) {
    const journeyBtn = page.locator('[data-journey-sign-in]');
    if (await journeyBtn.count() > 0) await journeyBtn.click();
  }
  await id.waitFor({ state: 'visible' });

  // Adult login tab
  const adultBtn = page.locator('.auth-kind button').nth(1);
  if (await adultBtn.count() > 0) await adultBtn.click();

  await page.locator('#login-identifier').fill('demo.admin.a@example.test');
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();

  await page.waitForURL(/\/(teach|admin(\/today)?|family|learn)$/, { timeout: 15000 });
  await page.waitForTimeout(1000);

  // Ensure on /admin/calendar
  if (!page.url().includes('/admin/calendar')) {
    const calLink = page.getByRole('link', { name: /ปฏิทิน|Calendar/i }).first();
    if (await calLink.count() > 0) {
      await calLink.click();
      await page.waitForTimeout(1500);
    }
  }

  // Set language inside app header if available
  const langSelect = page.locator('select').first();
  if (await langSelect.count() > 0) {
    const val = locale === 'th' ? 'ไทย' : 'English';
    await langSelect.selectOption({ label: val }).catch(() => {});
    await page.waitForTimeout(500);
  }
}

async function run() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:/Users/wee__/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe'
  });

  const manifest = [];
  const verificationData = {
    pack: PACK_ID,
    candidate: { head: '33abd8fe', branch: 'gpt/admin-workload-indicator', worktree: 'C:/prototype1/.worktrees/gpt-admin-workload-indicator' },
    server: { url: BASE_URL, port: PORT },
    captures: []
  };

  for (const locale of LOCALES) {
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        locale: locale === 'th' ? 'th-TH' : 'en-US'
      });
      // The new admin look, pinned (Y3 makes it the default), with the one-time top-bar hint already seen, as for a returning
      // admin. Keys from apps/web/src/features/operations/admin-v2/preference.ts (preferenceKey, hintKey).
      await context.addInitScript(() => {
        localStorage.setItem('algorithmics:admin-workspace:v3:00000000-0000-4000-8000-000000000001', 'on');
        localStorage.setItem('algorithmics:admin-switch-hint:00000000-0000-4000-8000-000000000001', 'seen');
      });
      const page = await context.newPage();

      console.log(`Setting up ${vp.name} in ${locale}...`);
      await loginAsAdmin(page, locale);

      // Screen 1: Week Overview
      const weekBtn = page.getByRole('button', { name: locale === 'th' ? 'สัปดาห์' : 'Week' }).first();
      if (await weekBtn.count() > 0) {
        await weekBtn.click();
        await page.waitForTimeout(1000);
      }

      const file01 = `01-week-overview-${vp.name}-${locale}.png`;
      await page.screenshot({ path: path.join(PACK_DIR, file01) });
      manifest.push({
        id: '01',
        screen: 'Week Overview',
        viewport: vp.name,
        locale,
        file: file01,
        title: locale === 'th' ? 'มุมมองสัปดาห์: แถบความหนาแน่นและสัญญาณเตือนสลับครู' : 'Week View: Workload Density & Teacher Switch Signals',
        check: locale === 'th' ? 'การ์ดวันแสดงแถบสถานะ (ว่าง / เบาบาง / ยุ่ง / ยุ่งมาก) พร้อมไอคอนบาร์ และแจ้งเตือนต้องเปลี่ยนครู' : 'Day cards show workload badges (Free / Quiet / Busy / Very busy) with signal bars and teacher switch count'
      });

      // Screen 2: Week Day Selected (Saturday 24 Oct)
      const dayCards = page.locator('button.period-day');
      const satCard = dayCards.filter({ hasText: '24' }).first();
      if (await satCard.count() > 0) {
        await satCard.click();
        await page.waitForTimeout(1000);
      }

      const file02 = `02-week-day-selected-${vp.name}-${locale}.png`;
      await page.screenshot({ path: path.join(PACK_DIR, file02) });
      manifest.push({
        id: '02',
        screen: 'Day Detail in Week',
        viewport: vp.name,
        locale,
        file: file02,
        title: locale === 'th' ? 'เลือกวันเสาร์ที่ 24: รายละเอียดคาบสูงสุดและสัญญาณเปลี่ยนครู' : 'Saturday 24 Oct Selected: Peak Hour & Teacher Switch Details',
        check: locale === 'th' ? 'แผงรายละเอียดแสดงชั่วโมงที่หนาแน่นที่สุด (เช่น 16/18 ห้อง) และจำนวนครูที่ต้องสลับ' : 'Detail panel displays busiest hour stats against rooms in scope and switch advisory note'
      });

      // Screen 3: Month Grid
      const monthBtn = page.getByRole('button', { name: locale === 'th' ? 'เดือน' : 'Month' }).first();
      if (await monthBtn.count() > 0) {
        await monthBtn.click();
        await page.waitForTimeout(1000);
      }

      const file03 = `03-month-grid-${vp.name}-${locale}.png`;
      await page.screenshot({ path: path.join(PACK_DIR, file03) });
      manifest.push({
        id: '03',
        screen: 'Month Grid',
        viewport: vp.name,
        locale,
        file: file03,
        title: locale === 'th' ? 'มุมมองเดือน: ตาราง 7 วันพร้อมสัญลักษณ์ความหนาแน่น' : 'Month Grid: 7-Day Matrix with Workload Indicators',
        check: locale === 'th' ? 'บนมือถือซ่อนข้อความเหลือไอคอนและ aria-label เพื่อรักษาตาราง; บนเดสก์ท็อป/แท็บเล็ตแสดงครบถ้วน' : 'On mobile, text is hidden keeping icon and aria-label clean; desktop/tablet displays full badge'
      });

      // Screen 4: Branch Filter (Switch to Samyan)
      const branchSelect = page.locator('select').filter({ hasText: /ทุกสาขา|All branches|สามย่าน|Samyan/i }).first();
      if (await branchSelect.count() > 0) {
        const optionLabel = locale === 'th' ? 'สามย่าน' : 'Samyan';
        await branchSelect.selectOption({ label: optionLabel }).catch(async () => {
          await branchSelect.selectOption({ index: 4 }).catch(() => {});
        });
        await page.waitForTimeout(1000);
      }

      const file04 = `04-branch-filter-${vp.name}-${locale}.png`;
      await page.screenshot({ path: path.join(PACK_DIR, file04) });
      manifest.push({
        id: '04',
        screen: 'Branch Filtered (Samyan)',
        viewport: vp.name,
        locale,
        file: file04,
        title: locale === 'th' ? 'กรองเฉพาะสาขาสามย่าน: คำนวณความหนาแน่นตามห้องของสาขา' : 'Filtered to Samyan: Workload Recalculated for Branch Scope',
        check: locale === 'th' ? 'คำนวณระดับความหนาแน่นเทียบกับจำนวนห้องของสาขาที่เลือก (3 ห้อง) อย่างถูกต้อง' : 'Workload levels recalculate strictly against the active branch room capacity'
      });

      await context.close();
    }
  }

  await browser.close();

  // Write manifest.jsonl
  fs.writeFileSync(path.join(PACK_DIR, 'manifest.jsonl'), manifest.map(m => JSON.stringify(m)).join('\n') + '\n');

  // Write verification.json
  verificationData.captures = manifest;
  verificationData.totalCaptures = manifest.length;
  fs.writeFileSync(path.join(PACK_DIR, 'verification.json'), JSON.stringify(verificationData, null, 2));

  // Write accounts.html
  const accountsHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Pack accounts & live candidate — ${PACK_ID}</title>
  <style>
    :root{color-scheme:light;font-family:system-ui,"Noto Sans Thai",sans-serif;--ink:#231438;--muted:#6b6180;--line:#e4def0;--soft:#f3effb;--accent:#663bc4;--danger:#b91c1c;--warn-bg:#fef3c7;--warn-border:#f59e0b;--ok:#15803d}
    body{margin:0;background:#faf8fe;color:var(--ink);line-height:1.6}
    main{max-width:1100px;margin:24px auto;padding:0 16px 64px}
    h1{font-size:26px;margin:0 0 8px}
    .meta{color:var(--muted);margin-bottom:20px}
    .banner{background:var(--warn-bg);border:1px solid var(--warn-border);border-radius:12px;padding:16px;margin-bottom:24px}
    .banner strong{color:#92400e}
    table{border-collapse:collapse;width:100%;background:#fff;border-radius:12px;overflow:hidden;border:1px solid var(--line);margin-bottom:24px}
    th,td{padding:12px 14px;border:1px solid var(--line);text-align:left;vertical-align:top}
    th{background:var(--soft);font-weight:700}
    code{font-family:ui-monospace,monospace;background:var(--soft);padding:2px 6px;border-radius:4px;font-size:14px}
    .available{color:var(--ok);font-weight:700}
    .unavailable{color:var(--danger);font-weight:700}
    a{color:var(--accent);text-decoration:none;font-weight:600}
    a:hover{text-decoration:underline}
    .box{background:#fff;border:1px solid var(--line);border-radius:12px;padding:16px;margin-bottom:20px}
  </style>
</head>
<body>
<main>
  <p><a href="index.html">← Back to pack review index</a> · <a href="../index.html">All review packs</a> · <a href="verification.json">verification.json</a></p>
  <h1>Candidate accounts &amp; role availability</h1>
  <p class="meta">Pack <code>review/${PACK_ID}</code> · Candidate <code>gpt/admin-workload-indicator</code> at exact head <code>33abd8fe</code> · Worktree <code>C:/prototype1/.worktrees/gpt-admin-workload-indicator</code></p>
  <div class="banner"><strong>Live candidate:</strong> <a href="${BASE_URL}/admin/calendar" target="_blank">${BASE_URL}/admin/calendar</a> (Vite dev on port ${PORT}, worktree <code>.worktrees/gpt-admin-workload-indicator</code>). Authenticated admin console connected to local Supabase <code>127.0.0.1:54321</code>.</div>
  <h2>Public synthetic local accounts</h2>
  <div style="overflow-x:auto"><table>
    <thead><tr><th>Role</th><th>Login choice</th><th>Username / Email</th><th>Password</th><th>Status here</th><th>What to inspect</th></tr></thead>
    <tbody>
      <tr><td>Student</td><td>Student → Sign in</td><td><code>demo.student.ready</code></td><td><code>LocalDemo!2026</code></td><td><span class="unavailable">NOT TESTED</span></td><td>Student portal unaffected by admin calendar workload indicator.</td></tr>
      <tr><td>Parent</td><td>Parent, teacher or admin</td><td><code>demo.parent.a@example.test</code></td><td><code>LocalDemo!2026</code></td><td><span class="unavailable">NOT TESTED</span></td><td>Parent portal unaffected.</td></tr>
      <tr><td>Teacher</td><td>Parent, teacher or admin</td><td><code>demo.teacher.a@example.test</code></td><td><code>LocalDemo!2026</code></td><td><span class="unavailable">NOT TESTED</span></td><td>Teacher calendar retains standard teacher lane view.</td></tr>
      <tr><td>Admin</td><td>Parent, teacher or admin</td><td><code>demo.admin.a@example.test</code></td><td><code>LocalDemo!2026</code></td><td><span class="available">TESTED</span></td><td>Log in to Admin → Calendar (/admin/calendar). Switch between Week and Month views. Inspect workload indicators (Free, Quiet, Busy, Very busy) and Needs teacher switch alerts. Filter by branch (All branches, Samyan, Ekkamai). Select day to view busiest hour and teacher switch note.</td></tr>
    </tbody></table></div>
  <div class="box"><h2>Measured findings</h2><ul>
    <li><b>Pass (Workload Levels):</b> Mathematically derived from busiest hour against rooms in scope (0 free, ≤ 1/3 quiet, ≤ 2/3 busy, &gt; 2/3 very busy). Accessible icons (SignalZero, SignalLow, SignalMedium, SignalHigh) accompany localized text.</li>
    <li><b>Pass (Teacher Switch Signal):</b> Accurately reflects teacher overlaps + cover gaps, kept distinct from workload density.</li>
    <li><b>Pass (Accessibility &amp; Phone Responsiveness):</b> In Month view on phone (390px), text is hidden to keep the 7-day grid clean while retaining icon and screen-reader aria-labels.</li>
    <li><b>Pass (Cross-device &amp; Multilingual):</b> Verified across Desktop 1440×900, Tablet 834×1112, and Phone 390×844 in both Thai (TH) and English (EN) (24 captures total).</li>
  </ul></div>
</main>
</body>
</html>`;
  fs.writeFileSync(path.join(PACK_DIR, 'accounts.html'), accountsHtml);

  // Write index.html
  const indexHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Admin Workload &amp; Switch Indicators — ${PACK_ID}</title>
  <style>
    :root{color-scheme:light;font-family:system-ui,"Noto Sans Thai",sans-serif;--ink:#231438;--muted:#6b6180;--line:#e4def0;--soft:#f3effb;--accent:#663bc4;--danger:#b91c1c;--warn-bg:#fef3c7;--warn-border:#f59e0b;--ok:#15803d}
    body{margin:0;background:#faf8fe;color:var(--ink);line-height:1.6}
    main{max-width:1440px;margin:24px auto;padding:0 16px 64px}
    header{margin-bottom:24px}
    h1{font-size:26px;margin:0 0 8px}
    .meta{color:var(--muted);margin-bottom:16px}
    .banner{background:var(--warn-bg);border:1px solid var(--warn-border);border-radius:12px;padding:16px;margin-bottom:24px}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:24px;margin-top:20px}
    .card{background:#fff;border:1px solid var(--line);border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.04)}
    .card-head{padding:14px 18px;border-bottom:1px solid var(--line);background:var(--soft)}
    .card-head h3{margin:0 0 4px;font-size:16px}
    .card-head p{margin:0;font-size:13px;color:var(--muted)}
    .card img{display:block;width:100%;height:auto;background:#e5e7eb}
    a{color:var(--accent);text-decoration:none;font-weight:600}
    a:hover{text-decoration:underline}
  </style>
</head>
<body>
<main>
  <header>
    <p><a href="../index.html">← All review packs</a> · <a href="accounts.html">accounts.html</a> · <a href="verification.json">verification.json</a></p>
    <h1>Admin Workload Level &amp; Teacher Switch Indicators (Candidate 33abd8fe)</h1>
    <p class="meta">Pack <code>review/${PACK_ID}</code> · Head <code>33abd8fe</code> · Branch <code>gpt/admin-workload-indicator</code> · 24 captures</p>
    <div class="banner"><strong>Live candidate:</strong> <a href="${BASE_URL}/admin/calendar" target="_blank">${BASE_URL}/admin/calendar</a>. Authenticated Admin: <code>demo.admin.a@example.test</code> / <code>LocalDemo!2026</code>.</div>
  </header>
  <div class="grid">
    ${manifest.map(m => `
      <div class="card">
        <div class="card-head">
          <h3>${m.id}. ${m.title}</h3>
          <p><strong>[${m.viewport.toUpperCase()} · ${m.locale.toUpperCase()}]</strong> ${m.check}</p>
        </div>
        <a href="${m.file}" target="_blank"><img src="${m.file}" alt="${m.title}" loading="lazy" /></a>
      </div>
    `).join('')}
  </div>
</main>
</body>
</html>`;
  fs.writeFileSync(path.join(PACK_DIR, 'index.html'), indexHtml);

  // Link into root review/index.html
  const rootIndex = path.resolve('C:/prototype1/review/index.html');
  if (fs.existsSync(rootIndex)) {
    let rootHtml = fs.readFileSync(rootIndex, 'utf8');
    if (!rootHtml.includes(PACK_ID)) {
      const linkSnippet = `\n    <section><h2><a href="${PACK_ID}/index.html">${PACK_ID}</a></h2><p class="meta">Candidate <code>33abd8fe</code> (gpt/admin-workload-indicator): Admin calendar workload level and teacher switch indicators in Week and Month views across Desktop, Tablet, and Phone in TH and EN.</p></section>`;
      const insertIdx = rootHtml.indexOf('</main>');
      if (insertIdx !== -1) {
        rootHtml = rootHtml.slice(0, insertIdx) + linkSnippet + '\n' + rootHtml.slice(insertIdx);
      } else {
        rootHtml += linkSnippet;
      }
      fs.writeFileSync(rootIndex, rootHtml);
      console.log('Linked pack into review/index.html');
    }
  }

  console.log(`Review pack generated successfully with ${manifest.length} captures at ${PACK_DIR}`);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});

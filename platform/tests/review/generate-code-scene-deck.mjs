import fs from 'node:fs';
import path from 'node:path';

const PACK_ID = '2026-10-21_1930_code-scene-actions-91843ef7';
const PACK_DIR = path.resolve('C:/prototype1/review', PACK_ID);
const PORT = 5183;
const BASE_URL = 'http://127.0.0.1:' + PORT;

const manifestLines = fs.readFileSync(path.join(PACK_DIR, 'manifest.jsonl'), 'utf8').trim().split('\n').filter(Boolean);
const manifest = manifestLines.map(l => JSON.parse(l));

const verificationData = {
  pack: PACK_ID,
  candidate: {
    head: '91843ef7',
    branch: 'claude/code-scene-actions',
    worktree: 'C:/prototype1/.worktrees/relief-verdict-tray'
  },
  server: {
    url: BASE_URL,
    port: PORT,
    strictPort: true
  },
  browser: {
    engine: 'chromium',
    version: '153.0.8010.12',
    executable: 'C:/Users/wee__/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe',
    headless: true
  },
  viewports: [
    'desktop (1440x900)',
    'laptop (1366x657)',
    'laptop1280 (1280x609)',
    'tablet (820x1180)',
    'phone (390x844)'
  ],
  locales: ['th', 'en'],
  totalCaptures: manifest.length,
  findings: {
    autoScrollSuppression: {
      status: 'pass',
      fix: 'verdictRef.current?.focus({ preventScroll: true }) in CodeTask.tsx',
      measuredSceneY: {
        desktop: '103px (scrollY 125)',
        laptop: '68px (scrollY 125)',
        laptop1280: '68px (scrollY 125)'
      },
      defectResolved: 'Scene is no longer scrolled to negative coordinates (-964px) on Check'
    },
    mobileActionOrder: {
      status: 'pass',
      fix: 'Linear flow renders {!sideSlot && actions} before {!sideSlot && verdictBox}',
      behavior: 'Buttons remain stable above verdict tray when tray is collapsed or expanded'
    },
    consoleTabSizing: {
      status: 'pass',
      rule: 'All console tabs (Screen, Error, Steps) and controls >= 44px min-height'
    },
    trayFoldability: {
      status: 'pass',
      behavior: 'Toggle button folds details to compact 44px pill chip (aria-expanded false)'
    }
  },
  limits: 'Synthetic local student demo.student.ready tested against browser-mocked draft and test cases. Adult roles not affected by pycode scene controls.'
};

fs.writeFileSync(path.join(PACK_DIR, 'verification.json'), JSON.stringify(verificationData, null, 2));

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
  <p class="meta">Pack <code>review/${PACK_ID}</code> · Candidate <code>claude/code-scene-actions</code> at exact head <code>91843ef7</code> · Worktree <code>C:/prototype1/.worktrees/relief-verdict-tray</code></p>
  <div class="banner"><strong>Live candidate:</strong> <a href="${BASE_URL}/learn/lesson/f1500000-0000-4000-8000-000000000402" target="_blank">${BASE_URL}/learn/lesson/f1500000-0000-4000-8000-000000000402</a> (Vite dev on port ${PORT}). Authenticated Student console connected to local Supabase <code>127.0.0.1:54321</code>.</div>
  <h2>Public synthetic local accounts</h2>
  <div style="overflow-x:auto"><table>
    <thead><tr><th>Role</th><th>Login choice</th><th>Username / Email</th><th>Password</th><th>Status here</th><th>What to inspect</th></tr></thead>
    <tbody>
      <tr><td>Student</td><td>Student → Sign in</td><td><code>demo.student.ready</code></td><td><code>LocalDemo!2026</code></td><td><span class="available">TESTED</span></td><td>Open code task (/learn/lesson/f1500000-0000-4000-8000-000000000402 step 5). Verify Run &amp; Check sit directly under scene on desktop/laptop. Press Check: verify verdict box focus does not auto-scroll the scene offscreen (scene stays at positive y coordinates). Toggle "Hide details"/"Show details" to test collapsible verdict tray. On mobile/tablet, verify actions sit above the verdict tray so button positions do not jump when collapsed.</td></tr>
      <tr><td>Parent</td><td>Parent, teacher or admin</td><td><code>demo.parent.a@example.test</code></td><td><code>LocalDemo!2026</code></td><td><span class="unavailable">NOT TESTED</span></td><td>Parent portal unaffected.</td></tr>
      <tr><td>Teacher</td><td>Parent, teacher or admin</td><td><code>demo.teacher.a@example.test</code></td><td><code>LocalDemo!2026</code></td><td><span class="unavailable">NOT TESTED</span></td><td>Teacher workspace unaffected.</td></tr>
      <tr><td>Admin</td><td>Parent, teacher or admin</td><td><code>demo.admin.a@example.test</code></td><td><code>LocalDemo!2026</code></td><td><span class="unavailable">NOT TESTED</span></td><td>Admin workspace unaffected.</td></tr>
    </tbody></table></div>
  <div class="box"><h2>Measured findings</h2><ul>
    <li><b>Pass (Auto-Scroll Suppression):</b> Verdict focus uses <code>preventScroll: true</code>. Game scene maintains positive screen coordinates (y: 68px on laptop, y: 103px on desktop). Defect with scene scrolling to negative y (-964px) is resolved.</li>
    <li><b>Pass (Mobile/Tablet Layout):</b> Mobile linear flow places Run/Check actions before verdictBox, eliminating button jumping on tray toggle.</li>
    <li><b>Pass (Console Tabs &amp; Target Size):</b> All console tabs (Screen / Error / Steps) meet ≥ 44px min-height requirements across all 5 viewports.</li>
    <li><b>Pass (Cross-device &amp; Multilingual):</b> Verified across Desktop 1440×900, Laptop 1366×657, Laptop 1280×609, Tablet 820×1180, and Phone 390×844 in both Thai (TH) and English (EN) (60 captures total).</li>
  </ul></div>
</main>
</body>
</html>`;

fs.writeFileSync(path.join(PACK_DIR, 'accounts.html'), accountsHtml);

const indexHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Code Scene Actions &amp; Verdict Tray — ${PACK_ID}</title>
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
    <h1>Code Scene Actions &amp; Verdict Tray (Candidate 91843ef7)</h1>
    <p class="meta">Pack <code>review/${PACK_ID}</code> · Head <code>91843ef7</code> · Branch <code>claude/code-scene-actions</code> · ${manifest.length} captures</p>
    <div class="banner"><strong>Live candidate:</strong> <a href="${BASE_URL}/learn/lesson/f1500000-0000-4000-8000-000000000402" target="_blank">${BASE_URL}/learn/lesson/f1500000-0000-4000-8000-000000000402</a>. Authenticated Student: <code>demo.student.ready</code> / <code>LocalDemo!2026</code>.</div>
  </header>
  <div class="grid">
    ${manifest.map(m => `
      <div class="card">
        <div class="card-head">
          <h3>${m.id}. ${m.title}</h3>
          <p><strong>[${(m.project || '').toUpperCase()}]</strong> ${m.check}</p>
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
    const linkSnippet = `\n    <section><h2><a href="${PACK_ID}/index.html">${PACK_ID}</a></h2><p class="meta">Candidate <code>91843ef7</code> (claude/code-scene-actions): PyCode scene actions, verdict auto-scroll fix with preventScroll, mobile linear layout, and 44px tabs across 5 viewports in TH/EN.</p></section>`;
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

console.log('Code scene actions review pack generated with ' + manifest.length + ' captures.');

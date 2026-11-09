// Relief-only, local artifact verification. No browser, DB, credentials, env-file or hosted access.
// Run after capture: node scripts/review/verify-sleep1109-a1.mjs <dated-pack> <candidate-sha>
// Never turns screenshot generation into visual acceptance. Inspect images and supply a separate ledger.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { buildPack } from '../../tests/review/build-index.ts';

const platform = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const git = (...args) => execFileSync('git', args, { cwd: platform, encoding: 'utf8' }).trim();
const [pack, ref] = process.argv.slice(2);
assert(/^\d{4}-\d{2}-\d{2}_\d{4}_sleep1109-admin-a1-[a-z0-9-]+$/.test(pack || ''), 'Use a dated Sleep1109 A1 pack');
assert(/^[a-f0-9]{8,40}$/.test(ref || ''), 'Use the actual source SHA');
const candidate = git('rev-parse', '--verify', `${ref}^{commit}`);
assert.equal(git('rev-parse', 'HEAD'), candidate, 'Candidate must remain frozen during capture and verification');
assert.equal(git('diff', '--name-only', ref, '--', ':(top)platform/apps/web/src', ':(top)platform/courses', ':(top)platform/packages'), '', 'No unrecorded product-source changes');
const root = join(dirname(git('rev-parse', '--path-format=absolute', '--git-common-dir')), 'review');
const dir = join(root, pack);
assert(lstatSync(dir).isDirectory() && !lstatSync(dir).isSymbolicLink(), 'Pack must be an ordinary directory');
assert.equal(dirname(realpathSync(dir)), realpathSync(root));
const read = name => readFileSync(join(dir, name), 'utf8');
const rows = name => existsSync(join(dir, name)) ? read(name).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line)) : [];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const write = (name, data) => {
  const file = join(dir, name);
  if (existsSync(file)) { assert(lstatSync(file).isFile() && !lstatSync(file).isSymbolicLink()); readFileSync(file); }
  writeFileSync(file, data, 'utf8');
};
const manifest = rows('manifest.jsonl'), checks = rows('a1-checks.jsonl');
const coverage = JSON.parse(readFileSync(join(platform, '../docs/proposals/2026-11-09-sleep1109-a1-coverage.json'), 'utf8'));
const sizes = Object.fromEntries(coverage.visualMatrix.viewports.map(v => [v.name, [v.width, v.height]]));
const planned = coverage.visualMatrix.viewports.flatMap(v => coverage.visualMatrix.languages.flatMap(locale =>
  coverage.visualMatrix.themes.flatMap(theme => coverage.visualMatrix.states.map(state => `${v.name}/${state.id}-${locale}-${theme}.png`))));
const problems = [], seen = new Set();
const imageChecks = manifest.map(entry => {
  assert(planned.includes(entry.file), 'Capture must match the frozen matrix');
  assert(!seen.has(entry.file), 'Duplicate capture path'); seen.add(entry.file);
  const file = join(dir, entry.file);
  assert(lstatSync(file).isFile() && !lstatSync(file).isSymbolicLink(), 'PNG must not be a link');
  assert.equal(dirname(realpathSync(file)), realpathSync(join(dir, entry.project)));
  const bytes = readFileSync(file);
  assert(bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])));
  const dimensions = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  assert.deepEqual(dimensions, sizes[entry.project]);
  assert.equal(entry.fullPage, false);
  const state = checks.find(c => c.kind === 'capture' && c.project === entry.project && `${c.id}-${c.locale}-${c.theme}` === entry.id);
  if (!state) problems.push(`No completed assertion record: ${entry.file}`);
  const theme = checks.find(c => c.kind === 'rendered-theme' && c.project === entry.project && `${c.id}-${c.locale}-${c.theme}` === entry.id);
  if (!theme || theme.renderedTheme.mode !== state?.theme || theme.renderedTheme.colorScheme !== state?.theme) problems.push(`Rendered theme not verified: ${entry.file}`);
  return { path: entry.file, sha256: hash(bytes), bytes: bytes.length, candidate, state: state?.id ?? entry.id,
    viewport: dimensions, language: state?.locale, theme: state?.theme, reviewer: null,
    observation: null, result: 'NOT_INSPECTED', limitations: 'Generated viewport image; not a visual acceptance result.' };
});
const missing = planned.filter(file => !seen.has(file));
const build = join(tmpdir(), `sleep1109-${pack.replace(/[^a-z0-9-]/gi, '-').slice(0, 90)}`);
assert(existsSync(join(build, 'index.html')), 'Matching isolated build must exist');
assert(!lstatSync(build).isSymbolicLink(), 'Build must not be a link');
const assetFiles = [];
function inventory(folder, prefix = '') {
  for (const item of readdirSync(folder, { withFileTypes: true })) {
    assert(!item.isSymbolicLink(), 'Build inventory does not follow links');
    const relative = prefix + item.name;
    if (item.isDirectory()) inventory(join(folder, item.name), `${relative}/`);
    else if (/\.(?:js|css|html)$/.test(item.name)) {
      const bytes = readFileSync(join(folder, item.name));
      assetFiles.push({ path: relative, bytes: bytes.length, sha256: hash(bytes) });
    }
  }
}
inventory(build);
const inspected = rows('inspection-ledger.jsonl');
const currentInspection = imageChecks.map(image => inspected.findLast(row => row.path === image.path && row.sha256 === image.sha256 && row.candidate === candidate));
const uninspected = imageChecks.filter((_, index) => !currentInspection[index]?.observation || !['PASS', 'DEFECT'].includes(currentInspection[index]?.result)).map(row => row.path);
const defects = currentInspection.filter(row => row?.result === 'DEFECT');
const actorChecks = ['admin', 'teacher', 'parent', 'student'].map(role => ({ role,
  evidence: role === 'admin' ? checks.filter(row => row.kind === 'capture').map(row => ({ project: row.project, locale: row.locale, theme: row.theme, state: row.id }))
    : checks.filter(row => row.kind === 'role-boundary' && row.role === role),
}));
const verification = { schema: 1, generatedAt: new Date().toISOString(), candidate, branch: git('branch', '--show-current'),
  gate: 'HOLD', liveUrl: 'http://127.0.0.1:5178/login', currentServerAvailability: 'NOT_CHECKED_BY_ARTIFACT_VERIFIER',
  buildDirectory: build, buildAssets: assetFiles,
  captureSourceSha256: [...new Set(checks.filter(row => row.kind === 'capture-source').map(row => row.sha256))],
  currentCaptureSourceSha256: hash(readFileSync(join(platform, 'tests/review/sleep1109-admin-a1.review.ts'))),
  servedBuild: checks.filter(row => row.kind === 'served-build'), loginChoices: checks.filter(row => row.kind === 'login-choice'),
  plannedImages: planned.length, capturedImages: imageChecks.length, missing, problems, uninspected, defects,
  actorChecks, imageChecks, designReview: 'PENDING_SEPARATE_RENDERED_COMPARISON',
  limits: ['Local synthetic sign-ins and reads only; no RLS gate.', 'No DB reset, fixtures, fee or progress writes.',
    'Browser emulation only; no physical device or hosted acceptance.', 'Native date picker follows browser/OS locale.',
    'Staff device-color-scheme emulation; no persisted profile theme writes. First 1815 pack used an unreliable DOM override and cannot certify dark coverage.', 'No authored animation change in A1; no animation gate claimed.',
    'Test-run result and image observations remain separate evidence. Missing or defective planned evidence holds the gate.'] };
write('verification.json', `${JSON.stringify(verification, null, 2)}\n`);
write('inspection-pending.json', `${JSON.stringify(imageChecks.filter(row => uninspected.includes(row.path)), null, 2)}\n`);
const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const inspectText = {
  student: ['Home/map and admin-area refusal; preserve progress.', 'หน้าแรกและแผนที่ เข้าเขตผู้ดูแลไม่ได้ ไม่แก้ความคืบหน้า'],
  parent: ['Linked-child landing and admin-area refusal.', 'หน้าผู้ปกครองและสิทธิ์ ห้ามเข้าเขตผู้ดูแล'],
  teacher: ['Income keeps its Receipt icon; admin-area refusal.', 'เมนูรายได้ยังใช้ไอคอนใบเสร็จ เข้าเขตผู้ดูแลไม่ได้'],
  admin: ['Pay Coins icon; Calendar view/filter rows; History date captions, edit and empty states.', 'ไอคอนเหรียญ ปุ่มปฏิทินและตัวกรอง คำอธิบายวันที่เมื่อแก้ไขและล้างค่า'],
};
const cards = actorChecks.map(({ role, evidence }) => `<section><h2>${escape(role)}</h2><dl><dt>Login choice / ประเภทบัญชี</dt><dd>${escape(checks.find(row => row.kind === 'login-choice' && row.role === role && row.locale === 'en')?.label ?? 'UNVERIFIED label — see run limitations')}</dd><dt>Username / email</dt><dd><code>${role === 'student' ? 'demo.student.ready' : `demo.${role}.a@example.test`}</code></dd><dt>Local password / รหัสผ่านสาธิต</dt><dd><code>LocalDemo!2026</code></dd></dl><p>${evidence.length ? `Captured/asserted locally in ${[...new Set(evidence.map(row => row.project))].join(', ')}; full result in verification.` : 'UNVERIFIED / ยังไม่ผ่านการทดสอบบัญชีนี้'}</p><p>${inspectText[role].map(escape).join('<br>')}</p></section>`).join('');
write('accounts.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sleep1109 A1 Accounts</title><style>
/* Accepted review account card: four role instructions, readable on phone and PC. */
:root{--bg:#faf8fe;--surface:#fff;--ink:#231438;--muted:#625875;--line:#e4def0;--accent:#663bc4;--body:system-ui,"Noto Sans Thai",sans-serif;--utility:ui-monospace,monospace;color-scheme:light}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#17131f;--surface:#241d30;--ink:#f4edff;--muted:#c4b9d5;--line:#514660;--accent:#c6a9ff;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#17131f;--surface:#241d30;--ink:#f4edff;--muted:#c4b9d5;--line:#514660;--accent:#c6a9ff;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 var(--body)}main{max-width:1100px;margin:auto;padding-block:24px 64px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}h1,h2{line-height:1.3;text-wrap:balance}h1{font-size:clamp(24px,4vw,36px)}h2{font-size:22px;margin:0}a{color:var(--accent);overflow-wrap:anywhere}a:focus-visible{outline:3px solid var(--accent);outline-offset:4px}.roles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px}section{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:20px;min-width:0}dt{color:var(--muted)}dd{margin:0 0 12px;overflow-wrap:anywhere}code{font-family:var(--utility);font-size:.95em}p{max-width:70ch}.status{font-weight:700}.links{display:flex;flex-wrap:wrap;gap:16px}.links a{padding-block:8px;min-height:44px}
</style></head><body><main><nav class="links"><a href="index.html">Review pictures / ดูภาพตรวจสอบ</a><a href="verification.json">Evidence record / หลักฐาน</a></nav><h1>Sleep1109 A1 — local accounts</h1><p class="status">Gate HOLD / รอผลตรวจภาพและพฤติกรรมครบ</p><p>Candidate <code>${candidate}</code>. Local built CSP preview: <a href="http://127.0.0.1:5178/login">http://127.0.0.1:5178/login</a>. Availability must be checked separately; the test server may have stopped after capture.</p><p>บัญชีสมมติในเครื่องนี้เท่านั้น ห้ามใช้รหัสผ่านนี้กับระบบออนไลน์ ภาพและผลตรวจไม่รับรองข้อมูลจริงหรืออุปกรณ์จริง</p><div class="roles">${cards}</div><h2>What remains / สิ่งที่ยังต้องตรวจ</h2><p>${imageChecks.length}/${planned.length} planned pictures captured; ${uninspected.length} captured pictures still need actual image inspection. Missing states: ${missing.length}. A generated picture is not a visual PASS.</p><p>History may show its legitimate two-step verification requirement. This gate does not bypass it or certify historical data loading. Native calendar text depends on browser/OS; the separate caption follows the app language.</p></main></body></html>`);
buildPack(dir);
const index = read('index.html');
for (const entry of manifest) assert(index.includes(`href="${entry.file}"`) && index.includes(`src="${entry.file}"`));
console.log(JSON.stringify({ candidate, planned: planned.length, captured: imageChecks.length, missing: missing.length, uninspected: uninspected.length, defects: defects.length, gate: 'HOLD' }));

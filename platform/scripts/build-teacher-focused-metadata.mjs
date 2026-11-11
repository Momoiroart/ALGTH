import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

// Supplements the accepted Playwright index; never replaces or recaptures images.
const dir = 'D:/prototype1/review/2026-11-12_0420_teacher-focused-correction';
const source = '907ba9c0';
if (execFileSync('git', ['rev-parse', '--short=8', 'HEAD'], { encoding: 'utf8' }).trim() !== source) throw new Error('CANDIDATE_HEAD_MISMATCH');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const manifest = fs.readFileSync(`${dir}/manifest.jsonl`, 'utf8').trim().split(/\r?\n/).map(JSON.parse);
if (manifest.length !== 18 || new Set(manifest.map(r => r.file)).size !== 18) throw new Error('MANIFEST_COUNT_OR_DUPLICATE');
const roles = JSON.parse(fs.readFileSync(`${dir}/role-smoke.json`, 'utf8'));
if (roles.url !== 'http://127.0.0.1:5176' || roles.roles.length !== 8 || roles.roles.some(r => r.result !== 'LOGIN_ROUTE_SMOKE_PASS')) throw new Error('ROLE_EVIDENCE_INVALID');
const assetChecks = roles.servedAssets.map(asset => {
  const local = fs.readFileSync(path.join('apps/web/dist', asset.path));
  if (asset.status !== 200 || hash(local) !== asset.sha256) throw new Error('SERVED_BUILD_ASSET_MISMATCH');
  return { ...asset, localBuildBytesMatch: true };
});
const observations = {
  'desktop/03-en-teacher-empty.png': 'Zero counts and explicit empty-roster message visible in right report pane; bulk actions subdued. Large left whitespace belongs to incumbent workspace.',
  'desktop/03-th-teacher-empty.png': 'Thai empty message and zero summary visible; actions remain in right pane without obvious overlap in this still.',
  'tablet/03-en-teacher-empty.png': 'Empty message, summary and bulk actions visible across wider attendance section.',
  'tablet/03-th-teacher-empty.png': 'Thai empty-state copy and zero summary fit in attendance section in this still.',
  'phone/03-en-teacher-empty.png': 'Attendance heading and bulk actions wrap; explicit empty text visible without obvious overlap.',
  'phone/03-th-teacher-empty.png': 'Thai heading/actions wrap and empty message remains visible in inspected viewport.',
  'desktop/06-en-teacher-populated.png': 'One initially absent synthetic roster card visible in narrow right report pane; summary and enabled actions visible.',
  'desktop/06-th-teacher-populated.png': 'One initially absent roster card and Thai summary visible; incumbent right-pane composition retained.',
  'tablet/06-en-teacher-populated.png': 'Populated studio has wider layout; one roster card and attendance summary visible.',
  'tablet/06-th-teacher-populated.png': 'Thai populated summary and one roster card visible within wider section.',
  'phone/06-en-teacher-populated.png': 'Populated header/summary visible; whole roster card does not fit here. Use separate local-edits image for card controls.',
  'phone/06-th-teacher-populated.png': 'Thai populated header/summary visible; whole card is outside this viewport. Separate local-edits image supplies focused card evidence.',
  'desktop/07-en-teacher-local-edits.png': 'Late, first mastery and four gold stars selected; synthetic feedback and guest count 1 visible after parent recount. Not saved.',
  'desktop/07-th-teacher-local-edits.png': 'Late, first mastery and four stars selected; Thai synthetic feedback wraps within card after recount. Not saved.',
  'tablet/07-en-teacher-local-edits.png': 'Selected status/mastery/four stars and feedback visible in wider card after recount. Not saved.',
  'tablet/07-th-teacher-local-edits.png': 'Thai feedback contained; selected status/mastery/four stars visible after recount. Not saved.',
  'phone/07-en-teacher-local-edits.png': 'Focused card shows Late, mastery, four stars and feedback; quick-feedback pills stack. Header counts require separate populated screenshot. Not saved.',
  'phone/07-th-teacher-local-edits.png': 'Thai feedback wraps within focused card; selected status/mastery/four stars visible and quick tags stack. Header requires separate image. Not saved.',
};
const dimensions = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };
const indexPath = `${dir}/index.html`;
let index = fs.readFileSync(indexPath, 'utf8');
const ledger = manifest.map(record => {
  if (!observations[record.file] || !/^(desktop|tablet|phone)\/[\w-]+\.png$/.test(record.file)) throw new Error('UNREVIEWED_OR_INVALID_IMAGE');
  const bytes = fs.readFileSync(`${dir}/${record.file}`);
  if (bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('INVALID_PNG');
  const size = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  if (String(size) !== String(dimensions[record.project])) throw new Error('VIEWPORT_MISMATCH');
  if (!index.includes(`href="${record.file}"`) || !index.includes(`src="${record.file}"`)) throw new Error('IMAGE_NOT_LINKED');
  return { file: record.file, sha256: hash(bytes), bytes: bytes.length, source, state: record.id, viewport: size, locale: record.id.includes('-th-') ? 'th' : 'en', theme: 'captured default; alternate theme NOT RUN', reviewer: 'Relief personally opened before 04:25 on 2026-11-12', inspectionStatus: 'PERSONALLY_VIEWED', observation: observations[record.file], verdict: 'LIMITED_STILL_OBSERVATION', limitations: 'No durable save, keyboard/contrast audit, physical device, motion, RLS or full design acceptance.' };
});
const css = `:root{color-scheme:light;--bg:#faf8fe;--surface:#fff;--ink:#231438;--muted:#62576e;--line:#d4cbdc;--accent:#5731a7}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 system-ui,"Noto Sans Thai",sans-serif}main{max-width:960px;margin:auto;padding-block:28px 64px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}h1,h2{line-height:1.3;text-wrap:balance}h1{font-size:28px}h2{font-size:21px}p{max-width:72ch}a{color:var(--accent);text-underline-offset:3px}a:focus-visible{outline:3px solid var(--accent);outline-offset:4px}article{border-top:1px solid var(--line);padding-block:18px}dl{display:grid;grid-template-columns:140px minmax(0,1fr);gap:8px 16px}dt{color:var(--muted)}dd{margin:0;overflow-wrap:anywhere}code{font-size:15px;background:var(--surface)}@media(max-width:600px){dl{grid-template-columns:1fr;gap:2px}dd{margin-bottom:10px}}`;
const accounts = [
  ['Student / นักเรียน', 'Student / นักเรียน', 'demo.student.ready', 'Optional authored zero-XP practice inside the lesson. Preserve assessed progress. Full practice runtime/design acceptance pending. / แบบฝึกเสริมไม่ให้ XP; ยังไม่รับรองการใช้งานครบทุกส่วน'],
  ['Parent / ผู้ปกครอง', 'Parent, teacher or admin', 'demo.parent.a@example.test', 'Dashboard login only checked. Linked-child isolation and calendar workflows NOT VERIFIED. / ตรวจเฉพาะการเข้าสู่ระบบ ยังไม่ตรวจสิทธิ์ข้อมูลบุตร'],
  ['Teacher / ครู', 'Parent, teacher or admin', 'demo.teacher.a@example.test', 'Reports → first pending session: empty roster; fifth pending: one pupil. Inspect Late/mastery/four stars/feedback surviving guest recount. Do not save. Durable reload NOT RUN. / ตรวจแบบว่างและมีผู้เรียน รวมการแก้ไขที่ยังไม่บันทึก'],
  ['Admin / แอดมิน', 'Parent, teacher or admin', 'demo.admin.a@example.test', 'Calendar → Batch Ops unavailable; Pay → draft preview only. No banking/payment use, financial rules or downloaded-byte acceptance. / การทำงานกลุ่มยังปิดใช้งาน และรายได้เป็นเพียงตัวอย่างร่าง'],
];
fs.writeFileSync(`${dir}/accounts.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Teacher Review Accounts</title><style>${css}</style></head><body><main><a href="index.html">Back to numbered evidence / กลับหน้าภาพตรวจสอบ</a><h1>Focused teacher review accounts</h1><p><strong>HOLD / ยังไม่ผ่านเกต</strong> · Candidate ${source} · Local synthetic data only / ข้อมูลจำลองในเครื่องเท่านั้น</p><p>Live built preview: <a href="http://127.0.0.1:5176/login">http://127.0.0.1:5176/login</a></p><p>All passwords / รหัสผ่านทุกบัญชี: <code>LocalDemo!2026</code>. All four roles signed in using separate contexts at 1440×900 and 390×844. Login smoke is not workflow, persistence or authorization acceptance.</p>${accounts.map(([role, choice, id, inspect]) => `<article><h2>${role}</h2><dl><dt>Login choice</dt><dd>${choice}</dd><dt>Username/email</dt><dd><code>${id}</code></dd><dt>Password</dt><dd><code>LocalDemo!2026</code></dd><dt>What to inspect</dt><dd>${inspect}</dd></dl></article>`).join('')}<p><a href="verification.json">Image ledger and verification</a> · <a href="role-smoke.json">Eight login checks and served asset hashes</a></p><p>No draft save, DB fixture writes/reset, cloud command or master merge was performed in this sweep. Physical-device, alternate-theme, motion, RLS and full approved-design checks remain unverified.</p></main></body></html>`);
const banner = `<section id="focused-evidence-status"><h2>HOLD · Focused correction / ภาพแก้ไขเฉพาะจุด</h2><p class="check">Candidate ${source}. Six EN/TH × PC/tablet/phone runtime cases passed: unsaved attendance edits survive parent recount. All 18 stills personally opened. No draft save/reload, RLS, motion, physical-device or full design PASS. ภาพนี้แสดงการแก้ไขที่ยังไม่บันทึก ไม่ใช่หลักฐานการบันทึกถาวร</p><p><a href="accounts.html">This pack’s live URL and all-role accounts</a> · <a href="verification.json">Inspection ledger</a> · <a href="role-smoke.json">Login/asset evidence</a></p><p>Replaces unfocused teacher captures only in <a href="../2026-11-12_0410_tranche3-live-after/index.html">04:10 after pack</a>; original evidence preserved. Student/admin gate remains separate.</p></section>`;
if (!index.includes('id="focused-evidence-status"')) index = index.replace('<h1>', `${banner}<h1>`);
index = index.replace('href="../accounts.html"', 'href="accounts.html"');
fs.writeFileSync(indexPath, index);
const verification = { schema: 2, gateStatus: 'HOLD', source, candidateBranch: 'relief/tranche3-gate', generatedAt: new Date().toISOString(), url: roles.url, captureMode: 'Existing built preview, no webServer or DB reset', tests: [{ check: 'Teacher empty/populated/unsaved edit retention, EN/TH × PC/tablet/phone', passed: 6, failed: 0 }, { check: 'All-role login-route smoke, PC/phone', passed: 8, failed: 0, observedAt: roles.observedAt, limitation: 'Not workflow or authorization acceptance' }], servedAssets: assetChecks, images: { count: ledger.length, personallyViewed: 18, pngDimensionsAndIndexLinks: 'PASS' }, accountsCard: 'GENERATED; browser layout/link validation PENDING', persistence: 'NOT RUN: no save/submit clicked; no fixture writes', designGate: 'HOLD: full approved-plan/contrast/keyboard/motion/theme checks incomplete', limits: ['No RLS or linked-child boundary acceptance', 'No financial calculations or downloaded-byte acceptance', 'No physical device or native-speed motion review'], inspectionLedger: ledger };
fs.writeFileSync(`${dir}/verification.json`, JSON.stringify(verification, null, 2) + '\n');
console.log(JSON.stringify({ gateStatus: 'HOLD', images: ledger.length, assetBytesMatched: assetChecks.length, roleSmokeChecks: roles.roles.length }));

import { test, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import type { R17ScenarioReport } from '../../scripts/review/r17-scenario';
import { capture } from './support';

// Root runs only: REVIEW_TOPIC=r17-scenario + R17_SCENARIO_REPORT=<ordinary main-review JSON>.
// Four review-only panels × TH/EN × PC/tablet/phone. No app, Auth or DB request.
// The exact source report is copied to cli-evidence.json; displayed values come from it.
type ReviewReport = R17ScenarioReport & {
  rootChecks: { migrationTests: number; typecheck: true; newSyntheticTests: number; invalidSnapshotCases: number;
    invalidDateCode: 'usage'; refusedRootCode: 'root_not_allowed'; historicalDefaultPreserved: true };
  source: { commit: string; appReuse: { pack: string; js: string; css: string; liveUrl: string;
    actualRoleDeviceChecks: 8; reused: true } };
};
const ordinaryDirectory = (path: string) => {
  const stat = lstatSync(path);
  assert(stat.isDirectory() && !stat.isSymbolicLink(), 'Use ordinary review directories');
};
const samePath = (a: string, b: string) => process.platform === 'win32'
  ? resolve(a).toLowerCase() === resolve(b).toLowerCase() : resolve(a) === resolve(b);
const ordinaryFile = (path: string) => {
  const stat = lstatSync(path);
  assert(stat.isFile() && !stat.isSymbolicLink() && stat.nlink === 1 && samePath(realpathSync(path), path), 'Use an ordinary single-link report');
};
const present = (path: string) => {
  try { lstatSync(path); return true; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false; throw error; }
};
const record = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
function keys(value: unknown, allowed: readonly string[]) {
  assert(record(value) && Object.keys(value).length === allowed.length
    && Object.keys(value).every(key => allowed.includes(key)), 'Unexpected report fields');
}
function counts(value: unknown, zero = false, dotted = false) {
  assert(record(value) && Object.keys(value).length <= 64 && Object.entries(value).every(([key, count]) =>
    (dotted ? /^[a-z][a-z0-9_]*(?:\.[a-z0-9_]+)*$/.test(key) && key.length <= 128 : /^[a-z][a-z0-9_]{0,63}$/.test(key))
    && Number.isSafeInteger(count) && Number(count) >= 0 && (!zero || count === 0)), 'Use public aggregate counts');
}
function validateReport(value: unknown): asserts value is ReviewReport {
  keys(value, ['schemaVersion', 'evidence', 'retainedSyntheticTemp', 'selectedUsesApprovedDatePair', 'limitations', 'scenarios', 'rootChecks', 'source']);
  const report = value as ReviewReport;
  assert(report.schemaVersion === 1 && report.evidence === 'offline_synthetic_empty_target_prediction'
    && report.retainedSyntheticTemp === true && report.selectedUsesApprovedDatePair === true, 'Use executed adopted-scenario evidence');
  assert(Array.isArray(report.limitations) && report.limitations.length === 7 && report.limitations.every(line => typeof line === 'string' && line.length < 500), 'Record evidence limitations');
  assert(Array.isArray(report.scenarios) && report.scenarios.length === 2, 'Compare two scenarios');
  const dates = [
    ['historical_oct06', '2026-10-04', '2026-10-03', '2026-10-06', '2026-11-02'],
    ['selected_scenario', '2026-10-11', '2026-10-10', '2026-10-14', '2026-11-10'],
  ];
  const artifacts = ['classdb_export', 'registrations_export', 'applications_export', 'feedback_export', 'load_plan',
    '01-running-classes', '02-codes', '03-teachers', '04-rooms', '05-branches', '06-courses', '07-schedule', '08-clashes', '09-roster'];
  report.scenarios.forEach((scenario, index) => {
    keys(scenario, ['label', 'seed', 'asOfExclusive', 'feedbackThrough', 'goLive', 'sessionWindow', 'closureDays', 'closureDaysInWindow',
      'projectionCounts', 'syntheticDecide', 'decideRerun', 'privacy', 'prediction', 'artifacts']);
    assert.deepEqual([scenario.label, scenario.asOfExclusive, scenario.feedbackThrough, scenario.goLive, scenario.sessionWindow.through], dates[index]);
    assert(scenario.seed === 17 && scenario.sessionWindow.from === scenario.goLive, 'Use the reviewed fixed seed/date pair');
    keys(scenario.sessionWindow, ['from', 'through']);
    assert.deepEqual(scenario.closureDays, ['2026-10-13', '2026-10-23']);
    assert.deepEqual(scenario.closureDaysInWindow, index ? ['2026-10-23'] : ['2026-10-13', '2026-10-23']);
    counts(scenario.projectionCounts, false, true); counts(scenario.privacy, true);
    keys(scenario.syntheticDecide, ['files', 'writes']); counts(scenario.syntheticDecide);
    assert.deepEqual(scenario.decideRerun, { files: 0, writes: 0 }, 'The executed decision rerun must be idempotent');
    keys(scenario.prediction, ['classesLoadable', 'classesSkipped', 'roomsLoadable', 'teachersLoadable', 'pupilsLoadable', 'membershipsLoadable',
      'sessionsBeforeClosures', 'sessionsClosedDays', 'sessionsClashCount', 'sessionsCreated', 'sessionsExistingSkipped']);
    const { classesSkipped, ...numbers } = scenario.prediction;
    counts(classesSkipped);
    assert(Object.values(numbers).every(count => Number.isSafeInteger(count) && count >= 0), 'Use nonnegative empty-target predictions');
    assert(scenario.prediction.sessionsExistingSkipped === 0, 'Existing-target behavior is outside this report');
    assert(Array.isArray(scenario.artifacts) && scenario.artifacts.length === artifacts.length, 'Fingerprint every generated artifact');
    assert.deepEqual(scenario.artifacts.map(item => item.artifact).sort(), [...artifacts].sort());
    scenario.artifacts.forEach(item => { keys(item, ['artifact', 'sha256']); assert(/^[a-f0-9]{64}$/.test(item.sha256)); });
  });
  keys(report.rootChecks, ['migrationTests', 'typecheck', 'newSyntheticTests', 'invalidSnapshotCases', 'invalidDateCode', 'refusedRootCode', 'historicalDefaultPreserved']);
  assert(report.rootChecks.typecheck === true && report.rootChecks.historicalDefaultPreserved === true
    && report.rootChecks.invalidDateCode === 'usage' && report.rootChecks.refusedRootCode === 'root_not_allowed');
  for (const count of [report.rootChecks.migrationTests, report.rootChecks.newSyntheticTests, report.rootChecks.invalidSnapshotCases]) assert(Number.isSafeInteger(count) && count > 0);
  keys(report.source, ['commit', 'appReuse']); assert(/^[a-f0-9]{40}$/.test(report.source.commit), 'Use a full committed source SHA');
  keys(report.source.appReuse, ['pack', 'js', 'css', 'liveUrl', 'actualRoleDeviceChecks', 'reused']);
  const reuse = report.source.appReuse;
  assert(/^\d{4}-\d{2}-\d{2}_\d{4}_payroll-export$/.test(reuse.pack) && /^index-[A-Za-z0-9_-]+\.js$/.test(reuse.js)
    && /^index-[A-Za-z0-9_-]+\.css$/.test(reuse.css) && reuse.liveUrl === 'http://127.0.0.1:5175/login'
    && reuse.actualRoleDeviceChecks === 8 && reuse.reused === true, 'Identify dated unchanged-app evidence');
}

function evidence() {
  const gitDir = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim();
  const reviewRoot = join(dirname(resolve(gitDir)), 'review'); ordinaryDirectory(reviewRoot);
  const input = process.env.R17_SCENARIO_REPORT;
  assert(input && isAbsolute(input), 'Set an absolute R17_SCENARIO_REPORT under the main review root');
  const path = resolve(input), inside = relative(reviewRoot, path);
  assert(inside && !isAbsolute(inside) && !inside.split(sep).includes('..'), 'Report stays inside main review');
  let ancestor = reviewRoot;
  for (const part of inside.split(sep).slice(0, -1)) { ancestor = join(ancestor, part); ordinaryDirectory(ancestor); }
  ordinaryFile(path);
  const bytes = readFileSync(path), report: unknown = JSON.parse(bytes.toString('utf8'));
  validateReport(report);
  const output = resolve(process.env.REVIEW_DIR ?? '');
  assert(dirname(output) === reviewRoot && /^\d{4}-\d{2}-\d{2}_\d{4}_r17-scenario$/.test(basename(output)), 'Use a fresh dated R17 capture pack');
  assert(!present(join(output, 'index.html')) && !present(join(output, 'verification.json')) && !present(join(output, 'accounts.html')), 'Never replace a delivered pack');
  mkdirSync(output, { recursive: true }); ordinaryDirectory(output);
  assert(samePath(realpathSync(output), output));
  const copy = join(output, 'cli-evidence.json');
  if (present(copy)) { ordinaryFile(copy); assert(readFileSync(copy).equals(bytes), 'All capture cases use identical evidence'); }
  else writeFileSync(copy, bytes, { flag: 'wx' });
  return { report, output, sha256: createHash('sha256').update(bytes).digest('hex') };
}

const copy = {
  en: { scope: 'Review-only • synthetic CLI evidence • app unchanged', dates: 'Snapshot and cutover', counts: 'Fresh predicted counts', guards: 'Executed checks and files', next: 'Next Owner session',
    snapshot: 'Snapshot cutoff', feedback: 'Feedback through', cutover: 'Cutover', period: 'Four-week window', historical: 'Historical', adopted: 'Adopted',
    dateNote: '11 Oct is a date-only cutoff: feedback before 11 Oct. It does not certify the 18:00 freeze.',
    metric: 'Empty-target prediction', classes: 'Classes', teachers: 'Teachers', pupils: 'Pupils', memberships: 'Memberships', sessions: 'Sessions', clashes: 'Clashes after fixes',
    predictionNote: 'Predicted, not loaded. Active teachers/rooms, empty target; closure days excluded.', tests: 'Migration tests', added: 'New synthetic tests', invalid: 'Invalid date cases',
    rerun: 'Decision rerun: 0 files / 0 writes', errors: 'usage · root_not_allowed', hashes: 'CSV SHA-256 prefixes', full: 'Full hashes and all counts: cli-evidence.json',
    owner: ['Review and merge this source; freeze the full SHA.', 'Reserve an exclusive TEST/Owner terminal session outside the repo.', 'Production load: 12 vs 13 Oct guard is unresolved.', 'Cloud R17, private rehearsals and physical devices are not run.', 'Legal pause, payroll acceptance and peak facts remain open.'],
    reuse: 'Reuse: 8 dated actual role/device checks; unchanged app JS/CSS.', notRun: 'No DB, hosted, timing/load, real payroll or physical-device result.', source: 'Source', hash: 'Report SHA-256' },
  th: { scope: 'หน้าตรวจเท่านั้น • หลักฐาน CLI จำลอง • แอปไม่เปลี่ยน', dates: 'วันตัดข้อมูลและวันเริ่มใช้', counts: 'จำนวนคาดการณ์จากรอบใหม่', guards: 'ผลตรวจและไฟล์ที่สร้างจริง', next: 'ขั้นต่อไปสำหรับเจ้าของ',
    snapshot: 'วันตัดข้อมูล', feedback: 'ข้อมูลถึงวันที่', cutover: 'วันเริ่มใช้', period: 'ช่วงสี่สัปดาห์', historical: 'เดิม', adopted: 'อนุมัติ',
    dateNote: '11 ต.ค. เป็นวันตัดข้อมูล: ใช้ข้อมูลก่อนวันที่ 11 ไม่ได้ยืนยันไฟล์ ณ เวลาหยุดแก้ไข 18:00 น.',
    metric: 'คาดการณ์เมื่อฐานว่าง', classes: 'ชั้นเรียน', teachers: 'ครู', pupils: 'นักเรียน', memberships: 'การลงชั้นเรียน', sessions: 'คาบเรียน', clashes: 'เวลาซ้อนหลังแก้ไข',
    predictionNote: 'คาดการณ์ ยังไม่โหลดจริง สมมุติครูและห้องพร้อม ฐานว่าง และตัดวันหยุดออกแล้ว', tests: 'ทดสอบย้ายข้อมูล', added: 'ทดสอบจำลองใหม่', invalid: 'กรณีวันที่ไม่ถูกต้อง',
    rerun: 'ตัดสินใจซ้ำ: 0 ไฟล์ / 0 การแก้ไข', errors: 'usage · root_not_allowed', hashes: 'ส่วนต้น SHA-256 ของ CSV', full: 'แฮชเต็มและจำนวนทั้งหมด: cli-evidence.json',
    owner: ['ตรวจและรวมซอร์ส แล้วตรึง SHA เต็ม', 'จอง TEST เฉพาะ เจ้าของใช้เทอร์มินัลนอก repo', 'วันโหลดจริง 12 หรือ 13 ต.ค. ยังติดข้อกำหนด', 'คลาวด์ ข้อมูลจริง และอุปกรณ์จริง ยังไม่ได้ตรวจ', 'งานกฎหมายหยุดอยู่ ค่าแรงและยอดใช้พร้อมกันยังไม่ครบ'],
    reuse: 'ใช้หลักฐานเดิม: 8 การตรวจบทบาท/อุปกรณ์ แอป JS/CSS เดิม', notRun: 'ไม่ยืนยัน DB คลาวด์ เวลา/โหลด ค่าแรง หรืออุปกรณ์จริง', source: 'ซอร์ส', hash: 'SHA-256 รายงาน' },
} as const;
const escape = (value: string | number) => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));
const styles = `:root{font:17px/1.6 system-ui,"Noto Sans Thai",sans-serif;color:#231438;background:#faf8fe}*{box-sizing:border-box}body{margin:0}main{max-width:880px;margin:auto;padding:24px 18px}.scope{font-size:13px;color:#625378;margin:0 0 14px}.panel{background:white;border:1px solid #ddd4ef;border-radius:24px;padding:24px}.number{display:inline-block;background:#663bc4;color:white;border-radius:50%;width:42px;height:42px;text-align:center;line-height:42px;font-weight:700}h1{font-size:30px;line-height:1.35;margin:12px 0 18px}h2{font-size:17px;margin:16px 0 8px}p{margin:10px 0}table{border-collapse:collapse;width:100%}caption{text-align:left;color:#625378;font-size:14px;margin-bottom:10px}th,td{text-align:left;padding:9px 4px;border-bottom:1px solid #eee8f5}thead{font-size:14px;color:#625378}tbody td{font-variant-numeric:tabular-nums;font-weight:700}th{font-weight:600}code{font:14px/1.5 ui-monospace,monospace;overflow-wrap:anywhere}.note{background:#f1ecfa;border-radius:14px;padding:12px 14px;font-size:15px}.checks{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.checks div{background:#f1ecfa;border-radius:14px;padding:12px}.checks strong{display:block;font-size:24px}.checks span{font-size:13px}.hashes{display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:13px}.hashes div{border-bottom:1px solid #eee8f5;padding:6px 0}.hashes code{display:block}ul{padding-left:22px;margin:8px 0}li{margin:9px 0}.foot{font-size:13px;color:#625378;overflow-wrap:anywhere;margin-top:14px}@media(max-width:500px){main{padding:14px}.panel{padding:16px;border-radius:20px}h1{font-size:25px;margin-bottom:14px}th,td{padding:8px 3px;font-size:15px}.checks{gap:6px}.checks div{padding:9px}.checks span{font-size:12px}.note{padding:10px 12px;font-size:14px}}`;

for (const locale of ['th', 'en'] as const) test(`R17 scenario evidence: ${locale}`, async ({ page }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== 'r17-scenario', 'Only run the R17-scenario review pack');
  const { report, output, sha256 } = evidence(), text = copy[locale], [old, selected] = report.scenarios;
  // setContent renders a review-only report, not a simulated product/terminal state.
  await page.route('**/*', route => route.abort());
  const rows = (labels: readonly string[], values: readonly (readonly (string | number)[])[]) => `<table>${values.map((row, index) => `<tr><th scope="row">${escape(labels[index])}</th>${row.map(value => `<td>${escape(value)}</td>`).join('')}</tr>`).join('')}</table>`;
  const exports = selected.artifacts.filter(item => item.artifact.endsWith('_export'));
  const panels = [
    rows([text.snapshot, text.feedback, text.cutover, text.period], [[selected.asOfExclusive], [selected.feedbackThrough], [selected.goLive], [`${selected.sessionWindow.from} → ${selected.sessionWindow.through}`]])
      + `<p class="note">${escape(text.dateNote)}</p><h2>${escape(text.historical)}</h2><p><code>${escape(old.asOfExclusive)} → ${escape(old.goLive)}</code></p>`,
    `<table><caption>${escape(text.metric)}</caption><thead><tr><th></th><th>${escape(text.historical)}</th><th>${escape(text.adopted)}</th></tr></thead><tbody>`
      + [ ['classesLoadable', text.classes], ['teachersLoadable', text.teachers], ['pupilsLoadable', text.pupils], ['membershipsLoadable', text.memberships], ['sessionsCreated', text.sessions], ['sessionsClashCount', text.clashes] ].map(([key, label]) => `<tr><th scope="row">${escape(label)}</th><td>${escape(old.prediction[key as keyof typeof old.prediction] as number)}</td><td>${escape(selected.prediction[key as keyof typeof selected.prediction] as number)}</td></tr>`).join('')
      + `</tbody></table><p class="note">${escape(text.predictionNote)}</p>`,
    `<div class="checks">${[[report.rootChecks.migrationTests, text.tests], [report.rootChecks.newSyntheticTests, text.added], [report.rootChecks.invalidSnapshotCases, text.invalid]].map(([value, label]) => `<div><strong>${escape(value)}</strong><span>${escape(label)}</span></div>`).join('')}</div>`
      + `<p>${escape(text.rerun)}</p><p><code>${escape(text.errors)}</code></p><h2>${escape(text.hashes)}</h2><div class="hashes">${exports.map(item => `<div>${escape(item.artifact)}<code>${escape(item.sha256.slice(0, 12))}…</code></div>`).join('')}</div><p class="note">${escape(text.full)}</p>`,
    `<p><b>${escape(text.source)}:</b> <code>${escape(report.source.commit.slice(0, 12))}…</code></p><ul>${text.owner.map(line => `<li>${escape(line)}</li>`).join('')}</ul><p class="note">${escape(text.reuse)}</p>`,
  ];
  const ids = ['01-r17-dates', '02-r17-counts', '03-r17-checks', '04-r17-owner'];
  const titles = [text.dates, text.counts, text.guards, text.next];
  assert(['desktop', 'tablet', 'phone'].includes(info.project.name), 'Use the documented review projects');
  for (let index = 0; index < panels.length; index++) {
    const id = `${ids[index]}-${locale}`, projectDir = join(output, info.project.name);
    if (present(projectDir)) { ordinaryDirectory(projectDir); assert(samePath(realpathSync(projectDir), projectDir)); }
    const shotFile = join(projectDir, `${id}.png`), manifest = join(output, 'manifest.jsonl');
    assert(!present(shotFile), 'Never overwrite an existing capture, including dangling links');
    if (present(manifest)) {
      ordinaryFile(manifest);
      const seen = new Set<string>();
      for (const line of readFileSync(manifest, 'utf8').split(/\r?\n/).filter(Boolean)) {
        const entry: unknown = JSON.parse(line);
        keys(entry, ['id', 'title', 'check', 'fullPage', 'project', 'file']);
        const item = entry as { id: string; title: string; check: string; fullPage: false; project: string; file: string };
        assert(typeof item.id === 'string' && ['th', 'en'].some(language => ids.some(step => item.id === `${step}-${language}`))
          && ['desktop', 'tablet', 'phone'].includes(item.project) && item.file === `${item.project}/${item.id}.png`
          && item.fullPage === false && typeof item.title === 'string' && typeof item.check === 'string'
          && item.check.endsWith(`Source ${report.source.commit}; report SHA-256 ${sha256}.`), 'Append only this report’s bounded capture records');
        assert(!seen.has(item.file), 'Capture paths must be unique'); seen.add(item.file);
        const earlierDir = join(output, item.project); ordinaryDirectory(earlierDir);
        assert(samePath(realpathSync(earlierDir), earlierDir)); ordinaryFile(join(output, item.file));
      }
    }
    await page.setContent(`<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(titles[index])}</title><style>${styles}</style></head><body><main><p class="scope">${escape(text.scope)}</p><section class="panel"><span class="number">${index + 1}</span><h1>${escape(titles[index])}</h1>${panels[index]}<p class="foot">${escape(text.notRun)}<br>${escape(text.hash)}: <code>${sha256.slice(0, 12)}…</code></p></section></main></body></html>`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.locator('.panel').evaluate(element => element.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
    await capture(page, info, { id, title: titles[index], fullPage: false,
      check: `${text.scope}. ${text.full}. ${text.notRun} Source ${report.source.commit}; report SHA-256 ${sha256}.` });
    ordinaryFile(shotFile); ordinaryFile(manifest);
  }
});

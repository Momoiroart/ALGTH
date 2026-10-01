import { test, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
// @ts-expect-error Plain JavaScript collector is tested separately by Vitest.
import { sanitizeMeasurementReport, summary } from '../../scripts/measure/ops-measurement.mjs';
// @ts-expect-error Plain JavaScript evidence guard is tested separately by Vitest.
import { requireCompleteMeasurementMatrix } from '../../scripts/review/ops-measurement-evidence.mjs';
import { capture } from './support';

// Numbered review-only panels display exact recorded aggregates; they never
// simulate a terminal or claim a hosted/application screenshot. Root runs them.
type Sample = { mode: string; role: string; project: string; phase: string; fixtureClasses: number | null;
  elapsedMs: number; requests: number; classCount: number; decodedBodyBytes: number;
  tableCounts: { key: string; requests: number }[] };
type Report = { measuredAt: string; source: { commit: string; webTree: string }; samples: Sample[] };
const samePath = (a: string, b: string) => resolve(a).toLowerCase() === resolve(b).toLowerCase();
const plainDir = (path: string) => {
  const s = lstatSync(path); assert(s.isDirectory() && !s.isSymbolicLink() && samePath(realpathSync(path), path));
};
const plainFile = (path: string) => {
  const s = lstatSync(path); assert(s.isFile() && !s.isSymbolicLink() && s.nlink === 1 && samePath(realpathSync(path), path));
};
const exists = (path: string) => { try { lstatSync(path); return true; } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return false; throw e; } };
const escape = (v: string | number) => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const number = (v: number) => new Intl.NumberFormat('en', { maximumFractionDigits: 1 }).format(v);
const copy = {
  en: { scope: 'Review-only • measured local reads • app unchanged', titles: ['Small demo: actual reads', 'Browser fixtures: pagination', 'Warm navigation and refresh', 'Before wider use'],
    role: 'Role', classes: 'Classes', reads: 'Reads', ms: 'UI + drain ms', bytes: 'Decoded KiB', count: 'Fixture classes', pages: 'Class pages',
    actual: 'Read/time/byte figures are medians of two sequential samples per role/device. Fresh app/query after sign-in; assets may be cached. Small retained synthetic data, without a hosted or peak-load result.',
    mocked: 'One sample per class count/device. Operation reads are mocked. Timing includes fixture/browser overhead; it does not measure Postgres.',
    warm: 'Read/time figures are medians of two sequential samples per role/device. Warm navigation/filtering retains the query cache. Teacher pay-summary reads are included. Cached class reads do not make saves free.',
    refetch: 'Pure fake-client tests separately check complete refetch after success: 21 admin / 20 teacher / 22 combined-role reads. No real operation write.',
    gates: ['Agree simultaneous peak and speed targets.', 'Measure hosted TEST reads and eligible writes.', 'Improve only demonstrated query bottlenecks.', 'Accept actual devices, data and payroll separately.'],
    footer: 'Individual samples and full hashes: measurement.json. No capacity certification.', hash: 'Report SHA-256', source: 'Source', time: 'Measured UTC' },
  th: { scope: 'หน้าตรวจเท่านั้น • วัดการอ่านในเครื่อง • แอปไม่เปลี่ยน', titles: ['เดโมขนาดเล็ก: อ่านจริง', 'ข้อมูลจำลอง: การแบ่งหน้า', 'แคชและการอ่านหลังบันทึก', 'ก่อนขยายการใช้งาน'],
    role: 'บทบาท', classes: 'ชั้นเรียน', reads: 'การอ่าน', ms: 'พร้อมใช้ ms', bytes: 'ถอดรหัส KiB', count: 'ชั้นเรียนจำลอง', pages: 'หน้าที่อ่าน',
    actual: 'จำนวนอ่าน/เวลา/ไบต์แสดงค่ามัธยฐานจาก 2 ตัวอย่างต่อบทบาท/อุปกรณ์ เริ่มแอป/query ใหม่หลังล็อกอิน ไฟล์อาจอยู่ในแคช ข้อมูลเดโมสมมติขนาดเล็ก ไม่ใช่ผลคลาวด์หรือ peak',
    mocked: '1 ตัวอย่างต่อจำนวนคลาส/อุปกรณ์ การอ่านงานเป็นข้อมูลจำลอง เวลาเป็นงานเบราว์เซอร์/fixture ไม่ใช่ประสิทธิภาพ Postgres',
    warm: 'จำนวนอ่าน/เวลาเป็นค่ามัธยฐานจาก 2 ตัวอย่างต่อบทบาท/อุปกรณ์ ค้นหาและสลับหน้าจากแคชเดิม รวมสรุปค่าแรงครู ใช้แคชชั้นเรียนไม่ได้แปลว่าบันทึกไม่มีต้นทุน',
    refetch: 'ทดสอบด้วย fake client แยก: หลังสำเร็จอ่านใหม่ทั้งหมด 21 ผู้ดูแล / 20 ครู / 22 บทบาทรวม ไม่มีการบันทึกงานจริง',
    gates: ['ตกลงจำนวนใช้พร้อมกันและเกณฑ์ความเร็ว', 'วัดการอ่าน/เขียนที่อนุญาตใน hosted TEST', 'แก้ query เฉพาะจุดที่หลักฐานพบปัญหา', 'ตรวจอุปกรณ์ ข้อมูล และค่าแรงแยกต่างหาก'],
    footer: 'แต่ละตัวอย่างและแฮชเต็ม: measurement.json ไม่รับรอง capacity', hash: 'SHA-256 รายงาน', source: 'ซอร์ส', time: 'เวลาวัด UTC' },
} as const;
const styles = `:root{font:16px/1.6 system-ui,"Noto Sans Thai",sans-serif;color:#231438;background:#faf8fe}*{box-sizing:border-box}body{margin:0}main{max-width:850px;margin:auto;padding:20px 16px}.scope,.foot{font-size:13px;color:#625378;overflow-wrap:anywhere}.panel{background:white;border:1px solid #ddd4ef;border-radius:24px;padding:24px}.number{display:inline-block;border-radius:50%;width:40px;height:40px;text-align:center;line-height:40px;background:#663bc4;color:#fff;font-weight:700}h1{font-size:29px;line-height:1.35;margin:12px 0 18px}p{margin:10px 0}.note{background:#f1ecfa;border-radius:14px;padding:12px;font-size:15px}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{text-align:left;border-bottom:1px solid #eee8f5;padding:8px 4px}th{font-size:13px;color:#625378}td{font-weight:650}code{font:13px/1.5 ui-monospace,monospace;overflow-wrap:anywhere}li{margin:12px 0}ul{padding-left:22px}@media(max-width:500px){main{padding:14px}.panel{padding:16px;border-radius:20px}h1{font-size:25px}td{font-size:15px}th{font-size:12px}.note{font-size:14px;padding:10px}.foot{font-size:12px}}`;

for (const locale of ['th', 'en'] as const) test(`Operations measurement evidence: ${locale}`, async ({ page }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== 'ops-measurement', 'Only run this bounded review topic');
  const gitDir = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim();
  const reviewRoot = join(dirname(resolve(gitDir)), 'review'), output = resolve(process.env.REVIEW_DIR ?? '');
  plainDir(reviewRoot); assert(dirname(output) === reviewRoot && /^\d{4}-\d{2}-\d{2}_\d{4}_ops-measurement$/.test(basename(output)));
  plainDir(output); plainFile(join(output, 'measurement.json'));
  assert(!exists(join(output, 'verification.json')) && !exists(join(output, 'index.html')), 'Never recapture a delivered pack');
  const bytes = readFileSync(join(output, 'measurement.json'));
  const report = requireCompleteMeasurementMatrix(sanitizeMeasurementReport(JSON.parse(bytes.toString('utf8')))) as Report;
  const sha = createHash('sha256').update(bytes).digest('hex'), text = copy[locale];
  await page.route('**/*', route => route.abort());
  const project = info.project.name === 'phone' ? 'phone' : 'desktop';
  const samples = report.samples.filter(s => s.project === project);
  const actual = samples.filter(s => s.mode === 'actual-local-small-readonly' && s.phase === 'cold-classes');
  const warm = samples.filter(s => s.mode === 'actual-local-small-readonly' && s.phase === 'warm-navigation');
  const fixture = samples.filter(s => s.mode === 'browser-fixture-readonly' && s.phase === 'cold-classes');
  assert(actual.length >= 2 && warm.length >= 2 && fixture.length >= 4, 'Require this project’s actual and fixture measurements');
  const table = (headers: readonly string[], rows: (string | number)[][]) => `<table><thead><tr>${headers.map(h => `<th scope="col">${escape(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(v => `<td>${escape(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const roles = ['admin', 'teacher'];
  const actualRows = roles.map(role => {
    const group = actual.filter(s => s.role === role); assert(group.length >= 1);
    return [role, group[0].classCount, number(summary(group.map(s => s.requests)).median), number(summary(group.map(s => s.elapsedMs)).median)];
  });
  const fixtureRows = [0, 500, 501, 1000].map(count => {
    const sample = fixture.find(s => s.fixtureClasses === count); assert(sample);
    return [number(count), sample.tableCounts.find(t => t.key === 'classes')?.requests ?? 0, number(sample.elapsedMs)];
  });
  const warmRows = roles.map(role => {
    const group = warm.filter(s => s.role === role); assert(group.length === 2);
    return [role, number(summary(group.map(s => s.requests)).median), number(summary(group.map(s => s.elapsedMs)).median)];
  });
  const panels = [
    table([text.role, text.classes, text.reads, text.ms], actualRows) + `<p class="note">${escape(text.actual)}</p>`
      + table([text.role, text.bytes], roles.map(role => { const group = actual.filter(s => s.role === role); return [role, number(summary(group.map(s => s.decodedBodyBytes / 1024)).median)]; })),
    table([text.count, text.pages, text.ms], fixtureRows) + `<p class="note">${escape(text.mocked)}</p>`,
    table([text.role, text.reads, text.ms], warmRows)
      + `<p class="note">${escape(text.warm)}</p><p>${escape(text.refetch)}</p>`,
    `<ul>${text.gates.map(g => `<li>${escape(g)}</li>`).join('')}</ul><p class="note">${escape(text.footer)}</p><p><b>${escape(text.source)}</b><br><code>${report.source.commit}</code></p><p><b>${escape(text.time)}</b><br><code>${report.measuredAt}</code></p>`,
  ];
  const ids = ['01-actual-reads', '02-fixture-pages', '03-warm-refresh', '04-next-gates'];
  const checks = locale === 'en' ? [
    `Compare the actual small-demo table with measurement.json: admin ${actualRows[0][2]} reads, teacher ${actualRows[1][2]}; time/bytes are medians of two samples per role/device. ${text.actual}`,
    `Inspect mocked 0/500/501/1000 classes: class pages 1/2/2/3 and exact fixture totals. ${text.mocked}`,
    `Inspect actual warm navigation: admin ${warmRows[0][1]} reads, teacher ${warmRows[1][1]} pay-summary reads. Separate fake-client saves refetch 21/20/22 for admin/teacher/both. ${text.warm}`,
    'Inspect four pending Owner acceptance gates. These are next actions, without a hosted/device/payroll/capacity pass.',
  ] : [
    `เทียบตารางอ่านจริงกับ measurement.json: ผู้ดูแล ${actualRows[0][2]} ครั้ง ครู ${actualRows[1][2]} ครั้ง เวลา/ไบต์เป็นค่ามัธยฐาน2ตัวอย่างต่อบทบาท/อุปกรณ์ ${text.actual}`,
    `ดูคลาสจำลอง0/500/501/1000: อ่านหน้าคลาส1/2/2/3และยอดตรง fixture ${text.mocked}`,
    `ดูสลับหน้าจริงจากแคช: ผู้ดูแล ${warmRows[0][1]} ครั้ง ครูอ่านสรุปค่าแรง ${warmRows[1][1]} ครั้ง แยกทดสอบบันทึกด้วย fake client อ่านใหม่21/20/22ตามบทบาท ${text.warm}`,
    'ดูสี่ด่านที่รอ Owner ตรวจรับ เป็นงานถัดไป ยังไม่ผ่านคลาวด์/อุปกรณ์จริง/ค่าแรง/capacity',
  ];
  for (let i = 0; i < panels.length; i++) {
    const id = `${ids[i]}-${locale}`, dir = join(output, info.project.name), file = join(dir, `${id}.png`);
    if (exists(dir)) plainDir(dir); assert(!exists(file), 'Never replace screenshot leaves');
    const manifest = join(output, 'manifest.jsonl');
    if (exists(manifest)) {
      plainFile(manifest); const seen = new Set<string>();
      for (const line of readFileSync(manifest, 'utf8').split(/\r?\n/).filter(Boolean)) {
        const entry = JSON.parse(line) as { id: string; project: string; file: string; check: string; fullPage: boolean };
        assert(Object.keys(entry).sort().join(',') === 'check,file,fullPage,id,project,title');
        assert(['desktop', 'tablet', 'phone'].includes(entry.project) && ['th', 'en'].some(lang => ids.some(step => entry.id === `${step}-${lang}`))
          && entry.file === `${entry.project}/${entry.id}.png` && entry.fullPage === false && entry.check.endsWith(`Source ${report.source.commit}; report SHA-256 ${sha}.`)
          && !seen.has(entry.file), 'Append only this report’s unique bounded records');
        seen.add(entry.file); plainDir(join(output, entry.project)); plainFile(join(output, entry.file));
      }
    }
    const scopeDevice = info.project.name === 'tablet' ? (locale === 'th' ? 'มุมมองแท็บเล็ต • ใช้ค่าที่วัดบน PC' : 'Tablet viewport • reuses PC measurements') : project;
    await page.setContent(`<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${styles}</style></head><body><main><p class="scope">${escape(text.scope)} • ${scopeDevice}</p><section class="panel"><span class="number">${i + 1}</span><h1>${escape(text.titles[i])}</h1>${panels[i]}<p class="foot">${escape(text.footer)}<br>${escape(text.hash)} <code>${sha.slice(0, 12)}…</code></p></section></main></body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.locator('.panel').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
    await capture(page, info, { id, title: text.titles[i], fullPage: false,
      check: `${text.scope}. ${checks[i]} ${info.project.name === 'tablet' ? 'Tablet summaries reuse desktop measurements; tablet timing is not measured. ' : ''}${text.footer} Source ${report.source.commit}; report SHA-256 ${sha}.` });
    plainFile(file); plainFile(manifest);
  }
});

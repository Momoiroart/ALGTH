import { test, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
// Fixed tracked examples only; this helper has no real-input path or comparison CLI.
// @ts-ignore JavaScript evidence helper is intentionally independent of app compilation.
import { exists, git, ordinaryDirectory, ordinaryFile, preparationEvidence, sourceIdentity } from '../../scripts/review/r19-preparation-evidence.mjs';
import { capture } from './support';

const ids = ['01-r19-scope', '02-r19-matches', '03-r19-blockers', '04-r19-worksheet'];
const languages = ['th', 'en'] as const;
const projects = ['desktop', 'tablet', 'phone'];
const escape = (value: unknown) => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
const money = (cents: number) => `฿${(cents / 100).toFixed(2)}`;
const copy = {
  en: {
    scope: 'Review only · fictional examples · app unchanged',
    titles: ['Two different payroll tracks', 'Matching fictional examples', 'A zero total can hide a mismatch', 'Blank Owner acceptance checklist'],
    checks: ['Look at the two track cards. Expect September per-teacher reconciliation separate from the post-cutover stored-snapshot export, with real acceptance pending.',
      'Look at the amounts. Expect fictional 12,535-cent matches and 10 + 20 = 30 integer cents; nonpayable R18 snapshots excluded; example-only policy and official readiness false.',
      'Look at individual differences and blocker counts. Expect two mismatches despite net zero, incomplete totals unavailable, and the Bangkok 16 September boundary. Full fixed codes are in preparation.json.',
      'Look at every blank worksheet field. Expect pending private decisions, shadow pay and unlocked periods; no completed acceptance.'],
    scopeNote: 'Preparation is ready. Real payroll acceptance is pending.',
    r19: 'R19 · September reconciliation', r19Body: 'Private old-system totals ↔ agreed historical calculation. Match each teacher and the same period.',
    r18: 'R18 · post-cutover export', r18Body: 'Approved platform logs → stored amounts and payable flags. Bangkok teaching date; one half-month range.',
    separate: 'Imported history is excluded from R18. It cannot supply the September baseline.',
    official: 'Official pay: not ready · shadow pay stays · periods stay unlocked',
    match: 'One teacher, matching totals', matched: 'Matched in this example', reference: 'Reference', candidate: 'Candidate', exact: 'Integer cents: 10 + 20 = 30',
    example: 'Example-only exact matching. Real rounding and tolerance still need agreement.',
    snapshot: 'R18 stored snapshots', excluded: 'nonpayable → excluded', payable: 'payable → included', total: 'Payable export total',
    amountNote: 'These are fictional amounts, never proposed rates. R18 is not an R19 comparison.',
    offset: 'Two teachers still differ', teacherA: 'Teacher A', teacherB: 'Teacher B', net: 'School net difference', mismatch: '2 teacher mismatches · comparison blocked',
    blocks: ['Missing teacher map', 'Repeated row', 'Missing amount / unconfirmed rule', 'Bangkok half-month mismatch'],
    blockNote: 'Incomplete comparisons show unavailable totals, never zero.',
    boundary: '15 Sep 17:30 UTC → 16 Sep 00:30 Bangkok',
    private: 'Fill a private copy outside the repository. This tracked worksheet stays blank.',
    worksheet: ['Reference source + teacher mapping', 'Same dates + monthly/half-month basis', 'Complete historical rules + rounding', 'Individual differences + payroll review', 'R18 handover + late-form decisions', 'Separate official-pay / lock approval'],
    pending: 'All decisions pending.', worksheetNote: 'Full worksheet: docs/runbooks/r19-acceptance-preparation.md',
    dates: 'Conditional 14 Oct launch. Revised handover dates need Owner approval; existing 16 Oct payday / 27 Oct cutoff are unchanged.',
    foot: 'No real totals, parser, DB write, hosted test or payroll approval.'
  },
  th: {
    scope: 'หน้าตรวจเท่านั้น · ข้อมูลสมมติ · แอปไม่เปลี่ยน',
    titles: ['งานเงินเดือนสองส่วนที่ต่างกัน', 'ตัวอย่างสมมติที่ยอดตรง', 'ยอดรวมศูนย์อาจซ่อนผลต่าง', 'แบบตรวจรับเปล่าสำหรับ Owner'],
    checks: ['ดูการ์ดงานสองส่วน ต้องแยกการเทียบรายครูเดือนกันยายนจากส่งออกยอดบันทึกหลังเริ่มใช้ และยังรอการตรวจรับจริง',
      'ดูยอดสมมติ 12,535 หน่วยที่ตรง และ 10 + 20 = 30 หน่วย ไม่รวมยอด R18 ที่ไม่มีสิทธิจ่าย ใช้กติกาตัวอย่างและยังไม่พร้อมจ่ายจริง',
      'ดูผลต่างรายครูและจำนวนปัญหา ต้องยังมีครูสองคนยอดต่างแม้รวมศูนย์ ข้อมูลไม่ครบเทียบยอดไม่ได้ และเวลาไทยเป็น 16 กันยายน รหัสเต็มอยู่ใน preparation.json',
      'ดูทุกช่องแบบที่ยังว่าง ต้องรอการตัดสินใจส่วนตัว ใช้ยอดเงาและไม่ล็อกงวด ไม่อ้างตรวจรับเสร็จ'],
    scopeNote: 'เตรียมงานเสร็จแล้ว ยังรอการตรวจรับเงินเดือนจริง',
    r19: 'R19 · กระทบยอดกันยายน', r19Body: 'ยอดระบบเดิมส่วนตัว ↔ การคำนวณย้อนหลังที่ตกลง เทียบแยกรายครูและงวดเดียวกัน',
    r18: 'R18 · ส่งออกหลังเริ่มใช้', r18Body: 'บันทึกที่อนุมัติ → ยอดและสิทธิจ่ายที่บันทึก ใช้วันที่สอนเวลาไทยและช่วงครึ่งเดือนเดียว',
    separate: 'R18 ไม่รวมประวัตินำเข้า จึงใช้เป็นฐานเดือนกันยายนไม่ได้',
    official: 'ยังไม่พร้อมจ่ายจริง · คงยอดเงา · ไม่ล็อกงวด',
    match: 'ครูหนึ่งคู่ ยอดตรงกัน', matched: 'ยอดตรงเฉพาะตัวอย่าง', reference: 'อ้างอิง', candidate: 'ยอดคำนวณ', exact: 'หน่วยย่อยจำนวนเต็ม: 10 + 20 = 30',
    example: 'กติกาตรงเป๊ะเฉพาะตัวอย่าง การปัดและผลต่างที่ยอมรับจริงยังรอยืนยัน',
    snapshot: 'ยอดบันทึก R18', excluded: 'ไม่มีสิทธิจ่าย → ไม่รวม', payable: 'จ่ายได้ → รวม', total: 'ยอดรวมที่ส่งออกจ่ายได้',
    amountNote: 'ยอดสมมติ ไม่ใช่เสนออัตรา R18 ไม่ใช่การเทียบ R19',
    offset: 'ครูสองคนยังมียอดต่าง', teacherA: 'ครู A', teacherB: 'ครู B', net: 'ผลต่างรวมโรงเรียน', mismatch: 'ครูสองคนยอดต่าง · ยังไม่ผ่านการเทียบ',
    blocks: ['ยังจับคู่ครูไม่ได้', 'แถวซ้ำ', 'ไม่มียอด / กติกายังไม่ยืนยัน', 'งวดครึ่งเดือนไม่ตรงในเวลาไทย'],
    blockNote: 'ข้อมูลไม่ครบต้องแสดงยอดที่เทียบไม่ได้ ห้ามแทนด้วยศูนย์',
    boundary: '15 ก.ย. 17:30 UTC → 16 ก.ย. 00:30 ไทย',
    private: 'กรอกสำเนาส่วนตัวนอกโครงการ สำเนาใน git นี้ต้องว่าง',
    worksheet: ['แหล่งอ้างอิงและการจับคู่ครู', 'วันที่ตรงกันและเดือน/ครึ่งเดือน', 'กติกาย้อนหลังครบและการปัด', 'ผลต่างรายครูและผู้ทำเงินเดือนตรวจ', 'ส่งมอบ R18 และกติกาฟอร์มย้อนหลัง', 'อนุมัติแยกก่อนจ่ายจริง/ล็อกงวด'],
    pending: 'ทุกหัวข้อยังรอการยืนยัน', worksheetNote: 'แบบเต็ม: docs/runbooks/r19-acceptance-preparation.md',
    dates: 'เริ่ม 14 ต.ค. โดยมีเงื่อนไข วันส่งมอบใหม่รอ Owner วันจ่าย 16 ต.ค. / กำหนดเดิม 27 ต.ค. ยังไม่เปลี่ยน',
    foot: 'ไม่มีข้อมูลเงินจริง ตัวอ่านไฟล์ เขียนฐาน ทดสอบ hosted หรืออนุมัติจ่าย'
  }
};
const styles = `*{box-sizing:border-box}body{margin:0;background:#f6f3ff;color:#25314b;font:16px/1.55 system-ui,"Tahoma",sans-serif}main{max-width:1060px;margin:auto;padding:24px}.scope{font-size:14px;color:#625485;margin:0 0 12px}.panel{background:white;border:1px solid #dcd2ef;border-radius:24px;padding:28px}.number{background:#7040c8;color:white;border-radius:50%;display:inline-grid;place-items:center;width:36px;height:36px;font-weight:750}h1{font-size:30px;line-height:1.25;margin:12px 0 18px}h2{font-size:19px;margin:0 0 6px}p{margin:8px 0}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.box{border:1px solid #ded8ea;background:#faf8ff;border-radius:16px;padding:16px}.note{padding:12px 14px;background:#eee7fb;border-left:4px solid #7040c8;border-radius:10px}.result{font-weight:700;color:#6636ad}.blocked{color:#9a3928;background:#fff1eb;border-color:#f0d0c5}.row{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #e5deed}.row:last-child{border:0}.value{white-space:nowrap;font-weight:750;font-variant-numeric:tabular-nums}.quiet{font-size:14px;color:#625976}.worksheet{list-style:none;margin:10px 0;padding:0}.worksheet li{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #e5deed;padding:10px 0}.blank{min-width:80px;color:#625976;white-space:nowrap}.foot{font-size:13px;line-height:1.45;margin-top:16px;color:#665976}.path{overflow-wrap:anywhere;font-size:13px}code{overflow-wrap:anywhere}@media(max-width:600px){body{font-size:15px;line-height:1.5}main{padding:12px}.scope{font-size:13px;margin-bottom:8px}.panel{padding:18px;border-radius:18px}h1{font-size:24px;margin:10px 0 14px}h2{font-size:17px}.grid{grid-template-columns:1fr;gap:10px}.box{padding:12px}.note{padding:10px}.row{padding:6px 0}.worksheet li{padding:8px 0}.blank{min-width:54px}.foot{font-size:12px;margin-top:12px}.quiet{font-size:13px}.number{width:30px;height:30px}}`;

for (const locale of languages) test(`R19 preparation ${locale}`, async ({ page }, info) => {
  assert(projects.includes(info.project.name));
  const evidence = preparationEvidence(), source = sourceIdentity();
  const main = dirname(resolve(git('rev-parse', '--path-format=absolute', '--git-common-dir')));
  const reviewRoot = join(main, 'review'); ordinaryDirectory(reviewRoot);
  const output = resolve(process.env.REVIEW_DIR ?? '');
  assert(dirname(output).toLowerCase() === reviewRoot.toLowerCase() && /^\d{4}-\d{2}-\d{2}_\d{4}_r19-preparation$/.test(basename(output)));
  for (const file of ['index.html', 'verification.json', 'accounts.html']) assert(!exists(join(output, file)), 'Never replace a delivered pack');
  mkdirSync(output, { recursive: true }); ordinaryDirectory(output);
  const fixtureCopy = join(output, 'preparation.json');
  if (exists(fixtureCopy)) { ordinaryFile(fixtureCopy); assert(readFileSync(fixtureCopy).equals(evidence.fixtureBytes)); }
  else writeFileSync(fixtureCopy, evidence.fixtureBytes, { flag: 'wx' });
  await page.route('**/*', route => route.abort()); // Static review panels; zero app/Auth/DB requests.
  const text = copy[locale], byId = Object.fromEntries(evidence.fixture.cases.map((c: any) => [c.id, c]));
  const offset = byId['offset-net-zero'], match = byId['exact-match'], cents = byId['exact-cents'], snapshot = byId['r18-positive-nonpayable'];
  const row = (label: string, value: unknown) => `<div class="row"><span>${escape(label)}</span><span class="value">${escape(value)}</span></div>`;
  const box = (title: string, body: string) => `<section class="box"><h2>${escape(title)}</h2>${body}</section>`;
  const panels = [
    `<p>${escape(text.scopeNote)}</p><div class="grid">${box(text.r19, `<p>${escape(text.r19Body)}</p>`)}${box(text.r18, `<p>${escape(text.r18Body)}</p>`)}</div><p class="note">${escape(text.separate)}</p><p class="result">${escape(text.official)}</p>`,
    `<div class="grid">${box(text.match, row(text.reference, money(match.expected.referenceCents)) + row(text.candidate, money(match.expected.calculatedCents)) + `<p class="result">✓ ${escape(text.matched)}<br>${escape(text.exact)} → ${money(cents.expected.calculatedCents)}</p>`)}${box(text.snapshot,
      row(`${money(snapshot.input.records[0].storedCents)} · ${text.excluded}`, '—') + row(`${money(snapshot.input.records[1].storedCents)} · ${text.payable}`, '✓') + row(text.total, money(snapshot.expected.snapshotPayableCents)))}</div><p class="note">${escape(text.example)}</p><p class="quiet">${escape(text.amountNote)}</p><p class="result">${escape(text.official)}</p>`,
    `<section class="box blocked"><h2>${escape(text.offset)}</h2>${row(text.teacherA, '+฿1.00')}${row(text.teacherB, '−฿1.00')}${row(text.net, money(offset.expected.differenceCents))}<p class="result">${escape(text.mismatch)}</p></section><div class="box" style="margin-top:12px">${text.blocks.map((label, i) => row(label, i === 2 ? '1 + 1' : '1')).join('')}</div><p class="quiet">${escape(text.boundary)}</p><p class="note">${escape(text.blockNote)}</p>`,
    `<p>${escape(text.private)}</p><p class="result">${escape(text.pending)}</p><ul class="worksheet">${text.worksheet.map(label => `<li><span>${escape(label)}</span><span class="blank">_____</span></li>`).join('')}</ul><p class="path">${escape(text.worksheetNote)}</p><p class="note quiet">${escape(text.dates)}</p><p class="result">${escape(text.official)}</p>`
  ];
  const binding = `Source ${source.commit}; fixture SHA-256 ${evidence.fixtureSHA256}; worksheet SHA-256 ${evidence.contractSHA256}.`;
  for (let step = 0; step < panels.length; step++) {
    const id = `${ids[step]}-${locale}`, projectDir = join(output, info.project.name), manifest = join(output, 'manifest.jsonl');
    if (exists(projectDir)) ordinaryDirectory(projectDir);
    const shot = join(projectDir, `${id}.png`); assert(!exists(shot), 'Never overwrite an existing screenshot');
    if (exists(manifest)) {
      ordinaryFile(manifest); const seen = new Set<string>();
      for (const line of readFileSync(manifest, 'utf8').split(/\r?\n/).filter(Boolean)) {
        const entry = JSON.parse(line);
        assert(Object.keys(entry).sort().join('|') === ['id', 'title', 'check', 'fullPage', 'project', 'file'].sort().join('|'));
        assert(languages.some(lang => ids.some(s => entry.id === `${s}-${lang}`)) && projects.includes(entry.project)
          && entry.file === `${entry.project}/${entry.id}.png` && entry.fullPage === false && typeof entry.title === 'string'
          && typeof entry.check === 'string' && entry.check.endsWith(binding) && !seen.has(entry.file));
        seen.add(entry.file); ordinaryFile(join(output, entry.file));
      }
    }
    await page.setContent(`<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(text.titles[step])}</title><style>${styles}</style></head><body><main><p class="scope">${escape(text.scope)}</p><section class="panel"><span class="number">${step + 1}</span><h1>${escape(text.titles[step])}</h1>${panels[step]}<p class="foot">${escape(text.foot)}</p></section></main></body></html>`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.locator('.panel').evaluate(element => element.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
    await capture(page, info, { id, title: text.titles[step], fullPage: false,
      check: `${text.checks[step]} ${text.scope}. ${text.foot} ${binding}` });
    ordinaryFile(shot); ordinaryFile(manifest);
  }
});

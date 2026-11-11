import fs from 'node:fs';
import crypto from 'node:crypto';

const dir = 'D:/prototype1/review/2026-11-12_0410_tranche3-live-after';
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const manifest = fs.readFileSync(`${dir}/manifest.jsonl`, 'utf8').trim().split(/\r?\n/).map(JSON.parse);
const observations = {
  'desktop/01-en-practice-disclosure.png': 'Authored practice disclosure closed; unchanged assessed player visible below.',
  'desktop/01-th-practice-disclosure.png': 'Thai authored disclaimer and closed disclosure visible above assessed player.',
  'tablet/01-en-practice-disclosure.png': 'Tablet disclosure closed; no XP disclaimer visible without clipping.',
  'tablet/01-th-practice-disclosure.png': 'Thai tablet disclosure closed; copy fits container.',
  'phone/01-en-practice-disclosure.png': 'Phone disclosure closed; no horizontal overflow observed.',
  'phone/01-th-practice-disclosure.png': 'Thai phone disclosure closed; text wraps cleanly.',
  'desktop/02-en-practice-open.png': 'Topbar contained: actions row wrap and stage nodes truncate cleanly. Long content below fold uninspected.',
  'desktop/02-th-practice-open.png': 'Thai header visible without single-character title collision in this still.',
  'tablet/02-en-practice-open.png': 'Tablet topbar separates identity, stage nodes and actions on separate rows.',
  'tablet/02-th-practice-open.png': 'Thai tablet topbar wraps cleanly in this still.',
  'phone/02-en-practice-open.png': 'Phone primary action spans width; zone tabs visible below.',
  'phone/02-th-practice-open.png': 'Thai phone topbar wraps without prior title collision; zone tabs separate.',
  'desktop/03-en-teacher-studio.png': 'CAPTURE DEFECT: unfocused upper studio, empty roster. Superseded by 0420 teacher pack.',
  'desktop/03-th-teacher-studio.png': 'CAPTURE DEFECT: unfocused upper studio, empty roster. Superseded by 0420 teacher pack.',
  'tablet/03-en-teacher-studio.png': 'CAPTURE DEFECT: unfocused studio. Superseded by 0420 teacher pack.',
  'tablet/03-th-teacher-studio.png': 'CAPTURE DEFECT: unfocused studio. Superseded by 0420 teacher pack.',
  'phone/03-en-teacher-studio.png': 'CAPTURE DEFECT: shows lesson picker instead of attendance. Superseded by 0420 teacher pack.',
  'phone/03-th-teacher-studio.png': 'CAPTURE DEFECT: shows lesson picker instead of attendance. Superseded by 0420 teacher pack.',
  'desktop/04-en-batch-unavailable.png': 'Batch dialog unavailable notice and disabled fieldset/select visible.',
  'desktop/04-th-batch-unavailable.png': 'Thai batch dialog unavailable notice and disabled controls visible.',
  'tablet/04-en-batch-unavailable.png': 'Tablet batch dialog unavailable state visible.',
  'tablet/04-th-batch-unavailable.png': 'Thai tablet batch dialog unavailable state visible.',
  'phone/04-en-batch-unavailable.png': 'Phone batch dialog unavailable state visible.',
  'phone/04-th-batch-unavailable.png': 'Thai phone batch dialog unavailable state visible.',
  'desktop/05-en-payroll-preview.png': 'Draft payroll preview visible; no bank exports or calculated byte acceptance.',
  'desktop/05-th-payroll-preview.png': 'Thai draft payroll preview visible.',
  'tablet/05-en-payroll-preview.png': 'Tablet draft payroll preview visible.',
  'tablet/05-th-payroll-preview.png': 'Thai tablet draft payroll preview visible.',
  'phone/05-en-payroll-preview.png': 'Phone draft payroll preview visible; responsive card layout.',
  'phone/05-th-payroll-preview.png': 'Thai phone draft payroll preview visible.',
};
const ledger = manifest.map(r => {
  const bytes = fs.readFileSync(`${dir}/${r.file}`);
  const teacher = r.file.includes('teacher-studio');
  return {
    file: r.file,
    sha256: hash(bytes),
    bytes: bytes.length,
    source: '907ba9c0',
    state: r.id,
    viewport: r.project,
    locale: r.id.includes('-th-') ? 'th' : 'en',
    theme: 'captured default; alternate theme NOT RUN',
    reviewer: 'Relief personally opened before 04:30 on 2026-11-12',
    inspectionStatus: 'PERSONALLY_VIEWED',
    observation: observations[r.file] ?? 'Viewed',
    verdict: teacher ? 'SUPERSEDED_BY_0420_PACK' : 'LIMITED_STILL_OBSERVATION',
    limitations: 'No motion, physical device, durable persistence, keyboard/contrast audit or authorization acceptance.'
  };
});
const verification = JSON.parse(fs.readFileSync(`${dir}/verification.json`, 'utf8'));
verification.inspectionLedger = ledger;
verification.personallyViewed = ledger.length;
verification.supersededSections = {
  teacher: {
    note: 'Unfocused empty-roster teacher studio captures superseded by focused teacher pack',
    replacementPack: 'review/2026-11-12_0420_teacher-focused-correction/index.html'
  }
};
fs.writeFileSync(`${dir}/verification.json`, JSON.stringify(verification, null, 2) + '\n');
let index = fs.readFileSync(`${dir}/index.html`, 'utf8');
const banner = `<section id="superseded-notice"><h2>HOLD · Historical after pack / ภาพตรวจสอบย้อนหลัง</h2><p class="check">Candidate 907ba9c0. All 30 screenshots personally opened. <strong>Teacher studio captures (03-*) were unfocused and are superseded</strong> by <a href="../2026-11-12_0420_teacher-focused-correction/index.html">0420 teacher focused pack</a>. Student practice and admin unavailable states retained as still observations; no durable save, motion or full design acceptance.</p></section>`;
if (!index.includes('id="superseded-notice"')) {
  index = index.replace('<h1>', `${banner}<h1>`);
  fs.writeFileSync(`${dir}/index.html`, index);
}
console.log(JSON.stringify({ pack: '0410', totalImages: ledger.length, personallyViewed: ledger.length, gateStatus: 'HOLD' }));

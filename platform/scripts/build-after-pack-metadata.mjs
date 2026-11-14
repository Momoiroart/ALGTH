import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

// This pack is historical and incomplete. Do not infer visual acceptance from
// capture assertions. New captures belong in a new dated pack, never over these.
const dir = 'D:/prototype1/review/2026-11-12_0410_tranche3-live-after';
const source = '907ba9c0';
const head = execFileSync('git', ['rev-parse', '--short=8', 'HEAD'], { encoding: 'utf8' }).trim();
if (head !== source) throw new Error('CANDIDATE_HEAD_MISMATCH');

// Each entry below records a still personally opened by Relief before 04:12.
// A visible control is not proof of runtime operation, focus, touch size or save.
const viewed = {
  'desktop/02-en-practice-open.png': 'Header and primary action visible; stage pills truncate. Full offscreen content and interactions not inspected.',
  'desktop/02-th-practice-open.png': 'Thai header and primary action visible without the prior title collision in this still. Runtime operation unverified.',
  'tablet/02-en-practice-open.png': 'Identity, stage navigation and actions appear on separate rows in this still. Keyboard/touch operation unverified.',
  'phone/02-en-practice-open.png': 'Primary action spans the available width and tabs are separate. Still-only; no runtime or motion acceptance.',
  'phone/02-th-practice-open.png': 'Prior single-character title collision is not visible; primary action and tabs are separate. Still-only.',
  'desktop/03-en-teacher-studio.png': 'Capture is unfocused: only the upper studio/header reaches the bottom. Attendance control inspection incomplete; selected roster empty.',
  'desktop/03-th-teacher-studio.png': 'Capture is unfocused: upper studio/header only. Attendance controls and populated edits not demonstrated.',
  'phone/03-en-teacher-studio.png': 'CAPTURE DEFECT: viewport shows lesson-selection form, not attendance controls. Empty roster; no edit/save evidence.',
  'phone/03-th-teacher-studio.png': 'CAPTURE DEFECT: viewport shows lesson-selection form, not attendance controls. Empty roster; no edit/save evidence.',
  'desktop/04-en-batch-unavailable.png': 'Unavailable operation notice visible. Disabled fieldset/select have separate automated assertions; no server authorization acceptance.',
  'desktop/05-en-payroll-preview.png': 'Draft payroll display visible. Does not verify calculations, payslips, downloaded bytes, reconciliation or bank exports.',
};
const manifest = fs.readFileSync(`${dir}/manifest.jsonl`, 'utf8').trim().split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
const inspectionLedger = manifest.map(record => {
  const bytes = fs.readFileSync(`${dir}/${record.file}`);
  const inspected = Object.hasOwn(viewed, record.file);
  const teacher = record.file.includes('teacher-studio');
  return {
    file: record.file, sha256: crypto.createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length,
    source, state: record.id, viewport: record.project,
    locale: /-th-/.test(record.id) ? 'th' : 'en', theme: 'captured default; alternate theme NOT RUN',
    reviewer: inspected ? 'Relief personally opened' : null,
    inspectionStatus: inspected ? 'PERSONALLY_VIEWED' : 'NOT_INSPECTED',
    observation: viewed[record.file] ?? 'Capture generated; no personal visual inspection recorded.',
    verdict: teacher ? 'RECAPTURE_REQUIRED' : inspected ? 'LIMITED_STILL_OBSERVATION' : 'UNVERIFIED',
    limitations: 'No motion, physical-device, durable persistence, complete accessibility or authorization acceptance.',
  };
});
const verification = {
  schema: 2, gateStatus: 'HOLD', topic: '2026-11-12_0410_tranche3-live-after',
  generatedAt: new Date().toISOString(), candidate: { branch: 'relief/tranche3-gate', head: source },
  server: { url: 'http://127.0.0.1:5176', mode: 'built preview', servedAssetFingerprints: 'NOT_YET_RECORDED' },
  testRuns: [
    { check: 'Actual-route Playwright smoke, EN/TH × desktop/tablet/phone', passed: 18, failed: 0, limitation: 'Teacher selected empty roster; screenshots not intentionally focused. No save/reload.' },
    { check: 'HkicoExamRunner focused Vitest', passed: 22, failed: 0 },
    { check: 'TeacherStudioAttendanceInteractions focused Vitest', passed: 9, failed: 0, limitation: 'Rendered unit tests, NOT database persistence.' },
    { check: 'Monorepo typecheck', result: 'PASS' },
    { check: 'Web build', result: 'PASS_WITH_WARNINGS', warnings: ['Luau module externalization', 'Blockly default-import warnings', 'Oversized chunks'] },
  ],
  roleEvidence: { student: 'Actual route smoke on this candidate', teacher: 'Actual own-session mount; empty roster only', admin: 'Batch disabled assertions and draft pay display only', parent: 'Final-candidate recheck NOT RUN; older login smoke is not current acceptance' },
  persistence: 'NOT_RUN; no DB writes during this sweep',
  financialAcceptance: 'NOT_VERIFIED; bank exports intended unavailable, no downloaded bytes verified here',
  totalCaptures: inspectionLedger.length,
  personallyViewed: inspectionLedger.filter(row => row.inspectionStatus === 'PERSONALLY_VIEWED').length,
  accountsCard: 'NOT_GENERATED_OR_VALIDATED',
  inspectionLedger,
};
fs.writeFileSync(`${dir}/verification.json`, JSON.stringify(verification, null, 2) + '\n');
console.log(JSON.stringify({ gateStatus: verification.gateStatus, captures: verification.totalCaptures, personallyViewed: verification.personallyViewed }));

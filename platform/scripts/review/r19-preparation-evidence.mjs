// Fixed, tracked fictional examples only. This is not a private-data comparison parser.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const platform = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const git = (...args) => execFileSync('git', args, { cwd: platform, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
export const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const samePath = (a, b) => process.platform === 'win32'
  ? resolve(a).toLowerCase() === resolve(b).toLowerCase() : resolve(a) === resolve(b);
export function ordinaryDirectory(path) {
  const chain = [];
  for (let current = resolve(path);; current = dirname(current)) {
    chain.push(current); if (dirname(current) === current) break;
  }
  for (const current of chain.reverse()) {
    const s = lstatSync(current);
    assert(s.isDirectory() && !s.isSymbolicLink() && samePath(realpathSync(current), current), 'Ordinary canonical directory required');
  }
}
export function ordinaryFile(path) {
  ordinaryDirectory(dirname(path)); const s = lstatSync(path);
  assert(s.isFile() && !s.isSymbolicLink() && s.nlink === 1 && samePath(realpathSync(path), path), 'Ordinary single-link file required');
}
export function exists(path) { try { lstatSync(path); return true; } catch (e) { if (e.code === 'ENOENT') return false; throw e; } }
export const sourceFiles = ['scripts/review/r19-preparation-evidence.mjs', 'scripts/review/verify-r19-preparation-deck.mjs',
  'tests/review/r19-preparation.review.ts', 'tests/review/fixtures/r19-preparation.json'];
export const contractFile = '../docs/runbooks/r19-acceptance-preparation.md';
const exactKeys = (value, allowed) => {
  assert(value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).sort().join('|') === [...allowed].sort().join('|'), 'Unexpected fictional fixture fields');
};
const caseIds = ['exact-match', 'offset-net-zero', 'missing-map', 'duplicate-row', 'unpriced-and-unconfirmed',
  'exact-cents', 'bangkok-half-month-boundary', 'r18-positive-nonpayable'];
const codes = ['matched', 'teacher-amount-mismatch', 'net-zero-not-a-pass', 'teacher-map-missing', 'duplicate-record',
  'amount-unavailable', 'rule-unconfirmed', 'period-mismatch', 'r18-positive-nonpayable-excluded'];
const countKeys = ['comparedTeachers', 'matchedTeachers', 'mismatchedTeachers', 'unmappedRecords', 'duplicateRecords',
  'unpricedRecords', 'unconfirmedRuleRecords', 'periodMismatchRecords', 'payableRecords', 'nonpayableRecords'];
const amountKeys = ['referenceCents', 'calculatedCents', 'differenceCents', 'snapshotPayableCents'];
export function preparationEvidence() {
  const fixturePath = join(platform, 'tests/review/fixtures/r19-preparation.json'), contractPath = join(platform, contractFile);
  ordinaryFile(fixturePath); ordinaryFile(contractPath);
  const fixtureBytes = readFileSync(fixturePath), contractBytes = readFileSync(contractPath);
  const fixture = JSON.parse(fixtureBytes.toString('utf8'));
  exactKeys(fixture, ['schemaVersion', 'scope', 'fictional', 'currency', 'amountUnit', 'readyForOfficialPay', 'pendingOwnerInputs', 'cases']);
  assert(fixture.schemaVersion === 1 && fixture.scope === 'fictional-preparation-only' && fixture.readyForOfficialPay === false
    && fixture.fictional === true && fixture.currency === 'THB' && fixture.amountUnit === 'integer-cents');
  assert.deepEqual(fixture.pendingOwnerInputs, ['reference-provenance', 'teacher-mapping', 'period-basis', 'historical-rules-and-rates',
    'rounding-and-tolerance', 'payroll-person-and-channel', 'payroll-dates-and-cutoffs', 'real-r19-acceptance']);
  assert(Array.isArray(fixture.cases) && fixture.cases.length === 8);
  assert.deepEqual(fixture.cases.map(c => c.id), caseIds, 'Only the eight agreed fictional examples');
  const ids = new Set();
  for (const c of fixture.cases) {
    assert(typeof c.id === 'string' && /^[a-z0-9-]+$/.test(c.id) && !ids.has(c.id)); ids.add(c.id);
    exactKeys(c, ['id', 'track', 'title', 'description', 'input', 'expected']);
    assert(c.track === (c.id === 'r18-positive-nonpayable' ? 'r18-snapshot-export' : 'r19-historical'));
    for (const field of ['title', 'description']) {
      exactKeys(c[field], ['th', 'en']);
      for (const lang of ['th', 'en']) assert(typeof c[field][lang] === 'string' && c[field][lang].trim() && c[field][lang].length <= 500);
    }
    exactKeys(c.input, ['periodBasis', 'periodStart', 'periodEnd', 'exampleToleranceCents', 'examplePolicyOnly', 'records']);
    assert(c.input.exampleToleranceCents === 0 && c.input.examplePolicyOnly === true);
    assert(['month', 'half-month', 'snapshot-export'].includes(c.input.periodBasis));
    assert(/^2026-(09|10)-\d{2}$/.test(c.input.periodStart) && /^2026-(09|10)-\d{2}$/.test(c.input.periodEnd));
    assert(Array.isArray(c.input.records) && c.input.records.length >= 1 && c.input.records.length <= 2);
    for (const r of c.input.records) {
      exactKeys(r, ['rowKey', 'referenceTeacherKey', 'platformTeacherKey', 'referenceCents', 'calculatedCents', 'storedCents',
        'payable', 'confirmedRules', 'teachingAt', 'comparisonPeriodStart', 'comparisonPeriodEnd']);
      assert(typeof r.rowKey === 'string' && /^fictional-[a-z0-9-]+$/.test(r.rowKey));
      for (const k of ['referenceTeacherKey', 'platformTeacherKey']) assert(r[k] === null || /^fictional-(old|platform)-[ab]$/.test(r[k]));
      for (const k of ['referenceCents', 'calculatedCents', 'storedCents']) assert(r[k] === null || Number.isSafeInteger(r[k]) && r[k] >= 0);
      assert(typeof r.payable === 'boolean' && typeof r.confirmedRules === 'boolean');
      assert(/^2026-(09|10)-\d{2}T\d{2}:\d{2}:00\.000Z$/.test(r.teachingAt) && Number.isFinite(Date.parse(r.teachingAt)));
      for (const k of ['comparisonPeriodStart', 'comparisonPeriodEnd']) assert(/^2026-(09|10)-\d{2}$/.test(r[k]));
      assert(c.track === 'r19-historical' ? r.storedCents === null : r.referenceCents === null && r.calculatedCents === null);
    }
    exactKeys(c.expected, ['codes', ...countKeys, ...amountKeys, 'casePass', 'readyForOfficialPay',
      ...(c.id === 'bangkok-half-month-boundary' ? ['bangkokTeachingDates', 'canonicalPayPeriod'] : [])]);
    assert(c.expected?.readyForOfficialPay === false && typeof c.expected.casePass === 'boolean');
    assert(Array.isArray(c.expected.codes) && c.expected.codes.length >= 1 && c.expected.codes.every(code => codes.includes(code)));
    for (const [key, value] of Object.entries(c.expected)) {
      if (/Records$|Teachers$/.test(key)) assert(Number.isSafeInteger(value) && value >= 0);
      if (/Cents$/.test(key)) assert(value === null || Number.isSafeInteger(value));
    }
    assert(c.expected.payableRecords === c.input.records.filter(r => r.payable).length
      && c.expected.nonpayableRecords === c.input.records.filter(r => !r.payable).length);
  }
  // Golden-example consistency, not a general reconciliation engine or input CLI.
  const byId = Object.fromEntries(fixture.cases.map(c => [c.id, c]));
  const match = byId['exact-match'];
  assert(match.input.records[0].referenceCents === 12535 && match.input.records[0].calculatedCents === 12535);
  assert.deepEqual([match.expected.casePass, match.expected.matchedTeachers, match.expected.referenceCents,
    match.expected.calculatedCents, match.expected.differenceCents, match.expected.codes], [true, 1, 12535, 12535, 0, ['matched']]);
  const offsets = byId['offset-net-zero'];
  assert.deepEqual(offsets.input.records.map(r => r.calculatedCents - r.referenceCents), [100, -100]);
  assert.deepEqual([offsets.expected.casePass, offsets.expected.comparedTeachers, offsets.expected.matchedTeachers,
    offsets.expected.mismatchedTeachers, offsets.expected.referenceCents, offsets.expected.calculatedCents, offsets.expected.differenceCents,
    offsets.expected.codes], [false, 2, 0, 2, 25070, 25070, 0, ['teacher-amount-mismatch', 'net-zero-not-a-pass']]);
  for (const [id, countKey, expectedCodes] of [
    ['missing-map', 'unmappedRecords', ['teacher-map-missing']],
    ['duplicate-row', 'duplicateRecords', ['duplicate-record']],
    ['unpriced-and-unconfirmed', 'unpricedRecords', ['amount-unavailable', 'rule-unconfirmed']],
    ['bangkok-half-month-boundary', 'periodMismatchRecords', ['period-mismatch']],
  ]) {
    const c = byId[id];
    assert(c.expected[countKey] === 1 && c.expected.casePass === false && c.expected.comparedTeachers === 0);
    assert.deepEqual(c.expected.codes, expectedCodes);
    for (const k of amountKeys) assert(c.expected[k] === null, 'Incomplete example comparisons cannot become zero');
  }
  assert(byId['missing-map'].input.records[0].platformTeacherKey === null);
  assert.deepEqual(byId['duplicate-row'].input.records[0], byId['duplicate-row'].input.records[1]);
  assert(byId['unpriced-and-unconfirmed'].input.records[0].calculatedCents === null
    && byId['unpriced-and-unconfirmed'].input.records[1].confirmedRules === false
    && byId['unpriced-and-unconfirmed'].expected.unconfirmedRuleRecords === 1);
  const cents = byId['exact-cents'];
  assert.deepEqual(cents.input.records.map(r => r.referenceCents), [10, 20]);
  assert.deepEqual(cents.input.records.map(r => r.calculatedCents), [10, 20]);
  assert.deepEqual([cents.expected.referenceCents, cents.expected.calculatedCents, cents.expected.differenceCents,
    cents.expected.casePass, cents.expected.matchedTeachers, cents.expected.codes], [30, 30, 0, true, 1, ['matched']]);
  const boundary = byId['bangkok-half-month-boundary'];
  assert(new Date(Date.parse(boundary.input.records[0].teachingAt) + 7 * 3600_000).toISOString().slice(0, 10) === '2026-09-16');
  assert.deepEqual(boundary.expected.bangkokTeachingDates, ['2026-09-16']);
  assert.deepEqual(boundary.expected.canonicalPayPeriod, { start: '2026-09-16', end: '2026-09-30', payday: '2026-10-01' });
  assert.deepEqual([boundary.input.periodStart, boundary.input.periodEnd, boundary.input.records[0].comparisonPeriodStart,
    boundary.input.records[0].comparisonPeriodEnd], ['2026-09-01', '2026-09-15', '2026-09-16', '2026-09-30']);
  const snapshot = byId['r18-positive-nonpayable'];
  assert.deepEqual(snapshot.input.records.map(r => [r.storedCents, r.payable]), [[4200, false], [12535, true]]);
  assert.deepEqual([snapshot.expected.referenceCents, snapshot.expected.calculatedCents, snapshot.expected.differenceCents,
    snapshot.expected.snapshotPayableCents, snapshot.expected.casePass, snapshot.expected.codes], [null, null, null, 12535, false, ['r18-positive-nonpayable-excluded']]);
  assert(fixture.cases.reduce((n, c) => n + c.input.records.length, 0) === 13);
  assert(fixture.cases.filter(c => c.expected.casePass).length === 2);
  return { fixture, fixtureBytes, contractBytes, fixtureSHA256: hash(fixtureBytes), contractSHA256: hash(contractBytes) };
}
export function sourceIdentity() {
  const commit = git('rev-parse', 'HEAD'), webTree = git('rev-parse', 'HEAD:platform/apps/web');
  assert(/^[a-f0-9]{40}$/.test(commit) && webTree === '63687becba9fb8f8ae865912bc5bc64c6e43b3b9');
  const tracked = [...sourceFiles.map(f => `platform/${f}`), 'docs/runbooks/r19-acceptance-preparation.md'];
  for (const file of tracked) execFileSync('git', ['cat-file', '-e', `${commit}:${file}`], { cwd: platform, stdio: 'pipe' });
  execFileSync('git', ['diff', '--quiet', commit, '--', ...tracked.map(f => `:(top)${f}`)], { cwd: platform, stdio: 'pipe' });
  return { commit, webTree, tracked };
}

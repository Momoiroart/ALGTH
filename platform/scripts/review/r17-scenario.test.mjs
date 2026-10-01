import { beforeAll, describe, expect, it, vi } from 'vitest';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { parseCsv } from '../import/csv.ts';
import { isInside, PLACES } from '../migration/files.ts';
import { ROLES } from '../migration/layout.ts';
import { isSafeLine } from '../migration/output.ts';
import { project } from '../migration/project.ts';
import { parseRefKey } from '../migration/refs.ts';
import { exportText, FULL_VOLUME, syntheticExports } from '../migration/synthetic.ts';
import { r17ScenarioComparison, scenarioOptions } from './r17-scenario.ts';

// Passthrough spies observe only calls made after an invalid request, not module-import activity.
vi.mock('node:fs/promises', async importOriginal => {
  const actual = await importOriginal();
  return { ...actual, realpath: vi.fn(actual.realpath), mkdtemp: vi.fn(actual.mkdtemp),
    mkdir: vi.fn(actual.mkdir), writeFile: vi.fn(actual.writeFile) };
});

describe('R17 offline options refuse invalid requests before filesystem work', () => {
  it('preserves the historical generator default and selects the adopted tool dates', () => {
    expect(FULL_VOLUME.asOf).toBe('2026-10-04');
    expect(scenarioOptions([])).toEqual({ seed: 17, asOf: '2026-10-11', goLive: '2026-10-14' });
    expect(scenarioOptions(['--seed', '0', '--as-of', '2026-10-10', '--go-live', '2026-10-16']))
      .toEqual({ seed: 0, asOf: '2026-10-10', goLive: '2026-10-16' });
  });

  it.each([
    ['impossible date', ['--as-of', '2026-02-30']],
    ['noncanonical date', ['--as-of', '2026-10-1']],
    ['outside launch year', ['--go-live', '2027-01-01']],
    ['snapshot after cutover', ['--as-of', '2026-10-15']],
    ['snapshot before evidence window', ['--as-of', '2026-07-31']],
    ['overlong snapshot gap', ['--as-of', '2026-09-01']],
    ['negative seed', ['--seed', '-1']],
    ['fractional seed', ['--seed', '1.5']],
    ['seed above uint32', ['--seed', '4294967296']],
    ['seed with exponent alias', ['--seed', '1e2']],
    ['duplicate option', ['--as-of', '2026-10-11', '--as-of', '2026-10-12']],
    ['missing option value', ['--go-live']],
    ['supplied file path', ['--out', 'not-a-supported-output-path']],
    ['positional input', ['not-a-supported-input']],
  ])('refuses %s', async (_label, args) => {
    vi.clearAllMocks();
    await expect(r17ScenarioComparison(args)).rejects.toMatchObject({ code: 'usage' });
    for (const call of [fs.realpath, fs.mkdtemp, fs.mkdir, fs.writeFile]) expect(call).not.toHaveBeenCalled();
  });
});

it('runs the actual Node CLI export/project/decide file-only chain for the adopted dates', async () => {
  const folder = await fs.mkdtemp(join(await fs.realpath(tmpdir()), 'algth-r17-cli-chain-'));
  expect(PLACES.synthetic.some(root => isInside(root, folder))).toBe(true);
  for (const root of [PLACES.repo, PLACES.originals, PLACES.realData]) expect(isInside(root, folder)).toBe(false);
  expect((await fs.lstat(folder)).isSymbolicLink()).toBe(false);
  const cli = fileURLToPath(new URL('../migration/cli.ts', import.meta.url));
  const execute = promisify(execFile);
  const run = async args => {
    // A real Node process uses its normal PLACES and environment. Only these three file-only commands are invoked.
    const { stdout, stderr } = await execute(process.execPath, [cli, ...args], {
      cwd: fileURLToPath(new URL('../../', import.meta.url)), encoding: 'utf8',
      windowsHide: true, timeout: 30_000, maxBuffer: 1024 * 1024,
    });
    const lines = stdout.trim().split(/\r?\n/);
    expect(lines.at(-1)).toBe('ok');
    for (const line of [...lines, ...stderr.trim().split(/\r?\n/).filter(Boolean)]) expect(isSafeLine(line)).toBe(true);
    expect(stdout + stderr).not.toMatch(/@|r17-rehearsal\.test|[a-z]:[\\/]|\b(?:080|6680)\d{6,}\b/i);
    return lines;
  };
  const generated = syntheticExports({ ...FULL_VOLUME, seed: 17, asOf: '2026-10-11' });
  const baseline = project(generated, { goLive: '2026-10-14', asOf: '2026-10-11',
    driftFrom: '2026-08-01', key: parseRefKey('cd'.repeat(32)) });
  const exported = await run(['synthetic-exports', '--out', folder, '--seed', '17', '--as-of', '2026-10-11']);
  expect(exported).toContain('feedback.rows 1760');
  expect(exported).toContain('files 5');
  await run(['project', ...ROLES.flatMap(role => [`--${role}`, join(folder, `${role}.csv`)]),
    '--key', join(folder, 'ref-key.txt'), '--root', folder, '--go-live', '2026-10-14', '--as-of', '2026-10-11']);
  const runs = (await fs.readdir(join(folder, 'migration'), { withFileTypes: true })).filter(entry => entry.isDirectory());
  expect(runs).toHaveLength(1);
  expect(runs[0].name).toMatch(/^\d{8}-\d{4}-\d{2}$/);
  const projected = join(folder, 'migration', runs[0].name);
  expect(isInside(folder, await fs.realpath(projected))).toBe(true);
  const manifest = JSON.parse(await fs.readFile(join(projected, 'manifest.json'), 'utf8'));
  expect(manifest).toMatchObject({ version: 1, command: 'project',
    go_live: '2026-10-14', as_of: '2026-10-11', drift_from: '2026-08-01' });
  expect(manifest.counts).toEqual([...baseline.counts.lines(), 'files 4'].sort());
  expect(manifest.counts).toContain('feedback.rows 1760');
  expect(manifest.files).toHaveLength(4);
  const hash = bytes => createHash('sha256').update(bytes).digest('hex');
  for (const role of ROLES) {
    const bytes = await fs.readFile(join(folder, `${role}.csv`));
    expect(hash(bytes)).toBe(hash(exportText(generated[role])));
    expect(manifest.files.find(file => file.role === role)).toEqual({ role,
      sha256: hash(bytes), bytes: bytes.length, records: generated[role].length });
  }
  const feedback = parseCsv(await fs.readFile(join(folder, 'feedback.csv'), 'utf8'))
    .filter(row => !(row.length === 1 && row[0] === ''));
  expect(feedback.length - 1).toBe(1760);
  expect(await run(['synthetic-decide', '--run', projected])).toEqual(['files 3', 'writes 93', 'ok']);
  expect(await run(['synthetic-decide', '--run', projected])).toEqual(['files 0', 'writes 0', 'ok']);
  // Keep the fresh synthetic artifacts. Never read the ref key, invoke apply/targets, or delete the workspace.
}, 120_000);

describe('R17 offline full-volume comparison', () => {
  let first, second;
  beforeAll(async () => {
    // These runs retain their own fresh synthetic temp artifacts; no cleanup, network or database operation.
    first = await r17ScenarioComparison();
    second = await r17ScenarioComparison(['--seed', '17', '--as-of', '2026-10-11', '--go-live', '2026-10-14']);
  }, 30_000);

  it('pins independently observed historical and adopted aggregate counts', () => {
    expect(first).toMatchObject({ schemaVersion: 1, evidence: 'offline_synthetic_empty_target_prediction',
      retainedSyntheticTemp: true, selectedUsesApprovedDatePair: true });
    expect(first.scenarios).toHaveLength(2);
    for (const scenario of first.scenarios) {
      expect(scenario.projectionCounts).toMatchObject({
        'classes.suggested': 214, teachers: 50, pupils: 300, memberships: 370,
        branches: 4, rooms: 19, 'problems.slot_drift': 62, clashes: 11,
      });
      expect(scenario.syntheticDecide).toEqual({ files: 3, writes: 93 });
      expect(scenario.decideRerun).toEqual({ files: 0, writes: 0 });
      expect(scenario.privacy).toEqual({ names_with_pupil_name: 0, display_names_with_surname: 0,
        teacher_full_names: 0, rooms_with_links: 0, names_with_contact: 0 });
      expect(scenario.prediction).toMatchObject({ classesLoadable: 194, teachersLoadable: 47,
        pupilsLoadable: 265, membershipsLoadable: 322, sessionsBeforeClosures: 772,
        sessionsClashCount: 32, sessionsExistingSkipped: 0 });
      expect(scenario.prediction.sessionsCreated + scenario.prediction.sessionsClosedDays
        + scenario.prediction.sessionsClashCount).toBe(scenario.prediction.sessionsBeforeClosures);
    }
    expect(first.scenarios[0].projectionCounts['feedback.rows']).toBe(1582);
    expect(first.scenarios[1].projectionCounts['feedback.rows']).toBe(1760);
    expect(first.scenarios[0].prediction).toMatchObject({ sessionsClosedDays: 21, sessionsCreated: 719 });
    expect(first.scenarios[1].prediction).toMatchObject({ sessionsClosedDays: 11, sessionsCreated: 729 });
  });

  it('uses exclusive feedback cutoffs and four inclusive weeks, leaving 13Oct outside the adopted window', () => {
    expect(first.scenarios[0]).toMatchObject({ label: 'historical_oct06', seed: 17,
      asOfExclusive: '2026-10-04', feedbackThrough: '2026-10-03', goLive: '2026-10-06',
      sessionWindow: { from: '2026-10-06', through: '2026-11-02' },
      closureDays: ['2026-10-13', '2026-10-23'], closureDaysInWindow: ['2026-10-13', '2026-10-23'] });
    expect(first.scenarios[1]).toMatchObject({ label: 'selected_scenario', seed: 17,
      asOfExclusive: '2026-10-11', feedbackThrough: '2026-10-10', goLive: '2026-10-14',
      sessionWindow: { from: '2026-10-14', through: '2026-11-10' },
      closureDays: ['2026-10-13', '2026-10-23'], closureDaysInWindow: ['2026-10-23'] });
    expect(first.limitations.join(' ')).toMatch(/No database, hosted/);
    expect(first.limitations.join(' ')).toMatch(/empty target/);
  });

  it('repeats actual decisions/counts and all four export hashes for the same dates and seed', () => {
    const stableCounts = report => report.scenarios.map(({ artifacts: _artifacts, ...publicCounts }) => publicCounts);
    expect(stableCounts(second)).toEqual(stableCounts(first));
    for (let index = 0; index < first.scenarios.length; index++) {
      const exports = scenario => scenario.artifacts.filter(({ artifact }) => artifact.endsWith('_export'));
      expect(exports(first.scenarios[index]).map(({ artifact }) => artifact).sort())
        .toEqual(['applications_export', 'classdb_export', 'feedback_export', 'registrations_export']);
      expect(exports(second.scenarios[index])).toEqual(exports(first.scenarios[index]));
      // All hashes must be genuine SHA shapes, but random-HMAC-key plan/workbook hashes need not equal another run.
      expect(first.scenarios[index].artifacts).toHaveLength(14);
      expect(new Set(first.scenarios[index].artifacts.map(({ artifact }) => artifact)).size).toBe(14);
      for (const { artifact, sha256 } of first.scenarios[index].artifacts) {
        expect(artifact).not.toMatch(/[\\/]|ref[-_]key/i);
        expect(sha256).toMatch(/^[a-f0-9]{64}$/);
      }
    }
    expect(JSON.stringify(first)).not.toMatch(/@|r17-rehearsal\.test|"(?:row_id|display_name|email|ref_key|key|path|folder)"|[a-z]:[\\/]/i);
  });
});

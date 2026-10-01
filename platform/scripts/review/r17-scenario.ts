/**
 * Offline R17 comparison; never connects to a database, reads .env/private files, or calls apply.
 * Usage: node scripts/review/r17-scenario.ts [--seed 17] [--as-of 2026-10-11] [--go-live 2026-10-14]
 * Prints aggregate JSON and artifact hashes only. Fresh synthetic temp files are retained, never deleted.
 * Session counts predict an EMPTY target with active teachers/rooms and the plan's cutover; hosted R17 is separate.
 */
import { createHash, randomBytes } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { parseCsv } from '../import/csv.ts';
import { classRow, runClashes, type ApplyState, type Decisions, type PlanView } from '../migration/apply.ts';
import { MigrationError } from '../migration/errors.ts';
import { isDrivePath, isInside, PLACES, type Places } from '../migration/files.ts';
import { ROLES, type Role } from '../migration/layout.ts';
import { addDays, isoWeekday } from '../migration/parse.ts';
import { privacyCounts } from '../migration/privacy.ts';
import { project, type Inputs, type LoadPlan } from '../migration/project.ts';
import { checkDecisionRows, duplicateCodes, roomSharingMismatches } from '../migration/run-commands.ts';
import { exportText, FULL_VOLUME, syntheticDecide, syntheticExports } from '../migration/synthetic.ts';
import { TABS, VALIDATORS, type TabKey } from '../migration/tabs.ts';
import { readDecisions, writeTab } from '../migration/workbook.ts';

const HISTORICAL = { asOf: '2026-10-04', goLive: '2026-10-06' };
const ADOPTED = { asOf: '2026-10-11', goLive: '2026-10-14' };
const DRIFT_FROM = '2026-08-01';
const CLOSURES = ['2026-10-13', '2026-10-23'];
type ScenarioOptions = { seed: number; asOf: string; goLive: string };

function requireThat(value: unknown, code: 'usage' | 'root_not_allowed' | 'internal_error' | 'unsafe_output'): asserts value {
  if (!value) throw new MigrationError(code);
}

/** Validate all public options before creating any folder; bound generation to this launch year's rehearsal. */
export function scenarioOptions(args: readonly string[]): ScenarioOptions {
  let parsed: ReturnType<typeof parseArgs>;
  try {
    parsed = parseArgs({ args: [...args], strict: true, allowPositionals: false, tokens: true,
      options: { seed: { type: 'string' }, 'as-of': { type: 'string' }, 'go-live': { type: 'string' } } });
  } catch { throw new MigrationError('usage'); }
  const seen = new Set<string>();
  for (const token of parsed.tokens ?? []) {
    if (token.kind !== 'option') continue;
    requireThat(!seen.has(token.name), 'usage');
    seen.add(token.name);
  }
  const rawSeed = parsed.values.seed ?? String(FULL_VOLUME.seed);
  requireThat(typeof rawSeed === 'string' && /^(?:0|[1-9]\d*)$/.test(rawSeed), 'usage');
  const seed = Number(rawSeed);
  requireThat(Number.isSafeInteger(seed) && seed >= 0 && seed <= 0xffffffff, 'usage');
  const asOf = parsed.values['as-of'] ?? ADOPTED.asOf, goLive = parsed.values['go-live'] ?? ADOPTED.goLive;
  requireThat(typeof asOf === 'string' && typeof goLive === 'string', 'usage');
  for (const date of [asOf, goLive]) requireThat(/^2026-\d{2}-\d{2}$/.test(date) && addDays(date, 0) === date, 'usage');
  requireThat(asOf >= DRIFT_FROM && asOf <= goLive && goLive <= addDays(asOf, 31), 'usage');
  return { seed, asOf, goLive };
}

const samePath = (a: string, b: string) => process.platform === 'win32'
  ? resolve(a).toLowerCase() === resolve(b).toLowerCase() : resolve(a) === resolve(b);
const canonicalBoundary = (path: string) => realpath(path).catch((error: NodeJS.ErrnoException) => {
  if (error.code === 'ENOENT') return resolve(path);
  throw error;
});

async function checkedDirectory(path: string, root: string) {
  const info = await lstat(path), found = await realpath(path);
  requireThat(info.isDirectory() && !info.isSymbolicLink() && isDrivePath(found)
    && samePath(path, found) && isInside(root, found), 'root_not_allowed');
  return found;
}

async function checkedFile(path: string, root: string) {
  const info = await lstat(path), found = await realpath(path);
  requireThat(info.isFile() && !info.isSymbolicLink() && info.nlink === 1
    && samePath(path, found) && isInside(root, found), 'root_not_allowed');
  return found;
}

/** Inputs are generated here, never supplied paths. Only directory boundary metadata is checked outside temp. */
async function freshWorkspace() {
  const tempRoot = await realpath(tmpdir());
  await checkedDirectory(tempRoot, tempRoot);
  const denied = await Promise.all([PLACES.repo, PLACES.originals, PLACES.realData].map(canonicalBoundary));
  const prefix = join(tempRoot, 'algth-r17-scenario-');
  requireThat(denied.every(root => !isInside(root, prefix)), 'root_not_allowed');
  const folder = await mkdtemp(prefix);
  await checkedDirectory(folder, tempRoot);
  requireThat(denied.every(root => !isInside(root, folder)), 'root_not_allowed');
  return { folder, places: { ...PLACES, synthetic: [folder] } satisfies Places };
}

/** Reuse the same parsed decision APIs as apply; no display-column scraping or remote calls. */
async function decisionsFrom(folder: string, plan: LoadPlan): Promise<Decisions> {
  const decisions: Partial<Record<TabKey, Map<string, Record<string, string>>>> = {};
  for (const key of Object.keys(TABS) as TabKey[]) {
    if (!TABS[key].decisions.length) continue;
    const path = join(folder, 'workbook', `${TABS[key].name}.csv`);
    await checkedFile(path, folder);
    decisions[key] = await readDecisions(path, TABS[key], VALIDATORS[key]);
  }
  checkDecisionRows(plan, decisions);
  requireThat(duplicateCodes(plan, decisions).length === 0 && roomSharingMismatches(plan, decisions).length === 0, 'internal_error');
  return decisions;
}

export function emptyTargetPrediction(plan: LoadPlan, decisions: Decisions, closureDays: readonly string[] = CLOSURES) {
  requireThat(/^2026-\d{2}-\d{2}$/.test(plan.go_live) && addDays(plan.go_live, 0) === plan.go_live, 'usage');
  requireThat(closureDays.length <= 400 && closureDays.every(date => /^\d{4}-\d{2}-\d{2}$/.test(date) && addDays(date, 0) === date), 'usage');
  const state: ApplyState = { version: 1, run_id: 'offline', rooms: {}, classes: {}, counts: {}, plan_sha256: 'offline', target: 'offline' };
  const roomShared = new Map<string, boolean>(), roomKeys = new Set<string>();
  for (const room of plan.rooms) {
    const chosen = decisions.rooms?.get(room.row_id);
    if (!chosen?.room) continue;
    const branch = room.branch_row ? decisions.branches?.get(room.branch_row)?.branch ?? '' : '';
    const canonical = JSON.stringify([branch.toLowerCase(), chosen.room.normalize('NFC').toLowerCase()]);
    // This generated fixture has distinct canonical rooms. Do not guess server merge behavior if that changes.
    requireThat(!roomKeys.has(canonical), 'internal_error');
    roomKeys.add(canonical);
    state.rooms[room.row_id] = room.row_id;
    roomShared.set(room.row_id, chosen.shared === 'yes');
  }
  const view: PlanView = { plan, decisions, state }, skipped: Record<string, number> = {};
  const loaded = plan.classes.flatMap(entry => {
    const built = classRow(view, entry);
    if (!built.row) {
      const reason = built.skip ?? 'not_selected';
      skipped[reason] = (skipped[reason] ?? 0) + 1;
      return [];
    }
    state.classes[entry.row_id] = entry.row_id;
    return [{ entry, row: built.row }];
  });
  const teacherRefs = new Set(loaded.map(({ row }) => row.teacher_ref));
  const teachers = plan.teachers.filter(teacher => teacher.ref && teacherRefs.has(teacher.ref));
  requireThat(teachers.every(teacher => teacher.email && teacher.label), 'internal_error');
  const pupils = plan.pupils.filter(pupil => {
    const chosen = decisions.roster?.get(pupil.row_id), name = chosen?.nickname ?? pupil.display_name;
    return chosen?.decision === 'load' && name && loaded.some(({ entry }) => entry.members.includes(pupil.row_id));
  });
  const pupilRefs = new Set(pupils.map(pupil => pupil.row_id));
  const through = addDays(plan.go_live, 27);
  let meetingsBeforeClosures = 0, closureMeetings = 0;
  for (const { row } of loaded) {
    const from = row.starts_on && row.starts_on > plan.go_live ? row.starts_on : plan.go_live;
    const to = row.ends_on && row.ends_on < through ? row.ends_on : through;
    for (let date = from; date <= to; date = addDays(date, 1)) {
      for (const slot of row.weekly_pattern) {
        if (isoWeekday(date) !== slot.day) continue;
        meetingsBeforeClosures++;
        if (closureDays.includes(date)) closureMeetings++;
      }
    }
  }
  const clashes = runClashes({ ...view, closureDays, roomShared });
  const created = meetingsBeforeClosures - closureMeetings - clashes.length;
  requireThat(created >= 0, 'internal_error');
  return {
    classesLoadable: loaded.length, classesSkipped: skipped, roomsLoadable: roomKeys.size,
    teachersLoadable: new Set(teachers.map(teacher => teacher.email!.toLowerCase())).size,
    pupilsLoadable: pupils.length,
    membershipsLoadable: loaded.reduce((count, { entry }) => count + entry.members.filter(ref => pupilRefs.has(ref)).length, 0),
    sessionsBeforeClosures: meetingsBeforeClosures, sessionsClosedDays: closureMeetings,
    sessionsClashCount: clashes.length, sessionsCreated: created, sessionsExistingSkipped: 0,
  };
}

async function scenario(folder: string, places: Places, options: ScenarioOptions, key: Uint8Array, label: string) {
  await mkdir(folder);
  await checkedDirectory(folder, places.synthetic[0]);
  const generated = syntheticExports({ ...FULL_VOLUME, seed: options.seed, asOf: options.asOf });
  const inputs: Partial<Record<Role, string[][]>> = {}, artifacts: { artifact: string; sha256: string }[] = [];
  for (const role of ROLES) {
    const path = join(folder, `${role}.csv`);
    await writeFile(path, exportText(generated[role]), { flag: 'wx' });
    await checkedFile(path, folder);
    inputs[role] = parseCsv(new TextDecoder('utf-8', { fatal: true }).decode(await readFile(path)))
      .filter(row => !(row.length === 1 && row[0] === ''));
  }
  const result = project(inputs as Inputs, { ...options, driftFrom: DRIFT_FROM, key });
  const workbook = join(folder, 'workbook');
  await mkdir(workbook);
  await checkedDirectory(workbook, folder);
  await writeFile(join(folder, 'load-plan.json'), JSON.stringify(result.plan, null, 1), { flag: 'wx' });
  for (const tab of result.tabs) {
    const path = await writeTab(workbook, tab);
    await checkedFile(path, folder);
  }
  // Legacy decide's leaf guard is narrower; every leaf it will touch is newly made and checked above.
  const filled = await syntheticDecide(folder, places);
  const decisions = await decisionsFrom(folder, result.plan);
  const repeated = await syntheticDecide(folder, places);
  requireThat(repeated.files === 0 && repeated.writes === 0, 'internal_error');
  const labels = (key: 'rooms' | 'branches' | 'courses') => result.tabs.find(tab => tab.name === TABS[key].name)!.rows.map(row => String(row.label));
  const privacy = privacyCounts({
    names: [...labels('rooms'), ...labels('branches'), ...labels('courses'), ...result.plan.classes.map(entry => entry.code)],
    displayNames: result.plan.pupils.map(pupil => pupil.display_name ?? ''), teacherLabels: result.plan.teachers.map(teacher => teacher.label),
    roomNames: labels('rooms'), registrations: generated.registrations.slice(1).map(row => ({ childName: row[7], englishName: row[13] })),
  });
  requireThat(Object.values(privacy).every(count => count === 0), 'unsafe_output');
  const artifactFiles = [
    ...ROLES.map(role => ({ artifact: `${role}_export`, path: join(folder, `${role}.csv`) })),
    { artifact: 'load_plan', path: join(folder, 'load-plan.json') },
    ...result.tabs.map(tab => ({ artifact: tab.name, path: join(workbook, `${tab.name}.csv`) })),
  ];
  for (const { artifact, path } of artifactFiles) {
    await checkedFile(path, folder);
    artifacts.push({ artifact, sha256: createHash('sha256').update(await readFile(path)).digest('hex') });
  }
  return {
    label, seed: options.seed, asOfExclusive: options.asOf, feedbackThrough: addDays(options.asOf, -1), goLive: options.goLive,
    sessionWindow: { from: options.goLive, through: addDays(options.goLive, 27) }, closureDays: [...CLOSURES],
    closureDaysInWindow: CLOSURES.filter(date => date >= options.goLive && date <= addDays(options.goLive, 27)),
    projectionCounts: Object.fromEntries(result.counts.lines().map(line => { const [name, count] = line.split(' '); return [name, Number(count)]; })),
    syntheticDecide: filled, decideRerun: repeated, privacy,
    prediction: emptyTargetPrediction(result.plan, decisions), artifacts,
  };
}

export async function r17ScenarioComparison(args: readonly string[] = []) {
  const selected = scenarioOptions(args);
  requireThat(FULL_VOLUME.asOf === HISTORICAL.asOf, 'internal_error');
  const { folder, places } = await freshWorkspace();
  // A fresh synthetic HMAC key stays in memory; it is neither written, fingerprinted nor hashed for output.
  const key = randomBytes(32);
  const historical = await scenario(join(folder, 'historical'), places, { seed: FULL_VOLUME.seed, ...HISTORICAL }, key, 'historical_oct06');
  const adopted = await scenario(join(folder, 'selected'), places, selected, key, 'selected_scenario');
  return {
    schemaVersion: 1, evidence: 'offline_synthetic_empty_target_prediction', retainedSyntheticTemp: true,
    selectedUsesApprovedDatePair: selected.asOf === ADOPTED.asOf && selected.goLive === ADOPTED.goLive,
    limitations: [
      'No database, hosted, timing, load, real-data, payroll or physical-device verification.',
      'asOf is an exclusive teaching-feedback date cutoff, not an 18:00 same-day export timestamp.',
      'Predictions assume an empty target, all selected teachers/rooms active, and cutover equal to goLive.',
      'Existing/moved sessions, remote refusals, server normalization and existing shared rooms can change hosted counts.',
      'Projection clash pairs precede workbook schedule fixes; predicted session clashes use the fixed loaded classes.',
      'CSV exports are reproducible for the same seed and dates; keyed artifact hashes vary with the fresh in-memory key.',
      'Only freshly created ordinary synthetic temp artifacts are read; no supplied file paths or cleanup/delete option.',
    ],
    scenarios: [historical, adopted],
  };
}

export type R17ScenarioReport = Awaited<ReturnType<typeof r17ScenarioComparison>>;

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { process.stdout.write(`${JSON.stringify(await r17ScenarioComparison(process.argv.slice(2)), null, 2)}\n`); }
  catch (error) {
    process.stderr.write(`${JSON.stringify({ error: error instanceof MigrationError ? error.code : 'internal_error' })}\n`);
    process.exitCode = 1;
  }
}

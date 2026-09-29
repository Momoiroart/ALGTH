import { createHash } from 'node:crypto';
import { readFile, realpath, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { parseCsv } from '../import/csv.ts';
import { classRow, runStep, STEPS, type ApplyState, type Decisions, type Issue, type Step, type StepContext } from './apply.ts';
import { isCode } from './codes.ts';
import { MigrationError } from './errors.ts';
import { isRealInputs, PLACES, type Places } from './files.ts';
import type { Io } from './handler.ts';
import { LAYOUT } from './layout.ts';
import { Counts } from './output.ts';
import { privacyCounts } from './privacy.ts';
import type { LoadPlan } from './project.ts';
import { askCredentials, confirmProjectRef } from './prompt.ts';
import { AdminSession } from './session.ts';
import { TABS, VALIDATORS, type TabKey } from './tabs.ts';
import { chooseTarget, checkMarker, loadAllowList } from './targets.ts';
import { readDecisions } from './workbook.ts';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
function options(args: readonly string[], names: readonly string[]) {
  try {
    return parseArgs({ args: [...args], strict: true, allowPositionals: false, options: Object.fromEntries(names.map(name => [name, { type: 'string' }])) })
      .values as Record<string, string | undefined>;
  } catch {
    throw new MigrationError('usage');
  }
}

/** A projected run: its folder (real path), whether it is real, the load plan and its SHA-256, the manifest and the decisions. */
async function openProjectedRun(folderArg: string | undefined, places: Places) {
  if (!folderArg) throw new MigrationError('usage');
  const folder = await realpath(folderArg);
  // Real by default: only a run folder under a synthetic root (the temp folder) counts as synthetic.
  const real = await isRealInputs([folder], places);
  const planBytes = await readFile(join(folder, 'load-plan.json'));
  const plan = JSON.parse(planBytes.toString('utf8')) as LoadPlan;
  const manifest = JSON.parse(await readFile(join(folder, 'manifest.json'), 'utf8')) as { files?: { role: string; sha256: string }[]; ref_key_fingerprint?: string };
  if (plan?.version !== 1 || !Array.isArray(plan.classes) || !Array.isArray(manifest?.files)
    || !plan.classes.every(row => Array.isArray(row?.parts?.days))
    || typeof manifest.ref_key_fingerprint !== 'string' || !/^[0-9a-f]{16}$/.test(manifest.ref_key_fingerprint)) throw new MigrationError('plan_changed');
  const decisions: Partial<Record<TabKey, Map<string, Record<string, string>>>> = {};
  for (const tab of Object.keys(TABS) as TabKey[]) {
    if (TABS[tab].decisions.length) decisions[tab] = await readDecisions(join(folder, 'workbook', `${TABS[tab].name}.csv`), TABS[tab], VALIDATORS[tab]);
  }
  checkDecisionRows(plan, decisions);
  return { folder, real, plan, planSha: createHash('sha256').update(planBytes).digest('hex'), files: manifest.files, fingerprint: manifest.ref_key_fingerprint, decisions };
}

/**
 * Row IDs read back must be the ones `project` wrote for that tab (an unknown one is workbook_row_id), and every
 * running class row needs a decision (decision_missing): the admin confirms each class, run or skip.
 */
export function checkDecisionRows(plan: LoadPlan, decisions: Decisions) {
  const classIds = new Set(plan.classes.map(row => row.row_id));
  const known: Partial<Record<TabKey, ReadonlySet<string>>> = {
    running: classIds, codes: classIds, schedule: classIds, teachers: new Set(plan.teachers.map(row => row.row_id)),
    rooms: new Set(plan.rooms.map(row => row.row_id)), branches: new Set(plan.branches.map(row => row.row_id)),
    courses: new Set(plan.courses.map(row => row.row_id)), roster: new Set(plan.pupils.map(row => row.row_id)),
  };
  for (const [tab, rows] of Object.entries(decisions) as [TabKey, ReadonlyMap<string, unknown>][]) {
    for (const rowId of rows.keys()) if (!known[tab]?.has(rowId)) throw new MigrationError('workbook_row_id');
  }
  for (const row of plan.classes) {
    if (row.code && !decisions.running?.get(row.row_id)?.decision) throw new MigrationError('decision_missing');
  }
}

/**
 * Classes the admin runs whose final codes repeat (the running code, or the code fix on the codes tab), as groups of
 * row IDs. Two such rows would load as one class with both rosters (review R15a F1), so apply refuses them.
 */
export function duplicateCodes(plan: LoadPlan, decisions: Decisions): string[][] {
  const byCode = new Map<string, string[]>();
  for (const row of plan.classes) {
    const chosen = row.code ? decisions.running?.get(row.row_id) : decisions.codes?.get(row.row_id);
    const code = row.code || chosen?.code_fix;
    if (chosen?.decision !== 'run' || !code) continue;
    byCode.set(code, [...(byCode.get(code) ?? []), row.row_id]);
  }
  return [...byCode.values()].filter(rows => rows.length > 1);
}

/** Signs in to the chosen target and checks its marker; the caller signs out in finally. */
async function connect(real: boolean, values: Record<string, string | undefined>, places: Places) {
  const allowList = await loadAllowList(places).catch((error: NodeJS.ErrnoException) => {
    if (!real && error?.code === 'ENOENT') return [];   // a PC without the real-data folder has no listed targets
    throw error;
  });
  const { target, listed } = chooseTarget(real, allowList, { name: values.target, url: values.url, anonKey: values['anon-key'] });
  const session = new AdminSession(target);
  const credentials = await askCredentials(real);
  await session.signIn(credentials.email, credentials.password);
  await checkMarker(session, listed);
  if (listed?.kind === 'production') await confirmProjectRef(listed.project_ref!);
  return { session, kind: listed?.kind ?? 'synthetic' as const };
}

async function readState(path: string): Promise<ApplyState | null> {
  const text = await readFile(path, 'utf8').catch((error: NodeJS.ErrnoException) => { if (error.code === 'ENOENT') return null; throw error; });
  if (text === null) return null;
  const state = JSON.parse(text) as ApplyState;
  if (state?.version !== 1 || typeof state.run_id !== 'string') throw new MigrationError('run_state_invalid');
  return state;
}

const bangkokToday = (now: Date) => new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
async function closureDays(path: string | undefined) {
  if (!path) return [];
  const days = (await readFile(path, 'utf8')).split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (days.some(day => !DATE.test(day)) || days.length > 400) throw new MigrationError('usage');
  return days;
}

/**
 * `apply --run RUN --step teachers|rooms|classes|pupils|sessions|close (--target NAME | --url URL --anon-key KEY)
 * [--window LABEL] [--closure-days FILE]`: one step against one target, as the admin who signs in at the prompt.
 */
export async function applyCommand(io: Io, args: readonly string[], places: Places = PLACES, now = new Date()) {
  const values = options(args, ['run', 'step', 'target', 'url', 'anon-key', 'window', 'closure-days']);
  const step = values.step as Step;
  if (!STEPS.includes(step)) throw new MigrationError('usage');
  const run = await openProjectedRun(values.run, places);
  const skip = await closureDays(values['closure-days']);
  const repeated = duplicateCodes(run.plan, run.decisions);
  if (repeated.length) {
    // Row IDs only, for the admin to fix in the workbook; nothing is sent to the target.
    await writeFile(join(run.folder, 'duplicate-codes.json'), JSON.stringify(repeated, null, 1));
    throw new MigrationError('duplicate_code');
  }
  const { session, kind } = await connect(run.real, values, places);
  try {
    const statePath = join(run.folder, 'apply-state.json');
    let state = await readState(statePath);
    if (!state) {
      const runId = await session.rpc<string>('begin_migration_run', {
        p_plan_sha256: run.planSha, p_files: run.files.map(file => ({ role: file.role, sha256: file.sha256 })),
        p_go_live: run.plan.go_live, p_window: values.window ?? 'apply', p_key_fingerprint: run.fingerprint,
      });
      state = { version: 1, run_id: runId, rooms: {}, classes: {}, counts: {} };
      await writeFile(statePath, JSON.stringify(state, null, 1));
    }
    const counts = new Counts(), issues: Issue[] = [];
    const context: StepContext = { remote: session, plan: run.plan, decisions: run.decisions, state, counts, issues, targetKind: kind, today: bangkokToday(now), closureDays: skip };
    try {
      await runStep(step, context);
    } finally {
      // Whatever was done is kept (IDs and counts), so a re-run resumes; issues list row IDs and codes only.
      for (const line of counts.lines()) {
        const [key, value] = line.split(' ');
        if (/^\d+$/.test(value)) state.counts[key] = (state.counts[key] ?? 0) + Number(value);
      }
      await writeFile(statePath, JSON.stringify(state, null, 1));
      if (issues.length) await writeFile(join(run.folder, `apply-${step}-issues.json`), JSON.stringify(issues, null, 1));
    }
    for (const line of counts.lines()) io.out(line);
  } finally {
    await session.signOut();
  }
}

/**
 * `verify --run RUN (--target NAME | --url URL --anon-key KEY) [--registrations FILE]`: the section 10 counts from the
 * server, and with the registrations file the local privacy counts. Counts only.
 */
export async function verifyCommand(io: Io, args: readonly string[], places: Places = PLACES) {
  const values = options(args, ['run', 'target', 'url', 'anon-key', 'registrations']);
  const run = await openProjectedRun(values.run, places);
  const state = await readState(join(run.folder, 'apply-state.json'));
  if (!state) throw new MigrationError('run_state_invalid');
  const counts = new Counts();
  const { session } = await connect(run.real, values, places);
  try {
    const result = await session.rpc<Record<string, unknown>>('migration_verify', { p_run: state.run_id });
    for (const [key, value] of Object.entries(result ?? {})) {
      if (isCode(key) && typeof value === 'number' && Number.isSafeInteger(value)) counts.add(`verify.${key}`, value);
      else counts.add('verify.unknown_key');
    }
  } finally {
    await session.signOut();
  }
  if (values.registrations) {
    const records = parseCsv(new TextDecoder('utf-8', { fatal: true }).decode(await readFile(values.registrations)));
    if (records[0]?.length !== LAYOUT.registrations.width) throw new MigrationError('layout_mismatch', { row: 1 });
    const context = { plan: run.plan, decisions: run.decisions, state };
    const loaded = run.plan.classes.filter(plan => state.classes[plan.row_id]);
    const canonical = (tab: 'rooms' | 'branches' | 'courses', key: string) => [...(run.decisions[tab]?.values() ?? [])].map(row => row[key]).filter(Boolean);
    const found = privacyCounts({
      names: [...loaded.map(plan => classRow(context, plan).row?.name ?? ''), ...canonical('rooms', 'room'), ...canonical('branches', 'branch'), ...canonical('courses', 'course')],
      displayNames: run.plan.pupils.map(pupil => run.decisions.roster?.get(pupil.row_id)?.nickname ?? pupil.display_name ?? '').filter(Boolean),
      teacherLabels: run.plan.teachers.map(teacher => teacher.label),
      roomNames: canonical('rooms', 'room'),
      registrations: records.slice(1).map(row => ({ childName: row[7] ?? '', englishName: row[13] ?? '' })),
    });
    for (const [key, value] of Object.entries(found)) counts.add(`privacy.${key}`, value);
  }
  for (const line of counts.lines()) io.out(line);
}

/**
 * `undo --run RUN (--target NAME | --url URL --anon-key KEY)`: MIGRATION_PLAN section 9. Undoes the run on the server
 * (refused once a report exists), then removes its no-login people through E7 in pages of 25.
 */
export async function undoCommand(io: Io, args: readonly string[], places: Places = PLACES) {
  const values = options(args, ['run', 'target', 'url', 'anon-key']);
  const run = await openProjectedRun(values.run, places);
  const state = await readState(join(run.folder, 'apply-state.json'));
  if (!state) throw new MigrationError('run_state_invalid');
  const counts = new Counts();
  const { session } = await connect(run.real, values, places);
  try {
    const undone = await session.rpc<{ classes: number; rooms: number; links: number; people: string[] }>('undo_migration_run', { p_run: state.run_id });
    counts.add('undo.classes', undone.classes);
    counts.add('undo.rooms', undone.rooms);
    counts.add('undo.linked', undone.links);
    for (let i = 0; i < undone.people.length; i += 25) {
      const result = await session.edge<{ removed: string[]; failed: unknown[] }>('remove-nologin-people', { user_ids: undone.people.slice(i, i + 25), reason: 'undo' });
      counts.add('undo.removed', result.removed.length);
      counts.add('undo.failed', result.failed.length);
    }
  } finally {
    await session.signOut();
  }
  for (const line of counts.lines()) io.out(line);
}

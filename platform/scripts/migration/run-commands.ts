import { createHash, randomBytes } from 'node:crypto';
import { link, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseCsv } from '../import/csv.ts';
import { classRow, runStep, STEPS, type ApplyState, type Clash, type Decisions, type Issue, type Step, type StepContext } from './apply.ts';
import { isCode, type Code } from './codes.ts';
import { MigrationError } from './errors.ts';
import { isRealInputs, PLACES, type Places } from './files.ts';
import type { Io } from './handler.ts';
import { LAYOUT } from './layout.ts';
import { addDays } from './parse.ts';
import { options } from './options.ts';
import { Counts } from './output.ts';
import { privacyCounts } from './privacy.ts';
import type { LoadPlan } from './project.ts';
import { askCredentials, confirmProjectRef } from './prompt.ts';
import { AdminSession, type ProbeReply } from './session.ts';
import { TABS, VALIDATORS, type TabKey } from './tabs.ts';
import { chooseTarget, checkMarker, loadAllowList, projectEnv } from './targets.ts';
import { readDecisions } from './workbook.ts';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** The Owner's deletion-request number, DR-YYYY-NNN (the runbook's format; E7 and the database check it too). */
const REQUEST = /^DR-\d{4}-\d{3}$/;
/** Writes JSON through a temp file and a rename, so an interrupted write never leaves half a file (review P3). */
async function writeJson(path: string, value: unknown) {
  await writeFile(`${path}.tmp`, JSON.stringify(value, null, 1));
  await rename(`${path}.tmp`, path);
}
const targetId = (url: string) => createHash('sha256').update(url).digest('hex').slice(0, 16);

/** A projected run: its folder (real path), whether it is real, the load plan and its SHA-256, the manifest and the decisions. */
/** A run folder's load plan and manifest, checked against each other (plan_changed otherwise). */
async function openRunPlan(folderArg: string | undefined, places: Places) {
  if (!folderArg) throw new MigrationError('usage');
  const folder = await realpath(folderArg);
  // Real by default: only a run folder under a synthetic root (the temp folder) counts as synthetic.
  const real = await isRealInputs([folder], places);
  const planBytes = await readFile(join(folder, 'load-plan.json'));
  const plan = JSON.parse(planBytes.toString('utf8')) as LoadPlan;
  const manifest = JSON.parse(await readFile(join(folder, 'manifest.json'), 'utf8')) as { files?: { role: string; sha256: string }[]; ref_key_fingerprint?: string; load_plan_sha256?: string };
  const planSha = createHash('sha256').update(planBytes).digest('hex');
  if (plan?.version !== 1 || !Array.isArray(plan.classes) || !Array.isArray(manifest?.files)
    || !plan.classes.every(row => Array.isArray(row?.parts?.days))
    || typeof manifest.ref_key_fingerprint !== 'string' || !/^[0-9a-f]{16}$/.test(manifest.ref_key_fingerprint)
    || manifest.load_plan_sha256 !== planSha) throw new MigrationError('plan_changed');
  return { folder, real, plan, planSha, files: manifest.files, fingerprint: manifest.ref_key_fingerprint };
}

/** A run folder with its workbook decisions read back and checked. */
async function openProjectedRun(folderArg: string | undefined, places: Places) {
  const run = await openRunPlan(folderArg, places);
  const decisions: Partial<Record<TabKey, Map<string, Record<string, string>>>> = {};
  for (const tab of Object.keys(TABS) as TabKey[]) {
    if (TABS[tab].decisions.length) decisions[tab] = await readDecisions(join(run.folder, 'workbook', `${TABS[tab].name}.csv`), TABS[tab], VALIDATORS[tab]);
  }
  checkDecisionRows(run.plan, decisions);
  return { ...run, decisions };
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
 * Codes that would make two classes one, as groups of row IDs: two classes the admin runs with the same final code
 * (the running code, or the code fix on the codes tab; review R15a F1), and a code fix equal to the code of any class
 * on the running tab, run or skipped (review P2 #5: that code belongs to another class). apply refuses them all.
 */
export function duplicateCodes(plan: LoadPlan, decisions: Decisions): string[][] {
  const keyed = new Map(plan.classes.filter(row => row.code).map(row => [row.code, row.row_id]));
  const byCode = new Map<string, string[]>(), groups: string[][] = [];
  for (const row of plan.classes) {
    const chosen = row.code ? decisions.running?.get(row.row_id) : decisions.codes?.get(row.row_id);
    const code = row.code || chosen?.code_fix;
    if (chosen?.decision !== 'run' || !code) continue;
    if (!row.code && keyed.has(code) && decisions.running?.get(keyed.get(code)!)?.decision !== 'run') groups.push([keyed.get(code)!, row.row_id]);
    byCode.set(code, [...(byCode.get(code) ?? []), row.row_id]);
  }
  return [...groups, ...[...byCode.values()].filter(rows => rows.length > 1)];
}

/** Each room's sharing as the server keeps it, by room ID (IDs and flags only). */
async function roomSharing(session: AdminSession): Promise<Map<string, boolean>> {
  const rows = await session.select<unknown>('rooms?select=id,allow_shared');
  if (!Array.isArray(rows)) throw new MigrationError('db_request_failed');
  const flags = new Map<string, boolean>();
  for (const row of rows as Record<string, unknown>[]) {
    const { id, allow_shared: shared } = row ?? {};
    if (typeof id !== 'string' || typeof shared !== 'boolean') throw new MigrationError('db_request_failed');
    flags.set(id, shared);
  }
  return flags;
}

/** Releases the run folder's lock only while it names this process, so a lock another apply took is never removed. */
export async function releaseLock(lock: string) {
  let pid = NaN;
  try { pid = Number(JSON.parse(await readFile(lock, 'utf8'))?.pid); } catch { return; }
  if (pid === process.pid) await rm(lock, { force: true });
}

/**
 * Room rows the rooms step would make one room whose sharing differs (Claude 04:22 R8 P3 #1). import_rooms finds a
 * room by its exact name in the school and keeps the first row's flag, so the second row's choice would be lost
 * without a word. apply refuses them before sign-in, listing their row IDs.
 */
export function roomSharingMismatches(plan: LoadPlan, decisions: Decisions): string[][] {
  const groups = new Map<string, { rows: string[]; shared: Set<boolean> }>();
  for (const room of plan.rooms) {
    const chosen = decisions.rooms?.get(room.row_id);
    if (!chosen?.room) continue;
    const key = chosen.room.trim();
    const group = groups.get(key) ?? { rows: [], shared: new Set<boolean>() };
    group.rows.push(room.row_id);
    group.shared.add(chosen.shared === 'yes');
    groups.set(key, group);
  }
  return [...groups.values()].filter(group => group.shared.size > 1).map(group => group.rows);
}

/** Takes the run folder's lock: this process's ID and start time; a lock whose process is gone is taken over. */
export async function takeLock(lock: string, hooks: { afterRead?: () => Promise<void>; afterMove?: () => Promise<void> } = {}) {
  const mine = JSON.stringify({ pid: process.pid, started: new Date().toISOString() });
  const create = () => writeFile(lock, mine, { flag: 'wx' });
  try {
    await create();
    return;
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code !== 'EEXIST') throw error;
  }
  const pidIn = async (path: string) => { try { return Number(JSON.parse(await readFile(path, 'utf8'))?.pid); } catch { return NaN; } };
  const pid = await pidIn(lock);
  // Only a lock whose named process is certainly gone is taken over; anything else keeps the run busy.
  const alive = (id: number) => { try { process.kill(id, 0); return true; } catch (error) { return (error as NodeJS.ErrnoException)?.code !== 'ESRCH'; } };
  if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid || alive(pid)) throw new MigrationError('run_busy');
  await hooks.afterRead?.();   // tests only: another taker acts between the read and the move
  // The process that held the lock is gone. Take it over in one atomic move (Claude 02:18 R8 P3): the stale lock is
  // renamed aside, so of two takers only one moves it; the mover checks that the file it moved still names the dead
  // process, and only then creates its own lock with 'wx'. A taker that moved another taker's fresh lock puts it
  // back without replacing anything (link fails if a lock exists) and stays busy.
  const aside = `${lock}.${process.pid}.${randomBytes(4).toString('hex')}.stale`;
  try { await rename(lock, aside); } catch { throw new MigrationError('run_busy'); }
  await hooks.afterMove?.();   // tests only: a third taker acts between the move and the check
  if (await pidIn(aside) !== pid) {
    // Put a fresh lock back without replacing anything. If a third taker has created one meanwhile, the moved file
    // is kept (the lock it names still holds), never deleted (Claude 04:22 R8 P3 #2).
    if (await link(aside, lock).then(() => true, () => false)) await rm(aside, { force: true });
    throw new MigrationError('run_busy');
  }
  await rm(aside, { force: true });
  await create().catch(() => { throw new MigrationError('run_busy'); });
}

/**
 * Signs in to the chosen target and checks its marker; the caller signs out in finally. For production the admin
 * types the project ref before any password is asked for (review P3).
 */
async function connect(real: boolean, values: Record<string, string | undefined>, places: Places, when: { today: string; goLive: string },
  { production = true }: { production?: boolean } = {}) {
  const allowList = await loadAllowList(places).catch((error: NodeJS.ErrnoException) => {
    if (!real && error?.code === 'ENOENT') return [];   // a PC without the real-data folder has no listed targets
    throw error;
  });
  const env = real ? { test: null, productionUrl: null } : await projectEnv(places);
  const { target, listed } = chooseTarget(real, allowList, { name: values.target, url: values.url, anonKey: values['anon-key'] }, env, when);
  // A command that must never touch production refuses it here, before any prompt (nologin-check).
  if (listed?.kind === 'production' && !production) throw new MigrationError('target_not_allowed');
  const session = new AdminSession(target);
  if (listed?.kind === 'production') await confirmProjectRef(listed.project_ref!);
  const credentials = await askCredentials(real);
  await session.signIn(credentials.email, credentials.password);
  // The callers sign out in their finally, which a refused marker never reaches: sign out here (Claude 03:13).
  try { await checkMarker(session, listed); } catch (error) { await session.signOut().catch(() => undefined); throw error; }
  return { session, kind: listed?.kind ?? 'synthetic' as const, target: targetId(target.url) };
}

async function readState(path: string): Promise<ApplyState | null> {
  const text = await readFile(path, 'utf8').catch((error: NodeJS.ErrnoException) => { if (error.code === 'ENOENT') return null; throw error; });
  if (text === null) return null;
  const state = JSON.parse(text) as ApplyState;
  if (state?.version !== 1 || typeof state.run_id !== 'string' || typeof state.plan_sha256 !== 'string' || typeof state.target !== 'string')
    throw new MigrationError('run_state_invalid');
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
 * [--window LABEL] [--closure-days FILE] [--dry-run]`: one step against one target, as the admin who signs in at the
 * prompt. --dry-run (sessions only) counts and lists what would be created and changes nothing.
 */
export async function applyCommand(io: Io, args: readonly string[], places: Places = PLACES, now = new Date()) {
  const values = options(args, ['run', 'step', 'target', 'url', 'anon-key', 'window', 'closure-days'], ['dry-run']);
  const step = values.step as Step, dryRun = (values['dry-run'] as unknown) === true;
  if (!STEPS.includes(step) || (dryRun && step !== 'sessions')) throw new MigrationError('usage');
  const run = await openProjectedRun(values.run, places);
  const skip = await closureDays(values['closure-days']);
  const repeated = duplicateCodes(run.plan, run.decisions);
  if (repeated.length) {
    // Row IDs only, for the admin to fix in the workbook; nothing is sent to the target.
    await writeFile(join(run.folder, 'duplicate-codes.json'), JSON.stringify(repeated, null, 1));
    throw new MigrationError('duplicate_code');
  }
  const sharing = roomSharingMismatches(run.plan, run.decisions);
  if (sharing.length) {
    await writeFile(join(run.folder, 'room-sharing.json'), JSON.stringify(sharing, null, 1));
    throw new MigrationError('room_shared_mismatch');
  }
  // Both checks passed: an earlier refusal's list is gone, so it never looks current (Claude 06:21 R8 P3).
  await rm(join(run.folder, 'duplicate-codes.json'), { force: true });
  await rm(join(run.folder, 'room-sharing.json'), { force: true });
  // One apply at a time per run folder (review P3): a second one stops before it signs in. The lock names its process,
  // so a lock left by a crash or Ctrl+C (its process gone) is taken over instead of blocking every later apply.
  const lock = join(run.folder, 'apply.lock');
  await takeLock(lock);
  try {
    const { session, kind, target } = await connect(run.real, values, places, { today: bangkokToday(now), goLive: run.plan.go_live });
    try {
      const statePath = join(run.folder, 'apply-state.json');
      let state = await readState(statePath);
      // The state belongs to one plan and one target: a re-projected plan or another target starts a new run folder.
      if (state && state.plan_sha256 !== run.planSha) throw new MigrationError('plan_changed');
      if (state && state.target !== target) throw new MigrationError('target_not_allowed');
      // A dry run never starts a run: it needs the state of the classes step.
      if (!state && dryRun) throw new MigrationError('run_state_invalid');
      if (!state) {
        const runId = await session.rpc<string>('begin_migration_run', {
          p_plan_sha256: run.planSha, p_files: run.files.map(file => ({ role: file.role, sha256: file.sha256 })),
          p_go_live: run.plan.go_live, p_window: values.window ?? 'apply', p_key_fingerprint: run.fingerprint,
        });
        state = { version: 1, run_id: runId, rooms: {}, classes: {}, counts: {}, plan_sha256: run.planSha, target };
        await writeJson(statePath, state);
      }
      const counts = new Counts(), issues: Issue[] = [], clashes: Clash[] = [];
      // This attempt's lists replace the last ones; a dry run keeps its own, apart from the real step's.
      const issuesPath = join(run.folder, `apply-${step}${dryRun ? '-dry-run' : ''}-issues.json`);
      const clashesPath = join(run.folder, `apply-sessions${dryRun ? '-dry-run' : ''}-clashes.json`);
      await rm(issuesPath, { force: true });
      if (step === 'sessions') await rm(clashesPath, { force: true });
      // The dry run checks this run's classes against each other with each room's sharing as the server keeps it.
      const roomShared = dryRun ? await roomSharing(session) : undefined;
      const context: StepContext = { remote: session, plan: run.plan, decisions: run.decisions, state, counts, issues, targetKind: kind,
        today: bangkokToday(now), closureDays: skip, dryRun, clashes, roomShared, save: () => writeJson(statePath, state) };
      try {
        await runStep(step, context);
      } finally {
        // Whatever was done is kept (IDs, and this step's counts, replacing those of an earlier attempt), so a re-run
        // resumes without counting twice; issues and clashes list row IDs, codes, dates and times only. A dry run
        // keeps no counts.
        if (!dryRun) {
          for (const key of Object.keys(state.counts)) if (key.startsWith(`${step}.`)) delete state.counts[key];
          for (const line of counts.lines()) {
            const [key, value] = line.split(' ');
            if (/^\d+$/.test(value)) state.counts[key] = Number(value);
          }
        }
        await writeJson(statePath, state);
        if (issues.length) await writeJson(issuesPath, issues);
        if (clashes.length) await writeJson(clashesPath, clashes);
      }
      for (const line of counts.lines()) io.out(line);
    } finally {
      await session.signOut();
    }
  } finally {
    await releaseLock(lock);
  }
}

/**
 * `verify --run RUN (--target NAME | --url URL --anon-key KEY) [--registrations FILE]`: the section 10 counts from the
 * server, and with the registrations file the local privacy counts. Counts only.
 */
export async function verifyCommand(io: Io, args: readonly string[], places: Places = PLACES, now = new Date()) {
  const values = options(args, ['run', 'target', 'url', 'anon-key', 'registrations']);
  const run = await openProjectedRun(values.run, places);
  const state = await readState(join(run.folder, 'apply-state.json'));
  if (!state) throw new MigrationError('run_state_invalid');
  const counts = new Counts();
  const { session } = await connect(run.real, values, places, { today: bangkokToday(now), goLive: run.plan.go_live });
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
 * `health (--target NAME | --target test | --url URL --anon-key KEY)`: MIGRATION_PLAN 8.6, each morning and evening
 * for two weeks after T. Prints the server's counts (ops_health, admin only) as health.<key>, and health.attention: how
 * many _must_be_0 checks are not 0, plus any key the server sent that is not a registered count. It only reads, so it
 * needs no run folder, and a listed production target is allowed on any day (the day-before-go-live rule guards writes).
 */
export async function healthCommand(io: Io, args: readonly string[], places: Places = PLACES, now = new Date()) {
  const values = options(args, ['target', 'url', 'anon-key']);
  const real = values.target !== undefined && values.target !== 'test';
  const { session } = await connect(real, values, places, healthWhen(now));
  const counts = new Counts();
  let attention = 0;
  try {
    const result = await session.rpc<unknown>('ops_health', {});
    // Only one object of counts is an answer; null, a list, a number or a page is refused (Claude 03:13 R16 CLI P3 #1).
    if (!result || typeof result !== 'object' || Array.isArray(result)) throw new MigrationError('db_request_failed');
    const reply = result as Record<string, unknown>;
    // The 15 keys the migration returns, and nothing else (P3 #2): a missing or malformed count and any extra key
    // each need attention, so a partial or odd reply can never read as all clear.
    for (const key of HEALTH_KEYS) {
      const value = reply[key];
      if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) {
        counts.add(`health.${key}`, value);
        if (key.endsWith('_must_be_0') && value > 0) attention++;
      } else {
        counts.add('health.missing');
        attention++;
      }
    }
    const extra = Object.keys(reply).filter((key) => !(HEALTH_KEYS as readonly string[]).includes(key)).length;
    if (extra) { counts.add('health.unknown_key', extra); attention += extra; }
  } finally {
    await session.signOut();
  }
  counts.add('health.attention', attention);
  for (const line of counts.lines()) io.out(line);
}

/**
 * `cutover --run RUN (--target NAME | --target test | --url URL --anon-key KEY)`: sets the school's cutover line T to
 * 00:00 Bangkok on the run's go-live day through set_ops_settings, pay locks off (D9), as the signed-in admin (Claude
 * 30 Sep 03:13 R14 P2 #3). The date comes from the run's load plan and is never typed (Claude 05:07 P3): a wrong date
 * would move T, and would also open production early. Before it, cutover_at is NULL and the date-rule backstop is off.
 * It is a write, so production is allowed only from the day before that go-live. The reply row is checked, never
 * printed: cutover.checked 1, and the go-live date as cutover.go_live.<date> 1 (Claude 30 Sep 07:10 P3), so the operator
 * sees which day T was set to.
 */
export async function cutoverCommand(io: Io, args: readonly string[], places: Places = PLACES, now = new Date()) {
  const values = options(args, ['run', 'target', 'url', 'anon-key']);
  const run = await openRunPlan(values.run, places);
  const goLive = run.plan.go_live;
  if (typeof goLive !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(goLive) || addDays(goLive, 0) !== goLive) throw new MigrationError('plan_changed');
  const { session } = await connect(run.real, values, places, { today: bangkokToday(now), goLive });
  const at = `${goLive}T00:00:00+07:00`;
  try {
    const row = await session.rpc<unknown>('set_ops_settings', { p_cutover_at: at, p_pay_locks_enabled: false });
    const saved = row && typeof row === 'object' && !Array.isArray(row) ? row as Record<string, unknown> : {};
    if (typeof saved.cutover_at !== 'string' || Date.parse(saved.cutover_at) !== Date.parse(at) || saved.pay_locks_enabled !== false)
      throw new MigrationError('db_request_failed');
  } finally {
    await session.signOut();
  }
  io.out('cutover.checked 1');
  io.out(`cutover.go_live.${goLive} 1`);
}

/**
 * `sweep-orphans (--target NAME | --target test | --url URL --anon-key KEY)`: the health check's remedy for
 * nologin_orphans_must_be_0 (Claude 30 Sep 03:13 R16 runbook P3). It calls the admin Edge function
 * sweep-nologin-orphans, which deletes no-login Auth users that have had no profile for over an hour (at most 100
 * a call), and prints counts only: orphans.removed and orphans.failed. Run it again while failed is above 0 or removed
 * is 100. A reply of any other shape is edge_failed (Claude 05:07 P3).
 */
export async function sweepOrphansCommand(io: Io, args: readonly string[], places: Places = PLACES, now = new Date()) {
  const values = options(args, ['target', 'url', 'anon-key']);
  const real = values.target !== undefined && values.target !== 'test';
  const { session } = await connect(real, values, places, healthWhen(now));
  let reply: unknown;
  try {
    reply = await session.edge<unknown>('sweep-nologin-orphans', {});
  } finally {
    await session.signOut();
  }
  const { deleted: removed, failed } = (reply !== null && typeof reply === 'object' && !Array.isArray(reply) ? reply : {}) as { deleted?: unknown; failed?: unknown };
  if (!Number.isSafeInteger(removed) || (removed as number) < 0 || !Array.isArray(failed)) throw new MigrationError('edge_failed');
  const counts = new Counts();
  counts.add('orphans.removed', removed as number);
  counts.add('orphans.failed', failed.length);
  for (const line of counts.lines()) io.out(line);
}

/**
 * `sweep-classless --run RUN --request DR-YYYY-NNN (--target NAME | --target test | --url URL --anon-key KEY)`: the
 * rollback clean-up (runbook section 5; Claude 30 Sep 06:21 R17 P2). A pupil added in the app with 'Add pupil (no
 * login)' is not a run item, so after the load run's undo it is left in no class. This lists those pupils
 * (roster_pupils_without_class, migration 20260930110000) and purges them through E7 with the Owner's deletion-request
 * number, 25 at a time, until none are left or only pupils E7 already failed on remain. A write, so a listed production
 * target is allowed only from the day before the run's go-live. Counts only: classless.removed, classless.failed.
 */
export async function sweepClasslessCommand(io: Io, args: readonly string[], places: Places = PLACES, now = new Date()) {
  const values = options(args, ['run', 'request', 'target', 'url', 'anon-key']);
  if (!REQUEST.test(values.request ?? '')) throw new MigrationError('usage');
  const run = await openRunPlan(values.run, places);
  const { session } = await connect(run.real, values, places, { today: bangkokToday(now), goLive: run.plan.go_live });
  const failed = new Set<string>();
  let removed = 0;
  try {
    for (let round = 0; round < 400; round++) {
      const listed = await session.rpc<unknown>('roster_pupils_without_class', { p_limit: 100 });
      // PostgREST returns setof uuid as a flat array; the one-column object form is accepted too.
      const ids = Array.isArray(listed) ? listed.map(row => typeof row === 'string' ? row : (row as Record<string, unknown> | null)?.roster_pupils_without_class) : null;
      if (!ids || ids.some(id => typeof id !== 'string' || !UUID.test(id))) throw new MigrationError('db_request_failed');
      const fresh = (ids as string[]).filter(id => !failed.has(id));
      if (!fresh.length) break;
      for (let start = 0; start < fresh.length; start += 25) {
        const page = fresh.slice(start, start + 25);
        const reply = await session.edge<unknown>('remove-nologin-people', { user_ids: page, reason: 'request', request: values.request });
        const done = new Set(reply && typeof reply === 'object' && Array.isArray((reply as { removed?: unknown }).removed) ? (reply as { removed: unknown[] }).removed : []);
        for (const id of page) if (done.has(id)) removed++; else failed.add(id);
      }
    }
  } finally {
    await session.signOut();
  }
  const counts = new Counts();
  counts.add('classless.removed', removed);
  counts.add('classless.failed', failed.size);
  for (const line of counts.lines()) io.out(line);
}

/**
 * `purge-pupil --user UUID --request DR-YYYY-NNN (--target NAME | --target test | --url URL --anon-key KEY)`: one
 * deletion request for one pupil (Claude 30 Sep 19:47, privacy pack P2 #2). No run folder: load plans are deleted
 * after go-live (DATA_RULES rule 30), and requests come later. Targets as health and nologin-check without --run: a
 * listed name other than 'test' is real, and a listed production target works on any day, after the typed project ref
 * (the runbook lists it with allow-production just before, and forbid-production takes it off after). A malformed
 * UUID or DR number is refused before sign-in; the UUID is read in lower case, the form E7 answers with.
 * As the signed-in admin:
 * - it reads that one profile (id and status). Exactly one row, roster_only, or pupil_not_found and nothing else is
 *   called, so a wrong ID deletes nothing;
 * - E7 purges exactly this pupil with reason 'request' and the Owner's DR number: K19's purge (for a request it also
 *   takes the pupil's class places and attendance marks), then the Auth user;
 * - once E7 names the pupil as removed, it reads the profile again, which must be gone. E7 also names an ID that Auth
 *   does not know (its retry rule), so its reply alone proves nothing.
 * Counts only, never the UUID: purge.failed 0 and purge.removed 1; otherwise purge.failed 1, purge.removed 0 and
 * pupil_not_removed. It signs out on every path.
 */
export async function purgePupilCommand(io: Io, args: readonly string[], places: Places = PLACES, now = new Date()) {
  const values = options(args, ['user', 'request', 'target', 'url', 'anon-key']);
  const user = (values.user ?? '').toLowerCase();
  if (!UUID.test(user) || !REQUEST.test(values.request ?? '')) throw new MigrationError('usage');
  const real = values.target !== undefined && values.target !== 'test';
  const { session } = await connect(real, values, places, healthWhen(now));
  let removed = false;
  try {
    const profile = () => session.selectById<unknown>('profiles', 'id,status', user);
    if (!isRosterPupil(await profile(), user)) throw new MigrationError('pupil_not_found');
    const reply = await session.edge<unknown>('remove-nologin-people', { user_ids: [user], reason: 'request', request: values.request });
    // A failed purge, another person or a reply of another shape is not a removal, and then the profile is not read again.
    if (removedBy(reply, user)) {
      const after = await profile();
      removed = Array.isArray(after) && after.length === 0;
    }
  } finally {
    await session.signOut();
  }
  const counts = new Counts();
  counts.add('purge.removed', removed ? 1 : 0);
  counts.add('purge.failed', removed ? 0 : 1);
  for (const line of counts.lines()) io.out(line);
  if (!removed) throw new MigrationError('pupil_not_removed');
}
/** A profiles read that found exactly this pupil, with no login (roster_only). */
function isRosterPupil(rows: unknown, user: string) {
  const row = Array.isArray(rows) && rows.length === 1 ? rows[0] as Record<string, unknown> | null : null;
  return row !== null && typeof row === 'object' && row.id === user && row.status === 'roster_only';
}

// nologin-check's synthetic pupil. The ref is fixed ('new:' and 16 hex, K11), so a rerun finds a pupil that an earlier
// run could not remove (E5 answers created=false for a known ref) and removes it.
const CHECK_REF = 'new:000000000000c4ec';
/** The refusals nologin-check expects, in order; step n is PROBES[n - 1] (MIGRATION_PLAN K17 E1-E2, K13 G1). */
type Probe = { edge: string; body: (user: string) => Record<string, unknown> } | { rest: 'status' | 'link' };
const PROBES: readonly Probe[] = [
  { edge: 'reset-student-password', body: user => ({ student_id: user }) },
  { edge: 'invite-parent', body: user => ({ student_id: user, email: 'nologin.check.parent@example.test' }) },
  { edge: 'freeze-account', body: user => ({ user_id: user, frozen: true }) },
  { edge: 'freeze-account', body: user => ({ user_id: user, frozen: false }) },
  { rest: 'status' },
  { rest: 'link' },
];
/**
 * Refused means the expected refusal exactly: an Edge function answers 409 account_not_eligible (E1 and E2 refuse a
 * target that is not active), and PostgREST answers 403 with 42501 (the signed-in admin may not write profiles or
 * guardian_links). A 401 means the write ran as anon, so the admin's wall was not tested (Claude 08:12 P3 #4). A
 * success is allowed; anything else failed.
 */
function probeOutcome(probe: Probe, reply: ProbeReply): 'refused' | 'allowed' | 'failed' {
  if (reply.status >= 200 && reply.status < 300) return 'allowed';
  if ('edge' in probe) return reply.status === 409 && reply.word === 'account_not_eligible' ? 'refused' : 'failed';
  return reply.status === 403 && reply.word === '42501' ? 'refused' : 'failed';
}
/** Two ops_health counts: roster pupils in no class, and no-login people whose Auth user is not locked (must be 0). */
async function nologinCounts(session: AdminSession) {
  const reply = await session.rpc<unknown>('ops_health', {});
  const count = (key: string) => {
    const value = reply && typeof reply === 'object' && !Array.isArray(reply) ? (reply as Record<string, unknown>)[key] : undefined;
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new MigrationError('db_request_failed');
    return value;
  };
  return { classless: count('roster_pupils_without_class'), bad: count('nologin_bad_account_must_be_0') };
}

/**
 * `nologin-check (--target NAME | --target test | --url URL --anon-key KEY)`: E1, E2 and G1 on a live target, before
 * its first no-login pupil (Claude 30 Sep 06:50; MIGRATION_PLAN K17: tested in every DB that holds one). As the
 * signed-in admin, it records one synthetic pupil through E5 (bulk-people: the fixed ref, 'Check Pupil', no run, no
 * class), checks through ops_health that its Auth user is locked (placeholder address, unconfirmed, banned: the
 * address is random and admins cannot read Auth, so a sign-in cannot be tried), then expects six refusals in order:
 * reset-student-password, invite-parent, freeze-account pause, freeze-account resume, a PostgREST status change to
 * active and a guardian link insert. The first answer that is not the expected refusal stops the checks
 * (nologin.step n, then nologin_not_refused for a success or nologin_probe_failed for another answer). Then, also
 * after a stopped check, E7 removes the pupil (reason undo, no request number), confirmed by the reply and by the
 * classless count going back. Counts only: nologin.recorded, nologin.expected, nologin.refused, nologin.after_bad (the
 * bad count read again after the refusals), nologin.removed and health.nologin_bad_account_must_be_0.
 *
 * Production once, before its first no-login pupil (Claude 30 Sep 07:31): `--target production --run RUN`, only from 3
 * days before that run's go-live up to the day before it (the Saturday deploy to the Monday load), after the typed
 * project ref. Any other day, or production without --run, is refused before any prompt; --run is for production only.
 */
export async function nologinCheckCommand(io: Io, args: readonly string[], places: Places = PLACES, now = new Date()) {
  const values = options(args, ['target', 'url', 'anon-key', 'run']);
  const real = values.target !== undefined && values.target !== 'test';
  let when = healthWhen(now), production = false;
  if (values.run !== undefined) {
    if (values.target !== 'production') throw new MigrationError('usage');
    const goLive = (await openRunPlan(values.run, places)).plan.go_live;
    if (typeof goLive !== 'string' || !DATE.test(goLive) || addDays(goLive, 0) !== goLive) throw new MigrationError('plan_changed');
    const today = bangkokToday(now);
    if (today < addDays(goLive, -3) || today > addDays(goLive, -1)) throw new MigrationError('target_not_allowed');
    // The window is checked here; connect's own production rule (from the day before go-live) then reads today as that day.
    when = { today, goLive: addDays(today, 1) };
    production = true;
  }
  const { session } = await connect(real, values, places, when, { production });
  const counts = new Counts();
  try {
    let base = await nologinCounts(session);
    let pupil = await recordCheckPupil(session);
    if (!pupil.created) {
      // A pupil an earlier run left behind holds the ref (Claude 08:12 P3 #2). It is removed first (E7's undo refuses
      // anyone but a roster pupil in no class), and the checks run only on a pupil this run records.
      const cleared = await removeCheckPupil(session, pupil.user);
      const after = cleared ? await nologinCounts(session) : null;
      if (!after || after.classless !== base.classless - 1) {
        counts.add('nologin.removed', 0);
        throw new MigrationError('nologin_not_removed');
      }
      counts.add('nologin.leftover');
      base = after;
      pupil = await recordCheckPupil(session);
      if (!pupil.created) throw new MigrationError('edge_failed');
    }
    const user = pupil.user;
    counts.add('nologin.recorded');
    // Whatever stops the checks (a refusal missing, a database or network error), the pupil is removed below.
    let failure: unknown = null;
    try {
      const recorded = await nologinCounts(session);
      counts.add('health.nologin_bad_account_must_be_0', recorded.bad);
      // A new pupil is a roster pupil in no class, so the classless count grows by one; anything else is not a
      // no-login pupil (or a locked Auth user) and no refusal is tried.
      if (recorded.bad !== 0 || recorded.classless !== base.classless + 1) throw new MigrationError('nologin_account_unsafe');
      counts.add('nologin.expected', PROBES.length);
      counts.add('nologin.refused', 0);
      for (const [index, probe] of PROBES.entries()) {
        const answer = 'edge' in probe ? await session.edgeProbe(probe.edge, probe.body(user)) : await session.restProbe(probe.rest, user);
        const outcome = probeOutcome(probe, answer);
        if (outcome !== 'refused') {
          counts.add('nologin.step', index + 1);
          throw new MigrationError(outcome === 'allowed' ? 'nologin_not_refused' : 'nologin_probe_failed');
        }
        counts.add('nologin.refused');
      }
      // The refusals changed nothing (Claude 08:12 P3 #3): the Auth user is still locked, and the pupil is still a
      // roster pupil in no class. The re-read's bad count prints too (nologin.after_bad; Claude 09:04 P3 #1).
      const checked = await nologinCounts(session);
      counts.add('nologin.after_bad', checked.bad);
      if (checked.bad !== 0 || checked.classless !== recorded.classless) throw new MigrationError('nologin_account_unsafe');
    } catch (error) {
      failure = error;
    }
    // E7 removes the pupil, also after a stopped check: the pupil is in no class, so the undo rule allows it.
    let removed = await removeCheckPupil(session, user);
    if (removed) removed = await nologinCounts(session).then((after) => after.classless === base.classless, () => false);
    counts.add('nologin.removed', removed ? 1 : 0);
    if (failure !== null) throw failure;
    if (!removed) throw new MigrationError('nologin_not_removed');
  } finally {
    await session.signOut();
    for (const line of counts.lines()) io.out(line);
  }
}

/** E5 records the check pupil by the fixed ref; the reply must name that ref, a UUID and whether this call made it. */
async function recordCheckPupil(session: AdminSession) {
  const reply = await session.edge<unknown>('bulk-people', { people: [{ source_ref: CHECK_REF, display_name: 'Check Pupil' }] });
  const people = reply && typeof reply === 'object' ? (reply as { people?: unknown }).people : undefined;
  const person = Array.isArray(people) && people.length === 1 && people[0] && typeof people[0] === 'object' ? people[0] as Record<string, unknown> : null;
  if (!person || person.source_ref !== CHECK_REF || typeof person.person_id !== 'string' || !UUID.test(person.person_id)
    || typeof person.created !== 'boolean') throw new MigrationError('edge_failed');
  return { user: person.person_id, created: person.created };
}

/** The waits before E7's second and third tries, so an Auth blip of a few seconds does not fail all three (Claude 09:04 P3 #3). */
const E7_WAITS_MS = [2_000, 5_000] as const;
/**
 * E7's undo for the check pupil, up to 3 times: E7 is idempotent per ID, so a purge whose Auth delete failed is
 * completed by the next call (Claude 08:12 P3 #1). A thrown call (a server error, a network error) is tried again too.
 * True once E7 names this pupil as removed.
 */
async function removeCheckPupil(session: AdminSession, user: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await new Promise(resolve => setTimeout(resolve, E7_WAITS_MS[attempt - 1]));
    try {
      if (removedBy(await session.edge<unknown>('remove-nologin-people', { user_ids: [user], reason: 'undo' }), user)) return true;
    } catch { /* E7 again */ }
  }
  return false;
}
/** Whether an E7 reply names this person as removed (a failed purge, another person or another shape does not). */
export function removedBy(reply: unknown, user: string) {
  const list = reply && typeof reply === 'object' ? (reply as { removed?: unknown }).removed : undefined;
  return Array.isArray(list) && list.includes(user);
}

/** The counts ops_health returns (migration 20260930060000_ops_health.sql), in its order. */
export const HEALTH_KEYS = ['reports_waiting', 'reports_waiting_over_48h', 'reports_returned', 'reports_draft_over_48h',
  'sessions_unreported_over_48h', 'teachers_active', 'teachers_never_signed_in', 'classes_without_session_next_7d',
  'classes_sessions_end_within_14d', 'roster_pupils_without_class', 'nologin_bad_account_must_be_0', 'nologin_orphans_must_be_0',
  'migration_runs_open_must_be_0', 'pay_locks_enabled_must_be_0', 'imports_enabled_must_be_0'] as const satisfies readonly Code[];

/** The health check only reads, so it treats every day as go-live: a listed production target is allowed on any day. */
export const healthWhen = (now: Date) => ({ today: bangkokToday(now), goLive: bangkokToday(now) });

/**
 * `undo --run RUN (--target NAME | --url URL --anon-key KEY)`: MIGRATION_PLAN section 9. Undoes the run on the server
 * (refused once a report exists), then removes its no-login people through E7 in pages of 25. It can be run again:
 * the server answers an undone run with the people still to remove (none twice), and undo-people.json records them
 * (UUIDs only) before the first E7 call and after every page, with the ones E7 could not remove (review P2 #6).
 */
export async function undoCommand(io: Io, args: readonly string[], places: Places = PLACES, now = new Date()) {
  const values = options(args, ['run', 'target', 'url', 'anon-key']);
  const run = await openProjectedRun(values.run, places);
  const state = await readState(join(run.folder, 'apply-state.json'));
  if (!state) throw new MigrationError('run_state_invalid');
  const counts = new Counts(), peoplePath = join(run.folder, 'undo-people.json');
  const { session, target } = await connect(run.real, values, places, { today: bangkokToday(now), goLive: run.plan.go_live });
  try {
    if (state.target !== target) throw new MigrationError('target_not_allowed');
    const undone = await session.rpc<{ classes: number; rooms: number; links: number; people: unknown[] }>('undo_migration_run', { p_run: state.run_id });
    counts.add('undo.classes', undone.classes);
    counts.add('undo.rooms', undone.rooms);
    counts.add('undo.linked', undone.links);
    let pending = (Array.isArray(undone.people) ? undone.people : []).filter((id): id is string => typeof id === 'string' && UUID.test(id));
    const failed: string[] = [];
    await writeJson(peoplePath, { run_id: state.run_id, pending, failed });
    while (pending.length) {
      const page = pending.slice(0, 25);
      const result = await session.edge<{ removed: unknown[]; failed: unknown[] }>('remove-nologin-people', { user_ids: page, reason: 'undo' });
      const removed = new Set(Array.isArray(result.removed) ? result.removed : []);
      counts.add('undo.removed', page.filter(id => removed.has(id)).length);
      failed.push(...page.filter(id => !removed.has(id)));
      pending = pending.slice(page.length);
      await writeJson(peoplePath, { run_id: state.run_id, pending, failed });
    }
    counts.add('undo.failed', failed.length);
  } finally {
    await session.signOut();
  }
  for (const line of counts.lines()) io.out(line);
}

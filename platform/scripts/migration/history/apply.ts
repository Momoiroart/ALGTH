import type { Remote } from '../apply.ts';
import type { Counts } from '../output.ts';
import { canonical, digest, requireHistory, SHA, UUID } from './canonical.ts';
import { packHistory } from './model.ts';
import type { Batch, PlanRow, Window } from './types.ts';

/**
 * H2 apply driver (H0 6.1): sends an approved H1 plan to begin_history_run, apply_history_batch, history_verify and
 * close_migration_run. Whole-call errors propagate unchanged; the server keeps every applied batch, so a rerun with
 * the same plan resumes the open run. Earlier batches are sent again and must come back 'replayed', which proves the
 * server holds this plan's batches and gives the run's full totals. Only codes, counts, batch and row numbers and
 * SQLSTATEs leave here, never a value.
 */
export type HistoryRun = {
  planSha256: string; keyFingerprint: string; files: readonly { role: string; sha256: string }[]; window: Window;
  asOf: string; parser: string; mapping: string;
};
export type HistoryPlan = { planSha256: string; plan: readonly PlanRow[]; batches: readonly Batch[] };
export type HistoryIssue = { batch: number; row: number; code: string };
export type HistoryResult = { status: 'applied' | 'refused'; run_id: string; issues: HistoryIssue[] };

const SHAPE = {
  classes: ['created', 'existing'], meetings: ['created', 'existing'], people: ['created', 'linked', 'existing'],
  aliases: ['created', 'existing'], reports: ['created', 'existing'], attendance: ['present', 'absent', 'unknown'], notes: ['class', 'comment'],
} as const;
type Entity = keyof typeof SHAPE;
type BatchCounts = { [K in Entity]: Record<(typeof SHAPE)[K][number], number> };
const SAFETY = ['sessions', 'teaching_logs', 'teaching_logs_imported', 'teaching_logs_payable', 'attendance', 'payouts',
  'pay_periods_locked', 'class_members', 'user_roles', 'student_profiles_with_username', 'guardian_links', 'parent_invites',
  'auth_users', 'nologin_profiles', 'xp_ledger', 'lesson_progress'];
const ENTITIES = Object.keys(SHAPE) as Entity[];

const isObject = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const count = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
/** An object with exactly these keys, each a count; anything else is a reply this driver does not know. */
function counts(value: unknown, keys: readonly string[]) {
  requireHistory(isObject(value) && canonical(Object.keys(value).sort()) === canonical([...keys].sort())
    && keys.every(k => count(value[k])), 'run_state_invalid');
  return value as Record<string, number>;
}
const zero = () => Object.fromEntries(ENTITIES.map(e => [e, Object.fromEntries(SHAPE[e].map(k => [k, 0]))])) as BatchCounts;

/** The plan must be the one H1 approved: its hash, and the batches packHistory makes from it, byte for byte. */
export function checkPlan(p: HistoryPlan) {
  requireHistory(SHA.test(p.planSha256) && digest(p.plan) === p.planSha256 && canonical(packHistory(p.plan)) === canonical(p.batches), 'plan_changed');
}
/** begin_history_run's own argument checks, made before anything is sent. */
function checkRun(run: HistoryRun) {
  const date = /^\d{4}-\d{2}-\d{2}$/, version = /^[A-Za-z0-9._-]{1,40}$/;
  requireHistory(SHA.test(run.planSha256) && /^[0-9a-f]{16}$/.test(run.keyFingerprint) && run.files.length >= 1 && run.files.length <= 8
    && run.files.every(f => /^[a-z]{1,20}$/.test(f.role) && SHA.test(f.sha256)) && date.test(run.window.from) && date.test(run.window.to)
    && run.window.from <= run.window.to && Number.isFinite(Date.parse(run.asOf)) && version.test(run.parser) && version.test(run.mapping), 'run_state_invalid');
}

/** history_verify's reply, checked field by field: an open run with history on and batches numbered 1..last. */
function readVerify(value: unknown, run: string, batches: number) {
  requireHistory(isObject(value) && value.run_id === run && value.status === 'open' && value.history_enabled === true
    && isObject(value.counts) && isObject(value.batches), 'run_state_invalid');
  const c = value.counts, b = value.batches;
  // The same seven entities as a receipt, as totals (people split into former and linked).
  requireHistory(canonical(Object.keys(c).sort()) === canonical([...ENTITIES].sort()), 'run_state_invalid');
  for (const e of ['classes', 'meetings', 'reports', 'aliases'] as const) requireHistory(count(c[e]), 'run_state_invalid');
  const people = counts(c.people, ['created', 'linked']), attendance = counts(c.attendance, SHAPE.attendance), notes = counts(c.notes, SHAPE.notes);
  requireHistory(count(b.count) && (b.last === null ? b.count === 0 : count(b.last) && b.last === b.count && b.last <= batches), 'run_state_invalid');
  return {
    last: b.last === null ? 0 : b.last as number, safety: counts(value.safety, SAFETY),
    totals: { classes: c.classes as number, meetings: c.meetings as number, reports: c.reports as number, aliases: c.aliases as number, people, attendance, notes },
  };
}

/** What a batch must report, from its own rows: one class and one meeting per row, and every person, alias and report. */
function checkBatch(got: BatchCounts, batch: Batch) {
  const reports = batch.rows.flatMap(r => r.reports), marks = reports.flatMap(r => r.attendance);
  const sum = (o: Record<string, number>) => Object.values(o).reduce((n, v) => n + v, 0);
  const people = batch.rows.flatMap(r => r.people);
  const exact = sum(got.classes) === batch.rows.length && sum(got.meetings) === batch.rows.length && sum(got.people) === people.length
    && sum(got.aliases) === people.reduce((n, p) => n + p.aliases.length, 0) && sum(got.reports) === reports.length;
  // Attendance and notes are written with a new report only; a known report's are covered by its decision hash.
  const most = { present: marks.filter(m => m.status === 'present').length, absent: marks.filter(m => m.status === 'absent').length,
    unknown: marks.filter(m => m.status === 'unknown').length, class: reports.filter(r => r.class_note !== null).length, comment: marks.filter(m => m.comment !== null).length };
  const written = { ...got.attendance, ...got.notes } as Record<keyof typeof most, number>;
  const fits = (Object.keys(most) as (keyof typeof most)[]).every(k => got.reports.existing === 0 ? written[k] === most[k] : written[k] <= most[k]);
  requireHistory(exact && fits, 'history_counts_mismatch');
}

/** apply_history_batch's reply: refused rows by number and SQLSTATE only (its reason and constraint stay unread). */
function readBatch(value: unknown, run: string, number: number):
  { outcome: 'refused'; issues: HistoryIssue[] } | { outcome: 'applied' | 'replayed'; counts: BatchCounts } {
  requireHistory(isObject(value) && value.run_id === run && value.batch === number && Array.isArray(value.errors), 'run_state_invalid');
  if (value.outcome === 'refused') {
    requireHistory(value.counts === null && value.errors.length > 0, 'run_state_invalid');
    const issues = value.errors.map(e => {
      const row = isObject(e) ? e.row : undefined, state = isObject(e) ? e.sqlstate : undefined;
      requireHistory(Number.isSafeInteger(row) && (row as number) >= 1, 'run_state_invalid');
      return { batch: number, row: row as number, code: typeof state === 'string' && /^[0-9A-Z]{5}$/.test(state) ? state : 'error' };
    });
    return { outcome: 'refused', issues };
  }
  requireHistory((value.outcome === 'applied' || value.outcome === 'replayed') && value.errors.length === 0 && isObject(value.counts)
    && canonical(Object.keys(value.counts).sort()) === canonical([...ENTITIES].sort()), 'run_state_invalid');
  const got = Object.fromEntries(ENTITIES.map(e => [e, counts((value.counts as Record<string, unknown>)[e], SHAPE[e])])) as BatchCounts;
  return { outcome: value.outcome as 'applied' | 'replayed', counts: got };
}

export async function applyHistory(remote: Pick<Remote, 'rpc'>, run: HistoryRun, plan: HistoryPlan, out: Counts): Promise<HistoryResult> {
  checkRun(run);
  requireHistory(run.planSha256 === plan.planSha256, 'plan_changed');
  checkPlan(plan);
  const id = await remote.rpc<unknown>('begin_history_run', {
    p_plan_sha256: run.planSha256, p_key_fingerprint: run.keyFingerprint, p_files: run.files, p_from: run.window.from,
    p_to: run.window.to, p_as_of: run.asOf, p_parser: run.parser, p_mapping: run.mapping,
  });
  requireHistory(typeof id === 'string' && UUID.test(id), 'run_state_invalid');
  const before = readVerify(await remote.rpc('history_verify', { p_run: id }), id, plan.batches.length);
  const totals = zero();
  for (const batch of plan.batches) {
    const result = readBatch(await remote.rpc('apply_history_batch', {
      p_run: id, p_batch: batch.number, p_batch_sha256: batch.sha256, p_rows: batch.rows,
    }), id, batch.number);
    if (result.outcome === 'refused') {
      // Nothing of this batch was written; the run stays open for close_migration_run once the decisions change.
      out.add('history.apply.refused');
      out.add('history.apply.errors', result.issues.length);
      return { status: 'refused', run_id: id, issues: result.issues };
    }
    requireHistory(result.outcome === (batch.number <= before.last ? 'replayed' : 'applied'), 'run_state_invalid');
    checkBatch(result.counts, batch);
    for (const e of ENTITIES) for (const [k, v] of Object.entries(result.counts[e])) (totals[e] as Record<string, number>)[k] += v;
    out.add(`history.apply.batches.${result.outcome}`);
  }
  const after = readVerify(await remote.rpc('history_verify', { p_run: id }), id, plan.batches.length);
  requireHistory(after.last === plan.batches.length, 'run_state_invalid');
  requireHistory(canonical(after.safety) === canonical(before.safety), 'history_safety_changed');
  // The run's rows on the server are exactly what its receipts say it created.
  const t = after.totals;
  requireHistory(t.classes === totals.classes.created && t.meetings === totals.meetings.created && t.reports === totals.reports.created
    && t.aliases === totals.aliases.created && t.people.created === totals.people.created && t.people.linked === totals.people.linked
    && canonical(t.attendance) === canonical(totals.attendance) && canonical(t.notes) === canonical(totals.notes), 'history_counts_mismatch');
  for (const e of ENTITIES) for (const [k, v] of Object.entries(totals[e])) out.add(`history.apply.${e}.${k}`, v);
  return { status: 'applied', run_id: id, issues: [] };
}

/** Ends an open history run: 'applied' when it has a receipt (close_migration_run refuses an empty one), else 'failed'. */
export async function closeHistoryRun(remote: Pick<Remote, 'rpc'>, run: string) {
  requireHistory(typeof run === 'string' && UUID.test(run), 'run_state_invalid');
  const v = readVerify(await remote.rpc('history_verify', { p_run: run }), run, Number.MAX_SAFE_INTEGER);
  const status = v.last > 0 ? 'applied' as const : 'failed' as const, t = v.totals;
  const flat: Record<string, number> = {
    'history.batches': v.last, 'history.classes': t.classes, 'history.meetings': t.meetings, 'history.reports': t.reports,
    'history.aliases': t.aliases, 'history.people.created': t.people.created, 'history.people.linked': t.people.linked,
  };
  for (const [k, n] of Object.entries(t.attendance)) flat[`history.attendance.${k}`] = n;
  for (const [k, n] of Object.entries(t.notes)) flat[`history.notes.${k}`] = n;
  await remote.rpc('close_migration_run', { p_run: run, p_status: status, p_counts: flat });
  return status;
}

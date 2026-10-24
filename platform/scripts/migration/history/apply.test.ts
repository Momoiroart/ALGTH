import { describe, expect, it } from 'vitest';
import { Counts, isSafeLine } from '../output.ts';
import { applyHistory, checkPlan, closeHistoryRun, type HistoryPlan, type HistoryRun } from './apply.ts';
import { canonical } from './canonical.ts';
import { personKey } from './model.ts';
import { projectHistory } from './project.ts';
import { syntheticHistory } from './synthetic.ts';
import type { Batch } from './types.ts';

// 4 synthetic classes x 27 weeks = 108 meetings in 3 batches of at most 50 (LIMITS.meetings).
const s = syntheticHistory(1, 27);
const projection = projectHistory([s.file], s.decisions, s.key, s.window);
const RUN = '9e000000-0000-4000-8000-000000000001';
const SAFETY = ['sessions', 'teaching_logs', 'teaching_logs_imported', 'teaching_logs_payable', 'attendance', 'payouts',
  'pay_periods_locked', 'class_members', 'user_roles', 'student_profiles_with_username', 'guardian_links', 'parent_invites',
  'auth_users', 'nologin_profiles', 'xp_ledger', 'lesson_progress'];
const run = (): HistoryRun => ({
  planSha256: projection.planSha256, keyFingerprint: '0123456789abcdef', files: projection.files, window: s.window,
  asOf: '2026-10-05T00:00:00+07:00', parser: 'h1.1', mapping: 'h1-map.1',
});
const plan = (): HistoryPlan => structuredClone({ planSha256: projection.planSha256, plan: projection.plan, batches: projection.batches });
const rpcError = (code: string, message: string) => Object.assign(new Error('rpc'), { code, message, rpc: true });

type Hook = (name: string, args: Record<string, unknown>, db: { safety: Record<string, number> }) => unknown;
/** An in-memory stand-in for H0b's four functions (20261024120000_history_apply.sql), counting as apply_row counts. */
function fakeServer(hook?: Hook) {
  const db = {
    run: null as null | { plan: string; status: string }, batches: new Map<number, { sha: string; counts: unknown }>(),
    classes: new Set<string>(), meetings: new Set<string>(), people: new Map<string, boolean>(), aliases: new Set<string>(), reports: new Set<string>(),
    attendance: { present: 0, absent: 0, unknown: 0 }, notes: { class: 0, comment: 0 }, safety: Object.fromEntries(SAFETY.map(k => [k, 7])),
    calls: [] as string[], closed: null as null | { status: unknown; counts: Record<string, unknown> },
  };
  function apply(rows: Batch['rows']) {
    const next = { classes: new Set(db.classes), meetings: new Set(db.meetings), people: new Map(db.people), aliases: new Set(db.aliases), reports: new Set(db.reports) };
    const c = { classes: { created: 0, existing: 0 }, meetings: { created: 0, existing: 0 }, people: { created: 0, linked: 0, existing: 0 },
      aliases: { created: 0, existing: 0 }, reports: { created: 0, existing: 0 }, attendance: { present: 0, absent: 0, unknown: 0 }, notes: { class: 0, comment: 0 } };
    const mark = (set: Set<string>, key: string, o: { created: number; existing: number }) => { if (set.has(key)) o.existing++; else { set.add(key); o.created++; } };
    for (const row of rows) {
      mark(next.classes, row.class.source_key, c.classes); mark(next.meetings, row.meeting.source_key, c.meetings);
      for (const p of row.people) {
        const key = personKey(p);
        if (next.people.has(key)) c.people.existing++; else { next.people.set(key, p.profile_id !== null); c.people[p.profile_id ? 'linked' : 'created']++; }
        for (const a of p.aliases) mark(next.aliases, a, c.aliases);
      }
      for (const r of row.reports) {
        if (next.reports.has(r.source_key)) { c.reports.existing++; continue; }
        next.reports.add(r.source_key); c.reports.created++;
        if (r.class_note !== null) c.notes.class++;
        for (const a of r.attendance) { c.attendance[a.status]++; if (a.comment !== null) c.notes.comment++; }
      }
    }
    Object.assign(db, next);
    for (const k of ['present', 'absent', 'unknown'] as const) db.attendance[k] += c.attendance[k];
    for (const k of ['class', 'comment'] as const) db.notes[k] += c.notes[k];
    return c;
  }
  const remote = {
    async rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
      db.calls.push(name);
      const hooked = hook?.(name, args, db);
      if (hooked !== undefined) return hooked as T;
      if (name === 'begin_history_run') {
        if (db.run?.status === 'open') { if (db.run.plan === args.p_plan_sha256) return RUN as T; throw rpcError('55000', 'Run open'); }
        db.run = { plan: args.p_plan_sha256 as string, status: 'open' }; return RUN as T;
      }
      if (name === 'history_verify') {
        const people = [...db.people.values()];
        return {
          run_id: RUN, status: db.run?.status, history_enabled: true, cutover_at: s.window.cutover,
          counts: { people: { created: people.filter(l => !l).length, linked: people.filter(l => l).length }, aliases: db.aliases.size,
            classes: db.classes.size, meetings: db.meetings.size, reports: db.reports.size, attendance: { ...db.attendance }, notes: { ...db.notes } },
          batches: { count: db.batches.size, last: db.batches.size ? Math.max(...db.batches.keys()) : null }, safety: { ...db.safety },
        } as T;
      }
      if (name === 'apply_history_batch') {
        const n = args.p_batch as number, done = db.batches.get(n);
        if (done) {
          if (done.sha !== args.p_batch_sha256) throw rpcError('22023', 'Batch changed');
          return { outcome: 'replayed', run_id: RUN, batch: n, counts: done.counts, errors: [] } as T;
        }
        if (n !== db.batches.size + 1) throw rpcError('22023', 'Batch out of order');
        const counts = apply(args.p_rows as Batch['rows']);
        db.batches.set(n, { sha: args.p_batch_sha256 as string, counts });
        return { outcome: 'applied', run_id: RUN, batch: n, counts, errors: [] } as T;
      }
      if (name === 'close_migration_run') {
        if (args.p_status === 'applied' && !db.batches.size) throw rpcError('55000', 'History run empty');
        db.closed = { status: args.p_status, counts: args.p_counts as Record<string, unknown> }; db.run!.status = args.p_status as string; return undefined as T;
      }
      throw new Error('unexpected rpc');
    },
  };
  return { db, remote };
}
const lines = (out: Counts) => Object.fromEntries(out.lines().map(l => l.split(' ')));

describe('H2 history apply driver (fake H0b transport)', () => {
  it('applies every batch, checks each receipt and the run totals, and prints counts only', async () => {
    expect(projection.batches.map(b => b.rows.length)).toEqual([50, 50, 8]);
    const { db, remote } = fakeServer(), out = new Counts();
    expect(await applyHistory(remote, run(), plan(), out)).toEqual({ status: 'applied', run_id: RUN, issues: [] });
    expect(db.calls).toEqual(['begin_history_run', 'history_verify', 'apply_history_batch', 'apply_history_batch', 'apply_history_batch', 'history_verify']);
    expect(lines(out)).toEqual({
      'history.apply.batches.applied': '3', 'history.apply.classes.created': '4', 'history.apply.classes.existing': '104',
      'history.apply.meetings.created': '108', 'history.apply.meetings.existing': '0', 'history.apply.people.created': '12',
      'history.apply.people.linked': '0', 'history.apply.people.existing': '312', 'history.apply.aliases.created': '0',
      'history.apply.aliases.existing': '0', 'history.apply.reports.created': '108', 'history.apply.reports.existing': '0',
      'history.apply.attendance.present': '108', 'history.apply.attendance.absent': '0', 'history.apply.attendance.unknown': '108',
      'history.apply.notes.class': '108', 'history.apply.notes.comment': '216',
    });
    expect(out.lines().every(isSafeLine)).toBe(true);
  });

  it('resumes an interrupted run: earlier batches come back replayed and the totals are the whole run', async () => {
    let fail = true;
    const { db, remote } = fakeServer((name, args) => {
      if (name === 'apply_history_batch' && args.p_batch === 2 && fail) { fail = false; throw rpcError('40001', 'History batch retry'); }
    });
    await expect(applyHistory(remote, run(), plan(), new Counts())).rejects.toMatchObject({ code: '40001', rpc: true });
    expect(db.batches.size).toBe(1);
    const out = new Counts();
    expect((await applyHistory(remote, run(), plan(), out)).status).toBe('applied');
    expect(lines(out)).toMatchObject({ 'history.apply.batches.replayed': '1', 'history.apply.batches.applied': '2', 'history.apply.meetings.created': '108', 'history.apply.people.created': '12' });
    // A finished run replays in full and still balances.
    const again = new Counts();
    expect((await applyHistory(remote, run(), plan(), again)).status).toBe('applied');
    expect(lines(again)).toMatchObject({ 'history.apply.batches.replayed': '3', 'history.apply.reports.created': '108' });
  });

  it('stops on a refused batch with batch, row and SQLSTATE only, and sends nothing after it', async () => {
    const { db, remote } = fakeServer((name, args) => name === 'apply_history_batch' && args.p_batch === 2
      ? { outcome: 'refused', run_id: RUN, batch: 2, counts: null, errors: [{ row: 3, sqlstate: '22023', reason: 'Person changed', constraint: 'people_source_ref_key' }, { row: 9, sqlstate: 'bad state' }] }
      : undefined);
    const out = new Counts(), result = await applyHistory(remote, run(), plan(), out);
    expect(result).toEqual({ status: 'refused', run_id: RUN, issues: [{ batch: 2, row: 3, code: '22023' }, { batch: 2, row: 9, code: 'error' }] });
    expect(JSON.stringify(result)).not.toMatch(/Person changed|people_source/);
    expect(db.calls.filter(c => c === 'apply_history_batch')).toHaveLength(2);
    expect(lines(out)).toMatchObject({ 'history.apply.refused': '1', 'history.apply.errors': '2', 'history.apply.batches.applied': '1' });
  });

  it('refuses a changed plan or bad run fields before anything is sent', async () => {
    const changed = [
      (p: HistoryPlan) => { p.batches[1].sha256 = '0'.repeat(64); },
      (p: HistoryPlan) => { (p.plan[0].meeting as { room_id: string | null }).room_id = '00000000-0000-4000-8000-000000000009'; },
      (p: HistoryPlan) => { (p.batches as Batch[]).pop(); },
    ];
    for (const edit of changed) {
      const p = plan(); edit(p);
      const { db, remote } = fakeServer();
      await expect(applyHistory(remote, run(), p, new Counts())).rejects.toThrow('plan_changed');
      expect(db.calls).toEqual([]);
    }
    const other = { ...run(), planSha256: 'f'.repeat(64) };
    await expect(applyHistory(fakeServer().remote, other, plan(), new Counts())).rejects.toThrow('plan_changed');
    for (const bad of [{ keyFingerprint: 'ABC' }, { files: [] }, { parser: 'has space' }, { asOf: 'soon' }, { window: { ...s.window, from: '2026-11-01' } }]) {
      const { db, remote } = fakeServer();
      await expect(applyHistory(remote, { ...run(), ...bad }, plan(), new Counts())).rejects.toThrow('run_state_invalid');
      expect(db.calls).toEqual([]);
    }
    expect(() => checkPlan(plan())).not.toThrow();
  });

  it('lets the server refuse a batch number it holds with another hash', async () => {
    const { db, remote } = fakeServer();
    db.run = { plan: projection.planSha256, status: 'open' };
    db.batches.set(1, { sha: 'a'.repeat(64), counts: {} });
    await expect(applyHistory(remote, run(), plan(), new Counts())).rejects.toMatchObject({ code: '22023', message: 'Batch changed' });
  });

  it('fails when a safety total moves, or the receipts and the server rows disagree', async () => {
    const moved = fakeServer((name, args, db) => { if (name === 'apply_history_batch' && args.p_batch === 3) db.safety.sessions++; });
    await expect(applyHistory(moved.remote, run(), plan(), new Counts())).rejects.toThrow('history_safety_changed');
    const receipt = fakeServer((name, args) => {
      if (name !== 'apply_history_batch' || args.p_batch !== 1) return undefined;
      const counts = { classes: { created: 4, existing: 46 }, meetings: { created: 51, existing: 0 }, people: { created: 12, linked: 0, existing: 138 },
        aliases: { created: 0, existing: 0 }, reports: { created: 50, existing: 0 }, attendance: { present: 50, absent: 0, unknown: 50 }, notes: { class: 50, comment: 100 } };
      return { outcome: 'applied', run_id: RUN, batch: 1, counts, errors: [] };
    });
    await expect(applyHistory(receipt.remote, run(), plan(), new Counts())).rejects.toThrow('history_counts_mismatch');
    const rows = fakeServer();
    const verify = rows.remote.rpc.bind(rows.remote);
    let verifies = 0;
    rows.remote.rpc = async <T,>(name: string, args: Record<string, unknown>) => {
      const value = await verify<Record<string, Record<string, unknown>>>(name, args);
      if (name === 'history_verify' && ++verifies === 2) value.counts.reports = (value.counts.reports as number) + 1;
      return value as T;
    };
    await expect(applyHistory(rows.remote, run(), plan(), new Counts())).rejects.toThrow('history_counts_mismatch');
  });

  it('rejects replies it does not know', async () => {
    const replies: Hook[] = [
      name => name === 'begin_history_run' ? 'not-a-uuid' : undefined,
      name => name === 'history_verify' ? { run_id: RUN, status: 'applied' } : undefined,
      (name, args) => name === 'apply_history_batch' ? { outcome: 'applied', run_id: '9e000000-0000-4000-8000-000000000002', batch: args.p_batch, counts: {}, errors: [] } : undefined,
      (name, args) => name === 'apply_history_batch' ? { outcome: 'skipped', run_id: RUN, batch: args.p_batch, counts: {}, errors: [] } : undefined,
      (name, args) => name === 'apply_history_batch' ? { outcome: 'replayed', run_id: RUN, batch: args.p_batch, counts: {}, errors: [] } : undefined,
    ];
    for (const reply of replies) await expect(applyHistory(fakeServer(reply).remote, run(), plan(), new Counts())).rejects.toThrow('run_state_invalid');
  });

  it('closes a run applied with flat numeric counts when it has a receipt, else failed', async () => {
    const { db, remote } = fakeServer();
    await applyHistory(remote, run(), plan(), new Counts());
    expect(await closeHistoryRun(remote, RUN)).toBe('applied');
    expect(db.closed!.status).toBe('applied');
    expect(Object.entries(db.closed!.counts).every(([k, v]) => /^[a-z][a-z0-9_.]{0,63}$/.test(k) && typeof v === 'number')).toBe(true);
    expect(db.closed!.counts).toMatchObject({ 'history.batches': 3, 'history.meetings': 108, 'history.people.created': 12, 'history.notes.comment': 216 });
    expect(canonical(db.closed!.counts).length).toBeLessThan(8192);
    const empty = fakeServer();
    empty.db.run = { plan: projection.planSha256, status: 'open' };
    expect(await closeHistoryRun(empty.remote, RUN)).toBe('failed');
    await expect(closeHistoryRun(empty.remote, 'not-a-run')).rejects.toThrow('run_state_invalid');
  });
});

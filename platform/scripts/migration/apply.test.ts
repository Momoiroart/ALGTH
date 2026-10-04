import { describe, expect, it } from 'vitest';
import { classRow, runClashes, runStep, type ApplyState, type Decisions, type StepContext } from './apply.ts';
import { MigrationError, mapError } from './errors.ts';
import { Counts } from './output.ts';
import type { LoadPlan, PlanClass } from './project.ts';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyCommand, checkDecisionRows, cutoverCommand, duplicateCodes, healthCommand, healthWhen, nologinCheckCommand, purgePupilCommand, releaseLock, removedBy,
  roomSharingMismatches, sweepClasslessCommand, sweepOrphansCommand, takeLock, undoCommand, verifyCommand } from './run-commands.ts';
import type { Io } from './handler.ts';
import { chooseTarget } from './targets.ts';
import { options } from './options.ts';
import { createRefKeyCommand, projectCommand } from './commands.ts';
import { syntheticDecideCommand, syntheticExportsCommand } from './synthetic.ts';

// A synthetic load plan and workbook decisions, as project and the admin would leave them.
const REF = { a: 'app:00000000000000a1', b: 'app:00000000000000b1', p1: 'reg:0000000000000001', p2: 'reg:0000000000000002', p3: 'reg:0000000000000003' };
const plan: LoadPlan = {
  version: 1, go_live: '2026-10-06', as_of: '2026-10-04', drift_from: '2026-08-01',
  classes: [
    { row_id: 'cls:ab12', code: 'ab12', course_row: 'course:c1', branch_row: 'branch:b1', room_row: 'room:r1', teacher_row: REF.a,
      pattern: [{ day: 6, start: '10:00', minutes: 90 }], parts: { days: [6], start: '10:00', minutes: 90 }, starts_on: '2026-08-10', ends_on: null, end_suspect: false, members: [REF.p1, REF.p2], suggested: true, hash: 'h1' },
    { row_id: 'cls:cd34', code: 'cd34', course_row: 'course:c1', branch_row: 'branch:b1', room_row: null, teacher_row: REF.b,
      pattern: [{ day: 2, start: '17:00', minutes: 90 }], parts: { days: [2], start: '17:00', minutes: 90 }, starts_on: '2026-10-08', ends_on: '2026-12-20', end_suspect: false, members: [REF.p3], suggested: true, hash: 'h2' },
    { row_id: 'row:aaaaaaaaaaaa', code: '', course_row: null, branch_row: null, room_row: null, teacher_row: REF.a,
      pattern: [], parts: { days: [], start: null, minutes: null }, starts_on: '2026-09-20', ends_on: null, end_suspect: false, members: [], suggested: true, hash: 'h3' },
    { row_id: 'cls:ef56', code: 'ef56', course_row: null, branch_row: null, room_row: null, teacher_row: 'tel:0000000000000001',
      pattern: [{ day: 1, start: '13:00', minutes: 60 }], parts: { days: [1], start: '13:00', minutes: 60 }, starts_on: '2026-09-01', ends_on: null, end_suspect: false, members: [], suggested: true, hash: 'h4' },
  ],
  teachers: [
    { row_id: REF.a, ref: REF.a, email: 'synthetic.a@example.test', label: 'Synthetic A', hash: 't1' },
    { row_id: REF.b, ref: REF.b, email: 'synthetic.b@example.test', label: 'Synthetic B', hash: 't2' },
    { row_id: 'tel:0000000000000001', ref: null, email: null, label: 'Synthetic C', hash: 't3' },
  ],
  pupils: [{ row_id: REF.p1, display_name: 'Synthetic One', hash: 'p1' }, { row_id: REF.p2, display_name: null, hash: 'p2' }, { row_id: REF.p3, display_name: 'Synthetic Three', hash: 'p3' }],
  rooms: [{ row_id: 'room:r1', branch_row: 'branch:b1', hash: 'r1' }, { row_id: 'room:r2', branch_row: null, hash: 'r2' }],
  branches: [{ row_id: 'branch:b1', hash: 'b1' }], courses: [{ row_id: 'course:c1', hash: 'c1' }], clashes: [],
};
const decisions = (): Decisions => ({
  running: new Map([['cls:ab12', { decision: 'run' }], ['cls:cd34', { decision: 'run' }], ['cls:ef56', { decision: 'run' }]]),
  codes: new Map([['row:aaaaaaaaaaaa', { decision: 'run', code_fix: 'gh78' }]]),
  schedule: new Map<string, Record<string, string>>([['cls:cd34', { days_fix: '4', start_fix: '17:30', end_date: 'clear' }], ['row:aaaaaaaaaaaa', { days_fix: '7', start_fix: '11:00', minutes_fix: '90' }]]),
  teachers: new Map([[REF.a, { decision: 'load' }], [REF.b, { decision: 'load' }], ['tel:0000000000000001', { decision: 'load' }]]),
  rooms: new Map<string, Record<string, string>>([['room:r1', { room: 'Test Room 1', shared: 'yes' }], ['room:r2', {}]]),
  branches: new Map([['branch:b1', { branch: 'Test Branch' }]]),
  courses: new Map([['course:c1', { course: 'Test Course', pay_level: 'python-start', kind: 'regular' }]]),
  roster: new Map<string, Record<string, string>>([[REF.p1, { decision: 'load' }], [REF.p2, { decision: 'load', nickname: 'มิ้นท์' }], [REF.p3, { decision: 'load' }]]),
});
type Call = [kind: 'rpc' | 'edge', name: string, body: Record<string, unknown>];
/** The state verify and classRow read: the rooms step has created the named room. */
const viewState = (): ApplyState => ({ version: 1, run_id: 'x', rooms: { 'room:r1': 'f0000000-0000-4000-8000-000000000001' }, classes: {}, counts: {}, plan_sha256: 'p', target: 't' });
function context(targetKind: StepContext['targetKind'], answers: Record<string, (body: Record<string, unknown>) => unknown> = {}) {
  const calls: Call[] = [];
  const answer = (name: string, body: Record<string, unknown>) => (answers[name] ? answers[name](body) : {});
  const state: ApplyState = { version: 1, run_id: 'e0000000-0000-4000-8000-000000000001', rooms: {}, classes: {}, counts: {}, plan_sha256: 'p', target: 't' };
  const ctx: StepContext = {
    remote: {
      async rpc<T>(name: string, body: Record<string, unknown>) { calls.push(['rpc', name, body]); return answer(name, body) as T; },
      async edge<T>(name: string, body: Record<string, unknown>) { calls.push(['edge', name, body]); return answer(name, body) as T; },
    },
    plan, decisions: decisions(), state, counts: new Counts(), issues: [], targetKind, today: '2026-10-05', closureDays: ['2026-10-13'],
    dryRun: false, clashes: [],
  };
  return { ctx, calls, state };
}

describe('apply steps', () => {
  it('teachers: a dry run creates logins and drops the cards, then links; production only links', async () => {
    const dry = context('real-data', { import_link_teachers: () => ({ linked: 2, existing: 0, missing: [], errors: [] }) });
    await runStep('teachers', dry.ctx);
    expect(dry.calls.map(([kind, name]) => `${kind}:${name}`)).toEqual(['edge:provision-teacher', 'edge:provision-teacher', 'rpc:import_link_teachers']);
    expect(dry.calls[0][2]).toEqual({ email: 'synthetic.a@example.test', display_name: 'Synthetic A' });
    expect(dry.calls[2][2].p_rows).toEqual([{ row: 1, email: 'synthetic.a@example.test', ref: REF.a }, { row: 2, email: 'synthetic.b@example.test', ref: REF.b }]);
    expect(dry.ctx.counts.lines()).toEqual(['teachers.existing 0', 'teachers.linked 2', 'teachers.missing 0', 'teachers.errors 0', 'teachers.provisioned 2'].sort());
    const production = context('production', { import_link_teachers: () => ({ linked: 1, existing: 0, missing: [{ row: 2 }], errors: [] }) });
    await runStep('teachers', production.ctx);
    expect(production.calls.map(([, name]) => name)).toEqual(['import_link_teachers']);
    expect(production.ctx.issues).toEqual([{ step: 'teachers', row_id: REF.b, code: 'missing' }]);
  });
  it("counts a teacher whose label was withheld apart, and never sends it to provision-teacher (Claude 04:22 R4 P3 #8)", async () => {
    const run = context('real-data', { import_link_teachers: () => ({ linked: 1, existing: 0, missing: [{ row: 2 }], errors: [] }) });
    run.ctx.plan = { ...plan, teachers: plan.teachers.map(teacher => teacher.row_id === REF.b ? { ...teacher, label: '' } : teacher) };
    await runStep('teachers', run.ctx);
    expect(run.calls.map(([kind, name]) => `${kind}:${name}`)).toEqual(['edge:provision-teacher', 'rpc:import_link_teachers']);
    expect(run.calls[0][2]).toEqual({ email: 'synthetic.a@example.test', display_name: 'Synthetic A' });
    expect(run.ctx.counts.lines()).toEqual(expect.arrayContaining(['teachers.label_missing 1', 'teachers.provisioned 1', 'teachers.existing 0']));
    expect(run.ctx.issues).toEqual([{ step: 'teachers', row_id: REF.b, code: 'label_missing' }, { step: 'teachers', row_id: REF.b, code: 'missing' }]);
  });
  it('a teacher that already has a login counts as existing and the link step still runs', async () => {
    const run = context('real-data', { 'provision-teacher': () => { throw new MigrationError('edge_failed'); } });
    await runStep('teachers', run.ctx);
    expect(run.calls.at(-1)![1]).toBe('import_link_teachers');
    expect(run.ctx.counts.lines()).toContain('teachers.existing 2');
  });
  it('rooms: only named rooms, with the canonical branch and sharing; IDs are kept by row ID', async () => {
    const run = context('real-data', { import_rooms: () => ({ created: 1, existing: 0, rooms: [{ row: 1, id: 'f0000000-0000-4000-8000-000000000001' }], errors: [] }) });
    await runStep('rooms', run.ctx);
    expect(run.calls[0][2]).toEqual({ p_run: run.state.run_id, p_rows: [{ row: 1, name: 'Test Room 1', branch: 'Test Branch', shared: true }] });
    expect(run.state.rooms).toEqual({ 'room:r1': 'f0000000-0000-4000-8000-000000000001' });
    expect(run.ctx.counts.lines()).toContain('rooms.skipped 1');
  });
  it('classes: names from canonical values, schedule fixes, a cleared end date, code fixes, and D6 skips', async () => {
    const run = context('real-data', { import_classes: body => ({ created: (body.p_rows as unknown[]).length, existing: 0,
      classes: (body.p_rows as { row: number }[]).map(row => ({ row: row.row, id: `c000000${row.row}-0000-4000-8000-000000000000` })), errors: [] }) });
    run.state.rooms['room:r1'] = 'f0000000-0000-4000-8000-000000000001';
    await runStep('classes', run.ctx);
    const rows = run.calls[0][2].p_rows as Record<string, unknown>[];
    expect(rows.map(row => row.source_ref)).toEqual(['classdb:ab12', 'classdb:cd34', 'classdb:gh78']);
    expect(rows[0]).toEqual({ row: 1, source_ref: 'classdb:ab12', name: 'ab12 · Test Course · Sat 10:00', teacher_ref: REF.a, learning_platform: 'algonova',
      code: 'ab12', branch: 'Test Branch', weekly_pattern: [{ day: 6, start: '10:00', minutes: 90, room_id: 'f0000000-0000-4000-8000-000000000001' }],
      starts_on: '2026-08-10', ends_on: null });
    expect(rows[1]).toMatchObject({ name: 'cd34 · Test Course · Thu 17:30', weekly_pattern: [{ day: 4, start: '17:30', minutes: 90 }], ends_on: null });
    // A codes-tab row takes schedule fixes too (review P3).
    expect(rows[2]).toMatchObject({ code: 'gh78', name: 'gh78 · Sun 11:00', weekly_pattern: [{ day: 7, start: '11:00', minutes: 90 }] });
    expect(run.ctx.counts.lines()).toContain('classes.teacher_unmatched 1');
    expect(Object.keys(run.state.classes)).toEqual(['cls:ab12', 'cls:cd34', 'row:aaaaaaaaaaaa']);
  });
  it('pupils: nicknames win, members join from the class start or today, pages carry the run', async () => {
    const run = context('real-data', { 'bulk-people': () => ({ created: 3, existing: 0, members_added: 3 }) });
    run.state.classes['cls:ab12'] = 'c1'; run.state.classes['cls:cd34'] = 'c2';
    await runStep('pupils', run.ctx);
    expect(run.calls).toHaveLength(1);
    expect(run.calls[0][2]).toEqual({
      people: [{ source_ref: REF.p1, display_name: 'Synthetic One' }, { source_ref: REF.p2, display_name: 'มิ้นท์' }, { source_ref: REF.p3, display_name: 'Synthetic Three' }],
      members: [{ class_ref: 'classdb:ab12', person_ref: REF.p1, joined_at: '2026-08-10' }, { class_ref: 'classdb:ab12', person_ref: REF.p2, joined_at: '2026-08-10' },
        { class_ref: 'classdb:cd34', person_ref: REF.p3, joined_at: '2026-10-05' }],
      run_id: run.state.run_id,
    });
  });
  it('sessions: four weeks from go-live with the course pay level, kind and closure days', async () => {
    const run = context('real-data', { generate_class_sessions: () => ({ created: 4, skipped: 0, clash_count: 1, closed_days: 0 }) });
    run.state.classes['cls:ab12'] = 'c1';
    await runStep('sessions', run.ctx);
    expect(run.calls[0][2]).toEqual({ p_class: 'c1', p_from: '2026-10-06', p_to: '2026-11-02', p_kind: 'weekly', p_pay_kind: 'regular',
      p_course_levels: ['python-start'], p_skip_dates: ['2026-10-13'], p_dry_run: false });
    expect(run.ctx.counts.lines()).toEqual(['sessions.clash_count 1', 'sessions.closed_days 0', 'sessions.created 4', 'sessions.skipped 0']);
  });
  it('sessions: a class the server refuses is an issue by row ID, and the later classes still run (R15a F4)', async () => {
    const run = context('real-data', { generate_class_sessions: body => {
      if (body.p_class === 'c1') throw Object.assign(new Error('rpc'), { code: '22023', message: 'Teacher unavailable', rpc: true });
      return { created: 4, skipped: 0, clash_count: 0, closed_days: 0 };
    } });
    run.state.classes['cls:ab12'] = 'c1';
    run.state.classes['cls:cd34'] = 'c2';
    await runStep('sessions', run.ctx);
    expect(run.calls.map(call => call[2].p_class)).toEqual(['c1', 'c2']);
    expect(run.ctx.issues).toEqual([{ step: 'sessions', row_id: 'cls:ab12', code: '22023' }]);
    expect(run.ctx.counts.lines()).toContain('sessions.errors 1');
    expect(run.ctx.counts.lines()).toContain('sessions.created 4');
    const stopped = context('real-data', { generate_class_sessions: () => { throw new MigrationError('auth_session_expired'); } });
    stopped.state.classes['cls:ab12'] = 'c1';
    stopped.state.classes['cls:cd34'] = 'c2';
    await expect(runStep('sessions', stopped.ctx)).rejects.toThrow(MigrationError);
    expect(stopped.calls).toHaveLength(1);
    // A Node error whose code happens to have five characters is not a server refusal (Claude 01:06 P3).
    const node = context('real-data', { generate_class_sessions: () => { throw Object.assign(new Error('write'), { code: 'EPIPE' }); } });
    node.state.classes['cls:ab12'] = 'c1';
    await expect(runStep('sessions', node.ctx)).rejects.toThrow('write');
    expect(node.ctx.issues).toEqual([]);
  });
  it('a dry run also lists clashes between two classes of this run from their weekly slots (Claude 01:06 P3)', async () => {
    const run = context('real-data', { generate_class_sessions: () => ({ created: 4, skipped: 0, clash_count: 0, closed_days: 0, clashes: [] }) });
    // ab12 (Sat 10:00-11:30, teacher a) and a second class of teacher a on Sat 11:00-12:00.
    const second = { ...plan.classes[0], row_id: 'cls:zz99', code: 'zz99', room_row: null, pattern: [{ day: 6, start: '11:00', minutes: 60 }], parts: { days: [6], start: '11:00', minutes: 60 } };
    run.ctx.plan = { ...plan, classes: [...plan.classes, second] };
    run.ctx.decisions = { ...decisions(), running: new Map([...decisions().running!, ['cls:zz99', { decision: 'run' }]]) };
    run.state.rooms['room:r1'] = 'f0000000-0000-4000-8000-000000000001';
    run.state.classes['cls:ab12'] = 'c1';
    run.state.classes['cls:zz99'] = 'c9';
    run.ctx.dryRun = true;
    await runStep('sessions', run.ctx);
    // Saturdays in the four weeks from Tue 6 Oct 2026: 10, 17, 24 and 31 Oct.
    expect(run.ctx.clashes).toEqual(['2026-10-10', '2026-10-17', '2026-10-24', '2026-10-31'].map(date => ({ row_id: 'cls:zz99', date, start: '11:00', type: 'teacher', other_code: 'ab12' })));
    expect(run.ctx.counts.lines()).toContain('sessions.clash_count 4');
  });
  it('close: records the counts gathered over all steps', async () => {
    const run = context('real-data');
    run.state.counts = { 'classes.created': 3 };
    await runStep('close', run.ctx);
    expect(run.calls).toEqual([['rpc', 'close_migration_run', { p_run: run.state.run_id, p_status: 'applied', p_counts: { 'classes.created': 3 } }]]);
  });
  it('page errors and missing rows become issues by row ID and code, never values', async () => {
    const run = context('real-data', { import_classes: () => ({ created: 1, existing: 0, classes: [], errors: [{ row: 2, sqlstate: '22023', constraint: null }, { row: 9, sqlstate: 'Synthetic value' }] }) });
    run.state.rooms['room:r1'] = 'f0000000-0000-4000-8000-000000000001';
    await runStep('classes', run.ctx);
    expect(run.ctx.issues).toEqual([{ step: 'classes', row_id: 'cls:cd34', code: '22023' }, { step: 'classes', row_id: 'unknown', code: 'error' }]);
  });
  it('a suspect end date is loaded open unless the admin keeps it', () => {
    const suspect = { ...plan.classes[0], ends_on: '2042-01-01', end_suspect: true };
    const view = (end_date?: string) => ({ plan, decisions: { ...decisions(), schedule: new Map(end_date ? [['cls:ab12', { end_date }]] : []) },
      state: viewState() });
    expect(classRow(view(), suspect).row?.ends_on).toBeNull();
    expect(classRow(view('keep'), suspect).row?.ends_on).toBe('2042-01-01');
    expect(classRow(view('clear'), { ...suspect, end_suspect: false }).row?.ends_on).toBeNull();
  });
  it('keeps a teacher only through a class the admin runs', async () => {
    const run = context('production', { import_link_teachers: body => ({ linked: (body.p_rows as unknown[]).length, existing: 0, missing: [], errors: [] }) });
    run.ctx.decisions = { ...decisions(), running: new Map([['cls:ab12', { decision: 'run' }], ['cls:cd34', { decision: 'skip' }], ['cls:ef56', { decision: 'run' }]]) };
    await runStep('teachers', run.ctx);
    expect((run.calls[0][2].p_rows as { ref: string }[]).map(row => row.ref)).toEqual([REF.a]);
  });
  it('completes a schedule field by field from its readable parts, and skips a class still without one (review P2 #4)', () => {
    const partial = { ...plan.classes[1], pattern: [], parts: { days: [2], start: '17:00', minutes: null } };
    const view = (fixes: [string, Record<string, string>][]) => ({ plan: { ...plan, classes: [plan.classes[0], partial, ...plan.classes.slice(2)] },
      decisions: { ...decisions(), schedule: new Map(fixes) }, state: viewState() });
    expect(classRow(view([]), partial)).toEqual({ skip: 'pattern_missing' });
    expect(classRow(view([['cls:cd34', { minutes_fix: '60' }]]), partial).row?.weekly_pattern).toEqual([{ day: 2, start: '17:00', minutes: 60 }]);
    expect(classRow(view([['cls:cd34', { days_fix: '3+5' }]]), partial)).toEqual({ skip: 'pattern_missing' });
  });
  it('skips a class whose named room the rooms step did not create (review P3), and loads one whose room was left unnamed', () => {
    expect(classRow({ plan, decisions: decisions(), state: { ...viewState(), rooms: {} } }, plan.classes[0])).toEqual({ skip: 'room_missing' });
    const unnamed = { ...decisions(), rooms: new Map<string, Record<string, string>>([['room:r1', {}], ['room:r2', {}]]) };
    expect(classRow({ plan, decisions: unnamed, state: { ...viewState(), rooms: {} } }, plan.classes[0]).row?.weekly_pattern).toEqual([{ day: 6, start: '10:00', minutes: 90 }]);
  });
  it('sessions --dry-run asks for a dry run and keeps a checked clash list by class row ID (review P2 #7)', async () => {
    const run = context('real-data', { generate_class_sessions: () => ({ created: 4, skipped: 0, clash_count: 3, closed_days: 0, clashes: [
      { date: '2026-10-10', start: '10:00', type: 'room', other_code: 'cd34' }, { date: '2026-10-17', start: '10:00', type: 'teacher', other_code: null },
      { date: 'Saturday', start: '10:00', type: 'room', other_code: 'Synthetic value' }] }) });
    run.state.classes['cls:ab12'] = 'c1';
    run.ctx.dryRun = true;
    await runStep('sessions', run.ctx);
    expect(run.calls[0][2].p_dry_run).toBe(true);
    expect(run.ctx.clashes).toEqual([{ row_id: 'cls:ab12', date: '2026-10-10', start: '10:00', type: 'room', other_code: 'cd34' },
      { row_id: 'cls:ab12', date: '2026-10-17', start: '10:00', type: 'teacher', other_code: null }]);
    expect(run.ctx.counts.lines()).toContain('sessions.errors 1');
  });
  it('provisions and links a teacher only through a class that would load (Claude 01:06 #7)', async () => {
    const run = context('production', { import_link_teachers: body => ({ linked: (body.p_rows as unknown[]).length, existing: 0, missing: [], errors: [] }) });
    // cd34 (teacher b) keeps a day and a start but has no length and no fix: it would be skipped as pattern_missing.
    run.ctx.plan = { ...plan, classes: plan.classes.map(row => row.row_id === 'cls:cd34' ? { ...row, pattern: [], parts: { days: [2], start: '17:00', minutes: null } } : row) };
    run.ctx.decisions = { ...decisions(), schedule: new Map<string, Record<string, string>>([['row:aaaaaaaaaaaa', { days_fix: '7', start_fix: '11:00', minutes_fix: '90' }]]) };
    await runStep('teachers', run.ctx);
    expect((run.calls[0][2].p_rows as { ref: string }[]).map(row => row.ref)).toEqual([REF.a]);
  });
  it('keeps the IDs of every finished page when a later page fails (Claude 01:06 P3: save per page)', async () => {
    const many = Array.from({ length: 101 }, (_, i) => ({ ...plan.classes[0], row_id: `cls:x${100 + i}`, code: `x${100 + i}` }));
    let page = 0, saved = 0;
    const run = context('real-data', { import_classes: body => {
      if (++page === 2) throw Object.assign(new Error('rpc'), { code: '57014', rpc: true });
      return { created: (body.p_rows as unknown[]).length, existing: 0, errors: [],
        classes: (body.p_rows as { row: number }[]).map(row => ({ row: row.row, id: `c-${row.row}` })) };
    } });
    run.ctx.plan = { ...plan, classes: many };
    run.ctx.decisions = { ...decisions(), running: new Map(many.map(row => [row.row_id, { decision: 'run' }])) };
    run.state.rooms['room:r1'] = 'f0000000-0000-4000-8000-000000000001';
    run.ctx.save = async () => { saved++; };
    await expect(runStep('classes', run.ctx)).rejects.toThrow('rpc');
    expect(Object.keys(run.state.classes)).toHaveLength(100);
    expect(saved).toBe(1);
  });
  it('builds a class row for verify without a remote', () => {
    expect(classRow({ plan, decisions: decisions(), state: viewState() }, plan.classes[0]).row?.name).toBe('ab12 · Test Course · Sat 10:00');
  });
});

describe('decision rows read back', () => {
  it('must be rows project wrote, and every running class needs a decision', () => {
    expect(() => checkDecisionRows(plan, decisions())).not.toThrow();
    const unknown = { ...decisions(), rooms: new Map([['room:zz', { room: 'X' }]]) };
    expect(mapError((() => { try { checkDecisionRows(plan, unknown); } catch (error) { return error; } })())).toEqual({ code: 'workbook_row_id' });
    const missing = { ...decisions(), running: new Map([['cls:ab12', { decision: 'run' }]]) };
    expect(mapError((() => { try { checkDecisionRows(plan, missing); } catch (error) { return error; } })())).toEqual({ code: 'decision_missing' });
  });
  it('refuses a code fix equal to the code of a class on the running tab, even a skipped one (review P2 #5)', () => {
    const onSkipped = { ...decisions(), running: new Map([['cls:ab12', { decision: 'skip' }], ['cls:cd34', { decision: 'run' }], ['cls:ef56', { decision: 'run' }]]),
      codes: new Map([['row:aaaaaaaaaaaa', { decision: 'run', code_fix: 'ab12' }]]) };
    expect(duplicateCodes(plan, onSkipped)).toEqual([['cls:ab12', 'row:aaaaaaaaaaaa']]);
  });
  it('finds classes the admin runs whose final codes repeat, by row ID (R15a F1)', () => {
    expect(duplicateCodes(plan, decisions())).toEqual([]);
    const fixedToRunning = { ...decisions(), codes: new Map([['row:aaaaaaaaaaaa', { decision: 'run', code_fix: 'ab12' }]]) };
    expect(duplicateCodes(plan, fixedToRunning)).toEqual([['cls:ab12', 'row:aaaaaaaaaaaa']]);
    // A code fix may not take the code of a skipped class either (review P2 #5; its own test is above).
    const skipped = { ...fixedToRunning, running: new Map([['cls:ab12', { decision: 'skip' }], ['cls:cd34', { decision: 'run' }], ['cls:ef56', { decision: 'run' }]]) };
    expect(duplicateCodes(plan, skipped)).toEqual([['cls:ab12', 'row:aaaaaaaaaaaa']]);
    const skippedFix = { ...decisions(), codes: new Map([['row:aaaaaaaaaaaa', { decision: 'skip', code_fix: 'ab12' }]]) };
    expect(duplicateCodes(plan, skippedFix)).toEqual([]);
  });
});

describe("Claude's 02:18 verification of R8", () => {
  // ab12 (teacher a, room row r1) and zz99 (teacher b, room row r2), both Saturday 10:00-11:30.
  const pair = (roomTwo: string, extra: Partial<PlanClass> = {}, sharedTwo = 'no') => {
    const second: PlanClass = { ...plan.classes[0], row_id: 'cls:zz99', code: 'zz99', room_row: 'room:r2', teacher_row: REF.b, ...extra };
    const { ctx } = context('real-data');
    ctx.plan = { ...plan, classes: [plan.classes[0], second] };
    ctx.decisions = { ...decisions(), running: new Map([['cls:ab12', { decision: 'run' }], ['cls:zz99', { decision: 'run' }]]),
      rooms: new Map<string, Record<string, string>>([['room:r1', { room: 'Test Room 1', shared: 'no' }], ['room:r2', { room: 'Test Room 1', shared: sharedTwo }]]) };
    ctx.state.rooms = { 'room:r1': 'f0000000-0000-4000-8000-000000000001', 'room:r2': roomTwo };
    ctx.state.classes = { 'cls:ab12': 'c1', 'cls:zz99': 'c9' };
    return ctx;
  };
  const merged = 'f0000000-0000-4000-8000-000000000001', other = 'f0000000-0000-4000-8000-000000000002';
  const saturdays = (...dates: string[]) => dates.map(date => ({ row_id: 'cls:zz99', date, start: '10:00', type: 'room', other_code: 'ab12' }));
  it('finds a room clash between two room rows the rooms step merged into one room, and none between two rooms', () => {
    expect(runClashes(pair(merged))).toEqual(saturdays('2026-10-10', '2026-10-17', '2026-10-24', '2026-10-31'));
    expect(runClashes(pair(other))).toEqual([]);
  });
  it('lets a room either row marks shared hold both classes', () => {
    expect(runClashes(pair(merged, {}, 'yes'))).toEqual([]);
  });
  it('clips the dates to both classes, and skips closure days', () => {
    expect(runClashes(pair(merged, { ends_on: '2026-10-19' }))).toEqual(saturdays('2026-10-10', '2026-10-17'));
    expect(runClashes(pair(merged, { starts_on: '2026-10-20' }))).toEqual(saturdays('2026-10-24', '2026-10-31'));
    const closed = pair(merged);
    closed.closureDays = ['2026-10-17'];
    expect(runClashes(closed)).toEqual(saturdays('2026-10-10', '2026-10-24', '2026-10-31'));
  });
  it("keeps a server clash of type room_unavailable, and shows '?' for a contact-like other code", async () => {
    const run = context('real-data', { generate_class_sessions: () => ({ created: 3, skipped: 1, clash_count: 1, closed_days: 0, clashes: [
      { date: '2026-10-24', start: '10:00', type: 'room_unavailable', other_code: 'zoom 812 345 6789' }] }) });
    run.state.classes['cls:ab12'] = 'c1';
    run.ctx.dryRun = true;
    await runStep('sessions', run.ctx);
    expect(run.ctx.clashes).toEqual([{ row_id: 'cls:ab12', date: '2026-10-24', start: '10:00', type: 'room_unavailable', other_code: '?' }]);
  });
  it('keeps the room IDs of every finished page when a later page fails (save per page)', async () => {
    const rooms = Array.from({ length: 101 }, (_, i) => ({ row_id: `room:x${100 + i}`, branch_row: 'branch:b1', hash: `r${i}` }));
    let page = 0, saved = 0;
    const run = context('real-data', { import_rooms: body => {
      if (++page === 2) throw Object.assign(new Error('rpc'), { code: '57014', rpc: true });
      return { created: (body.p_rows as unknown[]).length, existing: 0, errors: [],
        rooms: (body.p_rows as { row: number }[]).map(row => ({ row: row.row, id: `r-${row.row}` })) };
    } });
    run.ctx.plan = { ...plan, rooms };
    run.ctx.decisions = { ...decisions(), rooms: new Map(rooms.map((room, i) => [room.row_id, { room: `Test Room ${i}`, shared: 'no' }])) };
    run.ctx.save = async () => { saved++; };
    await expect(runStep('rooms', run.ctx)).rejects.toThrow('rpc');
    expect(Object.keys(run.state.rooms)).toHaveLength(100);
    expect(saved).toBe(1);
  });
});

describe('the apply lock (Claude 02:18 R8)', { timeout: 60_000 }, () => {
  it('lets exactly one of two takers take over a lock whose process is gone, and leaves no stale file', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'migration-lock-')), lock = join(folder, 'apply.lock');
    try {
      for (let round = 0; round < 5; round++) {
        writeFileSync(lock, JSON.stringify({ pid: spawnSync(process.execPath, ['-e', '']).pid, started: '2026-09-30T00:00:00Z' }));
        const results = await Promise.allSettled([takeLock(lock), takeLock(lock)]);
        expect(results.filter(result => result.status === 'fulfilled'), `round ${round}`).toHaveLength(1);
        expect(results.find(result => result.status === 'rejected')).toMatchObject({ reason: { code: 'run_busy' } });
        expect(JSON.parse(readFileSync(lock, 'utf8')).pid).toBe(process.pid);
        expect(readdirSync(folder)).toEqual(['apply.lock']);
      }
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});

describe("Claude's 04:22 verification of R8", () => {
  const merged = 'f0000000-0000-4000-8000-000000000001';
  const saturdays = (row: string, other: string, type: string, ...dates: string[]) => dates.map(date => ({ row_id: row, date, start: '10:00', type, other_code: other }));
  const all = ['2026-10-10', '2026-10-17', '2026-10-24', '2026-10-31'];
  /** ab12 and the given classes of this run, all Saturday 10:00-11:30; rooms r1 and r2 are one room unless given. */
  const run = (classes: PlanClass[], rooms: [string, string] = ['no', 'no'], first: Partial<PlanClass> = {}) => {
    const { ctx } = context('real-data');
    ctx.plan = { ...plan, classes: [{ ...plan.classes[0], ...first }, ...classes] };
    ctx.decisions = { ...decisions(), running: new Map(ctx.plan.classes.map(row => [row.row_id, { decision: 'run' }])),
      rooms: new Map<string, Record<string, string>>([['room:r1', { room: 'Test Room 1', shared: rooms[0] }], ['room:r2', { room: 'Test Room 1', shared: rooms[1] }]]) };
    ctx.state.rooms = { 'room:r1': merged, 'room:r2': merged };
    ctx.state.classes = Object.fromEntries(ctx.plan.classes.map((row, i) => [row.row_id, `c${i}`]));
    return ctx;
  };
  const other = (code: string, extra: Partial<PlanClass> = {}): PlanClass => ({ ...plan.classes[0], row_id: `cls:${code}`, code, room_row: null, ...extra });
  it('lists a clash on the later class, the one the server refuses, once per meeting when three classes overlap (P3 #6)', () => {
    // Three classes of teacher a at one time: zz99 and yy88 each lose their meetings once, both against ab12.
    expect(runClashes(run([other('zz99'), other('yy88')]))).toEqual([
      ...saturdays('cls:zz99', 'ab12', 'teacher', ...all), ...saturdays('cls:yy88', 'ab12', 'teacher', ...all)]);
  });
  it("clips to the first class's dates too", () => {
    expect(runClashes(run([other('zz99')], ['no', 'no'], { ends_on: '2026-10-19' }))).toEqual(saturdays('cls:zz99', 'ab12', 'teacher', '2026-10-10', '2026-10-17'));
    expect(runClashes(run([other('zz99')], ['no', 'no'], { starts_on: '2026-10-20' }))).toEqual(saturdays('cls:zz99', 'ab12', 'teacher', '2026-10-24', '2026-10-31'));
  });
  it('counts a teacher with two applications (two refs, one email) as one teacher (P3 #5)', () => {
    const twin = 'app:00000000000000a2', stranger = 'app:00000000000000c1';
    const ctx = run([other('zz99', { teacher_row: twin }), other('yy88', { teacher_row: stranger, pattern: [{ day: 6, start: '10:00', minutes: 90 }] })]);
    ctx.plan = { ...ctx.plan, teachers: [...plan.teachers,
      { row_id: twin, ref: twin, email: 'Synthetic.A@Example.test', label: 'Synthetic A again', hash: 't4' },
      { row_id: stranger, ref: stranger, email: 'synthetic.c@example.test', label: 'Synthetic D', hash: 't5' }] };
    ctx.decisions = { ...ctx.decisions, teachers: new Map([...ctx.decisions.teachers!, [twin, { decision: 'load' }], [stranger, { decision: 'load' }]]) };
    expect(runClashes(ctx)).toEqual(saturdays('cls:zz99', 'ab12', 'teacher', ...all));
  });
  it('uses the sharing the server keeps for the room once the dry run has read it (P3 #1)', () => {
    const room = (flags: [string, string], server?: boolean) => {
      const ctx = run([other('zz99', { room_row: 'room:r2', teacher_row: REF.b })], flags, { room_row: 'room:r1' });
      if (server !== undefined) ctx.roomShared = new Map([[merged, server]]);
      return runClashes(ctx);
    };
    // Not read: as the admin chose, where either row marks the room shared (the first one too).
    expect(room(['no', 'no'])).toEqual(saturdays('cls:zz99', 'ab12', 'room', ...all));
    expect(room(['yes', 'no'])).toEqual([]);
    expect(room(['no', 'yes'])).toEqual([]);
    // Read: the server's flag, whatever the rows say (an existing room keeps its own; merged rows keep the first).
    expect(room(['yes', 'yes'], false)).toEqual(saturdays('cls:zz99', 'ab12', 'room', ...all));
    expect(room(['no', 'no'], true)).toEqual([]);
  });
  it('refuses room rows that would become one room with different sharing, by their row IDs (P3 #1)', () => {
    const rooms = ['r1', 'r2', 'r3', 'r4', 'r5'].map(id => ({ row_id: `room:${id}`, branch_row: null, hash: id }));
    const chosen = (...rows: Record<string, string>[]) => ({ ...decisions(), rooms: new Map(rows.map((row, i) => [`room:r${i + 1}`, row])) });
    const withRooms = { ...plan, rooms };
    // The server finds a room by its exact name: 'test room a' is another room, and a row without a name makes none.
    expect(roomSharingMismatches(withRooms, chosen({ room: 'Test Room A', shared: 'yes' }, { room: 'Test Room A', shared: 'no' },
      { room: 'test room a', shared: 'no' }, { room: 'Test Room B', shared: 'no' }, {}))).toEqual([['room:r1', 'room:r2']]);
    expect(roomSharingMismatches(withRooms, chosen({ room: 'Test Room A', shared: 'yes' }, { room: 'Test Room A', shared: 'yes' }))).toEqual([]);
    // No choice counts as 'no'.
    expect(roomSharingMismatches(withRooms, chosen({ room: 'Test Room A', shared: 'no' }, { room: 'Test Room A' }))).toEqual([]);
  });
});

describe('the apply lock between three takers (Claude 04:22 R8 P3 #2, #3)', () => {
  const setup = () => {
    const folder = mkdtempSync(join(tmpdir(), 'migration-lock-')), lock = join(folder, 'apply.lock');
    writeFileSync(lock, JSON.stringify({ pid: spawnSync(process.execPath, ['-e', '']).pid, started: '2026-09-30T00:00:00Z' }));
    return { folder, lock };
  };
  // Another taker's fresh lock names a live process (this one's parent), as a real taker's would.
  const fresh = (started: string) => JSON.stringify({ pid: process.ppid, started });
  it('puts back a fresh lock another taker made between the read and the move, and stays busy', async () => {
    const { folder, lock } = setup(), theirs = fresh('2026-09-30T00:00:01Z');
    try {
      await expect(takeLock(lock, { afterRead: async () => { rmSync(lock); writeFileSync(lock, theirs, { flag: 'wx' }); } }))
        .rejects.toMatchObject({ code: 'run_busy' });
      expect(readFileSync(lock, 'utf8')).toBe(theirs);
      expect(readdirSync(folder)).toEqual(['apply.lock']);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
  it('keeps the moved lock when a third taker made a new one meanwhile, and stays busy', async () => {
    const { folder, lock } = setup(), a = fresh('2026-09-30T00:00:01Z'), c = fresh('2026-09-30T00:00:02Z');
    try {
      await expect(takeLock(lock, {
        afterRead: async () => { rmSync(lock); writeFileSync(lock, a, { flag: 'wx' }); },   // A takes the stale lock over
        afterMove: async () => { writeFileSync(lock, c, { flag: 'wx' }); },                 // C finds no lock and makes one
      })).rejects.toMatchObject({ code: 'run_busy' });
      expect(readFileSync(lock, 'utf8')).toBe(c);
      const kept = readdirSync(folder).filter(name => name !== 'apply.lock');
      expect(kept).toHaveLength(1);
      expect(readFileSync(join(folder, kept[0]), 'utf8')).toBe(a);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
  it('releases only a lock that names this process', async () => {
    const { folder, lock } = setup();
    try {
      for (const text of [fresh('2026-09-30T00:00:01Z'), 'not json', '']) {
        writeFileSync(lock, text);
        await releaseLock(lock);
        expect(readFileSync(lock, 'utf8')).toBe(text);
      }
      writeFileSync(lock, JSON.stringify({ pid: process.pid, started: '2026-09-30T00:00:03Z' }));
      await releaseLock(lock);
      expect(readdirSync(folder)).toEqual([]);
      await releaseLock(lock);   // already gone: nothing to do
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});

describe('the health check target (Claude 03:13 R16 CLI P3 #4)', () => {
  it('reaches a listed production target on any day, while a load is refused before the day before go-live', () => {
    const production = { name: 'production', kind: 'production' as const, url: 'https://abcdefghijklmnopqrst.supabase.co', anon_key: 'synthetic-anon-key-000000', project_ref: 'abcdefghijklmnopqrst' };
    for (const day of ['2026-09-30T12:00:00Z', '2026-12-25T01:00:00Z'])
      expect(chooseTarget(true, [production], { name: 'production' }, undefined, healthWhen(new Date(day))).listed?.kind).toBe('production');
    expect(() => chooseTarget(true, [production], { name: 'production' }, undefined, { today: '2026-09-30', goLive: '2026-10-06' })).toThrow('target_not_allowed');
  });
});

describe('cutover takes go-live from the run folder (Claude 30 Sep 05:07 P3)', () => {
  it("refuses production before the day before the plan's go-live, and lets it through on that day", async () => {
    const temp = mkdtempSync(join(tmpdir(), 'migration-cutover-'));
    const places = { originals: join(temp, 'data'), realData: join(temp, 'real'), repo: join(temp, 'repo'), synthetic: [join(temp, 'synthetic')] };
    const folder = join(places.realData, 'migration', 'run-1');
    const write = (goLive: string) => {
      const text = JSON.stringify({ ...plan, go_live: goLive });
      writeFileSync(join(folder, 'load-plan.json'), text);
      writeFileSync(join(folder, 'manifest.json'), JSON.stringify({ files: [], ref_key_fingerprint: '00000000000000f1',
        load_plan_sha256: createHash('sha256').update(text).digest('hex') }));
    };
    try {
      mkdirSync(folder, { recursive: true });
      writeFileSync(join(places.realData, 'targets.json'), JSON.stringify([{ name: 'production', kind: 'production',
        url: 'https://abcdefghijklmnopqrst.supabase.co', anon_key: 'synthetic-anon-key-000000', project_ref: 'abcdefghijklmnopqrst' }]));
      const io = { out: () => undefined, err: () => undefined } as unknown as Io;
      const on = (day: string) => cutoverCommand(io, ['--run', folder, '--target', 'production'], places, new Date(`${day}T12:00:00+07:00`));
      write('2026-10-06');
      await expect(on('2026-10-04')).rejects.toMatchObject({ code: 'target_not_allowed' });
      // The day before go-live passes the window and stops at the typed project ref (no terminal in a test).
      await expect(on('2026-10-05')).rejects.toMatchObject({ code: 'terminal_required' });
      write('2026-10-20');
      await expect(on('2026-10-05')).rejects.toMatchObject({ code: 'target_not_allowed' });
      write('2026-02-30');
      await expect(on('2026-10-05')).rejects.toMatchObject({ code: 'plan_changed' });
      // A synthetic run folder never reaches a listed production target, on any day.
      const synthetic = join(places.synthetic[0], 'run-2');
      mkdirSync(synthetic, { recursive: true });
      const text = JSON.stringify(plan);
      writeFileSync(join(synthetic, 'load-plan.json'), text);
      writeFileSync(join(synthetic, 'manifest.json'), JSON.stringify({ files: [], ref_key_fingerprint: '00000000000000f1',
        load_plan_sha256: createHash('sha256').update(text).digest('hex') }));
      const error = await cutoverCommand(io, ['--run', synthetic, '--target', 'production'], places, new Date('2026-10-05T12:00:00+07:00')).catch((caught) => caught);
      expect(error).toBeInstanceOf(MigrationError);
      expect(['target_not_allowed', 'target_invalid']).toContain(error.code);
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  });
});

describe("Claude's 05:17 R4 P3 #3: code-shaped codes in the clash file", () => {
  it('shows pw12 and id101 as they are, from the dry run and from the server', async () => {
    const { ctx } = context('real-data');
    const pw = { ...plan.classes[0], row_id: 'cls:pw12', code: 'pw12', room_row: null };
    const id = { ...plan.classes[0], row_id: 'cls:id101', code: 'id101', room_row: null };
    ctx.plan = { ...plan, classes: [pw, id] };
    ctx.decisions = { ...decisions(), running: new Map([['cls:pw12', { decision: 'run' }], ['cls:id101', { decision: 'run' }]]) };
    ctx.state.classes = { 'cls:pw12': 'c1', 'cls:id101': 'c2' };
    expect(runClashes(ctx).map((clash) => clash.other_code)).toEqual(['pw12', 'pw12', 'pw12', 'pw12']);
    const run = context('real-data', { generate_class_sessions: () => ({ created: 3, skipped: 1, clash_count: 1, closed_days: 0, clashes: [
      { date: '2026-10-10', start: '10:00', type: 'teacher', other_code: 'id101' }, { date: '2026-10-17', start: '10:00', type: 'room', other_code: 'zoom 812 345 6789' }] }) });
    run.state.classes['cls:ab12'] = 'c1';
    await runStep('sessions', run.ctx);
    expect(run.ctx.clashes.map((clash) => clash.other_code)).toEqual(['id101', '?']);
  });
});

describe("Claude's 06:21 review of R8: the server's placement", () => {
  const saturdays = ['2026-10-10', '2026-10-17', '2026-10-24', '2026-10-31'];
  const run = (classes: PlanClass[]) => {
    const { ctx } = context('real-data');
    ctx.plan = { ...plan, classes };
    ctx.decisions = { ...decisions(), running: new Map(classes.map(row => [row.row_id, { decision: 'run' }])) };
    ctx.state.classes = Object.fromEntries(classes.map((row, i) => [row.row_id, `c${i}`]));
    return ctx;
  };
  const at = (code: string, start: string, minutes: number, extra: Partial<PlanClass> = {}): PlanClass =>
    ({ ...plan.classes[0], row_id: `cls:${code}`, code, room_row: null, pattern: [{ day: 6, start, minutes }], parts: { days: [6], start, minutes }, ...extra });
  it('lists only the meeting the server refuses in a chain: B meets, since A was never made', () => {
    const clashes = runClashes(run([at('ab12', '10:00', 90), at('zz99', '11:00', 60), at('yy88', '11:45', 60)]));
    expect(clashes).toEqual(saturdays.map(date => ({ row_id: 'cls:zz99', date, start: '11:00', type: 'teacher', other_code: 'ab12' })));
  });
});

describe('nologin-check: which E7 replies count as removed (Claude 09:04 P3 #2)', () => {
  it('only a reply whose removed list names the pupil', () => {
    const user = 'a0000000-0000-4000-8000-000000000001', other = 'a0000000-0000-4000-8000-000000000002';
    expect(removedBy({ ok: true, removed: [user], failed: [] }, user)).toBe(true);
    expect(removedBy({ ok: true, removed: [other, user], failed: [] }, user)).toBe(true);
    for (const reply of [{ ok: false, removed: [], failed: [{ id: user, code: 'purge_failed' }] }, { ok: true, removed: [other], failed: [] },
      { removed: user }, { removed: [user.toUpperCase()] }, { removed: null }, { ok: true }, [user], null, user])
      expect(removedBy(reply, user), JSON.stringify(reply)).toBe(false);
  });
});

describe("purge-pupil takes health's targets, with no run folder (Claude 30 Sep 19:47 privacy P2 #2; Relief's check P2 #2)", () => {
  it('reaches a listed production target on any day, after the typed ref; a listed name other than test is real', async () => {
    const temp = mkdtempSync(join(tmpdir(), 'migration-purge-'));
    const places = { originals: join(temp, 'data'), realData: join(temp, 'real'), repo: join(temp, 'repo'), synthetic: [join(temp, 'synthetic')] };
    const production = { name: 'production', kind: 'production', url: 'https://abcdefghijklmnopqrst.supabase.co', anon_key: 'synthetic-anon-key-000000', project_ref: 'abcdefghijklmnopqrst' };
    const realData = { name: 'real-data', kind: 'real-data', url: 'http://127.0.0.1:55321', anon_key: 'synthetic-anon-key-000000' };
    const listed = (...targets: object[]) => writeFileSync(join(places.realData, 'targets.json'), JSON.stringify(targets));
    const io = { out: () => undefined, err: () => undefined } as unknown as Io;
    const user = 'a0000000-0000-4000-8000-000000000001', request = ['--request', 'DR-2026-007'];
    const purge = (target: string[], at = '2026-10-01T12:00:00+07:00') => purgePupilCommand(io, ['--user', user, ...request, ...target], places, new Date(at));
    try {
      mkdirSync(places.realData, { recursive: true });
      listed(production, realData);
      // Production while it is listed (allow-production), on any day: before any load, on go-live day, a year on. It
      // stops at the typed project ref (no terminal in a test).
      for (const at of ['2026-09-01T00:00:00.000+07:00', '2026-10-06T12:00:00+07:00', '2027-10-06T23:59:59.999+07:00'])
        await expect(purge(['--target', 'production'], at), at).rejects.toMatchObject({ code: 'terminal_required' });
      // The listed real-data target stops at the credentials prompt.
      await expect(purge(['--target', 'real-data'])).rejects.toMatchObject({ code: 'terminal_required' });
      // forbid-production takes production off the list: it is then refused before any prompt, as a name never listed is.
      listed(realData);
      for (const name of ['production', 'elsewhere'])
        await expect(purge(['--target', name]), name).rejects.toMatchObject({ code: 'target_not_allowed' });
      // --target test is the TEST project of the repo-root .env (none here), never a listed target named test.
      listed(realData, { ...realData, name: 'test' });
      await expect(purge(['--target', 'test'])).rejects.toMatchObject({ code: 'target_not_allowed' });
      // A real target never takes a typed URL, and a typed URL is never a listed target.
      await expect(purge(['--target', 'real-data', '--url', 'http://127.0.0.1:54321', '--anon-key', 'synthetic-anon-key-000000']))
        .rejects.toMatchObject({ code: 'target_not_allowed' });
      await expect(purge(['--url', 'http://localhost:55321', '--anon-key', 'synthetic-anon-key-000000'])).rejects.toMatchObject({ code: 'target_not_allowed' });
      // Refused before the target and the prompt: --run (rule 30 deletes load plans after go-live), a malformed UUID or DR
      // number, and a repeated option.
      for (const args of [['--run', temp, '--user', user, ...request], ['--user', user.slice(0, -1), ...request], ['--user', user, '--request', 'DR-2026-7'],
        ['--user', user, '--user', user, ...request], ['--user', user, ...request, '--target', 'production']])
        await expect(purgePupilCommand(io, [...args, '--target', 'production'], places, new Date('2026-10-05T12:00:00+07:00')), JSON.stringify(args))
          .rejects.toMatchObject({ code: 'usage' });
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  });
});

describe("a repeated option is usage for every command (Relief's check of purge-pupil, P3)", () => {
  it('options() refuses a repeat in any form, as it refuses an unknown option, a positional or a missing value', () => {
    expect({ ...options(['--user', 'a', '--dry-run'], ['user'], ['dry-run']) }).toEqual({ user: 'a', 'dry-run': true });
    for (const args of [['--user', 'a', '--user', 'b'], ['--user', 'a', '--user', 'a'], ['--user=a', '--user', 'b'], ['--dry-run', '--dry-run'],
      ['--user', 'a', 'b'], ['--other', 'a'], ['--user']])
      expect(() => options(args, ['user'], ['dry-run']), JSON.stringify(args)).toThrow(new MigrationError('usage'));
  });
  it('every command stops at a repeated option before it reads a file or a target', async () => {
    // Stand-in places, so nothing real is read even if a command got past its options.
    const temp = mkdtempSync(join(tmpdir(), 'migration-repeat-'));
    const places = { originals: join(temp, 'data'), realData: join(temp, 'real'), repo: join(temp, 'repo'), synthetic: [join(temp, 'synthetic')] };
    const io = { out: () => undefined } as unknown as Io;
    const none = (name: string) => join(temp, 'missing', name);
    const user = 'a0000000-0000-4000-8000-000000000001';
    const projectArgs = ['--registrations', none('r.csv'), '--applications', none('a.csv'), '--feedback', none('f.csv'), '--key', none('k.txt'),
      '--root', none('root'), '--go-live', '2026-10-06', '--as-of', '2026-10-04'];
    const calls: [string, () => Promise<unknown>][] = [
      ['project', () => projectCommand(io, ['--classdb', none('c.csv'), '--classdb', none('d.csv'), ...projectArgs], places)],
      ['create-ref-key', () => createRefKeyCommand(io, ['--force', '--force'], places)],
      ['apply', () => applyCommand(io, ['--run', none('run'), '--step', 'teachers', '--step', 'rooms', '--target', 'elsewhere'], places)],
      ['apply --dry-run', () => applyCommand(io, ['--run', none('run'), '--step', 'sessions', '--dry-run', '--dry-run', '--target', 'elsewhere'], places)],
      ['verify', () => verifyCommand(io, ['--run', none('run'), '--run', none('other'), '--target', 'elsewhere'], places)],
      ['undo', () => undoCommand(io, ['--run', none('run'), '--target', 'elsewhere', '--target', 'real-data'], places)],
      ['health', () => healthCommand(io, ['--target', 'production', '--target', 'elsewhere'], places)],
      ['cutover', () => cutoverCommand(io, ['--run', none('run'), '--run', none('other'), '--target', 'elsewhere'], places)],
      ['sweep-orphans', () => sweepOrphansCommand(io, ['--url', 'http://127.0.0.1:54321', '--url', 'https://example.com', '--anon-key', 'k'], places)],
      ['sweep-classless', () => sweepClasslessCommand(io, ['--run', none('run'), '--request', 'DR-2026-001', '--request', 'DR-2026-002', '--target', 'elsewhere'], places)],
      ['purge-pupil', () => purgePupilCommand(io, ['--user', user, '--user', user, '--request', 'DR-2026-007', '--target', 'elsewhere'], places)],
      ['nologin-check', () => nologinCheckCommand(io, ['--target', 'production', '--target', 'elsewhere'], places)],
      ['synthetic-exports', () => syntheticExportsCommand(io, ['--out', none('out'), '--out', none('other')], places)],
      ['synthetic-decide', () => syntheticDecideCommand(io, ['--run', none('run'), '--run', none('other')], places)],
    ];
    try {
      const ends: [string, unknown][] = [];
      for (const [name, call] of calls) ends.push([name, await call().then(() => 'ok', (error: unknown) => (error as { code?: unknown })?.code)]);
      expect(ends).toEqual(calls.map(([name]) => [name, 'usage']));
      expect(readdirSync(temp), 'nothing was written').toEqual([]);
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  });
});

describe('nologin-check never reaches production (Claude 30 Sep 06:50)', () => {
  it('refuses a listed production target before any prompt, even on go-live day; a listed real-data target reaches the prompt', async () => {
    const temp = mkdtempSync(join(tmpdir(), 'migration-nologin-'));
    const places = { originals: join(temp, 'data'), realData: join(temp, 'real'), repo: join(temp, 'repo'), synthetic: [join(temp, 'synthetic')] };
    try {
      mkdirSync(places.realData, { recursive: true });
      writeFileSync(join(places.realData, 'targets.json'), JSON.stringify([
        { name: 'production', kind: 'production', url: 'https://abcdefghijklmnopqrst.supabase.co', anon_key: 'synthetic-anon-key-000000', project_ref: 'abcdefghijklmnopqrst' },
        { name: 'real-data', kind: 'real-data', url: 'http://127.0.0.1:55321', anon_key: 'synthetic-anon-key-000000' }]));
      const io = { out: () => undefined, err: () => undefined } as unknown as Io;
      for (const day of ['2026-10-05', '2026-10-06', '2026-12-25'])
        await expect(nologinCheckCommand(io, ['--target', 'production'], places, new Date(`${day}T12:00:00+07:00`))).rejects.toMatchObject({ code: 'target_not_allowed' });
      // No terminal in a test: the real-data target passes the target check and stops at the credentials prompt.
      await expect(nologinCheckCommand(io, ['--target', 'real-data'], places)).rejects.toMatchObject({ code: 'terminal_required' });
      // Production once (Claude 07:31): with --run, from 3 days before that run's go-live to the day before; it then stops
      // at the typed project ref (no terminal here). Any other day is refused before any prompt; --run is production's only.
      const folder = join(places.realData, 'migration', 'run-1');
      mkdirSync(folder, { recursive: true });
      const text = JSON.stringify({ ...plan, go_live: '2026-10-06' });
      writeFileSync(join(folder, 'load-plan.json'), text);
      writeFileSync(join(folder, 'manifest.json'), JSON.stringify({ files: [], ref_key_fingerprint: '00000000000000f1',
        load_plan_sha256: createHash('sha256').update(text).digest('hex') }));
      const on = (day: string, target = 'production') => nologinCheckCommand(io, ['--target', target, '--run', folder], places, new Date(`${day}T12:00:00+07:00`));
      for (const day of ['2026-10-03', '2026-10-04', '2026-10-05']) await expect(on(day)).rejects.toMatchObject({ code: 'terminal_required' });
      for (const day of ['2026-10-02', '2026-10-06', '2026-10-07']) await expect(on(day)).rejects.toMatchObject({ code: 'target_not_allowed' });
      // The Bangkok edges (Claude 08:56 gate P3): the window opens at Saturday 00:00 and closes at Tuesday 00:00, Bangkok
      // time, so a UTC date or another offset fails here.
      const at = (instant: string) => nologinCheckCommand(io, ['--target', 'production', '--run', folder], places, new Date(instant));
      for (const instant of ['2026-10-03T00:00:00.000+07:00', '2026-10-05T23:59:59.999+07:00'])
        await expect(at(instant), instant).rejects.toMatchObject({ code: 'terminal_required' });
      for (const instant of ['2026-10-02T23:59:59.999+07:00', '2026-10-06T00:00:00.000+07:00'])
        await expect(at(instant), instant).rejects.toMatchObject({ code: 'target_not_allowed' });
      await expect(on('2026-10-03', 'real-data')).rejects.toMatchObject({ code: 'usage' });
      await expect(nologinCheckCommand(io, ['--url', 'http://127.0.0.1:54321', '--anon-key', 'synthetic-anon-key-000000', '--run', folder], places))
        .rejects.toMatchObject({ code: 'usage' });
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  });
});

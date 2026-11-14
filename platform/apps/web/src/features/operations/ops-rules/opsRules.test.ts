import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  MOVE_BLOCKS, OPS_REFUSALS, BATCH_CONFIRM_MAX, callOps, changedFields, feedArgs, historyWord, moveArgs, moveNext,
  readAuditFeed, readBatchResult, readListsToConfirm, readMoveCheck, readMoveResult, readSessionHistory, readyToConfirm,
  refusedByReason, unlockReasonProblem, type OpsRpc,
} from './opsRules';

const sql = readFileSync(new URL('../../../../../../supabase/migrations/20261114110000_ops_rules.sql', import.meta.url), 'utf8');

describe('the reasons match the server', () => {
  it('every hint the P11 migration raises has its own reason (none falls to "other")', () => {
    const hints = new Set([...sql.matchAll(/hint='([a-z-]+)'/g)].map(m => m[1]));
    expect(hints.size).toBeGreaterThan(10);
    for (const hint of hints) expect(OPS_REFUSALS).toContain(hint);
  });
  it('every batch reason lock_sessions writes has its own reason', () => {
    const why = new Set([...sql.matchAll(/why:='([a-z-]+)'/g)].map(m => m[1]));
    expect([...why].sort()).toEqual(['cancelled', 'no-report', 'not-ended', 'not-found', 'report-open']);
    for (const reason of why) expect(OPS_REFUSALS).toContain(reason);
  });
  it('the move blocks are listed in the order the server finds them (the first one is the one refused)', () => {
    const found = [...sql.matchAll(/v_blocked:=array_append\(v_blocked,'([a-z-]+)'\)/g)].map(m => m[1]);
    expect(found).toEqual([...MOVE_BLOCKS]);
  });
  it('a list closed in a batch can refuse with any lock_attendance reason', () => {
    for (const reason of ['no-access', 'no-report', 'report-sent', 'unmarked', 'session-locked', 'pay-locked']) expect(OPS_REFUSALS).toContain(reason);
  });
});

describe('batch lock and batch attendance confirm', () => {
  const lockAnswer = {
    locked: 1, already: 1, refused: 2,
    items: [
      { session_id: 's1', outcome: 'locked', reason: null },
      { session_id: 's2', outcome: 'already-locked', reason: null },
      { session_id: 's3', outcome: 'refused', reason: 'not-ended' },
      { session_id: 's4', outcome: 'refused', reason: 'not-ended' },
    ],
  };
  it('reads a lock answer: one outcome per meeting', () => {
    expect(readBatchResult(lockAnswer, 'sessions')).toEqual({
      locked: 1, already: 1, refused: 2, pupils: null,
      items: [
        { sessionId: 's1', outcome: 'locked', reason: null, pupils: null },
        { sessionId: 's2', outcome: 'already-locked', reason: null, pupils: null },
        { sessionId: 's3', outcome: 'refused', reason: 'not-ended', pupils: null },
        { sessionId: 's4', outcome: 'refused', reason: 'not-ended', pupils: null },
      ],
    });
  });
  it('reads a confirm answer with the pupils counted on newly closed lists only', () => {
    const answer = { locked: 2, already: 1, refused: 1, pupils: 9, items: [
      { session_id: 'a', outcome: 'locked', reason: null, pupils: 5 },
      { session_id: 'b', outcome: 'locked', reason: null, pupils: 4 },
      { session_id: 'c', outcome: 'already-locked', reason: null, pupils: 6 },
      { session_id: 'd', outcome: 'refused', reason: 'unmarked', pupils: 0 },
    ] };
    const read = readBatchResult(answer, 'attendance');
    expect(read?.pupils).toBe(9);
    expect(read?.items.map(i => [i.outcome, i.reason, i.pupils])).toEqual([['locked', null, 5], ['locked', null, 4], ['already-locked', null, 6], ['refused', 'unmarked', 0]]);
  });
  it('a new server reason reads as "other", never blank', () => {
    const answer = { locked: 0, already: 0, refused: 1, items: [{ session_id: 's', outcome: 'refused', reason: 'brand-new' }] };
    expect(readBatchResult(answer, 'sessions')?.items[0].reason).toBe('other');
  });
  it('never shows a half-read answer', () => {
    const bad: unknown[] = [
      null, [], { ...lockAnswer, locked: 2 }, { ...lockAnswer, refused: -1 },
      { ...lockAnswer, items: [...lockAnswer.items, lockAnswer.items[0]] },
      { ...lockAnswer, items: lockAnswer.items.map(i => i.outcome === 'refused' ? { ...i, reason: null } : i) },
      { ...lockAnswer, items: lockAnswer.items.map(i => i.outcome === 'locked' ? { ...i, reason: 'cancelled' } : i) },
      { ...lockAnswer, items: lockAnswer.items.map(i => ({ ...i, outcome: 'maybe' })) },
      { ...lockAnswer, pupils: 3 },
    ];
    for (const value of bad) expect(readBatchResult(value, 'sessions')).toBeNull();
    expect(readBatchResult(lockAnswer, 'attendance')).toBeNull();
    expect(readBatchResult({ locked: 1, already: 0, refused: 0, pupils: 7, items: [{ session_id: 'a', outcome: 'locked', reason: null, pupils: 5 }] }, 'attendance')).toBeNull();
  });
  it('groups the refused meetings by reason, biggest group first', () => {
    const answer = { locked: 0, already: 0, refused: 3, items: [
      { session_id: 'x', outcome: 'refused', reason: 'no-report' },
      { session_id: 'y', outcome: 'refused', reason: 'not-ended' },
      { session_id: 'z', outcome: 'refused', reason: 'not-ended' },
    ] };
    expect(refusedByReason(readBatchResult(answer, 'sessions')!)).toEqual([
      { reason: 'not-ended', sessionIds: ['y', 'z'] },
      { reason: 'no-report', sessionIds: ['x'] },
    ]);
  });
});

describe('the teacher\'s lists still to close', () => {
  const row = (id: string, unmarked: number) => ({ session_id: id, log_id: `log-${id}`, class_name: 'Python A', starts_at: '2026-11-14T09:00:00+07:00',
    on_list: 6, marked: 6 - unmarked, unmarked, ready: unmarked === 0 });
  it('reads the lists and sends only the ready ones, at most 20', () => {
    const lists = readListsToConfirm([row('a', 0), row('b', 2), ...Array.from({ length: 25 }, (_, i) => row(`r${i}`, 0))]);
    expect(lists?.[1]).toEqual({ sessionId: 'b', logId: 'log-b', className: 'Python A', startsAt: '2026-11-14T09:00:00+07:00', onList: 6, marked: 4, unmarked: 2, ready: false });
    const batch = readyToConfirm(lists!);
    expect(batch).toHaveLength(BATCH_CONFIRM_MAX);
    expect(batch).not.toContain('b');
    expect(batch[0]).toBe('a');
  });
  it('an empty list reads as nothing to close', () => {
    expect(readListsToConfirm([])).toEqual([]);
  });
  it('counts that do not add up are not shown', () => {
    expect(readListsToConfirm([{ ...row('a', 1), marked: 6 }])).toBeNull();
    expect(readListsToConfirm([{ ...row('a', 1), ready: true }])).toBeNull();
    expect(readListsToConfirm([{ ...row('a', 0), starts_at: 'soon' }])).toBeNull();
    expect(readListsToConfirm({})).toBeNull();
  });
});

describe('moving a meeting', () => {
  const base = {
    ok: true, needs_ack: false, blocked: [], clashes: [], free_rooms: [], warnings: [],
    to: { starts_at: '2026-11-20T14:00:00+07:00', ends_at: '2026-11-20T15:30:00+07:00', room_id: 'room-1' },
    session: { id: 'm1', class_id: 'c1', class_name: 'Python A', starts_at: '2026-11-19T14:00:00+07:00', ends_at: '2026-11-19T15:30:00+07:00', room_id: 'room-1', teacher_id: 't1' },
  };
  const roomClash = { kind: 'room', session_id: 'm9', class_id: 'c9', class_name: 'Scratch B', starts_at: '2026-11-20T14:00:00+07:00',
    ends_at: '2026-11-20T15:00:00+07:00', room_name: 'Room 1', teacher_name: 'Teacher B' };
  const teacherClash = { ...roomClash, kind: 'teacher', session_id: 'm8', room_name: null };
  const free = { id: 'room-2', name: 'Room 2', branch: 'Pinklao', capacity: 8 };
  const travel = { row: 0, reason: 'travel', session_id: 'm7', branch: 'pinklao', other_branch: 'bangna', starts_at: '2026-11-20T12:00:00+07:00',
    ends_at: '2026-11-20T13:30:00+07:00', gap_minutes: 30.0 };

  it('a clear move is ready, keeping the meeting length', () => {
    const check = readMoveCheck(base)!;
    expect(check.to).toEqual({ startsAt: '2026-11-20T14:00:00+07:00', endsAt: '2026-11-20T15:30:00+07:00', roomId: 'room-1' });
    expect(moveNext(check)).toEqual({ step: 'ready' });
  });
  it('a room clash offers the free rooms in the same branch', () => {
    const check = readMoveCheck({ ...base, ok: false, clashes: [roomClash], free_rooms: [free] })!;
    expect(check.clashes[0]).toEqual({ kind: 'room', sessionId: 'm9', className: 'Scratch B', startsAt: roomClash.starts_at, endsAt: roomClash.ends_at, roomName: 'Room 1', teacherName: 'Teacher B' });
    expect(moveNext(check)).toEqual({ step: 'pickRoom', freeRooms: [{ id: 'room-2', name: 'Room 2', branch: 'Pinklao', capacity: 8 }] });
  });
  it('the room comes first when both the room and the teacher clash (as the server refuses)', () => {
    expect(moveNext(readMoveCheck({ ...base, ok: false, clashes: [roomClash, teacherClash] })!).step).toBe('pickRoom');
  });
  it('a teacher clash alone asks for another time', () => {
    expect(moveNext(readMoveCheck({ ...base, ok: false, clashes: [teacherClash] })!)).toEqual({ step: 'pickTime' });
  });
  it('a block wins over clashes, and the first block is the one named', () => {
    const check = readMoveCheck({ ...base, ok: false, blocked: ['report-sent', 'cutover'], clashes: [roomClash] })!;
    expect(moveNext(check)).toEqual({ step: 'blocked', reason: 'report-sent' });
  });
  it('travel warnings need a tick; an unknown branch warns too', () => {
    const check = readMoveCheck({ ...base, needs_ack: true, warnings: [travel, { row: 0, reason: 'branch-unknown' }] })!;
    expect(check.warnings).toEqual([
      { kind: 'travel', sessionId: 'm7', branch: 'pinklao', otherBranch: 'bangna', startsAt: travel.starts_at, endsAt: travel.ends_at, gapMinutes: 30 },
      { kind: 'branchUnknown', sessionId: null },
    ]);
    expect(moveNext(check).step).toBe('confirmTravel');
  });
  it('never shows a check whose parts disagree or cannot be read', () => {
    const bad: unknown[] = [
      null, { ...base, ok: false }, { ...base, clashes: [roomClash] }, { ...base, needs_ack: true },
      { ...base, warnings: [travel] }, { ...base, blocked: [1] }, { ...base, clashes: [{ ...roomClash, kind: 'class' }], ok: false },
      { ...base, free_rooms: [{ ...free, capacity: -1 }] }, { ...base, to: { ...base.to, starts_at: 'later' } },
      { ...base, session: { ...base.session, teacher_id: null } }, { ...base, warnings: [{ ...travel, gap_minutes: 'half an hour' }], needs_ack: true },
    ];
    for (const value of bad) expect(readMoveCheck(value)).toBeNull();
  });
  it('builds the move arguments: no room keeps the room, a blank reason is sent as none', () => {
    expect(moveArgs({ requestId: 'r1', sessionId: 'm1', startsAt: '2026-11-20T14:00:00+07:00', acknowledged: false, reason: '   ' }))
      .toEqual({ p_request: 'r1', p_session: 'm1', p_starts_at: '2026-11-20T14:00:00+07:00', p_room: null, p_acknowledge: false, p_reason: null });
    expect(moveArgs({ requestId: 'r1', sessionId: 'm1', startsAt: 'x', roomId: 'room-2', acknowledged: true, reason: ' Room 1 leak ' }).p_reason).toBe('Room 1 leak');
  });
  it('reads the move answer, including a replay of the same request', () => {
    const answer = { session_id: 'm1', starts_at: base.to.starts_at, ends_at: base.to.ends_at, room_id: null, replay: true };
    expect(readMoveResult(answer)).toEqual({ sessionId: 'm1', startsAt: base.to.starts_at, endsAt: base.to.ends_at, roomId: null, replay: true });
    expect(readMoveResult({ ...answer, replay: 'yes' })).toBeNull();
  });
  it('an unlock reason follows the server rule: 3 to 500 letters after trimming', () => {
    expect(unlockReasonProblem('  ab ')).toBe('reason-missing');
    expect(unlockReasonProblem('Wrong date')).toBeNull();
    expect(unlockReasonProblem('x'.repeat(501))).toBe('reason-missing');
  });
});

describe('who changed what', () => {
  const line = { id: 41, at: '2026-11-14T10:00:00.123456+07:00', actor_name: 'Admin A', action: 'session.rescheduled', entity: 'sessions',
    from: '2026-11-19T14:00:00+07:00', to: '2026-11-20T14:00:00+07:00', reason: 'Room repair', student_id: null, student_name: null };
  it('names each line: a named action first, a plain row change by its table', () => {
    expect(historyWord('session.rescheduled', 'sessions')).toBe('rescheduled');
    expect(historyWord('session.locked', 'sessions')).toBe('locked');
    expect(historyWord('attendance.locked', 'teaching_logs')).toBe('listClosed');
    expect(historyWord('update', 'attendance')).toBe('markChanged');
    expect(historyWord('insert', 'sessions')).toBe('booked');
    expect(historyWord('update', 'teaching_logs')).toBe('reportChanged');
    expect(historyWord('session.something_new', 'sessions')).toBe('other');
    expect(historyWord('constructor', 'sessions')).toBe('other');
  });
  it('every named action the database writes on meetings, reports and marks has its own word', () => {
    for (const action of ['session.rescheduled', 'session.room_changed', 'session.moved', 'session.edited', 'session.cancelled', 'session.type_changed',
      'session.locked', 'session.unlocked', 'session.pay_courses_changed', 'attendance.locked', 'attendance.changed',
      'teaching_log.pay_recalculated', 'teaching_log.mixed_pay_allocated']) expect(historyWord(action, 'sessions')).not.toBe('other');
    expect(historyWord('sessions.highest_overlap_case', 'sessions')).toBe('highestPay');
    expect(historyWord('sessions.separate_groups_converted', 'sessions')).toBe('groupsConverted');
  });
  it('no migration writes a named meeting, report or mark line that the history would call "other"', () => {
    const dir = new URL('../../../../../../supabase/migrations/', import.meta.url);
    const written = new Set<string>();
    for (const file of readdirSync(dir).filter(f => f.endsWith('.sql'))) {
      const text = readFileSync(new URL(file, dir), 'utf8');
      for (const m of text.matchAll(/'([a-z_]+\.[a-z_]+)'\s*,\s*'(sessions|teaching_logs|attendance)'/g)) written.add(m[1]);
    }
    expect(written.size).toBeGreaterThan(10);
    expect([...written].filter(action => historyWord(action, 'sessions') === 'other')).toEqual([]);
  });
  it('reads one meeting\'s history in the order sent', () => {
    const mark = { ...line, id: 40, at: '2026-11-14T09:00:00+07:00', actor_name: null, action: 'attendance.changed', entity: 'attendance',
      from: 'absent', to: 'present', reason: 'Came late', student_id: 'p1', student_name: 'Pupil One' };
    const lines = readSessionHistory([line, mark])!;
    expect(lines.map(l => [l.id, l.word, l.studentName])).toEqual([[41, 'rescheduled', null], [40, 'markChangedByAdmin', 'Pupil One']]);
    expect(lines[0]).toMatchObject({ actorName: 'Admin A', from: line.from, to: line.to, reason: 'Room repair' });
  });
  it('never shows a history line it cannot read', () => {
    for (const bad of [[{ ...line, id: '41' }], [{ ...line, at: 'today' }], [{ ...line, action: '' }], [line, line], [{ ...line, reason: 3 }], {}]) {
      expect(readSessionHistory(bad)).toBeNull();
    }
  });
  it('says which meeting fields a plain change touched', () => {
    expect(changedFields({ status: 'scheduled', room_id: 'r1', starts_at: 'a' }, { status: 'scheduled', room_id: 'r2', starts_at: 'a' })).toEqual(['room_id']);
    expect(changedFields({ status: 'scheduled' }, { status: 'cancelled', kind: 'group' })).toEqual(['status', 'kind']);
    expect(changedFields('2026-11-19', '2026-11-20')).toEqual([]);
    expect(changedFields(null, { status: 'scheduled' })).toEqual([]);
  });
  it('reads the admin feed page by page: ids go down, the next page starts after the last id', () => {
    const item = (id: number) => ({ ...line, id, entity_id: 'm1', session_id: 'm1', class_name: 'Python A' });
    const page = readAuditFeed({ items: [item(9), item(7)], next_before: 7 })!;
    expect(page.items.map(i => [i.id, i.word, i.className])).toEqual([[9, 'rescheduled', 'Python A'], [7, 'rescheduled', 'Python A']]);
    expect(page.nextBefore).toBe(7);
    expect(feedArgs(page.nextBefore)).toEqual({ p_limit: 50, p_before: 7 });
    expect(readAuditFeed({ items: [], next_before: null })).toEqual({ items: [], nextBefore: null });
    expect(readAuditFeed({ items: [item(7), item(9)], next_before: null })).toBeNull();
    expect(readAuditFeed({ items: [item(9), item(7)], next_before: 9 })).toBeNull();
    expect(readAuditFeed({ items: [], next_before: 3 })).toBeNull();
    expect(readAuditFeed({ items: [{ ...item(9), entity_id: '' }], next_before: null })).toBeNull();
  });
});

describe('what a P11 call hears back', () => {
  const args = { p_sessions: ['s1', 's2'] };
  const rpc = (answer: { data?: unknown; error?: unknown } | Error): OpsRpc => async (name, sent) => {
    expect(name).toBe('lock_sessions');
    expect(sent).toEqual(args);
    if (answer instanceof Error) throw answer;
    return { data: answer.data ?? null, error: answer.error ?? null };
  };
  it('done: the answer comes back as sent', async () => {
    expect(await callOps(rpc({ data: { locked: 0 } }), 'lock_sessions', args)).toEqual({ state: 'done', data: { locked: 0 } });
  });
  it('a refusal names its reason from the server hint', async () => {
    for (const reason of OPS_REFUSALS) {
      if (reason === 'other') continue;
      expect(await callOps(rpc({ error: { code: '23P01', message: 'x', hint: reason } }), 'lock_sessions', args)).toEqual({ state: 'refused', reason });
    }
  });
  it('a refusal with no hint we know is "other"', async () => {
    for (const hint of [undefined, '', 'constructor', 'teacher-overlap']) {
      expect(await callOps(rpc({ error: { code: '42501', message: 'x', hint } }), 'lock_sessions', args)).toEqual({ state: 'refused', reason: 'other' });
    }
  });
  it('a lost reply is unsure, and sending the same call again is safe', async () => {
    expect(await callOps(rpc(new Error('network down')), 'lock_sessions', args)).toEqual({ state: 'failed', uncertain: true });
    expect(await callOps(rpc({ error: { code: '08006', message: 'connection failure' } }), 'lock_sessions', args)).toEqual({ state: 'failed', uncertain: true });
    expect(await callOps(rpc({ error: { message: 'Failed to fetch' } }), 'lock_sessions', args)).toEqual({ state: 'failed', uncertain: true });
  });
});

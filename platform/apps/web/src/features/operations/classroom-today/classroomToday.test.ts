import { describe, expect, it } from 'vitest';
import {
  adminChange, callClassroom, canMark, countsAsPresent, lockBlocker, readClassroomToday, readLessonSteps, starsWordsKey, stepFor, tally, tapStars,
  ATTENDANCE_MARKS, CLASSROOM_REFUSALS, type ClassroomRpc, type ClassroomToday,
} from './classroomToday';

// T2 P7 Classroom Today, rules only (GPT). The server is migration 20261114020000_classroom_today.sql;
// classroom_today(p_session) answers the object below. No screen here.
const reply = {
  session_id: 'meeting', log_id: 'report', own: true, log_status: 'draft', locked: false, guests: 1,
  pupils: [
    { student_id: 'p1', display_name: 'Synthetic pupil A', username: 'synthetic.a', visitor: false, status: 'present', stars: { 'hw-1': 3 } },
    { student_id: 'p2', display_name: 'Synthetic pupil B', username: null, visitor: false, status: 'late', stars: {} },
    { student_id: 'p3', display_name: 'Synthetic pupil C', username: 'synthetic.c', visitor: false, status: null, stars: {} },
    { student_id: 'v1', display_name: 'Synthetic visitor', username: 'synthetic.v', visitor: true, status: 'excused', stars: { 'hw-1': 1 } },
  ],
};
const today = readClassroomToday(reply)!;

describe('reading the class list for today', () => {
  it('reads every pupil once, with their mark, stars and whether they are a make-up visitor', () => {
    expect(today).toEqual({
      sessionId: 'meeting', logId: 'report', own: true, logStatus: 'draft', locked: false, guests: 1,
      pupils: [
        { studentId: 'p1', name: 'Synthetic pupil A', username: 'synthetic.a', visitor: false, mark: 'present', stars: { 'hw-1': 3 } },
        { studentId: 'p2', name: 'Synthetic pupil B', username: null, visitor: false, mark: 'late', stars: {} },
        { studentId: 'p3', name: 'Synthetic pupil C', username: 'synthetic.c', visitor: false, mark: null, stars: {} },
        { studentId: 'v1', name: 'Synthetic visitor', username: 'synthetic.v', visitor: true, mark: 'excused', stars: { 'hw-1': 1 } },
      ],
    } satisfies ClassroomToday);
  });
  it('a pupil listed twice (two roles, or a member who is also sent as a visitor) shows once, as a member', () => {
    const twice = readClassroomToday({ ...reply, pupils: [reply.pupils[3], { ...reply.pupils[3], visitor: false }, reply.pupils[0], reply.pupils[0]] })!;
    expect(twice.pupils.map(p => [p.studentId, p.visitor])).toEqual([['v1', false], ['p1', false]]);
  });
  it('no report yet: nobody is marked and nothing is locked', () => {
    const fresh = readClassroomToday({ ...reply, log_id: null, log_status: null, guests: 0, pupils: reply.pupils.map(p => ({ ...p, status: null })) })!;
    expect(fresh.logId).toBeNull();
    expect(tally(fresh)).toEqual({ onList: 4, marked: 0, unmarked: 4, present: 0, total: 4 });
  });
  it('an answer it cannot read is refused, never shown half-read', () => {
    expect(readClassroomToday(null)).toBeNull();
    expect(readClassroomToday({ ...reply, pupils: 'many' })).toBeNull();
    expect(readClassroomToday({ ...reply, session_id: '' })).toBeNull();
    expect(readClassroomToday({ ...reply, pupils: [{ ...reply.pupils[0], status: 'sick' }] })).toBeNull();
    expect(readClassroomToday({ ...reply, pupils: [{ ...reply.pupils[0], stars: { 'hw-1': 4 } }] })).toBeNull();
    expect(readClassroomToday({ ...reply, pupils: [{ ...reply.pupils[0], stars: { 'hw-1': 0 } }] })).toBeNull();
    expect(readClassroomToday({ ...reply, guests: -1 })).toBeNull();
  });
});

describe('the four marks', () => {
  it('are Present, Late, Absent and Excused, in that order (the P7 mock)', () => {
    expect([...ATTENDANCE_MARKS]).toEqual(['present', 'late', 'absent', 'excused']);
  });
  it('late counts as here; absent and excused do not', () => {
    expect(ATTENDANCE_MARKS.map(countsAsPresent)).toEqual([true, true, false, false]);
  });
  it('the count: here = present + late + guests; on the list = every pupil once + guests', () => {
    expect(tally(today)).toEqual({ onList: 4, marked: 3, unmarked: 1, present: 3, total: 5 });
  });
});

describe('one tap, then lock', () => {
  it('marks can be tapped on an open draft, a sent-back report, or before the first tap', () => {
    expect(canMark(today)).toBe(true);
    expect(canMark({ ...today, logStatus: 'rejected' })).toBe(true);
    expect(canMark({ ...today, logId: null, logStatus: null })).toBe(true);
  });
  it('no taps once the list is locked or the report is sent', () => {
    expect(canMark({ ...today, locked: true })).toBe(false);
    for (const logStatus of ['submitted', 'approved', 'imported'] as const) expect(canMark({ ...today, logStatus })).toBe(false);
  });
  it('another teacher\'s report is shown, never tapped', () => {
    expect(canMark({ ...today, own: false })).toBe(false);
  });
  it('lock needs your own report with every pupil marked', () => {
    expect(lockBlocker(today)).toBe('unmarked');
    const allMarked = { ...today, pupils: today.pupils.map(p => ({ ...p, mark: p.mark ?? 'absent' as const })) };
    expect(lockBlocker(allMarked)).toBeNull();
    expect(lockBlocker({ ...allMarked, locked: true })).toBe('locked');
    expect(lockBlocker({ ...allMarked, logId: null, logStatus: null })).toBe('noReport');
    expect(lockBlocker({ ...allMarked, own: false })).toBe('noReport');
    expect(lockBlocker({ ...allMarked, logStatus: 'submitted' })).toBe('locked');
  });
});

describe('an admin changes a mark after the lock', () => {
  it('any change while the report is not yet approved', () => {
    for (const status of ['draft', 'rejected', 'submitted'] as const) expect(adminChange(status, 'present', 'absent')).toBe('ok');
    expect(adminChange('submitted', null, 'late')).toBe('ok');
  });
  it('the same mark is no change', () => {
    expect(adminChange('draft', 'late', 'late')).toBe('same');
  });
  it('an approved or imported report keeps its here-count, because pay was worked out from it', () => {
    for (const status of ['approved', 'imported'] as const) {
      expect(adminChange(status, 'present', 'late')).toBe('ok');
      expect(adminChange(status, 'absent', 'excused')).toBe('ok');
      expect(adminChange(status, 'present', 'absent')).toBe('paidCount');
      expect(adminChange(status, 'excused', 'late')).toBe('paidCount');
      expect(adminChange(status, null, 'present')).toBe('paidCount');
      expect(adminChange(status, null, 'absent')).toBe('ok');
    }
  });
});

describe('homework stars (3 per pupil per task)', () => {
  it('tapping a star sets that many; tapping the same star again clears it to not graded', () => {
    expect(tapStars(undefined, 2)).toBe(2);
    expect(tapStars(2, 3)).toBe(3);
    expect(tapStars(3, 1)).toBe(1);
    expect(tapStars(2, 2)).toBeNull();
  });
  it('each level has its own words: none = not graded, 1 keep practising, 2 good, 3 mastery', () => {
    expect(([undefined, null, 1, 2, 3] as const).map(s => starsWordsKey(s))).toEqual(['notGraded', 'notGraded', 'keepGoing', 'good', 'mastery']);
  });
});

describe('the live step (pupil_lesson_steps, agreed with Claude 14 Nov)', () => {
  const rows = [
    { student_id: 'p1', lesson_id: 'l-1', step: 3, steps: 6, updated_at: '2026-11-14T02:00:00Z' },
    { student_id: 'v1', lesson_id: 'l-2', step: 0, steps: 0, updated_at: '2026-11-14T01:00:00Z' },
  ];
  it('each pupil with a row shows their lesson step; a pupil with no row has not started', () => {
    const steps = readLessonSteps(rows)!;
    expect(stepFor(steps, 'p1')).toEqual({ kind: 'step', lessonId: 'l-1', step: 3, steps: 6 });
    expect(stepFor(steps, 'v1')).toEqual({ kind: 'noSteps', lessonId: 'l-2' });
    expect(stepFor(steps, 'p3')).toEqual({ kind: 'notStarted' });
  });
  it('a pupil sent twice keeps the most recently touched lesson', () => {
    const steps = readLessonSteps([...rows, { ...rows[0], lesson_id: 'l-old', step: 1, updated_at: '2026-11-13T02:00:00Z' }])!;
    expect(stepFor(steps, 'p1')).toEqual({ kind: 'step', lessonId: 'l-1', step: 3, steps: 6 });
  });
  it('rows it cannot read are refused whole, never shown half-read', () => {
    expect(readLessonSteps(null)).toBeNull();
    expect(readLessonSteps([{ ...rows[0], step: -1 }])).toBeNull();
    expect(readLessonSteps([{ ...rows[0], step: 7 }])).toBeNull();
    expect(readLessonSteps([{ ...rows[0], steps: 1.5 }])).toBeNull();
    expect(readLessonSteps([{ ...rows[0], student_id: '' }])).toBeNull();
    expect(readLessonSteps([{ ...rows[0], updated_at: 'yesterday' }])).toBeNull();
  });
  it('no rows = nobody has started', () => {
    expect(stepFor(readLessonSteps([])!, 'p1')).toEqual({ kind: 'notStarted' });
  });
  it('asks the server for one meeting and reads the rows it sends back', async () => {
    const calls: unknown[] = [];
    const rpc: ClassroomRpc = async (name, args) => { calls.push([name, args]); return { data: rows, error: null }; };
    const reply = await callClassroom(rpc, 'pupil_lesson_steps', { p_session: 'meeting' });
    expect(calls).toEqual([['pupil_lesson_steps', { p_session: 'meeting' }]]);
    expect(reply.state === 'done' ? stepFor(readLessonSteps(reply.data)!, 'p1') : reply).toEqual({ kind: 'step', lessonId: 'l-1', step: 3, steps: 6 });
  });
});

describe('what a tap hears back', () => {
  const rpc = (answer: { data?: unknown; error?: unknown } | Error): ClassroomRpc => async (name, args) => {
    expect(name).toBe('mark_attendance');
    expect(args).toEqual({ p_session: 'meeting', p_student: 'p3', p_status: 'absent' });
    if (answer instanceof Error) throw answer;
    return { data: answer.data ?? null, error: answer.error ?? null };
  };
  const args = { p_session: 'meeting', p_student: 'p3', p_status: 'absent' };
  it('saved: the report row comes back', async () => {
    expect(await callClassroom(rpc({ data: { id: 'report', present: 3, total: 5 } }), 'mark_attendance', args)).toEqual({ state: 'done', data: { id: 'report', present: 3, total: 5 } });
  });
  it('a refusal names its reason from the server hint, so the screen shows the fix', async () => {
    for (const reason of CLASSROOM_REFUSALS) {
      if (reason === 'other') continue;
      expect(await callClassroom(rpc({ error: { code: '22023', message: 'x', hint: reason } }), 'mark_attendance', args)).toEqual({ state: 'refused', reason });
    }
  });
  it('a refusal with no hint we know is "other", never blank', async () => {
    for (const hint of [undefined, '', 'constructor', 'teacher-overlap']) {
      expect(await callClassroom(rpc({ error: { code: '42501', message: 'x', hint } }), 'mark_attendance', args)).toEqual({ state: 'refused', reason: 'other' });
    }
  });
  it('a lost reply is unsure: tapping again is safe, a mark is set, never added', async () => {
    expect(await callClassroom(rpc(new Error('network down')), 'mark_attendance', args)).toEqual({ state: 'failed', uncertain: true });
    expect(await callClassroom(rpc({ error: { code: '08006', message: 'connection failure' } }), 'mark_attendance', args)).toEqual({ state: 'failed', uncertain: true });
    expect(await callClassroom(rpc({ error: { message: 'Failed to fetch' } }), 'mark_attendance', args)).toEqual({ state: 'failed', uncertain: true });
  });
});

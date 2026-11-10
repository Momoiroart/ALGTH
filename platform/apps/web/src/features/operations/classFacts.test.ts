import { describe, expect, it } from 'vitest';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';
import {
  addPupilWithoutLogin, branchesOf, classLabel, dateRange, isAlgonova, matchesClass, newPersonRef, NO_FILTER, opsSettingsRows, payLocksShown, pupilChoice, shortRef, teacherOptionText, freezeConfirmText, freezeFailureText, sessionTeacherOptions, describedByFor,
  teacherIncomeShown, weeklyText,
} from './classFacts';
import { friendlyError } from './useOps';

// R9 (MIGRATION_PLAN 7.6): the admin class screen's facts, the browser-only class search and the friendly errors.
describe('class facts', () => {
  it('writes a K4 weekly pattern as days and times in either language, and skips malformed slots', () => {
    const pattern = [{ day: 6, start: '10:00', minutes: 90 }, { day: 7, start: '09:30', minutes: 60, room_id: 'r1' }];
    expect(weeklyText(pattern, 'en')).toBe('Sat 10:00–11:30, Sun 09:30–10:30');
    expect(weeklyText(pattern, 'th')).toBe('ส. 10:00–11:30, อา. 09:30–10:30');
    expect(weeklyText([{ day: 8, start: '10:00', minutes: 90 }, { day: 1, start: '9:00', minutes: 60 }, { day: 2, start: '17:00', minutes: 0 }], 'en')).toBe('');
    expect(weeklyText(null, 'en')).toBe('');
  });
  it('writes the class dates, open-ended or not', () => {
    expect(dateRange('2026-10-03', '2026-12-20', 'en', 'from')).toBe('3 Oct 2026 – 20 Dec 2026');
    expect(dateRange('2026-10-03', null, 'en', 'from')).toBe('from 3 Oct 2026');
    expect(dateRange(null, null, 'en', 'from')).toBe('');
    expect(dateRange('03/10/2026', null, 'en', 'from')).toBe('');
    expect(dateRange('2026-10-03', null, 'th', 'ตั้งแต่')).toMatch(/^ตั้งแต่ 3 /);
  });
  it('labels a class by its code first and knows an Algonova class', () => {
    expect(classLabel({ code: 'ab123', name: 'Python Start Sat' })).toBe('ab123 · Python Start Sat');
    expect(classLabel({ code: null, name: 'Demo Class A' })).toBe('Demo Class A');
    expect(isAlgonova({ learning_platform: 'algonova' })).toBe(true);
    expect(isAlgonova({ learning_platform: 'ours' })).toBe(false);
    expect(isAlgonova({})).toBe(false);
  });
  it('searches code, name and branch in the browser, word by word, with branch and platform filters', () => {
    const classes = [
      { code: 'ab123', name: 'Python Start Sat', branch: 'Samyan', learning_platform: 'algonova' },
      { code: 'cd45', name: 'Game Design', branch: 'Pinklao', learning_platform: 'algonova' },
      { code: null, name: 'Luau Lab ห้อง 2', branch: '', learning_platform: 'ours' },
      { name: 'Old backend class' },
    ];
    const names = (filter: Partial<typeof NO_FILTER>) => classes.filter(row => matchesClass(row, { ...NO_FILTER, ...filter })).map(row => row.name);
    expect(names({})).toHaveLength(4);
    expect(names({ query: 'AB1' })).toEqual(['Python Start Sat']);
    expect(names({ query: 'samyan python' })).toEqual(['Python Start Sat']);
    expect(names({ query: 'ห้อง' })).toEqual(['Luau Lab ห้อง 2']);
    expect(names({ branch: 'Pinklao' })).toEqual(['Game Design']);
    expect(names({ platform: 'ours' })).toEqual(['Luau Lab ห้อง 2', 'Old backend class']);
    expect(names({ platform: 'algonova', query: 'zz' })).toEqual([]);
    expect(branchesOf(classes)).toEqual(['Pinklao', 'Samyan']);
  });
  it('shortens a ref to its kind and six hex, and draws new: refs of the K11 shape', () => {
    expect(shortRef('reg:0123456789abcdef')).toBe('reg:012345');
    expect(shortRef('new:fedcba9876543210')).toBe('new:fedcba');
    expect(shortRef('reg:0123')).toBe('');
    expect(shortRef(undefined)).toBe('');
    expect(newPersonRef(() => [0, 1, 2, 171, 205, 239, 16, 255])).toBe('new:000102abcdef10ff');
    expect(newPersonRef()).toMatch(/^new:[0-9a-f]{16}$/);
    expect(newPersonRef()).not.toBe(newPersonRef());
  });
  it('tells two pupils of one name apart by their class codes and short ref, or a login pupil by username', () => {
    const data = {
      profiles: [{ id: 'p1', display_name: 'Mint' }, { id: 'p2', display_name: 'Mint' }],
      class_members: [{ class_id: 'c1', student_id: 'p1' }, { class_id: 'c2', student_id: 'p1' }, { class_id: 'c1', student_id: 'p1' }],
      classes: [{ id: 'c1', code: 'ab123' }, { id: 'c2', code: 'cd45' }],
      student_profiles: [{ user_id: 'p1', username: null }, { user_id: 'p2', username: 'mint.k' }],
      person_refs: [{ person_id: 'p1', source_ref: 'reg:0123456789abcdef' }],
    };
    expect(pupilChoice('p1', data)).toBe('Mint · ab123 cd45 · reg:012345');
    expect(pupilChoice('p2', data)).toBe('Mint · mint.k');
    // A pupil without a login says so in the add-existing picker (Claude 02:18 R9 P3 #3).
    const withRoster = { ...data, profiles: [...data.profiles, { id: 'p3', display_name: 'Ploy', status: 'roster_only' }],
      student_profiles: [...data.student_profiles, { user_id: 'p3', username: null }] };
    expect(pupilChoice('p3', withRoster, 'No login')).toBe('Ploy · No login');
    expect(pupilChoice('p2', withRoster, 'No login')).toBe('Mint · mint.k');
  });
  it('hides teachers\' My income on a hosted site and the pay lock while the switch is off', () => {
    expect(teacherIncomeShown('http://127.0.0.1:54321')).toBe(true);
    expect(teacherIncomeShown('http://127.0.0.1:55321')).toBe(true);
    expect(teacherIncomeShown('https://abcdefghijklmnopqrst.supabase.co')).toBe(false);
    expect(payLocksShown(undefined)).toBe(true);
    expect(payLocksShown([])).toBe(true);
    expect(payLocksShown([{ pay_locks_enabled: false }])).toBe(false);
    expect(payLocksShown([{ pay_locks_enabled: true }])).toBe(true);
    // A settings read that failed hides the lock (fail closed; P3 #10).
    expect(payLocksShown(null)).toBe(false);
    // An older backend without the table behaves as before; any other error hides the lock (Claude 04:25 #4).
    for (const code of ['42P01', 'PGRST205']) expect(payLocksShown(opsSettingsRows({ data: null, error: { code } }))).toBe(true);
    expect(payLocksShown(opsSettingsRows({ data: null, error: { code: '42501' } }))).toBe(false);
    expect(opsSettingsRows({ data: [{ pay_locks_enabled: false }], error: null })).toEqual([{ pay_locks_enabled: false }]);
    expect(opsSettingsRows({ data: null, error: null })).toEqual([]);
  });
});

describe('friendly errors (7.6)', () => {
  it('chooses a message by code in both languages and never shows the server text', () => {
    for (const copy of [opsEn, opsTh]) {
      expect(friendlyError({ code: '23P01' }, copy)).toBe(copy.conflict);
      expect(friendlyError({ code: '42501', message: 'Class learns on another platform' }, copy)).toBe(copy.errors.otherPlatform);
      expect(friendlyError({ code: '42501', message: 'Admin access denied' }, copy)).toBe(copy.errors.denied);
      expect(friendlyError({ code: 'account_not_eligible' }, copy)).toBe(copy.errors.noLogin);
      expect(friendlyError({ code: '23505', message: 'Class code already used' }, copy)).toBe(copy.errors.duplicate);
      expect(friendlyError({ code: '22023' }, copy)).toBe(copy.errors.invalid);
      expect(friendlyError({ code: '55P03' }, copy)).toBe(copy.errors.busy);
      expect(friendlyError({ code: '55000' }, copy)).toBe(copy.errors.unavailable);
      // 15c: a session edit refused because of a pupil's leave or a booked make-up visitor.
      expect(friendlyError({ code: '55000', message: 'A pupil has leave for this lesson. Withdraw it first.' }, copy)).toBe(copy.errors.pupilLeave);
      expect(friendlyError({ code: '55000', message: 'A pupil\'s make-up is booked in this meeting. Unbook it first.' }, copy)).toBe(copy.errors.pupilVisitor);
      expect(friendlyError({ code: 'edge_failed' }, copy)).toBe(copy.saveError);
      expect(friendlyError(new Error('private detail'), copy)).toBe(copy.saveError);
      expect(friendlyError(null, copy)).toBe(copy.saveError);
      // Claude 02:18 R9 P3 #7.
      expect(friendlyError({ code: 'class_external_platform' }, copy)).toBe(copy.errors.otherPlatform);
      expect(friendlyError({ code: '42501', message: 'Class teacher not allowed' }, copy)).toBe(copy.errors.teacherNotAllowed);
      expect(friendlyError({ code: 'provision_cleanup_required' }, copy)).toBe(copy.errors.cleanup);
    }
    expect(opsTh.errors.denied.startsWith('คุณ')).toBe(false);
    expect(opsEn.errors.cleanup).not.toMatch(/nothing partial/i);
  });
});

describe('add pupil (no login): one ref per name and class (Claude 02:18 R9 P3 #9)', () => {
  const refs = ['new:0000000000000001', 'new:0000000000000002', 'new:0000000000000003'];
  const flow = () => {
    const recorded: [string, string][] = [];
    let drawn = 0, joinFails = false, recordFails = false;
    const people = new Map<string, string>();
    const step = (pending: Parameters<typeof addPupilWithoutLogin>[0]['pending'], classId: string, name: string) => addPupilWithoutLogin({
      pending, classId, name, draw: () => refs[drawn++],
      record: async (ref, shown) => {
        if (recordFails) throw Object.assign(new Error('edge'), { code: 'edge_failed' });
        recorded.push([ref, shown]);
        if (!people.has(ref)) people.set(ref, `person-${people.size + 1}`);
        return people.get(ref)!;
      },
      join: async () => ({ error: joinFails ? { code: '42501' } : null }),
    });
    return { recorded, step, setJoinFails: (value: boolean) => { joinFails = value; }, setRecordFails: (value: boolean) => { recordFails = value; } };
  };
  it('clears the attempt after a full success', async () => {
    const f = flow();
    expect(await f.step(null, 'c1', 'Mint')).toEqual({ pending: null, outcome: 'added' });
    expect(f.recorded).toEqual([[refs[0], 'Mint']]);
  });
  it('keeps the ref after a partial failure, reuses it for the same name and class, and draws a new one otherwise', async () => {
    const f = flow();
    f.setJoinFails(true);
    const partial = await f.step(null, 'c1', 'Mint');
    expect(partial).toMatchObject({ outcome: 'recorded', pending: { ref: refs[0], classId: 'c1', name: 'Mint' } });
    f.setJoinFails(false);
    expect(await f.step(partial.pending, 'c1', 'Mint')).toEqual({ pending: null, outcome: 'added' });
    expect(f.recorded.map(([ref]) => ref)).toEqual([refs[0], refs[0]]);
    // A different name after a partial failure gets its own pupil, never Mint's.
    f.setJoinFails(true);
    const again = await f.step(null, 'c1', 'Mint');
    f.setJoinFails(false);
    expect(await f.step(again.pending, 'c1', 'Ploy')).toEqual({ pending: null, outcome: 'added' });
    expect(f.recorded.at(-1)).toEqual([refs[2], 'Ploy']);
  });
  it('draws a new ref for another class, and keeps the ref when recording itself failed', async () => {
    const f = flow();
    f.setRecordFails(true);
    const failed = await f.step(null, 'c1', 'Mint');
    expect(failed).toMatchObject({ outcome: 'failed', pending: { ref: refs[0] } });
    f.setRecordFails(false);
    f.setJoinFails(true);
    const other = await f.step(failed.pending, 'c2', 'Mint');
    expect(other.pending?.ref).toBe(refs[1]);
  });
});

describe('teacherOptionText (Claude 05:07 P2 #1)', () => {
  it("marks a paused teacher in a select, and only a paused one", () => {
    // The marker comes first, so a narrow select never cuts it off (Claude 07:10 web P3).
    expect(teacherOptionText({ display_name: 'Synthetic Teacher', status: 'frozen' }, opsTh.frozen)).toBe('พักบัญชีอยู่ · Synthetic Teacher');
    expect(teacherOptionText({ display_name: 'Synthetic Teacher', status: 'active' }, opsEn.frozen)).toBe('Synthetic Teacher');
    expect(teacherOptionText({ display_name: 'Synthetic Pupil', status: 'roster_only' }, opsEn.frozen)).toBe('Synthetic Pupil');
  });
});

describe('sessionTeacherOptions and freezeFailureText (Claude 30 Sep 07:10 web P3s)', () => {
  it("offers active teachers, and the meeting's own teacher even when paused", () => {
    const profiles = [{ id: 't1', status: 'active' }, { id: 't2', status: 'frozen' }, { id: 't3', status: 'frozen' }, { id: 'p1', status: 'active' },
      { id: 'a1', status: 'active' }];
    const roles = [{ user_id: 't1', role: 'teacher' }, { user_id: 't2', role: 'teacher' }, { user_id: 't3', role: 'teacher' }, { user_id: 'p1', role: 'parent' },
      { user_id: 'a1', role: 'admin' }];
    expect(sessionTeacherOptions(profiles, roles, 't2').map((p) => p.id)).toEqual(['t1', 't2']);
    expect(sessionTeacherOptions(profiles, roles, 't1').map((p) => p.id)).toEqual(['t1']);
  });
  it("says a pause may have half happened only when the outcome is unsure; a definite refusal is friendlyError's", () => {
    for (const code of ['operation_failed', 'edge_failed']) {
      expect(freezeFailureText({ code }, opsEn, true)).toBe(opsEn.pauseFailed);
      expect(freezeFailureText({ code }, opsTh, false)).toBe(opsTh.resumeFailed);
    }
    for (const code of ['admin_target', 'account_not_eligible', 'admin_required', 'account_access_denied', 'invalid_request', undefined])
      expect(freezeFailureText({ code }, opsEn, true), String(code)).toBeUndefined();
    expect(freezeFailureText(null, opsEn, true)).toBeUndefined();
  });
});

describe('freezeConfirmText (Claude 05:07 P3)', () => {
  it('names the person in the pause and resume confirms', () => {
    expect(freezeConfirmText(opsTh, true, 'ครูทดลอง')).toBe(opsTh.pauseConfirm.replace('{name}', 'ครูทดลอง'));
    expect(freezeConfirmText(opsTh, true, 'ครูทดลอง').startsWith('พักบัญชีของ ครูทดลอง ใช่ไหม')).toBe(true);
    expect(freezeConfirmText(opsEn, false, 'Synthetic Teacher')).toBe('Resume Synthetic Teacher’s account?');
    expect(freezeConfirmText(opsEn, true, '')).toContain('—');
  });
});

describe('describedByFor (Claude 06:21 web #4)', () => {
  it("adds the form's note to a field's help while the note shows", () => {
    expect(describedByFor('r1', 'create', 'r1-class-name-help', null)).toBe('r1-class-name-help');
    expect(describedByFor('r1', 'create', 'r1-class-name-help', { form: 'create' })).toBe('r1-class-name-help r1-create-note');
    expect(describedByFor('r1', 'manage', 'r1-manage-code-help', { form: 'create' })).toBe('r1-manage-code-help');
  });
});

describe("friendlyError: admin_target (Owner decision (a), 30 Sep)", () => {
  it('says an admin is paused only by the Owner, in both languages', () => {
    expect(friendlyError({ code: 'admin_target' }, opsEn)).toBe(opsEn.errors.adminTarget);
    expect(friendlyError({ code: 'admin_target' }, opsTh)).toBe(opsTh.errors.adminTarget);
  });
});

describe('account_not_eligible wording (Claude 09:04 P3 #11)', () => {
  it('speaks of the account, not a pupil, in both languages: a paused teacher gets it too', () => {
    expect(friendlyError({ code: 'account_not_eligible' }, opsTh)).toBe('บัญชีนี้ถูกพักหรือไม่มีบัญชีเข้าระบบ จึงทำรายการนี้ไม่ได้');
    expect(friendlyError({ code: 'account_not_eligible' }, opsEn)).toBe('This account is paused or has no login here, so this action is not available.');
  });
});

describe("staffAccountsHelp: the Owner's leaver exception (DATA_RULES 27, 30 Sep)", () => {
  it('reviews sent reports before the last day; on it the admin pauses and reassigns; then the 3-day exception, and the Owner told if still not done (Claude 12:03 P3 #6)', () => {
    expect(opsEn.staffAccountsHelp).toBe('A teacher who leaves: ask them to report every class they taught. Review their sent reports before the last '
      + 'day. On their last day, pause the account, give each of their classes another teacher under Teacher and student assignments, and open each '
      + 'remaining meeting in the Calendar: Change this session, Teacher. A past meeting not yet reported goes to whoever taught it; if the leaver taught '
      + 'it and never reported it, tell the Owner. If a report was returned for changes, the account may stay open up to 3 days after the last day, only '
      + 'to fix and resend it; then pause it anyway, and tell the Owner if it is still not done.');
    // Thai: the admin (ผู้ดูแล) pauses the account, not the teacher, and does so on the teacher's last day.
    // 'ที่ครูส่งมาแล้ว' (reports the teacher has sent): 'ส่งมาให้' could read as 'sent to the admin' (Claude 19:04 P3 #4).
    expect(opsTh.staffAccountsHelp).toBe('ครูลาออก: ขอให้ครูส่งรายงานทุกคาบที่สอนไปแล้ว ผู้ดูแลตรวจรายงานที่ครูส่งมาแล้วให้เสร็จก่อนวันสุดท้าย '
      + 'ในวันสุดท้ายของครู ผู้ดูแลพักบัญชีของครู เปลี่ยนครูของแต่ละชั้นเรียนที่ "มอบหมายครูและนักเรียน" แล้วเปิดคาบเรียนที่เหลือทุกคาบในตารางเรียน: '
      + '"แก้ไขคาบเรียนนี้" > "ครู" ส่วนคาบที่ผ่านไปแล้วแต่ยังไม่มีรายงาน ให้เลือกครูที่สอนคาบนั้นจริง ถ้าเป็นคาบที่ครูที่ลาออกสอนเองแต่ไม่ได้รายงาน '
      + 'ให้แจ้งเจ้าของโรงเรียน ถ้ายังมีรายงานที่ถูกส่งกลับให้แก้ เปิดบัญชีไว้ได้ไม่เกิน 3 วันหลังวันสุดท้าย เพื่อให้ครูแก้และส่งรายงานนั้นเท่านั้น '
      + 'จากนั้นผู้ดูแลพักบัญชี ถ้ายังแก้ไม่เสร็จ ให้แจ้งเจ้าของโรงเรียน');
    expect(opsTh.staffAccountsHelp).not.toContain('ขอให้ส่งรายงานทุกคาบที่สอนไปแล้ว และพักบัญชี');
    // The class and meeting reassignment is anchored to the last day, and the 3-day exception comes after it.
    for (const [copy, lastDay, exception] of [[opsEn, 'On their last day', 'up to 3 days after'], [opsTh, 'ในวันสุดท้ายของครู', 'ไม่เกิน 3 วันหลังวันสุดท้าย']] as const)
      expect(copy.staffAccountsHelp.indexOf(lastDay)).toBeLessThan(copy.staffAccountsHelp.indexOf(exception));
    for (const copy of [opsEn, opsTh]) expect(copy.staffAccountsHelp).not.toMatch(/the same day|ภายในวันเดียวกัน/);
  });
});

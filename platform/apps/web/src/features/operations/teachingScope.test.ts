import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { needsTeachingScope, rolesForArea, teachingScope } from './teachingScope';
import { loadOpsData, type OpsData, type Row } from './useOps';

// Owner 14b (plan G-14b-1, G-14b-5): in Teaching, an admin who teaches sees what a teacher-only account sees.
const me = 'synthetic-both', other = 'synthetic-other-teacher', day = '2026-11-10';
const data = (): OpsData => ({
  classes: [
    { id: 'mine', teacher_id: me },
    { id: 'theirs', teacher_id: other },
    { id: 'handover-later', teacher_id: me, class_target_teacher_id: other, previous_teacher_id: me, teacher_effective_from: '2026-12-01' },
    { id: 'handed-over', teacher_id: other, class_target_teacher_id: other, previous_teacher_id: me, teacher_effective_from: '2026-11-01' },
    { id: 'taught-once', teacher_id: other },
    { id: 'dec‍lined-mine', teacher_id: me, dec‍lined_at: '2026-11-02T00:00:00Z' },
  ],
  sessions: [
    { id: 's-mine', class_id: 'mine', teacher_id: me },
    { id: 's-cover', class_id: 'mine', teacher_id: other },
    { id: 's-theirs', class_id: 'theirs', teacher_id: other },
    { id: 's-once', class_id: 'taught-once', teacher_id: me },
    { id: 's-once-other', class_id: 'taught-once', teacher_id: other },
  ],
  class_members: [
    { class_id: 'mine', student_id: 'pupil-mine' }, { class_id: 'theirs', student_id: 'pupil-theirs' },
  ],
  student_profiles: [{ user_id: 'pupil-mine' }, { user_id: 'pupil-theirs' }],
  lesson_progress: [{ student_id: 'pupil-mine', lesson_id: 'l1' }, { student_id: 'pupil-theirs', lesson_id: 'l1' }],
  class_courses: [{ class_id: 'mine', course_id: 'c' }, { class_id: 'theirs', course_id: 'c' }],
  class_lesson_access: [{ class_id: 'mine', lesson_id: 'l1' }, { class_id: 'theirs', lesson_id: 'l1' }],
  teaching_logs: [{ id: 'log-mine', author_id: me }, { id: 'log-theirs', author_id: other }],
  attendance: [{ log_id: 'log-mine', student_id: 'pupil-mine' }, { log_id: 'log-theirs', student_id: 'pupil-theirs' }],
  payouts: [{ id: 'pay-mine', teacher_id: me }, { id: 'pay-theirs', teacher_id: other }],
  profiles: [{ id: me }, { id: other }, { id: 'pupil-mine' }, { id: 'pupil-theirs' }, { id: 'office-only-person' }],
  user_roles: [{ user_id: me, role: 'admin' }, { user_id: me, role: 'teacher' }, { user_id: other, role: 'teacher' }],
  audit_log: [{ id: 'audit' }],
  rooms: [{ id: 'room' }], pay_rates: [{ id: 'rate' }], courses: [{ id: 'c' }], course_versions: [], lessons: [{ id: 'l1' }], modules: [],
  person_refs: [{ person_id: 'pupil-theirs' }], ops_settings: [], pay_periods: [{ start_date: '2026-11-01' }],
});
const ids = (rows: Row[] | undefined, key = 'id') => (rows ?? []).map(row => row[key]).sort();

describe('teachingScope', () => {
  const scoped = teachingScope(data(), me, day);

  it('keeps only classes taught now, before a handover, once by me, or my dec‍lined urgent class', () => {
    expect(ids(scoped.classes)).toEqual(['dec‍lined-mine', 'handover-later', 'mine', 'taught-once']);
  });

  it('keeps my meetings and meetings in classes I teach now, never another teacher’s class', () => {
    expect(ids(scoped.sessions)).toEqual(['s-cover', 's-mine', 's-once']);
  });

  it('keeps only my reports, their attendance and my pay', () => {
    expect(ids(scoped.teaching_logs)).toEqual(['log-mine']);
    expect(ids(scoped.attendance, 'log_id')).toEqual(['log-mine']);
    expect(ids(scoped.payouts)).toEqual(['pay-mine']);
  });

  it('keeps the roster, access, progress and pupil details of my classes only', () => {
    expect(ids(scoped.class_members, 'student_id')).toEqual(['pupil-mine']);
    expect(ids(scoped.student_profiles, 'user_id')).toEqual(['pupil-mine']);
    expect(ids(scoped.lesson_progress, 'student_id')).toEqual(['pupil-mine']);
    expect(ids(scoped.class_courses, 'class_id')).toEqual(['mine']);
    expect(ids(scoped.class_lesson_access, 'class_id')).toEqual(['mine']);
  });

  it('keeps people tied to what is left, and only my roles', () => {
    expect(ids(scoped.profiles)).toEqual(['pupil-mine', me, other].sort());
    expect(scoped.user_roles.every(row => row.user_id === me)).toBe(true);
  });

  it('drops office-only data and keeps shared teaching data', () => {
    expect(scoped.audit_log).toEqual([]);
    expect(scoped).not.toHaveProperty('person_refs');
    expect(scoped).not.toHaveProperty('ops_settings');
    expect(scoped).not.toHaveProperty('pay_periods');
    expect(ids(scoped.rooms)).toEqual(['room']);
    expect(ids(scoped.pay_rates)).toEqual(['rate']);
    expect(ids(scoped.lessons)).toEqual(['l1']);
  });

  it('leaves tables the caller did not load absent', () => {
    const partial = teachingScope({ classes: data().classes, sessions: [] } as Partial<OpsData>, me, day);
    expect(Object.keys(partial).sort()).toEqual(['classes', 'sessions']);
  });

  it('shows nothing personal without a signed-in id', () => {
    const none = teachingScope(data(), undefined, day);
    expect(none.classes).toEqual([]);
    expect(none.payouts).toEqual([]);
    expect(none.teaching_logs).toEqual([]);
  });
});

describe('area rules', () => {
  it('scopes Teaching only for an account that is also an admin', () => {
    expect(needsTeachingScope('teaching', ['admin', 'teacher'])).toBe(true);
    expect(needsTeachingScope('teaching', ['teacher'])).toBe(false);
    expect(needsTeachingScope('office', ['admin', 'teacher'])).toBe(false);
  });

  it('never acts as an admin in Teaching', () => {
    expect(rolesForArea('teaching', ['admin', 'teacher'])).toEqual(['teacher']);
    expect(rolesForArea('office', ['admin', 'teacher'])).toEqual(['admin', 'teacher']);
  });
});

describe('Office-only loads', () => {
  const load = async (area?: 'office' | 'teaching') => {
    const seen: string[] = [];
    const client = createClient('https://synthetic.example.test', 'synthetic-publishable-key', {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: async input => {
        const path = new URL(String(input)).pathname;
        seen.push(path);
        const body = path.endsWith('/rpc/get_teaching_context') ? { classes: [], profiles: [], class_members: [] } : [];
        return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
      } },
    });
    const result = await loadOpsData(client, ['admin', 'teacher'], area ? { area, me } : undefined);
    return { result, read: (table: string) => seen.some(path => path.endsWith(`/${table}`)) };
  };

  it('skips audit history, pupil refs, school switches and pay periods in Teaching', async () => {
    const { result, read } = await load('teaching');
    for (const table of ['audit_log', 'person_refs', 'ops_settings', 'pay_periods']) expect(read(table)).toBe(false);
    expect(result.audit_log).toEqual([]);
    expect(result).not.toHaveProperty('pay_periods');
    expect(read('rpc/get_teaching_context')).toBe(true);
  });

  it('still reads them in Office, and by default', async () => {
    for (const area of ['office', undefined] as const) {
      const { read } = await load(area);
      for (const table of ['audit_log', 'person_refs', 'ops_settings', 'pay_periods']) expect(read(table)).toBe(true);
    }
  });
});

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import type { OpsData, Row } from '../useOps';
import { TeacherToday, showToClassFor } from './TeacherToday';
import { teacherTodayEn as copy, teacherTodayTh } from './teacher-today.i18n';
import type { ScheduleChange } from './scheduleChangesModel';

const data = (logs: Row[], sessions: Row[] = []): OpsData => ({
  classes: [{ id: 'c1', name: 'Synthetic A', status: 'active' }, { id: 'c2', name: 'Synthetic B', status: 'paused' }], profiles: [], user_roles: [],
  class_members: [{ class_id: 'c1' }, { class_id: 'c1' }], student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [],
  class_courses: [], class_lesson_access: [], lesson_progress: [], rooms: [], sessions, teaching_logs: logs, attendance: [], pay_rates: [],
  payouts: [], audit_log: [],
} as unknown as OpsData);
const render = (logs: Row[], toWrite: Row[], sessions: Row[] = [], asked: Row[] = [], extra: { changes?: ScheduleChange[]; changesFailed?: boolean; locale?: 'en' | 'th' } = {}) => {
  const d = data(logs, sessions);
  return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(TeacherToday,
    { data: d, me: 't1', now: Date.parse('2026-10-25T05:00:00Z'), locale: 'en', daySessions: [], toWrite, classes: d.classes, asked, ...extra })));
};
const change = (i: number, kind: ScheduleChange['kind'], more: Partial<ScheduleChange> = {}): ScheduleChange =>
  ({ id: `m${i}`, kind, className: `Synthetic ${i}`, start: `2026-11-0${i}T10:00:00Z`, ...more });

describe('teacher home (school look)', () => {
  it('puts the oldest unwritten report and the sent-back reports in the band, with counts', () => {
    const html = render([
      { id: 'l1', author_id: 't1', status: 'rejected', review_reason: 'Add the attendance' },
      { id: 'l2', author_id: 't1', status: 'submitted' },
      { id: 'l3', author_id: 'other', status: 'rejected', review_reason: 'Not mine' },
    ], [{ id: 's2', class_id: 'c2', starts_at: '2026-10-20T03:00:00Z' }, { id: 's1', class_id: 'c1', starts_at: '2026-10-18T03:00:00Z' }]);
    expect(html).toContain(copy.needYou(2));
    expect(html).toContain(copy.toWrite(2));
    // Step 1: "Write reports" opens the whole list, not one class.
    expect(html).toContain('href="/teach/logs"');
    expect(html).not.toContain('/teach/logs?class=');
    expect(html).toContain(copy.sentBack(1));
    expect(html).toContain(copy.reason('Add the attendance'));
    expect(html).not.toContain('Not mine');
    expect(html.match(/<dd>(\d+)<\/dd>/g)).toEqual(['<dd>2</dd>', '<dd>1</dd>', '<dd>1</dd>']);
    expect(html).toContain('2 students');
    expect(html).toContain('href="/teach/classes?class=c2"');
  });

  it('leads with the office ask and lists its meetings (card 13)', () => {
    const s1 = { id: 's1', class_id: 'c1', starts_at: '2026-10-18T03:00:00Z' }, s2 = { id: 's2', class_id: 'c2', starts_at: '2026-10-20T03:00:00Z' };
    const html = render([], [s1, s2], [], [s2, s1]);
    expect(html.indexOf(copy.officeAsked(2))).toBeGreaterThan(-1);
    expect(html.indexOf(copy.officeAsked(2))).toBeLessThan(html.indexOf(copy.toWrite(2)));
    expect(html.indexOf('Synthetic B ·')).toBeLessThan(html.indexOf('Synthetic A ·'));
    expect(render([], [s1]).includes('teacher-today-asked')).toBe(false);
  });

  it('shows the clear band when nothing waits', () => {
    const html = render([{ id: 'l2', author_id: 't1', status: 'approved' }], []);
    expect(html).toContain('data-state="clear"');
    expect(html).toContain(copy.allClear);
    expect(html).not.toContain('school-today-issue');
  });

  it('leaves a sent-back report of a cancelled meeting out of the work', () => {
    const html = render([{ id: 'l9', author_id: 't1', session_id: 's9', status: 'rejected', review_reason: 'Old reason' }], [],
      [{ id: 's9', class_id: 'c1', status: 'cancelled', starts_at: '2026-10-10T03:00:00Z' }]);
    expect(html).toContain('data-state="clear"');
    expect(html).not.toContain('Old reason');
  });

  describe('schedule changes (card o28-changes)', () => {
    it('shows no card when nothing changed, and the clear band stays', () => {
      const html = render([], [], [], [], { changes: [] });
      expect(html).not.toContain('teacher-today-changes');
      expect(html).not.toContain(copy.changesNone);
      expect(html).toContain('data-state="clear"');
    });

    it('shows one change with old and new side, links to that day, and is not counted as needing the teacher', () => {
      const html = render([], [], [], [], { changes: [change(5, 'moved', { start: '2026-11-06T10:00:00Z', oldStart: '2026-11-05T10:00:00Z', oldRoom: 'Room 3', newRoom: 'Room 2' })] });
      expect(html).toContain(copy.changesHead(1));
      expect(html).toContain('data-kind="moved"');
      expect(html).toContain(copy.changeKind.moved);
      expect(html).toContain('href="/teach/calendar?date=2026-11-06"');
      expect(html.indexOf('Thu 5 Nov')).toBeLessThan(html.indexOf('Fri 6 Nov'));
      expect(html).toContain(`<span class="school-today-sr-only">${copy.to}</span>`);
      expect(html.indexOf('Room 3')).toBeLessThan(html.indexOf('Room 2'));
      expect(html).toContain('data-state="clear"');
      expect(html.indexOf(copy.changesHead(1))).toBeLessThan(html.indexOf('school-today-kpis'));
    });

    it('lists five of eight lines, then "+ 3 more"', () => {
      const html = render([], [], [], [], { changes: [1, 2, 3, 4, 5, 6, 7, 8].map(i => change(i, i % 2 ? 'new' : 'given')) });
      expect(html).toContain(copy.changesHead(8));
      expect(html.match(/data-kind=/g)).toHaveLength(5);
      expect(html).toContain(copy.more(3));
      expect(html).not.toContain('Synthetic 6');
    });

    it('says to check the calendar when the lookup fails, with or without lines', () => {
      const alone = render([], [], [], [], { changesFailed: true });
      expect(alone).toContain(copy.changesNone);
      expect(alone).toContain(copy.changesFailed);
      const withLine = render([], [], [], [], { changesFailed: true, changes: [change(1, 'cancelled')] });
      expect(withLine).toContain(copy.changesHead(1));
      expect(withLine).toContain(copy.changeKind.cancelled);
      expect(withLine).toContain(copy.changesFailed);
    });

    it('speaks Thai and says "No room" for a missing room', () => {
      const html = render([], [], [], [], { locale: 'th', changes: [change(2, 'room', { oldRoom: null, newRoom: 'Room 2' })] });
      expect(html).toContain(teacherTodayTh.changesHead(1));
      expect(html).toContain(teacherTodayTh.changeKind.room);
      expect(html.indexOf(teacherTodayTh.noRoom)).toBeLessThan(html.indexOf('Room 2'));
    });
  });
});

describe('"Show to the class" on teacher Today (14a)', () => {
  const lessonData = (): OpsData => ({
    ...data([]),
    classes: [{ id: 'c1', org_id: 'o', name: 'Synthetic A', status: 'active', teacher_id: 't1' }, { id: 'c2', org_id: 'o', name: 'Synthetic B', status: 'active', teacher_id: 'other' }],
    lessons: [{ id: 'L1', org_id: 'o', course_id: 'k', module_id: 'm1', sort_order: 1 }],
    modules: [{ id: 'm1', org_id: 'o', course_id: 'k', sort_order: 1 }],
    class_lesson_access: [{ org_id: 'o', class_id: 'c1', lesson_id: 'L1', state: 'open', open_at: null }, { org_id: 'o', class_id: 'c2', lesson_id: 'L1', state: 'open', open_at: null }],
  } as unknown as OpsData);
  const meeting = (id: string, class_id: string, more: Row = {}): Row =>
    ({ id, org_id: 'o', class_id, teacher_id: 't1', status: 'scheduled', starts_at: '2026-10-25T03:00:00Z', ends_at: '2026-10-25T04:30:00Z', ...more });
  const today = (daySessions: Row[], d = lessonData(), locale: 'en' | 'th' = 'en') => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(TeacherToday,
    { data: d, me: 't1', now: Date.parse('2026-10-25T01:00:00Z'), locale, daySessions, toWrite: [], classes: d.classes })));

  it('shows on the teacher\'s own meeting that has a lesson, beside "Open calendar"', () => {
    const html = today([meeting('s1', 'c1')]);
    expect(html).toContain('href="/teach/show/s1?lesson=L1"');
    expect(html).toContain(copy.showToClass);
    expect(html.indexOf('/teach/calendar?class=c1')).toBeLessThan(html.indexOf('/teach/show/s1'));
    expect(today([meeting('s1', 'c1')], lessonData(), 'th')).toContain(teacherTodayTh.showToClass);
  });
  it('is missing on a cancelled meeting, another teacher\'s class and a class with no open lesson', () => {
    const d = lessonData();
    expect(today([meeting('s1', 'c1', { status: 'cancelled' })])).not.toContain('/teach/show/');
    expect(today([meeting('s2', 'c2')])).not.toContain('/teach/show/');
    expect(today([meeting('s1', 'c1')], { ...d, class_lesson_access: [] })).not.toContain('/teach/show/');
    expect(today([meeting('s1', 'c1')], { ...d, class_lesson_access: [{ ...d.class_lesson_access[0], state: 'locked' }] })).not.toContain(copy.showToClass);
  });
  it('the decision function agrees with the page', () => {
    const d = lessonData();
    expect(showToClassFor(meeting('s1', 'c1'), d, 't1')).toBe('/teach/show/s1?lesson=L1');
    expect(showToClassFor(meeting('s1', 'c1'), d, undefined)).toBeNull();
    expect(showToClassFor(meeting('s9', 'missing'), d, 't1')).toBeNull();
  });
});

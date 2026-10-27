import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import type { OpsData, Row } from '../useOps';
import { TeacherToday } from './TeacherToday';
import { teacherTodayEn as copy } from './teacher-today.i18n';

const data = (logs: Row[], sessions: Row[] = []): OpsData => ({
  classes: [{ id: 'c1', name: 'Synthetic A', status: 'active' }, { id: 'c2', name: 'Synthetic B', status: 'paused' }], profiles: [], user_roles: [],
  class_members: [{ class_id: 'c1' }, { class_id: 'c1' }], student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [],
  class_courses: [], class_lesson_access: [], lesson_progress: [], rooms: [], sessions, teaching_logs: logs, attendance: [], pay_rates: [],
  payouts: [], audit_log: [],
} as unknown as OpsData);
const render = (logs: Row[], toWrite: Row[], sessions: Row[] = [], asked: Row[] = []) => {
  const d = data(logs, sessions);
  return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(TeacherToday,
    { data: d, me: 't1', now: Date.parse('2026-10-25T05:00:00Z'), locale: 'en', daySessions: [], toWrite, classes: d.classes, asked })));
};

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
});

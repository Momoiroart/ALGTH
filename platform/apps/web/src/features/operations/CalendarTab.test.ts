import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { CalendarTab, MeetingTeacher, MeetingTeacherSelect } from './CalendarTab';
import type { OpsData } from './useOps';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';
import { coursePayEn } from '../../i18n/course-pay.en';

// RLS legitimately returns all school sessions to a user who holds both roles.
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({
  locale: 'en', roles: ['teacher', 'admin'], session: { user: { id: 'me' } },
}) }));

describe('calendar role-view scope', () => {
  const starts_at = new Date(Date.now() + 86400000).toISOString();
  const ends_at = new Date(Date.now() + 90000000).toISOString();
  const data = {
    classes: [{ id: 'mine', name: 'My synthetic class', status: 'active', teacher_id: 'me' }, { id: 'other', name: 'Other synthetic class', status: 'active', teacher_id: 'other-teacher' }],
    profiles: [], user_roles: [], rooms: [], courses: [], modules: [], class_courses: [],
    sessions: [
      { id: 'own-session', class_id: 'mine', teacher_id: 'me', starts_at, ends_at, status: 'scheduled' },
      { id: 'other-session', class_id: 'other', teacher_id: 'other-teacher', starts_at, ends_at, status: 'scheduled' },
    ],
  } as unknown as OpsData;
  const render = (admin: boolean, path = '/teach/calendar', source = data) => renderToStaticMarkup(
    createElement(QueryClientProvider, { client: new QueryClient() },
      createElement(MemoryRouter, { initialEntries: [path] },
        createElement(CalendarTab, { data: source, admin, run: async () => true }))));
  it('shows only assigned sessions in the teacher view of a dual-role user', () => {
    const html = render(false);
    expect(html).toContain('My synthetic class');
    expect(html).not.toContain('Other synthetic class');
  });
  it('retains all sessions in the admin view', () => {
    const html = render(true);
    expect(html).toContain('My synthetic class');
    expect(html).toContain('Other synthetic class');
  });
  it('requires an explicit teacher when booking a name-only class', () => {
    const source = { ...data, classes: [{ ...data.classes[0], teacher_id: null }],
      profiles: [{ id: 'me', display_name: 'Synthetic Teacher', status: 'active' }], user_roles: [{ user_id: 'me', role: 'teacher' }] };
    const html = render(true, '/admin/calendar', source);
    expect(html.match(/<select\b[^>]*name="teacher"[^>]*>/)?.[0]).toContain('required=""');
    expect(html).toContain('<option value="" selected="">');
    expect(html).toContain('Choose a teacher and a date/time when you book meetings.');
  });
  it('initializes a permitted class deep link and rejects another teacher class', () => {
    expect(render(false, '/teach/calendar?class=mine')).toContain('value="mine" selected=""');
    expect(render(false, '/teach/calendar?class=other')).not.toContain('Other synthetic class');
  });
  it('prefills course defaults while keeping pay controls and actual duration editable', () => {
    const mapped = { ...data, operational_courses: [{ id: 'course', org_id: 'org', name: 'Synthetic intro', kind: 'custom' as const, status: 'active' as const, revision: 1, restrict_teachers: false, default_pay_kind: 'IL', default_course_levels: [] }], class_operational_courses: [{ class_id: 'mine', course_id: 'course' }] };
    const html = render(true, '/admin/calendar', mapped);
    expect(html).toContain(coursePayEn.inherited);
    expect(html).toContain(coursePayEn.il);
    expect(html).toContain('name="payKind"');
    expect(html.match(/<input\b[^>]*name="minutes"[^>]*>/)?.[0]).toContain('value="90"');
    expect(html.match(/<input\b[^>]*name="minutes"[^>]*>/)?.[0]).toContain('max="480"');
    expect(render(true, '/admin/calendar')).toContain('name="payKind"');
    const pending = render(true, '/admin/calendar', { ...mapped, operational_courses: mapped.operational_courses.map(c => ({ ...c, default_pay_kind: null })) });
    expect(pending).toContain('name="payKind"'); expect(pending).toContain('name="level"');
  });
});

describe("a meeting's teacher: the Teacher row and the admin's select (Claude 09:04 P3 #10)", () => {
  const profiles = [{ id: 't1', display_name: 'Demo Paused', status: 'frozen' }, { id: 't2', display_name: 'Demo Active', status: 'active' },
    { id: 't3', display_name: 'Demo Other Paused', status: 'frozen' }, { id: 'p1', display_name: 'Demo Pupil', status: 'active' }];
  const roles = [{ user_id: 't1', role: 'teacher' }, { user_id: 't2', role: 'teacher' }, { user_id: 't3', role: 'teacher' }, { user_id: 'p1', role: 'student' }];
  it('shows a Paused badge beside a paused teacher, and none beside an active one', () => {
    for (const copy of [opsEn, opsTh]) {
      const paused = renderToStaticMarkup(createElement(MeetingTeacher, { profiles, teacherId: 't1', paused: copy.frozen }));
      expect(paused).toContain('Demo Paused');
      expect(paused).toContain(`<span class="ops-badge" data-status="paused">${copy.frozen}</span>`);
      expect(renderToStaticMarkup(createElement(MeetingTeacher, { profiles, teacherId: 't2', paused: copy.frozen }))).toBe('Demo Active');
    }
  });
  it("offers active teachers and the meeting's own paused teacher, the paused marker first", () => {
    for (const copy of [opsEn, opsTh]) {
      const html = renderToStaticMarkup(createElement(MeetingTeacherSelect, { profiles, roles, teacherId: 't1', label: copy.teacher, paused: copy.frozen }));
      expect(html).toContain(`<option value="t1" selected="">${copy.frozen} · Demo Paused</option>`);
      expect(html).toContain('<option value="t2">Demo Active</option>');
      expect(html).not.toContain('Demo Other Paused');
      expect(html).not.toContain('Demo Pupil');
    }
  });
});

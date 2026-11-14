import { readFileSync } from 'node:fs';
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
import { bookingClassTeacherEn } from '../../i18n/booking-class-teacher.en';
import { bangkokDay } from './calendarModel';
import { weekCalendarEn } from '../../i18n/week-calendar.en';
import { weekCalendarTh } from '../../i18n/week-calendar.th';

// RLS legitimately returns all school sessions to a user who holds both roles.
const authLocale = vi.hoisted(() => ({ value: 'en' as 'en' | 'th' }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({
  locale: authLocale.value, roles: ['teacher', 'admin'], session: { user: { id: 'me' } },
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
  it('keeps original admin toolbar DOM and order with preview off', () => {
    const html = render(true);
    expect(html).not.toContain('admin-calendar-tools');
    expect(html).not.toContain('teacher-calendar-tools');
    expect(html.indexOf('class="ops-toolbar"')).toBeLessThan(html.indexOf('class="calendar-view-options"'));
    expect(html.indexOf('class="calendar-view-options"')).toBeLessThan(html.indexOf('class="calendar-filters"'));
  });
  it('gives teachers the view segments, then Export, then one closed Filters button (M5b)', () => {
    const html = render(false);
    expect(html).not.toContain('admin-calendar-tools');
    const tools = html.indexOf('class="admin-v2 teacher-calendar-tools"');
    expect(tools).toBeGreaterThan(-1);
    expect(tools).toBeLessThan(html.indexOf('class="calendar-view-options"'));
    expect(html.indexOf('class="calendar-view-options"')).toBeLessThan(html.indexOf('class="ops-toolbar"'));
    expect(html).toMatch(/<button type="button" aria-expanded="false" aria-controls="([^"]+)">Filters[^<]*(<!-- -->)?[^<]*(<!-- -->)?0/);
    const controls = html.match(/aria-controls="([^"]+)">Filters/)![1];
    expect(html).toContain(`<div id="${controls}" hidden=""><div class="calendar-filters">`);
  });
  it.each(['week', 'month'] as const)('gates the %s period board to admin preview and retains navigation while unavailable', view => {
    const renderPeriod = (admin: boolean, preview: boolean) => renderToStaticMarkup(
      createElement(QueryClientProvider, { client: new QueryClient() },
        createElement(MemoryRouter, null, createElement(CalendarTab, {
          data, admin, preview, run: async () => true, view, selectedDate: '2026-10-24',
          month: '2026-10', unavailableText: 'Synthetic load failure',
          coverage: { from: '2026-09-30T17:00:00Z', to: '2026-10-31T17:00:00Z' },
        }))));
    const html = renderPeriod(true, true);
    expect(html).toContain(`data-admin-period="${view}"`);
    expect(html).toContain('Synthetic load failure');
    expect(html).toContain(`aria-label="Previous ${view}"`);
    expect(html).toContain(`aria-label="Next ${view}"`);
    expect(renderPeriod(true, false)).not.toContain('data-admin-period=');
    expect(renderPeriod(false, true)).not.toContain('data-admin-period=');
  });
  it.each(['day', 'week', 'month'] as const)('renders malformed null-teacher meetings safely in %s and exposes real unassigned classes', view => {
    const source = { ...data, classes: [{...data.classes[0], teacher_id: null}], sessions: [{...data.sessions[0], teacher_id: null}] };
    const html = renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() },
      createElement(MemoryRouter, null, createElement(CalendarTab, { data: source, admin: true, preview: true, run: async () => true, view, selectedDate: bangkokDay(Date.parse(starts_at)) }))));
    expect(html).toContain('school-cover-detail');
    expect(html).toContain('Open class');
  });
  it('opens weekly booking with the linked class selected, leaving normal entry collapsed', () => {
    const html = render(true, '/admin/calendar?class=other&booking=weekly#weekly-booking');
    expect(html).toContain('id="weekly-booking" open=""');
    const weekly = html.slice(html.indexOf('id="weekly-booking"'));
    expect(weekly).toContain('<option value="other" selected="">Other synthetic class</option>');
    expect(render(true, '/admin/calendar')).not.toContain('id="weekly-booking" open=""');
    expect(render(true, '/admin/calendar?class=other&booking=chosen-dates')).not.toContain('id="weekly-booking" open=""');
    expect(render(false, '/teach/calendar?class=other&booking=weekly')).not.toContain('id="weekly-booking"');
  });
  it('retains all sessions in the admin view', () => {
    const html = render(true);
    expect(html).toContain('My synthetic class');
    expect(html).toContain('Other synthetic class');
  });
  it('collapses secondary controls only in the opted-in admin view', () => {
    const renderPreview = (admin: boolean) => renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() },
      createElement(MemoryRouter, null, createElement(CalendarTab, { data, admin, preview: true, run: async () => true, view: 'day', selectedDate: '2026-10-05' }))));
    const html = renderPreview(true);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('Filters and export');
    expect(html).toMatch(/aria-controls="([^"]+)"/);
    expect(html).toMatch(/<div id="[^"]+" class="admin-calendar-filter-panel" hidden="">/);
    expect(html).toContain('Export this day');
    // A1-D3: a chevron (hidden from screen readers) sits inside the Filters button and turns while the panel is open.
    const chevron = html.match(/Filters and export.{0,40}?(<svg[^>]*>)/)?.[1] ?? '';
    expect(chevron).toContain('lucide-chevron-down'); expect(chevron).toContain('aria-hidden="true"');
    expect(renderPreview(false)).not.toContain('Filters and export');
    expect(renderPreview(false)).not.toContain('admin-calendar-filter-panel');
    const css = readFileSync(new URL('./admin-v2/room-board.css', import.meta.url), 'utf8');
    expect(css).toContain('.ops-page.admin-v2 .admin-calendar-tools button[aria-expanded=true] { background:var(--color-primary-soft); border-color:var(--color-primary); color:var(--color-ink); }');
    expect(css).toContain('.ops-page.admin-v2 .admin-calendar-tools button[aria-expanded=true] svg { transform:rotate(180deg); }');
    // A2b N1: the panel is part of the board header, right after the Filters button and before the branch chips, and
    // takes its own full-width header row (row 3 from 1280 px), so it opens under its button.
    const tools = html.indexOf('class="admin-calendar-tools"'), panel = html.indexOf('class="admin-calendar-filter-panel"');
    const header = html.indexOf('class="school-board-header'), branch = html.indexOf('class="school-board-branch');
    expect(header).toBeGreaterThan(-1); expect(tools).toBeGreaterThan(header);
    expect(panel).toBeGreaterThan(tools); expect(branch).toBeGreaterThan(panel);
    expect(html.match(/class="admin-calendar-filter-panel"/g)).toHaveLength(1);
    expect(css).toContain('.ops-page.admin-v2 .school-board-header .admin-calendar-filter-panel:not([hidden]) { grid-column:1/-1; min-width:0; margin:4px 0 8px; padding:12px; border:1px solid var(--color-border); border-radius:12px; background:var(--color-surface); }');
    expect(css).toMatch(/@media\(min-width:1280px\) \{\s*\.ops-page\.admin-v2 \.school-board-header \.admin-calendar-filter-panel:not\(\[hidden\]\) \{ grid-row:3; \}/);
    expect(css).not.toContain('.admin-calendar-filter-panel:not([hidden]) { margin-block-end:16px; }');
    // A2b N2: 12px between the date label and its box in the board header.
    expect(css).toContain('.ops-page.admin-v2 .admin-period-board .school-board-header .calendar-day-controls label { display:flex; align-items:center; gap:12px; white-space:nowrap; }');
    // A1-D4: dark Day/Week/Month chip in the admin toolbar is mint, not the older purple.
    expect(css).toContain(':root[data-theme=dark] .ops-page.admin-v2 .school-calendar-toolbar .calendar-view-options [aria-pressed=true] { background:var(--color-primary-soft); border-color:var(--color-primary); color:var(--color-ink); }');
    // A1-D5: phone header rows and branch chips 8px apart, every header control 44px.
    const phone = css.slice(css.indexOf('/* A1-D5'));
    expect(phone).toMatch(/> \.school-board-header \{ row-gap:8px; \}/);
    expect(phone).toMatch(/\.school-board-branch \{ gap:8px; \}/);
    expect(phone).toMatch(/\.school-board-header :is\(button,select,input\) \{ box-sizing:border-box; min-height:44px; \}/);
  });
  it.each(['en', 'th'] as const)('%s: the admin board date row keeps its Today button and may wrap instead of hiding it (A2b minor)', locale => {
    authLocale.value = locale;
    try {
      const html = renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() },
        createElement(MemoryRouter, null, createElement(CalendarTab, { data, admin: true, preview: true, run: async () => true, view: 'day', selectedDate: '2026-10-05' }))));
      const row = html.slice(html.indexOf('class="calendar-day-controls school-period-date"'));
      const today = locale === 'en' ? weekCalendarEn.today : weekCalendarTh.today;
      expect(row.slice(0, row.indexOf('</div>'))).toContain(`>${today}</button>`);
    } finally { authLocale.value = 'en'; }
    const css = readFileSync(new URL('./admin-v2/room-board.css', import.meta.url), 'utf8');
    expect(css).toContain('.ops-page.admin-v2 :is(.admin-room-board,.admin-period-board) .school-board-header .calendar-day-controls { grid-column:1/3; grid-row:2; flex-wrap:wrap; min-width:0; }');
    expect(css).not.toMatch(/\.school-board-header \.calendar-day-controls \{[^}]*flex-wrap:nowrap/);
  });
  it.each([['en', 'day'], ['th', 'day'], ['en', 'week'], ['en', 'month']] as const)('%s %s: ‹ date › is one group that never splits; only Today sits outside it and may wrap (m1)', (locale, view) => {
    authLocale.value = locale;
    let row = '';
    try {
      const html = renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() },
        createElement(MemoryRouter, null, createElement(CalendarTab, { data, admin: true, preview: true, run: async () => true, view, selectedDate: '2026-10-05' }))));
      row = html.slice(html.indexOf('class="calendar-day-controls school-period-date"'));
      row = row.slice(0, row.indexOf('</div>'));
    } finally { authLocale.value = 'en'; }
    const copy = locale === 'en' ? weekCalendarEn : weekCalendarTh;
    const step = row.slice(row.indexOf('<span class="school-period-step">'), row.indexOf('</span>') + 7);
    expect(step).toMatch(/^<span class="school-period-step"><button[^>]*aria-label="[^"]+"[^>]*>.*<label>.*<input[^>]*>.*<\/label><button[^>]*aria-label="[^"]+"[^>]*>.*<\/button><\/span>$/s);
    expect(step).not.toContain(`>${copy.today}</button>`);
    expect(row.slice(row.indexOf(step) + step.length)).toBe(`<button type="button">${copy.today}</button>`);
    const css = readFileSync(new URL('./admin-v2/room-board.css', import.meta.url), 'utf8');
    // G9 minor 1: bottom-aligned, so ‹ › sit level with the date box when the label stacks above it on a phone.
    expect(css).toContain('.ops-page.admin-v2 .school-calendar-toolbar .school-period-step { display:inline-flex; flex-wrap:nowrap; align-items:flex-end; gap:inherit; min-width:0; max-width:100%; }');
    expect(css).toContain('.ops-page.admin-v2 .school-calendar-toolbar .calendar-day-controls { display:flex; flex-wrap:wrap; gap:4px; align-items:flex-end; }');
    expect(css).toContain('.ops-page.admin-v2 .school-calendar-toolbar .school-period-step > button { flex-shrink:0; display:inline-flex; justify-content:center; align-items:center; }');
  });
  it('provides previous and next controls in Day view', () => {
    const html = renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() },
      createElement(MemoryRouter, null, createElement(CalendarTab, { data, admin: false, run: async () => true, view: 'day', selectedDate: '2026-10-05' }))));
    expect(html).toContain('aria-label="Previous day"'); expect(html).toContain('aria-label="Next day"');
  });
  it.each([false, true])('preserves role scope in the new Week view (admin=%s)', admin => {
    const html = renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() },
      createElement(MemoryRouter, null, createElement(CalendarTab, {
        data, admin, run: async () => true, view: 'week', selectedDate: bangkokDay(starts_at),
      }))));
    expect(html).toContain('Week timetable');
    expect(html).toContain('Export this week');
    expect(html).toContain('My synthetic class');
    if (admin) expect(html).toContain('Other synthetic class');
    else expect(html).not.toContain('Other synthetic class');
    expect(html).toContain('data-calendar-anchor="true"');
  });
  it('directs weekly bookings to Income & pay when calendar rates are not loaded', () => {
    const html = render(true, '/admin/calendar', { ...data, pay_rates: [] });
    expect(html).toContain(coursePayEn.ratesElsewhere.replaceAll('&', '&amp;'));
    expect(html).not.toContain(coursePayEn.pending);
    expect(html).not.toContain(coursePayEn.noRate);
  });
  it('requires an explicit teacher when booking a name-only class', () => {
    const source = { ...data, classes: [{ ...data.classes[0], teacher_id: null }],
      profiles: [{ id: 'me', display_name: 'Synthetic Teacher', status: 'active' }], user_roles: [{ user_id: 'me', role: 'teacher' }] };
    const html = render(true, '/admin/calendar', source);
    expect(html.match(/<select\b[^>]*name="teacher"[^>]*>/)?.[0]).toContain('required=""');
    expect(html).toContain('<option value="" selected="">');
    expect(html).toContain('Choose a teacher and a date/time when you book meetings.');
    expect(html).toContain(bookingClassTeacherEn.warning);
    expect(html).toContain(bookingClassTeacherEn.save);
    expect(html.match(/<select\b[^>]*name="teacher"[^>]*>/g)).toHaveLength(1);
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
  it.each(['legacy', 'unmapped'])('prefills %s weekly bookings only from scheduled weekly meetings', catalog => {
    const source = { ...data, operational_courses: catalog === 'legacy' ? [] : [{ id: 'course', org_id: 'org', name: 'Synthetic unmapped', kind: 'custom' as const, status: 'active' as const, revision: 1, restrict_teachers: false, default_pay_kind: null }],
      class_operational_courses: catalog === 'legacy' ? [] : [{ class_id: 'mine', course_id: 'course' }],
      sessions: [
        { id: 'weekly', class_id: 'mine', teacher_id: 'me', starts_at: '2026-01-01T03:00:00Z', ends_at: '2026-01-01T04:30:00Z', kind: 'weekly', status: 'scheduled', pay_kind: 'regular', course_levels: ['python-pro'] },
        { id: 'catchup', class_id: 'mine', teacher_id: 'me', starts_at: '2026-02-01T03:00:00Z', ends_at: '2026-02-01T04:30:00Z', kind: 'catchup', status: 'scheduled', pay_kind: 'CUD', course_levels: [] },
        { id: 'cancelled', class_id: 'mine', teacher_id: 'me', starts_at: '2026-03-01T03:00:00Z', ends_at: '2026-03-01T04:00:00Z', kind: 'weekly', status: 'cancelled', pay_kind: 'IL', course_levels: [] },
      ] };
    const html = render(true, '/admin/calendar', source);
    const paySelect = html.match(/<select\b[^>]*name="payKind"[^>]*>(.*?)<\/select>/)?.[1];
    expect(paySelect).toContain('<option value="regular" selected="">');
    const selectedLevels = [...html.matchAll(/<input\b[^>]*name="level"[^>]*>/g)].filter(([input]) => input.includes('checked=""'));
    expect(selectedLevels).toHaveLength(1);
    expect(selectedLevels[0][0]).toContain('value="python-pro"');
    const fallback = render(true, '/admin/calendar', { ...source, sessions: source.sessions.filter(s => s.id !== 'weekly') });
    expect(fallback.match(/<select\b[^>]*name="payKind"[^>]*>(.*?)<\/select>/)?.[1]).toContain('<option value="regular" selected="">');
    expect([...fallback.matchAll(/<input\b[^>]*name="level"[^>]*>/g)].filter(([input]) => input.includes('checked=""'))).toHaveLength(0);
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

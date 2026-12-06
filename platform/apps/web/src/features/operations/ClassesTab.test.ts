import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../auth/AuthProvider';
import * as auth from '../auth/AuthProvider';
import { ClassesTab } from './ClassesTab';
import type { OpsData } from './useOps';
import { opsEn } from '../../i18n/ops.en';
import { workflowEn } from '../../i18n/workflow.en';
import { opsTh } from '../../i18n/ops.th';
import { classBrowserEn } from '../../i18n/class-browser.en';
import { classBrowserTh } from '../../i18n/class-browser.th';
import { classDetailsEn } from '../../i18n/class-details.en';
import { classDetailsTh } from '../../i18n/class-details.th';
import { NO_TEACHER } from './classBrowserModel';
import { classPageEn, classPageTh } from './admin-v2/class-page.i18n';
import { parentLinkEn, parentLinkTh } from './admin-v2/parent-link.i18n';

// ClassesTab reads the staff pending list with react-query (C4), inside the app's QueryClientProvider as here.
const renderWithQuery = (node: ReactElement) => renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() }, node));

// Render the actual workspace with an empty organization rather than a replica model.
describe('class workspace empty state', () => {
  const data = {
    classes: [], profiles: [{ id: 'teacher', display_name: 'Demo Teacher', status: 'active' }],
    user_roles: [{ user_id: 'teacher', role: 'teacher' }], class_members: [], student_profiles: [],
    courses: [], course_versions: [], lessons: [], modules: [], class_courses: [], class_lesson_access: [],
    lesson_progress: [], rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [], payouts: [], audit_log: [],
  } satisfies OpsData;
  const render = (admin: boolean) => renderWithQuery(createElement(MemoryRouter, {children:createElement(AuthProvider, { locale: 'en', children:
    createElement(ClassesTab, { data, admin, run: async () => true }) })}));
  it('allows an admin to create the first class by name and optionally assign a teacher', () => {
    const html = render(true);
    expect(html).toContain('Create class');
    expect(html.match(/<input[^>]*name="name"[^>]*>/)?.[0]).toContain('required=""');
    expect(html.match(/<select[^>]*name="teacher"[^>]*>/)?.[0]).not.toContain('required=""');
    expect(html).toContain('<option value="teacher">Demo Teacher</option>');
    expect(html).not.toContain('id="accounts"');
  });
  it('keeps the teacher empty state without admin creation controls', () => {
    const html = render(false);
    expect(html).toContain('No classes');
    expect(html).not.toContain('<form');
    expect(html).not.toContain('Create class');
  });
});

describe('unassigned and pending class assignment guidance', () => {
  for (const locale of ['en', 'th'] as const) for (const pending of [false, true]) for (const teacherId of [null, 'teacher', 'missing-profile']) {
    it(`keeps pending teacher requirements and explains assignment (${locale}, review ${pending}, teacher ${teacherId})`, () => {
      const copy = locale === 'en' ? classDetailsEn : classDetailsTh, browser = locale === 'en' ? classBrowserEn : classBrowserTh;
      const data = {
        classes: [{ id: 'selected', name: 'Synthetic class', status: 'active', teacher_id: teacherId, needs_admin_review: pending }],
        profiles: [{ id: 'teacher', display_name: 'Synthetic teacher', status: 'active' }], user_roles: [{ user_id: 'teacher', role: 'teacher' }],
        ...Object.fromEntries(['class_members', 'student_profiles', 'courses', 'course_versions', 'lessons', 'modules', 'class_courses', 'class_lesson_access',
          'lesson_progress', 'rooms', 'sessions', 'teaching_logs', 'attendance', 'pay_rates', 'payouts', 'audit_log'].map(table => [table, []])),
      } as unknown as OpsData;
      const identity = vi.spyOn(auth, 'useAuth').mockReturnValue({ locale, session: { user: { id: 'admin' } }, roles: ['admin'],
        profile: { id: 'admin', org_id: 'synthetic-org', status: 'active' } } as ReturnType<typeof auth.useAuth>);
      const render = (entry: string) => renderWithQuery(createElement(MemoryRouter, { initialEntries: [entry], children:
        createElement(ClassesTab, { data, admin: true, run: async () => true }) }));
      try {
        const html = render('/admin/classes?class=selected');
        const select = [...html.matchAll(/<select[^>]*name="teacher"[^>]*>[\s\S]*?<\/select>/g)].at(-1)?.[0] ?? '';
        expect(select).not.toBe('');
        expect(select.split('>')[0].includes('required=""')).toBe(pending);
        const unassigned = select.match(/<option[^>]*value=""[^>]*>/)?.[0] ?? '';
        expect(unassigned.includes('disabled=""')).toBe(pending);
        expect(unassigned.includes('selected=""')).toBe(teacherId === null);
        expect(html).toContain(pending ? copy.pendingTeacherHelp : copy.clearTeacherHelp);
        expect(html).toContain(`<span>${teacherId === 'missing-profile' ? (locale === 'en' ? 'Teacher details unavailable' : 'ไม่พบข้อมูลครู') : teacherId ? 'Synthetic teacher' : browser.noTeacher}</span>`);
        if (teacherId === 'missing-profile') expect(select).toContain('value="missing-profile" selected=""');
        expect(select).toContain(browser.noTeacher);
        const finder = render('/admin/classes');
        expect(finder).toContain(`<option value="${NO_TEACHER}">${browser.noTeacher}</option>`);
        expect(finder).toContain(`<div class="class-browser-time"><span>${teacherId === 'missing-profile' ? copy.teacherUnavailable : teacherId ? 'Synthetic teacher' : browser.noTeacher}</span>`);
        const quickTeacher = finder.match(/<select[^>]*name="teacher"[^>]*>[\s\S]*?<\/select>/)?.[0] ?? '';
        expect(quickTeacher).toContain(`>${browser.noTeacher}</option>`);
      } finally { identity.mockRestore(); }
    });
  }
});

describe('reviewed teacher class controls', () => {
  const copy = {
    en: {
      reset: 'Reset password', invite: 'Parent invite', create: 'Create students and print login cards',
      createButton: 'Create accounts',
      note: 'You can view your pupils here. Only admins add, move or remove pupils and create student accounts.',
    },
    th: {
      reset: 'รีเซ็ตรหัสผ่าน', invite: 'เชิญผู้ปกครอง', create: 'สร้างบัญชีนักเรียนและพิมพ์บัตรเข้าระบบ',
      createButton: 'สร้างบัญชี',
      note: 'ดูรายชื่อนักเรียนได้ที่นี่ เฉพาะผู้ดูแลเท่านั้นที่เพิ่ม ย้าย นำนักเรียนออก หรือสร้างบัญชีนักเรียนได้',
    },
  };

  for (const locale of ['en', 'th'] as const) {
    for (const status of ['active', 'paused'] as const) {
      it(`keeps pupil support but excludes account creation for a reviewed ${status} class (${locale})`, () => {
        const data = {
          classes: [{ id: 'reviewed-class', teacher_id: 'teacher', name: 'Synthetic reviewed class', status, needs_admin_review: false }],
          profiles: [{ id: 'teacher', display_name: 'Synthetic Teacher', status: 'active' }, { id: 'pupil', display_name: 'Synthetic Pupil', status: 'active' }],
          user_roles: [{ user_id: 'teacher', role: 'teacher' }],
          class_members: [{ class_id: 'reviewed-class', student_id: 'pupil' }],
          student_profiles: [{ user_id: 'pupil', username: 'synthetic.pupil', must_change_password: false }],
          courses: [], course_versions: [], lessons: [], modules: [], class_courses: [], class_lesson_access: [],
          lesson_progress: [], rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [], payouts: [], audit_log: [],
        } satisfies OpsData;
        // Mock only the signed-in identity. Render the real component and real localized copy;
        // the pupil/class fixture ensures this cannot pass through the teacher empty state.
        const identity = vi.spyOn(auth, 'useAuth').mockReturnValue({
          session: { user: { id: 'teacher' } }, locale, roles: ['teacher'],
          profile: { id: 'teacher', org_id: 'synthetic-org', display_name: 'Synthetic Teacher', locale, status: 'active' },
        } as ReturnType<typeof auth.useAuth>);
        try {
          const html = renderWithQuery(createElement(MemoryRouter, { children:
            createElement(ClassesTab, { data, admin: false, run: async () => true }) }));
          expect(html).toContain('<h2>Synthetic reviewed class</h2>');
          expect(html).toContain('Synthetic Pupil');
          expect(html).toContain('synthetic.pupil');
          expect(html).not.toMatch(/<textarea[^>]*name="students"/);
          expect(html).not.toContain(copy[locale].create);
          const buttonLabels = [...html.matchAll(/<button\b[^>]*>([^<]*)<\/button>/g)].map(match => match[1]);
          expect(buttonLabels).not.toContain(copy[locale].createButton);
          expect(html).toContain(`<button type="button">${copy[locale].reset}</button>`);
          // Owner #11777 Q6 a: only an admin makes or links parent accounts; a teacher has no parent button.
          expect(html).not.toContain(`<button type="button">${copy[locale].invite}</button>`);
          expect(html).not.toContain(`<button type="button">${(locale === 'en' ? parentLinkEn : parentLinkTh).open}</button>`);
          expect(html).toContain(copy[locale].note);
        } finally {
          identity.mockRestore();
        }
      });
    }
  }
});

describe('teacher class page (M5b)', () => {
  const data = (count: number) => ({
    classes: Array.from({ length: count }, (_, i) => ({ id: `class-${i}`, code: `SYN${String(i).padStart(3, '0')}`, teacher_id: 'teacher',
      name: `Synthetic class ${i}`, status: 'active', needs_admin_review: i === 1 })),
    profiles: [{ id: 'teacher', display_name: 'Synthetic Teacher', status: 'active' }, { id: 'pupil', display_name: 'Synthetic Pupil', status: 'active' }],
    user_roles: [{ user_id: 'teacher', role: 'teacher' }],
    class_members: [{ class_id: 'class-0', student_id: 'pupil' }],
    student_profiles: [{ user_id: 'pupil', username: 'synthetic.pupil', must_change_password: false }],
    courses: [], course_versions: [], lessons: [], modules: [], class_courses: [], class_lesson_access: [],
    lesson_progress: [], rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [], payouts: [], audit_log: [],
  }) as unknown as OpsData;
  const render = (count: number) => {
    const identity = vi.spyOn(auth, 'useAuth').mockReturnValue({
      session: { user: { id: 'teacher' } }, locale: 'en', roles: ['teacher'],
      profile: { id: 'teacher', org_id: 'synthetic-org', display_name: 'Synthetic Teacher', locale: 'en', status: 'active' },
    } as ReturnType<typeof auth.useAuth>);
    try { return renderWithQuery(createElement(MemoryRouter, { children: createElement(ClassesTab, { data: data(count), admin: false, run: async () => true }) })); }
    finally { identity.mockRestore(); }
  };

  it('switches classes with buttons and shows the admin class page tabs with teacher rights (a4-classpage)', () => {
    const html = render(2);
    const group = html.match(/<div class="admin-segments teacher-class-switch" role="group" aria-label="Class">([\s\S]*?)<\/div>/)?.[1] ?? '';
    expect(group.match(/<button /g)).toHaveLength(2);
    expect(group).toContain('aria-pressed="true">SYN000 · Synthetic class 0');
    expect(group).toContain(`SYN001 · Synthetic class 1<span>${workflowEn.reviewPending}</span>`);
    expect(html).not.toMatch(/<label class="ops-field teacher-class-switch">/);
    const tabs = [...html.matchAll(/role="tab"[^>]*>([^<]*)</g)].map(m => m[1]);
    expect(tabs).toEqual(['Overview', 'People (1)', 'Lessons', 'Meetings']);
    // Teacher rights: no add-pupils, course change or class edit, and no admin crumb.
    for (const adminOnly of ['admin-class-add', 'Change course', 'Edit class details', 'ops-class-crumb']) expect(html).not.toContain(adminOnly);
    expect(html).toContain('Synthetic Pupil');
  });

  it('keeps the labelled drop-down past twelve classes', () => {
    const html = render(13);
    expect(html).toContain('<label class="ops-field teacher-class-switch">Class<select>');
    expect(html).not.toContain('role="group" aria-label="Class"');
  });
});

describe('pending class discovery', () => {
  const data = {
    classes: [
      { id: 'reviewed-class', teacher_id: 'teacher', name: 'Reviewed class', status: 'active', needs_admin_review: false },
      { id: 'pending-class', teacher_id: 'teacher', name: 'Pending class', status: 'paused', needs_admin_review: true },
    ],
    profiles: [{ id: 'teacher', display_name: 'Synthetic Teacher', status: 'active' }, { id: 'pupil', display_name: 'Synthetic Pupil', status: 'active' }],
    user_roles: [{ user_id: 'teacher', role: 'teacher' }],
    class_members: [{ class_id: 'pending-class', student_id: 'pupil' }, { class_id: 'reviewed-class', student_id: 'pupil' }],
    student_profiles: [{ user_id: 'pupil', username: 'synthetic.pupil', must_change_password: false }],
    courses: [], course_versions: [], lessons: [], modules: [], class_courses: [], class_lesson_access: [],
    lesson_progress: [], rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [], payouts: [], audit_log: [],
  } satisfies OpsData;
  const render = (admin: boolean, url: string) => {
    const identity = vi.spyOn(auth, 'useAuth').mockReturnValue({
      session: { user: { id: 'teacher' } }, locale: 'en', roles: [admin ? 'admin' : 'teacher'],
      profile: { id: 'teacher', org_id: 'synthetic-org', display_name: 'Synthetic Teacher', locale: 'en', status: 'active' },
    } as ReturnType<typeof auth.useAuth>);
    try {
      return renderWithQuery(createElement(MemoryRouter, { initialEntries: [url], children:
        createElement(ClassesTab, { data, admin, run: async () => true }) }));
    } finally { identity.mockRestore(); }
  };

  it('starts with a visual list that labels pending classes before reviewed classes without opening a detail', () => {
    const html = render(true, '/admin/classes');
    expect(html).toContain('aria-label="Open Pending class"');
    expect(html.indexOf('data-class-id="pending-class"')).toBeGreaterThanOrEqual(0);
    expect(html.indexOf('data-class-id="pending-class"')).toBeLessThan(html.indexOf('data-class-id="reviewed-class"'));
    expect(html).toContain(`data-status="review">${classBrowserEn.statuses.review}</span>`);
    expect(html).not.toContain('class="ops-class-heading"');
    expect(html).not.toContain('>Confirm class</button>');
  });
  it('emphasizes confirmation after an admin explicitly opens a pending class', () => {
    const html = render(true, '/admin/classes?class=pending-class');
    expect(html).toContain('<h2 tabindex="-1">Pending class</h2>');
    expect(html).toMatch(/<button[^>]*class="primary"[^>]*>Confirm class<\/button>/);
  });
  it('preserves an explicit reviewed-class deep link after pending-first sorting', () => {
    const html = render(true, '/admin/classes?class=reviewed-class');
    expect(html).toContain('<h2 tabindex="-1">Reviewed class</h2>');
    expect(html).toContain(`>${classBrowserEn.back}</button>`);
    expect(html).not.toContain('>Confirm class</button>');
    expect(html).toContain('<span>1 student</span>');
  });
  it('shows paused and pending confirmation together without an empty teacher action group', () => {
    const html = render(false, '/teach/classes?class=pending-class');
    expect(html).toContain('data-status="paused">Paused</span>');
    expect(html).toContain('data-status="pending-review">Waiting for admin confirmation</span>');
    expect(html).toContain('Synthetic Pupil');
    expect(html).not.toContain('class="ops-student-actions"');
    // The class switch is a group since M5b; no other (empty action) group may appear.
    expect(html.replace('class="admin-segments teacher-class-switch" role="group"', '')).not.toContain('role="group"');
  });
});

describe('ops-first class screen (R9, MIGRATION_PLAN 7.6)', () => {
  const org = 'synthetic-org';
  const data = {
    classes: [
      { id: 'algo', teacher_id: 'teacher', name: 'Python Start Sat', status: 'active', needs_admin_review: false, learning_platform: 'algonova',
        code: 'ab123', branch: 'Samyan', weekly_pattern: [{ day: 6, start: '10:00', minutes: 90 }], starts_on: '2026-08-10', ends_on: null, source_ref: 'classdb:ab123' },
      { id: 'ours', teacher_id: 'teacher', name: 'Luau Lab', status: 'active', needs_admin_review: false, learning_platform: 'ours',
        code: null, branch: '', weekly_pattern: [], starts_on: null, ends_on: null, source_ref: null },
    ],
    profiles: [
      { id: 'teacher', display_name: 'Synthetic Teacher', status: 'active' },
      { id: 'roster', display_name: 'Synthetic Roster', status: 'roster_only' },
      { id: 'paused', display_name: 'Synthetic Paused', status: 'frozen' },
      { id: 'waiting', display_name: 'Synthetic Waiting', status: 'roster_only' },
    ],
    user_roles: [{ user_id: 'teacher', role: 'teacher' }],
    class_members: [{ class_id: 'algo', student_id: 'roster' }, { class_id: 'algo', student_id: 'paused' }, { class_id: 'ours', student_id: 'waiting' }],
    student_profiles: [
      { user_id: 'roster', username: null, must_change_password: true },
      { user_id: 'paused', username: 'synthetic.paused', must_change_password: false },
      { user_id: 'waiting', username: null, must_change_password: true },
    ],
    courses: [], course_versions: [{ id: 'v1', course_id: 'c1', version: 1, published: true }], lessons: [], modules: [], class_courses: [], class_lesson_access: [],
    lesson_progress: [], rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [], payouts: [], audit_log: [],
    person_refs: [{ person_id: 'roster', source_ref: 'reg:0123456789abcdef' }, { person_id: 'waiting', source_ref: 'new:fedcba9876543210' }],
  } satisfies OpsData;
  const render = (admin: boolean, url: string, locale: 'en' | 'th' = 'en', preview = false) => {
    const identity = vi.spyOn(auth, 'useAuth').mockReturnValue({
      session: { user: { id: 'teacher' } }, locale, roles: [admin ? 'admin' : 'teacher'],
      profile: { id: 'teacher', org_id: org, display_name: 'Synthetic Teacher', locale, status: 'active' },
    } as ReturnType<typeof auth.useAuth>);
    try {
      return renderWithQuery(createElement(MemoryRouter, { initialEntries: [url], children:
        createElement(ClassesTab, { data, admin, preview, run: async () => true }) }));
    } finally { identity.mockRestore(); }
  };
  const selectedTab = (html: string) => html.match(/role="tab"[^>]*aria-selected="true"[^>]*>([^<]*)</)?.[1];

  // P4·C review item 1 (Relief 10:52): the wizard's done-screen "Add pupils" opens the class at #accounts. On the new
  // class page the add buttons live on Overview (People only lists), so #accounts lands on Overview with the
  // "Make a new pupil account" form already open, not on an empty People table with no add button.
  it('an admin landing on #accounts (wizard Add pupils) sees Overview with the new-account form open', () => {
    const html = render(true, '/admin/classes?class=ours#accounts', 'en', true);
    expect(selectedTab(html)).toBe('Overview');
    const overview = html.slice(html.indexOf('role="tabpanel"'));
    expect(overview).toMatch(new RegExp(`aria-label="${classPageEn.overview.newAccounts}"[\\s\\S]*?<textarea name="students"`));
    // Without #accounts nothing opens by itself.
    expect(render(true, '/admin/classes?class=ours', 'en', true)).not.toContain('<textarea name="students"');
    // An Algonova class makes no new accounts: it opens "Add a pupil at the school" instead.
    expect(render(true, '/admin/classes?class=algo#accounts', 'en', true)).toContain(`aria-label="${classPageEn.overview.addExisting}"`);
  });
  it('splits the new admin class page into Overview, People and Lessons (an admin\'s #accounts opens Overview: item 1)', () => {
    const html = render(true, '/admin/classes?class=ours', 'en', true);
    expect(html).toContain('role="tablist"');
    expect(selectedTab(html)).toBe('Overview');
    expect(html).toContain('>People (1)</button>');
    expect(html).toContain('>Lessons</button>');
    expect(html).toContain('>Meetings</button>');
    expect(html).not.toContain('class="ops-class-jump"');
    // P4·C item 1: an admin's #accounts lands on Overview, where the add buttons are (tested above).
    expect(selectedTab(render(true, '/admin/classes?class=ours#accounts', 'en', true))).toBe('Overview');
    expect(selectedTab(render(true, '/admin/classes?class=ours#lesson-access', 'en', true))).toBe('Lessons');
    expect(html).toContain(opsEn.lessonAccess);
    // P4·C: the course form and the new-accounts form open from labelled buttons on the Overview (nothing lost, no plain text).
    for (const button of [classPageEn.overview.changeCourse, classPageEn.overview.newAccounts, classPageEn.overview.addExisting])
      expect(html).toMatch(new RegExp(`<button[^>]*>(<span[^>]*>[\\s\\S]*?</span>)?<span>${button}</span>`));
  });
  it('keeps the same pupil actions behind a Manage menu, and no Lessons tab or new accounts for Algonova', () => {
    const html = render(true, '/admin/classes?class=algo', 'en', true);
    expect(html).not.toContain('>Lessons</button>');
    expect(html).not.toContain('New pupil accounts');
    const row = rowOf(html, 'Synthetic Paused');
    expect(row).toContain('<details class="admin-row-menu"><summary>Manage<span class="school-today-sr-only">: Synthetic Paused</span></summary>');
    expect(row).toContain(`>${opsEn.pauseAgain}</button>`);
  });
  it('leaves the class page unchanged when the new view is off', () => {
    const html = render(true, '/admin/classes?class=ours');
    expect(html).not.toContain('role="tablist"');
    expect(html).toContain('class="ops-class-jump"');
    expect(html).not.toContain('admin-row-menu');
  });
  it('hides "Open on a set date, or change many at once" when the class has no lessons (G9 minor 2), in EN and TH', () => {
    const en = render(true, '/admin/classes?class=ours#lesson-access', 'en', true);
    expect(en).toContain(classPageEn.noLessons);
    expect(en).not.toContain(classPageEn.timedOpen);
    const th = render(true, '/admin/classes?class=ours#lesson-access', 'th', true);
    expect(th).toContain(classPageTh.noLessons);
    expect(th).not.toContain(classPageTh.timedOpen);
  });
  const rowOf = (html: string, name: string) => {
    const start = html.indexOf(`<th scope="row">${name}`);
    return html.slice(start, html.indexOf('</tr>', start));
  };

  it('shows an Algonova class by code, badge, branch, weekly time and dates, without course, lesson or login panels', () => {
    const html = render(true, '/admin/classes?class=algo');
    expect(html).toContain('<h2 tabindex="-1">Python Start Sat</h2>');
    expect(html).toContain('data-status="algonova">Learns on learn.algonova.id</span>');
    expect(html).toContain(opsEn.algonovaHelp);
    expect(html).toContain('<strong>ab123</strong>');
    expect(html).toContain('<span>Samyan</span>');
    expect(html).toContain('<span>Sat 10:00–11:30</span>');
    expect(html).toContain('<span>from 10 Aug 2026</span>');
    for (const hidden of [opsEn.assignCourse, opsEn.createStudents, opsEn.lessonAccess]) expect(html).not.toContain(hidden);
  });
  it('keeps the course, lesson and login panels for a class that learns here', () => {
    const html = render(true, '/admin/classes?class=ours');
    for (const shown of [opsEn.assignCourse, opsEn.createStudents, opsEn.lessonAccess]) expect(html).toContain(shown);
    expect(html).not.toContain('data-status="algonova"');
    expect(html).toContain(`<span>${opsEn.noWeekly}</span>`);
  });
  it('shows a pupil without a login as "No login" with a short ref, and offers no account action for them', () => {
    const row = rowOf(render(true, '/admin/classes?class=algo'), 'Synthetic Roster');
    expect(row).toContain('<small>reg:012345</small>');
    expect(row).toContain(`<td>${opsEn.noLogin}</td>`);
    for (const action of [opsEn.resetPassword, opsEn.parentInvite, opsEn.freeze, opsEn.unfreeze, opsEn.pauseAgain]) expect(row).not.toContain(`>${action}</button>`);
    expect(row).toContain('>Remove from this class</button>');
  });
  it('offers "Pause again" next to "Resume account" for a paused pupil', () => {
    const row = rowOf(render(true, '/admin/classes?class=algo'), 'Synthetic Paused');
    expect(row).toContain(`>${opsEn.unfreeze}</button>`);
    expect(row).toContain(`>${opsEn.pauseAgain}</button>`);
  });
  it('lets an admin add a pupil without a login, and pick a no-login pupil from another class by short ref', () => {
    const html = render(true, '/admin/classes?class=algo');
    expect(html).toContain(`<summary>${opsEn.addNoLogin}</summary>`);
    expect(html).toContain('<input required="" maxLength="100" autoComplete="off" name="display_name"/>');
    expect(html).toContain('<option value="waiting">Synthetic Waiting · new:fedcba · No login</option>');
    expect(html).not.toContain('<option value="paused">Synthetic Paused');
  });
  it('gives a teacher no admin tools, and no account action for a pupil without a login', () => {
    const html = render(false, '/teach/classes?class=algo');
    expect(html).not.toContain(opsEn.addNoLogin);
    expect(html).not.toContain('role="search"');
    expect(rowOf(html, 'Synthetic Roster')).not.toContain('<button');
    // No empty action group either (Claude 02:18 R9 P3 #4).
    expect(rowOf(html, 'Synthetic Roster')).not.toContain('role="group"');
  });
  it('offers no reset or invite for a paused pupil, and keeps Pause again secondary with its reason (Claude 02:18 R9 P3 #1, #2)', () => {
    const row = rowOf(render(true, '/admin/classes?class=algo'), 'Synthetic Paused');
    for (const action of [opsEn.resetPassword, opsEn.parentInvite]) expect(row).not.toContain(`>${action}</button>`);
    expect(row).toContain(`>${opsEn.unfreeze}</button>`);
    expect(row).toMatch(new RegExp(`class="ops-quiet" aria-describedby="([^"]+)">${opsEn.pauseAgain}</button><small id="\\1"`));
    expect(row).toContain(opsEn.pauseAgainHelp);
    expect(row.indexOf(opsEn.unfreeze)).toBeLessThan(row.indexOf(opsEn.pauseAgain));
  });
  it('searches classes in the page (not the URL) and shows the count', () => {
    const html = render(true, '/admin/classes');
    expect(html).toMatch(new RegExp(`class="ops-class-finder class-browser-filters" role="search" aria-label="${opsEn.classFinder}"`));
    expect(html).toContain('<span>Samyan</span><strong>1</strong>');
    expect(html).toContain(classBrowserEn.range(1, 2, 2));
    expect(html).not.toContain('class="ops-class-heading"');
  });
  it('warns against pupil names in the class name and asks for the ops-first fields (th)', () => {
    const html = render(true, '/admin/classes', 'th');
    expect(html).toContain(opsTh.classNameHelp);
    expect(html).toContain(String.raw`pattern="[A-Za-z0-9][A-Za-z0-9._\-]*"`);
    expect(html).toContain('<option value="Ekkamai">Ekkamai</option>');
    expect(html).toContain(`<option value="ours" selected="">${opsTh.platformOurs}</option>`);
    expect(html).toContain(`<option value="algonova">${opsTh.learnsOnAlgonova}</option>`);
  });
});

describe('teacher accounts panel (Claude 30 Sep 03:13 R14 P2 #2)', () => {
  const data = {
    classes: [], class_members: [], student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [], class_courses: [],
    class_lesson_access: [], lesson_progress: [], rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [], payouts: [], audit_log: [],
    profiles: [
      { id: 'me', display_name: 'Synthetic Admin', status: 'active' },
      { id: 't-active', display_name: 'Synthetic Teacher A', status: 'active' },
      { id: 't-paused', display_name: 'Synthetic Teacher B', status: 'frozen' },
      { id: 'parent', display_name: 'Synthetic Parent', status: 'active' },
    ],
    user_roles: [{ user_id: 'me', role: 'admin' }, { user_id: 'me', role: 'teacher' }, { user_id: 't-active', role: 'teacher' },
      { user_id: 't-paused', role: 'teacher' }, { user_id: 'parent', role: 'parent' }],
  } satisfies OpsData;
  const render = (admin: boolean) => {
    const identity = vi.spyOn(auth, 'useAuth').mockReturnValue({
      session: { user: { id: 'me' } }, locale: 'en', roles: admin ? ['admin', 'teacher'] : ['teacher'],
      profile: { id: 'me', org_id: 'synthetic-org', display_name: 'Synthetic Admin', locale: 'en', status: 'active' },
    } as ReturnType<typeof auth.useAuth>);
    try {
      return renderWithQuery(createElement(MemoryRouter, { initialEntries: ['/admin/classes'], children: createElement(ClassesTab, { data, admin, run: async () => true }) }));
    } finally { identity.mockRestore(); }
  };
  const item = (html: string, name: string) => { const start = html.indexOf(`<strong>${name}</strong>`); return html.slice(start, html.indexOf('</li>', start)); };
  it('lets an admin pause an active teacher, and resume or pause again a paused one, but never their own account', () => {
    const html = render(true);
    expect(html).toContain(`<summary>${opsEn.staffAccounts}</summary>`);
    expect(item(html, 'Synthetic Teacher A')).toContain(`>${opsEn.freeze}</button>`);
    expect(item(html, 'Synthetic Teacher A')).toContain(`>${opsEn.accountActive}</span>`);
    const paused = item(html, 'Synthetic Teacher B');
    expect(paused).toContain(`>${opsEn.unfreeze}</button>`);
    expect(paused).toContain(`>${opsEn.pauseAgain}</button>`);
    expect(paused).toContain(opsEn.pauseAgainStaffHelp);
    expect(item(html, 'Synthetic Admin')).not.toContain('<button');
    expect(html).not.toContain('<strong>Synthetic Parent</strong>');
  });
  it('shows no teacher accounts panel to a teacher', () => {
    expect(render(false)).not.toContain(opsEn.staffAccounts);
  });
});

describe("the class form's teacher select (Claude 09:04 P3 #8)", () => {
  for (const [locale, copy] of [['en', opsEn], ['th', opsTh]] as const) {
    it(`puts the paused marker first for the class's paused teacher, as the calendar does (${locale})`, () => {
      const data = {
        classes: [{ id: 'c1', teacher_id: 'teacher', name: 'Synthetic class', status: 'active', needs_admin_review: false }],
        profiles: [{ id: 'teacher', display_name: 'Synthetic Teacher', status: 'frozen' }, { id: 'other', display_name: 'Synthetic Other', status: 'active' }],
        user_roles: [{ user_id: 'teacher', role: 'teacher' }, { user_id: 'other', role: 'teacher' }, { user_id: 'admin', role: 'admin' }],
        class_members: [], student_profiles: [],
        courses: [], course_versions: [], lessons: [], modules: [], class_courses: [], class_lesson_access: [],
        lesson_progress: [], rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [], payouts: [], audit_log: [],
      } satisfies OpsData;
      const identity = vi.spyOn(auth, 'useAuth').mockReturnValue({
        session: { user: { id: 'admin' } }, locale, roles: ['admin'],
        profile: { id: 'admin', org_id: 'synthetic-org', display_name: 'Synthetic Admin', locale, status: 'active' },
      } as ReturnType<typeof auth.useAuth>);
      try {
        const html = renderWithQuery(createElement(MemoryRouter, { initialEntries: ['/admin/classes?class=c1'], children: createElement(ClassesTab, { data, admin: true, run: async () => true }) }));
        expect(html).toContain(`<option value="teacher" selected="">${copy.frozen} · Synthetic Teacher</option>`);
        expect(html).toContain('<option value="other">Synthetic Other</option>');
        expect(html).not.toContain(`Synthetic Teacher · ${copy.frozen}`);
      } finally { identity.mockRestore(); }
    });
  }
});

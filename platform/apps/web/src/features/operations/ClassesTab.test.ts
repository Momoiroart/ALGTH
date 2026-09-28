import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../auth/AuthProvider';
import * as auth from '../auth/AuthProvider';
import { ClassesTab } from './ClassesTab';
import type { OpsData } from './useOps';

// Render the actual workspace with an empty organization rather than a replica model.
describe('class workspace empty state', () => {
  const data = {
    classes: [], profiles: [{ id: 'teacher', display_name: 'Demo Teacher', status: 'active' }],
    user_roles: [{ user_id: 'teacher', role: 'teacher' }], class_members: [], student_profiles: [],
    courses: [], course_versions: [], lessons: [], modules: [], class_courses: [], class_lesson_access: [],
    lesson_progress: [], rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [], payouts: [], audit_log: [],
  } satisfies OpsData;
  const render = (admin: boolean) => renderToStaticMarkup(createElement(MemoryRouter, {children:createElement(AuthProvider, { locale: 'en', children:
    createElement(ClassesTab, { data, admin, run: async () => true }) })}));
  it('allows an admin to create the first class using an available teacher', () => {
    const html = render(true);
    expect(html).toContain('Create class');
    expect(html.match(/<input[^>]*name="name"[^>]*>/)?.[0]).toContain('required=""');
    expect(html).toMatch(/<select[^>]*name="teacher"[^>]*required=""/);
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
          const html = renderToStaticMarkup(createElement(MemoryRouter, { children:
            createElement(ClassesTab, { data, admin: false, run: async () => true }) }));
          expect(html).toContain('<h2>Synthetic reviewed class</h2>');
          expect(html).toContain('Synthetic Pupil');
          expect(html).toContain('synthetic.pupil');
          expect(html).not.toMatch(/<textarea[^>]*name="students"/);
          expect(html).not.toContain(copy[locale].create);
          const buttonLabels = [...html.matchAll(/<button\b[^>]*>([^<]*)<\/button>/g)].map(match => match[1]);
          expect(buttonLabels).not.toContain(copy[locale].createButton);
          expect(html).toContain(`<button type="button">${copy[locale].reset}</button>`);
          expect(html).toContain(`<button type="button">${copy[locale].invite}</button>`);
          expect(html).toContain(copy[locale].note);
        } finally {
          identity.mockRestore();
        }
      });
    }
  }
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
      return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [url], children:
        createElement(ClassesTab, { data, admin, run: async () => true }) }));
    } finally { identity.mockRestore(); }
  };

  it('defaults to a labelled pending class before reviewed classes and emphasizes confirmation', () => {
    const html = render(true, '/admin/classes');
    expect(html).toContain('<option value="pending-class" selected="">Pending class · Waiting for admin confirmation</option>');
    expect(html.indexOf('value="pending-class"')).toBeLessThan(html.indexOf('value="reviewed-class"'));
    expect(html).toMatch(/<button[^>]*class="primary"[^>]*>Confirm class<\/button>/);
  });
  it('preserves an explicit reviewed-class deep link after pending-first sorting', () => {
    const html = render(true, '/admin/classes?class=reviewed-class');
    expect(html).toContain('<h2>Reviewed class</h2>');
    expect(html).toContain('<option value="reviewed-class" selected="">Reviewed class</option>');
    expect(html).toContain('<span>1 student</span>');
  });
  it('shows paused and pending confirmation together without an empty teacher action group', () => {
    const html = render(false, '/teach/classes?class=pending-class');
    expect(html).toContain('data-status="paused">Paused</span>');
    expect(html).toContain('data-status="pending-review">Waiting for admin confirmation</span>');
    expect(html).toContain('Synthetic Pupil');
    expect(html).not.toContain('class="ops-student-actions"');
    expect(html).not.toContain('role="group"');
  });
});

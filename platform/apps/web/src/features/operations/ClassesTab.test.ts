import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../auth/AuthProvider';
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

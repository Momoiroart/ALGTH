import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { ClassesTab } from './ClassesTab';
import { opsEn } from '../../i18n/ops.en';
import { workflowEn } from '../../i18n/workflow.en';
import type { OpsData } from './useOps';
const mock = vi.hoisted(() => ({ error: { code: '22023', message: 'Teacher not eligible for course' } }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', status: 'ready', roles: ['admin'], session: { user: { id: 'admin' } }, profile: { org_id: 'org', status: 'active' } }) }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc: async () => ({ data: [], error: null }),
  from: () => ({ update: () => ({ eq: () => ({ eq: async () => ({ error: mock.error }) }) }) }) }) }));
vi.mock('./ClassDetailsPanel', () => ({ ClassDetailsPanel: () => null, ClassDetailsEditor: () => null }));
vi.mock('./ClassCoursePicker', () => ({ ClassCoursePicker: () => null }));
const data = { ...Object.fromEntries(['class_members', 'student_profiles', 'courses', 'course_versions', 'lessons', 'modules', 'class_courses', 'class_lesson_access',
  'lesson_progress', 'rooms', 'sessions', 'teaching_logs', 'attendance', 'pay_rates', 'payouts', 'audit_log'].map(t => [t, []])),
  classes: [{ id: 'class', org_id: 'org', name: 'Synthetic', teacher_id: 'teacher', status: 'active', learning_platform: 'ours' }],
  profiles: [{ id: 'teacher', display_name: 'Synthetic teacher', status: 'active' }], user_roles: [{ user_id: 'teacher', role: 'teacher' }],
} as unknown as OpsData;
let root: Root | undefined, cache: QueryClient;
const originalFormData = globalThis.FormData;
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; cache?.clear(); globalThis.FormData = originalFormData; resetDom(); });
afterAll(removeDom);
it.each(['teacher', 'frozen', 'code'])('routes a class save refusal to the relevant %s field', async kind => {
  const field = kind === 'code' ? 'code' : 'teacher';
  mock.error = kind === 'frozen' ? { code: '42501', message: 'Class teacher not allowed' } : field === 'teacher' ? { code: '22023', message: 'Teacher not eligible for course' } : { code: '23505', message: 'Class code already used' };
  globalThis.FormData = class { get(name: string) { return ({ name: 'Synthetic', teacher: 'teacher', status: 'active', learning_platform: 'ours', code: 'demo1' } as Record<string, string>)[name] ?? ''; } } as unknown as typeof FormData;
  cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(QueryClientProvider, { client: cache }, createElement(MemoryRouter, { initialEntries: ['/admin/classes?class=class'] },
    createElement(ClassesTab, { data, admin: true, run: async work => !(await work()).error })))); await settle(); });
  const form = find(e => e.tagName === 'FORM' && e.textContent.includes(workflowEn.saveClass));
  if (!form) throw new Error('Manage class form missing');
  await act(async () => { reactProps(form!).onSubmit({ preventDefault() {}, currentTarget: form }); await settle(); });
  const target = find(e => ['INPUT', 'SELECT'].includes(e.tagName) && form.contains(e) && reactProps(e).name === field);
  if (!target) throw new Error('Manage class field missing');
  expect(dom.document.activeElement === target).toBe(true);
  expect(reactProps(target)['aria-invalid']).toBe(true);
  if (field === 'teacher') {
    expect(target.parentElement?.textContent).toContain(kind === 'frozen' ? opsEn.errors.teacherNotAllowed : opsEn.courseTeacherIneligible);
    expect(reactProps(target)['aria-describedby']).toMatch(/-manage-note/);
    const code = find(e => e.tagName === 'INPUT' && form.contains(e) && reactProps(e).name === 'code');
    expect(reactProps(code)['aria-describedby']).not.toMatch(/-manage-note/);
  }
});

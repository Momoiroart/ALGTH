import { dom, find, resetDom, removeDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { AdminWorkspaceContext } from './admin-v2/useAdminWorkspace';
import { OperationsPage } from './OperationsPage';
import { ClassesTab } from './ClassesTab';
vi.mock('./useOps', async importOriginal => ({
  ...await importOriginal<typeof import('./useOps')>(),
  useOpsData: () => ({ data, isPending: false, isError: false, isFetching: false, refetch: async () => undefined }),
  useOpsAction: () => ({ run: async () => true, busy: false, message: null }),
}));
import type { OpsData } from './useOps';
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', roles: ['admin'], session: { user: { id: 'admin' } }, profile: { org_id: 'org' } }) }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc: async () => ({ data: [], error: null }) }) }));
vi.mock('./pagedRead', async importOriginal => ({
  ...await importOriginal<typeof import('./pagedRead')>(),
  readAllRows: async () => [{ guardian_id: 'parent', student_id: 'student', org_id: 'org', verified_at: '2026-10-01' }],
}));
let root: Root | undefined, client: QueryClient;
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); resetDom(); });
afterAll(removeDom);
const data = {
  ...Object.fromEntries(['classes', 'profiles', 'user_roles', 'class_members', 'student_profiles', 'courses', 'course_versions', 'lessons', 'modules', 'class_courses', 'class_lesson_access', 'lesson_progress', 'rooms', 'sessions', 'teaching_logs', 'attendance', 'pay_rates', 'payouts', 'audit_log'].map(key => [key, []])),
  profiles: [{ id: 'teacher', display_name: 'Demo Teacher', status: 'active', org_id: 'org' }, { id: 'parent', display_name: 'Demo Parent', status: 'active', org_id: 'org' }, { id: 'student', display_name: 'Demo Pupil', status: 'active', org_id: 'org' }],
  user_roles: [{ user_id: 'teacher', role: 'teacher', org_id: 'org' }, { user_id: 'parent', role: 'parent', org_id: 'org' }],
  classes: [{ id: 'class', name: 'Demo Class', status: 'active', teacher_id: 'teacher', org_id: 'org' }],
  class_members: [{ class_id: 'class', student_id: 'student', org_id: 'org' }], student_profiles: [{ user_id: 'student', username: 'demo.pupil' }],
} as unknown as OpsData;
async function mount(url: string, enabled = true) {
  resetDom(); const container = dom.document.createElement('div'); dom.document.body.appendChild(container); root = createRoot(container as unknown as HTMLElement);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => { root!.render(createElement(AdminWorkspaceContext.Provider, { value: { enabled, toggle() {}, setEnabled() {} } }, createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: [url] }, enabled ? createElement(OperationsPage, { admin: true }) : createElement(ClassesTab, { data, admin: true, preview: false, run: async () => true }))))); await settle(); });
  await act(async () => { await settle(); });
}
describe('audit account links through the operations routes', () => {
  it.each([
    ['teacher', '/admin/classes?account=teacher#staff-accounts'],
    ['parent', '/admin/families?account=parent'],
    ['parent', '/admin/classes?account=parent#families'],
    ['student', '/admin/classes?class=class&account=student#accounts'],
  ])('reveals and focuses the named %s at its existing destination', async (id, url) => {
    await mount(url);
    const row = find(e => e.getAttribute('id') === `account-${id}`)!;
    expect(row).toBeTruthy(); expect(dom.document.activeElement).toBe(row);
    if (id === 'parent') {
      expect(row.textContent).toContain('Demo Pupil');
      expect(row.textContent).toContain('Demo Class');
      expect(find(e => e.getAttribute('data-area') === 'families')).toBeFalsy();
    }
    for (let parent = row.parentElement; parent; parent = parent.parentElement) {
      if (!(parent instanceof dom.FakeElement)) throw new Error('Expected an element ancestor');
      expect(parent.getAttribute('hidden')).toBeNull();
      if (parent.tagName === 'DETAILS') expect((parent as unknown as HTMLDetailsElement).open).toBe(true);
    }
  });
  it.each(['teacher', 'parent'])('keeps a saved %s link usable with the workspace off', async id => {
    await mount(`/admin/classes?account=${id}#${id === 'teacher' ? 'staff-accounts' : 'families'}`, false);
    expect(dom.document.activeElement).toBe(find(e => e.getAttribute('id') === `account-${id}`));
  });
  it('does not manufacture a missing account row', async () => {
    await mount('/admin/classes?account=deleted#staff-accounts');
    expect(find(e => e.getAttribute('id') === 'account-deleted')).toBeFalsy();
  });
});

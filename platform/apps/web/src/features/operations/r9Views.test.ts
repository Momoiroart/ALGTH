import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../auth/AuthProvider';
import * as auth from '../auth/AuthProvider';
import { opsEn } from '../../i18n/ops.en';
import { teacherAccountsEn } from '../../i18n/teacherAccounts.en';
import type { OpsData } from './useOps';

// R9 wiring (Claude 02:18 R9 P3 #12): what a hosted teacher and a school with its switches off actually see.
const site = vi.hoisted(() => ({ hosted: false, client: null as unknown }));
vi.mock('./classFacts', async (importOriginal) => ({ ...(await importOriginal<typeof import('./classFacts')>()), teacherIncomeShown: () => !site.hosted }));
vi.mock('../../lib/backend-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/backend-client')>()), getSupabaseClient: async () => site.client,
}));
const empty = (): OpsData => ({
  classes: [], profiles: [], user_roles: [], class_members: [], student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [],
  class_courses: [], class_lesson_access: [], lesson_progress: [], rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [],
  payouts: [], audit_log: [],
});
vi.mock('./useOps', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./useOps')>()),
  useOpsData: () => ({ isPending: false, isError: false, data: empty(), refetch: async () => undefined }),
}));
afterEach(() => { site.hosted = false; site.client = null; });

const render = (path: string, node: ReactNode) => renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() },
  createElement(MemoryRouter, { initialEntries: [path] }, createElement(AuthProvider, { locale: 'en', children: node }))));

// The first render imports the whole operations page; under a full run that can pass 5 s.
describe('R9 views', { timeout: 30_000 }, () => {
  it("hides a hosted teacher's My income tile and tab, and sends /teach/income home", async () => {
    const { OperationsHome } = await import('./OperationsHome');
    const { OperationsPage } = await import('./OperationsPage');
    expect(render('/teach', createElement(OperationsHome, {}))).toContain('href="/teach/income"');
    expect(render('/teach/classes', createElement(OperationsPage, {}))).toContain('href="/teach/income"');
    site.hosted = true;
    expect(render('/teach', createElement(OperationsHome, {}))).not.toContain('href="/teach/income"');
    expect(render('/teach/classes', createElement(OperationsPage, {}))).not.toContain('href="/teach/income"');
    expect(render('/teach/income', createElement(OperationsPage, {}))).toBe('');
    // Admins keep pay on any site.
    expect(render('/admin', createElement(OperationsHome, { admin: true }))).toContain('href="/admin/pay"');
  });
  it('shows the pay lock only while the school allows it, and hides it when the settings could not be read', async () => {
    const { PayTab } = await import('./PayTab');
    const pay = (settings: OpsData['ops_settings']) => render('/admin/pay', createElement(PayTab, { data: { ...empty(), ops_settings: settings }, run: async () => true, admin: true }));
    expect(pay([])).toContain(opsEn.lockPeriod);
    expect(pay([{ pay_locks_enabled: true }])).toContain(opsEn.lockPeriod);
    expect(pay([{ pay_locks_enabled: false }])).not.toContain(opsEn.lockPeriod);
    expect(pay(null)).not.toContain(opsEn.lockPeriod);
  });
  it('keeps the finder, the new-class form and the accounts panel in the same order whether or not a class is shown (P2)', async () => {
    const { ClassesTab } = await import('./ClassesTab');
    const classes = [{ id: 'c1', name: 'Synthetic A', status: 'active', teacher_id: 't1' }, { id: 'c2', name: 'Synthetic B', status: 'active', teacher_id: 't1' }];
    const data = { ...empty(), classes, profiles: [{ id: 't1', display_name: 'Synthetic Teacher', status: 'active' }], user_roles: [{ user_id: 't1', role: 'teacher' }] };
    const identity = vi.spyOn(auth, 'useAuth').mockReturnValue({
      session: { user: { id: 't1' } }, locale: 'en', roles: ['admin'],
      profile: { id: 't1', org_id: 'synthetic-org', display_name: 'Synthetic Admin', locale: 'en', status: 'active' },
    } as ReturnType<typeof auth.useAuth>);
    let html = '';
    try { html = render('/admin/classes', createElement(ClassesTab, { data, admin: true, run: async () => true })); } finally { identity.mockRestore(); }
    const at = (text: string) => html.indexOf(text);
    expect(at('role="search"')).toBeGreaterThanOrEqual(0);
    expect(at('role="search"')).toBeLessThan(at(opsEn.newClass));
    expect(at(opsEn.newClass)).toBeLessThan(at(teacherAccountsEn.title));
    expect(at(teacherAccountsEn.title)).toBeLessThan(at('ops-class-heading'));
    // The live count is a sentence, not '2 / 2'.
    expect(html).toContain('Showing 2 of 2 classes');
    expect(html).not.toContain('2 / 2');
  });
});

describe('R9 views, no class shown', { timeout: 30_000 }, () => {
  it('keeps the new-class form before the accounts panel when no class is shown, as when one is (P2)', async () => {
    const { ClassesTab } = await import('./ClassesTab');
    const identity = vi.spyOn(auth, 'useAuth').mockReturnValue({
      session: { user: { id: 't1' } }, locale: 'en', roles: ['admin'],
      profile: { id: 't1', org_id: 'synthetic-org', display_name: 'Synthetic Admin', locale: 'en', status: 'active' },
    } as ReturnType<typeof auth.useAuth>);
    let html = '';
    try { html = render('/admin/classes', createElement(ClassesTab, { data: empty(), admin: true, run: async () => true })); } finally { identity.mockRestore(); }
    expect(html.indexOf(opsEn.newClass)).toBeGreaterThanOrEqual(0);
    expect(html.indexOf(opsEn.newClass)).toBeLessThan(html.indexOf(teacherAccountsEn.title));
  });
});

describe('edge() codes (P3 #12)', () => {
  const invoke = (result: unknown) => { site.client = { functions: { invoke: async () => result } }; };
  it("takes the function's refusal code from the body or the error response, and nothing else", async () => {
    const { edge } = await import('./useOps');
    invoke({ data: { ok: false, error: 'account_not_eligible' }, error: null });
    await expect(edge('reset-student-password', {})).rejects.toMatchObject({ code: 'account_not_eligible' });
    invoke({ data: null, error: { context: new Response(JSON.stringify({ error: 'class_external_platform' }), { status: 409 }) } });
    await expect(edge('provision-students', {})).rejects.toMatchObject({ code: 'class_external_platform' });
    invoke({ data: null, error: { context: new Response(JSON.stringify({ error: 'Synthetic Value 42' }), { status: 400 }) } });
    await expect(edge('bulk-people', {})).rejects.toMatchObject({ code: 'edge_failed' });
    invoke({ data: null, error: { context: new Response('not json', { status: 500 }) } });
    await expect(edge('bulk-people', {})).rejects.toMatchObject({ code: 'edge_failed' });
    invoke({ data: { ok: true, people: [] }, error: null });
    await expect(edge('bulk-people', {})).resolves.toEqual({ ok: true, people: [] });
  });
});

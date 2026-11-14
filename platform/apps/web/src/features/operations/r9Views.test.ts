import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../auth/AuthProvider';
import * as auth from '../auth/AuthProvider';
import { opsEn } from '../../i18n/ops.en';
import { teacherAccountsEn } from '../../i18n/teacherAccounts.en';
import { workflowEn } from '../../i18n/workflow.en';
import { classBrowserEn } from '../../i18n/class-browser.en';
import type { OpsData, Row } from './useOps';

// R9 wiring (Claude 02:18 R9 P3 #12): what a hosted teacher and a school with its switches off actually see.
const site = vi.hoisted(() => ({ hosted: false, client: null as unknown, opsError: false }));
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
  useOpsData: () => site.opsError ? { isPending: false, isError: true, isFetching: false, data: undefined, refetch: async () => undefined }
    : { isPending: false, isError: false, data: empty(), refetch: async () => undefined },
}));
afterEach(() => { site.hosted = false; site.client = null; site.opsError = false; });

const render = (path: string, node: ReactNode, client = new QueryClient()) => renderToStaticMarkup(createElement(QueryClientProvider, { client },
  createElement(MemoryRouter, { initialEntries: [path] }, createElement(AuthProvider, { locale: 'en', children: node }))));

// The first render imports the whole operations page; under a full run that can pass 5 s.
describe('R9 views', { timeout: 30_000 }, () => {
  it('G9: says the school data could not load and offers Retry, in English and Thai', async () => {
    const { OperationsPage } = await import('./OperationsPage');
    const { opsTh } = await import('../../i18n/ops.th');
    site.opsError = true;
    const en = render('/teach/classes', createElement(OperationsPage, {}));
    expect(en).toContain('<p role="alert">' + opsEn.loadError + '</p>');
    expect(en).toContain('>' + opsEn.retry + '</button>');
    const th = renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() },
      createElement(MemoryRouter, { initialEntries: ['/teach/classes'] }, createElement(AuthProvider, { locale: 'th', children: createElement(OperationsPage, {}) }))));
    expect(th).toContain(opsTh.loadError);
    expect(th).toContain(opsTh.retry);
  });

  it("hides a hosted teacher's My income tile and tab, and sends /teach/income home", async () => {
    const { OperationsHome } = await import('./OperationsHome');
    const { OperationsPage } = await import('./OperationsPage');
    expect(render('/teach', createElement(OperationsHome, {}))).toContain('href="/teach/income"');
    // The teacher's tab strip moved into the side menu (school look); school-shell.test covers the link there.
    expect(render('/teach/classes', createElement(OperationsPage, {}))).not.toContain('ops-tabs');
    site.hosted = true;
    expect(render('/teach', createElement(OperationsHome, {}))).not.toContain('href="/teach/income"');
    expect(render('/teach/classes', createElement(OperationsPage, {}))).not.toContain('href="/teach/income"');
    expect(render('/teach/income', createElement(OperationsPage, {}))).toBe('');
    // G9: Audit is admin-only, so a teacher's /teach/audit goes home like the other admin pages.
    expect(render('/teach/audit', createElement(OperationsPage, {}))).toBe('');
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
    try {
      // Default browsing and an explicitly opened detail keep the same keyed tools in the same order.
      for (const path of ['/admin/classes', '/admin/classes?class=c1']) {
        const html = render(path, createElement(ClassesTab, { data, admin: true, run: async () => true }));
        const at = (text: string) => html.indexOf(text);
        expect(at('class="ops-class-browser"')).toBeGreaterThanOrEqual(0);
        expect(at('class="ops-class-browser"')).toBeLessThan(at(opsEn.newClass));
        expect(at(opsEn.newClass)).toBeLessThan(at(teacherAccountsEn.title));
        if (path.includes('?class=')) expect(at(teacherAccountsEn.title)).toBeLessThan(at('ops-class-heading'));
        else {
          expect(html).not.toContain('class="ops-class-heading"');
          expect(at('role="search"')).toBeGreaterThanOrEqual(0);
          expect(at('role="search"')).toBeLessThan(at(opsEn.newClass));
          // The live count includes what is being counted, not a bare '2 / 2'.
          expect(html).toContain(classBrowserEn.range(1, 2, 2));
        }
        // A teacher who leaves and a lost phone are two cases with their own steps (Claude 05:07 P2 #1).
        expect(html).toContain(opsEn.staffAccountsHelp);
        expect(html).toContain(opsEn.staffLostPhoneHelp);
        expect(html).not.toContain('2 / 2');
      }
    } finally { identity.mockRestore(); }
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

describe('R9 views: add existing, Algonova and IDs (Claude 04:25 P3 #8)', { timeout: 30_000 }, () => {
  const as = (roles: string[]) => vi.spyOn(auth, 'useAuth').mockReturnValue({
    session: { user: { id: 't1' } }, locale: 'en', roles,
    profile: { id: 't1', org_id: 'synthetic-org', display_name: 'Synthetic Staff', locale: 'en', status: 'active' },
  } as ReturnType<typeof auth.useAuth>);
  const profiles = [{ id: 't1', display_name: 'Synthetic Teacher', status: 'active' }, { id: 'u1', display_name: 'Zed Synthetic', status: 'active' },
    { id: 'u2', display_name: 'Ann Synthetic', status: 'roster_only' }, { id: 'u3', display_name: 'มานี', status: 'active' },
    { id: 'u4', display_name: 'Bee Synthetic', status: 'frozen' }];
  const student_profiles = [{ user_id: 'u1', username: 'zed.s' }, { user_id: 'u2', username: null }, { user_id: 'u3', username: 'manee' },
    { user_id: 'u4', username: 'bee.s' }];
  const ours = { id: 'c1', name: 'Synthetic A', code: 'ab12', status: 'active', teacher_id: 't1', learning_platform: 'ours', branch: 'Samyan' };
  const algonova = { ...ours, learning_platform: 'algonova' };
  const page = async (roles: string[], klass: Row, members: string[] = []) => {
    const { ClassesTab } = await import('./ClassesTab');
    const data = { ...empty(), classes: [klass], profiles, student_profiles, user_roles: [{ user_id: 't1', role: 'teacher' }],
      class_members: members.map((student_id) => ({ class_id: klass.id, student_id })) };
    const identity = as(roles);
    try { return render(`/admin/classes?class=${encodeURIComponent(klass.id)}`, createElement(ClassesTab, { data, admin: roles.includes('admin'), run: async () => true })); } finally { identity.mockRestore(); }
  };
  it('lists the pupils to add by name in Thai order, marks one without a login, and leaves out a paused one (#3)', async () => {
    const select = /<select name="student"[^>]*>(.*?)<\/select>/s.exec(await page(['admin'], ours))?.[1] ?? '';
    expect([...select.matchAll(/<option[^>]*>(.*?)<\/option>/g)].map((match) => match[1]))
      .toEqual(['มานี · manee', `Ann Synthetic · ${opsEn.noLogin}`, 'Zed Synthetic · zed.s']);   // Thai order: Thai names first
  });
  it('shows an Algonova class as a roster of pupils, without the progress wording (#4)', async () => {
    const html = await page(['admin'], algonova, ['u1', 'u2']);
    expect(html).toContain(opsEn.rosterAlgonovaHelp);
    expect(html).toContain(`aria-label="${opsEn.pupilsRegion}"`);
    expect(html).not.toContain(workflowEn.rosterHelp);
    expect(html).not.toContain(`aria-label="${opsEn.progressGrid}"`);
    expect(await page(['admin'], ours, ['u1'])).toContain(`aria-label="${opsEn.progressGrid}"`);
  });
  it("draws a pupil's action group only when it holds a button, and tells a hosted teacher nothing about pay (#4)", async () => {
    const teacher = await page(['teacher'], algonova, ['u1', 'u2']);
    expect(teacher).toContain('role="group"');
    expect(teacher).not.toMatch(/role="group"[^>]*><\/div>/);
    expect(teacher).toContain(opsEn.algonovaHelp);
    site.hosted = true;
    const hosted = await page(['teacher'], algonova, ['u2']);
    expect(hosted).toContain(opsEn.algonovaHelpNoPay);
    expect(hosted).not.toContain(opsEn.algonovaHelp);
    expect(await page(['admin'], algonova, ['u2'])).toContain(opsEn.algonovaHelp);
  });
  it("offers Pause for an active teacher, Resume and Pause again for a paused one, and nothing on the admin's own row (Claude 05:07 P3)", async () => {
    const { ClassesTab } = await import('./ClassesTab');
    const staff = [{ id: 't1', display_name: 'Synthetic Self', status: 'active' }, { id: 't2', display_name: 'Synthetic Active', status: 'active' },
      { id: 't3', display_name: 'Synthetic Paused', status: 'frozen' }, { id: 't4', display_name: 'Synthetic Other Admin', status: 'active' }];
    const data = { ...empty(), classes: [ours], profiles: staff,
      user_roles: [...staff.map((row) => ({ user_id: row.id, role: 'teacher' })), { user_id: 't4', role: 'admin' }] };
    const identity = as(['admin', 'teacher']);
    let html = '';
    try { html = render('/admin/classes', createElement(ClassesTab, { data, admin: true, run: async () => true })); } finally { identity.mockRestore(); }
    const list = /<ul class="ops-staff-list">(.*?)<\/ul>/s.exec(html)?.[1] ?? '';
    const row = (name: string) => [...list.matchAll(/<li\b[^>]*>(.*?)<\/li>/gs)].map((match) => match[1]).find((item) => item.includes(name)) ?? '';
    expect(row('Synthetic Self')).not.toContain('role="group"');
    expect(row('Synthetic Active')).toContain(`>${opsEn.freeze}</button>`);
    expect(row('Synthetic Active')).not.toContain(opsEn.pauseAgain);
    expect(row('Synthetic Paused')).toContain(`>${opsEn.unfreeze}</button>`);
    expect(row('Synthetic Paused')).toContain(opsEn.pauseAgain);
    expect(row('Synthetic Paused')).toContain(`data-status="paused">${opsEn.frozen}</span>`);
    // Owner decision (a): another admin's row has an 'Admin' badge and no buttons.
    expect(row('Synthetic Other Admin')).toContain(`data-status="admin">${opsEn.adminBadge}</span>`);
    expect(row('Synthetic Other Admin')).not.toContain('role="group"');
  });
  it('New card on active and paused teacher rows once C4 is installed, with the pending list; none before (C4, Claude 07:46)', async () => {
    const { ClassesTab } = await import('./ClassesTab');
    const staff = [{ id: 't1', display_name: 'Synthetic Self', status: 'active' }, { id: 't2', display_name: 'Synthetic Active', status: 'active' },
      { id: 't3', display_name: 'Synthetic Paused', status: 'frozen' }, { id: 't4', display_name: 'Synthetic Other Admin', status: 'active' }];
    const data = { ...empty(), classes: [ours], profiles: staff,
      user_roles: [...staff.map((row) => ({ user_id: row.id, role: 'teacher' })), { user_id: 't4', role: 'admin' }] };
    const rowsOf = (html: string) => {
      const list = /<ul class="ops-staff-list">(.*?)<\/ul>/s.exec(html)?.[1] ?? '';
      return (name: string) => [...list.matchAll(/<li\b[^>]*>(.*?)<\/li>/gs)].map((match) => match[1]).find((item) => item.includes(name)) ?? '';
    };
    const identity = as(['admin', 'teacher']);
    try {
      // Before the list has loaded (or before C4 is installed): the check, and no New card anywhere.
      const before = render('/admin/classes', createElement(ClassesTab, { data, admin: true, run: async () => true }));
      expect(before).toContain(opsEn.pendingLoading);
      expect(before).not.toContain(`>${opsEn.newCard}</button>`);
      const client = new QueryClient();
      client.setQueryData(['staff-password-pending', 'synthetic-org'], [{ user_id: 't2', display_name: 'Synthetic Active' }]);
      const html = render('/admin/classes', createElement(ClassesTab, { data, admin: true, run: async () => true }), client);
      const row = rowsOf(html);
      for (const name of ['Synthetic Active', 'Synthetic Paused']) expect(row(name), name).toContain(`>${opsEn.newCard}</button>`);
      for (const name of ['Synthetic Self', 'Synthetic Other Admin']) expect(row(name), name).not.toContain(opsEn.newCard);
      expect(html).toContain(`>${opsEn.pendingTitle(1)}</h3>`);
      expect(/class="ops-staff-pending".*?<li>Synthetic Active<\/li>/s.test(html)).toBe(true);
      expect(html).not.toContain(opsEn.pendingLoading);
      // A later read that failed: the Retry block, which can take focus after a failed Retry (Claude 09:59 P3 #4), and no
      // New card until the list loads again.
      const failed = new QueryClient();
      failed.setQueryData(['staff-password-pending', 'synthetic-org'], [{ user_id: 't2', display_name: 'Synthetic Active' }]);
      await failed.prefetchQuery({ queryKey: ['staff-password-pending', 'synthetic-org'], retry: false,
        queryFn: () => Promise.reject(Object.assign(new Error('synthetic refusal'), { code: '42501' })) });
      const retry = render('/admin/classes', createElement(ClassesTab, { data, admin: true, run: async () => true }), failed);
      expect(retry).toContain(`<div tabindex="-1" role="alert" class="ops-flag ops-staff-pending"><p>${opsEn.pendingError}</p><button type="button">${opsEn.retry}</button></div>`);
      expect(retry).not.toContain(`>${opsEn.newCard}</button>`);
      // Before a Retry is pressed: the block above is not busy, its button not disabled, and no loading text shows (Claude
      // 12:03 P3 #10; a Retry's own read is tested in a page in ClassesTabRetry.test.ts).
      expect(retry).not.toContain(opsEn.pendingLoading);
    } finally { identity.mockRestore(); }
  });
  it('gives every element its own ID, with both class forms and a paused pupil on the page (#5)', async () => {
    const html = await page(['admin'], ours, ['u1', 'u2', 'u4']);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    expect(ids.length).toBeGreaterThan(3);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });
});

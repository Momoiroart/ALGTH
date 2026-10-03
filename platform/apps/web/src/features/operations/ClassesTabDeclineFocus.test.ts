import { dom, find, reactProps, settle, resetDom, removeDom } from './payDialogTestDom';
import { act, createElement, Fragment } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { ClassesTab } from './ClassesTab';
import { rpc, type OpsData } from './useOps';
import { workflowEn } from '../../i18n/workflow.en';
import { workflowTh } from '../../i18n/workflow.th';

const identity = vi.hoisted(() => ({ locale: 'en' as 'en' | 'th' }));
vi.mock('../auth/AuthProvider', async importOriginal => ({
  ...(await importOriginal<typeof import('../auth/AuthProvider')>()),
  useAuth: () => ({ session: { user: { id: 'admin' } }, locale: identity.locale, roles: ['admin'],
    profile: { id: 'admin', org_id: 'synthetic-org', display_name: 'Synthetic Admin', status: 'active' } }),
}));
vi.mock('./useOps', async importOriginal => ({
  ...(await importOriginal<typeof import('./useOps')>()), rpc: vi.fn(),
}));

const original: OpsData = {
  classes: [{ id: 'pending', name: 'Synthetic pending class', teacher_id: 'teacher', status: 'paused',
    needs_admin_review: true, declined_at: null }],
  profiles: [{ id: 'teacher', display_name: 'Synthetic Teacher', status: 'active' }],
  user_roles: [{ user_id: 'teacher', role: 'teacher' }], class_members: [], student_profiles: [], courses: [],
  course_versions: [], lessons: [], modules: [], class_courses: [], class_lesson_access: [], lesson_progress: [],
  rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [], payouts: [], audit_log: [],
};
const refreshed = (): OpsData => ({ ...original, classes: [{ ...original.classes[0], status: 'archived',
  needs_admin_review: false, declined_at: '2026-10-03T12:00:00Z', decline_reason: 'Synthetic reason' }] });
let root: Root | null = null;
let client: QueryClient | null = null;
let data: OpsData;
let warning = false;
let refuseDecline = false;
const button = (text: string) => find(el => el.tagName === 'BUTTON' && el.textContent === text);
const heading = () => find(el => el.tagName === 'H2' && el.textContent === 'Synthetic pending class');
const copy = () => identity.locale === 'en' ? workflowEn : workflowTh;
const run: Parameters<typeof ClassesTab>[0]['run'] = async fn => !(await fn()).error;

// Real ClassesTab and decline dialog; the parent fixture supplies the retained-data/Retry
// lifecycle. Native modal, fieldset and OperationsFields wiring remain Relief's browser gate.
async function render() {
  await act(async () => {
    root!.render(createElement(QueryClientProvider, { client: client! },
      createElement(MemoryRouter, { initialEntries: ['/admin/classes?class=pending'] },
        createElement(Fragment, null,
          createElement('button', null, 'Outside control'),
          warning && createElement('button', { onClick: () => undefined }, 'Retry refresh'),
          createElement(ClassesTab, { data, admin: true, run })))));
    await settle();
  });
}
async function mount(locale: 'en' | 'th' = 'en') {
  identity.locale = locale; data = original; warning = false; refuseDecline = false;
  vi.mocked(rpc).mockImplementation(async name => ({ data: [], error:
    name === 'decline_urgent_class' && refuseDecline ? { code: '42501', message: 'Synthetic refusal' } : null
  }) as Awaited<ReturnType<typeof rpc>>);
  client = new QueryClient();
  root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await render();
}
async function press(text: string) {
  const target = button(text); expect(target).not.toBeNull();
  await act(async () => { target!.focus(); target!.dispatchEvent(dom.click()); await settle(); });
}
async function decline() {
  await press(copy().declineClass);
  const reason = find(el => el.getAttribute('id') === 'decline-class-reason');
  await act(async () => { reactProps(reason).onChange({ target: { value: 'Synthetic reason' } }); });
  const form = find(el => el.tagName === 'FORM' && el.parentElement?.nodeName === 'DIALOG');
  await act(async () => { await reactProps(form).onSubmit({ preventDefault() {} }); await settle(); });
}
async function showFailedRefresh() {
  warning = true; await render(); await press('Retry refresh');
}
async function recover() {
  data = refreshed(); warning = false; await render();
}
const declineCalls = () => vi.mocked(rpc).mock.calls.filter(([name]) => name === 'decline_urgent_class');

afterEach(async () => {
  await act(async () => root?.unmount()); root = null; client?.clear(); client = null;
  vi.resetAllMocks(); resetDom();
});
afterAll(removeDom);

it.each(['en', 'th'] as const)('a committed decline followed by a failed refresh focuses the heading on recovery (%s)', async locale => {
  await mount(locale); await decline(); await showFailedRefresh();
  expect(dom.document.activeElement === button('Retry refresh')).toBe(true);
  await recover();
  expect(button('Retry refresh')).toBeNull(); expect(button(copy().declineClass)).toBeNull();
  expect(dom.document.activeElement === heading()).toBe(true);
  expect(declineCalls()).toEqual([['decline_urgent_class', { p_class: 'pending', p_reason: 'Synthetic reason' }]]);
});

it.each([false, true])('consumes the recovery target even when focus moved elsewhere: %s', async moved => {
  await mount(); await decline(); await showFailedRefresh();
  if (moved) await press('Outside control');
  await recover();
  expect(dom.document.activeElement === (moved ? button('Outside control') : heading())).toBe(true);
  // Deliberately return a stale class revision, then the declined revision again.
  // Unlike rendering the same data twice, this reruns the recovery effect. It must
  // not reuse the consumed write, even if the second warning's removal loses focus.
  await press('Outside control');
  data = original; await showFailedRefresh();
  expect(dom.document.activeElement === button('Retry refresh')).toBe(true);
  await recover();
  expect(dom.document.activeElement === dom.document.body).toBe(true);
  expect(declineCalls()).toHaveLength(1);
});

it('leaves focus on another control if the admin moved there while recovery was pending', async () => {
  await mount(); await decline(); await showFailedRefresh(); await press('Outside control');
  await recover(); expect(dom.document.activeElement === button('Outside control')).toBe(true);
});

it('does not focus a class declined elsewhere without this admin committing a decline', async () => {
  await mount(); await showFailedRefresh(); await recover();
  expect(dom.document.activeElement === dom.document.body).toBe(true);
  expect(declineCalls()).toHaveLength(0);
});

it('returns to the launcher on cancel, without arming recovery focus', async () => {
  await mount(); await press(copy().declineClass); await press(copy().keepClass);
  expect(dom.document.activeElement === button(copy().declineClass)).toBe(true);
  await showFailedRefresh(); await recover();
  expect(dom.document.activeElement === dom.document.body).toBe(true);
  expect(declineCalls()).toHaveLength(0);
});

it('a refused decline leaves its dialog and reason available, without arming recovery focus', async () => {
  await mount(); refuseDecline = true; await decline();
  expect(find(el => el.tagName === 'DIALOG')).not.toBeNull();
  expect(dom.document.activeElement?.getAttribute('id')).toBe('decline-class-reason');
  await press(copy().keepClass); await showFailedRefresh(); await recover();
  expect(dom.document.activeElement === dom.document.body).toBe(true);
});

import { dom, find, reactProps, settle, resetDom, removeDom } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';
import { LogForm, ReviewCard } from './LogsTab';
import { rpc, type OpsData, type Row } from './useOps';

const auth = vi.hoisted(() => ({ locale: 'en' as 'en' | 'th', roles: ['teacher', 'admin'], session: { user: { id: 'teacher' } } }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('./useOps', async importOriginal => ({ ...(await importOriginal<typeof import('./useOps')>()), rpc: vi.fn() }));
type RpcReply = Awaited<ReturnType<typeof rpc>>;
function reply(data: unknown, refused?: { code: string; message: string }): RpcReply {
  if (!refused) return { success: true, data, error: null, count: null, status: 200, statusText: 'OK' };
  const detail = { ...refused, name: 'PostgrestError', details: '', hint: '' };
  return { success: false, data: null, count: null, status: 400, statusText: 'Bad Request', error: { ...detail, toJSON: () => detail } };
}
const locales = [{ locale: 'en', copy: reportsEn, ops: opsEn }, { locale: 'th', copy: reportsTh, ops: opsTh }] as const;
const session = { id: 'meeting', class_id: 'class', teacher_id: 'teacher', starts_at: '2026-10-02T03:00:00Z', ends_at: '2026-10-02T04:00:00Z', status: 'scheduled', pay_kind: 'regular', course_levels: ['Mars'] };
const log = { id: 'report', session_id: 'meeting', author_id: 'other-teacher', status: 'submitted', lessons: [], present: 1, total: 1, updated_at: 'version' };
let root: Root | null = null;
let client: QueryClient | null = null;
afterEach(async () => { await act(async () => root?.unmount()); root = null; client?.clear(); client = null; resetDom(); vi.restoreAllMocks(); vi.resetAllMocks(); vi.unstubAllGlobals(); });
// The query library flushes its batched updates on a zero timer; let the last one run while the page still exists.
afterAll(async () => { await settle(); removeDom(); });

async function mount(kind: 'teacher' | 'admin', patch: Row = {}, language: 'en' | 'th' = 'en') {
  auth.locale = language;
  // This device is an hour slow. The fake RPC below is the server's authoritative answer.
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse(session.ends_at) - 3_600_000);
  vi.stubGlobal('FormData', class { get(name: string) { return name === 'guests' ? '1' : ''; } getAll() { return []; } });
  const current = { ...session, ...patch };
  const data = { classes: [{ id: 'class', name: 'Synthetic class', needs_admin_review: false }], sessions: [current], class_members: [], attendance: [], profiles: [],
    lessons: [], class_courses: [], courses: [], modules: [], teaching_logs: [] } as unknown as OpsData;
  const run = vi.fn(async (fn: () => PromiseLike<{ error: unknown }>) => !(await fn()).error);
  client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(['evidence', log.id, log.updated_at], { matches: true, flags: [] });
  root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async () => {
    const child = kind === 'teacher' ? createElement(LogForm, { session: current, data, run, title: 'Synthetic class', initiallyOpen: true }) : createElement(ReviewCard, { log, data, run });
    root!.render(createElement(QueryClientProvider, { client: client! }, createElement(MemoryRouter, null, child)));
    await settle();
  });
  return { run };
}
async function submit() {
  const form = find(el => el.tagName === 'FORM');
  await act(async () => { reactProps(form).onSubmit({ preventDefault() {}, currentTarget: form, nativeEvent: { submitter: { getAttribute: () => 'submit' } } }); await settle(); });
  await act(settle);
}
async function approve(label: string) {
  const button = find(el => el.tagName === 'BUTTON' && el.textContent === label);
  await act(async () => { reactProps(button).onClick(); await settle(); }); await act(settle);
}

it.each(locales)('reaches Submit with a slow clock, saves the draft and shows the teacher server refusal in $locale', async ({ locale, copy }) => {
  vi.mocked(rpc).mockImplementation(async name => name === 'save_teaching_log'
    ? reply({ id: 'saved-draft' })
    : reply(null, { code: 'P0001', message: 'Session has not ended' }));
  await mount('teacher', {}, locale); await submit();
  expect(rpc).toHaveBeenCalledTimes(2);
  expect(rpc).toHaveBeenLastCalledWith('submit_teaching_log', { p_log: 'saved-draft' });
  expect(find(el => el.getAttribute('role') === 'alert')?.textContent).toBe(copy.submitBeforeEnd);
  expect(dom.document.activeElement?.textContent).toBe(copy.submitBeforeEnd);
});

it.each(locales)('reaches Approve with a slow clock and keeps the refusal in the admin role in $locale', async ({ locale, copy, ops }) => {
  vi.mocked(rpc).mockResolvedValue(reply(null, { code: 'P0001', message: 'Session has not ended' }));
  await mount('admin', {}, locale); await approve(ops.approve);
  expect(rpc).toHaveBeenCalledExactlyOnceWith('review_teaching_log', { p_log: 'report', p_approve: true });
  expect(find(el => el.getAttribute('role') === 'alert')?.textContent).toBe(copy.approveBeforeEnd);
  expect(dom.document.body.textContent).not.toContain(copy.submitBeforeEnd);
});

it.each(['teacher', 'admin'] as const)('accepts server success despite a slow clock in the %s action', async kind => {
  vi.mocked(rpc).mockImplementation(async () => reply({ id: 'saved-draft' }));
  await mount(kind); if (kind === 'teacher') await submit(); else await approve(opsEn.approve);
  expect(rpc).toHaveBeenCalledTimes(kind === 'teacher' ? 2 : 1);
  expect(find(el => el.getAttribute('role') === 'alert')).toBeNull();
});

it.each(['teacher', 'admin'] as const)('keeps the %s handler closed for missing end metadata', async kind => {
  await mount(kind, { ends_at: null }); if (kind === 'teacher') await submit(); else await approve(opsEn.approve);
  expect(rpc).not.toHaveBeenCalled();
});

it.each(locales)('names the pay-export consequence and links the exact meeting when course setup is missing in $locale', async ({ locale, copy }) => {
  await mount('admin', { course_levels: [] }, locale);
  expect(dom.document.body.textContent).toContain(copy.reviewNoPayCourse);
  const link = find(el => el.tagName === 'A' && el.textContent === copy.setPayCourse);
  const href = link?.getAttribute('href') ?? '';
  expect(href).toContain('/admin/pay?'); expect(href).toContain('class=class'); expect(href).toContain('from=2026-10-01');
  expect(href).toContain('to=2026-10-15'); expect(href).toContain('report=report'); expect(href).toContain('#pay-report-report');
});

it.each(['IL', 'ILV', 'regular'])('does not promise course recovery for a configured %s meeting', async payKind => {
  await mount('admin', { pay_kind: payKind, course_levels: payKind === 'regular' ? ['Mars'] : [] });
  expect(dom.document.body.textContent).not.toContain(reportsEn.reviewNoPayCourse);
  expect(find(el => el.tagName === 'A' && el.textContent === reportsEn.setPayCourse)).toBeNull();
});

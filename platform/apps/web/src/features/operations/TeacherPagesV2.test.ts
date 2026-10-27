import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { opsEn } from '../../i18n/ops.en';
import { reportsEn } from '../../i18n/reports.en';
import { teacherTodayEn } from './admin-v2/teacher-today.i18n';
import type { OpsData } from './useOps';

const mock = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'teacher' } }, roles: ['teacher'] }) }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ from: () => ({ select: () => ({ eq: () => ({ order: async () => ({ data: [], error: null }) }) }) }) }) }));
vi.mock('./useOps', async importOriginal => ({ ...await importOriginal<typeof import('./useOps')>(), rpc: mock.rpc }));
import { LogsTab } from './LogsTab';
import { PayTab } from './PayTab';

// Synthetic teacher: one report sent back, one waiting, one approved, and a sent-back report of a cancelled meeting.
const ids = ['back', 'wait', 'done', 'gone'];
const data = () => ({
  classes: [{ id: 'class', name: 'Synthetic class', status: 'active', teacher_id: 'teacher', needs_admin_review: false }],
  sessions: ids.map((id, i) => ({ id, class_id: 'class', teacher_id: 'teacher', status: id === 'gone' ? 'cancelled' : 'scheduled', starts_at: `2000-01-0${i + 1}T09:00:00+07:00`,
    ends_at: `2000-01-0${i + 1}T10:00:00+07:00`, room_id: 'room', pay_kind: 'regular', course_levels: [] })),
  teaching_logs: ids.map((id, i) => ({ id, session_id: id, author_id: 'teacher', status: id === 'wait' ? 'submitted' : id === 'done' ? 'approved' : 'rejected',
    review_reason: id === 'back' ? 'Synthetic fix the attendance' : id === 'gone' ? 'Synthetic old reason' : null, payable: id === 'done', pay_amount: '300',
    pay_detail: { reasons: [] }, updated_at: 'u', created_at: `2000-01-0${i + 1}T04:00:00Z`, present: 3, total: 4, lessons: [] })),
  rooms: [], class_members: [], attendance: [], profiles: [], payouts: [], pay_periods: [], pay_rates: [], audit_log: [], ops_settings: [],
}) as unknown as OpsData;
let root: Root | undefined, client: QueryClient;
const mount = async (tab: typeof LogsTab | typeof PayTab, path: string, value = data()) => {
  mock.rpc.mockImplementation(async () => ({ data: { start: '2000-01-01', end: '2000-01-15', payday: '2000-01-16', estimated: 0, confirmed: 300, taught: 1, scheduled: 0 }, error: null }));
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: [path] }, createElement(tab, { data: value, run: async () => true, admin: false })))); await settle(); });
  await act(async () => { await settle(); });
};
const all = () => elementsIn(dom.document.body);
const byClass = (name: string) => find(e => (e.getAttribute('class') ?? '').split(' ').includes(name));
const segment = (text: string) => find(e => e.tagName === 'BUTTON' && e.getAttribute('aria-pressed') !== null && e.textContent.startsWith(text))!;
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); mock.rpc.mockReset(); resetDom(); });
afterAll(removeDom);

describe('teacher Class log in the school look', () => {
  it('leads with sent-back reports, filters My reports by counted segments and ends with the month monitor', async () => {
    await mount(LogsTab, '/teach/logs');
    const order = (e: unknown) => all().indexOf(e as never);
    const band = byClass('school-today-band')!;
    expect(band.textContent).toContain(teacherTodayEn.sentBack(1));
    expect(band.textContent).toContain(teacherTodayEn.reason('Synthetic fix the attendance'));
    expect(band.textContent).not.toContain('Synthetic old reason');
    expect(order(band)).toBeLessThan(order(byClass('report-workspace')));
    expect(order(byClass('ops-sessions'))).toBeLessThan(order(byClass('report-monitor')));
    expect(all().some(e => e.tagName === 'SELECT' && e.parentElement?.textContent?.startsWith(reportsEn.reportStatus))).toBe(false);
    const rows = () => elementsIn(byClass('ops-sessions')!).filter(e => e.tagName === 'LI');
    expect(rows()).toHaveLength(4);
    expect(segment(opsEn.logStatus.rejected).textContent).toBe(`${opsEn.logStatus.rejected}1`);
    await act(async () => { reactProps(segment(reportsEn.cancelledHistory)).onClick(); await settle(); });
    expect(rows().map(e => e.getAttribute('data-status'))).toEqual(['cancelled-history']);
    expect(reactProps(segment(reportsEn.cancelledHistory))['aria-pressed']).toBe(true);
  });

  it('lists sent-back reports first, then meetings with no report oldest first (step 1)', async () => {
    const value = data();
    // Two more past meetings with no report, the newer one listed first in the data.
    value.sessions.push(...['2000-01-08', '2000-01-06'].map(day => ({ ...value.sessions[0], id: `none-${day}`, starts_at: `${day}T09:00:00+07:00`, ends_at: `${day}T10:00:00+07:00` })));
    await mount(LogsTab, '/teach/logs', value);
    const band = byClass('school-today-band')!;
    expect(elementsIn(band).find(e => e.tagName === 'H2')!.textContent).toBe(teacherTodayEn.listLine(2, 1));
    const rows = elementsIn(band).filter(e => e.tagName === 'LI');
    expect(rows.map(e => e.getAttribute('data-kind'))).toEqual(['sent-back', 'write', 'write']);
    expect(rows[1].textContent).toContain('6 Jan'); expect(rows[2].textContent).toContain('8 Jan');
    expect(elementsIn(rows[1]).find(e => e.tagName === 'BUTTON')!.textContent).toBe(teacherTodayEn.open);
  });
});

describe('teacher income in the school look', () => {
  it('keeps the pay summary first, puts the amount on each card and filters by counted segments', async () => {
    await mount(PayTab, '/teach/income');
    const order = (e: unknown) => all().indexOf(e as never);
    expect(order(byClass('pay-visual'))).toBeLessThan(order(byClass('admin-segments')));
    const header = elementsIn(find(e => e.getAttribute('id') === 'pay-report-done')!).find(e => e.tagName === 'HEADER')!;
    expect(elementsIn(header).find(e => e.getAttribute('class') === 'admin-pay-amount')!.textContent).toContain('300.00');
    const articles = () => all().filter(e => e.tagName === 'ARTICLE' && e.getAttribute('class') === 'report-item');
    expect(articles()).toHaveLength(4);
    await act(async () => { reactProps(segment(opsEn.logStatus.approved)).onClick(); await settle(); });
    expect(articles()).toHaveLength(1);
  });
});

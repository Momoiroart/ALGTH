import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { opsEn } from '../../i18n/ops.en';
import { reportsEn } from '../../i18n/reports.en';
import { payPageEn } from './admin-v2/pay-imports.i18n';
import type { OpsData } from './useOps';

vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', roles: ['admin'], session: { user: { id: 'admin' } } }) }));
import { PayTab } from './PayTab';
import { shortDate } from './PayVisuals';
import { bahtFormatter } from './domain';

const ids = ['a', 'b', 'c', 'waiting', 'draft'];
const data = () => ({
  classes: [{ id: 'samyan', name: 'Synthetic Samyan', branch: 'Samyan' }],
  profiles: [{ id: 'a', display_name: 'Synthetic Teacher A' }], user_roles: [{ user_id: 'a', role: 'teacher' }],
  sessions: ids.map((id, i) => ({ id, class_id: 'samyan', teacher_id: 'a', starts_at: `2026-10-0${i + 1}T03:00:00Z`, ends_at: `2026-10-0${i + 1}T04:00:00Z`, status: 'scheduled', course_levels: [] })),
  teaching_logs: ids.map((id, i) => ({ id, session_id: id, author_id: 'a', status: id === 'waiting' ? 'submitted' : id === 'draft' ? 'draft' : 'approved',
    payable: !['waiting', 'draft'].includes(id), pay_amount: String((i + 1) * 100), pay_detail: { reasons: [] }, present: 1, total: 1, lessons: [], created_at: '2026-10-01T00:00:00Z' })),
  payouts: [], pay_periods: [], class_members: [], student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [], class_courses: [],
  class_lesson_access: [], lesson_progress: [], rooms: [], attendance: [], pay_rates: [], audit_log: [],
}) as unknown as OpsData;
let root: Root | undefined, client: QueryClient;
const mount = async (preview: boolean, now = '2026-10-08T05:00:00Z', path = '/admin/pay', value = data()) => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(now));
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: [path] }, createElement(PayTab, { data: value, run: async () => true, admin: true, preview })))); await settle(); });
};
const all = () => elementsIn(dom.document.body);
const byClass = (name: string) => find(e => (e.getAttribute('class') ?? '').split(' ').includes(name));
const h2 = (text: string) => find(e => e.tagName === 'H2' && e.textContent === text)!;
const segment = (text: string) => find(e => e.tagName === 'BUTTON' && e.textContent.startsWith(text))!;
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); vi.useRealTimers(); resetDom(); });
afterAll(removeDom);

describe('new admin view pay month', () => {
  it('shows the month as steps, reports next, lock and download side by side, rates last', async () => {
    await mount(true);
    const order = (e: unknown) => all().indexOf(e as never);
    const steps = byClass('admin-pay-steps')!, close = byClass('admin-pay-close')!;
    expect(byClass('pay-workflow')).toBeNull();
    expect(order(steps)).toBeLessThan(order(h2(reportsEn.reports)));
    expect(order(byClass('report-groups')!)).toBeLessThan(order(close));
    expect(elementsIn(close).filter(e => e.tagName === 'SECTION' && e.getAttribute('id')).map(e => e.getAttribute('id'))).toEqual(['pay-lock', 'pay-download']);
    expect(all().filter(e => e.tagName === 'H2').at(-1)!.textContent).toBe(opsEn.rates);
    const items = elementsIn(steps).filter(e => e.tagName === 'LI');
    // Step 5: Reports, Rates, Lock, Download, numbered, counting only the chosen period in meetings.
    expect(items.map(e => e.getAttribute('data-state'))).toEqual(['blocked', 'done', 'todo', 'todo']);
    const labels = items.map(e => elementsIn(e).find(a => a.tagName === 'A')!.textContent);
    expect(labels.map(l => l.slice(0, 3))).toEqual(['1. ', '2. ', '3. ', '4. ']);
    // G9: the copy's own numbers ('2. Lock pay period') are dropped, so no step reads "3. 2. Lock pay period".
    expect(labels.slice(2)).toEqual(['3. Lock pay period', '4. Download']);
    expect(labels.filter(l => /^\d+\.\s*\d+\./.test(l))).toEqual([]);
    expect(h2('Lock pay period')).toBeTruthy();
    expect(h2('Download')).toBeTruthy();
    expect(items[0].getAttribute('aria-current')).toBe('step');
    expect(items[0].textContent).toContain(payPageEn.reportCounts(1, 0, 1));
    expect(elementsIn(items[0]).find(e => e.tagName === 'A' && e.textContent === payPageEn.openReports)!.getAttribute('href')).toBe('/admin/logs');
    // The period runs to 15 Oct, so on 8 Oct the lock is not open yet and needs no date.
    expect(items[2].textContent).toContain(payPageEn.lockOpens(shortDate('2026-10-16', 'en')));
    expect(reactProps(elementsIn(items[2]).find(e => e.tagName === 'BUTTON')!).disabled).toBe(true);
    expect(find(e => e.getAttribute('name') === 'date')).toBeNull();
    expect(items[3].textContent).toContain(payPageEn.downloadFor('1–15 Oct'));
    // Admin gets the teacher visuals: the total, and the period in meetings; waiting money is unknown until approval.
    expect(byClass('pay-visual')!.textContent).toContain('600.00');
    const counts = elementsIn(byClass('pay-counts')!).filter(e => e.tagName === 'LI');
    expect(counts.map(e => e.textContent)).toEqual([expect.stringContaining('3 meetings'), expect.stringContaining('—'), expect.stringContaining('1 meeting')]);
    const teachers = elementsIn(byClass('pay-teachers')!).filter(e => e.tagName === 'LI');
    expect(teachers.map(e => e.textContent)).toEqual([
      `Synthetic Teacher A5 meetings · 3 confirmed · 1 waiting · 1 not written${bahtFormatter('en').format(600)}`,
      `${payPageEn.allTeachers}5 meetings · 3 confirmed · 1 waiting · 1 not written${bahtFormatter('en').format(600)}`]);
  });

  it('opens the lock once the period has ended and still lists a frozen teacher', async () => {
    const ended = data();
    ended.teaching_logs = ended.teaching_logs.filter(l => l.status === 'approved');
    ended.sessions = ended.sessions.filter(s => ended.teaching_logs.some(l => l.session_id === s.id));
    ended.profiles[0].status = 'frozen';
    await mount(true, '2026-10-20T05:00:00Z', '/admin/pay?from=2026-10-01&to=2026-10-15', ended);
    const lockItem = elementsIn(byClass('admin-pay-steps')!).filter(e => e.tagName === 'LI')[2];
    expect(lockItem.textContent).toContain(payPageEn.lockReady);
    const button = elementsIn(lockItem).find(e => e.tagName === 'BUTTON')!;
    expect(button.textContent).toBe(payPageEn.lockButton('1–15 Oct'));
    await act(async () => { reactProps(button).onClick(); await settle(); });
    expect(byClass('pay-lock-confirm')).toBeTruthy();
    expect(elementsIn(byClass('pay-teachers')!).find(e => e.tagName === 'LI')!.textContent).toContain(payPageEn.frozen);
  });

  it('puts the amount on the first line and filters reports by status', async () => {
    await mount(true);
    const articles = () => all().filter(e => e.tagName === 'ARTICLE' && e.getAttribute('class') === 'report-item');
    const header = elementsIn(find(e => e.getAttribute('id') === 'pay-report-a')!).find(e => e.tagName === 'HEADER')!;
    expect(elementsIn(header).find(e => e.getAttribute('class') === 'admin-pay-amount')!.textContent).toContain('100.00');
    expect(all().some(e => e.tagName === 'DT' && e.textContent === reportsEn.recordedAmount)).toBe(false);
    expect(articles()).toHaveLength(5);
    await act(async () => { reactProps(segment(opsEn.logStatus.approved)).onClick(); await settle(); });
    expect(articles()).toHaveLength(3);
    expect(reactProps(segment(opsEn.logStatus.approved))['aria-pressed']).toBe(true);
    await act(async () => { reactProps(segment(reportsEn.allStatuses)).onClick(); await settle(); });
    expect(articles()).toHaveLength(5);
  });

  it('leaves the legacy admin pay page unchanged with the switch off', async () => {
    await mount(false);
    expect(byClass('admin-pay-steps')).toBeNull();
    expect(byClass('admin-pay-close')).toBeNull();
    expect(byClass('admin-segments')).toBeNull();
    expect(byClass('pay-workflow')).toBeTruthy();
    expect(all().indexOf(h2(opsEn.rates) as never)).toBeLessThan(all().indexOf(find(e => e.getAttribute('id') === 'pay-lock')! as never));
    expect(all().some(e => e.tagName === 'DT' && e.textContent === reportsEn.recordedAmount)).toBe(true);
    // G9: the old look keeps its own numbered headings.
    expect(h2('2. Lock pay period')).toBeTruthy();
  });
});

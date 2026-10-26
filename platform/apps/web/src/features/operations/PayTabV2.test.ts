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
const mount = async (preview: boolean) => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-08T05:00:00Z'));
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: ['/admin/pay'] }, createElement(PayTab, { data: data(), run: async () => true, admin: true, preview })))); await settle(); });
};
const all = () => elementsIn(dom.document.body);
const byClass = (name: string) => find(e => (e.getAttribute('class') ?? '').split(' ').includes(name));
const h2 = (text: string) => find(e => e.tagName === 'H2' && e.textContent === text)!;
const articles = () => all().filter(e => e.tagName === 'ARTICLE');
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
    expect(items.map(e => e.getAttribute('data-state'))).toEqual(['blocked', 'blocked', 'todo']);
    expect(items[0].getAttribute('aria-current')).toBe('step');
    expect(items[0].textContent).toContain(payPageEn.waiting(1));
    expect(items[1].textContent).toContain(payPageEn.lockAwaiting);
    expect(elementsIn(items[0]).find(e => e.tagName === 'A' && e.textContent === payPageEn.openQueue)!.getAttribute('href')).toBe('/admin/logs');
  });

  it('puts the amount on the first line and filters reports by status', async () => {
    await mount(true);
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
  });
});

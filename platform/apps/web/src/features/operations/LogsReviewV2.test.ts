import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { opsEn } from '../../i18n/ops.en';
import { reportsEn } from '../../i18n/reports.en';
import { logPageEn } from './admin-v2/log-audit.i18n';
import type { OpsData } from './useOps';

const mock = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'admin' } }, roles: ['admin'] }) }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ from: () => ({ select: () => ({ eq: () => ({ order: async () => ({ data: [], error: null }) }) }) }) }) }));
vi.mock('./useOps', async importOriginal => ({ ...await importOriginal<typeof import('./useOps')>(), rpc: mock.rpc }));
import { LogsTab } from './LogsTab';

const meeting = (id: string) => ({ id, class_id: 'class', teacher_id: 'teacher', status: 'scheduled', starts_at: '2000-01-01T09:00:00+07:00', ends_at: '2000-01-01T10:00:00+07:00', room_id: 'room', pay_kind: 'regular', course_levels: ['demo'] });
const log = (id: string) => ({ id, session_id: id, author_id: 'teacher', status: 'submitted', updated_at: 'u', created_at: '2000-01-01T04:00:00Z', present: 3, total: 4, lessons: ['demo-lesson'] });
const data = (logs: string[]) => ({
  classes: [{ id: 'class', name: 'Synthetic class', status: 'active', needs_admin_review: false }],
  sessions: logs.map(meeting), teaching_logs: logs.map(log), rooms: [], class_members: [], attendance: [],
  profiles: [{ id: 'teacher', display_name: 'Demo Teacher' }],
}) as unknown as OpsData;
let root: Root | undefined, client: QueryClient;
const mount = async (logs: string[], preview: boolean) => {
  mock.rpc.mockImplementation(async (_name: string, args: { p_log: string }) => ({ data: { matches: args.p_log === 'clean', flags: args.p_log === 'clean' ? [] : ['demo-flag'] }, error: null }));
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: ['/admin/logs'] }, createElement(LogsTab, { data: data(logs), run: async () => true, admin: true, preview })))); await settle(); });
  await act(async () => { await settle(); });
};
const byClass = (name: string) => find(e => (e.getAttribute('class') ?? '').split(' ').includes(name));
const cards = () => elementsIn(dom.document.body).filter(e => e.tagName === 'ARTICLE');
const button = (text: string) => find(e => e.tagName === 'BUTTON' && e.textContent.startsWith(text));
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); mock.rpc.mockReset(); resetDom(); });
afterAll(removeDom);

describe('new admin view class log review', () => {
  it('puts the queue first, counts ready reports and filters by group', async () => {
    await mount(['clean', 'flagged'], true);
    const all = elementsIn(dom.document.body), review = byClass('admin-log-review')!, monitor = byClass('report-monitor')!;
    expect(all.indexOf(review)).toBeLessThan(all.indexOf(monitor));
    expect(review.textContent).toContain(logPageEn.line(2, 1));
    expect(button(reportsEn.approveClean.replace('{n}', '1'))).toBeTruthy();
    expect(cards()).toHaveLength(2);
    await act(async () => { reactProps(button(logPageEn.groups.check)).onClick(); await settle(); });
    expect(cards()).toHaveLength(1);
    const evidence = elementsIn(cards()[0]).find(e => e.getAttribute('class') === 'ops-evidence')!;
    expect(evidence.getAttribute('data-evidence')).toBe('flag');
    expect(reactProps(button(logPageEn.groups.check))['aria-pressed']).toBe(true);
    await act(async () => { reactProps(button(logPageEn.groups.clean)).onClick(); await settle(); });
    expect(cards()).toHaveLength(1);
    expect(elementsIn(cards()[0]).find(e => e.getAttribute('class') === 'ops-evidence')!.getAttribute('data-evidence')).toBe('ok');
  });

  it('shows a clear band when nothing waits', async () => {
    await mount([], true);
    expect(byClass('school-today-band')!.textContent).toContain(opsEn.noReview);
    expect(byClass('admin-segments')).toBeNull();
  });

  it('leaves the legacy admin view unchanged with the switch off', async () => {
    await mount(['clean', 'flagged'], false);
    const all = elementsIn(dom.document.body);
    expect(byClass('admin-log-review')).toBeNull();
    expect(all.indexOf(byClass('report-monitor')!)).toBeLessThan(all.indexOf(find(e => e.tagName === 'H2' && e.textContent === opsEn.reviewQueue)!));
    expect(cards()).toHaveLength(2);
    expect(all.some(e => e.getAttribute('data-evidence') !== null)).toBe(false);
  });
});

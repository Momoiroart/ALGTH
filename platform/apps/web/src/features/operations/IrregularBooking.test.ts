import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { IrregularClassDraft } from './IrregularBooking';
import { irregularBookingEn as copy } from '../../i18n/irregular-booking.en';
import type { OpsData } from './useOps';
const mock = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc: mock.rpc }) }));
vi.mock('./classDetails', async original => ({ ...await original<typeof import('./classDetails')>(), loadClassDetails: async () => ({ available: true, details: null }) }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'admin' } }, profile: { org_id: 'org' } }) }));
const row = { id: 'class', name: 'Synthetic class', teacher_id: 'teacher' };
const data = { classes: [row], profiles: [{ id: 'teacher', status: 'active', display_name: 'Synthetic Teacher' }], user_roles: [{ user_id: 'teacher', role: 'teacher' }], rooms: [] } as unknown as OpsData;
let root: Root | undefined, client: QueryClient;
const mount = async (source = data) => {
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(['class-details', 'org', 'admin', 'class'], { available: true, details: null });
  const onLocked = vi.fn();
  await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(IrregularClassDraft, { row, data: source, onLocked }))); await settle(); });
  return onLocked;
};
const click = (text: string) => act(async () => { await reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === text)).onClick(); await settle(); });
const day = () => act(async () => { await reactProps(find(e => e.tagName === 'BUTTON' && e.getAttribute('class') === 'calendar-date')).onClick(); await settle(); });
const preview = (count = 1, issues: unknown[] = []) => ({ data: { rows: Array.from({ length: count }, () => ({})), issues, round: null, settings: { details_revision: 0, course_id: null, course_revision: null } } });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); mock.rpc.mockReset(); resetDom(); });
afterAll(removeDom);
describe('irregular booking interaction', () => {
  const catalog = { ...data, operational_courses: [{ id: 'course', org_id: 'org', name: 'Synthetic mapped', kind: 'custom' as const, status: 'active' as const, revision: 1, restrict_teachers: false, default_pay_kind: 'regular', default_course_levels: ['python-pro'] }], class_operational_courses: [{ class_id: 'class', course_id: 'course' }] };
  it('preserves an explicit CUD choice for a mapped regular class and refreshes operations after booking', async () => {
    mock.rpc.mockResolvedValueOnce(preview()).mockResolvedValueOnce({ data: { count: 1, session_ids: ['session'] } });
    await mount(catalog); client.setQueryData(['operations', 'admin'], data);
    await act(async () => reactProps(find(e => e.tagName === 'SELECT' && reactProps(e).name === 'payKind')).onChange({ target: { value: 'CUD' } }));
    await day(); await click(copy.check);
    expect(mock.rpc.mock.calls[0][1]).toMatchObject({ p_pay_kind: 'CUD', p_course_levels: [] });
    await click(copy.book(1));
    expect(mock.rpc.mock.calls[1][1]).toMatchObject({ p_pay_kind: 'CUD', p_course_levels: [] });
    expect(client.getQueryState(['operations', 'admin'])?.isInvalidated).toBe(true);
  });
  it('asks the server for the course default without forcing a different meeting length', async () => {
    mock.rpc.mockResolvedValue(preview());
    await mount({ ...catalog, operational_courses: catalog.operational_courses.map(c => ({ ...c, default_pay_kind: 'IL', default_course_levels: [] })) });
    await day(); await click(copy.check);
    expect(mock.rpc.mock.calls[0][1]).toMatchObject({ p_pay_kind: null, p_meetings: [expect.objectContaining({ minutes: 90 })] });
  });
  it('holds dates when changing month and sends one sorted batch', async () => {
    mock.rpc.mockResolvedValue(preview(2)); const onLocked = await mount(); await day();
    await act(async () => { await reactProps(find(e => e.tagName === 'INPUT' && /^\d{4}-\d{2}$/.test(String(reactProps(e).value)))).onChange({ target: { value: '2030-01' } }); await settle(); });
    await day(); await click(copy.check);
    expect(onLocked).toHaveBeenLastCalledWith(true);
    expect(mock.rpc.mock.calls[0][0]).toBe('preview_session_batch'); expect(mock.rpc.mock.calls[0][1].p_meetings).toHaveLength(2);
    expect(dom.document.body.textContent).toContain(copy.ready);
  });
  it('retries an unknown save with exactly the same request ID and payload', async () => {
    mock.rpc.mockResolvedValueOnce(preview()).mockRejectedValueOnce(new Error('synthetic lost response')).mockResolvedValue({ data: { count: 1, session_ids: ['session'] } });
    await mount(); await day(); await click(copy.check); await click(copy.book(1));
    expect(dom.document.body.textContent).toContain(copy.uncertain);
    expect(find(e => e.tagName === 'BUTTON' && e.textContent === copy.edit)).toBeNull();
    await click(copy.retry); expect(mock.rpc.mock.calls[1]).toEqual(mock.rpc.mock.calls[2]);
    expect(dom.document.body.textContent).toContain(copy.saved(1));
  });
  it('requires changes and another check when preview reports a conflict', async () => {
    mock.rpc.mockResolvedValue(preview(1, [{ row: 1, reason: 'teacher-conflict' }]));
    await mount(); await day(); await click(copy.check);
    expect(dom.document.body.textContent).toContain(copy.issues['teacher-conflict']);
    expect(find(e => e.tagName === 'BUTTON' && e.textContent === copy.book(1))).toBeNull();
    await click(copy.edit); expect(find(e => e.tagName === 'BUTTON' && e.textContent === copy.check)).not.toBeNull();
    expect(mock.rpc).toHaveBeenCalledOnce();
  });
  it('a newly detected server conflict returns to checking without losing dates', async () => {
    mock.rpc.mockResolvedValueOnce(preview()).mockResolvedValueOnce({ error: { code: '23P01' } });
    await mount(); await day(); await click(copy.check); await click(copy.book(1));
    expect(dom.document.body.textContent).toContain(copy.changed); expect(dom.document.body.textContent).toContain(copy.selected(1));
    expect(find(e => e.tagName === 'BUTTON' && e.textContent === copy.check)).not.toBeNull();
  });
  it('makes only one booking request while confirmation is pending', async () => {
    let resolve!: (value: unknown) => void;
    mock.rpc.mockResolvedValueOnce(preview()).mockReturnValueOnce(new Promise(r => { resolve = r; }));
    await mount(); await day(); await click(copy.check); await click(copy.book(1)); await click(copy.booking);
    expect(mock.rpc).toHaveBeenCalledTimes(2);
    await act(async () => { resolve({ data: { count: 1, session_ids: ['session'] } }); await settle(); });
    expect(dom.document.body.textContent).toContain(copy.saved(1));
  });
});

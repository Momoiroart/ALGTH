import { readFileSync } from 'node:fs';
import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IrregularClassDraft } from './IrregularBooking';
import { irregularBookingEn as copy } from '../../i18n/irregular-booking.en';
import { coursePayEn as payCopy } from '../../i18n/course-pay.en';
import type { OpsData } from './useOps';
import { bookingClassTeacherEn as classTeacherCopy } from '../../i18n/booking-class-teacher.en';
const mock = vi.hoisted(() => ({ rpc: vi.fn(), template: vi.fn(), assign: vi.fn() }));
vi.mock('./bookingClassTeacherModel', () => ({ saveBookingClassTeacher: mock.assign, readBookingClassTeacher: vi.fn() }));
vi.mock('./coursePayDefaults', async original => ({ ...await original<typeof import('./coursePayDefaults')>(), loadLatestPayTemplate: mock.template }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc: mock.rpc }) }));
vi.mock('./classDetails', async original => ({ ...await original<typeof import('./classDetails')>(), loadClassDetails: async () => ({ available: true, details: null }) }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'admin' } }, profile: { org_id: 'org' } }) }));
const row = { id: 'class', name: 'Synthetic class', teacher_id: 'teacher' };
const data = { classes: [row], profiles: [{ id: 'teacher', status: 'active', display_name: 'Synthetic Teacher' }], user_roles: [{ user_id: 'teacher', role: 'teacher' }], rooms: [], sessions: [] } as unknown as OpsData;
let root: Root | undefined, client: QueryClient, lockCallback = vi.fn();
const rerender = async (source: OpsData) => {
  await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement('section', { className: 'irregular-booking' }, createElement(IrregularClassDraft, { row: source.classes[0], data: source, onLocked: lockCallback })))); await settle(); });
  for (let i = 0; i < 3; i++) await act(settle);
};
const mount = async (source = data) => {
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(['class-details', 'org', 'admin', 'class'], { available: true, details: null });
  lockCallback = vi.fn(); await rerender(source);
  return lockCallback;
};
const click = (text: string) => act(async () => { await reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === text)).onClick(); await settle(); });
const day = () => act(async () => { await reactProps(find(e => e.tagName === 'BUTTON' && e.getAttribute('class') === 'calendar-date')).onClick(); await settle(); });
const preview = (count = 1, issues: unknown[] = []) => ({ data: { rows: Array.from({ length: count }, () => ({})), issues, round: null, settings: { details_revision: 0, course_id: null, course_revision: null } } });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); mock.rpc.mockReset(); resetDom(); });
afterAll(removeDom);
beforeEach(() => mock.template.mockReset().mockResolvedValue(null));
describe('irregular booking interaction', () => {
  it('saves a class teacher before checking while preserving dates and per-meeting teachers', async () => {
    const unassigned = { ...data, classes: [{ ...row, teacher_id: null }],
      profiles: [...data.profiles, { id: 'other', status: 'active', display_name: 'Synthetic Other' }],
      user_roles: [...data.user_roles, { user_id: 'other', role: 'teacher' }] };
    mock.assign.mockResolvedValue({ teacherId: 'other', saved: true }); mock.rpc.mockResolvedValue(preview());
    await mount(unassigned);
    const section = find(e => e.getAttribute('class') === 'booking-class-teacher')!;
    const meetingTeacher = find(e => e.tagName === 'SELECT' && !section.contains(e) && reactProps(e).value === '' && !reactProps(e).name);
    await act(async () => { reactProps(meetingTeacher).onChange({ target: { value: 'teacher' } }); await settle(); });
    await day();
    const assignment = find(e => e.tagName === 'SELECT' && section.contains(e));
    await act(async () => { reactProps(assignment).onChange({ target: { value: 'other' } }); await settle(); });
    await click(copy.check); expect(mock.rpc).not.toHaveBeenCalled();
    expect(lockCallback).toHaveBeenLastCalledWith(true);
    await click(classTeacherCopy.save); await click(copy.check);
    expect(mock.assign).toHaveBeenCalledWith(expect.anything(), 'org', 'class', 'other');
    expect(mock.rpc.mock.calls[0][1].p_meetings).toEqual([expect.objectContaining({ teacher_id: 'teacher' })]);
    expect(dom.document.body.textContent).toContain(copy.selected(1));
  });
  const catalog = { ...data, operational_courses: [{ id: 'course', org_id: 'org', name: 'Synthetic mapped', kind: 'custom' as const, status: 'active' as const, revision: 1, restrict_teachers: false, default_pay_kind: 'regular', default_course_levels: ['python-pro'] }], class_operational_courses: [{ class_id: 'class', course_id: 'course' }] };
  const payKind = () => reactProps(find(e => e.tagName === 'SELECT' && reactProps(e).name === 'payKind')).value;
  it('visibly marks a picked date as well as setting its pressed state', async () => {
    await mount(); await day();
    const picked = find(e => e.tagName === 'BUTTON' && e.getAttribute('class') === 'calendar-date');
    expect(picked?.textContent).toContain('✓'); expect(reactProps(picked)['aria-pressed']).toBe(true);
    const mark = find(e => e.getAttribute('class') === 'report-selected-mark');
    expect(mark?.parentElement).toBe(picked);
    expect(find(e => e.getAttribute('class') === 'irregular-booking')?.contains(picked)).toBe(true);
    // This harness has no layout engine. Pin the CSS containing-block contract too;
    // Relief verifies actual mark bounds against this date button in browser QA.
    const css = readFileSync(new URL('./irregular-booking.css', import.meta.url), 'utf8');
    const cellRule = css.match(/\.irregular-booking\s+\.calendar-date\s*\{([^}]+)\}/)?.[1];
    expect(cellRule).toMatch(/\bposition\s*:\s*relative\s*;/);
  });
  it('does not claim a missing rate when the calendar did not load rates', async () => {
    await mount(catalog); await day();
    expect(dom.document.body.textContent).not.toContain(payCopy.noRate);
    expect(dom.document.body.textContent).not.toContain(payCopy.pending);
    expect(dom.document.body.textContent).toContain('Check confirmed rates in Income & pay.');
  });
  it('keeps draft pay when the main calendar changes to an empty month', async () => {
    const template = { id: 'weekly', class_id: 'class', kind: 'weekly', status: 'scheduled', unscheduled: false, starts_at: '2026-10-01T10:00:00Z', pay_kind: 'IL' };
    mock.template.mockResolvedValue(template);
    await mount({ ...data, sessions: [template] }); await day(); expect(payKind()).toBe('IL');
    await rerender({ ...data, sessions: [] }); expect(payKind()).toBe('IL');
  });
  it('reads the latest eligible weekly template outside the visible month once', async () => {
    mock.template.mockResolvedValue({ pay_kind: 'CUD', course_levels: [] });
    await mount({ ...data, sessions: [] }); expect(payKind()).toBe('CUD');
    await rerender({ ...data, sessions: [] }); expect(mock.template).toHaveBeenCalledOnce();
  });
  it('blocks booking on a failed template read and recovers without inventing pay', async () => {
    mock.template.mockRejectedValueOnce(new Error('synthetic offline')).mockResolvedValue({ pay_kind: 'CUD', course_levels: [] });
    await mount(); expect(dom.document.body.textContent).toContain(copy.templateFailed);
    expect(find(e => e.tagName === 'SELECT' && reactProps(e).name === 'payKind')).toBeNull();
    await click(copy.check); expect(mock.rpc).not.toHaveBeenCalled();
    await click('Retry'); await act(settle); await act(settle);
    expect(payKind()).toBe('CUD');
    expect(reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === copy.check)).disabled).toBe(false);
  });
  it('keeps a manual pay choice across background calendar data and template changes', async () => {
    mock.template.mockResolvedValue({ pay_kind: 'IL', course_levels: [] });
    await mount();
    await act(async () => reactProps(find(e => e.tagName === 'SELECT' && reactProps(e).name === 'payKind')).onChange({ target: { value: 'CUD' } }));
    mock.template.mockResolvedValue({ pay_kind: 'regular', course_levels: ['python-start'] });
    await act(async () => { await client.invalidateQueries({ queryKey: ['booking-pay-template'] }); await settle(); });
    await rerender({ ...data, sessions: [] }); expect(payKind()).toBe('CUD'); expect(mock.template).toHaveBeenCalledOnce();
  });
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
    await mount(); await day(); await click(copy.check);
    client.setQueryData(['calendar','closed-week'],{revision:'old'});
    client.setQueryData(['calendar-metadata','closed'],{revision:'old'});
    await click(copy.book(1));
    expect(client.getQueryState(['calendar','closed-week'])).toBeUndefined();
    expect(client.getQueryState(['calendar-metadata','closed'])).toBeUndefined();
    expect(dom.document.body.textContent).toContain(copy.uncertain);
    expect(find(e => e.getAttribute('data-feedback') === 'error') !== null).toBe(true);
    expect(find(e => e.tagName === 'BUTTON' && e.textContent === copy.edit)).toBeNull();
    await click(copy.retry); expect(mock.rpc.mock.calls[1]).toEqual(mock.rpc.mock.calls[2]);
    expect(dom.document.body.textContent).toContain(copy.saved(1));
    expect(find(e => e.getAttribute('data-feedback') === 'success') !== null).toBe(true);
  });
  it('shows the selected class branch and cancellation counts without marking existing bookings as draft dates',async()=>{
    const month=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'}).slice(0,7);
    await mount({...data,classes:[{...row,branch:'Online'}],sessions:[
      {id:'existing',class_id:row.id,status:'cancelled',starts_at:`${month}-01T10:00:00+07:00`,ends_at:`${month}-01T11:00:00+07:00`},
      {id:'hidden',class_id:'other',status:'scheduled',starts_at:`${month}-01T10:00:00+07:00`,ends_at:`${month}-01T11:00:00+07:00`},
    ]});
    const first=find(e=>e.tagName==='BUTTON'&&e.getAttribute('class')==='calendar-date')!;
    expect(first.getAttribute('aria-label')).toContain('Cancelled: 1');
    expect(reactProps(first)['aria-pressed']).toBe(false);
    expect(find(e=>e.tagName==='UL'&&e.getAttribute('aria-label')==='Branch and cancellation colours')).not.toBeNull();
  });
  it.each(['teacher-conflict', 'pay-locked'])('requires changes and another check when preview reports %s', async reason => {
    mock.rpc.mockResolvedValue(preview(1, [{ row: 1, reason }]));
    await mount(); await day(); await click(copy.check);
    expect(dom.document.body.textContent).toContain(copy.issues[reason]);
    expect(find(e => e.getAttribute('data-feedback') === 'error') !== null).toBe(true);
    const list = find(e => e.tagName === 'UL' && e.textContent.includes(copy.issues[reason]));
    expect(list).not.toBeNull();
    expect(list?.getAttribute('role')).toBeNull();
    const feedback = find(e => e.getAttribute('data-feedback') === 'error');
    expect(list?.parentElement).toBe(feedback);
    expect(feedback?.getAttribute('aria-live')).toBe('polite');
    expect(find(e => e.tagName === 'BUTTON' && e.textContent === copy.book(1))).toBeNull();
    await click(copy.edit); expect(find(e => e.tagName === 'BUTTON' && e.textContent === copy.check)).not.toBeNull();
    expect(mock.rpc).toHaveBeenCalledOnce();
  });
  it('explains a pay-period lock that races the booking attempt', async () => {
    mock.rpc.mockResolvedValueOnce(preview()).mockResolvedValueOnce({ error: { code: '42501', message: 'Pay period is locked' } });
    await mount(); await day(); await click(copy.check); await click(copy.book(1));
    expect(dom.document.body.textContent).toContain(copy.issues['pay-locked']);
    expect(dom.document.body.textContent).not.toContain(copy.denied);
    expect(dom.document.body.textContent).toContain(copy.selected(1));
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

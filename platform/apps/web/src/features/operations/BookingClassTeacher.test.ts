import { dom, find, reactProps, resetDom, removeDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BookingClassTeacher } from './BookingClassTeacher';
import { bookingClassTeacherEn as en } from '../../i18n/booking-class-teacher.en';
import { bookingClassTeacherTh as th } from '../../i18n/booking-class-teacher.th';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';
const mock = vi.hoisted(() => ({ save: vi.fn(), read: vi.fn(), locale: 'en' }));
vi.mock('./bookingClassTeacherModel', () => ({ saveBookingClassTeacher: mock.save, readBookingClassTeacher: mock.read }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({}) }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: mock.locale, profile: { org_id: 'org' } }) }));
let root: Root | null = null, query: QueryClient;
const block = vi.fn();
const button = (label: string) => find(e => e.tagName === 'BUTTON' && e.textContent === label);
const select = () => find(e => e.tagName === 'SELECT');
async function mount(teacherId: string | null = null, disabled = false) {
  query = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(QueryClientProvider, { client: query }, createElement(BookingClassTeacher, {
    row: { id: 'class', teacher_id: teacherId }, teachers: [{ id: 'teacher', display_name: 'Synthetic Teacher' }], disabled, onBlocked: block,
  }))); await settle(); });
}
async function choose(value: string) { await act(async () => { reactProps(select()).onChange({ target: { value } }); await settle(); }); }
async function press(label: string) { await act(async () => { reactProps(button(label)).onClick(); await settle(); }); await act(settle); }
beforeEach(() => { mock.locale = 'en'; mock.save.mockResolvedValue({ teacherId: 'teacher', saved: true }); });
afterEach(async () => { await act(async () => root?.unmount()); root = null; query?.clear(); resetDom(); vi.resetAllMocks(); });
afterAll(removeDom);
it.each([{ locale: 'en', copy: en }, { locale: 'th', copy: th }])('offers optional assignment, then confirms the class-only write in $locale', async ({ locale, copy }) => {
  mock.locale = locale; await mount(); expect(dom.document.body.textContent).toContain(copy.warning); expect(block).toHaveBeenLastCalledWith(false);
  expect(reactProps(select()).name).toBeUndefined();
  await choose('teacher'); expect(block).toHaveBeenLastCalledWith(true);
  await press(copy.save); expect(mock.save).toHaveBeenCalledExactlyOnceWith({}, 'org', 'class', 'teacher');
  expect(dom.document.body.textContent).toContain(copy.saved); expect(dom.document.body.textContent).not.toContain(copy.warning);
  expect(block).toHaveBeenLastCalledWith(false); expect(dom.document.activeElement?.textContent).toBe(copy.saved);
});
it('shows no warning or write for an assigned class', async () => { await mount('existing'); expect(select()).toBeNull(); expect(mock.save).not.toHaveBeenCalled(); });
it('can keep the class unassigned without a write', async () => { await mount(); await choose('teacher'); await choose(''); expect(block).toHaveBeenLastCalledWith(false); expect(mock.save).not.toHaveBeenCalled(); });
it('deduplicates rapid clicks and holds booking until assignment is confirmed', async () => {
  let resolve!: (value: unknown) => void; mock.save.mockImplementation(() => new Promise(r => { resolve = r; }));
  await mount(); await choose('teacher'); const click = reactProps(button(en.save)).onClick;
  await act(async () => { click(); click(); await settle(); });
  expect(mock.save).toHaveBeenCalledOnce(); expect(reactProps(select()).disabled).toBe(true); expect(block).toHaveBeenLastCalledWith(true);
  await act(async () => { resolve({ teacherId: 'teacher', saved: true }); await settle(); }); expect(block).toHaveBeenLastCalledWith(false);
});
it.each([{ locale: 'en', copy: en, ops: opsEn }, { locale: 'th', copy: th, ops: opsTh }])('maps eligibility, busy and authorization errors beside the field in $locale', async ({ locale, copy, ops }) => {
  mock.locale = locale; await mount(); await choose('teacher');
  for (const [error, text] of [[{ code: '22023', message: 'Teacher not eligible for course' }, ops.courseTeacherIneligible], [{ code: '55P03' }, ops.errors.busy], [{ code: '42501' }, ops.errors.denied]] as const) {
    mock.save.mockRejectedValueOnce(error); await press(copy.save);
    expect(dom.document.activeElement?.textContent).toBe(text); expect(reactProps(select())['aria-invalid']).toBe(true);
    expect(block).toHaveBeenLastCalledWith(true);
  }
});
it('recovers an unknown save with a read-only retry and never claims success for another teacher', async () => {
  mock.save.mockRejectedValue({ code: 'assignment_unknown' }); mock.read.mockResolvedValue({ teacherId: 'other', saved: false });
  await mount(); await choose('teacher'); await press(en.save);
  expect(dom.document.body.textContent).toContain(en.unknown); expect(reactProps(select()).disabled).toBe(true);
  await press(en.retry); expect(mock.save).toHaveBeenCalledOnce(); expect(mock.read).toHaveBeenCalledExactlyOnceWith({}, 'org', 'class', 'teacher');
  expect(dom.document.body.textContent).toContain(en.other); expect(dom.document.body.textContent).not.toContain(en.saved);
  expect(block).toHaveBeenLastCalledWith(false);
});
it('clears a confirmed failed assignment without discarding booking state', async () => {
  mock.save.mockResolvedValue({ teacherId: null, saved: false }); await mount(); await choose('teacher'); await press(en.save);
  expect(dom.document.body.textContent).toContain(en.empty); expect(reactProps(select()).value).toBe(''); expect(block).toHaveBeenLastCalledWith(false);
});
it('refuses a disabled action even when its callback is invoked directly', async () => { await mount(null, true); await choose('teacher'); await press(en.save); expect(mock.save).not.toHaveBeenCalled(); });

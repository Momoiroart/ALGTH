import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { CoursePayEditor } from './CoursePayEditor';
import { coursePayEn } from '../../i18n/course-pay.en';
import { coursePayTh } from '../../i18n/course-pay.th';
import { operationalCoursesEn as common } from '../../i18n/operational-courses.en';
import type { OperationalCourse } from './operationalCourses';

const mock = vi.hoisted(() => ({ rpc: vi.fn(), locale: 'en' }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc: mock.rpc }) }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: mock.locale }) }));
const course: OperationalCourse = { id: 'synthetic', org_id: 'org', name: 'Synthetic course', revision: 4, kind: 'custom', status: 'active', restrict_teachers: false, default_pay_kind: 'regular', default_course_levels: [] };
let root: Root | undefined;
const mount = async (value = course, options: Partial<Parameters<typeof CoursePayEditor>[0]> = {}) => {
  const onSaved = vi.fn(), onClose = vi.fn(), onReload = vi.fn(), onConflict = vi.fn();
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(CoursePayEditor, { course: value, rates: [], onSaved, onClose, onReload, onConflict, ...options })); await settle(); });
  return { onSaved, onClose, onReload, onConflict };
};
const submit = () => act(async () => { find(e => e.tagName === 'FORM')!.dispatchEvent(dom.event('submit')); await settle(); });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; mock.rpc.mockReset(); mock.locale = 'en'; resetDom(); });
afterAll(removeDom);

describe('course pay editing', () => {
  it.each([['en', coursePayEn], ['th', coursePayTh]] as const)('validates regular mapping in %s before a write', async (locale, copy) => {
    mock.locale = locale; await mount(); expect(dom.document.activeElement?.tagName).toBe('SELECT');
    await submit(); expect(mock.rpc).not.toHaveBeenCalled();
    expect(dom.document.activeElement?.textContent).toBe(copy.invalid);
    expect(dom.document.body.textContent).toContain(copy.pending);
  });
  it('keeps uncertain saves retryable with the same mapping/revision and no invented amount', async () => {
    mock.rpc.mockRejectedValueOnce(new Error('synthetic offline')).mockResolvedValue({ data: { ...course, revision: 5, default_pay_kind: 'IL' }, error: null });
    const { onSaved } = await mount({ ...course, default_pay_kind: 'IL', default_course_levels: [] });
    await submit(); expect(dom.document.activeElement?.textContent).toBe(common.failed);
    await submit();
    expect(mock.rpc).toHaveBeenCalledTimes(2);
    expect(mock.rpc.mock.calls[1]).toEqual(mock.rpc.mock.calls[0]);
    expect(mock.rpc.mock.calls[0]).toEqual(['set_operational_course_pay', { p_course: 'synthetic', p_revision: 4, p_pay_kind: 'IL', p_course_levels: [] }]);
    expect(onSaved).toHaveBeenCalledOnce();
  });
  it('reloads a conflicting mapping, focuses its recovery action and uses the new revision only after reload', async () => {
    mock.rpc.mockResolvedValueOnce({ error: { code: '40001' } }).mockResolvedValue({ data: { ...course, revision: 6 }, error: null });
    const fresh = { ...course, revision: 5, default_pay_kind: 'CUD', name: 'Fresh synthetic course' };
    const onReload = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(fresh);
    const { onConflict } = await mount({ ...course, default_pay_kind: 'IL' }, { onReload });
    await submit(); expect(onConflict).toHaveBeenCalledOnce(); expect(dom.document.activeElement?.textContent).toBe(common.reload);
    await submit(); expect(mock.rpc).toHaveBeenCalledOnce();
    const reload = () => act(async () => { await reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === common.reload)).onClick(); await settle(); });
    await reload(); expect(dom.document.activeElement?.textContent).toBe(common.reload);
    await reload(); expect(dom.document.activeElement?.tagName).toBe('SELECT');
    expect(dom.document.body.textContent).toContain(fresh.name);
    await submit(); expect(mock.rpc).toHaveBeenLastCalledWith('set_operational_course_pay', { p_course: 'synthetic', p_revision: 5, p_pay_kind: 'CUD', p_course_levels: [] });
  });
  it('blocks duplicate requests and Escape while the server reply is pending', async () => {
    let resolve!: (r: unknown) => void; mock.rpc.mockReturnValue(new Promise(r => { resolve = r; }));
    const { onClose, onSaved } = await mount({ ...course, default_pay_kind: null });
    await submit(); await submit();
    await act(async () => { find(e => e.tagName === 'DIALOG')!.escape(); await settle(); });
    expect(mock.rpc).toHaveBeenCalledOnce(); expect(onClose).not.toHaveBeenCalled();
    await act(async () => { resolve({ data: { ...course, default_pay_kind: null }, error: null }); await settle(); });
    expect(onSaved).toHaveBeenCalledOnce();
  });
});

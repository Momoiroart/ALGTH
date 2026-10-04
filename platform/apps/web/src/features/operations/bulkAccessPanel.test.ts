import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { BulkLessonAccessPanel } from './BulkLessonAccessPanel';
import { bulkAccessEn as copy } from '../../i18n/bulk-access.en';
import type { BulkRequest } from './bulkAccessRequest';
import type { OpsData } from './useOps';

vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'admin' } } }) }));
const fixture = () => ({
  classes: [{ id: 'class', org_id: 'org', learning_platform: 'ours' }],
  class_courses: [{ class_id: 'class', org_id: 'org', course_id: 'course', version_id: 'v1' }],
  courses: [{ id: 'course', org_id: 'org', title: { en: 'Synthetic course' } }],
  course_versions: [{ id: 'v1', org_id: 'org', course_id: 'course', version: 'one' }],
  modules: [{ id: 'm1', sort_order: 1, title: { en: 'First module' } }],
  lessons: ['a', 'b'].map((id, i) => ({ id, org_id: 'org', course_id: 'course', content_version: 'one', module_id: 'm1', sort_order: i, title: { en: `Lesson ${id}` } })),
  class_lesson_access: [{ class_id: 'class', lesson_id: 'a', state: 'open', open_at: '2030-01-02T03:00:00.123456+00:00' }],
} as unknown as OpsData);
let root: Root | undefined, source: OpsData;
const apply = vi.fn(), reload = vi.fn(), busy = vi.fn();
const successful = (r: BulkRequest) => ({ class_id: r.p_class, course_id: r.p_course, version_id: r.p_version,
  target: r.p_target, total: r.p_items.length, changed: r.p_items.length, unchanged: 0, replayed: false });
const render = async () => {
  await act(async () => { root!.render(createElement(BulkLessonAccessPanel, { data: source, classId: 'class', onApply: apply, onReload: reload, onBusy: busy })); await settle(); });
};
const click = async (label: string) => act(async () => {
  const node = find(e => e.tagName === 'BUTTON' && e.textContent === label);
  expect(reactProps(node).disabled).not.toBe(true);
  reactProps(node).onClick(); await settle();
});
const pickAll = async () => act(async () => {
  const node = find(e => e.tagName === 'INPUT' && e.parentElement?.textContent === copy.selectAll);
  reactProps(node).onChange({ target: { checked: true } }); await settle();
});
const mount = async () => {
  source = fixture();
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  apply.mockImplementation(async (request: BulkRequest) => successful(request));
  reload.mockImplementation(async () => source);
  await render();
  await act(async () => { reactProps(find(e => e.tagName === 'SELECT')).onChange({ target: { value: 'course:v1' } }); await settle(); });
};
const text = () => dom.document.body.textContent;
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; apply.mockReset(); reload.mockReset(); busy.mockReset(); resetDom(); });
afterAll(removeDom);

describe('bulk access isolated React interactions (not browser acceptance)', () => {
  it('requires explicit course/selection/confirmation and lets a user cancel without writes', async () => {
    await mount(); await pickAll(); await click(copy.open);
    expect(text()).toContain(copy.confirmOpen(2, 'Synthetic course'));
    expect(text()).toContain(copy.schedules(1));
    expect(apply).not.toHaveBeenCalled();
    await click(copy.cancel);
    expect(text()).toContain(copy.selected(2));
    expect(apply).not.toHaveBeenCalled();
  });
  it('uses receipt counts, clears selection only after successful refresh and preserves raw precision', async () => {
    await mount(); await pickAll(); await click(copy.hide); await click(copy.confirm);
    expect(apply).toHaveBeenCalledOnce(); expect(reload).toHaveBeenCalledOnce();
    expect(apply.mock.calls[0][0].p_items[0].expected_open_at).toBe('2030-01-02T03:00:00.123456+00:00');
    expect(text()).toContain(copy.saved(2, 0));
    expect(reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === copy.open)).disabled).toBe(true);
  });
  it('retries a lost reply with the same frozen request and reports replay without reapplying', async () => {
    await mount();
    apply.mockRejectedValueOnce(new Error('offline')).mockImplementationOnce(async (r: BulkRequest) => ({ ...successful(r), replayed: true }));
    await pickAll(); await click(copy.open); await click(copy.confirm);
    expect(text()).toContain(copy.failed);
    const first = apply.mock.calls[0][0];
    await click(copy.retry);
    expect(apply.mock.calls[1][0]).toBe(first);
    expect(text()).toContain(copy.replayed);
  });
  it('known save plus failed refresh offers read-only recovery and never resends the write', async () => {
    await mount(); reload.mockRejectedValueOnce(new Error('read failed')).mockResolvedValueOnce(source);
    await pickAll(); await click(copy.open); await click(copy.confirm);
    expect(text()).toContain(copy.savedLoadFailed);
    expect(text()).not.toContain(copy.retry);
    await click(copy.reload);
    expect(apply).toHaveBeenCalledOnce(); expect(reload).toHaveBeenCalledTimes(2);
    expect(text()).toContain(copy.saved(2, 0)); expect(text()).not.toContain(copy.savedLoadFailed);
  });
  it('keeps stale selected lessons, marks changed values, and needs acceptance plus a new confirmation/id', async () => {
    await mount(); apply.mockRejectedValueOnce({ code: '40001' });
    await pickAll(); await click(copy.hide); await click(copy.confirm);
    const first = apply.mock.calls[0][0];
    source = { ...source, class_lesson_access: [{ ...source.class_lesson_access[0], state: 'hidden', open_at: null }] };
    await render(); await click(copy.reload);
    expect(text()).toContain(copy.reviewTitle); expect(text()).toContain(copy.changedItem); expect(text()).toContain(copy.selected(2));
    expect(apply).toHaveBeenCalledOnce();
    await click(copy.useLatest(2)); await click(copy.open); await click(copy.confirm);
    expect(apply).toHaveBeenCalledTimes(2);
    expect(apply.mock.calls[1][0].p_request).not.toBe(first.p_request);
    expect(apply.mock.calls[1][0].p_items[0]).toEqual({ lesson_id: 'a', expected_status: 'hidden', expected_open_at: null });
  });
  it('failed stale refresh retains selection and cannot unlock a new write', async () => {
    await mount(); apply.mockRejectedValueOnce({ code: '40001' }); reload.mockRejectedValueOnce(new Error('offline'));
    await pickAll(); await click(copy.open); await click(copy.confirm); await click(copy.reload);
    expect(text()).toContain(copy.loadFailed); expect(text()).toContain(copy.selected(2));
    expect(reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === copy.open)).disabled).toBe(true);
    expect(apply).toHaveBeenCalledOnce();
  });
  it('double-click during save dispatches once and releases its lock after completion', async () => {
    await mount(); let finish!: (value: unknown) => void;
    apply.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    await pickAll(); await click(copy.open);
    await act(async () => {
      const button = find(e => e.tagName === 'BUTTON' && e.textContent === copy.confirm);
      const handler = reactProps(button).onClick; handler(); handler(); await settle();
    });
    expect(apply).toHaveBeenCalledOnce(); expect(busy).toHaveBeenLastCalledWith(true);
    await act(async () => { finish(successful(apply.mock.calls[0][0])); await settle(); });
    expect(busy).toHaveBeenLastCalledWith(false);
  });
  it('reload marks and removes deleted lessons only after acceptance, including an empty course', async () => {
    await mount(); await pickAll();
    source = { ...source, lessons: [] }; await render(); await click(copy.reload);
    expect(text()).toContain(copy.removed(2));
    await click(copy.useLatest(0));
    expect(text()).toContain(copy.selected(0)); expect(apply).not.toHaveBeenCalled();
  });
});

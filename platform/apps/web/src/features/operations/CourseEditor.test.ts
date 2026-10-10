// Isolated React event/focus checks using the existing synthetic DOM harness.
// Browser focus trapping, layout and real RLS belong to Relief's gate.
import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { CourseEditor } from './CourseCatalogWorkspace';
import { courseDraft, type CourseDraft } from './operationalCourses';
import { operationalCoursesEn } from '../../i18n/operational-courses.en';
import { operationalCoursesTh } from '../../i18n/operational-courses.th';

let root: Root | undefined;
const draft = (): CourseDraft => ({ ...courseDraft(undefined, [], 'synthetic-course-id'), name: 'Synthetic Custom Course' });
const submit = async () => { await act(async () => { find(e => e.tagName === 'FORM')!.dispatchEvent(dom.event('submit')); await settle(); }); };
const mount = async (initial: CourseDraft, onSave = vi.fn().mockResolvedValue(undefined), copy = operationalCoursesEn,
  options: Partial<Parameters<typeof CourseEditor>[0]> = {}) => {
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  const onClose = vi.fn();
  await act(async () => { root!.render(createElement(CourseEditor, { initial, teachers: [{ id: 'teacher', display_name: 'Synthetic teacher', available: true }], copy, onSave, onClose, ...options })); await settle(); });
  return { onSave, onClose };
};
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; resetDom(); });
afterAll(removeDom);

describe('course editor', () => {
  it('does not refocus an existing error when a parent supplies a new Reload callback', async () => {
    const initial = draft(), onSave = vi.fn().mockRejectedValue({ code: '23505' }), onClose = vi.fn();
    await mount(initial, onSave, operationalCoursesEn, { onReload: vi.fn() }); await submit();
    const select = find(e => e.tagName === 'SELECT')!; select.focus();
    await act(async () => { root!.render(createElement(CourseEditor, { initial, teachers: [], copy: operationalCoursesEn, onSave, onClose, onReload: vi.fn() })); await settle(); });
    expect(dom.document.activeElement).toBe(select);
  });
  it('reloads a stale revision explicitly and blocks resaving until the reload succeeds', async () => {
    const save = vi.fn().mockRejectedValueOnce({ code: '40001' }).mockResolvedValue(undefined);
    const fresh = { ...draft(), revision: 8, name: 'Latest synthetic course' };
    const onReload = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(fresh), onConflict = vi.fn();
    await mount({ ...draft(), revision: 7 }, save, operationalCoursesEn, { onReload, onConflict }); await submit();
    expect(onConflict).toHaveBeenCalledOnce(); expect(dom.document.activeElement?.textContent).toBe(operationalCoursesEn.reload);
    await submit(); expect(save).toHaveBeenCalledOnce();
    const reload = async () => act(async () => { await reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === operationalCoursesEn.reload)).onClick(); await settle(); });
    await reload(); expect(dom.document.activeElement?.textContent).toBe(operationalCoursesEn.reload);
    expect(dom.document.body.textContent).toContain(operationalCoursesEn.loadError);
    await reload(); expect(dom.document.activeElement?.tagName).toBe('INPUT');
    await submit(); expect(save).toHaveBeenLastCalledWith(fresh);
  });
  it('sorts teacher names and keeps initially selected inactive teachers available after unticking', async () => {
    const { onSave } = await mount({ ...draft(), restricted: true, teachers: ['old'] }, undefined, operationalCoursesEn, { teachers: [
      { id: 'active', display_name: 'Z synthetic', available: true }, { id: 'old', display_name: 'A synthetic', available: false },
    ] });
    const first = () => find(e => e.tagName === 'INPUT' && reactProps(e).type === 'checkbox');
    expect(first()?.parentNode?.textContent).toContain('A synthetic');
    await act(async () => reactProps(first()).onChange({ target: { checked: false } }));
    expect(first()?.parentNode?.textContent).toContain('A synthetic');
    expect(reactProps(first()).checked).toBe(false);
    await act(async () => reactProps(first()).onChange({ target: { checked: true } }));
    await submit(); expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ teachers: ['old'] }));
  });
  it.each([operationalCoursesEn, operationalCoursesTh])('opens on the name and validates a blank name before making a request', async copy => {
    const { onSave } = await mount({ ...draft(), name: '' }, undefined, copy);
    expect(dom.document.activeElement?.tagName).toBe('INPUT');
    await submit();
    expect(onSave).not.toHaveBeenCalled();
    expect(find(e => e.getAttribute('role') === 'alert')?.textContent).toBe(copy.nameError);
    expect(dom.document.activeElement?.getAttribute('aria-invalid')).toBe('true');
  });
  it('keeps the draft and focuses the actionable error after a rejected save', async () => {
    const save = vi.fn().mockRejectedValue({ code: '23505', message: 'never display raw server text' });
    await mount(draft(), save); await submit();
    expect(find(e => e.getAttribute('role') === 'alert')?.textContent).toBe(operationalCoursesEn.duplicate);
    await act(async () => { await settle(); });
    expect(dom.document.activeElement?.textContent).toBe(operationalCoursesEn.duplicate);
    expect(find(e => e.tagName === 'INPUT')?.value).toBe('Synthetic Custom Course');
    expect(dom.document.body.textContent).not.toContain('never display raw server text');
    await submit();
    expect(save).toHaveBeenCalledTimes(2);
    expect(save.mock.calls[1][0]).toEqual(save.mock.calls[0][0]);
  });
  it('requires a restricted teacher, retains a selected teacher hidden by search, then saves it', async () => {
    const { onSave } = await mount({ ...draft(), restricted: true });
    await submit(); expect(onSave).not.toHaveBeenCalled();
    expect(dom.document.activeElement?.textContent).toBe(operationalCoursesEn.teachersError);
    await act(async () => reactProps(find(e => e.tagName === 'INPUT' && reactProps(e).type === 'checkbox')).onChange({ target: { checked: true } }));
    await act(async () => reactProps(find(e => e.tagName === 'INPUT' && reactProps(e).type === 'search')).onChange({ target: { value: 'not matching' } }));
    expect(find(e => e.tagName === 'INPUT' && reactProps(e).type === 'checkbox')).toBeNull();
    await submit(); expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ teachers: ['teacher'] }));
  });
  it('blocks duplicate submits and Escape while the save is unresolved', async () => {
    let release!: () => void;
    const save = vi.fn(() => new Promise<void>(resolve => { release = resolve; }));
    const { onClose } = await mount(draft(), save);
    await submit(); await submit();
    expect(save).toHaveBeenCalledTimes(1);
    expect(find(e => e.tagName === 'FIELDSET')?.hasAttribute('disabled')).toBe(true);
    await act(async () => { find(e => e.tagName === 'DIALOG')!.escape(); await settle(); });
    expect(onClose).not.toHaveBeenCalled();
    expect(find(e => e.tagName === 'DIALOG')?.open).toBe(true);
    await act(async () => { release(); await settle(); });
    expect(find(e => e.tagName === 'FIELDSET')?.hasAttribute('disabled')).toBe(false);
  });
});

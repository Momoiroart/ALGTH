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
const mount = async (initial: CourseDraft, onSave = vi.fn().mockResolvedValue(undefined), copy = operationalCoursesEn) => {
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  const onClose = vi.fn();
  await act(async () => { root!.render(createElement(CourseEditor, { initial, teachers: [{ id: 'teacher', display_name: 'Synthetic teacher', available: true }], copy, onSave, onClose })); await settle(); });
  return { onSave, onClose };
};
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; resetDom(); });
afterAll(removeDom);

describe('course editor', () => {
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

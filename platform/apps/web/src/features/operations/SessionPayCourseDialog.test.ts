import { dom, find, reactProps, settle, resetDom, removeDom, type PageElement } from './payDialogTestDom';
import { act, createElement, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { payCourseEn } from '../../i18n/payCourse.en';
import { payCourseTh } from '../../i18n/payCourse.th';
import { SessionPayCourseDialog, payCourseAcknowledged, payCourseError } from './SessionPayCourseDialog';
import { rpc } from './useOps';

vi.mock('./useOps', () => ({ rpc: vi.fn() }));
const locales = [{ locale: 'en', copy: payCourseEn }, { locale: 'th', copy: payCourseTh }] as const;
type Props = Parameters<typeof SessionPayCourseDialog>[0];
const props = (): Props => ({ sessionId: 'meeting-1', context: 'Synthetic class <A>', courseLevels: [], availableLevels: ['PythonPro', 'Mars', 'PythonStart'], locale: 'en', run: vi.fn(async () => true), onClose: vi.fn() });
let root: Root | null = null;
afterEach(async () => { await act(async () => { root?.unmount(); }); root = null; resetDom(); vi.resetAllMocks(); });
afterAll(removeDom);

it.each(locales)('labels the course and reason fields and explains the separate recalculation in $locale', ({ locale, copy }) => {
  const html = renderToStaticMarkup(createElement(SessionPayCourseDialog, { ...props(), locale }));
  expect(html).toContain(copy.title); expect(html).toContain(copy.help); expect(html).toContain(copy.next);
  expect(html).toContain(`<legend>${copy.courses}</legend>`); expect(html).toContain(copy.none);
  expect(html).toContain('Synthetic class &lt;A&gt;');
  expect(html).toContain('for="pay-course-reason"'); expect(html).toContain('maxLength="500"');
  expect(html.match(/type="checkbox"/g)).toHaveLength(3);
  expect(html).not.toContain('checked=""'); expect(rpc).not.toHaveBeenCalled();
});
it.each(locales)('does not offer a default course or a save with no available courses in $locale', ({ locale, copy }) => {
  const html = renderToStaticMarkup(createElement(SessionPayCourseDialog, { ...props(), locale, availableLevels: [] }));
  expect(html).toContain(copy.noOptions); expect(html).toContain('type="submit" disabled=""');
  expect(html).not.toContain('type="checkbox"');
});
it('accepts only the exact acknowledged session and course set, independently of canonical ordering', () => {
  expect(payCourseAcknowledged({ session_id: 'm', course_levels: ['B', 'A'] }, 'm', ['A', 'B'])).toBe(true);
  for (const data of [null, {}, { session_id: 'other', course_levels: ['A', 'B'] }, { session_id: 'm', course_levels: ['A', 'A'] }, { session_id: 'm', course_levels: ['A'] }, { session_id: 'm', course_levels: ['A', 3] }]) {
    expect(payCourseAcknowledged(data, 'm', ['A', 'B'])).toBe(false);
  }
});
it.each(locales)('localizes known refusals and hides arbitrary server text in $locale', ({ copy }) => {
  for (const [code, expected] of [['42501', copy.denied], ['55000', copy.unavailable], ['40001', copy.stale], ['22023', copy.invalid], ['unknown', copy.failed]]) expect(payCourseError({ code, message: 'private server detail' }, copy)).toBe(expected);
});
async function mountDialog(patch: Partial<Props> = {}, strict = false) {
  const trigger = dom.document.body.appendChild(dom.document.createElement('button')) as PageElement;
  trigger.textContent = 'Specific meeting Set course'; trigger.focus();
  const container = dom.document.body.appendChild(dom.document.createElement('div'));
  root = createRoot(container as unknown as HTMLElement);
  const onClose = vi.fn(() => root!.render(null));
  const run = vi.fn<Props['run']>(async fn => { try { return !(await fn()).error; } catch { return false; } });
  await act(async () => {
    const view = createElement(SessionPayCourseDialog, { ...props(), ...patch, run, onClose });
    root!.render(strict ? createElement(StrictMode, null, view) : view); await settle();
  });
  return { trigger, dialog: find(element => element.tagName === 'DIALOG')!, onClose, run };
}
async function choose(index = 0, checked = true) { await act(async () => { reactProps(find(element => element.getAttribute('id') === `pay-course-option-${index}`)).onChange({ target: { checked } }); }); }
async function reason(value = '  Correct course taught  ') { await act(async () => { reactProps(find(element => element.tagName === 'TEXTAREA')).onChange({ target: { value } }); }); }
async function submit() { await act(async () => { find(element => element.tagName === 'FORM')!.dispatchEvent(dom.event('submit')); await settle(); }); await act(settle); }

it.each(['cancel', 'escape', 'strict-cancel'])('focuses the title and closes natively back to the actual trigger: %s', async mode => {
  const { trigger, dialog, onClose } = await mountDialog({}, mode === 'strict-cancel');
  expect(dialog.showCalls).toBe(1); expect(dom.document.activeElement?.getAttribute('id')).toBe('pay-course-title');
  await act(async () => {
    if (mode === 'escape') dialog.escape();
    else find(element => element.tagName === 'BUTTON' && element.textContent === payCourseEn.cancel)!.dispatchEvent(dom.click());
    await settle();
  });
  expect(dialog.closeCalls).toBe(1); expect(onClose).toHaveBeenCalledTimes(1); expect(dom.document.activeElement).toBe(trigger);
});
it('requires a reason after course selection and focuses the invalid reason without calling the server', async () => {
  await mountDialog(); await choose(); await submit();
  expect(rpc).not.toHaveBeenCalled(); expect(dom.document.activeElement?.getAttribute('id')).toBe('pay-course-reason');
  expect(find(element => element.getAttribute('role') === 'alert')?.textContent).toBe(payCourseEn.invalidReason);
});
it('cannot clear an existing selection or save an unchanged selection', async () => {
  await mountDialog({ courseLevels: ['PythonPro'] });
  expect(find(element => element.tagName === 'BUTTON' && element.textContent === payCourseEn.save)?.hasAttribute('disabled')).toBe(true);
  await reason(); await submit(); expect(rpc).not.toHaveBeenCalled();
  await choose(0, false); await submit();
  expect(rpc).not.toHaveBeenCalled(); expect(dom.document.activeElement?.tagName).toBe('FIELDSET');
  expect(find(element => element.getAttribute('role') === 'alert')?.textContent).toBe(payCourseEn.invalidCourses);
});
it('rejects more than four courses and focuses the group without sending anything', async () => {
  await mountDialog({ availableLevels: ['A', 'B', 'C', 'D', 'E'] });
  for (let i = 0; i < 5; i++) await choose(i);
  await reason(); await submit();
  expect(rpc).not.toHaveBeenCalled(); expect(dom.document.activeElement?.tagName).toBe('FIELDSET');
  expect(find(element => element.getAttribute('role') === 'alert')?.textContent).toBe(payCourseEn.invalidCourses);
});
it('selects multiple valid courses and saves only the course RPC once; blocks Escape while busy then restores focus', async () => {
  const { trigger, dialog, onClose, run } = await mountDialog();
  let complete!: (value: never) => void;
  vi.mocked(rpc).mockImplementationOnce(() => new Promise(resolve => { complete = resolve; }) as never);
  await choose(0); await choose(1); await reason(); await submit(); await submit();
  await act(async () => { dialog.escape(); await settle(); });
  expect(dialog.open).toBe(true); expect(onClose).not.toHaveBeenCalled(); expect(run).toHaveBeenCalledTimes(1);
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(rpc).toHaveBeenCalledWith('set_session_pay_courses', { p_session: 'meeting-1', p_course_levels: ['PythonPro', 'Mars'], p_reason: 'Correct course taught' });
  expect(run.mock.calls[0]?.[1]).toBe(payCourseEn.saved);
  await act(async () => { complete({ data: { session_id: 'meeting-1', course_levels: ['Mars', 'PythonPro'] }, error: null } as never); await settle(); });
  expect(dialog.closeCalls).toBe(1); expect(onClose).toHaveBeenCalledTimes(1); expect(dom.document.activeElement).toBe(trigger);
});
it.each(['lost', 'malformed', 'denied', 'locked', 'busy'])('keeps the dialog open after %s, offers a safe Close and prevents a blind repeated save', async failure => {
  const { dialog, onClose, trigger } = await mountDialog();
  const codes: Record<string, string> = { denied: '42501', locked: '55000', busy: '40001' };
  if (failure === 'lost') vi.mocked(rpc).mockRejectedValueOnce(new Error('lost response'));
  else vi.mocked(rpc).mockResolvedValueOnce({ data: null, error: codes[failure] ? { code: codes[failure], message: 'not shown' } : null } as never);
  await choose(); await reason(); await submit();
  expect(dialog.open).toBe(true); expect(onClose).not.toHaveBeenCalled(); expect(dialog.closeCalls).toBe(0);
  expect(dom.document.activeElement?.getAttribute('role')).toBe('alert');
  expect(find(element => element.tagName === 'TEXTAREA')?.value).toBe('  Correct course taught  ');
  expect(find(element => element.tagName === 'BUTTON' && element.textContent === payCourseEn.save)?.hasAttribute('disabled')).toBe(true);
  await submit(); expect(rpc).toHaveBeenCalledTimes(1);
  await act(async () => { find(element => element.tagName === 'BUTTON' && element.textContent === payCourseEn.close)!.dispatchEvent(dom.click()); await settle(); });
  expect(dialog.closeCalls).toBe(1); expect(onClose).toHaveBeenCalledTimes(1); expect(dom.document.activeElement).toBe(trigger);
});
it('a validation refusal permits editing and a second confirmed save', async () => {
  const { dialog, onClose } = await mountDialog();
  vi.mocked(rpc).mockResolvedValueOnce({ data: null, error: { code: '22023' } } as never);
  await choose(); await reason(); await submit();
  expect(dialog.open).toBe(true); expect(find(element => element.tagName === 'BUTTON' && element.textContent === payCourseEn.save)?.hasAttribute('disabled')).toBe(false);
  vi.mocked(rpc).mockResolvedValueOnce({ data: { session_id: 'meeting-1', course_levels: ['Mars'] }, error: null } as never);
  await choose(0, false); await choose(1); await submit();
  expect(rpc).toHaveBeenCalledTimes(2); expect(onClose).toHaveBeenCalledTimes(1);
});

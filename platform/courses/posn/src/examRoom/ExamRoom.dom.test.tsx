// @vitest-environment jsdom
// The paper, locks, runtime and student are invented. Mount the real player above the room.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PyStepsPlayer } from '../PyStepsPlayer.tsx';
import { restrictedPapers, type RestrictedPaper } from '../catalog.ts';
import { syntheticMediaLesson, syntheticMedia } from '../synthetic-media.test-fixture.ts';
import type { TestMarking, TestState, PyStepsLesson } from '../pysteps/types.ts';
import { runPython, type RunResult } from '../pycode/runtime/client.ts';
import './ExamRoom.tsx';
import { blankTail } from './ExamFigure.tsx';
import { readFileSync } from 'node:fs';
import { URL as FileURL } from 'node:url';

vi.mock('../pycode/runtime/client.ts', () => ({ runPython: vi.fn() }));
vi.mock('../components/scenes/islandGate.ts', async original => ({ ...(await original<object>()), island3d: () => false }));
vi.mock('../lessonLayout.ts', async original => ({ ...(await original<object>()), useLessonLayout: () => 'rework' }));
const python = vi.mocked(runPython);
let host: HTMLElement, root: Root;
const select = <T extends HTMLElement = HTMLElement,>(css: string) => {
  const item = document.querySelector<T>(css);
  if (!item) throw Error(css);
  return item;
};
const hit = async (css: string) => {
  await act(async () => { const el = select(css); el.focus(); el.click(); });
};
const esc = () => act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
const lesson: PyStepsLesson = {
  ...syntheticMediaLesson, navigation: 'full-test', language: 'python',
  steps: syntheticMediaLesson.steps.map((item, i) => ({
    ...item, assessment: 'withheld', additionalMedia: i ? [] : [{ ...syntheticMedia, src: '/another.webp' }],
  })),
};
const run: RunResult = {
  kind: 'ok' as const, out: 'LOTUS\n', error: null, line: null, timedOut: false, truncated: false,
  steps: [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { word: 'lotus' }, out: '' },
    { line: 0, vars: { word: 'lotus' }, out: 'LOTUS\n' }],
};
const mount = async (changes: Partial<TestState> = {}, locale: 'th' | 'en' = 'en',
  entry?: { paper: RestrictedPaper; seen?: boolean; at?: string }) => {
  const state = { round: 1, questions: 3, total: 3, finished: false, unmarked: [], answers: [], best: null, score: null, ...changes };
  const marking: TestMarking = { state, reload: vi.fn(async () => state), check: vi.fn(async (step,choice) =>
    ({ round: 1, step, choice, correct: state.unmarked.includes(step) ? null : false })),
    finish: vi.fn(async () => ({...state, finished: true, score: 0})), restart: vi.fn(async () => state) };
  const onProgress = vi.fn();
  const paper = entry?.paper;
  const journey = entry && { seen: () => !!entry.seen, mark: vi.fn(), firstStop: () => null };
  await act(async () => {
    root.render(<PyStepsPlayer lesson={paper ? { ...lesson, id: paper.slug, language: paper.language } : lesson}
      initialCode={entry?.at && JSON.stringify({ v: 2, answers: {}, at: entry.at })}
      marking={marking} locale={locale} onProgress={onProgress}
      examRoom={{ journey, set: paper?.set ?? 4, map: <a href="/learn/courses?view=atlas">Map</a>, languagePicker: null, pausedNote: 'Not scored' }}/>);
    await vi.dynamicImportSettled();
  });
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(select('.hk-room')).toBeTruthy();
  return { marking, onProgress };
};
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({matches: false,addEventListener() {},removeEventListener() {}}));
  vi.stubGlobal('scrollTo', vi.fn());
  python.mockReset().mockResolvedValue(run);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it.each(restrictedPapers)('waits for explicit entry to $slug even after the entrance animation', async paper => {
  const { marking } = await mount(paper.marked ? {} : { total: 0, unmarked: [1, 2, 3] }, 'en', { paper, seen: true });
  expect(select('.hk-sage img').getAttribute('data-companion')).toBe('sage-guide-lg');
  expect(select('[data-scene=gate] h1').textContent).toContain('Set ' + paper.set);
  expect(document.querySelector('[data-testid=exam-room]')).toBeNull();
  expect(marking.check).not.toHaveBeenCalled();
  await hit('.hk-gate .hk-go');
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(select('[data-testid=exam-room] h1')).toBe(document.activeElement);
});

it('never advances on a timer, and a first visit can rehearse without entering the paper', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    await mount({}, 'th', { paper: restrictedPapers[0] });
    act(() => { vi.advanceTimersByTime(5000); });
    expect(select('[data-scene=gate] .hk-go').textContent).toBe('เริ่มสอบทันที');
    await hit('.hk-warmup');
    await hit('[data-scene=course] .hk-go');
    await hit('[data-scene=sample-lock] .hk-coach button');
    expect(select('[data-scene=gate] .hk-go').textContent).toBe('เริ่มสอบทันที');
    expect(document.querySelector('[data-testid=exam-room]')).toBeNull();
  } finally { vi.useRealTimers(); }
});

it('keeps the saved question and locked answers behind a resume action', async () => {
  const { marking } = await mount({ answers: [{ step: 2, choice: 'b', correct: false }] }, 'en',
    { paper: restrictedPapers[1], at: lesson.steps[1].id });
  expect(select('.hk-gate .hk-go').textContent).toBe('Resume test');
  await hit('.hk-gate .hk-go');
  expect(select<HTMLInputElement>('[data-testid=choice-b]').checked).toBe(true);
  expect(marking.restart).not.toHaveBeenCalled();
});

it('opens an existing result through the gate without restarting or submitting', async () => {
  const { marking } = await mount({ finished: true, score: 0 }, 'en', { paper: restrictedPapers[2] });
  expect(select('.hk-gate .hk-go').textContent).toBe('View results');
  await hit('.hk-gate .hk-go');
  expect(select('[data-testid=test-result]')).toBeTruthy();
  expect(marking.restart).not.toHaveBeenCalled();
  expect(marking.finish).not.toHaveBeenCalled();
});

it('uses a static panorama in Lite and retains the draft, source and controls', async () => {
  const { marking } = await mount();
  const style = document.createElement('style');
  // Vitest stubs stylesheet imports. Exercise the actual shipped selectors in jsdom.
  style.textContent = readFileSync(new FileURL('./art.css', import.meta.url), 'utf8');
  document.head.append(style);
  const html = document.documentElement;
  const original = html.getAttribute('data-lite');
  try {
    const scene = select('.hk-scenery');
    expect(scene.getAttribute('aria-hidden')).toBe('true');
    expect(select('.hk-emblem').getAttribute('aria-hidden')).toBe('true');
    expect(scene.querySelector('.hk-still img')).toBeTruthy();
    expect(getComputedStyle(scene).pointerEvents).toBe('none');
    const source = select('.hk-figure img');
    await hit('[data-testid=choice-b]');
    html.setAttribute('data-lite', '');
    expect(getComputedStyle(scene).display).not.toBe('none');
    expect(scene.querySelector('.hk-depth')).toBeNull();
    expect(scene.querySelector('.hk-still img')?.getAttribute('src')).toContain('hkico-exam-still.webp');
    expect(select('.hk-figure img')).toBe(source);
    expect(select<HTMLInputElement>('[data-testid=choice-b]').checked).toBe(true);
    expect(select<HTMLButtonElement>('[data-testid=question-check]').disabled).toBe(false);
    expect(select('.hk-open').textContent).toContain('Open Playground');
    html.removeAttribute('data-lite');
    expect(getComputedStyle(scene).display).not.toBe('none');
    expect(marking.check).not.toHaveBeenCalled();
  } finally {
    if (original === null) html.removeAttribute('data-lite');
    else html.setAttribute('data-lite', original);
    style.remove();
  }
});

it.each(['th','en'] as const)('keeps the paper and practice completely separate before and after lock (%s)',async locale => {
  const {marking,onProgress} = await mount({},locale);
  expect(document.querySelectorAll('.hk-option')).toHaveLength(5);
  expect(document.querySelectorAll('.hk-figure img')).toHaveLength(2);
  expect(select<HTMLButtonElement>('[data-testid=question-check]').disabled).toBe(true);
  await hit('[data-testid=choice-a]');
  await hit('[data-testid=choice-b]');
  expect(python).not.toHaveBeenCalled();
  const before = onProgress.mock.calls.length;
  await hit('.hk-open');
  expect(document.activeElement).toBe(select('.hk-panel header button.hk-close'));
  expect(host.inert).toBe(true);
  await hit('.hk-run button:last-child');
  expect(python).toHaveBeenCalledWith('word = "lotus"\nprint(word.upper())\n', '', { trace: true });
  expect(select('.hk-output').textContent).not.toContain('LOTUS');
  await hit('.hk-run button:last-child');
  expect(select('.hk-output').textContent).toContain('LOTUS');
  expect(python).toHaveBeenCalledTimes(1);
  esc();
  expect(document.activeElement).toBe(select('.hk-open'));
  expect(select<HTMLInputElement>('[data-testid=choice-b]').checked).toBe(true);
  expect(marking.check).not.toHaveBeenCalled();
  expect(onProgress.mock.calls.length).toBe(before);
  await hit('[data-testid=question-check]');
  expect(marking.check).toHaveBeenCalledTimes(1);
  expect(marking.check).toHaveBeenCalledWith(1,'b');
  expect(select<HTMLFieldSetElement>('fieldset').disabled).toBe(true);
  expect(select('[role=status]').textContent).toContain(locale === 'en' ? 'Incorrect' : 'ผิด');
  const saved = onProgress.mock.calls.length;
  await hit('.hk-open');
  await hit('.hk-run button:first-child');
  await hit('.hk-return');
  expect(onProgress.mock.calls.length).toBe(saved);
  expect(select<HTMLInputElement>('[data-testid=choice-b]').checked).toBe(true);
  expect(select<HTMLFieldSetElement>('fieldset').disabled).toBe(true);
  expect(marking.check).toHaveBeenCalledTimes(1);
  expect(marking.finish).not.toHaveBeenCalled();
  expect(marking.restart).not.toHaveBeenCalled();
  expect(marking.reload).not.toHaveBeenCalled();
});

it('releases a zoom and the item list on Escape and restores focus',async () => {
  const {marking} = await mount();
  await hit('.kit-zoom-trigger');
  expect(document.activeElement).toBe(select('.kit-zoom-close'));
  await hit('.hk-enlarged button:last-child');
  expect(select('.hk-enlarged output').textContent).toBe('150%');
  esc();
  expect(document.activeElement).toBe(select('.kit-zoom-trigger'));
  await hit('.hk-head button');
  expect(select('.hk-index').children).toHaveLength(3);
  act(() => { document.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab', shiftKey:true, bubbles:true})); });
  expect(document.activeElement).toBe(select('.hk-panel > button:last-child'));
  esc();
  expect(document.activeElement).toBe(select('.hk-head button'));
  expect(marking.check).not.toHaveBeenCalled();
});

it('keeps pending and unmarked choices ungraded and prevents a click falling through to Next',async () => {
  const {marking} = await mount({ total: 0, unmarked: [1,2,3] });
  expect(host.textContent).not.toContain('Saved');
  await hit('[data-testid=choice-e]');
  const confirm = select('button[data-testid=question-check]');
  await act(async () => { confirm.click(); confirm.click(); });
  expect(marking.check).toHaveBeenCalledTimes(1);
  expect(select('[role=status]').textContent).toContain('Saved · Not scored');
  const double = new MouseEvent('click',{bubbles:true,cancelable:true,detail:2});
  act(() => { select('[data-testid=test-next]').dispatchEvent(double); });
  expect(double.defaultPrevented).toBe(true);
  expect(select('h1').textContent).toContain('Synthetic prompt 1');
  await hit('.hk-head button');
  expect(select('.hk-index button').textContent).toContain('Saved');
  expect(select('.hk-index button:last-child').textContent).toContain('Blank');
  expect(marking.finish).not.toHaveBeenCalled();
});

it('allows only blank trailing paper to sit outside the magnified preview', () => {
  const pixels = new Uint8ClampedArray(10 * 4 * 2).fill(255);
  pixels[0] = 20;
  expect(blankTail(pixels,10)).toBe(true);
  pixels[72] = 100;
  expect(blankTail(pixels,10)).toBe(false);
  pixels[72] = 255;
  pixels[15] = 0;
  expect(blankTail(pixels,10)).toBe(false);
});

it('keeps drafts distinct from locks and guards against reopening practice on double-tap',async () => {
  await mount();
  await hit('[data-testid=choice-c]');
  await hit('.hk-head button');
  expect(select('.hk-index button').textContent).toContain('Draft');
  esc();
  await hit('.hk-open');
  await hit('.hk-return');
  act(() => { select('.hk-open').dispatchEvent(new MouseEvent('click',{ bubbles:true, detail:2, cancelable:true })); });
  expect(document.querySelector('.hk-panel')).toBeNull();
});

it('recovers the authoritative lock after a lost reply and never reveals another option',async () => {
  const {marking} = await mount();
  vi.mocked(marking.check).mockRejectedValueOnce(Error('synthetic'));
  vi.mocked(marking.reload).mockResolvedValueOnce({...marking.state,answers:[{step:1,choice:'d',correct:false}]});
  await hit('[data-testid=choice-a]');
  await hit('[data-testid=question-check]');
  expect(select<HTMLInputElement>('[data-testid=choice-d]').checked).toBe(true);
  expect(document.querySelectorAll('.hk-option[data-picked]')).toHaveLength(1);
  expect(document.querySelector('[data-correct]')).toBeNull();
  expect(marking.finish).not.toHaveBeenCalled();
});

it('invalidates a delayed Python reply on edit, without persisting practice text', async () => {
  const {marking,onProgress} = await mount();
  let finish!: (value: RunResult) => void;
  python.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  await hit('.hk-open');
  const saved = onProgress.mock.calls.length;
  await hit('.hk-run button:first-child');
  const edit = select<HTMLTextAreaElement>('.hk-editor textarea');
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(edit,'print("new")');
    edit.dispatchEvent(new Event('input',{ bubbles:true }));
  });
  await act(async () => finish(run));
  expect(select('.hk-output').textContent).not.toContain('LOTUS');
  await hit('.hk-panel header button.hk-close');
  await hit('.hk-open');
  expect(select<HTMLTextAreaElement>('.hk-editor textarea').value).toBe('print("new")');
  expect(marking.check).not.toHaveBeenCalled();
  expect(onProgress.mock.calls.length).toBe(saved);
});

it('advances only after confirmation, locks the last pick and delegates grading to the server', async () => {
  const {marking} = await mount();
  for (const id of ['a','c','e']) {
    await hit('[data-testid=choice-' + id + ']');
    await hit('[data-testid=question-check]');
    expect(marking.finish).not.toHaveBeenCalled();
    await hit('[data-testid=test-next]');
  }
  expect(vi.mocked(marking.check).mock.calls).toEqual([[1,'a'],[2,'c'],[3,'e']]);
  expect(marking.finish).toHaveBeenCalledTimes(1);
  expect(select('[data-testid=test-result]')).toBeTruthy();
});

it('never requests a grade when every question is paused', async () => {
  const {marking} = await mount({total:0,unmarked:[1,2,3]});
  await hit('.hk-head button');
  await hit('.hk-index button:last-child');
  await hit('[data-testid=choice-b]');
  await hit('[data-testid=question-check]');
  await hit('[data-testid=test-next]');
  expect(marking.finish).not.toHaveBeenCalled();
  expect(marking.reload).toHaveBeenCalledTimes(1);
  expect(document.querySelector('[data-testid=test-score]')).toBeNull();
});
it('toggles fullscreen overlay, exits back to drawer on Escape preserving code and replay, and supports line-by-line controls', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    const { marking, onProgress } = await mount({}, 'th');
    const savedProgress = onProgress.mock.calls.length;
    await hit('.hk-open');
    expect(select('.hk-panel').getAttribute('data-fullscreen')).toBeNull();

    // Edit code and step to line 1
    const edit = select<HTMLTextAreaElement>('.hk-editor textarea');
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(edit, 'word = "lotus"\nprint(word.upper())\n');
      edit.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await hit('.hk-run button:last-child');
    expect(select('.hk-stepper-status').textContent).toContain('ขั้นที่ 1 / 2');
    expect(select('.hk-var-chip[data-changed]').textContent).toContain('word = lotus');
    expect(select('.hk-output').textContent).not.toContain('LOTUS');

    // Expand to fullscreen -> code, vars, and step position persist
    await hit('.hk-panel header button[data-action=fullscreen]');
    expect(select('.hk-panel').getAttribute('data-fullscreen')).toBe('true');
    expect(select('.hk-overlay').getAttribute('data-fullscreen')).toBe('true');
    expect(select<HTMLTextAreaElement>('.hk-editor textarea').value).toContain('lotus');
    expect(select('.hk-stepper-status').textContent).toContain('ขั้นที่ 1 / 2');

    // Auto-play advances to step 2 and reveals output
    await hit('.hk-stepper-btns button[data-step=play]');
    act(() => { vi.advanceTimersByTime(1000); });
    expect(select('.hk-stepper-status').textContent).toContain('ขั้นที่ 2 / 2');
    expect(select('.hk-output').textContent).toContain('LOTUS');
    expect(document.querySelectorAll('.hk-trace-row')).toHaveLength(2);
    expect(select('.hk-trace-row[aria-current=step]').textContent).toContain('LOTUS');

    // Click trace row 1 to jump back; output hides step 2 again
    await hit('.hk-trace-list li:first-child .hk-trace-row');
    expect(select('.hk-stepper-status').textContent).toContain('ขั้นที่ 1 / 2');
    expect(select('.hk-output').textContent).not.toContain('LOTUS');

    // Prev/Next/Reset buttons work cleanly
    await hit('.hk-stepper-btns button[data-step=next]');
    expect(select('.hk-stepper-status').textContent).toContain('ขั้นที่ 2 / 2');
    await hit('.hk-stepper-btns button[data-step=prev]');
    expect(select('.hk-stepper-status').textContent).toContain('ขั้นที่ 1 / 2');
    await hit('.hk-stepper-btns button[data-step=next]');
    await hit('.hk-stepper-btns button[data-step=reset]');
    expect(select('.hk-stepper-status').textContent).toContain('ขั้นที่ 1 / 2');

    // Escape in fullscreen shrinks back to side drawer (NOT closed to exam page), preserving state
    esc();
    expect(document.querySelector('.hk-panel')).toBeTruthy();
    expect(select('.hk-panel').getAttribute('data-fullscreen')).toBeNull();
    expect(select<HTMLTextAreaElement>('.hk-editor textarea').value).toContain('lotus');
    expect(select('.hk-stepper-status').textContent).toContain('ขั้นที่ 1 / 2');

    // Second Escape in drawer closes playground back to exam page
    esc();
    expect(document.querySelector('.hk-panel')).toBeNull();
    expect(marking.check).not.toHaveBeenCalled();
    expect(onProgress.mock.calls.length).toBe(savedProgress);
  } finally {
    vi.useRealTimers();
  }
});
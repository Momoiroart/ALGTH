// Synthetic React-handler checks only, not a browser or a real grading backend.
import { document as page, find, reactProps, removeDom, resetDom, settle } from './scratch-dom.test-helper.ts';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const layoutChoice = vi.hoisted(() => ({ current: 'revise' as 'revise' | 'rework' }));
vi.mock('./lessonLayout.ts', async original => ({ ...(await original<object>()), useLessonLayout: () => layoutChoice.current }));
vi.mock('./components/scenes/islandGate.ts', async original => ({ ...(await original<object>()), island3d: () => false }));
vi.mock('./pycode/runtime/client.ts', () => ({ runPython: vi.fn() }));
vi.mock('./blocks/engine.tsx', async () => {
  const { createElement } = await import('react');
  const editor = () => createElement('div', { 'data-testid': 'synthetic-editor' });
  // A full test also offers the free Try-it playground (Owner 18 Nov 23:12); it is a stub here.
  return { ScratchCodeTask: editor, BlocklyCodeTask: editor, BlockSandbox: () => createElement('div', { 'data-testid': 'synthetic-sandbox' }) };
});
import { PyStepsPlayer, type PyStepsPlayerProps, type StepVerdict } from './PyStepsPlayer.tsx';
import { syntheticMediaLesson as hkicoScratchSet6Sample } from './synthetic-media.test-fixture.ts';
import { pyCopy } from './pysteps/copy.ts';
import type { PyStep, PyStepsLesson } from './pysteps/types.ts';
import { emptyDraft, readDraft, serializeDraft } from './pysteps/draft.ts';
import { fill } from './trace-core.ts';
let root: Root | undefined;
const mountLesson = async (lesson: PyStepsLesson, props: Partial<PyStepsPlayerProps> = {}) => {
  root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(PyStepsPlayer, { lesson, locale: 'en', ...props })); await settle(); });
};
const mount = (step: PyStep, props: Partial<PyStepsPlayerProps> = {}) => mountLesson({ ...hkicoScratchSet6Sample, steps: [step] }, props);
const click = async (testId: string) => {
  const button = find(el => el.getAttribute('data-testid') === testId);
  expect(button).not.toBeNull();
  expect(reactProps(button)['aria-disabled']).not.toBe(true);
  await act(async () => { reactProps(button).onClick(); await settle(); });
};
const pick = async (id: string) => {
  const input = find(el => el.getAttribute('data-testid') === `choice-${id}`);
  expect(input).not.toBeNull();
  await act(async () => { reactProps(input).onChange(); await settle(); });
};
const fullTest: PyStepsLesson = { ...hkicoScratchSet6Sample, navigation: 'full-test', steps: hkicoScratchSet6Sample.steps.map((step, i) => ({ ...step, id: `synthetic-q${i + 1}`, assessment: i === 0 ? 'withheld' : undefined })) };
const back = async () => {
  const button = find(el => el.tagName === 'BUTTON' && el.getAttribute('class')?.includes('py-tasknav-prev') === true);
  await act(async () => { reactProps(button).onClick(); await settle(); });
};
beforeEach(() => { layoutChoice.current = 'revise'; Object.assign(window, { matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) }); });
afterEach(async () => { await act(async () => root?.unmount()); root = undefined; resetDom(); Reflect.deleteProperty(window, 'matchMedia'); });
afterAll(removeDom);
describe('full-test navigation (synthetic handlers only)', () => {
  it('skips unanswered and held questions and opens an unsubmitted summary without grading or completion', async () => {
    const onCheckStep = vi.fn(); const onRevealStep = vi.fn(); const onComplete = vi.fn(); const onRun = vi.fn();
    await mountLesson(fullTest, { onCheckStep, onRevealStep, onComplete, onRun });
    expect(find(el => el.getAttribute('data-testid') === 'question-check')).toBeNull();
    for (let i = 0; i < fullTest.steps.length; i++) await click('hkico-next-task');
    expect(page.body.textContent).toContain(pyCopy.en.test.summaryTitle);
    expect(page.body.textContent).toContain(pyCopy.en.test.summaryNote);
    expect(page.body.textContent).toContain(fill(pyCopy.en.test.counts, { answered: 0, total: 3, held: 1 }));
    expect(page.body.textContent).not.toContain(pyCopy.en.doneTitle);
    for (const callback of [onCheckStep, onRevealStep, onComplete, onRun]) expect(callback).not.toHaveBeenCalled();
  });
  it('keeps multiple unchecked picks across navigation and reload and leaves previous questions editable', async () => {
    const onProgress = vi.fn();
    await mountLesson(fullTest, { onProgress });
    await pick('a'); await click('hkico-next-task'); await pick('b'); await click('hkico-next-task');
    const savedCode = onProgress.mock.lastCall![0].code as string;
    const saved = readDraft(savedCode);
    expect(saved.at).toBe('synthetic-q3');
    expect(saved.answers['synthetic-q1']).toEqual({ answer: 'a', correct: false, awarded: 0, unchecked: true });
    expect(saved.answers['synthetic-q2']).toEqual({ answer: 'b', correct: false, awarded: 0, unchecked: true });
    await back();
    expect(reactProps(find(el => el.getAttribute('data-testid') === 'choice-b')).checked).toBe(true);
    await pick('c');
    expect(readDraft(onProgress.mock.lastCall![0].code).answers['synthetic-q2']?.answer).toBe('c');
    await act(async () => root!.unmount()); root = undefined; resetDom();
    await mountLesson(fullTest, { initialCode: savedCode, onProgress });
    expect(page.body.textContent).toContain(fill(pyCopy.en.test.question, { n: 3 }));
    await back();
    expect(reactProps(find(el => el.getAttribute('data-testid') === 'choice-b')).checked).toBe(true);
    await back();
    expect(reactProps(find(el => el.getAttribute('data-testid') === 'choice-a')).checked).toBe(true);
  });
  it('opens any question by map in explicit full-test mode without relying on a final ID suffix', async () => {
    const lesson = { ...fullTest, id: 'synthetic-test-session' };
    await mountLesson(lesson);
    const question = find(el => el.tagName === 'BUTTON' && el.getAttribute('data-name') === fill(pyCopy.en.mapQ, { n: 3 }));
    expect(question).not.toBeNull();
    await act(async () => { reactProps(question).onClick(); await settle(); });
    expect(find(el => el.tagName === 'H2' && el.textContent === fill(pyCopy.en.test.question, { n: 3 }))).not.toBeNull();
    await pick('e');
    expect(reactProps(find(el => el.getAttribute('data-testid') === 'choice-e')).checked).toBe(true);
  });
  it.each(['en', 'th'] as const)('restores the unsubmitted summary and returns to editable answers in %s', async locale => {
    const onProgress = vi.fn();
    await mountLesson(fullTest, { locale, onProgress });
    await pick('a');
    for (let i = 0; i < fullTest.steps.length; i++) await click('hkico-next-task');
    const savedCode = onProgress.mock.lastCall![0].code as string;
    expect(readDraft(savedCode).at).toBe(`${fullTest.id}:summary`);
    await act(async () => root!.unmount()); root = undefined; resetDom();
    await mountLesson(fullTest, { locale, initialCode: savedCode, onProgress });
    expect(page.body.textContent).toContain(pyCopy[locale].test.summaryTitle);
    expect(page.body.textContent).not.toContain(pyCopy[locale].doneStep);
    const first = find(el => el.tagName === 'BUTTON' && el.textContent === fill(pyCopy[locale].test.question, { n: 1 }));
    expect(first).not.toBeNull();
    await act(async () => { reactProps(first).onClick(); await settle(); });
    expect(reactProps(find(el => el.getAttribute('data-testid') === 'choice-a')).checked).toBe(true);
    await pick('c');
    expect(readDraft(onProgress.mock.lastCall![0].code).answers['synthetic-q1']?.answer).toBe('c');
  });
  it('uses free next-question navigation and an unsubmitted summary in the three-zone flow', async () => {
    layoutChoice.current = 'rework';
    const onComplete = vi.fn(); const onCheckStep = vi.fn();
    await mountLesson(fullTest, { onComplete, onCheckStep });
    expect(page.body.textContent).toContain(pyCopy.en.test.reference);
    expect(page.body.textContent).toContain(pyCopy.en.test.stageNote);
    // Owner 20 Nov (rule 18): 4-part card (doneWhen) dropped; content + hint only
    expect(find(el => el.getAttribute('class') === 'trek-card')).toBeNull();
    expect(find(el => el.getAttribute('class') === 'trek-dot' && el.getAttribute('data-leg') === 'ahead')).toBeNull();
    for (let i = 0; i < fullTest.steps.length; i++) await click('hkico-next-task');
    expect(page.body.textContent).toContain(pyCopy.en.test.summaryTitle);
    expect(page.body.textContent).not.toContain(pyCopy.en.doneTitle);
    expect(onComplete).not.toHaveBeenCalled(); expect(onCheckStep).not.toHaveBeenCalled();
  });
  it.each([
    { correct: true, awarded: 1, tries: 1 },
    { correct: true, awarded: 0, tries: 1, run: { out: 'not executed', error: null } },
    { correct: true, awarded: 0, tries: 1, rescue: { right: 1, wrongIds: [], missing: 0 } },
    { correct: 'yes', awarded: 0, tries: 1 },
    { correct: true, awarded: 0, tries: 0 },
    { correct: true, awarded: 0, tries: 1.5 },
  ])('rejects an invalid full-test verdict without replacing the saved choice: %j', async result => {
    layoutChoice.current = 'rework';
    const onProgress = vi.fn(); const onComplete = vi.fn();
    const onCheckStep = vi.fn(async () => result as StepVerdict);
    await mountLesson(fullTest, { initialCode: serializeDraft({ ...emptyDraft(), at: 'synthetic-q2' }), onProgress, onComplete, onCheckStep });
    await pick('b'); await click('question-check');
    expect(page.body.textContent).toContain(pyCopy.en.unavailable);
    expect(readDraft(onProgress.mock.lastCall![0].code).answers['synthetic-q2']).toEqual({ answer: 'b', correct: false, awarded: 0, unchecked: true });
    expect(onComplete).not.toHaveBeenCalled();
  });
  it('can edit a checked answer, clears its verdict, and withholds answer-reveal controls', async () => {
    const onProgress = vi.fn(); const onRevealStep = vi.fn();
    const initialCode = serializeDraft({ ...emptyDraft(), at: 'synthetic-q2', wrong: { 'synthetic-q2': 3 }, answers: { 'synthetic-q2': { answer: 'b', correct: true, awarded: 0 } } });
    await mountLesson(fullTest, { initialCode, onProgress, onRevealStep });
    const choices = find(el => el.tagName === 'FIELDSET');
    expect(reactProps(choices).disabled).toBe(false);
    await pick('d');
    expect(readDraft(onProgress.mock.lastCall![0].code).answers['synthetic-q2']).toEqual({ answer: 'd', correct: false, awarded: 0, unchecked: true });
    expect(find(el => el.tagName === 'BUTTON' && el.textContent === pyCopy.en.showMe)).toBeNull();
    expect(onRevealStep).not.toHaveBeenCalled();
  });
});
describe('withheld source questions', () => {
  it.each((['revise', 'rework'] as const).flatMap(layout =>
    [false, true].flatMap(navigate => ['', 'a'].map(answer => ({ layout, navigate, answer }))),
  ))('ignores restored reveal metadata while preserving the pick: %j', async ({ layout, navigate, answer }) => {
    layoutChoice.current = layout;
    const onRevealStep = vi.fn(); const onCheckStep = vi.fn();
    const initialCode = serializeDraft({ ...emptyDraft(), at: navigate ? 'synthetic-q2' : 'synthetic-q1', answers: {
      'synthetic-q1': { answer, correct: false, awarded: 2, shown: true, marked: 'b' },
    } });
    await mountLesson(fullTest, { initialCode, onRevealStep, onCheckStep });
    const openFirst = async () => {
      const question = find(el => el.tagName === 'BUTTON' && (layout === 'revise'
        ? el.getAttribute('data-name') === fill(pyCopy.en.mapQ, { n: 1 })
        : el.textContent === pyCopy.en.flow.backStep));
      expect(question).not.toBeNull();
      await act(async () => { reactProps(question).onClick(); await settle(); });
    };
    if (navigate) await openFirst();
    const assertUnmarked = () => {
      expect(find(el => el.getAttribute('data-marked') === 'true')).toBeNull();
      expect(find(el => el.getAttribute('class') === 'py-marked')).toBeNull();
      expect(find(el => el.getAttribute('class') === 'py-shown')).toBeNull();
      expect(reactProps(find(el => el.getAttribute('data-testid') === 'choice-b'))['aria-describedby']).toBeUndefined();
      expect(reactProps(find(el => el.getAttribute('data-testid') === 'choice-a')).checked).toBe(answer === 'a');
      expect(page.body.textContent).not.toContain(fill(pyCopy.en.shownPoints, { n: 2 }));
      expect(page.body.textContent).not.toContain(pyCopy.en.pickMarked);
    };
    assertUnmarked();
    await click('hkico-next-task'); await openFirst();
    assertUnmarked();
    expect(onRevealStep).not.toHaveBeenCalled(); expect(onCheckStep).not.toHaveBeenCalled();
  });
  it.each(['revise', 'rework'] as const)('preserves legacy saved reveal markers in %s', async layout => {
    layoutChoice.current = layout;
    const step = hkicoScratchSet6Sample.steps[0]!;
    await mount(step, { initialCode: serializeDraft({ ...emptyDraft(), at: step.id, answers: {
      [step.id]: { answer: 'a', correct: false, awarded: 2, shown: true, marked: 'b' },
    } }) });
    expect(find(el => el.getAttribute('class') === 'py-marked')).not.toBeNull();
    expect(reactProps(find(el => el.getAttribute('data-testid') === 'choice-b'))['aria-describedby']).toContain('-b-marked');
    expect(reactProps(find(el => el.getAttribute('data-testid') === 'choice-a')).checked).toBe(true);
    if (layout === 'revise') expect(page.body.textContent).toContain(fill(pyCopy.en.shownPoints, { n: 2 }));
  });
  it('selecting a held option sends no grading, reveal or completion callback', async () => {
    const onCheckStep = vi.fn(); const onRevealStep = vi.fn(); const onComplete = vi.fn(); const onRun = vi.fn();
    await mount({ ...hkicoScratchSet6Sample.steps[0]!, assessment: 'withheld' }, { onCheckStep, onRevealStep, onComplete, onRun });
    const radio = find(el => el.tagName === 'INPUT' && reactProps(el).type === 'radio');
    expect(radio).not.toBeNull();
    await act(async () => { reactProps(radio).onChange(); await settle(); });
    expect(page.body.textContent).toContain(pyCopy.en.assessmentWithheld);
    expect(find(el => el.tagName === 'BUTTON' && el.textContent === pyCopy.en.check)).toBeNull();
    expect(find(el => el.tagName === 'BUTTON' && el.textContent === pyCopy.en.showMe)).toBeNull();
    for (const callback of [onCheckStep, onRevealStep, onComplete, onRun]) expect(callback).not.toHaveBeenCalled();
  });
  it('never mounts a checking editor for a held code task', async () => {
    const onCheckCases = vi.fn(); const onRevealStep = vi.fn();
    await mount({ ...hkicoScratchSet6Sample.steps[0]!, assessment: 'withheld', ask: { kind: 'code', mode: 'write', starter: '', visibleCases: [], skeleton: '' } }, { onCheckCases, onRevealStep });
    expect(find(el => el.getAttribute('data-testid') === 'synthetic-editor')).toBeNull();
    expect(onCheckCases).not.toHaveBeenCalled(); expect(onRevealStep).not.toHaveBeenCalled();
  });
});

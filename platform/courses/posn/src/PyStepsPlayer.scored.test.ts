// Scored full tests (OWNER APPROVAL 18 Nov 23:12). Synthetic React-handler checks with a fake marking; not a browser, not the
// real server (its lock and its key are proven by the pgTAP test), and no exam text: every question here is synthetic.
import { document as page, find, reactProps, removeDom, resetDom, settle } from './scratch-dom.test-helper.ts';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const sandbox = vi.hoisted(() => ({ props: [] as unknown[] }));
vi.mock('./lessonLayout.ts', async original => ({ ...(await original<object>()), useLessonLayout: () => 'rework' }));
vi.mock('./components/scenes/islandGate.ts', async original => ({ ...(await original<object>()), island3d: () => false }));
vi.mock('./pycode/runtime/client.ts', () => ({ runPython: vi.fn() }));
vi.mock('./blocks/engine.tsx', async () => {
  const { createElement } = await import('react');
  const editor = () => createElement('div', { 'data-testid': 'synthetic-editor' });
  return { ScratchCodeTask: editor, BlocklyCodeTask: editor, BlockSandbox: (props: unknown) => { sandbox.props.push(props); return createElement('div', { 'data-testid': 'synthetic-sandbox' }); } };
});
import { PyStepsPlayer, type PyStepsPlayerProps } from './PyStepsPlayer.tsx';
import { syntheticMediaLesson } from './synthetic-media.test-fixture.ts';
import { pyCopy } from './pysteps/copy.ts';
import type { PyStepsLesson, TestMarking, TestState } from './pysteps/types.ts';
import { emptyDraft, readDraft, serializeDraft } from './pysteps/draft.ts';
import { fill } from './trace-core.ts';

// Every restricted question is withheld (the server holds the key); 'b' is the fake marking's right choice for all three.
const lesson: PyStepsLesson = { ...syntheticMediaLesson, navigation: 'full-test', steps: syntheticMediaLesson.steps.map((step, i) => ({ ...step, id: `synthetic-q${i + 1}`, assessment: 'withheld' as const })) };
const total = lesson.steps.length;
const fakeMarking = (start: Partial<TestState> = {}) => {
  let round = start.round ?? 1; let best = start.best ?? null;
  const locks = new Map<number, { choice: string; correct: boolean }>((start.answers ?? []).map(each => [each.step, { choice: each.choice, correct: each.correct }]));
  const state = (finished: boolean, score: number | null): TestState => ({ round, finished, score, total, best, answers: [...locks].map(([step, each]) => ({ step, ...each })) });
  const marking: TestMarking = {
    state: { ...state(start.finished ?? false, start.score ?? null) },
    check: vi.fn(async (step: number, choice: string) => {
      const first = locks.get(step) ?? { choice, correct: choice === 'b' }; locks.set(step, first);
      return { round, step, ...first };
    }),
    finish: vi.fn(async () => { const score = [...locks.values()].filter(each => each.correct).length; best = Math.max(best ?? 0, score); return state(true, score); }),
    restart: vi.fn(async () => { round += 1; locks.clear(); return state(false, null); }),
  };
  return marking;
};
let root: Root | undefined;
const mount = async (props: Partial<PyStepsPlayerProps> = {}) => {
  root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(PyStepsPlayer, { lesson, locale: 'en', ...props })); await settle(); });
};
const byTest = (testId: string) => find(el => el.getAttribute('data-testid') === testId);
const click = async (testId: string) => {
  const button = byTest(testId);
  expect(button, testId).not.toBeNull();
  await act(async () => { reactProps(button).onClick(); await settle(); });
};
const pressText = async (text: string) => {
  const button = find(el => el.tagName === 'BUTTON' && el.textContent === text);
  expect(button, text).not.toBeNull();
  await act(async () => { reactProps(button).onClick(); await settle(); });
};
const pick = async (id: string) => { await act(async () => { reactProps(byTest(`choice-${id}`)).onChange(); await settle(); }); };
const checked = (id: string) => reactProps(byTest(`choice-${id}`)).checked;
const choicesLocked = () => reactProps(find(el => el.tagName === 'FIELDSET')).disabled === true;
const mark = () => find(el => el.getAttribute('class') === 'py-test-mark')?.getAttribute('data-mark') ?? null;
// The step heading is the kicker line plus the question name, so it ends with the name.
const heading = (n: number) => find(el => el.tagName === 'H2' && !!el.textContent?.endsWith(fill(pyCopy.en.test.question, { n })));
// The fake page has no querySelectorAll: walk it with find and keep every match.
const every = (test: (el: NonNullable<ReturnType<typeof find>>) => boolean) => { const out: NonNullable<ReturnType<typeof find>>[] = []; find(el => { if (test(el)) out.push(el); return false; }); return out; };
beforeEach(() => { sandbox.props.length = 0; Object.assign(window, { matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) }); });
afterEach(async () => { await act(async () => root?.unmount()); root = undefined; resetDom(); Reflect.deleteProperty(window, 'matchMedia'); });
afterAll(removeDom);

describe('scored full test: a checked answer is locked', () => {
  it('Check marks the pick right, says so, and the choice can no longer change', async () => {
    const marking = fakeMarking(); await mount({ marking });
    expect(page.body.textContent).toContain(pyCopy.en.test.lockHint);
    expect(page.body.textContent).not.toContain(pyCopy.en.assessmentWithheld);
    await pick('b'); await click('question-check');
    expect(marking.check).toHaveBeenCalledWith(1, 'b');
    expect(mark()).toBe('right'); expect(page.body.textContent).toContain(pyCopy.en.test.right);
    expect(choicesLocked()).toBe(true); expect(byTest('question-check')).toBeNull();
    await pick('d');
    expect(checked('b')).toBe(true); expect(checked('d')).toBe(false); expect(marking.check).toHaveBeenCalledTimes(1);
  });
  it('a wrong pick says wrong and never names the right choice', async () => {
    const marking = fakeMarking(); await mount({ marking });
    await pick('a'); await click('question-check');
    expect(mark()).toBe('wrong'); expect(page.body.textContent).toContain(pyCopy.en.test.wrong);
    expect(find(el => el.getAttribute('data-marked') === 'true')).toBeNull();
    expect(choicesLocked()).toBe(true);
    // Pong never invites a retry of a locked answer, and the stage note says how marking works here.
    expect(page.body.textContent).toContain(pyCopy.en.test.sayLocked); expect(page.body.textContent).not.toContain(pyCopy.en.sayWrong);
    expect(page.body.textContent).toContain(pyCopy.en.test.scoredStageNote); expect(page.body.textContent).not.toContain(pyCopy.en.test.stageNote);
    expect(page.body.textContent).toContain(pyCopy.en.test.scoredDoneWhen);
    expect(page.body.textContent).toContain(pyCopy.en.test.notRight); expect(page.body.textContent).not.toContain(pyCopy.en.notYet);
    expect(page.body.textContent).not.toContain(pyCopy.en.look);
  });
  it('Next locks a picked choice too, and going back shows it locked', async () => {
    const marking = fakeMarking(); await mount({ marking });
    await pick('c'); await click('hkico-next-task');
    expect(marking.check).toHaveBeenCalledWith(1, 'c'); expect(heading(2)).not.toBeNull();
    await pressText(pyCopy.en.flow.backStep);
    expect(heading(1)).not.toBeNull(); expect(checked('c')).toBe(true); expect(choicesLocked()).toBe(true); expect(mark()).toBe('wrong');
  });
  it('Next with no pick moves on and locks nothing', async () => {
    const marking = fakeMarking(); await mount({ marking });
    await click('hkico-next-task');
    expect(marking.check).not.toHaveBeenCalled(); expect(heading(2)).not.toBeNull(); expect(choicesLocked()).toBe(false);
  });
  it('when the server cannot mark, the question stays open and says so', async () => {
    const marking = fakeMarking(); vi.mocked(marking.check).mockRejectedValue(Error('synthetic outage'));
    await mount({ marking });
    await pick('b'); await click('question-check');
    expect(page.body.textContent).toContain(pyCopy.en.test.markError); expect(page.body.textContent).not.toContain('synthetic outage');
    expect(choicesLocked()).toBe(false); expect(mark()).toBeNull();
    await click('hkico-next-task');
    expect(heading(1)).not.toBeNull();
  });
  it('a lock from the server comes back on reload, with its choice', async () => {
    const marking = fakeMarking({ answers: [{ step: 1, choice: 'e', correct: false }] });
    await mount({ marking, initialCode: serializeDraft({ ...emptyDraft(), at: 'synthetic-q1', answers: { 'synthetic-q1': { answer: 'a', correct: false, awarded: 0, unchecked: true } } }) });
    expect(checked('e')).toBe(true); expect(checked('a')).toBe(false); expect(choicesLocked()).toBe(true); expect(mark()).toBe('wrong');
  });
  it('writes no XP: no completion, reveal or grading callback', async () => {
    const onComplete = vi.fn(); const onRevealStep = vi.fn(); const onCheckStep = vi.fn(); const onRun = vi.fn();
    const marking = fakeMarking(); await mount({ marking, onComplete, onRevealStep, onCheckStep, onRun });
    for (let i = 0; i < total; i++) { await pick('b'); await click('hkico-next-task'); }
    expect(byTest('test-score')).not.toBeNull();
    for (const callback of [onComplete, onRevealStep, onCheckStep, onRun]) expect(callback).not.toHaveBeenCalled();
  });
});

describe('scored full test: the last page shows the score', () => {
  it('Mark my whole test locks the picks not yet checked, then leads with the score and a mark per question', async () => {
    const marking = fakeMarking();
    await mount({ marking, initialCode: serializeDraft({ ...emptyDraft(), at: 'synthetic-q3', answers: { 'synthetic-q1': { answer: 'a', correct: false, awarded: 0, unchecked: true } } }) });
    expect(byTest('hkico-next-task')?.textContent).toContain(pyCopy.en.test.markAll);
    await pick('b'); await click('hkico-next-task');
    expect(vi.mocked(marking.check).mock.calls).toEqual([[3, 'b'], [1, 'a']]);
    expect(marking.finish).toHaveBeenCalledTimes(1);
    expect(byTest('test-score')?.textContent).toContain(fill(pyCopy.en.test.score, { score: 1, total }));
    const marks = every(el => el.tagName === 'LI' && el.hasAttribute('data-mark')).map(li => li.getAttribute('data-mark'));
    expect(marks).toEqual(['wrong', 'blank', 'right']);
    expect(page.body.textContent).toContain(fill(pyCopy.en.test.best, { best: 1, total }));
  });
  it('a finished round opens on its score and every question is read-only', async () => {
    const marking = fakeMarking({ finished: true, score: 2, best: 2, answers: [{ step: 1, choice: 'b', correct: true }, { step: 2, choice: 'b', correct: true }] });
    await mount({ marking });
    expect(byTest('test-score')?.textContent).toContain(fill(pyCopy.en.test.score, { score: 2, total }));
    await pressText(fill(pyCopy.en.test.question, { n: 3 }) + `: ${pyCopy.en.test.blank}`);
    expect(heading(3)).not.toBeNull(); expect(choicesLocked()).toBe(true); expect(byTest('question-check')).toBeNull();
    expect(page.body.textContent).toContain(pyCopy.en.test.blank);
    await pick('b'); expect(checked('b')).toBe(false); expect(marking.check).not.toHaveBeenCalled();
  });
  it('a new round clears the choices, keeps the best and opens question 1', async () => {
    const marking = fakeMarking({ finished: true, score: 2, best: 2, answers: [{ step: 1, choice: 'b', correct: true }, { step: 2, choice: 'b', correct: true }] });
    const onProgress = vi.fn(); await mount({ marking, onProgress });
    await pressText(pyCopy.en.test.newRound);
    expect(marking.restart).toHaveBeenCalledTimes(1);
    expect(heading(1)).not.toBeNull(); expect(choicesLocked()).toBe(false); expect(checked('b')).toBe(false);
    expect(readDraft(onProgress.mock.lastCall![0].code).answers).toEqual({});
    await pick('a'); await click('question-check'); expect(marking.check).toHaveBeenCalledWith(1, 'a');
  });
  it('TH says the score and the lock in Thai', async () => {
    const marking = fakeMarking(); await mount({ marking, locale: 'th' });
    const text = () => page.body.textContent?.replace(/\s/g, '') ?? '';
    expect(text()).toContain(pyCopy.th.test.lockHint.replace(/\s/g, ''));
    expect(text()).toContain(pyCopy.th.test.scoredStageNote.replace(/\s/g, ''));
    await pick('a'); await click('question-check');
    expect(text()).toContain(pyCopy.th.test.sayLocked.replace(/\s/g, '')); expect(text()).not.toContain(pyCopy.th.sayWrong.replace(/\s/g, ''));
    await click('hkico-next-task');
    for (let i = 1; i < total; i++) { await pick('b'); await click('hkico-next-task'); }
    expect(byTest('test-score')?.textContent).toContain(fill(pyCopy.th.test.score, { score: total - 1, total }));
  });
});

describe('scored full test: Try it', () => {
  it('offers the free block playground under the picture, empty, with no way to write the test', async () => {
    const onProgress = vi.fn(); const marking = fakeMarking(); await mount({ marking, onProgress });
    expect(byTest('test-try')).not.toBeNull(); expect(byTest('synthetic-sandbox')).not.toBeNull();
    // Only the code, the locale and the look go in: no callback, so nothing it does can reach the draft or the server.
    expect(sandbox.props.length).toBeGreaterThan(0);
    for (const props of sandbox.props) expect(props).toEqual({ code: '{}', locale: 'en', look: 'scratch' });
    expect(onProgress).not.toHaveBeenCalled(); expect(marking.check).not.toHaveBeenCalled();
  });
});

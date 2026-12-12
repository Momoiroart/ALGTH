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
import { PyStepsPlayer, TRY_INLINE, type PyStepsPlayerProps } from './PyStepsPlayer.tsx';
import { syntheticMediaLesson } from './synthetic-media.test-fixture.ts';
import { pyCopy } from './pysteps/copy.ts';
import type { PyStepsLesson, TestMarking, TestState } from './pysteps/types.ts';
import { emptyDraft, readDraft, serializeDraft } from './pysteps/draft.ts';
import { fill } from './trace-core.ts';

// Every restricted question is withheld (the server holds the key); 'b' is the fake marking's right choice for all three.
const lesson: PyStepsLesson = { ...syntheticMediaLesson, navigation: 'full-test', steps: syntheticMediaLesson.steps.map((step, i) => ({ ...step, id: `synthetic-q${i + 1}`, assessment: 'withheld' as const })) };
const total = lesson.steps.length;
// start.unmarked lists questions with no key (OWNER APPROVAL 06:41): they lock with correct null and never count.
const fakeMarking = (start: Partial<TestState> = {}) => {
  let round = start.round ?? 1; let best = start.best ?? null; const unmarked = start.unmarked ?? [];
  const locks = new Map<number, { choice: string; correct: boolean | null }>((start.answers ?? []).map(each => [each.step, { choice: each.choice, correct: each.correct }]));
  const state = (finished: boolean, score: number | null): TestState => ({ round, finished, score, total: total - unmarked.length, questions: total, unmarked, best, answers: [...locks].map(([step, each]) => ({ step, ...each })) });
  let finishedNow = start.finished ?? false; let scoreNow = start.score ?? null;
  const marking: TestMarking = {
    state: { ...state(finishedNow, scoreNow) },
    reload: vi.fn(async () => state(finishedNow, scoreNow)),
    check: vi.fn(async (step: number, choice: string) => {
      const first = locks.get(step) ?? { choice, correct: unmarked.includes(step) ? null : choice === 'b' }; locks.set(step, first);
      return { round, step, ...first };
    }),
    finish: vi.fn(async () => { const score = [...locks.values()].filter(each => each.correct === true).length; best = Math.max(best ?? 0, score); finishedNow = true; scoreNow = score; return state(true, score); }),
    restart: vi.fn(async () => { round += 1; locks.clear(); finishedNow = false; scoreNow = null; return state(false, null); }),
  };
  return Object.assign(marking, {
    // A lock the server saved whose reply never came back, and a round marked in another window.
    saveLock: (step: number, choice: string, correct: boolean | null) => locks.set(step, { choice, correct }),
    finishElsewhere: () => { finishedNow = true; scoreNow = [...locks.values()].filter(each => each.correct === true).length; },
  });
};
let root: Root | undefined;
const mount = async (props: Partial<PyStepsPlayerProps> = {}) => {
  root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(PyStepsPlayer, { lesson, locale: 'en', ...props })); await settle(); });
};
const byTest = (testId: string) => find(el => el.getAttribute('data-testid') === testId);

it('presents the finished server snapshot only, without choices, and reviews a locked mistake', async () => {
  const marking = fakeMarking({ finished: true, score: 0, best: 1, unmarked: [3],
    answers: [{ step: 1, choice: 'a', correct: false }] });
  const renderTestResult = vi.fn<NonNullable<PyStepsPlayerProps['renderTestResult']>>(() => createElement('div', { 'data-testid': 'hall' }));
  await mount({ marking, renderTestResult });
  const result = renderTestResult.mock.lastCall![0];
  expect(result).toMatchObject({ score: 0, best: 1, total: total - 1, marks: ['wrong', 'blank', 'unmarked'] });
  expect(result).not.toHaveProperty('answers');
  await act(async () => { result.review(0); await settle(); });
  expect(byTest('hall')).toBeNull();
  expect(marking.restart).not.toHaveBeenCalled();
  expect(marking.check).not.toHaveBeenCalled();
  expect(marking.finish).not.toHaveBeenCalled();
});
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
// A result chip is named "Question n: mark" for screen readers (markSay); its visible text is only the number.
const pressMark = async (n: number, mark: string) => {
  const button = find(el => el.tagName === 'BUTTON' && el.getAttribute('aria-label') === fill(pyCopy.en.test.markSay, { n, mark }));
  expect(button, `${n} ${mark}`).not.toBeNull();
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
  it('keeps the no-score status by the actions on a paused HKICO paper', async () => {
    await mount({ lesson: { ...lesson, id: 'hkico-python-set7-final', language: 'python' }, marking: fakeMarking({ unmarked: [1, 2, 3] }) });
    expect(page.body.textContent).toContain('Not scored');
    await pick('b'); await click('question-check');
    expect(page.body.textContent).toContain('Saved');
  });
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
    // Owner 20 Nov (rule 18): 4-part card dropped; content + hint only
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
  it('when the server cannot mark, it reads the state again; the question stays open and says so', async () => {
    const marking = fakeMarking(); vi.mocked(marking.check).mockRejectedValue(Error('synthetic outage'));
    await mount({ marking });
    await pick('b'); await click('question-check');
    expect(marking.reload).toHaveBeenCalledTimes(1);
    expect(page.body.textContent).toContain(pyCopy.en.test.markError); expect(page.body.textContent).not.toContain('synthetic outage');
    expect(choicesLocked()).toBe(false); expect(mark()).toBeNull();
    await click('hkico-next-task');
    expect(heading(1)).not.toBeNull();
  });
  // Relief 19 Nov item 5: the server saved the lock but its reply was lost; the reload shows it locked, with no error.
  it('a lock saved before its reply was lost shows locked after the reload, with no "press once more"', async () => {
    const marking = fakeMarking();
    vi.mocked(marking.check).mockImplementationOnce(async (step, choice) => { marking.saveLock(step, choice, false); throw Error('restricted_unavailable'); });
    await mount({ marking });
    await pick('a'); await click('question-check');
    expect(marking.reload).toHaveBeenCalledTimes(1);
    expect(choicesLocked()).toBe(true); expect(mark()).toBe('wrong'); expect(checked('a')).toBe(true);
    expect(page.body.textContent).not.toContain(pyCopy.en.test.markError);
  });
  // Item 3: a round marked in another window ends the "press once more" loop: the question shows read-only and says why.
  it('a round finished in another window says so and locks the question, not "press once more"', async () => {
    const marking = fakeMarking();
    vi.mocked(marking.check).mockImplementationOnce(async () => { marking.finishElsewhere(); throw Error('restricted_unavailable'); });
    await mount({ marking });
    await pick('b'); await click('question-check');
    expect(page.body.textContent).toContain(pyCopy.en.test.roundOver); expect(page.body.textContent).not.toContain(pyCopy.en.test.markError);
    expect(choicesLocked()).toBe(true); expect(byTest('question-check')).toBeNull();
  });
  // Item 3: a test closed while open (42501) says so plainly; Check goes, Next still moves through the questions.
  it('a closed test says so plainly, hides Check and still lets Next move on', async () => {
    const marking = fakeMarking(); vi.mocked(marking.check).mockRejectedValue(Error('restricted_closed'));
    await mount({ marking });
    await pick('b'); await click('question-check');
    expect(marking.reload).not.toHaveBeenCalled();
    const closed = find(el => el.getAttribute('data-mark') === 'closed');
    expect(closed?.getAttribute('role')).toBe('alert'); expect(closed?.textContent).toContain(pyCopy.en.test.closed);
    expect(page.body.textContent).not.toContain(pyCopy.en.test.markError);
    expect(byTest('question-check')).toBeNull();
    // Pong says the test is closed; it never asks for a Check that is gone.
    expect(page.body.textContent?.split(pyCopy.en.test.closed).length).toBe(3); expect(page.body.textContent).not.toContain(pyCopy.en.sayPicked);
    await click('hkico-next-task');
    expect(heading(2)).not.toBeNull(); expect(marking.check).toHaveBeenCalledTimes(1);
  });
  // Relief re-gate 19 Nov 22:15 D9: once closed, nothing on the page still promises marking (stage note, How to check,
  // Done when), in English and in Thai.
  it.each(['en', 'th'] as const)('a closed test drops every "marked when you press Check" line (%s)', async locale => {
    const marking = fakeMarking(); vi.mocked(marking.check).mockRejectedValue(Error('restricted_closed'));
    await mount({ marking, locale });
    const text = () => page.body.textContent?.replace(/\s/g, '') ?? '';
    const say = (line: string) => line.replace(/\s/g, ''); const c = pyCopy[locale].test;
    expect(text()).toContain(say(c.scoredStageNote));
    await pick('b'); await click('question-check');
    expect(text()).not.toContain(say(c.scoredStageNote));
    for (const now of [c.closedStageNote, c.closed]) expect(text()).toContain(say(now));
    await click('hkico-next-task');
    expect(text()).not.toContain(say(c.scoredStageNote));
  });
  it('a reload that finds the test closed says so too', async () => {
    const marking = fakeMarking(); vi.mocked(marking.check).mockRejectedValue(Error('restricted_unavailable')); vi.mocked(marking.reload).mockRejectedValue(Error('restricted_closed'));
    await mount({ marking });
    await pick('b'); await click('question-check');
    expect(find(el => el.getAttribute('data-mark') === 'closed')?.textContent).toContain(pyCopy.en.test.closed);
    expect(page.body.textContent).not.toContain(pyCopy.en.test.markError);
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
  it('Mark my test locks the picks not yet checked, then leads with the score and a mark per question', async () => {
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
  // HKICO paused papers (Blockly 6, Python 7; Director 13:56, QA 14:19/14:21): every question unmarked, so the last page
  // offers "Save my answers", never "Mark my test" or a score, and says the answers are saved.
  it('a paper with every question unmarked saves the answers and never offers marking or a score', async () => {
    const marking = fakeMarking({ unmarked: lesson.steps.map((_, i) => i + 1) });
    await mount({ marking, initialCode: serializeDraft({ ...emptyDraft(), at: `synthetic-q${total}` }) });
    expect(byTest('hkico-next-task')?.textContent).toContain(pyCopy.en.test.saveAll);
    expect(page.body.textContent).not.toContain(pyCopy.en.test.markAll);
    await pick('b'); await click('hkico-next-task');
    expect(vi.mocked(marking.check).mock.calls).toEqual([[total, 'b']]);
    // QA 15:04: the player itself never asks the server to score a paused set (finish_test_round would refuse it).
    expect(marking.finish).not.toHaveBeenCalled(); expect(marking.reload).toHaveBeenCalled();
    expect(byTest('test-score')).toBeNull();
    expect(page.body.textContent).toContain(pyCopy.en.test.savedNote);
    expect(byTest('test-mark-all')?.textContent).toBe(pyCopy.en.test.saveAll);
  });
  it('a finished round opens on its score and every question is read-only', async () => {
    const marking = fakeMarking({ finished: true, score: 2, best: 2, answers: [{ step: 1, choice: 'b', correct: true }, { step: 2, choice: 'b', correct: true }] });
    await mount({ marking });
    expect(byTest('test-score')?.textContent).toContain(fill(pyCopy.en.test.score, { score: 2, total }));
    await pressMark(3, pyCopy.en.test.blank);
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

// Relief 19 Nov item 1 (OWNER APPROVAL 06:41, Set 7 Q8 and Q9): a question with no key locks, says it is not marked, and
// never counts: not right, not wrong, not open, not in the total.
describe('scored full test: a question that is not marked', () => {
  it('Check locks it and says "not marked", never right or wrong', async () => {
    const marking = fakeMarking({ unmarked: [1] }); await mount({ marking });
    await pick('b'); await click('question-check');
    expect(marking.check).toHaveBeenCalledWith(1, 'b');
    expect(mark()).toBe('unmarked'); expect(page.body.textContent).toContain(pyCopy.en.test.unmarked);
    expect(page.body.textContent).not.toContain(pyCopy.en.test.right); expect(page.body.textContent).not.toContain(pyCopy.en.test.wrong);
    expect(choicesLocked()).toBe(true); expect(byTest('question-check')).toBeNull();
    // Pong says it is locked; it never asks for Check again on a locked question.
    expect(page.body.textContent).toContain(pyCopy.en.test.sayLocked); expect(page.body.textContent).not.toContain(pyCopy.en.sayPicked);
  });
  it('the last page leaves it out of the open count and the total, and its chip says "Not marked"', async () => {
    const marking = fakeMarking({ unmarked: [2] }); await mount({ marking, initialCode: serializeDraft({ ...emptyDraft(), at: `synthetic-q${total}` }) });
    // Before marking: questions 1 and 3 are open; 2 is not marked, so it is not counted as open.
    await click('hkico-next-task');
    expect(marking.finish).toHaveBeenCalledTimes(1);
    expect(byTest('test-score')?.textContent).toContain(fill(pyCopy.en.test.score, { score: 0, total: total - 1 }));
    const chip = find(el => el.tagName === 'LI' && el.getAttribute('data-mark') === 'unmarked');
    expect(chip?.textContent).toContain(pyCopy.en.test.unmarkedShort);
    expect(every(el => el.tagName === 'LI' && el.hasAttribute('data-mark')).map(li => li.getAttribute('data-mark'))).toEqual(['blank', 'unmarked', 'blank']);
    await pressMark(2, pyCopy.en.test.unmarkedMark);
    expect(heading(2)).not.toBeNull();
  });
  it('before marking, the open count skips it', async () => {
    const marking = fakeMarking({ unmarked: [2], answers: [{ step: 1, choice: 'b', correct: true }] });
    vi.mocked(marking.finish).mockRejectedValue(Error('restricted_unavailable'));
    await mount({ marking, initialCode: serializeDraft({ ...emptyDraft(), at: `synthetic-q${total}` }) });
    await click('hkico-next-task');
    // Marking failed, so the summary stays: 1 is locked, 2 is not marked, so only 3 is open (1, not 2).
    expect(byTest('test-mark-all')).not.toBeNull();
    expect(page.body.textContent).toContain(fill(pyCopy.en.test.markNote, { open: 1 }));
  });
});

describe('scored full test: Try it', () => {
  it('offers the free block playground under the picture, empty, with no way to write the test', async () => {
    const onProgress = vi.fn(); const marking = fakeMarking(); await mount({ marking, onProgress });
    expect(byTest('test-try')).not.toBeNull(); expect(byTest('synthetic-sandbox')).not.toBeNull();
    // Only the code, the locale and the look go in: no callback, so nothing it does can reach the draft or the server.
    expect(sandbox.props.length).toBeGreaterThan(0);
    // The stub matches every media query, so this is the wide screen: the playground opens in place (inline).
    // D2b (Relief 19 Nov 18:07): its Run row goes in the reference zone's foot (headSlot, an element, never a callback).
    for (const props of sandbox.props) {
      const { headSlot, ...rest } = props as { headSlot?: { getAttribute(name: string): string | null } | null };
      expect(rest).toEqual({ code: '{}', locale: 'en', look: 'scratch', inline: true });
      if (headSlot) expect(headSlot.getAttribute('class')).toBe('py-test-try-foot');
    }
    expect((sandbox.props.at(-1) as { headSlot?: unknown }).headSlot).toBeTruthy();
    expect(onProgress).not.toHaveBeenCalled(); expect(marking.check).not.toHaveBeenCalled();
  });
  it('below 1600x1000 it stays behind its button (inline false) and Pong shows no test overview', async () => {
    Object.assign(window, { matchMedia: (q: string) => ({ matches: q !== TRY_INLINE, addEventListener() {}, removeEventListener() {} }) });
    await mount({ marking: fakeMarking() });
    expect(sandbox.props.length).toBeGreaterThan(0);
    for (const props of sandbox.props) expect(props).toEqual({ code: '{}', locale: 'en', look: 'scratch', inline: false, headSlot: null });
    expect(find(el => el.tagName === 'SECTION' && String(el.getAttribute('class')).includes('py-test-overview'))).toBeFalsy();
  });
});

describe('scored full test: overview in Pong\'s panel (wide screens)', () => {
  it('shows one chip per question, marks the one on screen, and a chip jumps to its question', async () => {
    const marking = fakeMarking({ answers: [{ step: 1, choice: 'b', correct: true }] }); await mount({ marking });
    const overview = find(el => el.tagName === 'SECTION' && String(el.getAttribute('class')).includes('py-test-overview'));
    expect(overview).toBeTruthy();
    expect(overview?.textContent).toContain(pyCopy.en.test.overviewTitle);
    const chips = every(el => el.tagName === 'LI' && el.hasAttribute('data-mark'));
    expect(chips).toHaveLength(total);
    expect(chips[0]?.getAttribute('data-mark')).toBe('right');
    expect(chips.filter(li => li.hasAttribute('data-here'))).toHaveLength(1);
    expect(chips[0]?.textContent).toContain(fill(pyCopy.en.test.short, { n: 1 }));
    expect(chips[1]?.getAttribute('data-mark')).toBe('open');
    await pressMark(2, pyCopy.en.test.notChecked);
    expect(heading(2)).not.toBeNull();
  });
});

describe('scored full test: Pong FaceCard (G2 step 6, PLAN_NOW)', () => {
  it('renders Pong FaceCard with reactive mood and step tick/cross marks reflecting test answers', async () => {
    const marking = fakeMarking(); await mount({ marking });
    const face = find(el => String(el.getAttribute('class')).includes('kit-face'));
    expect(face).not.toBeNull();
    expect(face?.getAttribute('data-mood')).toBe('idle');
    const ticks = every(el => el.getAttribute('class') === 'kit-face-tick');
    expect(ticks).toHaveLength(total);
    expect(ticks.map(t => t.getAttribute('data-state'))).toEqual(['open', 'open', 'open']);

    // Check question 1 with correct answer 'b'
    await pick('b'); await click('question-check');
    expect(face?.getAttribute('data-mood')).toBe('right');
    const ticksAfterRight = every(el => el.getAttribute('class') === 'kit-face-tick');
    expect(ticksAfterRight.map(t => t.getAttribute('data-state'))).toEqual(['right', 'open', 'open']);

    // Navigate to question 2 and check with wrong answer 'a'
    await click('hkico-next-task');
    expect(heading(2)).not.toBeNull();
    await pick('a'); await click('question-check');
    expect(face?.getAttribute('data-mood')).toBe('wrong');
    const ticksAfterWrong = every(el => el.getAttribute('class') === 'kit-face-tick');
    expect(ticksAfterWrong.map(t => t.getAttribute('data-state'))).toEqual(['right', 'wrong', 'open']);
  });
});


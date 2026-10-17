// CP-B: code steps inside the Python step player. The fake DOM must load before React DOM (scratch-dom.test-helper.ts).
// CodeTask itself is tested in pycode/CodeTask.test.ts; here it is a stub, so this file checks the player's part: the lazy
// load, the six-phase bar, the draft (program and wrong Checks by step), Next, the challenge pass and Practise again.
import { document as page, find, reactProps, removeDom, resetDom, settle } from './scratch-dom.test-helper.ts';
import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import type { CodeTaskProps } from './pycode/CodeTask.tsx';

vi.mock('./pycode/CodeTask.tsx', async () => {
  const react = await import('react');
  return {
    CodeTask: (props: CodeTaskProps) => react.createElement('div', { className: 'stub-task' },
      react.createElement('p', null, `task ${props.stepId} [${props.code}] wrong ${props.wrong} passed ${props.passed} show ${props.canShow} last ${props.last ? `${props.last.kind}:${props.last.out}` : '-'}`),
      react.createElement('button', { type: 'button', onClick: () => props.onRun?.({ kind: 'error', out: 'half', error: 'NameError', line: 2 }) }, 'run'),
      // A Run that ends later (fix mode's auto-run while Pyodide loads): the callback of this render, called afterwards.
      react.createElement('button', { type: 'button', onClick: () => { const onRun = props.onRun; (globalThis as { endRun?: () => void }).endRun = () => onRun?.({ kind: 'ok', out: 'late', error: null, line: null, starter: true }); } }, 'slow run'),
      react.createElement('button', { type: 'button', onClick: () => props.onCode(`${props.code}#`) }, 'edit'),
      // CodeTask's Check: a passed step never sends one (pycode/CodeTask.test.ts: "a passed step has no Check").
      react.createElement('button', { type: 'button', onClick: () => { if (!props.passed) void props.onCheckCases?.(props.stepId, props.code, []); } }, 'check'),
      // A Check that ends later (Pyodide and the server are slow): the onChecked of the render it was pressed in, called afterwards.
      react.createElement('button', { type: 'button', onClick: () => { const onChecked = props.onChecked; (globalThis as { endCheck?: (correct: boolean) => Promise<void> }).endCheck = async correct => { await onChecked({ correct, awarded: correct ? 3 : 0, cases: [] }); }; } }, 'late check'),
      react.createElement('button', { type: 'button', onClick: () => props.onChecked({ correct: false, awarded: 0, cases: [] }) }, 'wrong'),
      react.createElement('button', { type: 'button', onClick: () => props.onChecked({ correct: true, awarded: 3, cases: [] }) }, 'right'),
      // F1: whether the player handed over its side rail (wide screens only)
      react.createElement('i', { className: 'stub-rail' }, props.rail ? 'rail yes' : 'rail no')),
  };
});

// F1 review P3: the meadow in 3D only when a test asks (meadow3d), its ready call kept for the test to make.
const scene = globalThis as { meadow3d?: boolean; meadowReady?: () => void };
vi.mock('./components/scenes/islandGate.ts', async importOriginal => ({ ...(await importOriginal<object>()), island3d: () => scene.meadow3d === true }));
vi.mock('./components/scenes/SlimeScene.tsx', async importOriginal => {
  const react = await import('react');
  return { ...(await importOriginal<object>()), Meadow3DView: ({ onReady }: { onReady: () => void }) => { scene.meadowReady = onReady; return react.createElement('i', { className: 'stub-meadow' }); } };
});

const { PyStepsPlayer, lessonPhases, reachedPhase } = await import('./PyStepsPlayer.tsx');
const { pyCopy } = await import('./pysteps/copy.ts');
const { posnPy1L1 } = await import('./pysteps/posn-py1-l1.ts');
type Lesson = Parameters<typeof PyStepsPlayer>[0]['lesson'];
type Step = Lesson['steps'][number];
const t = pyCopy.en;
const prompt = (id: string) => ({ en: `prompt ${id}`, th: `prompt ${id}` });
const choice = (id: string, phase: Step['phase']): Step => ({ id, phase, points: 1, prompt: prompt(id), ask: { kind: 'choice', mode: 'output', options: ['a', 'b'].map(option => ({ id: option, text: { en: option, th: option }, note: { en: 'n', th: 'n' } })) } });
const code = (id: string, phase: Step['phase'], mode: 'fix' | 'write', extra: Partial<Step> = {}): Step => ({ id, phase, points: 4, prompt: prompt(id), intro: 'none', ask: { kind: 'code', mode, starter: `starter ${id}`, visibleCases: [{ id: 'case-1', input: ['1'] }], skeleton: `plan ${id} ___` }, ...extra });
const lesson: Lesson = {
  ...posnPy1L1, id: 'code-steps-test',
  steps: [choice('guess', 'predict'), choice('learn1', 'learn'), code('fix-sum', 'fix', 'fix'), code('write-sum', 'write', 'write'), code('final', 'challenge', 'write')],
};
const right = (...ids: string[]) => ({ v: 1, answers: Object.fromEntries(ids.map(id => [id, { answer: 'a', correct: true, awarded: 0 }])) });

describe('the bar with six phases', () => {
  it('shows only the phases a lesson has, then Done; "Step n of {total}"', () => {
    expect(lessonPhases(lesson)).toEqual(['predict', 'learn', 'fix', 'write', 'challenge']);
    expect(lesson.steps.map((_, at) => reachedPhase(lesson, at))).toEqual([0, 1, 2, 3, 4]);
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: JSON.stringify(right('guess', 'learn1')) }));
    expect(html).toContain('Step 3 of 6 · Fix');
    expect(html).toContain('>Fix</h2>');
    expect(html).toContain('data-steps="6"');
    expect(html.match(/class="trace-step-name"/g)).toHaveLength(6);
    // The editor is a lazy chunk: the first render shows its loading line.
    expect(html).toContain(t.loadingTask);
    const th = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'th', initialCode: JSON.stringify(right('guess', 'learn1', 'fix-sum')) }));
    expect(th).toContain('ขั้นที่ 4 จาก 6 · เขียนโปรแกรม');
  });
  it('lesson 1 has all six phases, then Done', () => {
    expect(renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1L1, locale: 'en' }))).toContain('Step 1 of 7 · Predict');
  });
});

describe('code steps, used', () => {
  let root: Root | null = null;
  afterEach(async () => { await act(async () => root?.unmount()); root = null; resetDom(); });
  afterAll(() => removeDom());
  const mount = async (extra: Partial<Parameters<typeof PyStepsPlayer>[0]>) => {
    root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    await act(async () => { root!.render(createElement(PyStepsPlayer, { lesson, locale: 'en', ...extra })); await settle(); });
    await act(async () => { await settle(); });
  };
  const text = () => page.body.textContent;
  const click = async (label: string) => {
    const found = find(element => element.tagName === 'BUTTON' && element.textContent === label);
    if (!found) throw new Error(`no button "${label}"`);
    await act(async () => { await reactProps(found).onClick?.({ preventDefault() {} }); await settle(); });
  };

  it('keeps the program and the wrong Checks by step in the draft, offers Next after a right Check, and the write step opens on its starter', async () => {
    const saves: string[] = [];
    await mount({ initialCode: JSON.stringify(right('guess', 'learn1')), onProgress: value => { saves.push(value.code); } });
    expect(text()).toContain('task fix-sum [starter fix-sum] wrong 0 passed false show true');
    await click('edit');
    expect(JSON.parse(saves.at(-1)!).code).toEqual({ 'fix-sum': 'starter fix-sum#' });
    await click('wrong'); await click('wrong');
    expect(JSON.parse(saves.at(-1)!).wrong).toEqual({ 'fix-sum': 2 });
    expect(text()).toContain('wrong 2');
    expect(find(element => element.tagName === 'BUTTON' && element.textContent === t.next)).toBeNull();
    await click('right');
    const draft = JSON.parse(saves.at(-1)!);
    // The program is kept once, in code (E1 review P3).
    expect(draft.answers['fix-sum']).toEqual({ answer: '', correct: true, awarded: 3, cases: { passed: 0, total: 0 } });
    expect(draft.code['fix-sum']).toBe('starter fix-sum#');
    expect(text()).toContain('passed true');
    await click(t.next);
    expect(text()).toContain('task write-sum [starter write-sum] wrong 0');
    expect(JSON.parse(saves.at(-1)!).at).toBe('write-sum');
  });
  it('E1: a Run is kept as the step\'s last Run, an edit drops it, and a visit opens at the saved step with it', async () => {
    const saves: string[] = [];
    await mount({ initialCode: JSON.stringify(right('guess', 'learn1')), onProgress: value => { saves.push(value.code); } });
    await click('run');
    expect(JSON.parse(saves.at(-1)!).last).toEqual({ 'fix-sum': { kind: 'error', out: 'half', error: 'NameError', line: 2 } });
    expect(text()).toContain('last error:half');
    await click('edit');
    expect(JSON.parse(saves.at(-1)!).last).toEqual({});
    await click('run');
    const kept = saves.at(-1)!;
    await act(async () => root?.unmount()); root = null; resetDom();
    await mount({ initialCode: kept });
    expect(text()).toContain('task fix-sum [starter fix-sum#] wrong 0 passed false show true last error:half');
  });
  it('E1 review: a Run that ends after "Got it" keeps the intro seen (saves merge into the latest draft)', async () => {
    const saves: string[] = [];
    const withIntro: Lesson = { ...lesson, steps: lesson.steps.map(step => (step.id === 'fix-sum' ? { ...step, intro: undefined } : step)) };
    await mount({ lesson: withIntro, initialCode: JSON.stringify(right('guess', 'learn1')), onProgress: value => { saves.push(value.code); } });
    await click('slow run');
    while (!find(element => element.tagName === 'BUTTON' && element.textContent === t.introDone)) await click(t.introNext);
    await click(t.introDone);
    expect(JSON.parse(saves.at(-1)!).seen).toContain('AT-8');
    await act(async () => { (globalThis as { endRun?: () => void }).endRun!(); await settle(); });
    const draft = JSON.parse(saves.at(-1)!);
    expect(draft.seen).toContain('AT-8');
    expect(draft.last['fix-sum']).toEqual({ kind: 'ok', out: 'late', error: null, line: null, starter: true });
    expect(draft.at).toBe('fix-sum');
  });
  it('P1: a visit past step 1 says where it carried on; Start from the beginning opens step 1 to look back at, saving nothing', async () => {
    const saves: string[] = [];
    await mount({ initialCode: JSON.stringify(right('guess', 'learn1')), onProgress: value => { saves.push(value.code); } });
    expect(text()).toContain('Welcome back: you were on Fix');
    await click(t.startOver);
    expect(text()).toContain('prompt guess');
    expect(text()).toContain(t.lookingBack);
    expect(text()).not.toContain('Welcome back');
    // Answers and points stay: nothing is saved by looking back.
    expect(saves).toEqual([]);
    await click(t.backToNow);
    expect(text()).toContain('task fix-sum');
    expect(text()).not.toContain('Welcome back');
  });
  it('P1: the Welcome back line hides once the child moves on (Next)', async () => {
    await mount({ initialCode: JSON.stringify({ ...right('guess', 'learn1'), v: 2, at: 'learn1' }) });
    expect(text()).toContain('Welcome back: you were on Learn');
    await click(t.next);
    expect(text()).toContain('task fix-sum');
    expect(text()).not.toContain('Welcome back');
  });
  it('G1 review: on a resumed code step the Welcome back line hides on the first Run or Check, not on the starter run made on opening', async () => {
    const resumed = JSON.stringify(right('guess', 'learn1'));
    await mount({ initialCode: resumed });
    await click('slow run');
    await act(async () => { (globalThis as { endRun?: () => void }).endRun!(); await settle(); });
    expect(text()).toContain('Welcome back');
    await click('run');
    expect(text()).not.toContain('Welcome back');
    await act(async () => root?.unmount()); root = null; resetDom();
    await mount({ initialCode: resumed });
    expect(text()).toContain('Welcome back');
    await click('wrong');
    expect(text()).not.toContain('Welcome back');
  });
  it('E1: a visit opens at an earlier right step it was on, shown right with Next', async () => {
    await mount({ initialCode: JSON.stringify({ ...right('guess', 'learn1'), v: 2, at: 'learn1' }) });
    expect(text()).toContain('prompt learn1');
    expect(find(element => element.tagName === 'BUTTON' && element.textContent === t.next)).not.toBeNull();
    await click(t.next);
    expect(text()).toContain('task fix-sum');
  });
  it('a right challenge code step saves the pass (evidence with attempts) and the challenge offers no Show me how', async () => {
    const evidence: unknown[] = [];
    await mount({ initialCode: JSON.stringify(right('guess', 'learn1', 'fix-sum', 'write-sum')), onRun: async value => { evidence.push(value); }, onComplete: async () => ({ cleanRetry: false }) });
    expect(text()).toContain('task final [starter final] wrong 0 passed false show false');
    await click('wrong'); await click('right');
    expect(evidence).toHaveLength(1);
    expect(evidence[0]).toMatchObject({ passed: true, attempts: 2, checks: [{ id: 'code-steps-test:challenge', passed: true }] });
    await click(t.next);
    expect(text()).toContain(t.doneTitle);
  });
  it('E2: a code step looked back at shows its program, last Run and test counts; Check only after Answer again, on a copy, with no points added', async () => {
    const saves: string[] = []; const checks: string[] = [];
    const initial = { ...right('guess', 'learn1'), v: 2, at: 'write-sum', code: { 'fix-sum': 'mine' }, last: { 'fix-sum': { kind: 'ok', out: '3', error: null, line: null } } };
    const draft0 = { ...initial, answers: { ...initial.answers, 'fix-sum': { answer: '', correct: true, awarded: 4, cases: { passed: 3, total: 3 } } } };
    await mount({ initialCode: JSON.stringify(draft0), onProgress: value => { saves.push(value.code); },
      onCheckCases: async step => { checks.push(step); return { correct: true, awarded: 0, cases: [] }; } });
    expect(text()).toContain('task write-sum');
    await click(t.stepBack);
    expect(text()).toContain('task fix-sum [mine] wrong 0 passed true show false last ok:3');
    expect(text()).toContain('3 of 3 tests were right');
    await click('check');
    expect(checks).toEqual([]);
    await click(t.answerAgain);
    expect(text()).toContain('passed false');
    await click('edit');
    expect(text()).toContain('[mine#]');
    await click('check');
    expect(checks).toEqual(['fix-sum']);
    await click('right');
    // Nothing of the practice reaches the draft: the program, the award and the current step stay.
    expect(saves).toEqual([]);
    await click(t.backToNow);
    expect(text()).toContain('task write-sum');
  });
  const endCheck = async (correct: boolean) => { await act(async () => { await (globalThis as { endCheck?: (correct: boolean) => Promise<void> }).endCheck!(correct); await settle(); }); };
  const hasNext = () => !!find(element => element.tagName === 'BUTTON' && element.textContent === t.next);
  it('E2 review P2: a Check of the current step that ends while looking back is saved to that step only, and shows when coming back', async () => {
    const saves: string[] = [];
    await mount({ initialCode: JSON.stringify(right('guess', 'learn1')), onProgress: value => { saves.push(value.code); } });
    await click('late check');
    await click(t.stepBack);
    expect(text()).toContain('prompt learn1');
    await endCheck(true);
    // The step on screen gets no verdict and no points from it.
    expect(text()).toContain(t.lookingBack);
    expect(text()).not.toContain('+3 practice points');
    const draft = JSON.parse(saves.at(-1)!);
    expect(draft.answers['fix-sum']).toMatchObject({ correct: true, awarded: 3 });
    expect(draft.at).toBe('fix-sum');
    await click(t.backToNow);
    expect(text()).toContain('task fix-sum [starter fix-sum] wrong 0 passed true');
    expect(hasNext()).toBe(true);
  });
  it('E2 review P2: a late Check of the current step that ends after coming back shows on it', async () => {
    await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) });
    await click('late check');
    await click(t.stepBack); await click(t.backToNow);
    expect(text()).toContain('passed false');
    await endCheck(false);
    expect(text()).toContain('task fix-sum [starter fix-sum] wrong 1 passed false');
    expect(hasNext()).toBe(false);
    await click('late check'); await endCheck(true);
    expect(text()).toContain('passed true');
    expect(hasNext()).toBe(true);
  });
  it('E2 review P2: a practice re-check that ends after "Back to where I was" never reaches the current step', async () => {
    const saves: string[] = [];
    const initial = { ...right('guess', 'learn1', 'fix-sum'), v: 2, at: 'write-sum' };
    await mount({ initialCode: JSON.stringify(initial), onProgress: value => { saves.push(value.code); } });
    await click(t.stepBack);
    await click(t.answerAgain);
    await click('late check');
    await click(t.backToNow);
    expect(text()).toContain('task write-sum [starter write-sum] wrong 0 passed false');
    await endCheck(true);
    expect(text()).toContain('task write-sum [starter write-sum] wrong 0 passed false');
    expect(hasNext()).toBe(false);
    expect(saves).toEqual([]);
    // Answer again then Back on the same review screen: a re-check started before Answer again is dropped too.
    await click(t.stepBack); await click('late check'); await click(t.answerAgain);
    await endCheck(true);
    expect(text()).toContain('task fix-sum [starter fix-sum] wrong 0 passed false');
  });
  it('E2: the last round shows a code step\'s program read-only (no editor)', async () => {
    const initial = { ...right('guess', 'learn1'), v: 2, prev: { finishedAt: 1, answers: { 'fix-sum': { answer: '', correct: true, awarded: 4, cases: { passed: 2, total: 3 } } }, code: { 'fix-sum': 'old program' } } };
    await mount({ initialCode: JSON.stringify(initial) });
    await click(t.seePrev);
    expect(text()).toContain('old program');
    expect(text()).toContain('2 of 3 tests were right');
    expect(text()).toContain('4 practice points earned in that round');
    expect(text()).not.toContain('task fix-sum');
  });
  it('Practise again drops the programs and wrong counts, so every code step starts from its starter', async () => {
    const saves: string[] = [];
    const initial = { ...right('guess', 'learn1', 'fix-sum', 'write-sum', 'final'), code: { 'fix-sum': 'mine' }, wrong: { 'fix-sum': 3 } };
    await mount({ initialCode: JSON.stringify(initial), initialCompleted: true, onRetry: async () => true, onProgress: value => { saves.push(value.code); } });
    await click(t.again);
    const draft = JSON.parse(saves.at(-1)!);
    expect(draft.code).toEqual({});
    expect(draft.wrong).toEqual({});
    expect(draft.answers).toEqual({});
    // E1: the finished round is kept as the one previous round.
    expect(draft.prev.code).toEqual({ 'fix-sum': 'mine' });
    expect(Object.keys(draft.prev.answers)).toEqual(['guess', 'learn1', 'fix-sum', 'write-sum', 'final']);
    expect(draft.at).toBe('guess');
  });

  // F1: the side rail of a code step (a live min-width:1024px query; the fake page has no matchMedia unless set here).
  const win = page.defaultView as unknown as { matchMedia?: unknown };
  const wide = (matches: boolean) => { win.matchMedia = (query: string) => ({ matches: query.includes('min-width') ? matches : false, addEventListener() {}, removeEventListener() {} }); };
  const classes = () => { const out: string[] = []; const walk = (node: { childNodes: unknown[] }) => { for (const child of node.childNodes as { childNodes: unknown[]; getAttribute?: (name: string) => string | null }[]) { if (child.getAttribute) out.push(child.getAttribute('class') ?? ''); walk(child); } }; walk(page.body as unknown as { childNodes: unknown[] }); return out; };
  const at = (name: string) => classes().findIndex(each => each.split(' ').includes(name));
  it('F1: marks the step kind on the player and hands over the rail only on a wide screen; the rail sits before the task', async () => {
    wide(true);
    try {
      await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) });
      expect(find(element => element.getAttribute('class') === 'py-player trace-player')?.getAttribute('data-kind')).toBe('code');
      expect(text()).toContain('rail yes');
      expect(at('pc-rail')).toBeGreaterThan(at('py-top'));
      expect(at('pc-rail')).toBeLessThan(at('stub-task'));
    } finally { delete win.matchMedia; }
  });
  it('F1: a narrow screen keeps everything inline (no rail handed over)', async () => {
    wide(false);
    try {
      await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) });
      expect(text()).toContain('rail no');
    } finally { delete win.matchMedia; }
  });
  it('F1 review P2: in the rail, a Check folds the code intro (seen) and the task text to one line with a Read more toggle', async () => {
    wide(true);
    try {
      const saves: string[] = [];
      const withIntro: Lesson = { ...lesson, steps: lesson.steps.map(step => (step.id === 'fix-sum' ? { ...step, intro: undefined } : step)) };
      await mount({ lesson: withIntro, initialCode: JSON.stringify(right('guess', 'learn1')), onProgress: value => { saves.push(value.code); } });
      const promptBox = () => find(element => element.getAttribute('class') === 'py-prompt')!;
      const more = () => find(element => element.tagName === 'BUTTON' && (element.getAttribute('class') ?? '').includes('py-prompt-more'));
      expect(find(element => element.getAttribute('class') === 'py-intro')).not.toBeNull();
      expect(promptBox().getAttribute('data-fold')).toBeNull();
      expect(more()).toBeNull();
      await click('wrong');
      expect(JSON.parse(saves.at(-1)!).seen).toContain('AT-8');
      expect(find(element => element.getAttribute('class') === 'py-intro')).toBeNull();
      expect(find(element => element.tagName === 'BUTTON' && element.textContent === t.introAgain)).not.toBeNull();
      expect(promptBox().getAttribute('data-fold')).toBe('true');
      expect(more()?.getAttribute('aria-expanded')).toBe('false');
      expect(more()?.getAttribute('aria-controls')).toBe(promptBox().getAttribute('id'));
      await click(t.promptMore);
      expect(promptBox().getAttribute('data-fold')).toBeNull();
      expect(more()?.getAttribute('aria-expanded')).toBe('true');
      await click(t.promptLess);
      expect(promptBox().getAttribute('data-fold')).toBe('true');
    } finally { delete win.matchMedia; }
  });
  it('F1 review P3: back from a wide code step to a choice step shows flat Wun until the meadow is ready again (no blank scene)', async () => {
    const proto = Object.getPrototypeOf(page.body) as object;
    Object.defineProperty(proto, 'clientWidth', { configurable: true, get: () => 1400 });
    scene.meadow3d = true; wide(true);
    try {
      const sceneBox = () => find(element => (element.getAttribute('class') ?? '').startsWith('py-scene '))!;
      const flat = () => !!find(element => element.getAttribute('class') === 'py-scene-flat');
      await mount({ initialCode: JSON.stringify({ ...right('guess', 'learn1'), v: 2, at: 'learn1' }) });
      await act(async () => { scene.meadowReady!(); await settle(); });
      expect(sceneBox().getAttribute('data-three')).toBe('true');
      expect(flat()).toBe(false);
      await click(t.next);
      expect(text()).toContain('task fix-sum');
      expect(sceneBox().getAttribute('data-three')).toBeNull();
      expect(flat()).toBe(true);
      await click(t.stepBack);
      expect(text()).toContain('prompt learn1');
      expect(find(element => element.getAttribute('class') === 'stub-meadow')).not.toBeNull();
      expect(sceneBox().getAttribute('data-three')).toBeNull();
      expect(flat()).toBe(true);
      await act(async () => { scene.meadowReady!(); await settle(); });
      expect(sceneBox().getAttribute('data-three')).toBe('true');
    } finally { delete win.matchMedia; delete scene.meadow3d; Reflect.deleteProperty(proto, 'clientWidth'); }
  });
});

describe('F1: the step kind in a server render', () => {
  it('a choice step has data-kind="choice" and no rail slot; a server render of a code step shows data-kind="code"', () => {
    const choiceHtml = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en' }));
    expect(choiceHtml).toContain('data-kind="choice"');
    expect(choiceHtml).not.toContain('pc-rail');
    const codeHtml = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: JSON.stringify(right('guess', 'learn1')) }));
    expect(codeHtml).toContain('data-kind="code"');
    expect(codeHtml).toContain('class="pc-rail"');
  });
});

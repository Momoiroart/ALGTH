// CP-B: code steps inside the Python step player. The fake DOM must load before React DOM (scratch-dom.test-helper.ts).
// CodeTask itself is tested in pycode/CodeTask.test.ts; here it is a stub, so this file checks the player's part: the lazy
// load, the six-phase bar, the draft (program and wrong Checks by step), Next, the challenge pass and Practise again.
import { document as page, find, reactProps, removeDom, resetDom, settle } from './scratch-dom.test-helper.ts';
import { act, createElement } from 'react';
import { readFileSync } from 'node:fs';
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
      react.createElement('i', { className: 'stub-rail' }, props.rail ? 'rail yes' : 'rail no'),
      // H1: the task text the player hands over for the Task tab (with the rail only) and the game slot beside Wun
      react.createElement('div', { className: 'stub-task-tab' }, props.taskTop ?? null, props.task ?? null),
      react.createElement('i', { className: 'stub-game' }, props.game ? 'game yes' : 'game no'),
      // The editor's replay step (Run, Back/Next, auto replay) reported to the player's cast (the Owner 20 Oct P1).
      react.createElement('button', { type: 'button', onClick: () => props.onReplayStep?.({ code: `n = 1
n = n + 1
print(n)
`, steps: [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { n: '1' }, out: '' }, { line: 3, vars: { n: '2' }, out: '' }, { line: 0, vars: { n: '2' }, out: `2
` }], at: Number((globalThis as { replayAt?: number }).replayAt ?? 1), error: false }) }, 'replay step')),
  };
});

// Owner 31 Oct 19:27: a block lesson's code step gets a small stub too (the block editors are tested in blocks/engine.test.ts).
vi.mock('./blocks/engine.tsx', async () => {
  const react = await import('react');
  const stub = (props: CodeTaskProps) => react.createElement('div', { className: 'stub-task' },
    react.createElement('p', null, `task ${props.stepId}`),
    react.createElement('button', { type: 'button', onClick: () => props.onChecked({ correct: true, awarded: 3, cases: [] }) }, 'right'));
  return { BlocklyCodeTask: stub, ScratchCodeTask: stub };
});

// F1 review P3: the meadow in 3D only when a test asks (meadow3d), its ready call kept for the test to make.
const scene = globalThis as { meadow3d?: boolean; meadowReady?: () => void; meadowFail?: () => void };
vi.mock('./components/scenes/islandGate.ts', async importOriginal => ({ ...(await importOriginal<object>()), island3d: () => scene.meadow3d === true }));
// These pins were written for REVISE, which stays as the ?layout=revise fallback now that REWORK is the default (Owner 31 Oct 06:42).
vi.mock('./lessonLayout.ts', async importOriginal => ({ ...(await importOriginal<object>()), useLessonLayout: () => 'revise' }));
vi.mock('./components/scenes/SlimeScene.tsx', async importOriginal => {
  const react = await import('react');
  return { ...(await importOriginal<object>()), Meadow3DView: ({ onReady, onFail }: { onReady: () => void; onFail: () => void }) => { scene.meadowReady = onReady; scene.meadowFail = onFail; return react.createElement('i', { className: 'stub-meadow' }); } };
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
    expect(html).toContain('Step 3/5 · Fix · question 1 of 1');
    expect(html).toContain('>Fix</h2>');
    expect(html).toContain('data-steps="6"');
    expect(html.match(/class="py-map-name"/g)).toHaveLength(5);
    // The editor is a lazy chunk: the first render holds its place with the kit's code skeleton and says what is loading (P1·B).
    expect(html).toContain('class="kit-skeleton" data-shape="code"');
    expect(html).toContain('Opening the editor…');
    const th = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'th', initialCode: JSON.stringify(right('guess', 'learn1', 'fix-sum')) }));
    expect(th).toContain('ขั้น 4/5 · เขียนโปรแกรม · ข้อ 1 จาก 1');
  });
  it('lesson 1 has all six phases, then Done', () => {
    expect(renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1L1, locale: 'en' }))).toContain('Step 1/6 · Predict · question 1 of');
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
    // REVISE: Next is always on screen, locked until the step is right (the brief's "Next always rendered").
    expect(find(element => element.tagName === 'BUTTON' && element.textContent === t.next && !element.hasAttribute('aria-disabled'))).toBeNull();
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
  it('card 6 M2 (Relief 27 Oct 11:41): a new step slides in from its side; a boxless code step (from 1024) slides its columns; still devices skip it', async () => {
    const proto = Object.getPrototypeOf(page.body) as Record<string, unknown>;
    const slides: { cls: string; from: string }[] = [];
    const host = globalThis as { getComputedStyle?: unknown }; const win = window as unknown as { matchMedia?: unknown };
    let display = 'contents'; let reduce = false;
    proto.animate = function (this: { getAttribute(name: string): string | null }, frames: { transform: string }[]) { slides.push({ cls: this.getAttribute('class') ?? '', from: frames[0]!.transform }); };
    Object.defineProperty(proto, 'children', { configurable: true, get(this: { childNodes: { nodeType: number }[] }) { return this.childNodes.filter(each => each.nodeType === 1); } });
    host.getComputedStyle = (element: { getAttribute(name: string): string | null }) => ({ display: element.getAttribute('class') === 'py-step' ? display : 'block' });
    win.matchMedia = (query: string) => ({ matches: query.includes('reduce') && reduce, addEventListener() {}, removeEventListener() {} });
    try {
      await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) });
      expect(slides).toEqual([]);
      await click('right'); await click(t.next);
      // the step has no box: every column it holds moves, from the right (on)
      expect(slides.length).toBeGreaterThan(0);
      expect(slides.every(each => each.cls !== 'py-step' && each.from === 'translateX(16px)')).toBe(true);
      slides.length = 0; display = 'grid';
      await click(t.stepBack);
      // a boxed step moves itself, from the left (back)
      expect(slides).toEqual([{ cls: 'py-step', from: 'translateX(-16px)' }]);
      slides.length = 0; reduce = true;
      await click(t.next);
      expect(slides).toEqual([]);
    } finally {
      delete proto.animate; Reflect.deleteProperty(proto, 'children'); delete host.getComputedStyle; delete win.matchMedia;
    }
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
    // M4: a code challenge has CodeTask's hint and plan, not the choice challenge's Hint 1 / Hint 2 ladder.
    expect(text()).not.toContain(t.needHint);
    await click('wrong');
    expect(text()).not.toContain(t.needHint);
    await click('right');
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
  // An open Next: in REVISE a locked one is on screen too (aria-disabled), so it does not count.
  const hasNext = () => !!find(element => element.tagName === 'BUTTON' && element.textContent === t.next && !element.hasAttribute('aria-disabled'));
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
  // Q7 G1b: Pong's trail on a registered HKICO lesson (hkicoIsland is keyed by the lesson id, so the test lesson plays it).
  const trail: Lesson = { ...lesson, id: 'hkico-bl1-l1', language: 'python' };
  // The fake page has no selectors: count by walking it.
  const gusts = () => { let n = 0; find(element => { if (element.getAttribute('class') === 'trek-gust') n += 1; return false; }); return n; };
  it('G1b item 1: a late Check that ends while looking back never moves Pong until its verdict shows', async () => {
    await mount({ lesson: trail, initialCode: JSON.stringify(right('guess', 'learn1')) });
    expect(text()).toContain('Pong walked part 2 of 5');
    await click('late check');
    await click(t.stepBack);
    await endCheck(true);
    // Saved right, but the pupil looks at learn1 and has not seen the verdict: Pong stays.
    expect(text()).toContain(t.lookingBack);
    expect(text()).toContain('Pong walked part 2 of 5');
    await click(t.backToNow);
    expect(text()).toContain('passed true');
    expect(text()).toContain('Pong walked part 3 of 5');
    // Seen once, the leg stays walked when the pupil moves on.
    await click(t.next);
    expect(text()).toContain('Pong walked part 3 of 5');
  });
  it('G1b item 2: a wrong Check blows one gust; a reload of the same wrong step blows none', async () => {
    const saves: string[] = [];
    await mount({ lesson: trail, initialCode: JSON.stringify(right('guess', 'learn1')), onProgress: value => { saves.push(value.code); } });
    expect(gusts()).toBe(0);
    await click('wrong');
    expect(gusts()).toBe(1);
    expect(text()).toContain('Pong walked part 2 of 5');
    await act(async () => root?.unmount()); root = null; resetDom();
    await mount({ lesson: trail, initialCode: saves.at(-1)! });
    expect(text()).toContain('wrong 1');
    expect(gusts()).toBe(0);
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
    // Relief 11:18: a lesson with code steps offers the whole lesson or only the coding steps; the whole lesson is as before.
    await click(t.againWhole);
    const draft = JSON.parse(saves.at(-1)!);
    expect(draft.code).toEqual({});
    expect(draft.wrong).toEqual({});
    expect(draft.answers).toEqual({});
    // E1: the finished round is kept as the one previous round.
    expect(draft.prev.code).toEqual({ 'fix-sum': 'mine' });
    expect(Object.keys(draft.prev.answers)).toEqual(['guess', 'learn1', 'fix-sum', 'write-sum', 'final']);
    expect(draft.at).toBe('guess');
    expect(text()).toContain('prompt guess');
    expect(text()).not.toContain(t.lookingBack);
  });

  // Relief 11:18 (the Owner: "to practise Fix/Write again I have to click through all the learn steps each time").
  const all = ['guess', 'learn1', 'fix-sum', 'write-sum', 'final'];
  const lastRound = { finishedAt: 1, answers: Object.fromEntries(all.map(id => [id, { answer: '', correct: true, awarded: 2 }])), code: { 'fix-sum': 'fixed', 'write-sum': 'my loop' } };
  const retry = (at: string, ids: string[] = []) => JSON.stringify({ ...right(...ids), v: 2, at, prev: lastRound });
  // The lesson map's step buttons (round 2), by name; " (done)" for a step done.
  const barPick = (name: string) => find(element => element.tagName === 'BUTTON' && element.getAttribute('class') === 'py-map-pick' && element.getAttribute('data-name') === name);
  const bars = () => elementsWith(element => element.tagName === 'BUTTON' && element.getAttribute('class') === 'py-map-pick').map(element => `${element.getAttribute('data-name')}${element.getAttribute('data-done') ? ' (done)' : ''}`);
  const elementsWith = (test: (element: NonNullable<ReturnType<typeof find>>) => boolean) => { const out: NonNullable<ReturnType<typeof find>>[] = []; find(element => { if (test(element)) out.push(element); return false; }); return out; };
  const press = async (element: ReturnType<typeof find>) => { if (!element) throw new Error('no element'); await act(async () => { await reactProps(element).onClick?.({ preventDefault() {} }); await settle(); }); };
  it('Relief 11:18: in a retry the bar opens a step passed in the last round straight away, to practise: no look-back, Check counts for this round', async () => {
    const saves: string[] = []; const checks: string[] = [];
    await mount({ initialCode: retry('learn1', ['guess']), onProgress: value => { saves.push(value.code); }, onCheckCases: async step => { checks.push(step); return { correct: true, awarded: 0, cases: [] }; } });
    expect(text()).toContain('prompt learn1');
    expect(bars()).toEqual(['Predict (done)', 'Learn', 'Fix', 'Write', 'Challenge']);
    await press(barPick('Write'));
    // A write step reached ahead of the steps before it opens on the last round's program.
    expect(text()).toContain('task write-sum [my loop] wrong 0 passed false');
    expect(text()).not.toContain(t.lookingBack);
    await click('check');
    expect(checks).toEqual(['write-sum']);
    await click('right');
    let draft = JSON.parse(saves.at(-1)!);
    expect(draft.answers['write-sum']).toMatchObject({ correct: true, awarded: 3 });
    expect(draft.at).toBe('write-sum');
    // The bar opens Fix (a step before `at` not right in this round): practise, on its bug (the starter), Check counts.
    await press(barPick('Fix'));
    expect(text()).toContain('task fix-sum [starter fix-sum] wrong 0 passed false');
    expect(text()).not.toContain(t.lookingBack);
    await click('right');
    expect(text()).toContain('passed true');
    draft = JSON.parse(saves.at(-1)!);
    expect(draft.answers['fix-sum']).toMatchObject({ correct: true });
    expect(draft.at).toBe('write-sum');
    await click(t.next);
    expect(text()).toContain('task write-sum');
    expect(text()).toContain('passed true');
  });
  it('Relief 11:18: a step never passed stays locked (a first round keeps its order: learn before fix)', async () => {
    await mount({ initialCode: JSON.stringify({ ...right('guess'), v: 2, at: 'learn1' }) });
    expect(bars()).toEqual(['Predict (done)', 'Learn']);
    expect(text()).not.toContain('Go to');
    await act(async () => root?.unmount()); root = null; resetDom();
    // A last round that never reached Write: Write and Challenge stay locked, Fix opens.
    const partial = { ...lastRound, answers: { guess: lastRound.answers.guess, 'fix-sum': lastRound.answers['fix-sum'] } };
    await mount({ initialCode: JSON.stringify({ ...right('guess'), v: 2, at: 'learn1', prev: partial }) });
    expect(bars()).toEqual(['Predict (done)', 'Learn', 'Fix']);
  });
  it('Relief 11:18: the lesson passes only when every code step and the challenge are right in this round', async () => {
    const completes: unknown[] = [];
    await mount({ initialCode: retry('learn1', ['guess']), onRun: async () => {}, onComplete: async value => { completes.push(value); return { cleanRetry: true }; } });
    await press(barPick('Challenge'));
    expect(text()).toContain('task final');
    await click('right');
    expect(completes).toEqual([]);
    expect(text()).toContain(t.gatesFirst);
    expect(hasNext()).toBe(false);
    await click('Go to Fix');
    expect(text()).toContain('task fix-sum [starter fix-sum]');
    await click('right'); await click(t.next);
    expect(text()).toContain('task write-sum [my loop]');
    await click('right'); await click(t.next);
    // Back at the challenge: unchecked again (the blocked right answer was never sent as a pass), so it is checked now.
    expect(text()).toContain('task final [starter final] wrong 0 passed false');
    await click('right');
    expect(completes).toHaveLength(1);
    expect(text()).not.toContain(t.gatesFirst);
    await click(t.next);
    expect(text()).toContain(t.doneTitle);
  });
  it('Relief 11:18: a choice challenge right before the code steps are right in this round is not sent as a pass either', async () => {
    const completes: unknown[] = [];
    const choiceFinal: Lesson = { ...lesson, steps: lesson.steps.map(step => (step.id === 'final' ? { ...lesson.steps[0]!, id: 'final', phase: 'challenge' } : step)) };
    await mount({ lesson: choiceFinal, initialCode: retry('learn1', ['guess']), onCheckStep: async () => ({ correct: true, awarded: 0, tries: 1 }), onComplete: async value => { completes.push(value); return { cleanRetry: true }; } });
    await press(barPick('Challenge'));
    const option = find(element => element.tagName === 'INPUT' && element.parentNode?.textContent === 'a');
    await act(async () => { reactProps(option).onChange?.(); await settle(); });
    await click(t.check);
    expect(completes).toEqual([]);
    expect(text()).toContain(t.gatesFirst);
    expect(text()).toContain('Go to Fix');
    expect(text()).toContain('Go to Write');
  });
  it('Relief 11:18: Practise again, only the coding steps: starts at Fix (focus on its heading), the learn steps carried, done and never checked again', async () => {
    const saves: string[] = []; const asked: string[] = []; const retries: number[] = [];
    const focused: string[] = [];
    const proto = Object.getPrototypeOf(page.body) as { focus: () => void };
    const spy = vi.spyOn(proto, 'focus').mockImplementation(function (this: { tagName: string; textContent: string }) { focused.push(`${this.tagName}:${this.textContent}`); });
    try {
      const initial = { ...right(...all), v: 2, code: { 'write-sum': 'mine' } };
      initial.answers.learn1 = { answer: 'a', correct: true, awarded: 2 };
      await mount({ initialCode: JSON.stringify(initial), initialCompleted: true, onRetry: async () => { retries.push(1); return true; }, onProgress: value => { saves.push(value.code); },
        onCheckStep: async step => { asked.push(step); return { correct: true, awarded: 1, tries: 1 }; } });
      expect(find(element => element.getAttribute('role') === 'group' && element.textContent.startsWith(`${t.again}:`))).toBeTruthy();
      await click(t.againCode);
      expect(retries).toEqual([1]);
      const draft = JSON.parse(saves.at(-1)!);
      expect(draft.at).toBe('fix-sum');
      expect(draft.answers).toEqual({ guess: { answer: 'a', correct: true, awarded: 0 }, learn1: { answer: 'a', correct: true, awarded: 0 } });
      expect(draft.code).toEqual({});
      expect(Object.keys(draft.prev.answers)).toEqual(all);
      expect(text()).toContain('task fix-sum [starter fix-sum] wrong 0 passed false');
      expect(focused.at(-1)).toBe('H2:Fix');
      expect(bars().filter(name => name.endsWith(' (done)'))).toEqual(['Predict (done)', 'Learn (done)']);
      await click(t.stepBack);
      expect(text()).toContain('prompt learn1');
      expect(text()).toContain(t.lookingBack);
      expect(text()).not.toContain('practice points');
      expect(asked).toEqual([]);
      // Write in order after Fix in this round opens on its starter, as in any round.
      await click(t.backToNow); await click('right'); await click(t.next);
      expect(text()).toContain('task write-sum [starter write-sum]');
    } finally { spy.mockRestore(); }
  });
  it('P3-1: a jumped-to Write keeps the last round\'s program in this round\'s draft (not only until the steps before are right); Fix opens on its bug', async () => {
    const saves: string[] = [];
    await mount({ initialCode: retry('learn1', ['guess', 'learn1']), onProgress: value => { saves.push(value.code); } });
    await press(barPick('Write'));
    expect(text()).toContain('task write-sum [my loop]');
    expect(JSON.parse(saves.at(-1)!).code).toEqual({ 'write-sum': 'my loop' });
    await press(barPick('Fix'));
    expect(text()).toContain('task fix-sum [starter fix-sum]');
    await click('right');
    // Every step before Write is right in this round now: Write still opens on the program it was jumped to with.
    await press(barPick('Write'));
    expect(text()).toContain('task write-sum [my loop]');
    expect(JSON.parse(saves.at(-1)!).code).toEqual({ 'write-sum': 'my loop' });
  });
  it('P3-2: Practise again, only the coding steps, never carries a code step of another phase and starts at it', async () => {
    const saves: string[] = [];
    const learnCode: Lesson = { ...lesson, steps: lesson.steps.map(step => (step.id === 'learn1' ? code('learn1', 'learn', 'write') : step)) };
    await mount({ lesson: learnCode, initialCode: JSON.stringify({ ...right(...all), v: 2 }), initialCompleted: true, onRetry: async () => true, onProgress: value => { saves.push(value.code); } });
    await click(t.againCode);
    const draft = JSON.parse(saves.at(-1)!);
    expect(Object.keys(draft.answers)).toEqual(['guess']);
    expect(draft.at).toBe('learn1');
    expect(text()).toContain('task learn1 [starter learn1]');
  });
  it('P3-3: a jump ahead keeps the unchecked pick of the step left behind', async () => {
    await mount({ initialCode: retry('learn1', ['guess']) });
    const option = () => find(element => element.tagName === 'INPUT' && element.parentNode?.textContent === 'a');
    await act(async () => { reactProps(option()).onChange?.(); await settle(); });
    expect(reactProps(option()).checked).toBe(true);
    await press(barPick('Write'));
    expect(text()).toContain('task write-sum');
    await press(barPick('Learn'));
    expect(text()).toContain('prompt learn1');
    expect(reactProps(option()).checked).toBe(true);
  });
  it('Relief 11:18: Welcome back offers Go to Fix / Go to Write for steps passed in this or the last round, never the step on screen (Thai pronoun-free)', () => {
    const html = (initialCode: string, locale: 'en' | 'th' = 'en') => renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale, initialCode }));
    const page1 = html(retry('learn1', ['guess']));
    expect(page1).toContain('Welcome back: you were on Learn');
    expect(page1).toContain('>Go to Fix</button>');
    expect(page1).toContain('>Go to Write</button>');
    const th = html(retry('learn1', ['guess']), 'th');
    expect(th).toContain('>ไปที่ขั้นแก้บั๊ก</button>');
    expect(th).toContain('>ไปที่ขั้นเขียนโปรแกรม</button>');
    // First round on Write with Fix right in this round: Go to Fix only.
    const onWrite = html(JSON.stringify({ ...right('guess', 'learn1', 'fix-sum'), v: 2, at: 'write-sum' }));
    expect(onWrite).toContain('>Go to Fix</button>');
    expect(onWrite).not.toContain('Go to Write');
    // A retry resumed on Write after going straight there opens on Write, not back on Learn.
    expect(html(retry('write-sum', ['guess']))).toContain('>Write</h2>');
    const words = pyCopy.th;
    expect([words.goTo, words.againWhole, words.againCode, words.gatesFirst].join(' ')).not.toMatch(/คุณ|หนู|เธอ|ผม|ฉัน|เรา/);
    expect([words.againWhole, words.againCode]).toEqual(['บทเรียนทั้งหมด', 'เฉพาะขั้นเขียนโค้ด']);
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
  it('a wide fix/write step scrolls the lesson header to the top once per open, again as the page grows, never after the learner scrolls', async () => {
    const w = win as unknown as Record<string, unknown>, g = globalThis as unknown as Record<string, unknown>;
    const scrolls: { top: number; behavior: string }[] = []; const listeners = new Map<string, () => void>(); const grown: (() => void)[] = [];
    const proto = Object.getPrototypeOf(page.body) as { getBoundingClientRect: () => object }, rect = proto.getBoundingClientRect;
    proto.getBoundingClientRect = function (this: { getAttribute(name: string): string | null }) { return { ...rect.call(this), top: this.getAttribute('class') === 'py-header' ? 240 : 0 }; };
    Object.assign(w, { scrollY: 100, scrollTo: (to: { top: number; behavior: string }) => scrolls.push(to), addEventListener: (name: string, run: () => void) => listeners.set(name, run), removeEventListener: (name: string) => listeners.delete(name) });
    g.ResizeObserver = class { constructor(private run: () => void) {} observe(target: { getAttribute(name: string): string | null }) { if (target.getAttribute('class') !== 'py-bar') grown.push(this.run); } disconnect() {} }; // the page, not the bar foot
    wide(true);
    try {
      await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) });
      expect(scrolls).toEqual([{ top: 332, behavior: 'smooth' }]); // 8 px above the step bar
      grown.at(-1)!(); expect(scrolls).toHaveLength(2); // the lazy editor made the page taller: placed again
      listeners.get('wheel')!(); grown.at(-1)!(); expect(scrolls).toHaveLength(2); // the learner scrolled: left alone
      await click('right'); await click(t.next);
      expect(text()).toContain('task write-sum'); expect(scrolls).toHaveLength(3); // the write step opened: once more
      wide(false); await act(async () => root?.unmount()); root = null; resetDom();
      await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) }); expect(scrolls).toHaveLength(3); // narrow: never
    } finally {
      delete win.matchMedia; proto.getBoundingClientRect = rect; delete g.ResizeObserver;
      Object.assign(w, { addEventListener() {}, removeEventListener() {} }); delete w.scrollTo; delete w.scrollY;
    }
  });
  it('the wide-step scroll jumps (behavior auto) with reduced motion, and stops re-placing after a scrollbar drag (a scroll off the way to its target)', async () => {
    const w = win as unknown as Record<string, unknown>, g = globalThis as unknown as Record<string, unknown>;
    const scrolls: { top: number; behavior: string }[] = []; const listeners = new Map<string, () => void>(); const grown: (() => void)[] = [];
    const proto = Object.getPrototypeOf(page.body) as { getBoundingClientRect: () => object }, rect = proto.getBoundingClientRect;
    proto.getBoundingClientRect = function (this: { getAttribute(name: string): string | null }) { return { ...rect.call(this), top: this.getAttribute('class') === 'py-header' ? 240 : 0 }; };
    Object.assign(w, { scrollY: 100, scrollTo: (to: { top: number; behavior: string }) => scrolls.push(to), addEventListener: (name: string, run: () => void) => listeners.set(name, run), removeEventListener: (name: string) => listeners.delete(name) });
    g.ResizeObserver = class { constructor(private run: () => void) {} observe(target: { getAttribute(name: string): string | null }) { if (target.getAttribute('class') !== 'py-bar') grown.push(this.run); } disconnect() {} }; // the page, not the bar foot
    win.matchMedia = (query: string) => ({ matches: query.includes('min-width') || query.includes('prefers-reduced-motion'), addEventListener() {}, removeEventListener() {} });
    try {
      await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) });
      expect(scrolls).toEqual([{ top: 332, behavior: 'auto' }]);
      w.scrollY = 200; listeners.get('scroll')!(); grown.at(-1)!(); expect(scrolls).toHaveLength(2); // on the way to 332: ours
      w.scrollY = 50; listeners.get('scroll')!(); grown.at(-1)!(); expect(scrolls).toHaveLength(2); // dragged above: left alone
    } finally {
      delete win.matchMedia; proto.getBoundingClientRect = rect; delete g.ResizeObserver;
      Object.assign(w, { addEventListener() {}, removeEventListener() {} }); delete w.scrollTo; delete w.scrollY;
    }
  });
  it('Relief P3: the first-visit page tour\'s scrolls, clicks and keys are not the learner\'s; the header is placed once the tour closes', async () => {
    const w = win as unknown as Record<string, unknown>, g = globalThis as unknown as Record<string, unknown>;
    const scrolls: { top: number; behavior: string }[] = []; const listeners = new Map<string, () => void>(); const grown: (() => void)[] = []; const tourDone: (() => void)[] = [];
    const proto = Object.getPrototypeOf(page.body) as { getBoundingClientRect: () => object }, rect = proto.getBoundingClientRect;
    proto.getBoundingClientRect = function (this: { getAttribute(name: string): string | null }) { return { ...rect.call(this), top: this.getAttribute('class') === 'py-header' ? 240 : 0 }; };
    Object.assign(w, { scrollY: 100, scrollTo: (to: { top: number; behavior: string }) => scrolls.push(to), addEventListener: (name: string, run: () => void) => listeners.set(name, run), removeEventListener: (name: string) => listeners.delete(name) });
    g.ResizeObserver = class { constructor(private run: () => void) {} observe(target: { getAttribute(name: string): string | null }) { if (target.getAttribute('class') !== 'py-bar') grown.push(this.run); } disconnect() {} }; // the page, not the bar foot
    g.MutationObserver = class { constructor(run: () => void) { tourDone.push(run); } observe() {} disconnect() {} };
    wide(true);
    const card = page.createElement('section'); card.setAttribute('class', 'page-tour');
    try {
      await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) });
      expect(scrolls).toHaveLength(1);
      page.body.appendChild(card); tourDone.at(-1)!(); // the tour opens, scrolls to its target and takes a click and a key
      w.scrollY = 900; listeners.get('scroll')!(); listeners.get('pointerdown')!(); listeners.get('keydown')!();
      page.body.removeChild(card); tourDone.at(-1)!(); // closed: placed again from where the tour left the page
      expect(scrolls).toEqual([{ top: 332, behavior: 'smooth' }, { top: 1132, behavior: 'smooth' }]);
      listeners.get('wheel')!(); grown.at(-1)!(); expect(scrolls).toHaveLength(2); // the learner's own scroll still wins
    } finally {
      if (card.parentNode) page.body.removeChild(card);
      delete win.matchMedia; proto.getBoundingClientRect = rect; delete g.ResizeObserver; delete g.MutationObserver;
      Object.assign(w, { addEventListener() {}, removeEventListener() {} }); delete w.scrollTo; delete w.scrollY;
    }
  });
  it('H1: in the rail the task text moves into the Task tab (not in .py-top); a Check folds the code intro (seen); the game slot follows Wun', async () => {
    wide(true);
    try {
      const saves: string[] = [];
      const withIntro: Lesson = { ...lesson, steps: lesson.steps.map(step => (step.id === 'fix-sum' ? { ...step, intro: undefined } : step)) };
      await mount({ lesson: withIntro, initialCode: JSON.stringify(right('guess', 'learn1')), onProgress: value => { saves.push(value.code); } });
      const top = () => find(element => element.getAttribute('class') === 'py-top')!;
      const tab = () => find(element => element.getAttribute('class') === 'stub-task-tab')!;
      type Node = { childNodes: unknown[]; tagName?: string; textContent: string | null; getAttribute?: (name: string) => string | null };
      const has = (root: Node, test: (node: Node) => boolean): boolean => (root.childNodes as Node[]).some(child => test(child) || has(child, test));
      expect(tab().textContent).toContain('prompt fix-sum');
      expect(top().textContent).not.toContain('prompt fix-sum');
      expect(text()).toContain('game yes');
      // the action bar (Run, Check, Back, Next) sits over the game
      expect(at('py-bar')).toBeLessThan(at('py-scene'));
      expect(at('py-scene')).toBeLessThan(at('pc-game-slot'));
      expect(at('pc-game-slot')).toBeLessThan(at('py-top'));
      // H1 P3: the intro card and the Welcome back line open the Task tab, not .py-top above the tab strip
      expect(has(tab(), node => node.getAttribute?.('class') === 'py-intro')).toBe(true);
      expect(has(top(), node => node.getAttribute?.('class') === 'py-intro')).toBe(false);
      expect(tab().textContent).toContain('Welcome back');
      expect(top().textContent).not.toContain('Welcome back');
      await click('wrong');
      expect(JSON.parse(saves.at(-1)!).seen).toContain('AT-8');
      expect(find(element => element.getAttribute('class') === 'py-intro')).toBeNull();
      expect(has(tab(), node => node.tagName === 'BUTTON' && node.textContent === t.introAgain)).toBe(true);
      expect(find(element => element.tagName === 'BUTTON' && (element.getAttribute('class') ?? '').includes('py-prompt-more'))).toBeNull();
    } finally { delete win.matchMedia; }
  });
  it('H1: a narrow screen keeps the task text in .py-top (no Task tab) and still hands over the game slot', async () => {
    wide(false);
    try {
      await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) });
      expect(find(element => element.getAttribute('class') === 'py-top')!.textContent).toContain('prompt fix-sum');
      expect(find(element => element.getAttribute('class') === 'stub-task-tab')!.textContent).toBe('');
      expect(text()).toContain('game yes');
    } finally { delete win.matchMedia; }
  });
  // I1: a wide but short screen (CODE_SCENE's min-height fails): the rail is there, the code step keeps flat Wun.
  const short = () => { win.matchMedia = (query: string) => ({ matches: query.includes('min-width') && !query.includes('min-height'), addEventListener() {}, removeEventListener() {} }); };
  const sceneBox = () => find(element => (element.getAttribute('class') ?? '').startsWith('py-scene '))!;
  const flat = () => !!find(element => element.getAttribute('class') === 'py-scene-flat');
  const meadow = () => !!find(element => element.getAttribute('class') === 'stub-meadow');
  it('I1: a code step on a wide, tall screen runs the same 3D meadow as the other steps; it cheers on a right Check', async () => {
    scene.meadow3d = true; wide(true);
    try {
      await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) });
      expect(text()).toContain('task fix-sum');
      expect(meadow()).toBe(true);
      expect(flat()).toBe(true);
      await act(async () => { scene.meadowReady!(); await settle(); });
      expect(sceneBox().getAttribute('data-three')).toBe('true');
      expect(flat()).toBe(false);
      await click('right');
      expect(sceneBox().getAttribute('data-beat')).toBe('react');
      expect(sceneBox().getAttribute('data-cheer')).toBe('1');
    } finally { delete win.matchMedia; delete scene.meadow3d; }
  });
  it('I1: flat Wun on a code step with reduced motion (no 3D), on a short wide screen and on a phone', async () => {
    for (const setup of [() => wide(true), () => { scene.meadow3d = true; short(); }, () => { scene.meadow3d = true; wide(false); }]) {
      setup();
      try {
        await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) });
        expect(text()).toContain('task fix-sum');
        expect(meadow()).toBe(false);
        expect(flat()).toBe(true);
      } finally { delete win.matchMedia; delete scene.meadow3d; await act(async () => root?.unmount()); root = null; resetDom(); }
    }
  });
  it('I1 review P2: data-want3d (the tall panel in pysteps.css) only when 3D can run: absent with reduced motion, dropped when the view fails', async () => {
    wide(true);
    try {
      await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) });
      expect(sceneBox().getAttribute('data-want3d')).toBeNull();
    } finally { delete win.matchMedia; await act(async () => root?.unmount()); root = null; resetDom(); }
    scene.meadow3d = true; wide(true);
    try {
      await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) });
      expect(sceneBox().getAttribute('data-want3d')).toBe('true');
      await act(async () => { scene.meadowFail!(); await settle(); });
      expect(sceneBox().getAttribute('data-want3d')).toBeNull();
      expect(meadow()).toBe(false);
      expect(flat()).toBe(true);
    } finally { delete win.matchMedia; delete scene.meadow3d; }
  });
  it('I1 review P3: a visit that opens on a code step measures the room again on a choice step, which gets its 3D when wide enough', async () => {
    const proto = Object.getPrototypeOf(page.body) as object;
    let width = 340; // the rail's scene on the code step
    Object.defineProperty(proto, 'clientWidth', { configurable: true, get: () => width });
    scene.meadow3d = true; wide(true);
    try {
      await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) });
      expect(text()).toContain('task fix-sum');
      expect(sceneBox().getAttribute('data-roomy')).toBeNull();
      width = 900; // the choice step's scene, full column
      await click(t.stepBack);
      expect(text()).toContain('prompt learn1');
      expect(sceneBox().getAttribute('data-roomy')).toBe('true');
      expect(meadow()).toBe(true);
    } finally { delete win.matchMedia; delete scene.meadow3d; Reflect.deleteProperty(proto, 'clientWidth'); }
  });
  it('the Owner 20 Oct P1: the editor replay drives the cast: data-actor-beat and flat Wun follow each reported step', async () => {
    const replay = globalThis as { replayAt?: number };
    try {
      await mount({ initialCode: JSON.stringify(right('guess', 'learn1')) });
      expect(text()).toContain('task fix-sum');
      expect(sceneBox().getAttribute('data-actor-beat')).toBe('idle');
      const cast = () => find(element => element.getAttribute('class') === 'flat-cast' && (element.parentNode as typeof element | null)?.getAttribute('class') === 'py-scene-flat')!;
      const seen: string[] = [];
      for (const at of [1, 2, 3]) {
        replay.replayAt = at; await click('replay step');
        seen.push(`${sceneBox().getAttribute('data-actor-beat')} ${cast().getAttribute('data-pose')} ${cast().getAttribute('data-alt')}`);
      }
      expect(seen).toEqual(['var:n@0 watch true', 'var:n@0 watch null', 'print speak true']);
    } finally { delete replay.replayAt; }
  });
  it('F1 review P3: back from a short-screen code step to a choice step shows flat Wun until the meadow is ready again (no blank scene)', async () => {
    const proto = Object.getPrototypeOf(page.body) as object;
    Object.defineProperty(proto, 'clientWidth', { configurable: true, get: () => 1400 });
    scene.meadow3d = true; short();
    try {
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
  // Owner 31 Oct 19:27 (Relief: a 1037 x 112 strip with flat Wun at 1920 x 1080): a Blockly code step is no longer kept flat.
  const blockly: Lesson = { ...lesson, language: 'blockly' };
  it('Owner 31 Oct 19:27: a Blockly code step on a wide, tall screen runs the 3D meadow with Wun and cheers on a right Check', async () => {
    scene.meadow3d = true; wide(true);
    try {
      await mount({ lesson: blockly, initialCode: JSON.stringify(right('guess', 'learn1')) });
      expect(text()).toContain('task fix-sum');
      expect(find(element => element.hasAttribute('data-blocks'))!.getAttribute('data-blocks')).toBe('blockly');
      expect(meadow()).toBe(true);
      expect(flat()).toBe(true);
      await act(async () => { scene.meadowReady!(); await settle(); });
      expect(sceneBox().getAttribute('data-three')).toBe('true');
      expect(flat()).toBe(false);
      await click('right');
      expect(sceneBox().getAttribute('data-beat')).toBe('react');
      expect(sceneBox().getAttribute('data-cheer')).toBe('1');
      // If 3D fails, the flat cast comes back.
      await act(async () => { scene.meadowFail!(); await settle(); });
      expect(meadow()).toBe(false);
      expect(flat()).toBe(true);
    } finally { delete win.matchMedia; delete scene.meadow3d; }
  });
  it('Owner 31 Oct 19:27: flat Wun on a Blockly code step with reduced motion or Lite (no 3D), on a short wide screen and on a phone; a Scratch code step keeps it', async () => {
    const setups: [Lesson, () => void][] = [
      [blockly, () => wide(true)], [blockly, () => { scene.meadow3d = true; short(); }], [blockly, () => { scene.meadow3d = true; wide(false); }],
      [{ ...lesson, language: 'scratch' }, () => { scene.meadow3d = true; wide(true); }],
    ];
    for (const [shown, setup] of setups) {
      setup();
      try {
        await mount({ lesson: shown, initialCode: JSON.stringify(right('guess', 'learn1')) });
        expect(text()).toContain('task fix-sum');
        expect(meadow()).toBe(false);
        expect(flat()).toBe(true);
      } finally { delete win.matchMedia; delete scene.meadow3d; await act(async () => root?.unmount()); root = null; resetDom(); }
    }
  });
  it('Owner 31 Oct 19:27 CSS: from CODE_SCENE the Blockly meadow row is max(300px,45%) while the meadow is in; the 112 px badge stays otherwise; the phone strip is 80 px', () => {
    const css = readFileSync(new URL('./lesson-rework.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
    const player = 'html[data-lesson-layout=rework] .py-player[data-blocks=blockly][data-kind=code]:not([data-done])';
    expect(css).toContain(`@media (min-width:1024px) and (min-height:761px){\n  ${player}:has(>.py-scene>.meadow-field):not(#rw){grid-template-rows:auto auto max(300px,45%) minmax(0,1fr) auto}`);
    expect(css).toContain(`${player}:not(#rw){grid-template-rows:auto auto 112px minmax(0,1fr) auto;`);
    expect(css).toContain(`${player}>.py-scene:not(#rw){height:80px;padding:0}`);
    // The same gate as the player's CODE_SCENE.
    expect(readFileSync(new URL('./PyStepsPlayer.tsx', import.meta.url), 'utf8')).toContain("export const CODE_SCENE = '(min-width: 1024px) and (min-height: 761px)';");
  });
  it('REVISE F1 (Relief 31 Oct 20:51) CSS: on a phone Blockly code step the 80 px strip has no padding, so Wun is 40 px over a 6 px foot and the printed line stays whole', () => {
    const css = readFileSync(new URL('./lesson-rework.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
    const player = 'html[data-lesson-layout=rework] .py-player[data-blocks=blockly][data-kind=code]:not([data-done])';
    // Each rule sits inside a phone block (the last @media before it is the phone one, and no block closes in between).
    const onPhone = (rule: string) => {
      const at = css.indexOf(rule);
      expect(at).toBeGreaterThan(-1);
      const open = css.lastIndexOf('@media', at);
      expect(css.slice(open, at).startsWith('@media (max-width:599px){\n')).toBe(true);
      expect(css.slice(open, at)).not.toContain('\n}');
    };
    const cast = `${player}>.py-scene>.py-scene-flat`;
    // trace.css gives every .trace-game-scene 34 px on top; the phone strip drops it (the cast had 39 of the 80 px).
    expect(readFileSync(new URL('./trace.css', import.meta.url), 'utf8')).toContain('.trace-game-scene{display:grid;grid-template-columns:repeat(var(--trace-slots),minmax(0,1fr));gap:4px;align-items:end;min-height:150px;padding:34px 4px 6px;');
    onPhone(`${player}>.py-scene:not(#rw){height:80px;padding:0}`);
    onPhone(`${cast} .flat-cast:not(#rw){padding:4px 12px 6px}`);
    onPhone(`${cast} .flat-wun:not(#rw){height:40px}`);
    onPhone(`${cast} .flat-say:not(#rw){padding:4px 10px}`);
    onPhone(`${cast} .flat-cast[data-alt][data-pose=speak] .flat-say:not(#rw){rotate:8deg;transform-origin:0 100%}`);
    // The arithmetic: 79 px inside the 1 px seam; Wun 40 px + the 6 px foot; the line (15 px x 1.25 + 8 + 4 = 30.75 px) starts
    // at 84% of Wun and the speak pose scales Wun 1.06 from the feet, so its top is 6 + 1.06 x (33.6 + 30.75) = 74.2 px < 79.
    expect(6 + 1.06 * (0.84 * 40 + 15 * 1.25 + 8 + 4)).toBeLessThan(79);
    // Scoped: flatCast.css itself keeps its sizes, so no other step moves.
    const flat = readFileSync(new URL('./components/flatCast.css', import.meta.url), 'utf8');
    expect(flat).toContain('.flat-wun{position:relative;flex:none;height:min(124px,58%);aspect-ratio:1;transform-origin:50% 100%}');
    expect(flat).toContain('.flat-cast{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;gap:5%;padding:8px 12px 10px;pointer-events:none}');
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

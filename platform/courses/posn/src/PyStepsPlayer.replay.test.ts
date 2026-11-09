// Synthetic interaction contracts only. No browser, DB, private keys or real lesson option notes.
import { document as page, find, reactProps, removeDom, resetDom, settle, type PageElement } from './scratch-dom.test-helper.ts';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PyStepsLesson, PyStep } from './pysteps/types.ts';
import type { IslandReplay } from './pysteps/HkicoStage.tsx';
import type { PyStepsPlayerProps } from './PyStepsPlayer.tsx';

vi.mock('./pysteps/lessons.ts', async () => {
  const { program, num } = await import('./blocks/samples.ts');
  const { runProgram } = await vi.importActual<typeof import('./blocks/program.ts')>('./blocks/program.ts');
  const blocks = program([], { type: 'sprite_change_x', inputs: { DX: num(13) } }, { type: 'sprite_change_y', inputs: { DY: num(-8) } });
  const code = 'change x by 13\nchange y by -8\n';
  return {
    pyPrograms: {
      'hkico-sc1-l1': { guess: { code, blocks }, learn: { code, blocks }, final: { code, blocks } },
      'synthetic-python': { guess: { code: 'print(13)\n' }, learn: { code: 'print(13)\n' }, final: { code: 'print(13)\n' } },
      'other-python': { guess: { code: 'print(13)\n' }, learn: { code: 'print(13)\n' }, final: { code: 'print(13)\n' } },
      // C4: a registered Blockly lesson (the block view is a stub here; its runner lines are the board).
      'hkico-bl1-l1': { guess: { code: 'print(13)\n' }, learn: { code: 'print(13)\n' }, final: { code: 'print(13)\n' } },
      // C5: registered HKICO Python lessons (synthetic programs; the line runner is the board).
      'hkico-py1-l1': { guess: { code: 'print(13)\n' }, learn: { code: 'print(13)\n' }, final: { code: 'print(13)\n' } },
      'hkico-py2-final': { guess: { code: 'print(13)\n' }, learn: { code: 'print(13)\n' }, final: { code: 'print(13)\n' } },
    },
    pyRunners: {
      'hkico-sc1-l1': { learn: runProgram(JSON.stringify(blocks), '', 'scratch', true).steps },
      'hkico-bl1-l1': { learn: [{ line: 1, vars: {}, out: '' }, { line: 0, vars: {}, out: '13\n' }] },
      'hkico-py1-l1': { learn: [{ line: 1, vars: {}, out: '' }, { line: 0, vars: {}, out: '13\n' }] },
    },
  };
});
vi.mock('./pysteps/HkicoStage.tsx', async () => {
  const { createElement } = await import('react');
  return { HkicoStage: (props: { replay?: IslandReplay }) => createElement('div', { 'data-testid': 'island-contract', ...props }) };
});
vi.mock('./blocks/BlockView.tsx', async () => {
  const { createElement } = await import('react');
  return { BlockView: () => createElement('div', { 'data-testid': 'blocks' }) };
});
vi.mock('./blocks/program.ts', async importOriginal => {
  const actual = await importOriginal<typeof import('./blocks/program.ts')>();
  return { ...actual, runProgram: vi.fn(actual.runProgram) };
});
vi.mock('./pycode/runtime/client.ts', () => ({ runPython: vi.fn() }));
// C2: the block editors are a stub that keeps the props it was given (the editors are tested in blocks/engine.test.ts).
const codeTask = globalThis as { codeTaskProps?: Record<string, unknown> };
vi.mock('./blocks/engine.tsx', async () => {
  const { createElement } = await import('react');
  const stub = (props: Record<string, unknown>) => { (globalThis as { codeTaskProps?: unknown }).codeTaskProps = props; return createElement('div', { 'data-testid': 'code-task' }, `task ${String(props.stepId)}`); };
  return { BlocklyCodeTask: stub, ScratchCodeTask: stub };
});
vi.mock('./components/scenes/islandGate.ts', async importOriginal => ({ ...(await importOriginal<object>()), island3d: () => false }));
vi.mock('./lessonLayout.ts', async importOriginal => ({ ...(await importOriginal<object>()), useLessonLayout: () => 'revise' }));
vi.mock('./components/scenes/SlimeScene.tsx', async importOriginal => {
  const { createElement } = await import('react');
  return { ...(await importOriginal<object>()), Meadow3DView: () => createElement('i') };
});
const { PyStepsPlayer } = await import('./PyStepsPlayer.tsx');
const { runProgram } = await import('./blocks/program.ts');
const { runPython } = await import('./pycode/runtime/client.ts');
const actual = await vi.importActual<typeof import('./blocks/program.ts')>('./blocks/program.ts');
const { islandCopy, hkicoIsland } = await import('./pysteps/islands-hkico.ts');
const { pyCopy } = await import('./pysteps/copy.ts');
const copy = (text: string) => ({ en: text, th: `ทดสอบ ${text}` });
const choice = (id: string, phase: PyStep['phase']): PyStep => ({
  id, phase, program: id, points: 1, prompt: copy(`Choose ${id}`),
  ask: { kind: 'choice', mode: 'output', options: ['alpha', 'beta'].map(id => ({ id, text: copy(id), note: copy('Synthetic feedback') })) },
});
const lesson: PyStepsLesson = {
  format: 'py-steps', id: 'hkico-sc1-l1', module: 'synthetic', order: 1, time: 1, language: 'scratch',
  title: copy('Synthetic replay'), story: copy('Follow a synthetic route'),
  steps: [choice('guess', 'predict'), { ...choice('learn', 'learn'), runner: 'learn' }, choice('final', 'challenge')],
  hints: [copy('First hint'), copy('Second hint')], recap: copy('Recap'), notePrompt: copy('Note'),
  trap: { line: null, code: '', trap: copy('Synthetic trap'), rule: copy('Synthetic rule'), habit: null },
};
const yes = { answer: 'alpha', correct: true, awarded: 0 };
const draft = (answers: Record<string, object>, at?: string) => JSON.stringify({ v: 1, answers, ...(at ? { at } : {}) });
const pythonLesson: PyStepsLesson = { ...lesson, id: 'synthetic-python', language: 'python', steps: lesson.steps.map(({ runner: _runner, ...step }) => step) };
const pythonResult = { kind: 'ok' as const, out: '13\n', error: null, line: null, timedOut: false, truncated: false,
  steps: [{ line: 1, vars: {}, out: '' }, { line: 0, vars: {}, out: '13\n' }] };
const deferred = <T,>() => { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done; }); return { promise, resolve }; };
let root: Root | undefined;
let props: PyStepsPlayerProps;
const mount = async (extra: Partial<PyStepsPlayerProps> = {}) => {
  props = { lesson, locale: 'en', ...extra };
  root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(PyStepsPlayer, props)); await settle(); });
  await act(async () => { await settle(); });
};
const button = (label: string) => find(el => el.tagName === 'BUTTON' && el.textContent === label);
const invoke = async (element: PageElement | null) => {
  expect(element).not.toBeNull();
  await act(async () => { reactProps(element).onClick?.({ preventDefault() {} }); await settle(); });
};
const click = (label: string) => invoke(button(label));
const nav = () => invoke(find(el => el.getAttribute('data-testid') === 'hkico-next-task'));
const previous = () => invoke(find(el => el.getAttribute('class')?.includes('py-tasknav-prev') ?? false));
const replay = () => reactProps(find(el => el.getAttribute('data-testid') === 'island-contract')).replay as IslandReplay | undefined;
const select = async () => {
  await act(async () => { reactProps(find(el => el.tagName === 'INPUT' && reactProps(el).type === 'radio')).onChange(); await settle(); });
};
const runnerExists = () => !!find(el => el.getAttribute('class') === 'py-runner');
const runnerButton = (label: string, other: string) => find(el => el.tagName === 'BUTTON' && el.textContent === label && el.parentElement?.textContent.includes(other) === true);
const runnerBack = () => invoke(runnerButton(pyCopy.en.back, pyCopy.en.forward));
// The mounted runner's own line, read from its Back/Next ends (the synthetic route has three lines).
const runnerLine = () => runnerButton(pyCopy.en.back, pyCopy.en.forward)?.getAttribute('aria-disabled') === 'true' ? 0
  : runnerButton(pyCopy.en.forward, pyCopy.en.back)?.getAttribute('aria-disabled') === 'true' ? 2 : 1;
beforeEach(() => {
  vi.mocked(runProgram).mockReset().mockImplementation(actual.runProgram);
  vi.mocked(runPython).mockReset().mockResolvedValue(pythonResult);
  Object.assign(window, { matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) });
});
afterEach(async () => { await act(async () => root?.unmount()); root = undefined; resetDom(); Reflect.deleteProperty(window, 'matchMedia'); });
afterAll(removeDom);

describe('replay permission and one playback clock', () => {
  it.each(['en', 'th'] as const)('does not execute a prediction before Check (%s)', async locale => {
    const check = vi.fn().mockResolvedValue({ correct: true, awarded: 0, tries: 1 });
    const onComplete = vi.fn();
    await mount({ locale, onCheckStep: check, onComplete });
    expect(button(pyCopy[locale].seeItRun)).toBeNull();
    expect(replay()).toBeUndefined();
    await select();
    expect(replay()).toBeUndefined();
    expect(runProgram).not.toHaveBeenCalled();
    await click(pyCopy[locale].check);
    expect(check).toHaveBeenCalledWith('guess', 'alpha');
    expect(button(pyCopy[locale].seeItRun)).not.toBeNull();
    expect(replay()).toBeUndefined();
    await click(pyCopy[locale].seeItRun);
    expect(runProgram).toHaveBeenCalledTimes(1);
    expect(replay()?.at).toBe(0);
    const executed = vi.mocked(runProgram).mock.results[0].value;
    expect(replay()?.result).toBe(executed);
    expect(replay()?.steps).toBe(executed.steps);
    expect(check).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();
  });
  it('lets public Learn run before Check, requires the end for Check, and follows manual rewind', async () => {
    const check = vi.fn().mockResolvedValue({ correct: true, awarded: 1, tries: 1 });
    await mount({ initialCode: draft({ guess: yes }), onCheckStep: check });
    expect(replay()?.at).toBe(0);
    await select(); await click(pyCopy.en.check);
    expect(check).not.toHaveBeenCalled();
    await click(pyCopy.en.forward);
    expect(replay()?.at).toBe(1);
    await click(pyCopy.en.runAll);
    expect(replay()?.at).toBe(2);
    await runnerBack(); await runnerBack();
    expect(replay()?.at).toBe(0);
    await click(pyCopy.en.runAll); await click(pyCopy.en.check);
    expect(check).toHaveBeenCalledWith('learn', 'alpha');
    await nav();
    expect(replay()).toBeUndefined();
    expect(button(pyCopy.en.seeItRun)).toBeNull();
  });
  it('starts a past public runner at the end, rewinds to zero and resets on revisiting', async () => {
    await mount({ initialCode: draft({ guess: yes, learn: yes }) });
    await previous();
    expect(replay()?.at).toBe(2);
    await runnerBack(); await runnerBack();
    expect(replay()?.at).toBe(0);
    await nav(); await previous();
    expect(replay()?.at).toBe(2);
  });
  it('keeps the stage on the runner line through Answer again and See my last round (Relief 18:57 #1)', async () => {
    const answers = { guess: yes, learn: yes };
    await mount({ initialCode: JSON.stringify({ v: 1, answers, prev: { finishedAt: 1, answers, code: {} } }) });
    await previous();
    expect(replay()?.at).toBe(2); expect(runnerLine()).toBe(2);
    await runnerBack();
    expect(replay()?.at).toBe(1); expect(runnerLine()).toBe(1);
    await click(pyCopy.en.answerAgain);
    expect(runnerLine()).toBe(1); expect(replay()?.at).toBe(1);
    await runnerBack();
    expect(runnerLine()).toBe(0); expect(replay()?.at).toBe(0);
    await click(pyCopy.en.seePrev);
    expect(runnerLine()).toBe(replay()?.at);
    await click(pyCopy.en.seePrev);
    expect(runnerLine()).toBe(replay()?.at);
    await click(pyCopy.en.forward);
    expect(runnerLine()).toBe(replay()?.at);
  });
  it('allows shown answers without claiming a pass', async () => {
    const teaching = { ...lesson, steps: [choice('learn', 'learn'), choice('final', 'challenge')] };
    const check = vi.fn(); const onComplete = vi.fn();
    await mount({ lesson: teaching, initialCode: draft({ learn: { answer: '', correct: false, awarded: 0, shown: true, marked: 'alpha' } }), onCheckStep: check, onComplete });
    await click(pyCopy.en.seeItRun);
    expect(replay()).toBeDefined();
    expect(check).not.toHaveBeenCalled(); expect(onComplete).not.toHaveBeenCalled();
  });
  it('hides a seen prediction on Answer again and rejects its stale button handler', async () => {
    await mount({ initialCode: draft({ guess: yes }) });
    await previous();
    const stale = reactProps(button(pyCopy.en.seeItRun)).onClick;
    await click(pyCopy.en.seeItRun);
    expect(replay()).toBeDefined();
    await click(pyCopy.en.answerAgain);
    expect(replay()).toBeUndefined();
    expect(button(pyCopy.en.seeItRun)).toBeNull();
    await act(async () => { stale(); await settle(); });
    expect(runProgram).toHaveBeenCalledTimes(1);
    await nav(); await previous();
    expect(replay()).toBeUndefined();
    await click(pyCopy.en.seeItRun);
    expect(replay()?.at).toBe(0);
  });
  it('shows localized recovery after a failed run and allows retry', async () => {
    await mount({ initialCode: draft({ guess: yes }), locale: 'th' });
    await previous();
    vi.mocked(runProgram).mockImplementationOnce(() => { throw new Error('synthetic'); });
    await click(pyCopy.th.seeItRun);
    expect(replay()).toBeUndefined();
    expect(page.body.textContent).toContain(islandCopy.th.replayFailed);
    await click(pyCopy.th.seeItRun);
    expect(replay()).toBeDefined();
    expect(page.body.textContent).not.toContain(islandCopy.th.replayFailed);
  });
});

describe('C2 code-step continuity (presentation only)', () => {
  const codeStep = (id: string, mode: 'fix' | 'write'): PyStep => ({ id, phase: mode, points: 2, prompt: copy(`Code ${id}`),
    ask: { kind: 'code', mode, starter: `starter ${id}`, visibleCases: [{ id: 'case-1', input: [] }], skeleton: `plan ${id} ___` } });
  const codeLesson: PyStepsLesson = { ...lesson, steps: [codeStep('fix', 'fix'), codeStep('write', 'write'), choice('final', 'challenge')] };
  const island = () => find(el => el.getAttribute('class') === 'hkico-island hkico-island-code');
  const sc1 = hkicoIsland('hkico-sc1-l1')!;
  beforeEach(() => { delete codeTask.codeTaskProps; });
  it.each(['en', 'th'] as const)('names the island and its fix then write story above the code task (%s)', async locale => {
    await mount({ lesson: codeLesson, locale });
    const heading = find(el => el.tagName === 'H3' && el.parentElement === island());
    expect(heading?.textContent).toBe(sc1.title[locale]);
    expect(island()?.getAttribute('aria-labelledby')).toBe(heading?.getAttribute('id'));
    expect(island()?.textContent).toContain(sc1.code!.fix[locale]);
    expect(island()?.textContent).not.toContain(sc1.code!.write[locale]);
    // The island never reaches the task: the same step, starter and props as before C2, and no island stage on a code step.
    expect(codeTask.codeTaskProps?.stepId).toBe('fix');
    expect(codeTask.codeTaskProps?.code).toBe('starter fix');
    expect(Object.keys(codeTask.codeTaskProps ?? {}).some(key => /island|mission/i.test(key))).toBe(false);
    expect(find(el => el.getAttribute('data-testid') === 'island-contract')).toBeNull();
    await act(async () => { root?.unmount(); await settle(); }); root = undefined; resetDom();
    await mount({ lesson: codeLesson, locale, initialCode: draft({ fix: yes }) });
    expect(codeTask.codeTaskProps?.stepId).toBe('write');
    expect(island()?.textContent).toContain(sc1.code!.write[locale]);
    expect(island()?.textContent).not.toContain(sc1.code!.fix[locale]);
  });
  it('keeps the name but not the call to act on a finished step looked back at', async () => {
    await mount({ lesson: codeLesson, initialCode: draft({ fix: yes, write: yes }) });
    await previous();
    expect(codeTask.codeTaskProps?.stepId).toBe('write');
    expect(island()?.textContent).toContain(sc1.title.en);
    expect(island()?.textContent).not.toContain(sc1.code!.write.en);
  });
  it.each([
    ['a Python lesson', { ...codeLesson, id: 'synthetic-python', language: 'python' as const }],
    ['an unregistered Scratch lesson', { ...codeLesson, id: 'hkico-sc1-l5' }],
  ])('adds nothing to %s', async (_name, other) => {
    await mount({ lesson: other });
    expect(island()).toBeNull();
    expect(page.body.textContent).not.toContain(sc1.title.en);
  });
  it.each(['hkico-sc1-l2', 'hkico-sc1-l3', 'hkico-sc1-l4'])('gives %s its own island name and story on its code steps (C3)', async id => {
    const own = hkicoIsland(id)!;
    await mount({ lesson: { ...codeLesson, id }, locale: 'th' });
    expect(island()?.getAttribute('data-mechanic')).toBe(own.mechanic);
    expect(island()?.textContent).toContain(own.title.th);
    expect(island()?.textContent).toContain(own.code!.fix.th);
    expect(island()?.textContent).not.toContain(sc1.title.th);
    expect(codeTask.codeTaskProps?.stepId).toBe('fix');
  });
});

// A board island's code step; its phase can differ from its mode (a Challenge that writes a program).
const boardCodeStep = (id: string, mode: 'fix' | 'write', phase: PyStep['phase'] = mode): PyStep => ({ id, phase, points: 2, prompt: copy(`Code ${id}`),
  ask: { kind: 'code', mode, starter: `starter ${id}`, visibleCases: [{ id: 'case-1', input: [] }], skeleton: `plan ${id} ___` } });

describe('C4 Blockly board card (presentation only)', () => {
  const blocklyLesson: PyStepsLesson = { ...lesson, id: 'hkico-bl1-l1', language: 'blockly' };
  const bl1 = hkicoIsland('hkico-bl1-l1')!;
  const card = () => find(el => /^hkico-island hkico-island-(card|code)$/.test(el.getAttribute('class') ?? ''));
  const heading = () => find(el => el.tagName === 'H3' && el.parentElement === card());
  const line = () => find(el => el.tagName === 'P' && el.parentElement === card())?.textContent ?? null;
  beforeEach(() => { delete codeTask.codeTaskProps; });
  it.each(['en', 'th'] as const)('names the board on a prediction: locked before Check, the mission once the run opens, no stage (%s)', async locale => {
    const check = vi.fn().mockResolvedValue({ correct: true, awarded: 0, tries: 1 });
    await mount({ lesson: blocklyLesson, locale, onCheckStep: check });
    expect(card()?.getAttribute('class')).toBe('hkico-island hkico-island-card');
    expect(card()?.getAttribute('data-mechanic')).toBe('board');
    expect(heading()?.textContent).toBe(bl1.title[locale]);
    expect(card()?.getAttribute('aria-labelledby')).toBe(heading()?.getAttribute('id'));
    expect(line()).toBe(bl1.locked[locale]);
    await select();
    expect(line()).toBe(bl1.locked[locale]);
    await click(pyCopy[locale].check);
    expect(check).toHaveBeenCalledWith('guess', 'alpha');
    expect(line()).toBe(bl1.mission[locale]);
    await click(pyCopy[locale].seeItRun);
    expect(runPython).toHaveBeenCalledTimes(1);
    expect(line()).toBe(bl1.mission[locale]);
    // No stage for a board island: the lesson's own runner is the board.
    expect(find(el => el.getAttribute('data-testid') === 'island-contract')).toBeNull();
    expect(runnerExists()).toBe(true);
  });
  it('reads the board on the Learn runner step and keeps the name only when looked back at', async () => {
    await mount({ lesson: blocklyLesson, initialCode: draft({ guess: yes }) });
    expect(runnerExists()).toBe(true);
    expect(line()).toBe(bl1.learn.en);
    expect(find(el => el.getAttribute('data-testid') === 'island-contract')).toBeNull();
    await act(async () => { root?.unmount(); await settle(); }); root = undefined; resetDom();
    await mount({ lesson: blocklyLesson, initialCode: draft({ guess: yes, learn: yes }) });
    await previous();
    expect(heading()?.textContent).toBe(bl1.title.en);
    expect(line()).toBeNull();
    await previous();
    expect(heading()?.textContent).toBe(bl1.title.en);
    expect(line()).toBeNull();
  });
  it.each(['en', 'th'] as const)('gives the fix then write story on its code steps without reaching the task (%s)', async locale => {
    const steps = [boardCodeStep('fix', 'fix'), boardCodeStep('write', 'write'), choice('final', 'challenge')];
    await mount({ lesson: { ...blocklyLesson, steps }, locale });
    expect(card()?.getAttribute('class')).toBe('hkico-island hkico-island-code');
    expect(line()).toBe(bl1.code!.fix[locale]);
    expect(codeTask.codeTaskProps?.stepId).toBe('fix');
    expect(codeTask.codeTaskProps?.code).toBe('starter fix');
    expect(Object.keys(codeTask.codeTaskProps ?? {}).some(key => /island|mission|board/i.test(key))).toBe(false);
    // C4 fix (Relief 20:06 C4-5): the Write step gets the write line, not the fix line.
    await act(async () => { root?.unmount(); await settle(); }); root = undefined; resetDom();
    await mount({ lesson: { ...blocklyLesson, steps }, locale, initialCode: draft({ fix: yes }) });
    expect(codeTask.codeTaskProps?.stepId).toBe('write');
    expect(line()).toBe(bl1.code!.write[locale]);
  });
  // C4 fix (Relief 20:06 C4-2): a Challenge that writes a program is its own task, so it never shows the Write step's line.
  // T3 (Relief 20:29): both languages.
  it.each([
    ['hkico-bl1-l4', 'blockly', 'en'],
    ['hkico-bl1-l4', 'blockly', 'th'],
    ['hkico-sc1-l4', 'scratch', 'en'],
    ['hkico-sc1-l4', 'scratch', 'th'],
  ] as const)('keeps only the island name on the %s code Challenge, not the Write line (%s, %s)', async (id, language, locale) => {
    const own = hkicoIsland(id)!;
    const steps = [boardCodeStep('fix', 'fix'), boardCodeStep('write', 'write'), boardCodeStep('final', 'write', 'challenge')];
    await mount({ lesson: { ...blocklyLesson, id, language, steps }, locale, initialCode: draft({ fix: yes, write: yes }) });
    expect(codeTask.codeTaskProps?.stepId).toBe('final');
    expect(card()?.getAttribute('class')).toBe('hkico-island hkico-island-code');
    expect(heading()?.textContent).toBe(own.title[locale]);
    expect(line()).toBeNull();
    expect(page.body.textContent).not.toContain(own.code!.write[locale]);
    expect(page.body.textContent).not.toContain(own.code!.fix[locale]);
  });
  it.each([
    ['a Python choice step', pythonLesson],
    ['a registered Scratch choice step (its stage carries the island)', lesson],
    ['an unregistered Blockly lesson', { ...blocklyLesson, id: 'hkico-bl1-l5' }],
  ])('adds no card to %s', async (_name, other) => {
    await mount({ lesson: other });
    expect(card()).toBeNull();
    expect(page.body.textContent).not.toContain(bl1.title.en);
  });
});

describe('C5 HKICO Python board card (presentation only)', () => {
  const pyLesson: PyStepsLesson = { ...lesson, id: 'hkico-py1-l1', language: 'python' };
  const py1 = hkicoIsland('hkico-py1-l1')!;
  const card = () => find(el => /^hkico-island hkico-island-(card|code)$/.test(el.getAttribute('class') ?? ''));
  const heading = () => find(el => el.tagName === 'H3' && el.parentElement === card());
  const line = () => find(el => el.tagName === 'P' && el.parentElement === card())?.textContent ?? null;
  it.each(['en', 'th'] as const)('names the Beacon on a prediction: locked before Check, the mission once the run opens, no stage (%s)', async locale => {
    const check = vi.fn().mockResolvedValue({ correct: true, awarded: 0, tries: 1 });
    await mount({ lesson: pyLesson, locale, onCheckStep: check });
    expect(card()?.getAttribute('class')).toBe('hkico-island hkico-island-card');
    expect(card()?.getAttribute('data-mechanic')).toBe('board');
    expect(heading()?.textContent).toBe(py1.title[locale]);
    expect(card()?.getAttribute('aria-labelledby')).toBe(heading()?.getAttribute('id'));
    expect(line()).toBe(py1.locked[locale]);
    await select();
    expect(line()).toBe(py1.locked[locale]);
    await click(pyCopy[locale].check);
    expect(check).toHaveBeenCalledWith('guess', 'alpha');
    expect(line()).toBe(py1.mission[locale]);
    await click(pyCopy[locale].seeItRun);
    // The Python runtime runs as before (not the block runtime), and no island stage is drawn.
    expect(runPython).toHaveBeenCalledTimes(1);
    expect(runProgram).not.toHaveBeenCalled();
    expect(line()).toBe(py1.mission[locale]);
    expect(find(el => el.getAttribute('data-testid') === 'island-contract')).toBeNull();
  });
  it('reads the board on the Learn line runner and keeps the name only when looked back at', async () => {
    await mount({ lesson: pyLesson, initialCode: draft({ guess: yes }) });
    expect(runnerExists()).toBe(true);
    expect(line()).toBe(py1.learn.en);
    expect(find(el => el.getAttribute('data-testid') === 'island-contract')).toBeNull();
    await act(async () => { root?.unmount(); await settle(); }); root = undefined; resetDom();
    await mount({ lesson: pyLesson, initialCode: draft({ guess: yes, learn: yes }) });
    await previous();
    expect(heading()?.textContent).toBe(py1.title.en);
    expect(line()).toBeNull();
  });
  // T3 (Relief 20:29): a Python lesson's code steps get their own fix then write lines, like Blockly's.
  it.each(['en', 'th'] as const)('gives py1-l1 its fix then write story on its code steps (%s)', async locale => {
    const steps = [boardCodeStep('fix', 'fix'), boardCodeStep('write', 'write'), choice('final', 'challenge')];
    await mount({ lesson: { ...pyLesson, steps }, locale });
    expect(card()?.getAttribute('class')).toBe('hkico-island hkico-island-code');
    expect(heading()?.textContent).toBe(py1.title[locale]);
    expect(line()).toBe(py1.code!.fix[locale]);
    await act(async () => { root?.unmount(); await settle(); }); root = undefined; resetDom();
    await mount({ lesson: { ...pyLesson, steps }, locale, initialCode: draft({ fix: yes }) });
    expect(card()?.getAttribute('class')).toBe('hkico-island hkico-island-code');
    expect(line()).toBe(py1.code!.write[locale]);
    expect(page.body.textContent).not.toContain(py1.code!.fix[locale]);
  });
  it('gives a module final its own card with no code line', async () => {
    const final = hkicoIsland('hkico-py2-final')!;
    await mount({ lesson: { ...pythonLesson, id: 'hkico-py2-final' }, locale: 'th' });
    expect(heading()?.textContent).toBe(final.title.th);
    expect(line()).toBe(final.locked.th);
    expect(final.code).toBeUndefined();
    expect(page.body.textContent).not.toContain(py1.title.th);
  });
  it.each([
    ['an unregistered Python lesson', pythonLesson],
    ['a later, unregistered HKICO Python lesson', { ...pythonLesson, id: 'hkico-py6-l1' }],
  ])('adds no card to %s', async (_name, other) => {
    await mount({ lesson: other });
    expect(card()).toBeNull();
    expect(page.body.textContent).not.toContain(py1.title.en);
  });
});

describe('async replay cancellation', () => {
  const openPast = async () => { await mount({ lesson: pythonLesson, initialCode: draft({ guess: yes }) }); await previous(); };
  it('blocks duplicate requests and discards the result after Answer again', async () => {
    const pending = deferred<typeof pythonResult>();
    vi.mocked(runPython).mockReturnValueOnce(pending.promise);
    await openPast();
    const start = reactProps(button(pyCopy.en.seeItRun)).onClick;
    await act(async () => { start(); start(); await settle(); });
    expect(runPython).toHaveBeenCalledTimes(1);
    await click(pyCopy.en.answerAgain);
    await act(async () => { pending.resolve(pythonResult); await settle(); });
    expect(runnerExists()).toBe(false);
    expect(button(pyCopy.en.seeItRun)).toBeNull();
  });
  it('ignores an old completion without clearing the newer request on the same step', async () => {
    const old = deferred<typeof pythonResult>(); const next = deferred<typeof pythonResult>();
    vi.mocked(runPython).mockReturnValueOnce(old.promise).mockReturnValueOnce(next.promise);
    await openPast(); await click(pyCopy.en.seeItRun);
    await nav(); await previous(); await click(pyCopy.en.seeItRun);
    expect(runPython).toHaveBeenCalledTimes(2);
    await act(async () => { old.resolve(pythonResult); await settle(); });
    expect(runnerExists()).toBe(false);
    expect(button(pyCopy.en.seeItRun)?.getAttribute('aria-disabled')).toBe('true');
    await click(pyCopy.en.seeItRun);
    expect(runPython).toHaveBeenCalledTimes(2);
    await act(async () => { next.resolve(pythonResult); await settle(); });
    expect(runnerExists()).toBe(true);
  });
  it('ignores a completion after lesson identity changes', async () => {
    const pending = deferred<typeof pythonResult>(); vi.mocked(runPython).mockReturnValueOnce(pending.promise);
    await openPast(); await click(pyCopy.en.seeItRun);
    await act(async () => { root!.render(createElement(PyStepsPlayer, { ...props, lesson: { ...pythonLesson, id: 'other-python' } })); await settle(); });
    await act(async () => { pending.resolve(pythonResult); await settle(); });
    expect(runnerExists()).toBe(false);
  });
  it('keeps the island recovery copy to the island path (Relief 18:57 #2a)', async () => {
    vi.mocked(runPython).mockRejectedValueOnce(new Error('synthetic'));
    await openPast(); await click(pyCopy.en.seeItRun);
    expect(runnerExists()).toBe(false);
    expect(page.body.textContent).not.toContain(islandCopy.en.replayFailed);
    expect(button(pyCopy.en.seeItRun)?.getAttribute('aria-disabled')).toBeNull();
  });
  it('ignores completion after unmount', async () => {
    const pending = deferred<typeof pythonResult>(); vi.mocked(runPython).mockReturnValueOnce(pending.promise);
    await openPast(); await click(pyCopy.en.seeItRun);
    await act(async () => { root!.unmount(); root = undefined; pending.resolve(pythonResult); await settle(); });
    expect(page.body.textContent).toBe('');
  });
});

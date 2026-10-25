// HKICO R1: a block lesson moves by question. The question nav (Previous, the count, why Next waits, Next or Finish), its
// lock rows, the round-1 guard on every way forward, the neutral shown answer and no editor intro on block code steps.
// The fake DOM must load before React DOM (scratch-dom.test-helper.ts); the block editor is a stub (blocks/engine.test.ts).
import { document as page, find, reactProps, removeDom, resetDom, settle, type PageElement } from './scratch-dom.test-helper.ts';
import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import type { CodeTaskProps } from './pycode/CodeTask.tsx';

vi.mock('./blocks/engine.tsx', async () => {
  const react = await import('react');
  const stub = (props: CodeTaskProps) => react.createElement('div', { className: 'stub-task' },
    react.createElement('p', null, `task ${props.stepId}`),
    react.createElement('button', { type: 'button', onClick: () => props.onChecked({ correct: true, awarded: 3, cases: [] }) }, 'right'));
  return { BlocklyCodeTask: stub, ScratchCodeTask: stub };
});
vi.mock('./components/scenes/islandGate.ts', async importOriginal => ({ ...(await importOriginal<object>()), island3d: () => false }));
vi.mock('./components/scenes/SlimeScene.tsx', async importOriginal => {
  const react = await import('react');
  return { ...(await importOriginal<object>()), Meadow3DView: () => react.createElement('i') };
});

const { PyStepsPlayer } = await import('./PyStepsPlayer.tsx');
const { pyCopy } = await import('./pysteps/copy.ts');
const { pyCodeIntros } = await import('./pycode/intros.ts');
const { posnPy1L1 } = await import('./pysteps/posn-py1-l1.ts');
type Props = Parameters<typeof PyStepsPlayer>[0];
type Lesson = Props['lesson'];
type Step = Lesson['steps'][number];
const t = pyCopy.en;
const prompt = (id: string) => ({ en: `prompt ${id}`, th: `prompt ${id}` });
const choice = (id: string, phase: Step['phase']): Step => ({ id, phase, points: 1, prompt: prompt(id), ask: { kind: 'choice', mode: 'output', options: ['alpha', 'beta'].map(option => ({ id: option, text: { en: option, th: option }, note: { en: 'n', th: 'n' } })) } });
// No `intro`: a block code step must not fall back to the editor's AT-7/AT-8 card (N1).
const code = (id: string, phase: Step['phase'], mode: 'fix' | 'write'): Step => ({ id, phase, points: 4, prompt: prompt(id), ask: { kind: 'code', mode, starter: `starter ${id}`, visibleCases: [{ id: 'case-1', input: ['1'] }], skeleton: `plan ${id} ___` } });
const lesson: Lesson = {
  ...posnPy1L1, id: 'blocks-nav-test', language: 'blockly',
  steps: [choice('guess', 'predict'), choice('learn1', 'learn'), code('fix-sum', 'fix', 'fix'), code('write-sum', 'write', 'write'), choice('final', 'challenge')],
};
const yes = { answer: 'alpha', correct: true, awarded: 0 };
const draft = (ids: string[], extra: object = {}) => JSON.stringify({ v: 1, answers: Object.fromEntries(ids.map(id => [id, yes])), ...extra });

describe('the question nav, rendered', () => {
  it('is on block lessons only; Python keeps its own Back and Next', () => {
    const blocks = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: draft(['guess']) }));
    expect(blocks).toContain('class="py-tasknav"');
    expect(blocks).toContain('data-testid="hkico-next-task"');
    const python = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: { ...lesson, language: 'python' }, locale: 'en', initialCode: draft(['guess']) }));
    expect(python).not.toContain('py-tasknav');
    expect(python).toContain(`>${t.stepBack}</button>`);
  });
  it('N1: a block Fix or Write step opens with no editor intro card; a Python one still has it', () => {
    const titles = pyCodeIntros.filter(each => each.id === 'AT-7' || each.id === 'AT-8').map(each => each.title.en);
    for (const at of [['guess', 'learn1'], ['guess', 'learn1', 'fix-sum']]) {
      const blocks = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: draft(at) }));
      for (const title of titles) expect(blocks).not.toContain(title);
    }
    const python = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: { ...lesson, language: 'python' }, locale: 'en', initialCode: draft(['guess', 'learn1']) }));
    expect(titles.some(title => python.includes(title))).toBe(true);
  });
  it('a shown answer is neutral in both languages: no Right, the answer tab, Wun\'s reading line', () => {
    const shown = JSON.stringify({ v: 1, answers: { guess: yes, learn1: { ...yes, awarded: 1, shown: true } }, at: 'learn1' });
    for (const locale of ['en', 'th'] as const) {
      const copy = pyCopy[locale];
      const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale, initialCode: shown }));
      expect(html).toContain('data-verdict="shown"');
      expect(html).not.toContain(copy.rightPlain);
      expect(html).toContain(copy.shownLine);
      expect(html).toContain(copy.sayShown.replace("'", '&#x27;'));
      expect(html).toContain(copy.nextShown);
      expect(html).not.toContain('class="py-shown"');
    }
  });
});

describe('the question nav, used', () => {
  let root: Root | null = null;
  afterEach(async () => { await act(async () => root?.unmount()); root = null; resetDom(); });
  afterAll(() => removeDom());
  const mount = async (extra: Partial<Props>) => {
    root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    await act(async () => { root!.render(createElement(PyStepsPlayer, { lesson, locale: 'en', ...extra })); await settle(); });
    await act(async () => { await settle(); });
  };
  const text = () => page.body.textContent;
  const button = (label: string) => find(element => element.tagName === 'BUTTON' && element.textContent === label);
  const click = async (label: string) => {
    const found = button(label);
    if (!found) throw new Error(`no button "${label}"`);
    await act(async () => { await reactProps(found).onClick?.({ preventDefault() {} }); await settle(); });
  };
  const pick = async (option: string) => {
    const box = find(element => element.tagName === 'INPUT' && !!element.parentNode?.textContent?.includes(option));
    await act(async () => { reactProps(box).onChange?.(); await settle(); });
  };
  const next = () => find(element => element.getAttribute('data-testid') === 'hkico-next-task');
  const why = () => { const id = next()?.getAttribute('aria-describedby'); return id ? find(element => element.getAttribute('id') === id)?.textContent : undefined; };
  const question = (n: number) => fill(t.task, n);
  const fill = (line: string, n: number) => line.replace('{n}', String(n)).replace('{total}', String(lesson.steps.length));
  // The bar's buttons in document (Tab) order.
  const barButtons = () => {
    const bar = find(element => element.getAttribute('class') === 'py-bar-step');
    const walk = (node: PageElement): string[] => node.childNodes.flatMap(child => 'tagName' in child ? [...((child as PageElement).tagName === 'BUTTON' ? [(child as PageElement).textContent] : []), ...walk(child as PageElement)] : []);
    return bar ? walk(bar) : [];
  };

  it('Next waits on the question with its reason, opens once it is right, and moves on', async () => {
    const saves: string[] = []; const replies = [{ correct: false, awarded: 0, tries: 1 }, { correct: true, awarded: 1, tries: 2 }];
    await mount({ initialCode: draft(['guess']), onProgress: value => { saves.push(value.code); }, onCheckStep: async () => replies.shift()! });
    expect(text()).toContain(question(2));
    expect(next()?.getAttribute('aria-disabled')).toBe('true');
    expect(why()).toBe(t.nextLocked);
    // Guard 2: a locked Next has no handler, so nothing moves.
    expect(reactProps(next()).onClick).toBeUndefined();
    await pick('alpha'); await click(t.check);
    expect(why()).toBe(t.nextLocked);
    // Tab order after a wrong pick: the tray, Try again, then Previous and Next.
    const wrongOrder = barButtons();
    expect(wrongOrder.indexOf(t.tryAgain)).toBeLessThan(wrongOrder.indexOf(t.prevTask));
    expect(wrongOrder.indexOf(t.prevTask)).toBeLessThan(wrongOrder.indexOf(t.nextTask));
    await click(t.tryAgain); await pick('alpha'); await click(t.check);
    expect(next()?.hasAttribute('aria-disabled')).toBe(false);
    expect(why()).toBe(t.nextOpen);
    expect(button(t.next)).toBeNull();
    await click(t.nextTask);
    expect(text()).toContain(question(3));
    expect(text()).toContain('task fix-sum');
    expect(JSON.parse(saves.at(-1)!).at).toBe('fix-sum');
  });
  it('step 1 has no Previous; Previous works while Next is locked, and Next comes back as far as the furthest question', async () => {
    await mount({ initialCode: JSON.stringify({ v: 1, answers: {} }) });
    expect(button(t.prevTask)).toBeNull();
    await act(async () => root?.unmount()); root = null; resetDom();
    await mount({ initialCode: draft(['guess', 'learn1']) });
    expect(next()?.getAttribute('aria-disabled')).toBe('true');
    await click(t.prevTask);
    expect(text()).toContain(question(2));
    // Looking back: Answer again, Previous, Next in that order, and Next open with no reason line.
    const pastOrder = barButtons();
    expect(pastOrder.indexOf(t.answerAgain)).toBeLessThan(pastOrder.indexOf(t.prevTask));
    expect(pastOrder.indexOf(t.prevTask)).toBeLessThan(pastOrder.indexOf(t.nextTask));
    expect(next()?.hasAttribute('aria-disabled')).toBe(false);
    expect(why()).toBeUndefined();
    await click(t.nextTask);
    expect(text()).toContain('task fix-sum');
    expect(next()?.getAttribute('aria-disabled')).toBe('true');
  });
  it('round 1 guard: a draft with Write right but Fix not stays on Fix (Go to Write lands on Fix)', async () => {
    await mount({ initialCode: draft(['guess', 'learn1', 'write-sum']) });
    expect(text()).toContain('task fix-sum');
    await click(t.goTo.replace('{step}', t.phase.write));
    expect(text()).toContain('task fix-sum');
    expect(text()).not.toContain('task write-sum');
  });
  it('the last round is exempt: Go to Write opens Write, its Next walks every step, and the toggle comes back', async () => {
    const all = Object.fromEntries(lesson.steps.map(each => [each.id, yes]));
    await mount({ initialCode: JSON.stringify({ v: 1, answers: { guess: yes, learn1: yes }, at: 'fix-sum', prev: { finishedAt: 1, answers: all, code: {} } }) });
    await click(t.goTo.replace('{step}', t.phase.write));
    expect(text()).toContain('task write-sum');
    await act(async () => root?.unmount()); root = null; resetDom();
    await mount({ initialCode: JSON.stringify({ v: 1, answers: { guess: yes, learn1: yes }, at: 'fix-sum', prev: { finishedAt: 1, answers: all, code: {} } }) });
    await click(t.seePrev);
    expect(text()).toContain(question(3));
    await click(t.nextTask); expect(text()).toContain(question(4));
    await click(t.nextTask); expect(text()).toContain(question(5));
    expect(next()).toBeNull();
    await click(t.seePrev);
    expect(text()).toContain(question(3));
  });
  it('the challenge: saving, a failed save with its retry, then Finish opens the Done card', async () => {
    let fail = true;
    await mount({ initialCode: draft(['guess', 'learn1', 'fix-sum', 'write-sum']), onCheckStep: async () => ({ correct: true, awarded: 2, tries: 1 }),
      onComplete: async () => { if (fail) throw new Error('offline'); return { cleanRetry: false }; } });
    expect(text()).toContain(question(5));
    expect(next()?.textContent).toBe(t.finishTask);
    await pick('alpha'); await click(t.check);
    expect(why()).toBe(t.saveError);
    expect(next()?.getAttribute('aria-disabled')).toBe('true');
    fail = false; await click(t.retrySave);
    expect(why()).toBe(t.finishOpen);
    // Tab order on a right challenge: the tray first, Finish last.
    expect(barButtons().at(-1)).toBe(t.finishTask);
    await click(t.finishTask);
    expect(find(element => element.getAttribute('data-done') === 'true')).not.toBeNull();
    expect(next()).toBeNull();
  });
  it('R2 narrow: a code Check opens the stage pane, on the current question and on one looked back at', async () => {
    const pane = () => find(element => !!element.getAttribute('data-pane'))?.getAttribute('data-pane');
    await mount({ initialCode: draft(['guess', 'learn1']) });
    expect(text()).toContain('task fix-sum');
    await click(t.paneBlocks);
    expect(pane()).toBe('code');
    await click('right');
    expect(pane()).toBe('stage');
    await act(async () => root?.unmount()); root = null; resetDom();
    await mount({ initialCode: draft(['guess', 'learn1', 'fix-sum']) });
    await click(t.prevTask);
    expect(text()).toContain('task fix-sum');
    await click(t.paneBlocks);
    expect(pane()).toBe('code');
    await click('right');
    expect(pane()).toBe('stage');
  });
});

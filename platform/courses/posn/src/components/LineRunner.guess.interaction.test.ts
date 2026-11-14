import { find, reactProps, removeDom, resetDom, settle } from '../scratch-dom.test-helper.ts';
import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { pyCopy } from '../pysteps/copy.ts';
import { LineRunner } from './LineRunner.tsx';
import type { PyRunnerStep } from '../pysteps/types.ts';
import { document as page } from '../scratch-dom.test-helper.ts';

// P9: "Guess first" is practice only. It is off until the child turns it on, and Next line works guess or not.
const code = 'total = 0\nfor i in range(1, 3):\n    total = total + i\nprint(total)';
const steps: PyRunnerStep[] = [
  { line: 1, vars: {}, out: '' },
  { line: 2, vars: { total: '0' }, out: '' },
  { line: 3, vars: { total: '0', i: '1' }, out: '' },
  { line: 2, vars: { total: '1', i: '1' }, out: '' },
];
const t = pyCopy.en;
let root: Root | null = null;
afterEach(async () => { await act(async () => root?.unmount()); root = null; resetDom(); });
afterAll(removeDom);
const byClass = (name: string) => find(node => (node.getAttribute('class') ?? '').split(' ').includes(name));
const text = (name: string) => byClass(name)?.textContent ?? null;
const press = async (node: ReturnType<typeof find>) => act(async () => { expect(node).not.toBeNull(); reactProps(node).onClick({ preventDefault() {} }); await settle(); });
const next = () => find(node => node.tagName === 'BUTTON' && node.textContent === t.forward);

describe('LineRunner "Guess first"', () => {
  it('is a switch only where the lesson asks for it, and off at first', () => {
    const html = renderToStaticMarkup(createElement(LineRunner, { code, steps, t, guess: true }));
    expect(html).toContain('role="switch" aria-checked="false"');
    expect(html).not.toContain('py-guess-ask');
    expect(renderToStaticMarkup(createElement(LineRunner, { code, steps, t }))).not.toContain(t.guessFirst);
  });
  it('asks before the line runs, says a wrong pick is fine, and never blocks Next line', async () => {
    root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    await act(async () => { root!.render(createElement(LineRunner, { code, steps, t, guess: true })); await settle(); });
    await press(byClass('py-guess-switch'));
    expect(byClass('py-guess-switch')!.getAttribute('aria-checked')).toBe('true');
    // Step 0 runs line 1 (total = 0): the question names that line and box.
    expect(text('py-guess-ask')).toBe('After line 1 runs, what will box total hold?');
    expect(text('py-guess-say')).toBe(t.guessPractice);
    // Next line works before any pick.
    await press(next());
    expect(text('py-guess-ask')).toBe('After line 2 runs, what will box i hold?');
    // The run log keeps the answer back while the guess is open: line 2's row shows its line, not "i = 1".
    const logSays = () => find(node => (node.getAttribute('class') ?? '') === 'py-log-part' && /^i = /.test(node.textContent ?? ''))?.textContent ?? null;
    expect(logSays()).toBeNull();
    const wrong = find(node => node.tagName === 'BUTTON' && (node.getAttribute('class') ?? '').includes('py-guess-option') && node.textContent !== '1');
    await press(wrong);
    expect(wrong!.getAttribute('data-mark')).toBe('wrong');
    expect(text('py-guess-say')).toBe(t.guessWrong.replace('{name}', 'i'));
    expect(logSays()).toBe('i = 1');
    const right = find(node => node.tagName === 'BUTTON' && (node.getAttribute('class') ?? '').includes('py-guess-option') && node.textContent === '1');
    expect(right!.getAttribute('aria-disabled')).toBe('true');
    await press(next());
    expect(text('py-guess-ask')).toBe('After line 3 runs, what will box total hold?');
    expect(text('py-guess-say')).toBe(t.guessPractice);
    await press(find(node => node.tagName === 'BUTTON' && (node.getAttribute('class') ?? '').includes('py-guess-option') && node.textContent === '1'));
    expect(text('py-guess-say')).toBe(t.guessRight);
    // The last step has nothing left to guess.
    await press(next());
    expect(byClass('py-guess')).toBeNull();
  });
});

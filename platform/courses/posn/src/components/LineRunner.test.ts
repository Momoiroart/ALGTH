import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { pyCopy } from '../pysteps/copy.ts';
import { LineRunner } from './LineRunner.tsx';

// Owner 19 Oct: one click plays a loop's replay to the end on guess and question steps.
const steps = [0, 1, 2, 3].map(n => ({ line: 1 + (n % 2), vars: { i: String(n) }, out: '' }));
const render = (runAll: boolean, count = steps.length) =>
  renderToStaticMarkup(createElement(LineRunner, { code: 'i = 0\nwhile i < 3:\n    i = i + 1', steps: steps.slice(0, count), t: pyCopy.en, runAll }));

describe('LineRunner "Run to the end"', () => {
  it('shows the button only when asked for, in EN and TH', () => {
    expect(render(true)).toContain(pyCopy.en.runAll);
    expect(render(false)).not.toContain(pyCopy.en.runAll);
    expect(pyCopy.th.runAll).toBe('รันจนจบ');
  });
  it('is left out of a replay with only one or two steps', () => {
    expect(render(true, 2)).not.toContain(pyCopy.en.runAll);
  });
});

// P1 (the Owner's 13 Nov GO): on the lesson flow screen the dock holds the one main button, so the runner's own is plain.
describe('LineRunner under a lesson dock', () => {
  const page = (quiet: boolean) => renderToStaticMarkup(createElement(LineRunner, { code: 'i = 0', steps, t: pyCopy.en, quiet }));
  it('keeps Next line as a labelled button, filled only when it is the screen\'s main one', () => {
    expect(page(false)).toContain(`class="trace-btn primary">${pyCopy.en.forward}</button>`);
    expect(page(true)).toContain(`class="trace-btn">${pyCopy.en.forward}</button>`);
    expect(page(true)).not.toContain('trace-btn primary');
  });
});

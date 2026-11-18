import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ActionDock, DockButton, Phrases, StepHeading, TaskBrief, TaskParts } from './lessonFlow';

const css = readFileSync(new URL('./lesson-flow.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const source = readFileSync(new URL('./lessonFlow.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('StepHeading', () => {
  const html = renderToStaticMarkup(createElement(StepHeading, { id: 'py-1-step', count: 'Step 2 of 5', name: 'Guess the output' }));
  it('says step x of y and the step name in words, in one heading', () => {
    expect(html).toBe('<h2 class="lf-step" id="py-1-step" tabindex="-1"><span class="lf-step-count">Step 2 of 5</span><span class="lf-step-name">Guess the output</span></h2>');
  });
  it('can take focus when a step opens, and is no tab stop', () => { expect(html).toContain('tabindex="-1"'); });
});

describe('TaskBrief', () => {
  const parts = [{ label: 'You have', text: 'A program and answer cards.' }, { label: 'Done when', text: 'Your answer is right.' }, { label: 'How to check', text: 'Press Check my answer.' }, { label: 'You learn', text: 'How a loop counts.' }];
  const html = renderToStaticMarkup(createElement(TaskBrief, { id: 'b', label: 'What to do', task: 'Guess what the program prints.', parts }, createElement('p', { className: 'note' }, 'Hard step')));
  it('puts the task first, before any other part', () => {
    expect(html.indexOf('Guess what the program prints.')).toBeGreaterThan(html.indexOf('What to do'));
    for (const part of parts) expect(html.indexOf(part.label)).toBeGreaterThan(html.indexOf('Guess what the program prints.'));
  });
  it('holds all four other parts as a term and its text', () => {
    expect(html.match(/<dt>/g)).toHaveLength(4); expect(html.match(/<dd>/g)).toHaveLength(4);
    for (const part of parts) expect(html).toContain(`<dt>${part.label}</dt><dd>${part.text}</dd>`);
  });
  it('is a region named by its label, with the extra line between the task and the parts', () => {
    expect(html).toContain('<section class="lf-brief" aria-labelledby="b-label"><p class="lf-brief-label" id="b-label">What to do</p>');
    expect(html.indexOf('Hard step')).toBeLessThan(html.indexOf('<dl'));
  });
  it('draws no empty list when a task has no other parts', () => {
    expect(renderToStaticMarkup(createElement(TaskBrief, { id: 'b', label: 'What to do', task: 'Pick one.', parts: [] }))).not.toContain('<dl');
  });
});

// R1 (Relief 18 Nov 12:48): a full test shows the same parts on their own, under its choices.
describe('TaskParts', () => {
  const parts = [{ label: 'You have', text: 'Five cards.' }, { label: 'Done when', text: 'One card is picked.' }];
  const html = renderToStaticMarkup(createElement(TaskParts, { parts }));
  it('is the same term-and-text list the brief holds, with nothing around it', () => {
    expect(html).toBe('<dl class="lf-brief-parts"><div class="lf-brief-part"><dt>You have</dt><dd>Five cards.</dd></div><div class="lf-brief-part"><dt>Done when</dt><dd>One card is picked.</dd></div></dl>');
  });
  it('matches the list inside a TaskBrief exactly', () => {
    expect(renderToStaticMarkup(createElement(TaskBrief, { id: 'b', label: 'What to do', task: 'Pick one.', parts }))).toContain(html);
  });
});

describe('ActionDock and DockButton', () => {
  const main = createElement(DockButton, { main: true }, 'Check my answer');
  const back = createElement(DockButton, null, 'Go back one step');
  const html = renderToStaticMarkup(createElement(ActionDock, { label: 'Step actions', side: back, status: 'Pick an answer first.' }, main));
  it('marks exactly one main button, with words', () => {
    expect(html.match(/data-main-action/g)).toHaveLength(1);
    expect(html).toContain('<button type="button" class="lf-btn lf-btn-main" data-main-action=""><span class="lf-btn-label">Check my answer</span></button>');
  });
  it('keeps the order a keyboard walks: the quiet actions, the status line, then the main button', () => {
    expect(html.indexOf('Go back one step')).toBeLessThan(html.indexOf('Pick an answer first.'));
    expect(html.indexOf('Pick an answer first.')).toBeLessThan(html.indexOf('Check my answer'));
  });
  it('is a named group whose status line is read out', () => {
    expect(html).toContain('<div class="lf-dock" role="group" aria-label="Step actions">');
    expect(html).toContain('<p class="lf-dock-status" role="status">Pick an answer first.</p>');
  });
  it('keeps the status line in the page when it is empty, so a later message is announced', () => {
    expect(renderToStaticMarkup(createElement(ActionDock, { label: 'Step actions' }, main))).toContain('<p class="lf-dock-status" role="status"></p>');
  });
  it('hides a button picture from a screen reader and keeps the words', () => {
    const withIcon = renderToStaticMarkup(createElement(DockButton, { icon: createElement('svg') }, 'Hint'));
    expect(withIcon).toContain('<span class="lf-btn-icon" aria-hidden="true"><svg></svg></span><span class="lf-btn-label">Hint</span>');
    expect(withIcon).not.toContain('data-main-action');
  });
  it('passes button props through and never submits a form', () => {
    const out = renderToStaticMarkup(createElement(DockButton, { main: true, 'data-testid': 'hkico-next-task', className: 'x' } as never, 'Go to the next step'));
    expect(out).toContain('type="button"'); expect(out).toContain('data-testid="hkico-next-task"'); expect(out).toContain('class="lf-btn lf-btn-main x"');
  });
});

// R4 (Relief 18 Nov 12:48): a Thai line wraps only between its phrases, never inside a word. Invented words only.
describe('Phrases', () => {
  const render = (text: string) => renderToStaticMarkup(createElement(Phrases, { text }));
  it('makes each phrase one unbroken run, with an ordinary space between runs', () => {
    expect(render('บทเรียน นี้ ปิดอยู่')).toBe('<span class="lf-phrase">บทเรียน</span> <span class="lf-phrase">นี้</span> <span class="lf-phrase">ปิดอยู่</span>');
  });
  it('keeps a line with no space as one run', () => {
    expect(render('ข้อสอบทดลอง')).toBe('<span class="lf-phrase">ข้อสอบทดลอง</span>');
  });
  it('keeps every word of the line, in order', () => {
    expect(render('Go back to the map').replace(/<[^>]+>/g, '')).toBe('Go back to the map');
  });
  it('stops a break inside a run with the sheet', () => {
    expect(css).toContain('.lf-phrase { white-space: nowrap; }');
  });
});

describe('the lesson flow sheet', () => {
  const rule = (selector: string) => { const at = css.indexOf(`\n${selector} {`); if (at < 0) throw new Error(`no rule ${selector}`); return css.slice(at, css.indexOf('}', at)); };
  it('uses tokens only: no raw colour and no gradient', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i); expect(css).not.toMatch(/rgba?\(|hsla?\(|gradient\(/);
  });
  it('makes the main button 48 px high and every button a 44 px target', () => {
    expect(rule('.lf-btn-main')).toContain('min-height: 48px'); expect(rule('.lf-btn')).toContain('min-height: var(--target-size)'); expect(rule('.lf-btn')).toContain('min-width: var(--target-size)');
  });
  it('sets no text under 16 px and no line height under 1.5', () => {
    for (const [, size] of css.matchAll(/font-size:\s*(\d+)px/g)) expect(Number(size)).toBeGreaterThanOrEqual(16);
    for (const [, size] of css.matchAll(/font-size:\s*var\((--[\w-]+)\)/g)) expect(['--type-body', '--type-h2']).toContain(size);
    for (const [, height] of css.matchAll(/line-height:\s*([\d.]+)\s*;/g)) expect(Number(height)).toBeGreaterThanOrEqual(1.5);
  });
  // The width is written out (3px, the --focus-width token's value): themeColors.test reads the ring's colour from it.
  it('draws a visible focus ring on every control, 3px wide with the token gap', () => {
    for (const selector of ['.lf-btn:focus-visible', '.lf-step:focus-visible']) expect(rule(selector)).toContain('outline: 3px solid var(--color-primary); outline-offset: var(--focus-offset)');
    expect(css).not.toMatch(/outline:\s*(none|0)/);
  });
  it('has a calm branch for the press movement, by device and by app setting: a 150 ms edge flash, no movement', () => {
    const flash = '.lf-btn:active { transform: none; border-color: var(--color-ink); transition: border-color var(--duration-quick) linear; }';
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.lf-btn \{ transition: none; \}/);
    expect(css).toContain(`  ${flash}`);
    expect(css).toContain(`:root[data-motion=calm] ${flash}`);
  });
  it('presses down to .93 in 100 ms and springs back over 450 ms through about 1.06', () => {
    expect(rule('.lf-btn:active')).toContain('transform: scale(.93); transition: transform 100ms var(--ease-out)');
    expect(rule('.lf-btn')).toContain('transition: transform 450ms cubic-bezier(.3, 3.5, .5, 1)');
    // The peak of that curve, worked out: y(s) = 3(1-s)^2 s 3.5 + 3(1-s) s^2 + s^3.
    let peak = 0; for (let s = 0; s <= 1; s += 0.001) peak = Math.max(peak, 3 * (1 - s) ** 2 * s * 3.5 + 3 * (1 - s) * s * s + s ** 3);
    expect(0.93 + 0.07 * peak).toBeCloseTo(1.06, 2);
  });
  it('keeps the dock at the foot and the main button full width on a phone', () => {
    expect(rule('.lf-dock')).toContain('position: sticky; bottom: 0');
    expect(css).toContain('.lf-dock-main .lf-btn-main { flex: 1; }');
  });
  it('holds no copy of its own: every word is a prop', () => {
    expect(source.replace(/\/\/.*|\/\*\*[\s\S]*?\*\//g, '')).not.toMatch(/>[^<>{}\n]*[A-Za-z฀-๿]{3,}[^<>{}\n]*</);
  });
});

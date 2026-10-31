import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LessonBand, stepTicks } from './LessonBand.tsx';
import { pyCopy } from '../pysteps/copy.ts';
import type { PyTask } from '../pysteps/types.ts';

// REWORK + master mix (Relief 31 Oct 07:02): the task card is always open, its steps tick as the child does them.
const copy = (en: string, th = en) => ({ en, th });
const task: PyTask = {
  chip: copy('Fix the bug'), look: 'blocks', goal: copy('Make Pong reach the flag'),
  steps: [copy('Change the number'), copy('Press [Run]'), copy('Press [Check]')], done: copy('Pong stands on the flag'), why: copy('A walk needs the right length'),
};
const none = { code: true, ran: false, ready: false, passed: false };

describe('the REWORK task card (LessonBand)', () => {
  it('ticks a [Run] step once run, a step before it with it, a [Check] step only once the step is right', () => {
    const steps = task.steps.map(each => each.en);
    expect(stepTicks(steps, none)).toEqual([false, false, false]);
    expect(stepTicks(steps, { ...none, ran: true })).toEqual([true, true, false]);
    expect(stepTicks(steps, { ...none, passed: true })).toEqual([true, true, true]);
    // a choice step: an answer in ticks the steps before Check
    expect(stepTicks(['Read the code', 'Pick an answer', 'Press [Check]'], { ...none, code: false, ready: true })).toEqual([true, true, false]);
  });
  it('shows the topic, the goal, every step and Done when at once, with no Steps button to open them', () => {
    const page = renderToStaticMarkup(createElement(LessonBand, { locale: 'en', t: pyCopy.en, task, chip: 'Fix the bug', topic: copy('Walking with numbers'), progress: { ...none, ran: true } }));
    expect(page).toContain('class="lesson-card-topic"');
    expect(page).toContain('Walking with numbers');
    expect(page).toContain('Make Pong reach the flag');
    expect([...page.matchAll(/<li[^>]*>/g)].map(li => li[0].includes('data-done'))).toEqual([true, true, false]);
    expect(page).toContain('Pong stands on the flag');
    expect(page).not.toMatch(/aria-expanded/);
    expect(page).not.toContain('hidden=""');
  });
});

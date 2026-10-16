import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PyStepsPlayer } from './PyStepsPlayer.tsx';
import { posnPy1L1 } from './pysteps/posn-py1-l1.ts';

// fastx phase 1: the step player opens on the predict step, shows the program and the options with no right answer
// marked, and after a pass shows the recap, the trap card and the notebook.
const render = (props: Partial<Parameters<typeof PyStepsPlayer>[0]> = {}) => renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1L1, locale: 'en', ...props }));

describe('the Python step player', () => {
  it('opens on the predict step with its program and every option, none judged', () => {
    const page = render();
    expect(page).toContain('Step 1 of 5 · Predict');
    expect(page).not.toContain('of 7');
    expect(page).toContain('print(a + b)');
    for (const option of ['12', '57', '5 7']) expect(page).toContain(`>${option}</code>`);
    expect(page).not.toContain('py-note');
    expect(page).not.toContain('data-verdict');
  });
  it('carries on at the first step not yet right', () => {
    const code = JSON.stringify({ v: 1, answers: { predict: { answer: 'b', correct: true, points: 0 }, boxes: { answer: 'a', correct: false, points: 0 } } });
    expect(render({ initialCode: code })).toContain('Step 2 of 5 · Learn');
  });
  it('after a pass shows the recap, the trap card and the notebook, in Thai with the learner\'s name', () => {
    const page = render({ locale: 'th', initialCompleted: true, learnerName: 'น้องมิว' });
    expect(page).toContain('ทำได้แล้ว!');
    expect(page).toContain('ให้ค่าเป็นข้อความเสมอ');
    expect(page).toContain('trace-trap-tiles');
    expect(page).toContain('trace-notebook');
  });
});

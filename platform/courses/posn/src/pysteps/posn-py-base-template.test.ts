import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PyStepsPlayer } from '../PyStepsPlayer.tsx';
import { posnPy1L1 } from './posn-py1-l1.ts';
import { posnPy1L2 } from './posn-py1-l2.ts';
import { posnPy1L4 } from './posn-py1-l4.ts';
import { posnPy1Final } from './posn-py1-final.ts';

// G2 Step 3 (Owner 20 Nov 20:20 GO, BASE template): POSN Python lessons (50 lessons)
// render on the base 3-zone template (LessonWorkspace, StageFrame with FaceCard, FocusToggle, ZoomViewer,
// and no old 4-part card) under the default REWORK layout.
describe('POSN Python lessons on the base template (G2)', () => {
  it('renders posnPy1L1 in the base 3-zone layout with data-flow', () => {
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1L1, locale: 'en' }));
    expect(html).toContain('data-flow="true"');
    expect(html).toContain('class="kit-workspace"');
    expect(html).toContain('class="kit-stepper"');
    expect(html).toContain('class="kit-face"');
    expect(html).toContain('class="kit-stage"');
    expect(html).not.toContain('class="lesson-card"');
  });

  it('renders Pong FaceCard with hint and step ticks in posnPy1L1', () => {
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1L1, locale: 'en' }));
    expect(html).toContain('Pong the sand seal');
    expect(html).toContain('class="kit-face-ticks"');
  });

  it('drops the 4-part block (You have / Done when / Check / You\'ll learn) in posnPy1L1 and keeps task prompt', () => {
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1L1, locale: 'en' }));
    expect(html).not.toContain("You'll learn:");
    expect(html).not.toContain("You're done when");
    expect(html).toContain('Guess what shows on the screen.');
  });

  it('renders runner lesson posnPy1L2 in base template with FocusToggle and line runner', () => {
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1L2, locale: 'en' }));
    expect(html).toContain('data-flow="true"');
    expect(html).toContain('class="kit-workspace"');
    expect(html).toContain('class="kit-focus-btn"');
  });

  it('renders code step in posnPy1L4 in base template with TaskBrief', () => {
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1L4, locale: 'en' }));
    expect(html).toContain('data-flow="true"');
    expect(html).toContain('class="kit-workspace"');
    expect(html).toContain('class="lf-brief"');
  });

  it('renders challenge in posnPy1Final in base template', () => {
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1Final, locale: 'en' }));
    expect(html).toContain('data-flow="true"');
    expect(html).toContain('class="kit-workspace"');
  });

  it('renders Thai copy properly on the base template for POSN Python', () => {
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1L1, locale: 'th' }));
    expect(html).toContain('data-flow="true"');
    expect(html).toContain('ป๋อง แมวน้ำทราย');
    expect(html).not.toContain('สิ่งที่จะได้เรียนรู้:');
  });
});

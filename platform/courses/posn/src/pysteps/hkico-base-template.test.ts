import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PyStepsPlayer } from '../PyStepsPlayer.tsx';
import { pyStepLessons } from './lessons.ts';

// G2 Steps 4 & 5: HKICO Python (29 lessons) and HKICO Blockly + Scratch (8 lessons)
// verification on the base 3-zone template (LessonWorkspace, StageFrame with FaceCard, FocusToggle, ZoomViewer,
// and no old 4-part card) under the default REWORK layout.
describe('HKICO lessons on the base template (G2 steps 4 & 5)', () => {
  const hkicoPython = pyStepLessons.filter(l => l.id.startsWith('hkico-py'));
  const hkicoBlockly = pyStepLessons.filter(l => l.id.startsWith('hkico-bl'));
  const hkicoScratch = pyStepLessons.filter(l => l.id.startsWith('hkico-sc'));

  it('contains exactly 29 HKICO Python, 4 Blockly, and 4 Scratch lessons', () => {
    expect(hkicoPython).toHaveLength(29);
    expect(hkicoBlockly).toHaveLength(4);
    expect(hkicoScratch).toHaveLength(4);
  });

  it('renders all 29 HKICO Python lessons on the base template with data-flow and kit-workspace', () => {
    for (const lesson of hkicoPython) {
      const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en' }));
      expect(html, `${lesson.id} missing data-flow`).toContain('data-flow="true"');
      expect(html, `${lesson.id} missing kit-workspace`).toContain('class="kit-workspace"');
      expect(html, `${lesson.id} missing kit-face`).toContain('class="kit-face"');
      expect(html, `${lesson.id} has old lesson-card`).not.toContain('class="lesson-card"');
    }
  });

  it('shows exactly one Pong guide card in every HKICO stage foot', () => {
    for (const lesson of [...hkicoPython, ...hkicoBlockly, ...hkicoScratch]) {
      const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en' }));
      expect(html.match(/class="kit-face"/g), `${lesson.id} face cards`).toHaveLength(1);
      expect(html, `${lesson.id} duplicate trail guide`).not.toContain('class="trek-card"');
    }
  });

  it('renders all 4 HKICO Blockly lessons on the base template', () => {
    for (const lesson of hkicoBlockly) {
      const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en' }));
      expect(html, `${lesson.id} missing data-flow`).toContain('data-flow="true"');
      expect(html, `${lesson.id} missing kit-workspace`).toContain('class="kit-workspace"');
      expect(html, `${lesson.id} missing kit-face`).toContain('class="kit-face"');
      expect(html, `${lesson.id} has old lesson-card`).not.toContain('class="lesson-card"');
    }
  });

  it('renders all 4 HKICO Scratch lessons on the base template', () => {
    for (const lesson of hkicoScratch) {
      const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en' }));
      expect(html, `${lesson.id} missing data-flow`).toContain('data-flow="true"');
      expect(html, `${lesson.id} missing kit-workspace`).toContain('class="kit-workspace"');
      expect(html, `${lesson.id} missing kit-face`).toContain('class="kit-face"');
      expect(html, `${lesson.id} has old lesson-card`).not.toContain('class="lesson-card"');
    }
  });
});

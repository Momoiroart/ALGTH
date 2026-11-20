// Component/source contracts, not browser geometry or screen-reader certification.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('./lessonLayout.ts', async original => ({ ...(await original<object>()), useLessonLayout: () => 'rework' }));
import { QuestionMedia } from './components/QuestionMedia.tsx';
import { ChoiceCard, pairCards, shortCards } from './components/ChoiceCard.tsx';
import { PyStepsPlayer } from './PyStepsPlayer.tsx';
import { syntheticMediaLesson as hkicoScratchSet6Sample } from './synthetic-media.test-fixture.ts';
import { pyCopy } from './pysteps/copy.ts';
import type { PyAsk, PyMedia } from './pysteps/types.ts';

const media: PyMedia = { src: '/synthetic-reference.webp', width: 640, height: 320, alt: { en: 'Synthetic printed script', th: 'ภาพบล็อกทดสอบ' }, description: { en: 'Blocks are printed, with an empty input.', th: 'ภาพบล็อกที่มีช่องว่าง' } };
describe('static source media in the existing lesson zones', () => {
  it.each(['en', 'th'] as const)('provides reserved image dimensions and a native description disclosure in %s', locale => {
    const html = renderToStaticMarkup(createElement(QuestionMedia, { media, locale }));
    expect(html).toContain('width="640" height="320"');
    expect(html).toContain(`alt="${media.alt[locale]}"`);
    expect(html).toContain(`<details><summary>${pyCopy[locale].mediaDetails}</summary><p>${media.description[locale]}</p></details>`);
    expect(html).toContain(pyCopy[locale].staticReference);
    // C2 T5 (Owner 20 Nov): ZoomViewer wraps image with a button so tapping zooms
    expect(html).toContain('class="kit-zoom-trigger"');
    expect(html).not.toContain('iframe');
  });
  it.each(['en', 'th'] as const)('populates the trace zone without a runner for a source-only question in %s', locale => {
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: { ...hkicoScratchSet6Sample, steps: [hkicoScratchSet6Sample.steps[0]!] }, locale }));
    expect(html).toContain('class="py-question-media"');
    expect(html).toContain(pyCopy[locale].flow.traceZone);
    expect(html).toContain('data-testid="question-check"');
    expect(html).not.toContain('class="py-runner"');
    expect(html).not.toContain('class="py-see-run"');
    const text = html.replace(/<[^>]+>/g, '');
    expect(text).toContain(hkicoScratchSet6Sample.steps[0]!.prompt.en);
    expect(text).toContain(hkicoScratchSet6Sample.steps[0]!.prompt.th);
  });
  it.each(['en', 'th'] as const)('shows the missing Set 7 questions in the existing introduction in %s', locale => {
    const lesson = { ...hkicoScratchSet6Sample, navigation: 'full-test' as const, steps: hkicoScratchSet6Sample.steps.map(step => ({ ...step, assessment: 'withheld' as const })) };
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale }));
    // The enclosing LessonPage owns the title/top slot; this component owns the coverage note.
    expect(html).toContain(lesson.story[locale]);
    expect(html).not.toContain('data-testid="question-check"');
  });
  it('renders every static reference in source order without starting a runner', () => {
    const second = { ...media, src: '/second-reference.webp', alt: { en: 'Second reference', th: 'ภาพที่สอง' } };
    const third = { ...media, src: '/third-reference.webp', alt: { en: 'Third reference', th: 'ภาพที่สาม' } };
    const step = { ...hkicoScratchSet6Sample.steps[0]!, media, additionalMedia: [second, third] };
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: { ...hkicoScratchSet6Sample, steps: [step] }, locale: 'en' }));
    expect(html.match(/class="py-question-media"/g)).toHaveLength(3);
    expect(html.indexOf('alt="Synthetic printed script"')).toBeLessThan(html.indexOf('alt="Second reference"'));
    expect(html.indexOf('alt="Second reference"')).toBeLessThan(html.indexOf('alt="Third reference"'));
    expect(html).not.toContain('class="py-runner"');
    const additionalOnly = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: { ...hkicoScratchSet6Sample, steps: [{ ...step, media: undefined }] }, locale: 'en' }));
    expect(additionalOnly.match(/class="py-question-media"/g)).toHaveLength(2);
  });
  it('keeps graphical options as native labeled radios, never short-value or paired tiles', () => {
    const ask: Extract<PyAsk, { kind: 'choice' }> = { kind: 'choice', mode: 'output', options: ['a', 'b', 'c', 'd', 'e'].map(id => ({ id, text: { en: id, th: id }, media, note: { en: 'Synthetic note', th: 'ทดสอบ' } })) };
    expect(shortCards(ask)).toBe(false);
    expect(pairCards(ask, 'en')).toBe(false);
    const html = renderToStaticMarkup(createElement(ChoiceCard, { id: 'synthetic', ask, picked: new Set<string>(), onPick() {}, notes: new Set<string>(), locale: 'th', t: pyCopy.th, disabled: false }));
    expect(html.match(/type="radio"/g)).toHaveLength(5);
    expect(html.match(/alt="ภาพบล็อกทดสอบ"/g)).toHaveLength(5);
    expect(html).toContain('data-testid="choice-a"');
    expect(html).not.toContain('data-tiles="true"');
    expect(html).not.toContain('data-pairs="true"');
  });
  it('held questions have a readable notice but no check or restored grading verdict', () => {
    const step = { ...hkicoScratchSet6Sample.steps[0]!, assessment: 'withheld' as const };
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: { ...hkicoScratchSet6Sample, steps: [step] }, locale: 'en', initialCode: JSON.stringify({ v: 1, answers: { [step.id]: { answer: 'a', correct: false, awarded: 0 } } }) }));
    expect(html).toContain(pyCopy.en.assessmentWithheld);
    expect(html).not.toContain('data-testid="question-check"');
    expect(html).not.toContain('data-verdict=');
  });
  it('sample preserves only the three printed identities and zero-point, nonexecuting choices', () => {
    expect(hkicoScratchSet6Sample.steps.map(step => step.id)).toEqual(['synthetic-q1', 'synthetic-q2', 'synthetic-q3']);
    for (const step of hkicoScratchSet6Sample.steps) {
      expect(step.points).toBe(0);
      expect(step.program).toBeUndefined();
      expect(step.runner).toBeUndefined();
      expect(step.ask.kind).toBe('choice');
      if (step.ask.kind === 'choice') expect(step.ask.options.map(option => option.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
      expect(step.media?.description.en).not.toMatch(/hexagon|six-sided|six-edge|answer is/i);
    }
  });
});

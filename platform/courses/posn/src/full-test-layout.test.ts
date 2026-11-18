// D4 (Relief 18 Nov 11:27): at desktop sizes a full test's question was clipped behind "More below" (at 1366x768 it did
// not show at all), because the pinned choices took the task zone's foot. On a wide screen a full test now keeps its
// choices in the flow under the question, and the "being checked" note reads after the question, not before it.
// A practice lesson still pins its choices. Entirely invented text, never derived from supplied exam content.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

// The wide-screen media query (PIN_ANSWER) matches; every other query does not. Server markup reads the client snapshot.
vi.mock('./components/useMedia.ts', () => ({
  useMedia: (query: string) => query === '(min-width: 1280px) and (min-height: 700px)',
}));

const { PyStepsPlayer, PIN_ANSWER } = await import('./PyStepsPlayer.tsx');
const { syntheticMediaLesson } = await import('./synthetic-media.test-fixture.ts');
type Lesson = typeof syntheticMediaLesson;

const ask = 'Which synthetic sprite moves first? ตัวละครสมมุติตัวไหนขยับก่อน';
const lesson = (full: boolean): Lesson => ({
  ...syntheticMediaLesson, ...(full ? { navigation: 'full-test' as const } : {}),
  steps: syntheticMediaLesson.steps.map(step => ({ ...step, assessment: 'withheld' as const, prompt: { en: ask, th: ask }, task: { ...step.task!, goal: { en: ask, th: ask } } })),
});
const page = (full: boolean, locale: 'en' | 'th') => renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: lesson(full), locale }));

describe('a full test on a wide screen (D4)', () => {
  it('the mocked query is the player\'s wide-screen query', () => {
    expect(PIN_ANSWER).toBe('(min-width: 1280px) and (min-height: 700px)');
  });
  it('keeps the choices under the question instead of pinning them to the zone\'s foot', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = page(true, locale);
      expect(html).not.toContain('lf-answer-pin');
      expect(html).toContain('lf-answer');
    }
  });
  it('a practice lesson on the same screen still pins its choices', () => {
    expect(page(false, 'en')).toContain('lf-answer-pin');
  });
  it('reads the question first, then the "being checked" note, then the choices', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = page(true, locale);
      const prompt = html.indexOf('-prompt"');
      const held = html.indexOf('data-round="held"');
      const answer = html.indexOf('class="lf-answer');
      expect(prompt).toBeGreaterThan(-1);
      expect(held).toBeGreaterThan(prompt);
      expect(answer).toBeGreaterThan(held);
    }
  });
});

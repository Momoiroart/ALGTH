// D4 (Relief 18 Nov 11:27): at desktop sizes a full test's question was clipped behind "More below" (at 1366x768 it did
// not show at all), because the pinned choices took the task zone's foot. On a wide screen a full test now keeps its
// choices in the flow under the question, and the "being checked" note reads after the question, not before it.
// A practice lesson still pins its choices. Entirely invented text, never derived from supplied exam content.
import { readFileSync } from 'node:fs';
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
  // R1 (Relief 18 Nov 12:48): the choices come straight after the question so they start in the first screen.
  it('reads the question first, then the choices, then the "not marked yet" note', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = page(true, locale);
      const prompt = html.indexOf('-prompt"');
      const answer = html.indexOf('class="lf-answer');
      const held = html.indexOf('data-round="held"');
      expect(prompt).toBeGreaterThan(-1);
      expect(answer).toBeGreaterThan(prompt);
      expect(held).toBeGreaterThan(answer);
    }
  });
  // R1: a full test's task parts (you have, done when...) read after the choices and the note, never inside the brief.
  it('puts the task parts after the choices and the note, outside the brief', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = page(true, locale);
      const brief = html.slice(html.indexOf('class="lf-brief"'), html.indexOf('</section>', html.indexOf('class="lf-brief"')));
      expect(brief).not.toContain('lf-brief-parts');
      expect(html.indexOf('class="lf-brief-parts"')).toBeGreaterThan(html.indexOf('data-round="held"'));
    }
  });
  it('a practice lesson keeps its parts inside the brief', () => {
    const html = page(false, 'en');
    const start = html.indexOf('class="lf-brief"');
    const brief = html.slice(start, html.indexOf('</section>', start));
    expect(brief).toContain('class="lf-brief-parts"');
  });
  it('a practice lesson keeps its note before the choices', () => {
    const html = page(false, 'en');
    expect(html.indexOf('data-round="held"')).toBeLessThan(html.indexOf('class="lf-answer'));
  });
  it('names the question number once, in the heading, and marks the player as a full test', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = page(true, locale);
      expect(html).toContain('data-test="true"');
      expect(html).not.toContain('class="lf-story"');
      expect(html).toContain(locale === 'en' ? '<span class="lf-step-name">Question 1</span>' : '<span class="lf-step-name">ข้อที่ 1</span>');
      expect(html).not.toMatch(/Task 1 of|งานที่ 1 จาก/);
    }
    expect(page(false, 'en')).not.toContain('data-test=');
  });
});

describe('a full test question with no picture (R3)', () => {
  const noMedia = (): Lesson => ({ ...lesson(true), steps: lesson(true).steps.map(step => ({ ...step, media: undefined, additionalMedia: undefined })) });
  it('fills the picture zone with a calm empty state, in both languages', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: noMedia(), locale }));
      expect(html).toContain('class="py-test-empty"');
    }
  });
});

describe('Thai lines in a full test wrap between phrases (R4)', () => {
  it('writes each Thai brief part as phrase runs, and English as plain text', () => {
    expect(page(true, 'th')).toContain('class="lf-phrase"');
    expect(page(true, 'en')).not.toContain('class="lf-phrase"');
  });
});

describe('the full test sheet (R1-R3)', () => {
  const css = readFileSync(new URL('./pysteps.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const block = css.slice(css.indexOf('/* HKICO full test (Relief 18 Nov 12:48'));
  it('is scoped to a full test only', () => {
    for (const [, selector] of block.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/^\s*([^@/\s}][^{]*)\{/gm)) expect(selector).toContain('[data-test]');
  });
  it('lays the task card flat with one-line part rows, and the choices two to a row when they are pictures', () => {
    expect(block).toContain('.py-player[data-test] .lf-brief{gap:8px;padding:0;border:0;');
    expect(block).toContain('grid-template-columns:subgrid');
    expect(block).toContain('.py-choice:has(.py-option-media) ul{grid-template-columns:repeat(2,minmax(0,1fr))}');
    // R4: the picture and its words take the card's full width, under the radio and letter.
    expect(block).toContain('.py-player[data-test] .py-choice label>.py-option-media{flex:1 0 100%;min-width:0}');
  });
  it('makes every desktop zone a full-height panel (R3) and the dock one row', () => {
    expect(block).toContain('.py-player[data-test] .kit-workspace{align-items:stretch}');
    expect(block).toContain('.py-player[data-test] .kit-workspace-zone>.kit-zone{flex:1 1 auto}');
    expect(block).toMatch(/lf-dock-status\{order:0;flex:1 1 0/);
    expect(block).toContain('.kit-workspace-zone[data-zone=stage]>.lf-stage{flex:1 1 auto}');
    expect(block).toContain('.kit-workspace-zone[data-zone=stage]>.lf-stage>.kit-stage{flex:1 1 auto;height:auto}');
  });
  it('gives the phone one footer: the status over the buttons at every phone width (R2)', () => {
    const phone = block.slice(block.indexOf('@media (max-width:640px)'));
    expect(phone).toMatch(/lf-dock-status\{order:-1;flex:1 0 100%/);
  });
  it('keeps the desktop dock one row when a side button is shown: Back keeps its name but shows only its arrow up to 1599 px', () => {
    const narrow = block.slice(block.indexOf('@media (min-width:1280px) and (max-width:1599px)'));
    expect(narrow).toContain('.lf-dock-side .lf-btn:has(.lf-btn-icon){flex:none;min-width:48px');
    expect(narrow).toMatch(/\.lf-btn-label\{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset\(50%\)/);
    expect(block).toContain('.lf-dock .lf-dock-status{min-width:14ch}');
  });
  it('uses tokens only for colour', () => {
    expect(block).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
});

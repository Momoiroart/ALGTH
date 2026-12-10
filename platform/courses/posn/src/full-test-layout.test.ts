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

const { PyStepsPlayer, PIN_ANSWER, TRY_INLINE } = await import('./PyStepsPlayer.tsx');
const { syntheticMediaLesson } = await import('./synthetic-media.test-fixture.ts');
const { ChoiceCard } = await import('./components/ChoiceCard.tsx');
const { pyCopy } = await import('./pysteps/copy.ts');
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
  // Round 3 #1 (Relief 18 Nov 14:03): no "being checked" note on the card; the dock and the How to check row say it.
  it('reads the question first, then the choices, with no extra "not marked yet" note on the card', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = page(true, locale);
      const prompt = html.indexOf('-prompt"');
      const answer = html.indexOf('class="lf-answer');
      expect(prompt).toBeGreaterThan(-1);
      expect(answer).toBeGreaterThan(prompt);
      expect(html).not.toContain('data-round="held"');
    }
  });
  // Owner 20 Nov (rule 18): 4-part task block (you have, done when...) dropped from full tests and practice lessons.
  it('drops the 4-part task block from both full tests and practice lessons (rule 18, 20 Nov)', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = page(true, locale);
      expect(html).not.toContain('class="lf-brief-parts"');
    }
    const practice = page(false, 'en');
    expect(practice).not.toContain('class="lf-brief-parts"');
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

// N1 (Relief 18 Nov 14:03): a Thai gloss on one card (invented here) dropped the Thai set to one card per row.
describe('a full test pairs its cards as the English cards do (N1)', () => {
  const ask = { kind: 'choice' as const, mode: 'output' as const, options: ['A', 'B', 'C', 'D', 'E'].map(id => ({ id, note: { en: '', th: '' },
    text: id === 'E' ? { en: 'Runtime Error', th: 'Runtime Error (ข้อความสมมุติที่ยาวกว่าสิบแปดตัว)' } : { en: `out ${id}`, th: `out ${id}` } })) };
  const card = (test: boolean) => renderToStaticMarkup(createElement(ChoiceCard, { id: 'q', ask: ask as never, picked: new Set<string>(), onPick: () => {}, notes: new Set<string>(), locale: 'th', t: pyCopy.th, disabled: false, test }));
  it('keeps two to a row in Thai in a full test, and a lesson keeps its own rule', () => {
    expect(card(true)).toContain('data-pairs="true"');
    expect(card(false)).not.toContain('data-pairs');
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
  // E1 Phase 0 (QA 8 Dec, hkico-e1-th-1440): the Thai lock line ran under "ตรวจข้อสอบทั้งชุด" at 1440x900.
  it('E1: a Thai status is never narrower than its longest phrase on a desktop dock, so the main button wraps instead of overlapping', () => {
    const desk = block.slice(block.indexOf('/* E1 Phase 0'));
    const rules = desk.slice(desk.indexOf('@media (min-width:1280px){'), desk.indexOf('\n}') + 2);
    expect(rules).toContain('.kit-zone-foot>.lf-dock .lf-dock-status:has(.lf-phrase){min-width:auto}');
    expect(rules).toContain('.kit-zone-foot>.lf-dock :is(.trace-btn,.lf-btn)[data-main-action]{margin-inline-start:auto}');
    // The desktop dock wraps (lesson-shell from 1280); the tablet one-row rule (641-1279, nowrap) is not touched.
    const shell = readFileSync(new URL('../../../packages/ui/src/lesson-shell.css', import.meta.url), 'utf8');
    expect(shell).toMatch(/@media \(min-width: 1280px\), \(max-width: 640px\) \{\n\s+\.kit-zone-foot > \.lf-dock \{ display: flex; flex-wrap: wrap;/);
    expect(rules).not.toContain('nowrap');
    // R4 stays: Thai phrases never break inside, and the approved lock line keeps its words in both languages.
    expect(readFileSync(new URL('../../../packages/ui/src/lesson-flow.css', import.meta.url), 'utf8')).toContain('.lf-phrase { white-space: nowrap; }');
    expect(pyCopy.th.test.lockHint).toBe('พอกดตรวจหรือไปข้อถัดไป คำตอบจะล็อกทันที');
    expect(pyCopy.en.test.lockHint).toBe('Check or Next locks your answer.');
    expect(pyCopy.th.test.markAll).toBe('ตรวจข้อสอบทั้งชุด');
    expect(pyCopy.th.test.saveAll).toBe('บันทึกคำตอบทั้งชุด');
  });
  // Round 3 (Relief 18 Nov 14:03): #1 compact part rows, N1 an odd last card spans the row, #3 the picture fills its
  // column, #4 the empty state's icon a fixed size, #5 the tablet footer one row (note left, button right).
  it('round 3: compact rows, a spanning last card, a natural-size picture, a fixed empty icon and a one-row tablet footer', () => {
    expect(block).toContain('.py-player[data-test] .lf-brief-parts{grid-template-columns:max-content minmax(0,1fr)');
    expect(block).toContain('.py-player[data-test] .py-choice[data-pairs] li:last-child:nth-child(odd){grid-column:1/-1}');
    // Relief 19 Nov: the picture keeps its natural size (never stretched past it), up to the column and 70dvh.
    expect(block).toContain('.py-player[data-test] .py-question-media img{width:auto;max-width:100%;max-height:min(70dvh,720px)');
    expect(block).not.toContain('.py-question-media img{width:100%');
    expect(block).toContain('.py-player[data-test] .py-test-empty svg{flex:none;width:32px;height:32px}');
    const tablet = block.slice(block.indexOf('@media (min-width:641px) and (max-width:1279px)'));
    expect(tablet).toMatch(/kit-zone-foot>\.lf-dock\{display:flex;flex-wrap:nowrap/);
    expect(tablet).toMatch(/lf-dock-status\{order:0;flex:1 1 0/);
    // #1 at 1366x768: the short-desktop block tightens the rows and spacing so all four rows fit with nothing to scroll.
    const short = block.slice(block.indexOf('@media (min-width:1280px) and (max-height:820px)'));
    expect(short).toContain('.py-player[data-test] .lf-brief-parts{gap:2px;padding-top:2px}');
    expect(short).toContain('.py-player[data-test] .kit-zone-body{padding-block:12px}');
  });
  // Round 4 F1 (Relief 18 Nov 16:20): below 1280 a keyboard-focused choice card clears the fixed dock's measured height.
  it('round 4 F1: a focused choice card keeps the fixed dock\'s measured height clear below it, below 1280 only', () => {
    const below = block.slice(block.indexOf('@media (max-width:1279px)'));
    const rule = '.py-player[data-test] .py-choice li{scroll-margin-top:calc(var(--py-bar-foot,0px) + 8px);scroll-margin-bottom:calc(var(--kit-dock-h,120px) + 12px)}';
    expect(below.slice(0, below.indexOf('\n}'))).toContain(rule);
    expect(below.slice(0, below.indexOf('\n}'))).toContain('.py-player[data-test] .py-choice :is(input,button){scroll-margin-bottom:calc(var(--kit-dock-h,120px) + 12px)}');
    expect(block.indexOf(rule)).toBe(block.lastIndexOf(rule));
    // showCard still brings the whole card (its li) into view, so the card's margin is the one that counts.
    const choiceCard = readFileSync(new URL('./components/ChoiceCard.tsx', import.meta.url), 'utf8');
    expect(choiceCard).toContain("event.currentTarget.closest?.('li')?.scrollIntoView?.({ block: 'nearest' })");
  });
  // Self-score 19 Nov (fixes 1-8 round): the finished test's stage and its main button.
  it('the score page: a clean desert stage on the card\'s row, 3:2 below 1600, and the main button in the phone\'s first screen', () => {
    // No meadow sky band or grass line around the desert; the picture fills the stage as in the lesson stage.
    expect(block).toContain('.py-player[data-test][data-done]>.py-scene{padding:0;background:none;box-shadow:none;border-radius:var(--radius-stage)}');
    expect(block).toContain('.py-player[data-test][data-done]>.py-scene .trek .trek-3d>.sprite-stage{width:100%;height:100%;min-height:0}');
    expect(block).toContain('.py-player[data-test][data-done]>.py-scene .trek .trek-3d .stage3d-sizer{height:100%}');
    // From 1024: the stage starts on the score card's row, and the card is 3/5 wide (four chips a row at 1366).
    const wide = block.slice(block.indexOf('.py-player[data-test][data-done]{grid-template-columns:minmax(0,3fr) minmax(0,2fr)}'));
    expect(block.slice(0, block.indexOf(wide)).trimEnd().endsWith('@media (min-width:1024px){')).toBe(true);
    expect(wide.slice(0, wide.indexOf('\n}'))).toContain('.py-player[data-test][data-done]>.py-scene{grid-row:2/span 2;align-self:start}');
    // 1600 and wider keep two even columns: that rule comes after the 3:2 one.
    expect(block.indexOf('.py-player[data-test][data-done]{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}')).toBeGreaterThan(block.indexOf(wide));
    // Phone: the action row sticks to the lower edge of the screen.
    const phone = block.slice(block.lastIndexOf('@media (max-width:640px)'));
    expect(phone.slice(0, phone.indexOf('\n}'))).toMatch(/\.py-player\[data-test\] \.py-test-result \.py-actions\{position:sticky;bottom:0;/);
  });
  // Relief 19 Nov 12:17 #1 / Owner ~12:45 "Test overview in Pong's panel": a 2K or TV screen fills Pong's empty panel.
  it('wide screens (1600x1000 and up): the overview chips stay one line and 48 px, and the task text is a size larger', () => {
    expect(TRY_INLINE).toBe('(min-width: 1600px) and (min-height: 1000px)');
    expect(block).toContain('.py-player[data-test] .py-test-marks[data-overview]{grid-template-columns:repeat(auto-fill,minmax(5.25rem,1fr))');
    expect(block).toContain('.py-player[data-test] .py-test-marks[data-overview] .py-test-chip-note{display:none}');
    expect(block).toContain('.py-player[data-test] .py-test-marks[data-overview] [data-here] .trace-btn{outline:3px solid var(--color-primary)');
    const wide = block.slice(block.indexOf('@media (min-width:1600px) and (min-height:1000px){'));
    expect(wide.slice(0, wide.indexOf('\n}'))).toContain('.py-player[data-test] .py-choice label{min-height:60px;font-size:1.1rem}');
    // Radios in the test's brand colour; score chip rows even when one says "not marked".
    expect(block).toContain('.py-player[data-test] .py-choice input[type=radio]{accent-color:var(--color-primary)}');
    expect(block).toContain('.py-player[data-test] .py-test-marks:has([data-mark=unmarked]){grid-auto-rows:1fr}');
    // Every chip fills its even row, so the gaps between rows stay even too.
    expect(block).toContain('.py-player[data-test] .py-test-marks:has([data-mark=unmarked]) .trace-btn{height:100%}');
  });
  // Relief 19 Nov 12:17 #5: from 1600 any lesson's done page laid the stage over the done cards.
  it('every lesson\'s done page: cards left, stage right on the cards\' row, two even columns from 1600', () => {
    const done = css.slice(css.indexOf('/* Every lesson\'s done page'), css.indexOf('/* HKICO full test (Relief 18 Nov 12:48'));
    expect(done).toContain('.py-player[data-done][data-done]>.py-scene{grid-row:2/span 2;align-self:start}');
    const from1600 = done.slice(done.indexOf('@media (min-width:1600px){'));
    expect(from1600).toContain('.py-player[data-done]{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}');
    expect(from1600).toContain('.py-player[data-done]>.py-done{grid-column:1;grid-row:2/span 2}');
    expect(from1600).toContain('.py-player[data-done][data-done]>.py-scene{grid-column:2}');
    expect(done).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
  it('uses tokens only for colour', () => {
    expect(block).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
});

// D3 + the source label (Relief 18 Nov 11:27, Owner 11:33 "Hide it from students"): a full test's bilingual prompt shows
// one line per language in the reading font, and the player never shows where a question comes from.
// Entirely invented text, never derived from supplied exam content.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { examLines, Prose, ProseContext } from './components/Prose.tsx';
import { PyStepsPlayer } from './PyStepsPlayer.tsx';
import { syntheticMediaLesson } from './synthetic-media.test-fixture.ts';
import type { PyStepsLesson } from './pysteps/types.ts';
import { pyCopy } from './pysteps/copy.ts';

const exam = (text: string, locale: 'en' | 'th') =>
  renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale, words: null, learner: '', exam: true } }, createElement(Prose, { text })));

describe('examLines: an English line and its Thai line, each on its own', () => {
  it('splits an English question from the Thai one after it', () => {
    expect(examLines('Which synthetic sprite moves first? ตัวละครสมมุติตัวไหนขยับก่อน')).toEqual([
      { text: 'Which synthetic sprite moves first?', lang: 'en' }, { text: 'ตัวละครสมมุติตัวไหนขยับก่อน', lang: 'th' }]);
  });
  it('shows a word repeated where the two sentences meet once', () => {
    expect(examLines('Press the synthetic green flag. flag กดธงสมมุติสีเขียว')).toEqual([
      { text: 'Press the synthetic green flag.', lang: 'en' }, { text: 'กดธงสมมุติสีเขียว', lang: 'th' }]);
  });
  it('keeps a code word inside a Thai sentence in that sentence', () => {
    expect(examLines('What is the synthetic score? ตัวแปร score สมมุติมีค่าเท่าไร')).toEqual([
      { text: 'What is the synthetic score?', lang: 'en' }, { text: 'ตัวแปร score สมมุติมีค่าเท่าไร', lang: 'th' }]);
    expect(examLines('ตัวแปร score สมมุติมีค่าเท่าไร')).toEqual([{ text: 'ตัวแปร score สมมุติมีค่าเท่าไร', lang: 'th' }]);
  });
  it('splits an English sentence after a Thai one, and leaves English alone', () => {
    expect(examLines('แมวสมมุติเดินกี่ก้าว How many synthetic steps?')).toEqual([
      { text: 'แมวสมมุติเดินกี่ก้าว', lang: 'th' }, { text: 'How many synthetic steps?', lang: 'en' }]);
    expect(examLines('Only a synthetic English line.')).toEqual([{ text: 'Only a synthetic English line.', lang: 'en' }]);
  });
});

describe('exam prose renders each language on a line of its own, never in the code font', () => {
  it('two lines, each with its lang, no code chip, in both locales', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = exam('What is the synthetic score? ตัวแปร score สมมุติมีค่าเท่าไร', locale);
      expect(html).toBe('<span class="prose-exam-line" lang="en">What is the synthetic score?</span><span class="prose-exam-line" lang="th">ตัวแปร score สมมุติมีค่าเท่าไร</span>');
      expect(html).not.toContain('<code');
    }
  });
  it('a Thai choice with an English word stays in the reading font', () => {
    expect(exam('ตัวละคร sprite สมมุติ A', 'th')).not.toContain('<code');
  });
});

describe('a full test in the player', () => {
  const source = { en: 'Synthetic paper, question 1', th: 'ข้อสอบสมมุติ ข้อ 1' };
  const ask = 'Which synthetic sprite moves first? ตัวละครสมมุติตัวไหนขยับก่อน';
  const lesson = (full: boolean): PyStepsLesson => ({
    ...syntheticMediaLesson, ...(full ? { navigation: 'full-test' as const } : {}),
    steps: syntheticMediaLesson.steps.map(step => ({ ...step, source, prompt: { en: ask, th: ask }, task: { ...step.task!, goal: { en: ask, th: ask } },
      ask: step.ask.kind === 'choice' ? { ...step.ask, options: step.ask.options.map(option => ({ ...option, text: { en: `Synthetic sprite ${option.id}`, th: `ตัวละคร sprite สมมุติ ${option.id}` } })) } : step.ask })),
  });
  const page = (full: boolean, locale: 'en' | 'th') => renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: lesson(full), locale }));

  it('hides the source label from students (Owner 11:33), which a practice lesson still shows', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = page(true, locale);
      expect(html).not.toContain('py-source'); expect(html).not.toContain(source[locale]);
      expect(page(false, locale)).toContain(source[locale]);
    }
  });
  it('shows the prompt as an English line and a Thai line, and Thai choices without code chips', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = page(true, locale);
      expect(html).toContain('<span class="prose-exam-line" lang="en">Which synthetic sprite moves first?</span>');
      expect(html).toContain('<span class="prose-exam-line" lang="th">ตัวละครสมมุติตัวไหนขยับก่อน</span>');
    }
    expect(page(true, 'th')).not.toContain('>sprite</code>');
  });
  // D2 (Relief 11:27): the phone bar kept the whole "being checked" sentence as a narrow column beside Next. The bar now
  // says it in a few words. Round 3 #1 (Relief 18 Nov 14:03): a full test says it twice, not three times: the bar's short
  // line and the How to check row. The card's own note is gone, which frees a row for the task parts at 1366 and 1440.
  it('a question being checked: a short line in the action bar and the How to check row, no extra note on the card', () => {
    const held: PyStepsLesson = { ...lesson(true), steps: lesson(true).steps.map(step => ({ ...step, assessment: 'withheld' as const })) };
    for (const locale of ['en', 'th'] as const) {
      const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: held, locale }));
      // R4 (Relief 12:48): Thai text is wrapped in <Phrases> spans, so read the status with its tags stripped.
      const status = /<p class="lf-dock-status"[^>]*>(.*?)<\/p>/.exec(html)?.[1]?.replace(/<[^>]+>/g, '');
      expect(status).toBe(pyCopy[locale].assessmentWithheldDock);
      expect(status!.length).toBeLessThanOrEqual(32);
      expect(html).not.toContain('data-round="held"');
      const text = html.replace(/<[^>]+>/g, '');
      // Owner 20 Nov (rule 18): 4-part task block (heldCheck) dropped; dock says it short
      expect(text).not.toContain(pyCopy[locale].assessmentWithheld);
    }
  });
});

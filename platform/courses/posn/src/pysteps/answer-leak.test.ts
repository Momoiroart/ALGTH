import { describe, expect, it } from 'vitest';
import { pyStepLessons } from './lessons.ts';
import { hkicoPy3L2 } from './hkico-py3-l2.ts';

// The answer-leak rule (Owner 20 Oct 22:07, C3; hint rule: the answer only from hint 2 on). A choice note shows as soon as
// its card is judged, on the first wrong try (PyStepsPlayer: notes), so no note may name a card or give the right answer:
// it points at the idea instead ("count the positions, not the items").
const NAMES_A_CARD = [
  /\b(card|option|choice|answer)\s+[A-E]\b/i,
  // "same as B" / "like B" names a card; "the same 4 spaces as A" (A = a printed line, posn-py2-l1) does not.
  /\b(same as|like)\s+[A-E](?=[\s.,:)]|$)/i,
  /\b[A-E]\s+(matches|is right|is correct|is the answer)\b/i,
  /(ข้อ|ตัวเลือก|การ์ด|คำตอบ)\s*[A-Eก-ง](?=[\s.,)]|$)/,
  /\b(right|correct) (answer|card|option)\b/i,
  /คำตอบที่ถูก/,
];

describe('HKICO while prediction wrong-choice guidance', () => {
  // This lesson-specific guard catches the disclosed terminal state, not every possible semantic leak.
  const terminalState = /\bn\s*=\s*3\b|\b3\s*<\s*3\b|\bprint\s+shows\s+3\b|print\s*แสดง\s*3/;
  const step = hkicoPy3L2.steps.find(step => step.id === 'predict')!;
  if (step.ask.kind !== 'choice') throw new Error('Expected prediction choices');
  const wrongChoices = step.ask.options.filter(option => option.id !== 'c');

  it.each(['en', 'th'] as const)('%s wrong notes do not disclose the terminal value', locale => {
    expect(wrongChoices.map(option => option.id)).toEqual(['a', 'b', 'd', 'e']);
    for (const option of wrongChoices) expect(option.note[locale]).not.toMatch(terminalState);
  });

  it.each([
    'The loop stops only when n < 3 is False, and that first happens at n = 3.',
    'ลูปหยุดก็ต่อเมื่อ n < 3 เป็น False ซึ่งเกิดครั้งแรกตอน n = 3',
    'At n = 3 the condition 3 < 3 is False, so the body does not run again.',
    'ตอน n = 3 เงื่อนไข 3 < 3 เป็น False ส่วนในลูปจึงไม่ทำงานอีก',
  ])('catches the historical numerical disclosure: %s', note => {
    expect(note).toMatch(terminalState);
  });
});

describe('choice notes never give the answer before hint 2', () => {
  const offenders = pyStepLessons.flatMap(lesson => lesson.steps.flatMap(step => step.ask.kind !== 'choice' ? [] : step.ask.options.flatMap(option =>
    (['en', 'th'] as const).filter(locale => NAMES_A_CARD.some(pattern => pattern.test(option.note[locale])))
      .map(locale => `${lesson.id} ${step.id} ${option.id} ${locale}: ${option.note[locale]}`))));
  it('no note names a card or the right answer', () => { expect(offenders).toEqual([]); });
  it('the check itself catches the 20 Oct leak', () => {
    expect(NAMES_A_CARD.some(pattern => pattern.test('Card A matches.'))).toBe(true);
    expect(NAMES_A_CARD.some(pattern => pattern.test('ข้อ A ตรง'))).toBe(true);
    expect(NAMES_A_CARD.some(pattern => pattern.test('Same as B: the count is never checked.'))).toBe(true);
    // A note about this question ("ข้อนี้") or a pointer is fine.
    expect(NAMES_A_CARD.some(pattern => pattern.test('ข้อนี้ a ได้ค่าแรกของแต่ละคู่ คือตำแหน่ง'))).toBe(false);
  });
});

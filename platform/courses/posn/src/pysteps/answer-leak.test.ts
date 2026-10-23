import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pyStepLessons } from './lessons.ts';
import type { PyOption } from './types.ts';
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

// The Owner 21 Oct 17:45 (all 55 lessons): a wrong card's note may not state or compute the right card's value, in th or
// en. It reads the right ids from the build keys (../../pysteps-keys, never bundled) and flags a wrong note that
// (a) says the right number in a result phrase ("= 6", "prints 6", "แสดง 6"), (b) computes it ("3 + 2 + 1"),
// (c) lists the right card's numbers in order ("1, 3, 5, 7, 9"), or (d) repeats a right card's own words or code line.
// shortcut: a bare number or a word answer like "True" is not checked (notes quote the code: "0 < 3 is True"); a
// reviewer still reads those.
const NUMBER = /-?\d+(?:\.\d+)?/g;
const RESULT = String.raw`(?:=|\b(?:is|are|shows?|prints?|gives?|becomes?|makes?|equals?|reaches|total(?:s| is)?|ends? (?:at|with)|stops? at)|แสดง|ได้|เป็น|เท่ากับ|พิมพ์|คือ|ขึ้น|รวม)\s*`;
const evaluate = (expression: string) => {
  // + and - over terms of * and × (no brackets): enough for the sums and products notes write.
  const terms = expression.replace(/\s+/g, '').match(/[-+]?[^-+]+/g) ?? [];
  return terms.reduce((total, term) => total + term.split(/[*×]/).reduce((product, factor) => product * Number(factor), 1), 0);
};
// Answers said in other words: a note on another card may not say the program never stops or raises an error when
// that is the right card ("the loop never ends" on the "bank full" card).
const KINDS = [/never (?:stops|ends)|runs forever|forever|infinite|ไม่มีวัน(?:หยุด|จบ)|ตลอดไป|ไม่รู้จบ/i, /\berror\b|ข้อผิดพลาด/i];
const flat = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').replace(/[.。]+$/, '').trim();
function noteLeaks(note: string, right: string, own: string): string | undefined {
  const nums = right.match(NUMBER) ?? [];
  if (/^\s*-?\d+(?:\.\d+)?\s*$/.test(right)) {
    const value = Number(right);
    const escaped = right.trim().replace(/[.-]/g, '\\$&');
    if (new RegExp(`${RESULT}${escaped}(?!\\d|\\.\\d|,\\s*\\d)`, 'i').test(note)) return 'states the value';
    for (const [expression] of note.matchAll(/-?\d+(?:\s*[-+*×]\s*-?\d+)+/g)) if (evaluate(expression) === value) return `computes it (${expression})`;
    // "the last round still adds 6" on the 12 card: 12 + 6 is the answer.
    if (/^\s*-?\d+\s*$/.test(own)) for (const [, more] of note.matchAll(/(?:\badds?|\bplus|บวก(?:อีก)?)\s*(\d+)/gi)) if (Number(own) + Number(more) === value) return `gives the missing ${more}`;
    return undefined;
  }
  for (const kind of KINDS) if (kind.test(right) && !kind.test(own) && kind.test(note)) return `says it ${kind.source}`;
  if (nums.length >= 2) {
    const said = (note.match(NUMBER) ?? []).join(' ');
    if (` ${said} `.includes(` ${nums.join(' ')} `)) return 'lists its numbers';
  }
  const mine = new Set(own.split('\n').map(flat));
  for (const line of right.split('\n').map(flat)) if (line.length >= 6 && !mine.has(line) && /[a-zก-๙]/.test(line) && flat(note).includes(line)) return `repeats "${line}"`;
  return undefined;
}

describe('a wrong card\'s note never states or computes the right card (th and en)', () => {
  const offenders = pyStepLessons.flatMap(lesson => {
    const answers = (JSON.parse(readFileSync(new URL(`../../pysteps-keys/${lesson.id}.json`, import.meta.url), 'utf8')) as { answers: Record<string, string> }).answers;
    return lesson.steps.flatMap(step => {
      if (step.ask.kind !== 'choice') return [];
      const rightIds = answers[step.id]!.split(',');
      const shown = (option: PyOption, locale: 'en' | 'th') => option.text?.[locale] ?? option.code ?? '';
      const rights = step.ask.options.filter(option => rightIds.includes(option.id));
      return step.ask.options.filter(option => !rightIds.includes(option.id)).flatMap(option => (['en', 'th'] as const).flatMap(locale => rights.flatMap(right => {
        const why = noteLeaks(option.note[locale], shown(right, locale), shown(option, locale));
        return why ? [`${lesson.id} ${step.id} ${option.id} ${locale} (${why}): ${option.note[locale]}`] : [];
      })));
    });
  });
  it('no wrong note gives the answer', () => { expect(offenders).toEqual([]); });
  it.each([
    ['x = 1 gives 3 rounds, x = 2 gives 2, x = 3 gives 1: 3 + 2 + 1 = 6.', '6'],
    ['range(1, 4) gives x = 1, 2, 3; for each x, y runs from x to 3: 3 + 2 + 1 rounds.', '6'],
    ['The loop stops only when n < 3 is False, and that first happens at n = 3.', '3'],
    ['print แสดง 3', '3'],
    ['Its factors are 1, 3, 5, 7, 9.', '1\n3\n5\n7\n9'],
    ['So the new numbers are 3, 4, 7.', '[3, 4, 7]'],
    ['Here the loop never ends.', 'The loop never ends'],
    ['That line is after the loop, and the loop never ends.', 'It never stops'],
    ['บรรทัดนั้นอยู่หลังลูป แต่ลูปไม่มีวันจบ', 'ไม่มีวันหยุด'],
  ])('catches the 21 Oct leak: %s', (note, right) => { expect(noteLeaks(note, right, '')).toBeDefined(); });
  it('catches the missing addend on the short card', () => {
    expect(noteLeaks('3 + 4 + 5 stops one round early: the round that starts with i = 5 still runs and adds 6.', '18', '12')).toBeDefined();
  });
  it.each([
    ['That is 3 × 3, as range(1, 4) inside would give.', '6'],
    ['0 < 3 is True, so the body runs.', '3'],
    ['range(1, 4) gives x = 1, 2, 3.', '1'],
  ])('lets an idea note pass: %s', (note, right) => { expect(noteLeaks(note, right, '')).toBeUndefined(); });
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

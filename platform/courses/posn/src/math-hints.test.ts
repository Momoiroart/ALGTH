// The Owner's math hints (3 Oct: "Full solution in hint 2"): each hint has numbered math steps under its sentence. Hint
// 1's give the idea, rule or formula and never the answer; hint 2's are the full solution, ending with the run's answer.
// Every result in them is filled from the compiled run, and every equation in them holds.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { boxed, numberAnswer } from './box.ts';
import { traceLessons } from './lessons.ts';
import { answerFacts, expectedSets, setText } from './sets.ts';
import { TracePlayground } from './TracePlayground.tsx';
import { deriveRounds, fill, lessonLines, lines, traceFacts } from './trace-core.ts';
import type { Copy, Locale } from './types.ts';

const all = await Promise.all(traceLessons.map(async raw => {
  const original = await raw.trace(); const { lesson, trace } = boxed(raw, original);
  const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
  const facts: Record<string, string | number> = { ...traceFacts(trace, rounds, lesson.table), ...answerFacts(raw, original) };
  const steps = (k: 0 | 1, locale: Locale) => (raw.hints[k].math ?? []).map(step => fill(step[locale], facts));
  return { raw, original, facts, steps };
}));
/** Every lesson, done in three reviewed batches by topic module (the Owner, 3 Oct): Loops 1-16, Nested loops 17-26, then
 * Nested loops 27-36 and Arrays and strings 37. */
const done = all;
/** The text as a whole word or number (not part of a longer one). */
const word = (text: string) => new RegExp(`(^|[^\\w])${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\w]|$)`);

/** What a lesson's answer is, as text: each printed line, the number, each part's set, each part's value, the boxes. */
function answerTexts({ raw, original, facts }: (typeof all)[number]): string[] {
  const answer = raw.answer;
  if (!answer) return lines(original.stdout, raw.spacing).map(line => line.trim());
  if (answer.kind === 'sets') return expectedSets(answer, original).map(setText);
  // E21: the first box's value and the step the two boxes make ("ch = 'B'", "j − m = 1").
  if (answer.kind === 'boxes') {
    const first = (raw.boxes ?? []).findIndex(box => box.var === answer.first);
    return [`${answer.first} = ${facts[`box${first + 1}`]}`, `${answer.step[0]} − ${answer.step[1]} = ${facts.step}`];
  }
  const value = numberAnswer(raw, original);
  if (value !== null) return [String(value)];
  return Object.entries(facts).filter(([key]) => /^(part|row)\d+$/.test(key)).map(([, value]) => String(value));
}

/**
 * The value of an arithmetic expression as the steps write it (numbers, + − - × ÷ * / %, brackets; a 'X' is its code),
 * or null.
 */
function evaluate(expression: string): number | null {
  const js = expression.trim().replace(/[−–]/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
  if (!/\d/.test(js) || !/^[\d\s+\-*/%().]+$/.test(js)) return null;
  try { const value = Function(`"use strict"; return (${js});`)() as unknown; return typeof value === 'number' && Number.isFinite(value) ? value : null; } catch { return null; }
}
const ARITH = /[\d\s+\-−–×÷*/%().]/;
/**
 * Each `a = b` in a step whose sides are both arithmetic: the expression right before a lone '=' and the one right after
 * it, stopping at a bracket the side does not close or open itself. A side glued to a word ("ch1 = …" would read 1) or
 * cut by an ellipsis ("… + 10 = …") is a fragment, and is skipped; so is one that does not evaluate ("= 7 × k").
 */
export function equations(step: string): [string, string][] {
  const text = step.replace(/'(.)'/g, (_, char: string) => String(char.charCodeAt(0)));
  const parts = text.split(/(?<![=<>!])=(?!=)/);
  const out: [string, string][] = [];
  for (let k = 0; k + 1 < parts.length; k++) {
    const left = parts[k]; const right = parts[k + 1];
    // Scanning out from the '=', a bracket that the side never closes ends it: "67 (−2%5 = …" gives 67 to the '=' before.
    let s = left.length; const closes: number[] = [];
    while (s > 0 && ARITH.test(left[s - 1])) {
      const char = left[s - 1];
      if (char === ')') closes.push(s - 1); else if (char === '(') { if (!closes.length) break; closes.pop(); }
      s--;
    }
    if (closes.length) s = closes[0] + 1;
    let e = 0; const opens: number[] = [];
    while (e < right.length && ARITH.test(right[e])) {
      const char = right[e];
      if (char === '(') opens.push(e); else if (char === ')') { if (!opens.length) break; opens.pop(); }
      e++;
    }
    if (opens.length) e = opens[0];
    const glued = (char: string | undefined, beside: string | undefined) => !!char && /\w/.test(char) && beside !== undefined && beside !== ' ';
    const nearBefore = left.slice(0, s).trimEnd().at(-1); const nearAfter = right.slice(e).trimStart()[0];
    if (nearBefore === '…' || nearAfter === '…' || glued(left[s - 1], left[s]) || glued(right[e], right[e - 1])) continue;
    const a = left.slice(s).trim(); const b = right.slice(0, e).trim();
    if (/\d/.test(a) && /\d/.test(b)) out.push([a, b]);
  }
  return out;
}

describe('the math under each hint (the Owner, 3 Oct)', () => {
  it('every lesson has steps under both hints, in both languages, with every {slot} filled', () => {
    expect(done.length).toBe(37);
    expect([...new Set(done.map(({ raw }) => raw.module))].sort()).toEqual(['posn-arrays-strings', 'posn-loops', 'posn-nested-loops']);
    for (const { raw, steps } of done) {
      expect([raw.hints[0].math?.length ?? 0, raw.hints[1].math?.length ?? 0].map(n => n >= 1), raw.id).toEqual([true, true]);
      expect(raw.hints[1].math!.length, raw.id).toBeGreaterThanOrEqual(2);
      for (const hint of raw.hints) for (const step of hint.math ?? []) expect([step.en.trim().length > 0, step.th.trim().length > 0], raw.id).toEqual([true, true]);
      // A slot is {name} with a small first letter; a set such as {Q} is part of the answer.
      for (const locale of ['en', 'th'] as const) for (const k of [0, 1] as const) for (const step of steps(k, locale)) expect(step, raw.id).not.toMatch(/\{[a-z]\w*\}/);
    }
  });
  it('hint 2’s steps are the full solution: they end with the run’s answer (EN and TH)', () => {
    for (const lesson of done) for (const locale of ['en', 'th'] as const) {
      const solution = lesson.steps(1, locale).join('\n');
      const answer = lesson.raw.answer;
      if (!answer) expect(solution, lesson.raw.id).toContain(String(lesson.facts.output));
      else if (answer.kind === 'blank') expect(solution, lesson.raw.id).toContain(`□ = ${lesson.facts.box}`);
      else for (const text of answerTexts(lesson)) expect(solution, lesson.raw.id).toMatch(word(text));
    }
  });
  it('hint 1’s steps give the idea, never the answer (EN and TH)', () => {
    for (const lesson of done) for (const locale of ['en', 'th'] as const) {
      const idea = lesson.steps(0, locale).join('\n');
      // A printed line that is only a one- or two-digit number or one character is checked as part of the whole output,
      // as in lessons.test: the code shows such numbers and letters anyway (2561 Q5 prints 4, 6 and 8, and line 10 reads
      // %4; 2560 Q4 prints H, A, A and H, and line 19 reads 'A' + sum).
      const hidden = lesson.raw.answer ? answerTexts(lesson) : [...answerTexts(lesson).filter(line => !/^(?:\d{1,2}|.)$/.test(line)), String(lesson.facts.output)];
      for (const text of hidden) expect(idea, `${lesson.raw.id}: ${text}`).not.toMatch(word(text));
      for (const wrong of lesson.raw.forbidden) expect(idea, lesson.raw.id).not.toMatch(word(wrong));
    }
  });
  it('every equation in the steps holds (EN and TH)', () => {
    let checked = 0;
    for (const lesson of done) for (const locale of ['en', 'th'] as const) for (const k of [0, 1] as const) {
      for (const step of lesson.steps(k, locale)) for (const [a, b] of equations(step)) {
        const [left, right] = [evaluate(a), evaluate(b)];
        if (left === null || right === null) continue;
        checked++;
        expect(Math.abs(left - right), `${lesson.raw.id}: ${a} = ${b} in "${step}"`).toBeLessThan(1e-9);
      }
    }
    expect(checked).toBeGreaterThan(400);
    // The reader skips fragments and reads chars as their codes.
    expect(equations("0 + 1 + … + 10 = 11 × 10 ÷ 2 = 55, and 'A' + 2 = 'C' (−2%5 = −2), ch1 = 'A' + 19 = 'T', y = 3 × x − 5"))
      .toEqual([['11 × 10 ÷ 2', '55'], ['65 + 2', '67'], ['−2%5', '−2'], ['65 + 19', '84']]);
  });
  it('the page shows each hint’s steps as a numbered list under its sentence, named for a screen reader', () => {
    for (const { raw, original } of done.slice(0, 4)) for (const locale of ['en', 'th'] as const) {
      const html = renderToStaticMarkup(createElement(TracePlayground, { lesson: raw, locale, trace: original, initialHints: 2 }));
      const lists = [...html.matchAll(/<ol class="trace-math" aria-label="([^"]+)">([\s\S]*?)<\/ol>/g)];
      expect(lists.map(match => match[1]), raw.id).toEqual(locale === 'en' ? ['The math for hint 1, step by step', 'The math for hint 2, step by step'] : ['คณิตศาสตร์ของคำใบ้ที่ 1 ทีละขั้น', 'คณิตศาสตร์ของคำใบ้ที่ 2 ทีละขั้น']);
      expect(lists.map(match => (match[2].match(/<li>/g) ?? []).length), raw.id).toEqual([raw.hints[0].math!.length, raw.hints[1].math!.length]);
      // Filled from the run: hint 2's list states the output, and no slot is left.
      const shown = lists[1][2].replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
      expect(shown, raw.id).toContain(String(done.find(entry => entry.raw.id === raw.id)!.facts.output));
      expect(shown, raw.id).not.toMatch(/\{[a-z]\w*\}/);
      // Hint 1 only: one list.
      const one = renderToStaticMarkup(createElement(TracePlayground, { lesson: raw, locale, trace: original, initialHints: 1 }));
      expect((one.match(/<ol class="trace-math"/g) ?? []).length, raw.id).toBe(1);
    }
  });
});

/** Every math step of a lesson, for the guards in other test files. */
export const mathSteps = (hints: readonly { math?: readonly Copy[] }[]): Copy[] => hints.flatMap(hint => hint.math ?? []);

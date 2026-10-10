// Brackets show what is worked out first (the Owner, 10 Oct 12:57): in our math (hints, worked steps, the far-round
// sum), a product or quotient next to + or − at the same bracket level is in brackets: "(6 × 49) + (75 × (0 + 1 + 2))".
// Same-operation chains (2 + 5 + 10) need none. Only spaced math operators count, so C written in a line (x%3, x+y,
// (x*y)%3) is never read as our math and stays exactly as the lesson prints it.
import { describe, expect, it } from 'vitest';
import { traceLessons } from './lessons.ts';
import { farSum } from './stage/jump.ts';

// A spaced / is a list's separator in our prose (the matrix rows "0 1 2 3 / 1 2 3 4"), not division: ÷ is.
const ADD = /^ [+−-] /; const MUL = /^ [×÷%*] /;
/** Each bracket group (at every depth) of each clause that mixes a spaced + or − with a spaced ×, ÷ or %. */
export function unbracketed(text: string): string[] {
  const found: string[] = [];
  for (const clause of text.split(/=|,|;|:|→|\bso\b|\band\b|\bthen\b|และ|ดังนั้น|จึง|แล้ว| ส่วน /)) {
    // groups[d]: the operators met at depth d inside the bracket now open at that depth.
    const groups: { add: boolean; mul: boolean; start: number }[] = [{ add: false, mul: false, start: 0 }];
    const close = (end: number) => { const group = groups.pop()!; if (group.add && group.mul) found.push(clause.slice(group.start, end).trim()); };
    for (let i = 0; i < clause.length; i++) {
      const c = clause[i];
      if (c === '(') groups.push({ add: false, mul: false, start: i });
      else if (c === ')' && groups.length > 1) close(i + 1);
      else if (c === ' ') {
        const rest = clause.slice(i, i + 3); const group = groups[groups.length - 1];
        if (ADD.test(rest)) group.add = true; else if (MUL.test(rest)) group.mul = true;
      }
    }
    while (groups.length) close(clause.length);
  }
  return found;
}

describe('brackets show what is worked out first (the Owner, 10 Oct 12:57)', () => {
  it('the checker: a mix needs brackets, a chain or a bracketed product does not, C stays C', () => {
    expect(unbracketed('6 × 49 + 75 × (0 + 1 + 2) = 294 + 225')).toHaveLength(1);
    expect(unbracketed('(6 × 49) + (75 × (0 + 1 + 2)) = 294 + 225')).toEqual([]);
    expect(unbracketed('(4 + 2 × 6)%4 = 16%4 = 0')).toEqual(['(4 + 2 × 6)']);
    expect(unbracketed('2 + 5 + 10 + 0 = 17, and 2 × (0 + 1 + … + n)')).toEqual([]);
    expect(unbracketed('line 10 checks (z+x)%4 == 1 and (x*y)%3 == 0')).toEqual([]);
  });
  it('every lesson’s math lines, in both languages', () => {
    const found = traceLessons.flatMap(lesson => lesson.hints.flatMap((hint, h) => (hint.math ?? []).flatMap((line, k) =>
      (['en', 'th'] as const).flatMap(locale => unbracketed(line[locale]).map(part => `${lesson.id} hint ${h + 1} math ${k + 1} ${locale}: ${part}`)))));
    expect(found).toEqual([]);
  });
  it('the far-round sum puts brackets round its products', () => {
    for (const sum of [farSum({ kind: 'step', d: 1 }, 4, 61), farSum({ kind: 'step', d: -3 }, 10, 5), farSum({ kind: 'grow', c: 8, e: 2 }, 20, 3),
      farSum({ kind: 'cycle', deltas: [1, 2, -3] }, 5, 7)]) expect(unbracketed(sum ?? ''), sum ?? '').toEqual([]);
  });
});

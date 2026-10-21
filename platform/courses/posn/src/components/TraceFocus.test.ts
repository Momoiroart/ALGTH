import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { posn2560q1 as lesson } from '../lessons/theory2560.ts';
import { codeLines, deriveRounds, states, serializeWorksheet, parseWorksheet } from '../trace-core.ts';
import { TracePlayground } from '../TracePlayground.tsx';
import { checkedRound, focusColumns, roundExplanation, sameCheckedRow, TraceFocus } from './TraceFocus.tsx';
import { copyFor } from './shared.ts';
const trace = await lesson.trace();
const code = codeLines(lesson.code);
const rounds = deriveRounds(trace, lesson.table, code);
const ctx = { id: lesson.id, locale: 'en' as const, t: copyFor('en', lesson), lesson, trace, rounds, code, memory: states(trace) };
const rows = [['1', 'working', '2', '3'], ['2', '99', '6', '4']];
describe('Q1 same-frame first slice', () => {
  it('checks end values without replacing or silently grading the intermediate draft', () => {
    expect(focusColumns).toEqual([0, 3, 2]);
    expect(roundExplanation(ctx, 2).map(event => event.text)).toEqual(['y: 3 → 4', 'sum: 2 → 6', 'y: 4 → 5']);
    const original = structuredClone(rows);
    expect(checkedRound(ctx, 2, rows[1])).toEqual([true, false, true]);
    expect(checkedRound(ctx, 2, ['2', '99', '6', '5'])).toEqual([true, true, true]);
    expect(rows).toEqual(original);
    expect(sameCheckedRow(rows[1], [...rows[1]])).toBe(true);
    expect(sameCheckedRow(rows[1], ['2', '99', '6', '5'])).toBe(false);
    expect(sameCheckedRow(rows[1], ['2', '', '6', '4'])).toBe(false);
    const sheet = { ...parseWorksheet('', lesson.table), rows };
    expect(parseWorksheet(serializeWorksheet(sheet), lesson.table).rows).toEqual(rows);
  });
  it('renders only one editable round, keeps intermediate working labelled, no before/after before Check', () => {
    const html = renderToStaticMarkup(createElement(TraceFocus, { ctx, rows, onEdit() {}, onAdd() {}, predicted: true, submitted: false, prediction: null, answer: null, tools: null, result: null, stage: (_row, checked, explanation) => `${checked}:${explanation}` }));
    expect(html).toContain('Lesson map');
    expect(html).toContain('Round 2 of 11');
    expect(html).toContain('Check this round');
    expect(html.match(/<input/g)).toHaveLength(4);
    expect(html).toContain('Working: y before sum');
    expect(html).not.toContain('See why');
    expect(html).not.toContain('→');
    expect(html).not.toContain('trace-table');
    expect(html).not.toContain('aria-invalid');
  });
  it('keeps the new map local to Q1 in Thai and English and does not expose final output', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = renderToStaticMarkup(createElement(TracePlayground, { lesson, trace, locale }));
      expect(html).toContain('trace-focus-card');
      expect(html).not.toContain('trace-table');
      expect(html).not.toMatch(/\b110\b/);
      expect(html).not.toContain('trace-focus-why');
    }
  });
});

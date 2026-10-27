import { document as page, find, reactProps, resetDom, settle } from '../scratch-dom.test-helper.ts';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { posn2560q1 as lesson, posn2560q4 } from '../lessons/theory2560.ts';
import { posn2562q2 } from '../lessons/theory2562.ts';
import { posn2564q6 } from '../lessons/theory2564.ts';
import { traceLessons } from '../lessons.ts';
import { codeLines, deriveRounds, fill, states, serializeWorksheet, parseWorksheet } from '../trace-core.ts';
import { focusText } from '../focus-copy.ts';
import { TracePlayground } from '../TracePlayground.tsx';
import { checkedRound, focusPlan, focusView, roundExplanation, sameCheckedRow, TraceFocus, type FocusView } from './TraceFocus.tsx';
import { cFamily, cRecipe } from '../stage/c.ts';
import { rowViews } from '../stage/run.ts';
import { roundStates } from '../stage/scene.ts';
import { copyFor } from './shared.ts';
const trace = await lesson.trace();
const code = codeLines(lesson.code);
const rounds = deriveRounds(trace, lesson.table, code);
const ctx = { id: lesson.id, locale: 'en' as const, t: copyFor('en', lesson), lesson, trace, rounds, code, memory: states(trace) };
const rows = [['1', 'working', '2', '3'], ['2', '99', '6', '4']];
const look = (on: boolean) => (on ? page.documentElement.setAttribute('data-look', 'v2') : page.documentElement.removeAttribute('data-look'));
afterEach(() => look(false));
describe('the same-frame card', () => {
  it('checks end values without replacing or silently grading the intermediate draft', () => {
    const plan = focusPlan(lesson.table);
    expect(plan).toEqual({ checked: [0, 3, 2], working: [1] });
    expect(roundExplanation(ctx, 2).map(event => event.text)).toEqual(['y: 3 → 4', 'sum: 2 → 6', 'y: 4 → 5']);
    const original = structuredClone(rows);
    expect(checkedRound(ctx, 2, rows[1]!, plan.checked)).toEqual([true, false, true]);
    expect(checkedRound(ctx, 2, ['2', '99', '6', '5'], plan.checked)).toEqual([true, true, true]);
    expect(rows).toEqual(original);
    expect(sameCheckedRow(rows[1]!, [...rows[1]!])).toBe(true);
    expect(sameCheckedRow(rows[1]!, ['2', '99', '6', '5'])).toBe(false);
    expect(sameCheckedRow(rows[1]!, ['2', '', '6', '4'])).toBe(false);
    const sheet = { ...parseWorksheet('', lesson.table), rows };
    expect(parseWorksheet(serializeWorksheet(sheet), lesson.table).rows).toEqual(rows);
  });
  it('card 6 M3: the game reads only checked rounds, which stay walked after Next; a blank working box is a dash', () => {
    const plan = focusPlan(lesson.table); const ex = lesson.table.example; const columns = lesson.table.columns;
    const real = rounds.rows.map(round => columns.map(column => round.cells[column.id]?.value ?? ''));
    const mine = [real[ex]!.map((value, c) => (plan.working.includes(c) ? '' : value)), real[ex + 1]!];
    const checks = { [ex]: { values: [...mine[0]!], marks: checkedRound(ctx, ex, mine[0]!, plan.checked) } };
    const view = focusView(ctx, mine, checks, plan.checked, 3);
    expect(view.sent[ex]).toEqual(columns.map(() => true));
    expect(view.rows[ex]![plan.working[0]!]).toBe('—');
    expect(view.sent[ex + 1]).toEqual(columns.map(() => null));
    expect(view.sent.slice(0, ex).flat().every(mark => mark === null)).toBe(true);
    const recipe = cRecipe(lesson, code);
    const states = roundStates({ recipe: { ...recipe, sent: view.sent, cells: recipe.cells.map(cell => ({ ...cell, recipe: undefined })) }, family: cFamily, rows: view.rows, row: ex + 1, col: 3, example: ex, chars: new Set(), charTargets: columns.map(() => false), settled: () => false });
    expect(states[ex]).toBe('walked');
    // A changed box drops its round's check: no mark leaks from an old Check.
    expect(focusView(ctx, [['9', ...mine[0]!.slice(1)], mine[1]!], checks, plan.checked, 3).sent[ex]).toEqual(columns.map(() => null));
  });
  it('Relief 27 Oct 11:41: a typed unchecked box is never marked by the check; it marks itself live from the code', () => {
    const plan = focusPlan(lesson.table); const ex = lesson.table.example; const columns = lesson.table.columns; const w = plan.working[0]!;
    const real = rounds.rows.map(round => columns.map(column => round.cells[column.id]?.value ?? ''));
    for (const typed of [real[ex]![w]!, '99']) {
      const mine = [real[ex]!.map((value, c) => (c === w ? typed : value))];
      const checks = { [ex]: { values: [...mine[0]!], marks: checkedRound(ctx, ex, mine[0]!, plan.checked) } };
      const view = focusView(ctx, mine, checks, plan.checked, 3);
      expect(view.sent[ex]![w], typed).toBeNull();
      expect(plan.checked.map(c => view.sent[ex]![c]), typed).toEqual(plan.checked.map(() => true));
      // With the recipes kept, a right working value still lets the leader walk the round; a wrong one does not.
      const recipe = cRecipe(lesson, code);
      const states = roundStates({ recipe: { ...recipe, sent: view.sent }, family: cFamily, rows: view.rows, row: ex + 1, col: 3, example: ex, chars: new Set(), charTargets: columns.map(() => false), settled: () => true });
      expect(states[ex] === 'walked', typed).toBe(typed === real[ex]![w]);
    }
  });
  it('a typed working box the code cannot check leaves a right round saved, never stuck (2562 Q2)', async () => {
    const item = posn2562q2; const itemTrace = await item.trace(); const itemCode = codeLines(item.code);
    const itemRounds = deriveRounds(itemTrace, item.table, itemCode);
    const itemCtx = { id: item.id, locale: 'en' as const, t: copyFor('en', item), lesson: item, trace: itemTrace, rounds: itemRounds, code: itemCode, memory: states(itemTrace) };
    const plan = focusPlan(item.table); const ex = item.table.example; const w = plan.working[0]!;
    const recipe = cRecipe(item, itemCode);
    expect(recipe.cells[w]!.recipe).toBeUndefined();
    const real = itemRounds.rows.map(round => item.table.columns.map(column => round.cells[column.id]?.value ?? ''));
    const mine = [real[ex]!.map((value, c) => (c === w ? '7' : value))];
    const checks = { [ex]: { values: [...mine[0]!], marks: checkedRound(itemCtx, ex, mine[0]!, plan.checked) } };
    const view = focusView(itemCtx, mine, checks, plan.checked, 0);
    expect(view.sent[ex]![w]).toBeNull();
    const charTargets = item.table.columns.map(() => false);
    expect(roundStates({ recipe: { ...recipe, sent: view.sent }, family: cFamily, rows: view.rows, row: ex + 1, col: 0, example: ex, chars: new Set(), charTargets })[ex]).toBe('saved');
  });
  it('Relief 27 Oct 12:30 (2560 Q1): a right round the path waits on names the working box; a right or blank one fits', async () => {
    const plan = focusPlan(lesson.table); const ex = lesson.table.example; const columns = lesson.table.columns; const w = plan.working[0]!;
    const t = focusText('en', lesson.table); const recipe = cRecipe(lesson, code);
    const looks = (row: number, view: FocusView) => rowViews({ ...recipe, sent: view.sent }, cFamily, view.rows, row, new Set(), columns.map(() => false)).flatMap((cell, c) => (cell?.mark === 'look' ? [c] : []));
    const real = rounds.rows.map(round => columns.map(column => round.cells[column.id]?.value ?? ''));
    const root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    try {
      for (const [typed, said] of [['99', fill(t.workingOff, { vars: columns[w]!.var })], [real[ex]![w]!, t.fit], ['', t.fit]] as const) {
        const mine = [real[ex]!.map((value, c) => (c === w ? typed : value))];
        await act(async () => { root.render(createElement(TraceFocus, { key: typed, ctx, rows: mine, onEdit() {}, onAdd() {}, predicted: true, submitted: false, prediction: null, answer: null, tools: null, toolsLabel: 'Tools', result: null, stage: () => null, looks })); await settle(); });
        await act(async () => { reactProps(find(each => each.tagName === 'BUTTON' && each.textContent === t.check)).onClick(); await settle(); });
        expect(find(each => (each.getAttribute('class') ?? '') === 'trace-focus-verdict')!.textContent, typed).toBe(`${t.right}${said}`);
      }
    } finally {
      await act(async () => root.unmount()); resetDom();
    }
  });
  it('takes its boxes from each table: a value a later line writes again is working, a start or loop-end value is not', () => {
    expect(focusPlan(posn2562q2.table)).toEqual({ checked: [0, 2], working: [1] });
    expect(focusPlan(posn2564q6.table)).toEqual({ checked: [0, 1, 2], working: [] });
    // sum at the loop end and sum on line 18 (sparse): both checked.
    expect(focusPlan(posn2560q4.table)).toEqual({ checked: [0, 1, 2, 3], working: [] });
  });
  it('renders only one editable round, keeps intermediate working labelled, no before/after before Check', () => {
    const html = renderToStaticMarkup(createElement(TraceFocus, { ctx, rows, onEdit() {}, onAdd() {}, predicted: true, submitted: false, prediction: null, answer: null, tools: null, toolsLabel: 'Tools', result: null, stage: (_row, checked, explanation) => `${checked}:${explanation}` }));
    expect(html).toContain('Lesson map');
    expect(html).toContain('Round 2 of 11');
    expect(html).toContain('Check this round');
    expect(html.match(/<input/g)).toHaveLength(4);
    expect(html).toContain('Optional working: y');
    expect(html).not.toContain('See why');
    expect(html).not.toContain('→');
    expect(html).not.toContain('trace-table');
    expect(html).not.toContain('aria-invalid');
  });
  it('shows on every C lesson with the new look only, in Thai and English, without the final output', async () => {
    const c = traceLessons.filter(item => item.language !== 'python');
    expect(c.length).toBeGreaterThan(30);
    for (const item of c) {
      const itemTrace = await item.trace(); const plan = focusPlan(item.table);
      expect(plan.checked.length, item.id).toBeGreaterThan(0);
      look(false);
      expect(renderToStaticMarkup(createElement(TracePlayground, { lesson: item, trace: itemTrace, locale: 'en' })), item.id).not.toContain('trace-focus-card');
      look(true);
      for (const locale of ['en', 'th'] as const) {
        const html = renderToStaticMarkup(createElement(TracePlayground, { lesson: item, trace: itemTrace, locale, initialPrediction: 'pass' }));
        expect(html, item.id).toContain('trace-focus-card');
        expect(html, item.id).not.toContain('trace-focus-why');
        expect(html, item.id).not.toContain('aria-invalid="true"');
        expect(html.match(new RegExp(`id="${item.id}-r${item.table.example}-c\\d+"`, 'g')), item.id).toHaveLength(plan.checked.length + plan.working.length);
      }
    }
    for (const locale of ['en', 'th'] as const) expect(renderToStaticMarkup(createElement(TracePlayground, { lesson, trace, locale }))).not.toMatch(/\b110\b/);
    const python = traceLessons.find(item => item.language === 'python')!;
    expect(renderToStaticMarkup(createElement(TracePlayground, { lesson: python, trace: await python.trace(), locale: 'en' }))).not.toContain('trace-focus-card');
  }, 120_000);
});

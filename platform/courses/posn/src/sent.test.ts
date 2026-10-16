import { describe, expect, it } from 'vitest';
import { traceLessons } from './lessons.ts';
import { posn2560q3 } from './lessons/theory2560.ts';
import { isCharVar } from './trace-core.ts';
import { cFamily, cRecipe } from './stage/c.ts';
import { stageFor } from './stage/py.ts';
import { rowViews } from './stage/run.ts';
import { roundStates, runPlan } from './stage/scene.ts';
import { deriveRounds, lessonLines, paperRows, sentMarks } from './trace-core.ts';

// Gate A finding 2 (the Owner 14 Oct: "after i send the answer ... just save the answer on the table not checking it right
// or wrong"): a box the code alone cannot check stays "saved" until the answer is sent; then the value that was sent is
// checked against the real run, and a box edited afterwards goes back to saved.
describe('boxes with no recipe are checked only from the answer that was sent', async () => {
  const lesson = posn2560q3; const table = lesson.table; const code = lessonLines(lesson);
  const trace = await lesson.trace(); const rounds = deriveRounds(trace, table, code); const plain = cRecipe(lesson, code);
  const chars = new Set<string>(); const flags = table.columns.map(() => false);
  // The real run's rows the child writes (the examples are given by paperRows), then a wrong last value.
  const real = rounds.rows.slice(table.example).map(round => table.columns.map(column => String(round.cells[column.id]?.value ?? '')));
  const paper = (drafts: string[][]) => paperRows(rounds, table, drafts);
  const right = paper(real.slice(0, 3)); const wrong = paper([real[0]!, real[1]!, [real[2]![0]!, '1']]);
  const marksOf = (recipe: typeof plain, rows: readonly (readonly string[])[], r: number) => rowViews(recipe, cFamily, rows, r, chars, flags).map(view => view.mark);

  it('this lesson has no recipe at all (its rows are the passes where the if is true), so before sending every box is neutral', () => {
    expect(plain.cells.every(cell => !cell.recipe)).toBe(true);
    for (let r = table.example; r < right.length; r++) expect(marksOf(plain, right, r)).toEqual(['none', 'none']);
    const plan = runPlan({ recipe: plain, family: cFamily, rows: wrong, example: table.example, chars, charTargets: flags });
    // The run plays through a wrong value as saved: it never tells before the answer is sent.
    expect(plan.stop).toBe('end'); expect(plan.steps.every(step => step.mark === 'saved')).toBe(true);
  });
  it('after sending, each sent box is right or look again, and a run of the answers stops at the first look again', () => {
    const sent = { ...plain, sent: sentMarks(rounds, table, wrong) };
    expect(marksOf(sent, wrong, table.example)).toEqual(['fits', 'fits']);
    expect(marksOf(sent, wrong, table.example + 2)).toEqual(['fits', 'look']);
    const plan = runPlan({ recipe: sent, family: cFamily, rows: wrong, example: table.example, chars, charTargets: flags });
    expect(plan.stop).toBe('look'); expect(plan.steps.at(-1)).toMatchObject({ row: table.example + 2, col: 1, mark: 'look' });
  });
  it('a right answer sent walks every round (so the characters cheer), and its run ends with every box fits', () => {
    const sent = { ...plain, sent: sentMarks(rounds, table, right) };
    const states = roundStates({ recipe: sent, family: cFamily, rows: right, row: table.example, col: 0, example: table.example, chars, charTargets: flags });
    expect(states.slice(table.example)).toEqual(right.slice(table.example).map(() => 'walked'));
    const plan = runPlan({ recipe: sent, family: cFamily, rows: right, example: table.example, chars, charTargets: flags });
    expect(plan.stop).toBe('end'); expect(plan.steps.length).toBeGreaterThan(0); expect(plan.steps.every(step => step.mark === 'fits')).toBe(true);
  });
  it('after the first send a corrected box is checked as it stands; an example is never marked, and an extra row is look again', () => {
    const fixed = wrong.map(row => [...row]); fixed[table.example + 2]![1] = right[table.example + 2]![1]!;
    expect(sentMarks(rounds, table, fixed)[table.example + 2]).toEqual([true, true]);
    expect(sentMarks(rounds, table, wrong).slice(0, table.example).flat().every(mark => mark === null)).toBe(true);
    const extra = paper([...real, ['63', '315']]);
    expect(sentMarks(rounds, table, extra).at(-1)).toEqual([false, false]);
  });
});

// The Owner 14 Oct 07:13: "make all have celebrate already ... make you can check all so we can run celebrating too."
describe('every lesson can cheer: the real run written into the table walks every round', () => {
  for (const lesson of traceLessons) it(lesson.id, async () => {
    const table = lesson.table; const code = lessonLines(lesson); const trace = await lesson.trace();
    const rounds = deriveRounds(trace, table, code); const { recipe: recipeOf, family } = stageFor(lesson); const plain = recipeOf(lesson, code);
    const real = rounds.rows.slice(table.example, table.maxRows).map(round => table.columns.map(column => { const cell = round.cells[column.id]; return cell ? String(cell.value) : '-'; }));
    const rows = paperRows(rounds, table, real);
    const recipe = { ...plain, sent: sentMarks(rounds, table, rows) };
    const chars = new Set(trace.vars.filter(name => isCharVar(trace, name))); const flags = table.columns.map(column => isCharVar(trace, column.var));
    const states = roundStates({ recipe, family, rows, row: table.example, col: 0, example: table.example, chars, charTargets: flags });
    expect(states.slice(table.example)).toEqual(rows.slice(table.example).map(() => 'walked'));
    // And one wrong value is a look again in that round, never a cheer.
    if (rows.length > table.example) {
      const wrong = rows.map(row => [...row]); wrong[table.example]![0] = '987654';
      const marked = { ...plain, sent: sentMarks(rounds, table, wrong) };
      expect(roundStates({ recipe: marked, family, rows: wrong, row: table.example, col: 0, example: table.example, chars, charTargets: flags })[table.example]).toBe('look');
    }
  });
});

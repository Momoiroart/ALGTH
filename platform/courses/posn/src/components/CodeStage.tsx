// "What the code does" (the Owner, 9 Oct): above the working table, the row the child is writing as the code runs it.
// Each line of the row with the child's own numbers put in ("fib = mx+my" -> "3+5 -> 8"), a mark on each value the
// child wrote (fits the code, or look again: never the right value; the Owner 10:43 "Yes, check each value"), the
// variables as they stand at the chosen line with small bars of the child's rows, and the loop check at the row.
// Everything here comes from the child's table and the code; nothing from the computer's run (gates U/V): the recipe
// was only proved on that run (stage/c.ts). The stage reads a StageRecipe, so a Python or block lesson shows the same.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Cpu, RotateCcw } from 'lucide-react';
import { fill, isDash, norm } from '../trace-core.ts';
import type { CellView, StageRecipe } from '../stage/model.ts';
import { rowViews, type StageFamily } from '../stage/run.ts';
import { Boxed, Prose } from './Prose.tsx';
import type { Ctx } from './shared.ts';

/** The cell the stage explains: a row (an index into the rows, examples first) and a column. */
export interface StageFocus { row: number; col: number }

/** The row to show with nothing chosen yet: the first of the child's rows with a blank box, else the last row. */
export function defaultFocus(rows: readonly (readonly string[])[], example: number): StageFocus {
  for (let r = example; r < rows.length; r++) {
    const c = rows[r].findIndex(cell => !norm(cell));
    if (c >= 0) return { row: r, col: c };
  }
  return { row: Math.max(rows.length - 1, 0), col: 0 };
}

/** The value a variable holds at column `col` of row `r`: the latest of its columns up to there, else the row before's. */
function valueAt(recipe: StageRecipe, rows: readonly (readonly string[])[], name: string, r: number, col: number): { value: string; carried: boolean } {
  for (let c = col; c >= 0; c--) if (recipe.cells[c].target === name) return { value: norm(rows[r]?.[c]), carried: false };
  for (let c = recipe.cells.length - 1; c >= 0; c--) if (recipe.cells[c].target === name) return { value: norm(rows[r - 1]?.[c]), carried: true };
  return { value: '', carried: true };
}
/** A variable's value at the end of each row up to `r`: its last column in the row. */
function history(recipe: StageRecipe, rows: readonly (readonly string[])[], name: string, r: number): string[] {
  let last = -1;
  recipe.cells.forEach((cell, c) => { if (cell.target === name) last = c; });
  return last < 0 ? [] : rows.slice(0, r + 1).map(row => norm(row[last]));
}

export function CodeStage({ ctx, recipe, family, rows, focus, chars, charTargets, onPick }: {
  ctx: Ctx; recipe: StageRecipe; family: StageFamily; rows: readonly (readonly string[])[]; focus: StageFocus;
  chars: ReadonlySet<string>; charTargets: readonly boolean[]; onPick: (row: number, col: number) => void;
}) {
  const { id, t, lesson, locale } = ctx; const table = lesson.table;
  const r = Math.min(focus.row, rows.length - 1); const col = Math.min(focus.col, recipe.cells.length - 1);
  const views = useMemo(() => rowViews(recipe, family, rows, r, chars, charTargets), [recipe, family, rows, r, chars, charTargets]);
  const roundName = fill(t.round, { n: r + 1 });
  const given = r < table.example;
  const names = [...new Set(recipe.cells.map(cell => cell.target).filter(Boolean))];
  const current = recipe.cells[col]; const view: CellView | undefined = views[col];
  const mine = norm(rows[r]?.[col]);
  // The loop check at the row's start, with the child's value of its variable there.
  const loop = recipe.loop;
  const loopValue = loop ? norm(rows[r]?.[loop.column]) : '';
  const loopFilled = loop && loopValue && !isDash(loopValue) ? family.fill(loop.check, { [loop.name]: loopValue }, chars) : null;
  const loopHolds = loop && loopFilled && !loop.boxed ? family.evaluate(loop.check, { [loop.name]: loopValue }, chars, false) : null;
  // What a screen reader hears when the chosen cell or its mark changes: the line, the numbers put in, the mark.
  // Code stays in <code> (a Thai page shows no Latin word outside code). A live region of its own: the scratch paper's
  // announcer is the player's role=status.
  const say = <>{roundName}. {fill(t.line, { n: current.unit.kind === 'line' ? current.unit.line : 0 })}: <code translate="no" lang="en" dir="ltr">{current.text}</code>.
    {view?.filled && <> {current.target ? <code translate="no" lang="en" dir="ltr">{current.target} = {view.filled}</code> : <>{t.stagePrints} <code translate="no" lang="en" dir="ltr">{view.filled}</code></>}.</>}
    {view?.mark === 'fits' ? ` ${t.stageSayFits}` : view?.mark === 'look' ? ` ${t.stageSayLook}` : ''}</>;
  // The value that lands: a short move when the child's value for the chosen cell changes (none with reduced motion).
  const [landed, setLanded] = useState(0); const last = useRef(mine);
  useEffect(() => { if (last.current !== mine) { last.current = mine; if (mine) setLanded(n => n + 1); } }, [mine]);
  return (
    <section className="trace-stage" aria-labelledby={`${id}-stage`} data-given={given || undefined}>
      <h3 id={`${id}-stage`}><Cpu size={20} aria-hidden="true"/>{t.stageTitle}<small>{roundName}</small></h3>
      <p className="trace-help"><Prose text={t.stageHelp}/></p>
      <ol className="trace-stage-lines">
        {recipe.cells.map(cell => {
          const each = views[cell.column]; const now = cell.column === col; const value = norm(rows[r]?.[cell.column]);
          const line = cell.unit.kind === 'line' ? cell.unit.line : 0;
          return (
            <li key={cell.column} data-now={now || undefined} data-mark={each.mark !== 'none' ? each.mark : undefined}>
              <button type="button" className="trace-stage-line" aria-current={now ? 'step' : undefined} disabled={given}
                aria-label={`${fill(t.line, { n: line })}: ${cell.text}`} onClick={() => onPick(r, cell.column)}>
                <span className="trace-stage-ln" aria-hidden="true">{line}</span>
                <code translate="no" lang="en" dir="ltr" aria-hidden="true"><Boxed text={cell.text} locale={locale}/></code>
                {/* On a phone the other lines are small buttons: the variable says which box (two columns can share a line). */}
                {cell.target && <span className="trace-stage-to" aria-hidden="true">→ <code translate="no" lang="en" dir="ltr">{cell.target}</code></span>}
              </button>
              <span className="trace-stage-effect">
                <span className="trace-stage-gets">{cell.target ? <><code translate="no" lang="en" dir="ltr">{cell.target}</code> =</> : t.stagePrints}</span>
                {each.filled && <><code className="trace-stage-filled" translate="no" lang="en" dir="ltr"><Boxed text={each.filled} locale={locale}/></code><span aria-hidden="true">→</span></>}
                <code className="trace-stage-value" data-blank={!value || undefined} key={now ? landed : undefined} translate="no" lang="en" dir="ltr">{value || '?'}</code>
                {each.mark === 'fits' && <span className="trace-stage-mark" data-mark="fits"><Check size={16} aria-hidden="true"/>{t.stageFits}</span>}
                {each.mark === 'look' && <span className="trace-stage-mark" data-mark="look"><RotateCcw size={16} aria-hidden="true"/>{t.stageLook}</span>}
              </span>
            </li>
          );
        })}
      </ol>
      {view?.mark === 'look' && <p className="trace-help trace-stage-why">{fill(t.stageLookWhy, { n: current.unit.kind === 'line' ? current.unit.line : 0 })}</p>}
      {!given && !current.recipe && <p className="trace-help">{t.stageNoCheck}</p>}
      {given && <p className="trace-help">{t.stageGiven}</p>}
      <div className="trace-stage-vars" role="group" aria-label={t.stageVars}>
        {names.map(name => {
          const at = valueAt(recipe, rows, name, r, col); const series = history(recipe, rows, name, r);
          const numbers = series.map(Number); const plain = series.every(value => value === '' || /^-?\d+$/.test(value));
          const top = Math.max(1, ...numbers.filter(Number.isFinite).map(Math.abs));
          const target = current.target === name;
          return (
            <div key={name} className="trace-stage-var" data-target={target || undefined} data-carried={at.carried || undefined}>
              <code translate="no" lang="en" dir="ltr">{name}</code>
              <code className="trace-stage-now" translate="no" lang="en" dir="ltr">{at.value || '?'}</code>
              {plain && series.length > 1 && (
                <span className="trace-stage-bars" aria-hidden="true">
                  {series.slice(-10).map((value, k) => <i key={k} data-blank={value === '' || undefined} style={{ blockSize: `${value === '' ? 2 : 4 + Math.round(20 * Math.abs(Number(value)) / top)}px` }}/>)}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {loop && (
        <p className="trace-stage-check">
          {fill(t.stageCheck, { n: loop.unit.kind === 'line' ? loop.unit.line : 0 })}{' '}
          <code translate="no" lang="en" dir="ltr"><Boxed text={loop.check} locale={locale}/></code>
          {loopFilled && <> → <code translate="no" lang="en" dir="ltr"><Boxed text={loopFilled} locale={locale}/></code></>}
          {/* The verdict needs the row's value (or a box, which decides it): with the value still blank the check stands alone. */}
          {loop.boxed ? <>: {t.stageBox}</> : loopHolds === '1' ? <>: {fill(t.stageTrue, { round: roundName })}</> : loopHolds === '0' ? <>: {t.stageFalse}</> : '.'}
        </p>
      )}
      <p className="trace-sr trace-stage-say" aria-live="polite">{say}</p>
    </section>
  );
}

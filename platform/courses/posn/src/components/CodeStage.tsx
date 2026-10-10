// "What the code does" (the Owner, 9 Oct): above the working table, the row the child is writing as the code runs it.
// Each unit of the row with the child's own numbers put in ("fib = mx+my" -> "3+5 -> 8"), a mark on each value the
// child wrote once the typing settles (fits the code, or look again: never the right value; the Owner 10:43), a copy
// pointing at the cell it copies (its value would be the answer: Relief 11:37, P2 3), the variables as they stand at the
// chosen unit with bars of the child's rows, and the loop check with the child's value.
// It reads a StageRecipe and a StageFamily only, so a Python or block lesson uses it unchanged (Relief's P3): the
// family works values out and says what holds; a unit is named as a line or a block.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Cpu, RotateCcw } from 'lucide-react';
import type { PlayerCopy } from '../copy.ts';
import { fill, isDash, norm } from '../trace-core.ts';
import type { Locale } from '../types.ts';
import type { CellSource, CellView, StageCell, StageRecipe, UnitRef } from '../stage/model.ts';
import { rowViews, type StageFamily } from '../stage/run.ts';
import { softMark } from '../stage/jump.ts';
import { GameStage } from './GameStage.tsx';
import type { JumpState } from './JumpMath.tsx';
import { Boxed, Prose } from './Prose.tsx';

/** Which pane a narrow box shows (both show side by side when it is wide); a per-device convenience, never required. */
const PANE_KEY = 'posn-stage-pane';
const savedPane = (): 'clear' | 'game' => { try { return window.localStorage.getItem(PANE_KEY) === 'game' ? 'game' : 'clear'; } catch { return 'clear'; } };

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

/** A unit by its kind: "line 14" for a text language, "block move" for a block language. */
export const unitName = (t: PlayerCopy, unit: UnitRef) => (unit.kind === 'line' ? fill(t.line, { n: unit.line }) : fill(t.stageBlock, { id: unit.id }));
/** What a cell holds, said in words when no single unit writes it (a row's start or end, an inner loop's end). */
export function cellName(t: PlayerCopy, cell: StageCell, round: string): string {
  if (cell.kind === 'start') return cell.text ? unitName(t, cell.unit) : fill(t.stageAtStart, { round });
  if (cell.kind === 'end') return fill(t.stageAtEnd, { round });
  if (cell.kind === 'exit') return t.stageAtExit;
  return unitName(t, cell.unit);
}

/** A cell as the place a value comes from: "line 16, Round 4", "the start of Round 4" (never "at the start of ..., Round 4"). */
export function sourceName(t: PlayerCopy, cell: StageCell, round: string): string {
  if (cell.kind === 'start' && !cell.text) return fill(t.stageSourceStart, { round });
  if (cell.kind === 'end') return fill(t.stageSourceEnd, { round });
  return fill(t.stageSourceLine, { unit: unitName(t, cell.unit), round });
}

/**
 * The value a variable holds at column `col` of row `r`: the latest of its cells up to there; before its first cell in
 * the row, that row's own row-start cell (the child's value, or ?); else, only where the code carries it from the row
 * before (recipe.carry), the row before's value (Relief 12:39 P2 1: never a carry the lesson withholds).
 */
export function valueAt(recipe: StageRecipe, rows: readonly (readonly string[])[], name: string, r: number, col: number): { value: string; carried: boolean } {
  for (let c = col; c >= 0; c--) if (recipe.cells[c].target === name) return { value: norm(rows[r]?.[c]), carried: false };
  const start = recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === name);
  if (start >= 0) return { value: norm(rows[r]?.[start]), carried: false };
  const from = recipe.carry[name];
  return from ? { value: norm(rows[r - 1]?.[from.column]), carried: true } : { value: '', carried: true };
}
/** A variable's value at the end of each row up to `r`: its last column in the row. */
function history(recipe: StageRecipe, rows: readonly (readonly string[])[], name: string, r: number): string[] {
  let last = -1;
  recipe.cells.forEach((cell, c) => { if (cell.target === name) last = c; });
  return last < 0 ? [] : rows.slice(0, r + 1).map(row => norm(row[last]));
}

/**
 * A mark's place, always there and as wide as the longer word (Relief 12:39 P2 4): a settling mark never moves the line.
 * Both words sit in one grid cell; only the current one is visible.
 */
export function MarkSlot({ t, mark }: { t: PlayerCopy; mark: CellView['mark'] }) {
  return (
    <span className="trace-stage-mark-slot" data-mark={mark}>
      <span className="trace-stage-mark" data-mark="fits" aria-hidden={mark !== 'fits' || undefined}><Check size={16} aria-hidden="true"/><span className="trace-stage-mark-word">{t.stageFits}</span></span>
      <span className="trace-stage-mark" data-mark="look" aria-hidden={mark !== 'look' || undefined}><RotateCcw size={16} aria-hidden="true"/><span className="trace-stage-mark-word">{t.stageLook}</span></span>
    </span>
  );
}

export function CodeStage({ id, locale, t, example, recipe, family, rows, focus, chars, charTargets, settled = () => true, onPick, withGame = true, jump = null }: {
  id: string; locale: Locale; t: PlayerCopy; example: number; recipe: StageRecipe; family: StageFamily;
  rows: readonly (readonly string[])[]; focus: StageFocus; chars: ReadonlySet<string>; charTargets: readonly boolean[];
  /** False for the cell the child is still typing in (no mark until it settles). */
  settled?: (column: number) => boolean;
  onPick: (row: number, col: number) => void;
  /** The game view in this box, behind Clear / Game tabs (a phone, a tablet); a wide page shows it in its side panel. */
  withGame?: boolean;
  /** The far round's check (JumpMath), for the game's leap to the flag. */
  jump?: JumpState | null;
}) {
  const [pane, setPane] = useState<'clear' | 'game'>('clear');
  useEffect(() => { setPane(savedPane()); }, []);
  const choose = (next: 'clear' | 'game') => { setPane(next); try { window.localStorage.setItem(PANE_KEY, next); } catch { /* the choice is only remembered when the browser allows it */ } };
  const r = Math.min(focus.row, rows.length - 1); const col = Math.min(focus.col, recipe.cells.length - 1);
  const views = useMemo(() => rowViews(recipe, family, rows, r, chars, charTargets, settled), [recipe, family, rows, r, chars, charTargets, settled]);
  const roundOf = (row: number) => fill(t.round, { n: row + 1 });
  const roundName = roundOf(r);
  const given = r < example;
  const names = [...new Set(recipe.cells.map(cell => cell.target).filter(Boolean))];
  const current = recipe.cells[col]; const view: CellView | undefined = views[col];
  const mine = norm(rows[r]?.[col]);
  const fromText = (from: CellSource) => fill(t.stageFrom, { where: sourceName(t, recipe.cells[from.column], roundOf(r + from.row)) });
  // The loop check with the child's value: at the row's start, or for a nested table as it runs at the row's end.
  const loop = recipe.loop;
  const loopValues: Record<string, string> = {};
  if (loop) {
    loopValues[loop.name] = norm(rows[r]?.[loop.column]);
    const outerCell = loop.outer ? recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === loop.outer) : -1;
    if (loop.outer && outerCell >= 0) loopValues[loop.outer] = norm(rows[r]?.[outerCell]);
  }
  const usable = Object.values(loopValues).every(value => value && !isDash(value));
  const loopCheck = loop ? loop.next ?? loop.check : '';
  const loopFilled = loop && usable ? family.fill(loopCheck, loopValues, chars) : null;
  const loopHolds = loop && loopFilled && !loop.boxed ? family.holds(loopCheck, loopValues, chars) : null;
  // Nested: with the inner check false, the outer one (stepped) says whether the next row exists at all (P2 2).
  const outerFilled = loop?.outerNext && usable ? family.fill(loop.outerNext, loopValues, chars) : null;
  const outerHolds = loop?.outerNext && outerFilled ? family.holds(loop.outerNext, loopValues, chars) : null;
  const verdict = !loop ? '' : loop.boxed ? t.stageBox
    : loopHolds === null ? ''
    : loop.next ? (loopHolds ? fill(t.stageNextTrue, { outer: loop.outer ?? '' })
      : outerHolds === false ? fill(t.stageNextOver, { outer: loop.outer ?? '', check: outerFilled ?? '' })
      : fill(t.stageNextFalse, { outer: loop.outer ?? '', var: loop.name }))
    : loopHolds ? fill(t.stageTrue, { round: roundName }) : t.stageFalse;
  // What a screen reader hears when the chosen cell or its settled mark changes. Code stays in <code> (a Thai page shows
  // no Latin word outside code); a live region of its own (the scratch paper's announcer is the player's role=status).
  const say = <>{roundName}. {cellName(t, current, roundName)}{current.text && <>: <code translate="no" lang="en" dir="ltr">{current.text}</code></>}.
    {view?.filled && <> {current.target ? <code translate="no" lang="en" dir="ltr">{current.target} = {view.filled}</code> : <>{t.stagePrints} <code translate="no" lang="en" dir="ltr">{view.filled}</code></>}.</>}
    {view?.mark === 'fits' ? ` ${t.stageSayFits}` : view?.mark === 'look' ? ` ${t.stageSayLook}` : ''}
    {!given && !current.recipe && (softMark(rows, r, col) === 'pattern' ? ` ${t.softPattern}` : softMark(rows, r, col) === 'saved' ? ` ${t.softSaved}` : '')}</>;
  // The value that lands: a short move when the child's value for the chosen cell changes (none with reduced motion).
  // Where the stage scrolls on its own (beside the code on a wide page), the chosen line is kept in its view: only the
  // stage's own scroll moves, never the window (Relief 08:25 P2).
  const boxRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const box = boxRef.current; const now = box?.querySelector('li[data-now]');
    if (!box || !now || box.scrollHeight <= box.clientHeight) return;
    const view = box.getBoundingClientRect(); const line = now.getBoundingClientRect();
    if (line.top < view.top) box.scrollTop -= view.top - line.top + 8;
    else if (line.bottom > view.bottom) box.scrollTop += line.bottom - view.bottom + 8;
  }, [r, col]);
  const [landed, setLanded] = useState(0); const last = useRef(mine);
  useEffect(() => { if (last.current !== mine) { last.current = mine; if (mine) setLanded(n => n + 1); } }, [mine]);
  return (
    <section ref={boxRef} className="trace-stage" aria-labelledby={`${id}-stage`} data-given={given || undefined}>
      <h3 id={`${id}-stage`}><Cpu size={20} aria-hidden="true"/>{t.stageTitle}<small>{roundName}</small></h3>
      <p className="trace-help"><Prose text={t.stageHelp}/></p>
      {/* On a wide page the game is beside the table in the side panel (the Owner 12:40: one scroll); narrower, tabs here. */}
      {withGame && (
        <div className="trace-stage-tabs" role="group" aria-label={t.stageViews}>
          {(['clear', 'game'] as const).map(each => (
            <button key={each} type="button" aria-pressed={pane === each} onClick={() => choose(each)}>{each === 'clear' ? t.stageClear : t.stageGame}</button>
          ))}
        </div>
      )}
      <div className="trace-stage-panes" data-pane={withGame ? pane : 'clear'}>
      <div className="trace-stage-clear">
      <ol className="trace-stage-lines">
        {recipe.cells.map(cell => {
          const each = views[cell.column]; const now = cell.column === col; const value = norm(rows[r]?.[cell.column]);
          const label = cellName(t, cell, roundName);
          return (
            <li key={cell.column} data-now={now || undefined} data-mark={each.mark !== 'none' ? each.mark : undefined}>
              <button type="button" className="trace-stage-line" aria-current={now ? 'step' : undefined} disabled={given}
                aria-label={cell.text ? `${label}: ${cell.text}` : `${cell.target}, ${label}`} onClick={() => onPick(r, cell.column)}>
                <span className="trace-stage-ln" aria-hidden="true">{cell.unit.kind === 'line' && (cell.text || cell.kind === 'line') ? <><span className="trace-sr">{t.line.replace('{n}', '')}</span>{cell.unit.line}</> : '·'}</span>
                {cell.text
                  ? <code translate="no" lang="en" dir="ltr" aria-hidden="true"><Boxed text={cell.text} locale={locale}/></code>
                  : <span className="trace-stage-when" aria-hidden="true">{label}</span>}
                {/* On a phone the other units are small buttons: the variable says which box (two columns can share a line). */}
                {cell.target && <span className="trace-stage-to" aria-hidden="true">→ <code translate="no" lang="en" dir="ltr">{cell.target}</code></span>}
              </button>
              <span className="trace-stage-effect">
                <span className="trace-stage-gets">{cell.target ? <><code translate="no" lang="en" dir="ltr">{cell.target}</code> =</> : t.stagePrints}</span>
                {each.filled && <><code className="trace-stage-filled" translate="no" lang="en" dir="ltr"><Boxed text={each.filled} locale={locale}/></code><span aria-hidden="true">→</span></>}
                {/* A copy names the cell it copies, as a way there: never its value (P2 3). */}
                {each.from && !given && <button type="button" className="trace-stage-from" onClick={() => onPick(r + each.from!.row, each.from!.column)}>{fromText(each.from)}</button>}
                <code className="trace-stage-value" data-blank={!value || undefined} key={now ? landed : undefined} translate="no" lang="en" dir="ltr">{value || '?'}</code>
                <MarkSlot t={t} mark={each.mark}/>
                {/* Always some feedback on the chosen line (the Owner 06:43 "why it not label when im right?"): a box the
                    stage cannot check says so, and the example says it is given, beside the value. */}
                {now && (given || !cell.recipe) && (() => {
                  const soft = given ? null : softMark(rows, r, cell.column);
                  return <span className="trace-stage-nocheck" data-soft={soft ?? undefined}>{given ? t.stageGiven : soft === 'pattern' ? t.softPattern : soft === 'saved' ? t.softSaved : t.stageNoCheck}</span>;
                })()}
              </span>
            </li>
          );
        })}
      </ol>
      {/* Its space is always kept, so nothing above the table moves while the child types (P2 6). */}
      {/* Always there (its space kept): the example row and a cell with no check say so at once; the look-again help shows
          only once a value has settled to look again (P2 6). */}
      <p className="trace-help trace-stage-why" data-shown={given || !current.recipe || view?.mark === 'look' || undefined} aria-hidden={!(given || !current.recipe || view?.mark === 'look') || undefined}>
        {given ? t.stageGiven : !current.recipe ? t.stageNoCheck
          : view?.from ? <Prose text={fill(t.stageLookWhyCopy, { var: current.target, from: fromText(view.from) })}/>
          : current.recipe.quiet || current.kind === 'start' ? <Prose text={fill(t.stageLookWhyStep, { var: current.target })}/>
          : fill(t.stageLookWhy, { where: unitName(t, current.unit) })}
      </p>
      {/* Beside the game (a wide page) the slimes show the values: no second set of boxes (the Owner 12:40: one scroll). */}
      {withGame && <div className="trace-stage-vars" role="group" aria-label={t.stageVars}>
        {names.map(name => {
          const at = valueAt(recipe, rows, name, r, col); const series = history(recipe, rows, name, r).slice(-10);
          const plain = series.every(value => value === '' || /^-?\d+$/.test(value));
          const numbers = series.filter(value => value !== '').map(Number);
          const low = Math.min(...numbers), high = Math.max(...numbers);
          const target = current.target === name;
          return (
            <div key={name} className="trace-stage-var" data-target={target || undefined} data-carried={at.carried || undefined}>
              <code translate="no" lang="en" dir="ltr">{name}</code>
              <code className="trace-stage-now" translate="no" lang="en" dir="ltr">{at.value || '?'}</code>
              {/* The child's rows, lowest to highest (a value below 0 is lower, not taller). The row is always there, empty
                  until two numbers show, so the first value never moves the table (Relief 14:19 P2 8). */}
              <span className="trace-stage-bars" aria-hidden="true">
                {plain && numbers.length > 1 && series.map((value, k) => <i key={k} data-blank={value === '' || undefined} style={{ blockSize: `${value === '' ? 2 : 4 + Math.round(24 * (Number(value) - low) / Math.max(1, high - low))}px` }}/>)}
              </span>
            </div>
          );
        })}
      </div>}
      {loop && (
        <p className="trace-stage-check">
          {/* A leading space keeps "Line 12" a word of its own when the page is read as plain text. */}
          {' '}{loop.next ? fill(t.stageCheckEnd, { unit: unitName(t, loop.unit), round: roundName }) : fill(t.stageCheck, { unit: unitName(t, loop.unit) })}{' '}
          <code translate="no" lang="en" dir="ltr"><Boxed text={loop.check} locale={locale}/></code>
          {loopFilled && <> → <code translate="no" lang="en" dir="ltr"><Boxed text={loopFilled} locale={locale}/></code></>}
          {/* The verdict needs the row's value (or a box, which decides it): with the value still blank the check stands alone. */}
          {verdict ? <>: <Prose text={verdict}/></> : '.'}
        </p>
      )}
      </div>
      {withGame && <GameStage id={id} locale={locale} t={t} example={example} recipe={recipe} family={family} rows={rows} row={r} col={col}
        chars={chars} charTargets={charTargets} settled={settled} jump={jump} onPick={onPick}/>}
      </div>
      <p className="trace-sr trace-stage-say" aria-live="polite">{say}</p>
    </section>
  );
}

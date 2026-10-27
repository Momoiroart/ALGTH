// "Jump to a far round" (the Owner, 9 Oct 12:40: "the Math solution that help finding the value between loop is now must
// be telling ... if there 100 loop it no joke"): under the working table, the rule a box follows in the child's own rows,
// said as math with the child's numbers ("x: +1 each round, so Round 66 = 4 + 61 × 1"), one tap to start that sum on the
// scratch paper (which works it out), and a check of the far value that says only right or look again (the Owner 11:53).
// Everything comes from the child's rows and the recipes; the far value is never shown by this card, and nothing on it
// depends on where the loop stops (Relief 14:19 P1 1-2: the round count and a boxed bound are the lessons' traps).
import { useMemo, useRef, useState } from 'react';
import { Check, Calculator, RotateCcw } from 'lucide-react';
import type { PlayerCopy } from '../copy.ts';
import { fill, isDash, norm } from '../trace-core.ts';
import type { StageRecipe } from '../stage/model.ts';
import { canJump, checkJump, farSum, firstLook, JUMP_LIMIT, lastFull, ruleAgrees, ruleOf, type JumpResult } from '../stage/jump.ts';
import type { StageFamily } from '../stage/run.ts';
import { cellName, unitName } from './CodeStage.tsx';
import { EmptyState } from './EmptyState.tsx';
import { Prose } from './Prose.tsx';
import './reaction.css';

export interface JumpState { round: number; column: number; result: JumpResult }

export function JumpMath({ id, t, example, recipe, family, rows, chars, charTargets, answerInCode = false, onScratch, onResult, onTable }: {
  id: string; t: PlayerCopy; example: number; recipe: StageRecipe; family: StageFamily; rows: readonly (readonly string[])[];
  chars: ReadonlySet<string>; charTargets: readonly boolean[];
  /** The lesson's answer is a box or a blank in the code: a far check could sweep for it, so there is none (P1 2). */
  answerInCode?: boolean;
  /** Puts a line on the scratch paper ("Round 66: x = 4 + 61 * 1") and focuses it. */
  onScratch: (text: string) => void;
  /** The far check's result, so the game view can celebrate it. */
  onResult: (state: JumpState | null) => void;
  /** Focuses the first empty table cell: the card's one action while there is no far round yet (brief 3.7). */
  onTable: () => void;
}) {
  const roundOf = (row: number) => fill(t.round, { n: row + 1 });
  const base = lastFull(rows);
  const columns = recipe.cells.filter(cell => cell.target);
  const [col, setCol] = useState(() => columns.find(cell => cell.kind === 'line')?.column ?? columns[0]?.column ?? 0);
  const [far, setFar] = useState(''); const [value, setValue] = useState('');
  const [result, setResult] = useState<JumpResult | null>(null);
  const farBox = useRef<HTMLInputElement>(null);
  const farRound = /^\d+$/.test(far) ? Number(far) : 0;
  const k = farRound - 1 - base;
  const series = rows.slice(0, Math.max(base, 0) + 1).map(row => norm(row[col]));
  const numbers = useMemo(() => (series.every(each => /^-?\d+$/.test(each) && !isDash(each)) ? series.map(Number) : []), [series.join('\u0001')]);
  const rule = useMemo(() => (numbers.length ? ruleOf(numbers) : null), [numbers]);
  // "So" only when the code, run forward from the child's rows, keeps the rule at every round up to the far one (P1 3).
  const sure = useMemo(() => !!rule && k > 0 && ruleAgrees(recipe, family, rows, example, col, rule, numbers, k, chars, charTargets),
    [rule, k, recipe, family, rows, example, col, numbers, chars, charTargets]);
  // Never an empty tab (the Owner, 10 Oct 10:30: "the jumping show no option"): say what it needs first.
  if (base - example + 1 < 3 || !columns.length) {
    return (
      <section className="trace-jump" aria-labelledby={`${id}-jump`}>
        <h3 id={`${id}-jump`}><Calculator size={20} aria-hidden="true"/>{t.jumpTitle}</h3>
        <EmptyState vignette="leap" text={columns.length ? t.jumpNeedRows : t.jumpNoColumns} action={columns.length ? t.jumpWriteNext : t.jumpBackToTable} onAction={onTable}/>
      </section>
    );
  }
  const cell = recipe.cells[col]; const target = cell?.target ?? '';
  const last = numbers.at(-1) ?? 0;
  const sum = rule && k > 0 ? farSum(rule, last, k) : null;
  const shown = (text: string) => text.replace(/\*/g, '×');
  const ruleText = !numbers.length ? t.jumpLetters : !rule ? t.jumpNoRule
    : rule.kind === 'step' ? fill(rule.d === 0 ? t.jumpRuleSame : rule.d > 0 ? t.jumpRuleUp : t.jumpRuleDown, { var: target, d: Math.abs(rule.d) })
    : rule.kind === 'two' ? fill(t.jumpRuleTwo, { var: target })
    : rule.kind === 'grow' ? fill(t.jumpRuleGrow, { var: target, e: rule.e })
    : rule.kind === 'cycle' ? fill(t.jumpRuleCycle, { var: target, k: rule.deltas.length, changes: rule.deltas.map(x => (x > 0 ? `+${x}` : String(x))).join(', '), s: rule.deltas.reduce((total, x) => total + x, 0) })
    : fill(t.jumpRuleTimes, { var: target, r: rule.r });
  // No far check where it could find the lesson's trap by trying values: a boxed loop check or an answer in the code.
  const checkable = canJump(recipe) && !recipe.loop?.boxed && !answerInCode;
  const loop = recipe.loop && !recipe.loop.boxed ? recipe.loop : null;
  const decide = (next: JumpResult | null) => { setResult(next); onResult(next && farRound ? { round: farRound, column: col, result: next } : null); };
  const check = () => decide(checkJump(recipe, family, rows, example, farRound, col, value, chars, charTargets));
  const wrong = result === 'fix' ? firstLook(recipe, family, rows, example, base, chars, charTargets) : -1;
  return (
    <section className="trace-jump" aria-labelledby={`${id}-jump`}>
      <h3 id={`${id}-jump`}><Calculator size={20} aria-hidden="true"/>{t.jumpTitle}</h3>
      <p className="trace-help"><Prose text={t.jumpHelp}/></p>
      <div className="trace-jump-row">
        <span className="trace-jump-pick" role="group" aria-label={t.jumpColumn}>
          {columns.map(each => (
            <button key={each.column} type="button" className="trace-jump-btn" aria-pressed={col === each.column} aria-label={`${each.target}, ${cellName(t, each, '')}`}
              onClick={() => { setCol(each.column); setValue(''); decide(null); }}><code translate="no" lang="en" dir="ltr">{each.target}</code>
              {/* Two boxes of the same variable (2560 Q1's y on lines 8 and 10) say which line each is. */}
              {columns.filter(other => other.target === each.target).length > 1 && <small aria-hidden="true"> {cellName(t, each, '')}</small>}</button>
          ))}
        </span>
        {/* A new round or box clears the value, so one value cannot be swept across rounds (P1 2). */}
        <label>{t.jumpRound} <input ref={farBox} className="trace-jump-input" inputMode="numeric" value={far} maxLength={4}
          onChange={event => { setFar(event.target.value.replace(/\D/g, '')); setValue(''); decide(null); }}/></label>
      </div>
      {/* The rule, then the far round's sum with the child's numbers: the math that makes 100 rows unnecessary. */}
      <p className="trace-jump-rule"><Prose text={ruleText}/>{numbers.length > 1 && <> <span className="trace-jump-from">({numbers.slice(-4).join(' → ')})</span></>}</p>
      {k > 0 && rule && (
        <p className="trace-jump-sum">
          {/* Said as fact only when the code keeps the rule all the way; otherwise a guess the child tests with more rows. */}
          {!sure && <><Prose text={t.jumpGuessIf}/>{' '}</>}
          {sum ? <><Prose text={fill(t.jumpSumIs, { round: roundOf(farRound - 1), var: target, k })}/>{' '}<code translate="no" lang="en" dir="ltr">{shown(sum)}</code></>
            : rule.kind === 'two' ? <Prose text={fill(t.jumpTwoHow, { var: target })}/>
            : rule.kind === 'times' ? <Prose text={fill(t.jumpTimesHow, { var: target, last, r: rule.r, k })}/>
            : null}
          {!sure && <>{' '}<Prose text={t.jumpGuessTest}/></>}
        </p>
      )}
      {farRound >= 1 && farRound - 1 <= base && <p className="trace-help"><Prose text={t.jumpInTable}/></p>}
      {/* Whether that round runs at all is the child's own check, never this card's (P1 1). */}
      {k > 0 && loop && <p className="trace-help"><Prose text={fill(t.jumpLoopStill, { round: roundOf(farRound - 1), var: loop.name, unit: unitName(t, loop.unit) })}/></p>}
      {/* Card 6 M3: Check is the one main action; the scratch paper is the helper beside it (main only with no check). */}
      {checkable && (
        <div className="trace-jump-row">
          <label><Prose text={fill(t.jumpValue, { var: target || '?', round: farRound ? roundOf(farRound - 1) : '?' })}/> <input className="trace-jump-input" value={value} maxLength={12}
            onChange={event => { setValue(event.target.value); decide(null); }}/></label>
          <button type="button" className="trace-btn" data-primary disabled={k <= 0 || !value.trim() || k > JUMP_LIMIT} onClick={check}>{t.jumpCheck}</button>
        </div>
      )}
      <div className="trace-jump-row">
        <button type="button" className="trace-btn" data-primary={!checkable || undefined} disabled={k <= 0} onClick={() => onScratch(`${roundOf(farRound - 1)}: ${target} = ${sure && sum ? sum : ''}`)}>{t.jumpScratch}</button>
      </div>
      <div className="trace-help trace-jump-note" aria-live="polite" data-result={result ?? undefined}>
        {result === 'right' && <><strong className="trace-jump-landed">{t.jumpRightTitle}</strong>
          <p><span className="trace-stage-mark" data-mark="fits"><Check size={16} aria-hidden="true"/>{fill(t.jumpRight, { round: roundOf(farRound - 1) })}</span></p>
          <button type="button" className="trace-btn" onClick={onTable}>{t.jumpBackToTable}</button></>}
        {result === 'look' && <><p><span className="trace-stage-mark" data-mark="look"><RotateCcw size={16} aria-hidden="true"/>{t.stageLook}</span> {fill(t.jumpLook, { from: roundOf(base), to: roundOf(farRound - 1), n: k })}</p>
          <button type="button" className="trace-btn" onClick={() => { farBox.current?.focus(); farBox.current?.select(); }}>{t.jumpTryAgain}</button></>}
        {result === 'fix' && <Prose text={fill(t.jumpFix, { round: roundOf(Math.max(wrong, 0)) })}/>}
        {result === 'none' && t.jumpNone}
        {!result && !checkable && t.jumpNoCheck}
      </div>
    </section>
  );
}

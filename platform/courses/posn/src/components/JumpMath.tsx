// "Jump to a far round" (the Owner, 9 Oct 12:40: "the Math solution that help finding the value between loop is now must
// be telling ... if there 100 loop it no joke"): under the working table, the rule a box follows in the child's own rows,
// said as math with the child's numbers ("x: +1 each round, so Round 66 = 4 + 61 × 1"), one tap to start that sum on the
// scratch paper (which works it out), and a check of the far value that says only right or look again (the Owner 11:53).
// Everything comes from the child's rows and the recipes; the far value is never shown by this card.
import { useState } from 'react';
import { Check, Calculator, RotateCcw } from 'lucide-react';
import type { PlayerCopy } from '../copy.ts';
import { fill, isDash, norm } from '../trace-core.ts';
import type { StageRecipe } from '../stage/model.ts';
import { canJump, checkJump, farSum, JUMP_LIMIT, lastFull, ruleOf, type JumpResult } from '../stage/jump.ts';
import type { StageFamily } from '../stage/run.ts';
import { cellName } from './CodeStage.tsx';
import { Prose } from './Prose.tsx';

export interface JumpState { round: number; column: number; result: JumpResult }

export function JumpMath({ id, t, example, recipe, family, rows, chars, charTargets, onScratch, onResult }: {
  id: string; t: PlayerCopy; example: number; recipe: StageRecipe; family: StageFamily; rows: readonly (readonly string[])[];
  chars: ReadonlySet<string>; charTargets: readonly boolean[];
  /** Puts a line on the scratch paper ("Round 66: x = 4 + 61 * 1") and focuses it. */
  onScratch: (text: string) => void;
  /** The far check's result, so the game view can celebrate it. */
  onResult: (state: JumpState | null) => void;
}) {
  const roundOf = (row: number) => fill(t.round, { n: row + 1 });
  const base = lastFull(rows);
  const columns = recipe.cells.filter(cell => cell.target);
  const [col, setCol] = useState(() => columns.find(cell => cell.kind === 'line')?.column ?? columns[0]?.column ?? 0);
  const [far, setFar] = useState(''); const [value, setValue] = useState('');
  const [result, setResult] = useState<JumpResult | null>(null);
  if (base - example + 1 < 3 || !columns.length) return null;
  const farRound = /^\d+$/.test(far) ? Number(far) : 0;
  const k = farRound - 1 - base;
  const cell = recipe.cells[col]; const target = cell?.target ?? '';
  const series = rows.slice(0, base + 1).map(row => norm(row[col]));
  const numbers = series.every(each => /^-?\d+$/.test(each) && !isDash(each)) ? series.map(Number) : [];
  const rule = numbers.length ? ruleOf(numbers) : null;
  const last = numbers.at(-1) ?? 0;
  const sum = rule && k > 0 ? farSum(rule, last, k) : null;
  const shown = (text: string) => text.replace(/\*/g, '×');
  const ruleText = !rule ? t.jumpNoRule
    : rule.kind === 'step' ? fill(rule.d >= 0 ? t.jumpRuleUp : t.jumpRuleDown, { var: target, d: Math.abs(rule.d) })
    : rule.kind === 'two' ? fill(t.jumpRuleTwo, { var: target })
    : rule.kind === 'grow' ? fill(t.jumpRuleGrow, { var: target, e: rule.e })
    : fill(t.jumpRuleTimes, { var: target, r: rule.r });
  const decide = (next: JumpResult | null) => { setResult(next); onResult(next && farRound ? { round: farRound, column: col, result: next } : null); };
  const check = () => decide(checkJump(recipe, family, rows, farRound, col, value, chars, charTargets));
  return (
    <section className="trace-jump" aria-labelledby={`${id}-jump`}>
      <h3 id={`${id}-jump`}><Calculator size={20} aria-hidden="true"/>{t.jumpTitle}</h3>
      <p className="trace-help"><Prose text={t.jumpHelp}/></p>
      <div className="trace-jump-row">
        <span className="trace-jump-pick" role="group" aria-label={t.jumpColumn}>
          {columns.map(each => (
            <button key={each.column} type="button" className="trace-jump-btn" aria-pressed={col === each.column} aria-label={`${each.target}, ${cellName(t, each, '')}`}
              onClick={() => { setCol(each.column); decide(null); }}><code translate="no" lang="en" dir="ltr">{each.target}</code>
              {/* Two boxes of the same variable (2560 Q1's y on lines 8 and 10) say which line each is. */}
              {columns.filter(other => other.target === each.target).length > 1 && <small aria-hidden="true"> {cellName(t, each, '')}</small>}</button>
          ))}
        </span>
        <label>{t.jumpRound} <input className="trace-jump-input" inputMode="numeric" value={far} maxLength={4}
          onChange={event => { setFar(event.target.value.replace(/\D/g, '')); decide(null); }}/></label>
      </div>
      {/* The rule, then the far round's sum with the child's numbers: the math that makes 100 rows unnecessary. */}
      <p className="trace-jump-rule"><Prose text={ruleText}/>{numbers.length > 1 && <> <span className="trace-jump-from">({numbers.slice(-4).join(' → ')})</span></>}</p>
      {k > 0 && (
        <p className="trace-jump-sum">
          {sum ? <><Prose text={fill(t.jumpSumIs, { round: roundOf(farRound - 1), var: target, k })}/>{' '}<code translate="no" lang="en" dir="ltr">{shown(sum)}</code></>
            : rule?.kind === 'two' ? <Prose text={fill(t.jumpTwoHow, { var: target })}/>
            : rule?.kind === 'times' ? <Prose text={fill(t.jumpTimesHow, { var: target, last, r: rule.r, k })}/>
            : null}
          {farRound - 1 <= base && <Prose text={t.jumpInTable}/>}
        </p>
      )}
      <div className="trace-jump-row">
        <button type="button" className="trace-btn" disabled={k <= 0} onClick={() => onScratch(`${roundOf(farRound - 1)}: ${target} = ${sum ?? ''}`)}>{t.jumpScratch}</button>
      </div>
      {canJump(recipe) && (
        <div className="trace-jump-row">
          <label><Prose text={fill(t.jumpValue, { var: target || '?', round: farRound ? roundOf(farRound - 1) : '?' })}/> <input className="trace-jump-input" value={value} maxLength={12}
            onChange={event => { setValue(event.target.value); decide(null); }}/></label>
          <button type="button" className="trace-btn" disabled={k <= 0 || !value.trim() || k > JUMP_LIMIT} onClick={check}>{t.jumpCheck}</button>
        </div>
      )}
      <p className="trace-help trace-jump-note" aria-live="polite">
        {result === 'right' && <span className="trace-stage-mark" data-mark="fits"><Check size={16} aria-hidden="true"/>{fill(t.jumpRight, { round: roundOf(farRound - 1) })}</span>}
        {result === 'look' && <><span className="trace-stage-mark" data-mark="look"><RotateCcw size={16} aria-hidden="true"/>{t.stageLook}</span> {fill(t.jumpLook, { from: roundOf(base), to: roundOf(farRound - 1), n: k })}</>}
        {result === 'past' && fill(t.jumpPast, { round: roundOf(farRound - 1) })}
        {result === 'none' && t.jumpNone}
        {!result && !canJump(recipe) && t.jumpNoCheck}
      </p>
    </section>
  );
}

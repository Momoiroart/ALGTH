// The game view of "What the code does" (the Owner, 9 Oct 11:31 and 11:53: "mixing current way of visualizing and also
// has the gamifing side by side in the same Box ... More playful"). The same row as the clear view, as a game turn:
// each variable a stat card with its value and last change, a ROUND counter, the row's units as cards with Bit (a small
// robot of our own) standing on the one being written and reacting to its mark, the sum in big type, the loop's check as
// a meter, the rounds as a track, and the jump to a far round (checked against the child's own rows, never shown).
// Techniques only from the Owner's reference videos (a status bar, a turn counter, a meter toward the loop's limit); no
// artwork, frames or words copied. Everything comes from the child's rows and the recipes: no points, no answers.
import { useState } from 'react';
import { Check, Flag, RotateCcw } from 'lucide-react';
import type { PlayerCopy } from '../copy.ts';
import { fill, isDash, norm } from '../trace-core.ts';
import type { Locale } from '../types.ts';
import type { CellView, StageRecipe } from '../stage/model.ts';
import { canJump, changes, checkJump, JUMP_LIMIT, lastFull, type JumpResult } from '../stage/jump.ts';
import type { StageFamily } from '../stage/run.ts';
import { cellName } from './CodeStage.tsx';
import { Boxed, Prose } from './Prose.tsx';

/** Bit: a small robot of our own. Its face follows the chosen cell's mark: a smile when it fits, a tilt and a ? to look again. */
function Bit({ mood }: { mood: 'fits' | 'look' | 'idle' }) {
  return (
    <svg className="trace-bot" data-mood={mood} viewBox="0 0 40 44" width="40" height="44" aria-hidden="true" focusable="false">
      <line x1="20" y1="2" x2="20" y2="9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="20" cy="3" r="2.5" fill="currentColor"/>
      <g className="trace-bot-head">
        <rect x="5" y="9" width="30" height="24" rx="8" fill="var(--trace-bot-face)" stroke="currentColor" strokeWidth="2.5"/>
        <circle cx="14" cy="20" r="3" fill="currentColor"/><circle cx="26" cy="20" r="3" fill="currentColor"/>
        {mood === 'fits' && <path d="M13 26 Q20 31 27 26" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>}
        {mood === 'look' && <path d="M14 28 L26 27" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>}
        {mood === 'idle' && <path d="M15 27 L25 27" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>}
      </g>
      <rect x="11" y="35" width="18" height="7" rx="3" fill="currentColor"/>
      {mood === 'look' && <text x="36" y="12" fontSize="12" fontWeight="800" fill="currentColor">?</text>}
    </svg>
  );
}

export function GameStage({ id, locale, t, example, recipe, family, rows, row: r, col, views, chars, charTargets, onPick, onWorkOut }: {
  id: string; locale: Locale; t: PlayerCopy; example: number; recipe: StageRecipe; family: StageFamily;
  rows: readonly (readonly string[])[]; row: number; col: number; views: readonly CellView[];
  chars: ReadonlySet<string>; charTargets: readonly boolean[];
  onPick: (row: number, col: number) => void;
  /** Starts a far round on the scratch paper ("Round 66: fib = "), as Crack the pattern's "?" does. */
  onWorkOut: (round: number, column: number, start: string) => void;
}) {
  const roundOf = (row: number) => fill(t.round, { n: row + 1 });
  const current = recipe.cells[col]; const view = views[col];
  const mine = norm(rows[r]?.[col]);
  const mood = view?.mark === 'fits' ? 'fits' : view?.mark === 'look' ? 'look' : 'idle';
  const names = [...new Set(recipe.cells.map(cell => cell.target).filter(Boolean))];
  /** A variable's value at the chosen cell, and its change from the row before (the child's own rows). */
  const stat = (name: string) => {
    let now = ''; let before = '';
    for (let c = col; c >= 0; c--) if (recipe.cells[c].target === name) { now = norm(rows[r]?.[c]); break; }
    let last = -1; recipe.cells.forEach((cell, c) => { if (cell.target === name) last = c; });
    if (!now && last >= 0) now = norm(rows[r - 1]?.[last]);
    if (last >= 0) before = norm(rows[r - 1]?.[last]);
    const series = rows.slice(0, r + 1).map(row => norm(row[last])).filter(value => /^-?\d+$/.test(value)).map(Number);
    const low = Math.min(...series), high = Math.max(...series);
    const share = /^-?\d+$/.test(now) && series.length ? (Number(now) - low) / Math.max(1, high - low) : 0;
    const delta = /^-?\d+$/.test(now) && /^-?\d+$/.test(before) ? Number(now) - Number(before) : null;
    return { now, share, delta };
  };
  // The loop's meter: how far its variable has gone toward a written limit ("x<=10"); a box keeps its limit a box.
  const loop = recipe.loop;
  const meter = (() => {
    if (!loop) return null;
    const value = norm(rows[r]?.[loop.column]); const start = norm(rows[0]?.[loop.column]);
    const limit = /^\s*[A-Za-z_]\w*\s*(<=|<|>=|>)\s*(-?\d+)\s*$/.exec(loop.check);
    if (loop.boxed || !limit || !/^-?\d+$/.test(value) || !/^-?\d+$/.test(start)) return { value, share: null as number | null };
    const goal = Number(limit[2]); const span = goal - Number(start);
    return { value, share: span ? Math.min(1, Math.max(0, (Number(value) - Number(start)) / span)) : 1 };
  })();
  const loopFilled = loop && meter?.value && !isDash(meter.value) ? family.fill(loop.check, { [loop.name]: meter.value }, chars) : null;
  // The jump to a far round.
  const base = lastFull(rows);
  const written = base - example + 1;
  const jumpable = canJump(recipe);
  const steps = changes(rows, base);
  const [far, setFar] = useState(''); const [farValue, setFarValue] = useState(''); const [farCol, setFarCol] = useState(() => Math.max(0, recipe.cells.findIndex(cell => cell.target)));
  const [result, setResult] = useState<{ result: JumpResult; round: number } | null>(null);
  const farRound = /^\d+$/.test(far) ? Number(far) : 0;
  const farTarget = recipe.cells[farCol]?.target || '';
  const check = () => setResult({ result: checkJump(recipe, family, rows, farRound, farCol, farValue, chars, charTargets), round: farRound });
  const jumps = farRound > base + 1 ? farRound - 1 - base : 0;
  return (
    <section className="trace-game" aria-labelledby={`${id}-game`}>
      <h4 id={`${id}-game`} className="trace-game-title">{t.gameTitle}</h4>
      <div className="trace-game-hud" role="group" aria-label={t.stageVars}>
        <div className="trace-game-stat" data-round=""><b>{t.gameRound}</b><span className="trace-game-n">{r + 1}</span></div>
        {names.map(name => {
          const s = stat(name); const target = current.target === name;
          return (
            <div key={name} className="trace-game-stat" data-target={target || undefined}>
              <b><code translate="no" lang="en" dir="ltr">{name}</code></b>
              <code className="trace-game-n" translate="no" lang="en" dir="ltr">{s.now || '?'}</code>
              <span className="trace-game-bar" aria-hidden="true"><i style={{ inlineSize: `${Math.round(8 + 92 * s.share)}%` }}/></span>
              <span className="trace-game-delta">{s.delta === null ? ' ' : s.delta > 0 ? `+${s.delta} ▲` : s.delta < 0 ? `−${-s.delta} ▼` : '= 0'}</span>
            </div>
          );
        })}
      </div>
      <div className="trace-game-arena">
        <div className="trace-game-action">
          <ol className="trace-game-queue">
            {recipe.cells.map(cell => {
              const each = views[cell.column]; const now = cell.column === col;
              return (
                <li key={cell.column} data-now={now || undefined} data-mark={each.mark !== 'none' ? each.mark : undefined}>
                  {now && <Bit mood={mood}/>}
                  <button type="button" className="trace-game-card" disabled={r < example} aria-current={now ? 'step' : undefined} onClick={() => onPick(r, cell.column)}
                    aria-label={`${cellName(t, cell, roundOf(r))}${cell.target ? `, ${cell.target}` : ''}`}>
                    {each.mark === 'fits' ? <Check size={14} aria-hidden="true"/> : each.mark === 'look' ? <RotateCcw size={14} aria-hidden="true"/> : null}
                    <span aria-hidden="true">{cell.unit.kind === 'line' && (cell.text || cell.kind === 'line') ? cell.unit.line : '·'}</span>
                    {cell.target && <code translate="no" lang="en" dir="ltr" aria-hidden="true">{cell.target}</code>}
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="trace-game-big">
            {view?.filled ? <code translate="no" lang="en" dir="ltr"><Boxed text={view.filled} locale={locale}/></code> : null}
            {view?.filled && <span aria-hidden="true">→</span>}
            <code className="trace-game-slot" data-blank={!mine || undefined} translate="no" lang="en" dir="ltr">{current.target || t.stagePrints} {mine || '?'}</code>
          </p>
          {/* Words with every mark, never colour or a face alone. */}
          <p className="trace-game-says" aria-hidden="true">{view?.mark === 'fits' ? t.stageFits : view?.mark === 'look' ? t.stageLook : t.gameIdle}</p>
        </div>
        {loop && meter && (
          <div className="trace-game-meter">
            <code translate="no" lang="en" dir="ltr"><Boxed text={loop.check} locale={locale}/></code>
            <span className="trace-game-tube" aria-hidden="true"><span className="trace-game-limit"/>{meter.share !== null && <i style={{ blockSize: `${Math.round(8 + 92 * meter.share)}%` }}/>}</span>
            {loopFilled && <code translate="no" lang="en" dir="ltr"><Boxed text={loopFilled} locale={locale}/></code>}
            {loop.boxed && <small>{t.gameBox}</small>}
          </div>
        )}
      </div>
      <div className="trace-game-track" aria-label={t.gameTrack} role="group">
        {rows.map((_, k) => (
          <button key={k} type="button" className="trace-game-dot" data-now={k === r || undefined} data-done={k <= base || undefined} disabled={k < example}
            aria-label={roundOf(k)} onClick={() => onPick(k, col)}>{k + 1}</button>
        ))}
        <span aria-hidden="true">···</span>
        <span className="trace-game-goal" aria-hidden="true"><Flag size={14}/>{farRound > rows.length ? farRound : '?'}</span>
      </div>
      {/* The 66-round answer (the Owner 11:31): a few rows, the pattern, then the far round on the scratch paper. */}
      {written >= 3 && (
        <div className="trace-game-jump">
          <h5>{t.jumpTitle}</h5>
          <p><Prose text={t.jumpHelp}/></p>
          <p className="trace-game-changes"><b>{t.jumpChanges}</b>{' '}
            {recipe.cells.map(cell => steps[cell.column]?.length && cell.target ? <span key={cell.column}><code translate="no" lang="en" dir="ltr">{cell.target}</code> <em>{steps[cell.column].join(' ')}</em></span> : null)}
          </p>
          <div className="trace-game-jumprow">
            <label>{t.jumpRound} <input className="trace-game-input" inputMode="numeric" value={far} maxLength={4} onChange={event => { setFar(event.target.value.replace(/\D/g, '')); setResult(null); }} aria-describedby={`${id}-jump-note`}/></label>
            {/* Which box: buttons with the variable in code (a Thai page shows no Latin word outside code; 44 px targets). */}
            {names.length > 1 && (
              <span className="trace-game-pick" role="group" aria-label={t.jumpColumn}>
                {recipe.cells.map(cell => cell.target ? (
                  <button key={cell.column} type="button" className="trace-game-pick-btn" aria-pressed={farCol === cell.column} aria-label={`${cell.target}, ${cellName(t, cell, '')}`}
                    onClick={() => { setFarCol(cell.column); setResult(null); }}><code translate="no" lang="en" dir="ltr">{cell.target}</code></button>
                ) : null)}
              </span>
            )}
            <button type="button" className="trace-btn" disabled={farRound <= rows.length} onClick={() => onWorkOut(farRound, farCol, `${roundOf(farRound - 1)}: ${farTarget} = `)}>{t.jumpScratch}</button>
          </div>
          {jumpable && (
            <div className="trace-game-jumprow">
              <label><Prose text={fill(t.jumpValue, { var: farTarget || '?', round: farRound ? roundOf(farRound - 1) : '?' })}/> <input className="trace-game-input" value={farValue} maxLength={12} onChange={event => { setFarValue(event.target.value); setResult(null); }}/></label>
              <button type="button" className="trace-btn" disabled={farRound <= base + 1 || !farValue.trim() || farRound - 1 - base > JUMP_LIMIT} onClick={check}>{t.jumpCheck}</button>
            </div>
          )}
          <p id={`${id}-jump-note`} className="trace-help" aria-live="polite">
            {result?.result === 'right' && <span className="trace-stage-mark" data-mark="fits"><Check size={16} aria-hidden="true"/>{fill(t.jumpRight, { round: roundOf(result.round - 1) })}</span>}
            {result?.result === 'look' && <><span className="trace-stage-mark" data-mark="look"><RotateCcw size={16} aria-hidden="true"/>{t.stageLook}</span> {fill(t.jumpLook, { from: roundOf(base), to: roundOf(result.round - 1), n: result.round - 1 - base })}</>}
            {result?.result === 'past' && fill(t.jumpPast, { round: roundOf(result.round - 1) })}
            {result?.result === 'none' && t.jumpNone}
            {!result && (jumps ? fill(t.jumpCount, { from: roundOf(base), to: roundOf(farRound - 1), n: jumps }) : jumpable ? '' : t.jumpNoCheck)}
          </p>
        </div>
      )}
    </section>
  );
}

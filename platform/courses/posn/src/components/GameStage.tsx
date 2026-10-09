// The game view of "What the code does" (the Owner, 9 Oct 11:53 and 12:40: "make character more cute with more action.
// like in the penguin video or slime bubble sort. that make clear movement when you do right change but you get to the
// right direction"). Each variable is a slime of our own drawing, its value on its head and its size growing with it.
// The unit being written puts a speech bubble with its sum over its slime. A value that fits makes the slime hop, with
// its change floating up; a copy throws the number across; look again makes it wobble with a ?. Under them a path of the
// rounds: the leader steps forward for each round whose values all fit, and leaps to the flag when a far round is right.
// Techniques only from the Owner's reference videos (characters for values, sizes for amounts, a move for each change);
// no artwork, frames or words copied. Everything comes from the child's rows and the recipes: no points, no answers.
import { Flag } from 'lucide-react';
import type { PlayerCopy } from '../copy.ts';
import { fill, isDash, norm } from '../trace-core.ts';
import type { Locale } from '../types.ts';
import type { CellView, StageRecipe } from '../stage/model.ts';
import { lastFull } from '../stage/jump.ts';
import { rowViews, type StageFamily } from '../stage/run.ts';
import { sourceName, valueAt } from './CodeStage.tsx';
import type { JumpState } from './JumpMath.tsx';
import { Boxed, Prose } from './Prose.tsx';

/** The slimes' colours: one per variable, in the order they appear. */
const COLOURS = ['#b9a2ff', '#7ee2c6', '#ffb38a', '#8fc4ff', '#ffd36e', '#f59fcf'];

/** A slime of our own: a soft body, two eyes and a mouth that follows its mood. */
function Slime({ colour, mood, size }: { colour: string; mood: 'fits' | 'look' | 'idle'; size: number }) {
  return (
    <svg className="trace-slime" data-mood={mood} viewBox="0 0 64 52" width={Math.round(52 * size)} height={Math.round(42 * size)} aria-hidden="true" focusable="false">
      <path d="M6 46 C2 30 12 6 32 6 C52 6 62 30 58 46 Z" fill={colour} stroke="#141a2b" strokeWidth="2.5"/>
      <ellipse cx="22" cy="18" rx="5" ry="3" fill="#ffffff" opacity=".55"/>
      <circle cx="24" cy="28" r="3.6" fill="#141a2b"/><circle cx="40" cy="28" r="3.6" fill="#141a2b"/>
      <circle cx="25.2" cy="26.8" r="1.1" fill="#fff"/><circle cx="41.2" cy="26.8" r="1.1" fill="#fff"/>
      {mood === 'fits' && <path d="M25 35 Q32 42 39 35" fill="none" stroke="#141a2b" strokeWidth="2.6" strokeLinecap="round"/>}
      {mood === 'look' && <path d="M26 38 Q32 34 38 38" fill="none" stroke="#141a2b" strokeWidth="2.6" strokeLinecap="round"/>}
      {mood === 'idle' && <path d="M27 37 L37 37" fill="none" stroke="#141a2b" strokeWidth="2.6" strokeLinecap="round"/>}
      {mood === 'fits' && <><circle cx="17" cy="34" r="3" fill="#ff8fb0" opacity=".7"/><circle cx="47" cy="34" r="3" fill="#ff8fb0" opacity=".7"/></>}
    </svg>
  );
}

export function GameStage({ id, locale, t, example, recipe, family, rows, row: r, col, chars, charTargets, settled = () => true, jump, onPick }: {
  id: string; locale: Locale; t: PlayerCopy; example: number; recipe: StageRecipe; family: StageFamily;
  rows: readonly (readonly string[])[]; row: number; col: number; chars: ReadonlySet<string>; charTargets: readonly boolean[];
  settled?: (column: number) => boolean; jump?: JumpState | null;
  onPick: (row: number, col: number) => void;
}) {
  const views: CellView[] = rowViews(recipe, family, rows, r, chars, charTargets, settled);
  const roundOf = (row: number) => fill(t.round, { n: row + 1 });
  const current = recipe.cells[col]; const view = views[col];
  const names = [...new Set(recipe.cells.map(cell => cell.target).filter(Boolean))];
  const lastColumn = (name: string) => { let last = -1; recipe.cells.forEach((cell, c) => { if (cell.target === name) last = c; }); return last; };
  /** A variable's value at the chosen cell, as the clear view says it (never a carry the lesson withholds). */
  const at = (name: string) => valueAt(recipe, rows, name, r, col).value;
  // Sizes follow the values (bigger values, bigger slimes), between 0.8 and 1.3 of the base.
  const numbers = names.map(name => Number(at(name))).filter(Number.isFinite);
  const low = Math.min(...numbers, 0), high = Math.max(...numbers, 1);
  const sizeOf = (value: string) => (/^-?\d+$/.test(value) ? 0.8 + 0.5 * (Number(value) - low) / Math.max(1, high - low) : 0.9);
  // The change the chosen value made, floated over its slime when it fits.
  const before = current?.target ? norm(rows[r - 1]?.[lastColumn(current.target)]) : '';
  const now = norm(rows[r]?.[col]);
  const change = view?.mark === 'fits' && /^-?\d+$/.test(now) && /^-?\d+$/.test(before) ? Number(now) - Number(before) : null;
  // A copy's source slime: where the thrown number starts.
  const source = view?.from && recipe.cells[view.from.column]?.target ? names.indexOf(recipe.cells[view.from.column].target) : -1;
  const target = current?.target ? names.indexOf(current.target) : -1;
  // The path of rounds: a round counts as walked when no value in it needs a look again.
  const base = lastFull(rows);
  const walked = (row: number) => row < example || (row <= base && rowViews(recipe, family, rows, row, chars, charTargets).every(each => each.mark !== 'look'));
  let leader = 0; for (let k = 0; k < rows.length && walked(k); k++) leader = k;
  const goal = jump && jump.round > rows.length ? jump.round : null;
  const won = jump?.result === 'right';
  // The loop's check with the child's value and a True/False word in colour (the recon's videos 350 and 019): at the row's
  // start, or for a nested table as it runs at the row's end. A plain loop that is false here has ended: the slimes cheer.
  const loop = recipe.loop;
  const loopValues: Record<string, string> = {};
  if (loop) {
    loopValues[loop.name] = norm(rows[r]?.[loop.column]);
    const outer = loop.outer ? recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === loop.outer) : -1;
    if (loop.outer && outer >= 0) loopValues[loop.outer] = norm(rows[r]?.[outer]);
  }
  const loopUsable = Object.values(loopValues).every(value => value && !isDash(value));
  const loopCheck = loop ? loop.next ?? loop.check : '';
  const loopFilled = loop && loopUsable ? family.fill(loopCheck, loopValues, chars) : null;
  const loopHolds = loop && loopFilled && !loop.boxed ? family.holds(loopCheck, loopValues, chars) : null;
  // A plain loop false at this row's start, or a nested one whose inner and outer checks both fail at its end (P2 2).
  const outerHolds = loop?.outerNext && loopUsable ? family.holds(loop.outerNext, loopValues, chars) : null;
  const ended = !!loop && loopHolds === false && (!loop.next || outerHolds === false);
  return (
    <section className="trace-game" aria-labelledby={`${id}-game`}>
      <div className="trace-game-top">
        <h4 id={`${id}-game`} className="trace-game-title">{t.gameTitle}</h4>
        <span className="trace-game-round">{t.gameRound} {r + 1}</span>
        {loop && (
          <span className="trace-game-check" data-holds={loopHolds === null ? undefined : String(loopHolds)}>
            <code translate="no" lang="en" dir="ltr"><Boxed text={loopFilled ?? loopCheck} locale={locale}/></code>
            {loopHolds !== null && <b>{loopHolds ? t.gameTrue : t.gameFalse}</b>}
          </span>
        )}
      </div>
      {/* Keyed by the round: a new round drops the slimes in one after another (the recon's Y2K desktop entrance). */}
      <div className="trace-game-scene" key={`round-${r}`} data-ended={ended || undefined} style={{ ['--trace-slots' as string]: Math.max(1, names.length) }}>
        {names.map((name, k) => {
          const value = at(name); const isTarget = k === target;
          const mood = isTarget ? (view?.mark === 'fits' ? 'fits' : view?.mark === 'look' ? 'look' : 'idle') : 'idle';
          const pick = recipe.cells.findIndex(cell => cell.target === name);
          return (
            <button key={name} type="button" className="trace-game-slot" data-target={isTarget || undefined} data-mood={mood} disabled={r < example}
              aria-label={`${name} = ${value || '?'}`} title={t.gamePick} data-hint={t.gamePick} style={{ ['--i' as string]: k }} onClick={() => onPick(r, pick)}>
              {/* The unit being written speaks: its sum with the child's numbers, or where a copy comes from. */}
              {isTarget && (
                <span className="trace-game-bubble" aria-hidden="true">
                  {view?.filled ? <code translate="no" lang="en" dir="ltr"><Boxed text={view.filled} locale={locale}/></code>
                    : view?.from ? sourceName(t, recipe.cells[view.from.column], roundOf(r + view.from.row))
                    : current.text ? <code translate="no" lang="en" dir="ltr"><Boxed text={current.text} locale={locale}/></code> : '?'}
                </span>
              )}
              {isTarget && change !== null && <span className="trace-game-float" key={`${r}-${col}-${now}`} aria-hidden="true">{change > 0 ? `+${change}` : change < 0 ? `−${-change}` : '='}</span>}
              {isTarget && source >= 0 && source !== target && view?.mark === 'fits' && (
                <span className="trace-game-throw" key={`t-${r}-${col}-${now}`} style={{ ['--trace-from' as string]: source - target }} aria-hidden="true"><code translate="no" lang="en" dir="ltr">{now}</code></span>
              )}
              {mood === 'look' && <span className="trace-game-huh" aria-hidden="true">?</span>}
              {/* Keyed by its value: the tag flashes when it changes (the recon's checkout belt). */}
              <code className="trace-game-tag" key={`v-${value}`} data-changed={value ? '' : undefined} translate="no" lang="en" dir="ltr">{value || '?'}</code>
              <span className="trace-game-body" key={isTarget ? `${mood}-${now}` : undefined}><Slime colour={COLOURS[k % COLOURS.length]} mood={mood} size={sizeOf(value)}/></span>
              <code className="trace-game-name" translate="no" lang="en" dir="ltr">{name}</code>
            </button>
          );
        })}
      </div>
      <p className="trace-game-says" aria-hidden="true">{ended ? t.gameEnded : view?.mark === 'fits' ? t.gameFits : view?.mark === 'look' ? t.gameLook : t.gameIdle}</p>
      {/* The path of rounds: steps forward for each round that fits, toward the far goal. */}
      <div className="trace-game-path" role="group" aria-label={t.gameTrack} data-won={won || undefined}>
        {rows.map((_, k) => (
          <button key={k} type="button" className="trace-game-dot" data-now={k === r || undefined} data-walked={walked(k) || undefined} disabled={k < example}
            aria-label={roundOf(k)} onClick={() => onPick(k, col)}>
            {k + 1}{k === leader && !won && <span className="trace-game-leader" aria-hidden="true"><Slime colour={COLOURS[0]} mood={walked(k) && k > 0 ? 'fits' : 'idle'} size={0.55}/></span>}
          </button>
        ))}
        <span className="trace-game-dots" aria-hidden="true">···</span>
        <span className="trace-game-goal" data-won={won || undefined} aria-hidden="true">
          {won && <span className="trace-game-leader" data-won=""><Slime colour={COLOURS[0]} mood="fits" size={0.55}/></span>}
          <Flag size={14}/>{goal ?? '?'}
        </span>
      </div>
      {won && <p className="trace-game-says" aria-hidden="true"><Prose text={fill(t.gameWon, { round: roundOf((goal ?? 1) - 1) })}/></p>}
    </section>
  );
}

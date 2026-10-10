// The loops module's scene: a slime per variable with its value on its head; the one being written speaks its sum,
// hops when the value fits, wobbles to look again, and catches a copied value thrown from its source.
import { Boxed } from '../Prose.tsx';
import { sourceName } from '../CodeStage.tsx';
import type { GameSceneProps } from './index.ts';
import { Track } from './primitives.tsx';

/** The slimes' colours: one per variable, in the order they appear. */
import { VAR_COLOURS as COLOURS } from './colours.ts';

/** A slime of our own: a soft body, two eyes and a mouth that follows its mood. */
function Slime({ colour, mood, size }: { colour: string; mood: 'fits' | 'look' | 'idle'; size: number }) {
  return (
    // A fixed box; the size is a transform only (stage contract, plan 5.6), so a value never moves the layout.
    <svg className="trace-slime" data-mood={mood} viewBox="0 0 64 52" width={52} height={42} style={size === 1 ? undefined : { transform: `scale(${size})`, transformOrigin: '50% 100%' }} aria-hidden="true" focusable="false">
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

export function SlimeMarker({ happy }: { happy: boolean }) {
  return <Slime colour={COLOURS[0]} mood={happy ? 'fits' : 'idle'} size={0.55}/>;
}

export function SlimeScene({ t, locale, recipe, names, at, row: r, col, example, target, current, view, source, now, ended, roundOf, onPick, onChoose, stoneRef, gate, soft, model, phase, verdict = null, commit = null }: GameSceneProps) {
  // The verdict (the target's mood) waits for the Director's react; the words in its label never wait (v2 plan 3.0).
  const holding = phase === 'highlight' || phase === 'act';
  // Sizes follow the values (bigger values, bigger slimes), between 0.85 and 1.15 of the base: a transform inside a fixed box.
  const numbers = names.map(name => Number(at(name))).filter(Number.isFinite);
  const low = Math.min(...numbers, 0), high = Math.max(...numbers, 1);
  const sizeOf = (value: string) => (/^-?\d+$/.test(value) ? 0.85 + 0.3 * (Number(value) - low) / Math.max(1, high - low) : 1);
  // Only a checked fits cheers (the Owner 10 Oct 21:32: saved and own-pattern boxes stay neutral, with their own words).
  const moodWord = (mood: string) => (mood === 'fits' ? `, ${t.stageFits}` : mood === 'look' ? `, ${t.stageLook}` : soft ? `, ${soft === 'pattern' ? t.softPattern : t.softSaved}` : '');
  // No camera zoom on fits (plan 1.1 cause 1: it scaled the whole stage over the line below): only the slime itself hops.
  return (
    <div className="trace-game-scene trace-slimes" data-spot={target >= 0 || undefined} data-ended={ended || undefined} style={{ ['--trace-slots' as string]: Math.max(1, names.length) }}>
      <div className="trace-journey-team">
      {names.map((name, k) => {
        const value = at(name); const isTarget = k === target;
        const marked = isTarget ? (view?.mark === 'fits' ? 'fits' : view?.mark === 'look' ? 'look' : 'idle') : 'idle';
        // At the react the committed variable's slime shows the verdict, even when Tab or Enter has moved the focus on.
        const committed = phase === 'react' && commit ? names.indexOf(recipe.cells[commit.col]?.target ?? '') : -1;
        const mood = committed >= 0 ? (k === committed ? (verdict === 'fits' ? 'fits' : verdict === 'look' ? 'look' : 'idle') : 'idle') : holding ? 'idle' : marked;
        const pick = recipe.cells.findIndex(cell => cell.target === name);
        return (
          <button key={name} type="button" className="trace-game-slot" data-target={isTarget || undefined} data-mood={mood} disabled={r < example}
            aria-label={`${name} = ${value || '?'}${moodWord(marked)}`} style={{ ['--i' as string]: k }} onClick={() => onPick(r, pick)}>
            {/* The unit being written speaks: its sum with the child's numbers, or where a copy comes from. */}
            {isTarget && (
              <span className="trace-game-bubble" aria-hidden="true">
                {view?.filled ? <code translate="no" lang="en" dir="ltr"><Boxed text={view.filled} locale={locale}/></code>
                  : view?.from ? sourceName(t, recipe.cells[view.from.column], roundOf(r + view.from.row))
                  : current.text ? <code translate="no" lang="en" dir="ltr"><Boxed text={current.text} locale={locale}/></code> : '?'}
              </span>
            )}
            {isTarget && source >= 0 && source !== target && mood === 'fits' && (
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
      {/* The journey (Relief 07:17) on the engine's Track (brief R2, B5): the child's committed rounds as stones, one plain
          next stone, the fog, and the loop's check as the gate at the far end; the hero stands on the chosen round. */}
      <Track t={t} model={model} roundOf={roundOf} onPick={onPick} onChoose={onChoose} stoneRef={stoneRef}
        explorer={<Slime colour={COLOURS[0]} mood={model.slots.find(slot => slot.row === r)?.state === 'walked' ? 'fits' : view?.mark === 'look' ? 'look' : 'idle'} size={0.8}/>}
        goal={gate && <span className="trace-journey-gate" data-holds={gate.holds === null ? undefined : String(gate.holds)} data-ended={ended || undefined}>
          <code translate="no" lang="en" dir="ltr"><Boxed text={gate.text} locale={locale}/></code></span>}/>
    </div>
  );
}

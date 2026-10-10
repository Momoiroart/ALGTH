// The loops module's scene: a slime per variable with its value on its head; the one being written speaks its sum,
// hops when the value fits, wobbles to look again, and catches a copied value thrown from its source.
import { useEffect, useRef } from 'react';
import { loadMotion } from '@algorithmics/course-sdk';
import { Boxed } from '../Prose.tsx';
import { sourceName } from '../CodeStage.tsx';
import type { GameSceneProps } from './index.ts';

/** The slimes' colours: one per variable, in the order they appear. */
import { VAR_COLOURS as COLOURS } from './colours.ts';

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

export function SlimeMarker({ happy }: { happy: boolean }) {
  return <Slime colour={COLOURS[0]} mood={happy ? 'fits' : 'idle'} size={0.55}/>;
}

export function SlimeScene({ t, locale, recipe, rows, names, at, row: r, col, example, target, current, view, change, source, now, ended, roundOf, onPick, onStep, stoneRef, walked, gate, soft }: GameSceneProps) {
  // Sizes follow the values (bigger values, bigger slimes), between 0.8 and 1.3 of the base.
  const numbers = names.map(name => Number(at(name))).filter(Number.isFinite);
  const low = Math.min(...numbers, 0), high = Math.max(...numbers, 1);
  const sizeOf = (value: string) => (/^-?\d+$/.test(value) ? 0.8 + 0.5 * (Number(value) - low) / Math.max(1, high - low) : 0.9);
  // An unchecked box cheers with the 'fits' mood, but its words stay saved / fits your pattern, never right (Relief 08:25 P1).
  const moodWord = (mood: string) => (mood === 'fits' ? `, ${soft === 'pattern' ? t.softPattern : soft === 'saved' ? t.softSaved : t.stageFits}` : mood === 'look' ? `, ${t.stageLook}` : '');
  // GameStage keys the scene by the round: a new round drops the slimes in one after another (the recon's Y2K desktop entrance).
  // The camera (Relief 07:06, the reference videos): a value that fits zooms in on its slime for a moment, then back out;
  // a calm or lite device never moves it (loadMotion gives null).
  const sceneRef = useRef<HTMLDivElement>(null);
  // The journey's stones: a window of up to six rounds around the chosen one.
  const STONES = 6;
  const from = Math.max(0, Math.min(r - 2, rows.length - STONES));
  const shown = rows.map((_, k) => k).slice(from, from + STONES);
  const fits = target >= 0 && view?.mark === 'fits';
  useEffect(() => {
    const el = sceneRef.current;
    if (!fits || !el) return;
    let tween: { progress: (value: number) => { kill: () => void } } | null = null; let live = true;
    const x = ((target + 0.5) / Math.max(1, names.length)) * 100;
    void loadMotion().then(gsap => { if (gsap && live) tween = gsap.fromTo(el, { scale: 1 }, { scale: 1.12, transformOrigin: `${x}% 85%`, duration: 0.3, ease: 'power2.out', yoyo: true, repeat: 1, clearProps: 'transform' }); });
    return () => { live = false; tween?.progress(1).kill(); };
  }, [fits, target, names.length, r, col, now]);
  return (
    <div ref={sceneRef} className="trace-game-scene trace-slimes" data-spot={target >= 0 || undefined} data-ended={ended || undefined} style={{ ['--trace-slots' as string]: Math.max(1, names.length) }}>
      <div className="trace-journey-team">
      {names.map((name, k) => {
        const value = at(name); const isTarget = k === target;
        const mood = isTarget ? (view?.mark === 'fits' ? 'fits' : view?.mark === 'look' ? 'look' : 'idle') : 'idle';
        const pick = recipe.cells.findIndex(cell => cell.target === name);
        return (
          <button key={name} type="button" className="trace-game-slot" data-target={isTarget || undefined} data-mood={mood} disabled={r < example}
            aria-label={`${name} = ${value || '?'}${moodWord(mood)}`} style={{ ['--i' as string]: k }} onClick={() => onPick(r, pick)}>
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
      {/* The journey (Relief 07:17: a path the slime walks one step per round, the loop's check as its gate): visual only,
          the frame's round dots are the way to move between rounds by keyboard. */}
      {/* The one round tracker (brief B5): one tab stop, the arrow keys move between rounds, each stone says its state. */}
      <div className="trace-journey" role="group" aria-label={t.gameTrack} style={{ ['--stones' as string]: shown.length, ['--at' as string]: Math.max(0, r - from) }}>
        {shown.map(k => (
          <button key={k} ref={stoneRef(k)} type="button" className="trace-journey-stone" data-walked={walked[k] || undefined} data-now={k === r || undefined}
            disabled={k < example} tabIndex={k === r ? 0 : -1} aria-current={k === r ? 'step' : undefined}
            aria-label={`${roundOf(k)}${k < example ? '' : walked[k] ? `, ${t.gameDone}` : ''}`} onClick={() => onPick(k, col)} onKeyDown={event => onStep(event, k)}>{k + 1}</button>
        ))}
        <span className="trace-journey-hero" aria-hidden="true"><Slime colour={COLOURS[0]} mood={walked[r] && r >= example ? 'fits' : view?.mark === 'look' ? 'look' : 'idle'} size={0.8}/></span>
        {gate && <span className="trace-journey-gate" data-holds={gate.holds === null ? undefined : String(gate.holds)} data-ended={ended || undefined}>
          <code translate="no" lang="en" dir="ltr"><Boxed text={gate.text} locale={locale}/></code></span>}
      </div>
    </div>
  );
}

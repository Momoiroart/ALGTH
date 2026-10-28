// The loops module's scene: a slime per variable with its value on its head; the one being written speaks its sum,
// hops when the value fits, wobbles to look again, and catches a copied value thrown from its source.
import { useEffect, useRef, useState } from 'react';
import { Boxed } from '../Prose.tsx';
import { sourceName } from '../CodeStage.tsx';
import type { GameSceneProps } from './index.ts';
import { Track } from './primitives.tsx';

/** The slimes' colours: one per variable, in the order they appear. */
import { VAR_COLOURS as COLOURS } from './colours.ts';
import { island3d } from './islandGate.ts';
import type { Meadow3D, MeadowLayout, MeadowView } from './meadow3d.ts';
import { meadowAction, meadowCopy, meadowLiteState, meadowMoodLine, meadowOperation } from './meadowStory.ts';
import { LiteFriend2D, useLite } from '@algorithmics/lantern-art/revised';
import type { FriendState } from '@algorithmics/lantern-art/friendState';
import './meadowStory.css';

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

/** Lite's slime (card 1 LA1): the young slime's 2D face in the same fixed box, on a ground of its variable's colour. A still
 * slime shows its face without the mood's move (the finished scene, the team at the win; liteMotion.css). */
function LiteSlime({ colour, size, state, win = false, fx = false, still = false }: { colour: string; size: number; state: FriendState; win?: boolean; fx?: boolean; still?: boolean }) {
  return (
    <span className="trace-slime meadow-lite" data-still={still || undefined} style={{ ['--slime' as string]: colour, ...(size === 1 ? {} : { transform: `scale(${size})`, transformOrigin: '50% 100%' }) }}>
      <LiteFriend2D friend="young" state={state} win={win} fx={fx}/>
    </span>
  );
}

/** A wrong box's stone gets a "?" stake (Lite), drawn so a reader hears only the stone's own label. */
const STAKE = (
  <span className="meadow-stake" aria-hidden="true">
    <svg viewBox="0 0 18 26" width="18" height="26"><rect x="7.8" y="11" width="2.4" height="15" rx="1" fill="#7a4a1d"/><rect x="1" y="1" width="16" height="12" rx="3" fill="#fff4e5" stroke="#b45309" strokeWidth="2"/><text x="9" y="11" textAnchor="middle" fontSize="10" fontWeight="800" fill="#b45309">?</text></svg>
  </span>
);

export function SlimeMarker({ happy }: { happy: boolean }) {
  // Lite draws the 2D slime here too; the goal's leap is its move, so its face stays still.
  return useLite() ? <LiteSlime colour={COLOURS[0]!} size={0.55} state={happy ? 'cheering' : 'idle'} still/>
    : <Slime colour={COLOURS[0]} mood={happy ? 'fits' : 'idle'} size={0.55}/>;
}

/** Wun and the young slime for the 3D meadow (island-assets/provenance.json: the Owner-approved character models). */
/** The least scene width (CSS px) the 3D ring needs for its 44 px slots side by side; narrower scenes keep the flat slimes. */
const MEADOW_MIN_PX = 480;
const MEADOW_MODELS = {
  wun: new URL('./island-assets/wun.glb', import.meta.url).href,
  slime: new URL('./island-assets/young.glb', import.meta.url).href,
  environment: new URL('./island-assets/environment-r12.glb', import.meta.url).href,
};

/**
 * The meadow in real 3D (v3 plan §2.3, P5): mounted lazily on the full-mode path only (islandGate.ts), fed only the view
 * this scene already holds (how many slimes, which one acts, the Director-held moods). The slots stay DOM.
 */
export function Meadow3DView({ view, onLayout, onReady, onFail }: { view: MeadowView; onLayout: (layout: MeadowLayout) => void; onReady: () => void; onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const made = useRef<Meadow3D | null>(null);
  const latest = useRef({ view, onLayout, onReady }); latest.current = { view, onLayout, onReady };
  useEffect(() => {
    let live = true;
    // Mounts only if still live (StrictMode's throwaway mount must not take this canvas's WebGL context).
    void import('./meadow3d.ts').then(({ mountMeadow3D }) => (live ? mountMeadow3D(canvas.current!, MEADOW_MODELS, layout => latest.current.onLayout(layout), () => latest.current.onReady(), () => { if (live) onFail(); }) : null)).then(meadow => {
      if (!meadow) return;
      if (!live) { meadow.dispose(); return; }
      made.current = meadow; meadow.update(latest.current.view);
    }).catch(() => { if (live) onFail(); });
    return () => { live = false; made.current?.dispose(); made.current = null; };
  }, []);
  const key = JSON.stringify(view);
  useEffect(() => { made.current?.update(view); }, [key]);
  return <canvas ref={canvas} className="meadow-3d" aria-hidden="true"/>;
}

export function SlimeScene({ t, locale, recipe, names, at, row: r, col, example, target, current, view, source, now, ended, roundOf, onPick, onChoose, stoneRef, gate, soft, model, phase, verdict = null, commit = null, quiet = false, cheer = 0, won = false, finale = 0, finished = false, friend }: GameSceneProps) {
  // The 3D meadow on the main copy in full mode (the pinned copy stays flat); the flat slimes show until its first frame.
  const [want3d] = useState(() => !quiet && island3d('meadow'));
  const [failed, setFailed] = useState(false); const [ready, setReady] = useState(false);
  const [layout, setLayout] = useState<MeadowLayout | null>(null);
  const takeLayout = (next: MeadowLayout) => setLayout(was => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
  // Only a scene with room for the ring (a phone keeps the flat slimes), measured before any 3D download.
  const sceneRef = useRef<HTMLDivElement>(null); const [roomy, setRoomy] = useState(false);
  useEffect(() => { if (want3d) setRoomy((sceneRef.current?.clientWidth ?? 0) >= MEADOW_MIN_PX); }, [want3d]);
  // The clear lanes fit four young slimes at the minimum width; longer variable lists keep the flowing flat layout.
  const on3d = want3d && roomy && names.length <= 4 && !failed;
  const shown3d = on3d && ready && !!layout && layout.slimes.length === names.length;
  // The verdict (the target's mood) waits for the Director's react; the words in its label never wait (v2 plan 3.0).
  const holding = phase === 'highlight' || phase === 'act';
  // Sizes follow the values (bigger values, bigger slimes), between 0.85 and 1.15 of the base: a transform inside a fixed box.
  const numbers = names.map(name => Number(at(name))).filter(Number.isFinite);
  const low = Math.min(...numbers, 0), high = Math.max(...numbers, 1);
  const sizeOf = (value: string) => (/^-?\d+$/.test(value) ? 0.85 + 0.3 * (Number(value) - low) / Math.max(1, high - low) : 1);
  // Only a checked fits cheers (the Owner 10 Oct 21:32: saved and own-pattern boxes stay neutral, with their own words).
  const moodWord = (mood: string) => (mood === 'fits' ? `, ${t.stageFits}` : mood === 'look' ? `, ${t.stageLook}` : soft ? `, ${soft === 'pattern' ? t.softPattern : t.softSaved}` : '');
  // No camera zoom on fits (plan 1.1 cause 1: it scaled the whole stage over the line below): only the slime itself hops.
  // Each slime's mood (the verdict waits for react; at the react the committed variable's slime shows it, even after Tab).
  const committedSlime = phase === 'react' && commit ? names.indexOf(recipe.cells[commit.col]?.target ?? '') : -1;
  // Graphics Lite (card 1 LA1): the mission open on arrival, 2D slimes, a "?" stake, the lit gate; full mode is unchanged.
  const lite = useLite();
  // Lite holds the checked slime's verdict after the react until the child's next check or click (Relief 21:58 FIX 2);
  // Tab or a moved focus keeps it.
  const [held, setHeld] = useState<{ slime: number; mood: 'fits' | 'look' } | null>(null);
  // Dismissal is distinct from arrival: clearing held alone falls back to the selected box's saved fits/look mark.
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    if (holding) { setHeld(null); setDismissed(false); }
    else if (committedSlime >= 0) {
      setHeld(verdict === 'fits' || verdict === 'look' ? { slime: committedSlime, mood: verdict } : null);
      setDismissed(false);
    }
  }, [holding, committedSlime, verdict]);
  const pick = (row: number, column: number) => { setHeld(null); setDismissed(true); onPick(row, column); };
  const choose = (row: number, column: number) => { setHeld(null); setDismissed(true); onChoose(row, column); };
  const moodOf = (k: number): 'idle' | 'fits' | 'look' => {
    const marked = k === target ? (view?.mark === 'fits' ? 'fits' : view?.mark === 'look' ? 'look' : 'idle') : 'idle';
    if (lite && dismissed) return 'idle';
    return committedSlime >= 0 ? (k === committedSlime ? (verdict === 'fits' ? 'fits' : verdict === 'look' ? 'look' : 'idle') : 'idle')
      : holding ? 'idle' : lite && held ? (k === held.slime ? held.mood : 'idle') : marked;
  };
  // The walker crosses only when the child chooses another stone, from the side it came from (Relief 21:58): never on
  // arrival or a reload. The cross ends with the walker's animationend.
  const [walk, setWalk] = useState({ row: r, from: r });
  if (walk.row !== r) setWalk({ row: r, from: walk.row });
  // The beat belongs to the committed box in every phase (Tab or Enter moves focus at once; Relief 18:24 P2 2).
  const commitSlime = commit ? names.indexOf(recipe.cells[commit.col]?.target ?? '') : -1;
  const actingCell = commit ? recipe.cells[commit.col] ?? current : current;
  const operation = meadowOperation(actingCell, names);
  const meadowView: MeadowView = { count: names.length, actor: commit ? commitSlime : target, source: operation.source, operation: operation.kind, moods: names.map((_, k) => moodOf(k)), phase, ended, cheer, won: won || finale > 0, friend };
  const story = meadowCopy[locale];
  // Lite's win is the saved pass (this visit's finale, or a finished sheet on a reload, shown still); a right jump answer
  // cheers but never lights the gate (Relief 21:58).
  const liteWin = finale > 0 || finished;
  const moodLine = lite ? meadowMoodLine(locale, meadowView.moods, liteWin) : null;
  const walkedHere = model.slots.find(slot => slot.row === r)?.state === 'walked';
  return (
    <>
    {!quiet && <div className="meadow-story">
      <details open={lite || undefined}><summary>{story.title}</summary><p>{story.mission}</p></details>
      <p className="meadow-action">{meadowAction(locale, actingCell, names, name => `\u0001${name}\u0001`).split('\u0001').map((part, k) => k % 2 ? <code key={k} translate="no" lang="en" dir="ltr">{part}</code> : part)}{' '}
        {actingCell.text && <code translate="no" lang="en" dir="ltr"><Boxed text={actingCell.text} locale={locale}/></code>}
      </p>
      {/* Lite keeps the line's space when it is empty, so the scene never jumps. */}
      {lite && <p className="meadow-mood">{moodLine}</p>}
    </div>}
    <div ref={sceneRef} className="trace-game-scene trace-slimes" data-beat={phase} data-spot={target >= 0 || undefined} data-ended={ended || undefined} data-three={shown3d || undefined} style={{ ['--trace-slots' as string]: Math.max(1, names.length) }}>
      {on3d && (
        <div className="meadow-field" data-3d={shown3d || undefined} aria-hidden="true">
          <Meadow3DView view={meadowView} onLayout={takeLayout} onReady={() => setReady(true)} onFail={() => setFailed(true)}/>
        </div>
      )}
      <div className="trace-journey-team">
      {names.map((name, k) => {
        const value = at(name); const isTarget = k === target;
        const marked = isTarget ? (view?.mark === 'fits' ? 'fits' : view?.mark === 'look' ? 'look' : 'idle') : 'idle';
        const mood = moodOf(k);
        const column = recipe.cells.findIndex(cell => cell.target === name);
        return (
          <button key={name} type="button" className="trace-game-slot" data-target={isTarget || undefined} data-mood={mood} data-actor={k === meadowView.actor || undefined} disabled={r < example}
            aria-label={`${name} = ${value || '?'}${moodWord(marked)}`} style={{ ['--i' as string]: k, ...(shown3d && layout?.slimes[k] ? { left: layout.slimes[k]!.x, top: layout.slimes[k]!.y } : {}) }} onClick={() => pick(r, column)}>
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
            {mood === 'look' && !lite && <span className="trace-game-huh" aria-hidden="true">?</span>}
            {k === meadowView.actor && phase === 'act' && !shown3d && <span className="meadow-delivery" aria-hidden="true"><svg viewBox="0 0 30 24" width="30" height="24"><rect x="2" y="2" width="26" height="20" rx="4" fill="#fff1cd" stroke="#547c43" strokeWidth="2"/><path d="M8 9h14M8 15h10" stroke="#547c43" strokeWidth="2" strokeLinecap="round"/></svg></span>}
            {/* Keyed by its value: the tag flashes when it changes (the recon's checkout belt). */}
            <code className="trace-game-tag" key={`v-${value}`} data-changed={value ? '' : undefined} translate="no" lang="en" dir="ltr">{value || '?'}</code>
            {/* Lite: unkeyed, so a held face never replays when the focus moves (its mood's own key replays a change). */}
            <span className="trace-game-body" key={isTarget && !lite ? `${mood}-${now}` : undefined}>
              {/* At the win the team shows its proud faces still: the walker, the gate and Wun carry the win's moves (≤ 6 at once). */}
              {lite ? <LiteSlime colour={COLOURS[k % COLOURS.length]!} size={sizeOf(value)} state={meadowLiteState(mood, k === meadowView.actor, holding, won || liteWin)} win={liteWin} fx={mood === 'look'} still={liteWin}/>
                : <Slime colour={COLOURS[k % COLOURS.length]} mood={mood} size={sizeOf(value)}/>}
            </span>
            <code className="trace-game-name" translate="no" lang="en" dir="ltr">{name}</code>
          </button>
        );
      })}
      </div>
      {/* The journey (Relief 07:17) on the engine's Track (brief R2, B5): the child's committed rounds as stones, one plain
          next stone, the fog, and the loop's check as the gate at the far end; the hero stands on the chosen round. */}
      <Track t={t} model={model} roundOf={roundOf} onPick={pick} onChoose={choose} stoneRef={stoneRef}
        explorer={lite
          // Remounted on each newly chosen stone; it crosses onto it (liteMotion.css meadow-cross), then does its mood's move.
          ? <span className="meadow-walker" data-cross={walk.from !== walk.row || undefined} style={{ ['--dir' as string]: walk.row < walk.from ? -1 : 1 }}
              onAnimationEnd={event => { if (event.target === event.currentTarget) setWalk(was => ({ ...was, from: was.row })); }}>
              {/* A reload of a finished sheet shows the win still; this visit's finale plays it once. */}
              <LiteSlime colour={COLOURS[0]!} size={0.8} state={walkedHere || won || liteWin ? 'cheering' : view?.mark === 'look' ? 'puzzled' : 'idle'} win={liteWin} still={finished && !finale}/></span>
          : <Slime colour={COLOURS[0]} mood={walkedHere ? 'fits' : view?.mark === 'look' ? 'look' : 'idle'} size={0.8}/>}
        face={lite ? row => <>{row + 1}{model.slots.find(slot => slot.row === row)?.state === 'look' && STAKE}</> : undefined}
        goal={gate && <span className="trace-journey-gate" data-holds={gate.holds === null ? undefined : String(gate.holds)} data-ended={ended || undefined} data-lit={(lite && liteWin) || undefined} data-fresh={(lite && finale > 0) || undefined}>
          <code translate="no" lang="en" dir="ltr"><Boxed text={gate.text} locale={locale}/></code></span>}/>
    </div>
    </>
  );
}

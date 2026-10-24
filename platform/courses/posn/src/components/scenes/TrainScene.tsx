import { SHARED_MODEL_URLS } from '@algorithmics/lantern-art/models';
import { Friend } from '@algorithmics/lantern-art/revised';
// The arrays-and-strings module's scene, "Letter train" (PLATFORM_STATE_AND_PLAN §3): an array the code prints as a
// literal (2564 Q2's str = {'A','K','F','C'}) is a train, one carriage per element with its index under it; the carriage
// at the child's own index value lights up (and sprouts the mood of the chosen box: fits or look again). No leak: the
// scene shows only what the code prints (the letters) and what the child wrote (the index and the values on the tags);
// it never works a value out (never str[i] - 'A').
import { createContext, useContext, useEffect, useRef, useState, type RefObject } from 'react';
import { cue } from '@algorithmics/course-sdk';
import { Boxed } from '../Prose.tsx';
import { sourceName } from '../CodeStage.tsx';
import { norm } from '../../trace-core.ts';
import type { GameSceneProps } from './index.ts';
import { island3d } from './islandGate.ts';
import type { Train3D, TrainLayout, TrainSnapshot, TrainView } from './train3d.ts';

export const TrainPlaybackContext = createContext<{ snapshot: RefObject<TrainSnapshot | null>; pinned: boolean } | null>(null);

/** Captain Tao and GPT's train for the 3D island (island-assets/provenance.json: Owner-approved models). */
const TRAIN_MODELS = { tao: new URL('./island-assets/tao.glb', import.meta.url).href, engine: SHARED_MODEL_URLS.engine, carriage: SHARED_MODEL_URLS.carriage, environment: new URL('./island-assets/train-environment-r12.glb', import.meta.url).href };

/**
 * The train in real 3D (v3 plan §2.3, P5): mounted lazily on the full-mode path only (islandGate.ts), fed only the view
 * this scene already holds (the printed letters, the child's index, the Director-held mood). The letters stay DOM.
 */
function Train3DView({ view, onLayout, onReady, onFail }: { view: TrainView; onLayout: (layout: TrainLayout) => void; onReady: () => void; onFail: () => void }) {
  const local = useRef<TrainSnapshot | null>(null), shared = useContext(TrainPlaybackContext), playback = shared?.snapshot ?? local;
  const canvas = useRef<HTMLCanvasElement>(null);
  const made = useRef<Train3D | null>(null);
  const latest = useRef({ view, onLayout, onReady }); latest.current = { view, onLayout, onReady };
  useEffect(() => {
    let live = true;
    // Mounts only if still live (StrictMode's throwaway mount must not take this canvas's WebGL context).
    void import('./train3d.ts').then(({ mountTrain3D }) => (live ? mountTrain3D(canvas.current!, TRAIN_MODELS, layout => { if (live) latest.current.onLayout(layout); }, () => { if (live) latest.current.onReady(); }, () => { if (live) onFail(); }, () => playback.current) : null)).then(train => {
      if (!train) return;
      if (!live) { train.dispose(); return; }
      made.current = train; train.update(latest.current.view);
    }).catch(() => { if (live) onFail(); });
    return () => { live = false; if (made.current) { playback.current = made.current.snapshot(); made.current.dispose(); made.current = null; } };
  }, [playback]);
  const key = JSON.stringify(view);
  useEffect(() => { made.current?.update(view); }, [key]);
  return <canvas ref={canvas} className="train-3d" aria-hidden="true"/>;
}

type Mood = 'fits' | 'look' | 'idle';

/** The arrays a line of code prints as literals: `char str[] = {'A','K','F','C'};` gives str: A, K, F, C. */
export function arrayLiterals(code: readonly string[]): { name: string; items: string[] }[] {
  const found: { name: string; items: string[] }[] = [];
  for (const line of code) {
    const match = /\b(?:char|int|long|short)\s+(\w+)\s*\[\s*\d*\s*\]\s*=\s*\{([^}]*)\}/.exec(line);
    if (match) found.push({ name: match[1], items: match[2].split(',').map(item => item.trim().replace(/^'(.*)'$/, '$1')).filter(Boolean) });
  }
  return found;
}

/** The name in the brackets where the code reads the array (`str[i]` gives i), or null. */
export function indexName(code: readonly string[], array: string): string | null {
  for (const line of code) {
    const match = new RegExp(`\\b${array}\\s*\\[\\s*([A-Za-z_]\\w*)\\s*\\]`).exec(line);
    // Not the declaration itself (`char str[4]`): a type word right before the array's name.
    if (match && !/\b(?:char|int|long|short)\s+$/.test(line.slice(0, match.index))) return match[1];
  }
  return null;
}

export function TrainMarker({ happy }: { happy: boolean }) {
  return (
    <svg className="trace-train-marker" data-happy={happy || undefined} viewBox="0 0 32 24" width="26" height="20" aria-hidden="true" focusable="false">
      <rect x="3" y="6" width="22" height="12" rx="3" fill={happy ? '#7ee2a0' : '#8fc4ff'} stroke="#141a2b" strokeWidth="1.5"/>
      <rect x="18" y="2" width="5" height="6" rx="1" fill="#141a2b"/>
      <circle cx="9" cy="20" r="2.6" fill="#141a2b"/><circle cx="20" cy="20" r="2.6" fill="#141a2b"/>
    </svg>
  );
}

export function TrainScene({ t, locale, recipe, code, names, at, rows, row: r, col, example, target, current, view, source, ended, roundOf, onPick, soft, phase, verdict = null, commit = null, quiet = false, model, views = [], settled = () => true, cheer = 0, won = false, finale = 0, friend }: GameSceneProps) {
  // The 3D train in full mode, one live scene at a time (Relief 19:23 P2, as the garden): while the phone or tablet pin
  // shows the island, the main copy lets its scene go and the pinned copy draws it; until a first frame the flat track shows.
  const [want3dHere] = useState(() => island3d('train'));
  const sceneRef = useRef<HTMLDivElement>(null);
  const ownership = useContext(TrainPlaybackContext), coordinated = ownership !== null;
  const [observedPinnedAway, setObservedPinnedAway] = useState(false);
  useEffect(() => {
    if (coordinated) return;
    const work = quiet ? null : sceneRef.current?.closest('.trace-work');
    if (!work) return;
    const read = () => setObservedPinnedAway(work.hasAttribute('data-pinned'));
    read();
    const watch = new MutationObserver(read); watch.observe(work, { attributes: true, attributeFilter: ['data-pinned'] });
    return () => watch.disconnect();
  }, [quiet, coordinated]);
  // Both copies choose their owner in the parent's commit. The old passive cleanup
  // publishes its snapshot before the replacement effect can start a cached model load.
  const pinnedAway = ownership ? (quiet ? !ownership.pinned : ownership.pinned) : observedPinnedAway;
  const want3d = want3dHere && !pinnedAway;
  // A scene that let its 3D go shows the flat track until a new one has drawn.
  useEffect(() => { if (!want3d) { setReady(false); setLayout(null); } }, [want3d]);
  const [failed, setFailed] = useState(false); const [ready, setReady] = useState(false);
  const [layout, setLayout] = useState<TrainLayout | null>(null);
  const takeLayout = (next: TrainLayout) => setLayout(was => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
  // An unchecked box cheers with the 'fits' mood, but its words stay saved / fits your pattern, never right (Relief 08:25 P1).
  const moodWord = (mood: string) => (mood === 'fits' ? `, ${soft === 'pattern' ? t.softPattern : soft === 'saved' ? t.softSaved : t.stageFits}` : mood === 'look' ? `, ${t.stageLook}` : '');
  const marked: Mood = view?.mark === 'fits' ? 'fits' : view?.mark === 'look' ? 'look' : 'idle';
  // The Director (motion plan §3, island scenes 1): the mood waits for react; the carriage lighting up is the neutral act and
  // the words in the labels never wait. At react the committed box shows its verdict even when Tab or Enter moved focus on.
  const holding = phase === 'highlight' || phase === 'act';
  const reacting = phase === 'react' && commit && commit.row === r ? recipe.cells[commit.col] ?? null : null;
  // A react that belongs to another round (focus moved on to the next one) leaves this round's train calm.
  const elsewhere = phase === 'react' && !!commit && commit.row !== r;
  const reacted: Mood = verdict === 'fits' ? 'fits' : verdict === 'look' ? 'look' : 'idle';
  const array = arrayLiterals(code)[0];
  const index = array ? indexName(code, array.name) : null;
  // The child's own index value, when it is a whole number inside the train.
  const written = index ? norm(at(index)) : '';
  const lit = /^\d+$/.test(written) && Number(written) < (array?.items.length ?? 0) ? Number(written) : -1;
  // The train reacts to every box the checker can mark (the Owner 18:3x, "React to every box"), the mood held for react.
  const targetName = names[target] ?? '';
  const moodOf = (name: string): Mood => reacting ? (name === reacting.target ? reacted : 'idle') : holding || elsewhere || name !== targetName ? 'idle' : marked;
  // The train follows the committed box through its whole beat, even after Enter or Tab moved focus to the next round
  // (Relief 19:06 P2 2): its round, its car, its text, its react.
  const beat = commit && phase !== 'idle' ? commit : null;
  const carMood: Mood = phase === 'react' && beat ? reacted : holding ? 'idle' : beat ? 'idle' : marked;
  // The flat track's lit car belongs to this round: another round's react leaves it calm (Relief 14:37 P3).
  const flatMood: Mood = reacting ? reacted : holding || elsewhere ? 'idle' : marked;
  // The story (the Owner 18:40): each round a stop, each box a car (box k = car k, by layout only), the committed box's car
  // during a beat; stops reached = written rounds with no look again; the child's own text goes on the crate.
  const round = Math.max(0, (beat ? beat.row : r) - example);
  const carCount = Math.max(1, array?.items.length ?? 1);
  const slot = (beat ? beat.col : col) % carCount;
  const ticket = beat ? norm(rows[beat.row]?.[beat.col] ?? '') : '';
  // Stops reached: settled rounds whose checkable boxes all fit (the model's sprout: a box still being typed never counts),
  // held until the beat is over, so the train pulls on only after the react (Relief 19:06 P1).
  // The stop's cargo and lanterns come from the table (Relief 19:33 P2 2: both copies, a remount and a revisit agree): car k
  // carries the settled text of its box (box k), lit where that box fits; held through a beat, so the act and react lead.
  const cargoNow = Array.from({ length: carCount }, (_, k) => {
    let text = ''; for (let c = k; c < (rows[r]?.length ?? 0); c += carCount) if (settled(c) && norm(rows[r]![c] ?? '')) text = norm(rows[r]![c] ?? '');
    return text;
  });
  const lanternsNow = Array.from({ length: carCount }, (_, k) => {
    const marks = views.filter((_, c) => c % carCount === k).map(each => each?.mark);
    return marks.includes('look') ? 'look' as const : marks.includes('fits') ? 'fits' as const : '' as const;
  });
  const heldCargo = useRef({ cargo: cargoNow, lanterns: lanternsNow });
  if (phase === 'idle') heldCargo.current = { cargo: cargoNow, lanterns: lanternsNow };
  const sprouted = useRef(new Set<number>());
  if (phase === 'idle' && model) for (const each of model.rounds) if (each.sprout) sprouted.current.add(each.row);
  const stops = sprouted.current.size;
  // The departure whistle: once per stop reached, from the main copy only (the pinned copy is quiet).
  const whistled = useRef(stops);
  useEffect(() => { if (stops > whistled.current && !quiet && want3d) cue('whistle'); whistled.current = stops; }, [stops]);
  // The flat train (Lite, calm, reduced motion, the pinned copy, and the 3D field until its first frame).
  const flatTrack = array && (
    <div className="trace-train-track" aria-hidden="true">
      {/* Captain Tao beside the flat train, under the new look only (the old look shows no friend here). */}
      {friend && <Friend id="tao" state={friend} className="trace-train-tao"/>}
      <span className="trace-train-engine"><TrainMarker happy={flatMood === 'fits'}/><code translate="no" lang="en" dir="ltr">{array.name}</code></span>
      <ol className="trace-train-cars">
        {array.items.map((item, k) => (
          <li key={k} className="trace-train-car" data-lit={k === lit || undefined} data-mood={k === lit ? flatMood : undefined}>
            <code className="trace-train-letter" translate="no" lang="en" dir="ltr">{item}</code>
            <code className="trace-train-index" translate="no" lang="en" dir="ltr">[{k}]</code>
          </li>
        ))}
      </ol>
    </div>
  );
  return (
    <div ref={sceneRef} className="trace-game-scene trace-train" data-ended={ended || undefined} data-three={(array && want3d && !failed) || undefined}>
      {/* The variables as tags (the garden's tag style): the one being written speaks its sum. */}
      <div className="trace-garden-tags">
        {names.map((name, k) => {
          const value = at(name); const isTarget = k === target; const own = moodOf(name);
          const pick = recipe.cells.findIndex(cell => cell.target === name);
          return (
            <button key={name} type="button" className="trace-garden-tag" data-target={isTarget || undefined} data-mood={own} data-source={k === source || undefined}
              disabled={r < example} aria-label={`${name} = ${value || '?'}${moodWord(isTarget ? marked : 'idle')}`} onClick={() => onPick(r, pick)}>
              {isTarget && (
                <span className="trace-game-bubble" aria-hidden="true">
                  {view?.filled ? <code translate="no" lang="en" dir="ltr"><Boxed text={view.filled} locale={locale}/></code>
                    : view?.from ? sourceName(t, recipe.cells[view.from.column], roundOf(r + view.from.row))
                    : current.text ? <code translate="no" lang="en" dir="ltr"><Boxed text={current.text} locale={locale}/></code> : '?'}
                </span>
              )}
              <code className="trace-garden-name" translate="no" lang="en" dir="ltr" aria-hidden="true">{name}</code>
              <code className="trace-garden-value" key={`v-${value}`} data-changed={value ? '' : undefined} translate="no" lang="en" dir="ltr" aria-hidden="true">{value || '?'}</code>
            </button>
          );
        })}
      </div>
      {/* The train: visual only (the tags and the stage's live region speak). The letters are the ones the code prints. */}
      {array && want3d && !failed ? (
        <div className="train-field" data-3d={ready && layout ? '' : undefined} aria-hidden="true">
          <Train3DView view={{ cars: array.items, slot, mood: carMood, phase, round, stops, ticket, cargo: heldCargo.current.cargo, lanterns: heldCargo.current.lanterns, ended, cheer, won: won || finale > 0, friend }} onLayout={takeLayout} onReady={() => setReady(true)} onFail={() => setFailed(true)}/>
          {/* Fewer chips (the Owner 18:40): only the car in play and the car at the child's index (str[i]). */}
          {ready && layout ? layout.cars.map((spot, k) => (k === slot || k === lit) && (
            <span key={k} className="train-label" data-lit={k === lit || undefined} data-play={k === slot || undefined} style={{ left: spot.x, top: spot.y }}>
              <code translate="no" lang="en" dir="ltr">{array.items[k]}</code><code className="train-label-index" translate="no" lang="en" dir="ltr">[{k}]</code>
            </span>
          )) : flatTrack}
        </div>
      ) : flatTrack}
    </div>
  );
}

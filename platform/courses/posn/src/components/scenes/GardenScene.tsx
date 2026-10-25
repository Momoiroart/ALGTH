// The nested-loops island, Moon Garden (Lantern Isles brief 1.2; the Owner, 10 Oct 10:30: "I should see the garden plot in
// the middle, not a black row with a small flower"). A light tilled soil plot always fills the middle of the stage, even
// before any round is written; the child's committed rounds are planted in it: a bed (a wooden-edged furrow) per outer
// value the child wrote, a plot per inner round in it. A seed sprouts only when every box of its round fits; a look again
// gets a "?" stake and nothing wilts; a round with a box the code cannot check (beyond the printed output) stays a seed. Fog lies over the far side until
// the child's end check fits, then the lanterns rise and the tower lights. Every drawn value is the child's own (sceneModel,
// brief R5): the stakes and plant tags show what the child wrote. The variables are cream seed-packet cards.
// Tumtum and Mok are the Owner-approved masters from the shared art package (@algorithmics/lantern-art); the explorer is
// the learner's own avatar, handed in by the app. Only these three have idle life (brief R9, check 43).
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cue } from '@algorithmics/course-sdk';
import type { Pose } from '@algorithmics/lantern-art';
import { Friend, RevisedFriendArt } from '@algorithmics/lantern-art/revised';
import type { FriendState } from '@algorithmics/lantern-art/friendState';
import { TUMTUM_CELL, tumtumFrame, tumtumPoster, tumtumSheet, tumtumUrls, type TumtumClip } from '@algorithmics/lantern-art/tumtum';
import { Boxed } from '../Prose.tsx';
import { sourceName } from '../CodeStage.tsx';
import { fill, norm } from '../../trace-core.ts';
import type { SlotState } from '../../stage/scene.ts';
import type { GameSceneProps } from './index.ts';
import { useStops } from './primitives.tsx';
import { worldOf, type World } from '../../stage/world.ts';
import type { DirectorStage } from './beat.ts';
import type { Garden3D, GardenLayout, GardenModelUrls } from './garden3d.ts';
import { island3d } from './islandGate.ts';
import { liteMoves, still, useLiveLine } from './beat.ts';
import { VAR_COLOURS as COLOURS } from './colours.ts';

/** The beds drawn at once (brief R10): the latest ones; older beds show as "⋮" (no count). */
const BED_WINDOW = 4;
/** The plots drawn in a bed: its latest ones; older plots in it show as "⋮" (never a number, brief R5). */
const PLOT_WINDOW = 6;

/** Projected row IDs are the 3D window's authority; the flat garden keeps its independent latest-bed cap. */
export function gardenPlotNavigation(plots: GardenLayout['plots'], row: number) {
  const rows = Object.keys(plots).map(Number).sort((a, b) => a - b);
  const current = rows.includes(row) ? row : -1;
  return { rows, current, tabStop: current >= 0 ? current : rows.at(-1) ?? -1 };
}

/** A plot's plant: a seed in the soil, a sprout once its round fits, a seed with a "?" stake to look again. */
function Plant({ state }: { state: SlotState | 'next' }) {
  return (
    <svg className="garden-plant" data-state={state} viewBox="0 0 32 36" width="30" height="34" aria-hidden="true" focusable="false">
      <ellipse cx="16" cy="31" rx="10" ry="3" fill="#8a6440" opacity=".45"/>
      {state !== 'next' && <ellipse className="garden-seed" cx="16" cy="28" rx="4" ry="3" fill="#e8c27a" stroke="#5b4026" strokeWidth="1.4"/>}
      {state === 'walked' && <g className="garden-sprout">
        <path d="M16 27 L16 13" stroke="#2f7d45" strokeWidth="2.4" strokeLinecap="round"/>
        <path d="M16 19 Q8 17 7 10 Q14 11 16 17 Z" fill="#7ad08f" stroke="#2f7d45" strokeWidth="1.2"/>
        <path d="M16 16 Q24 13 25 7 Q18 8 16 14 Z" fill="#7ad08f" stroke="#2f7d45" strokeWidth="1.2"/>
        <circle cx="16" cy="10" r="3.2" fill="#fff4c2" stroke="#b07a1a" strokeWidth="1.2"/>
      </g>}
      {state === 'look' && <g className="garden-ask">
        <path d="M25 31 L25 15" stroke="#8a6440" strokeWidth="2.2"/>
        <rect x="17" y="1" width="16" height="15" rx="3" fill="#fff" stroke="#b45309" strokeWidth="1.6"/>
        <text x="25" y="12.6" textAnchor="middle" fontSize="12" fontWeight="800" fill="#8a3f06">?</text>
      </g>}
    </svg>
  );
}

/**
 * The chosen plot's acts: the soil puff (a step), one water drip (any other line) and, on a checked fits only, the reward
 * burst and rim glow (A13). CSS plays each in its phase (data-beat, data-act on the scene); still devices show none.
 */
function Effects({ burst }: { burst: boolean }) {
  return (
    <span className="garden-fx" aria-hidden="true">
      <i className="garden-puff"/><i className="garden-drip"/>
      {burst && <span className="garden-burst">{Array.from({ length: 8 }, (_, k) => <i key={k} style={{ ['--k' as string]: k }}/>)}</span>}
    </span>
  );
}

export function GardenMarker({ happy }: { happy: boolean }) {
  return <Plant state={happy ? 'walked' : 'saved'}/>;
}

/**
 * A12 (v2 plan 10.4; recon 8): on a commit a few seeds fly from the written cell to its plot. It is the neutral act: the
 * same seeds, path and time for any value; no number is drawn. Transform and opacity only, in a layer above the page
 * (the cell is outside the scene), gone after the act. The pinned copy and still devices skip it.
 */
const SEEDS = 6;
function SeedFlight({ run, to }: { run: { n: number; from: string; row: number } | null; to: (row: number) => Element | null | undefined }) {
  const [path, setPath] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  useLayoutEffect(() => {
    if (!run || still()) return;
    const start = document.getElementById(run.from)?.getBoundingClientRect(); const end = to(run.row)?.getBoundingClientRect();
    // No flight to a plot scrolled out of view (a phone while typing): it would cross the page, not the garden.
    if (!start || !end || !start.width || !end.width || end.bottom < 0 || end.top > window.innerHeight) return;
    const x = start.left + start.width / 2, y = start.top + start.height / 2;
    setPath({ x, y, dx: end.left + end.width / 2 - x, dy: end.top + end.height * 0.7 - y });
    const done = setTimeout(() => setPath(null), 640);
    return () => clearTimeout(done);
  }, [run?.n]);
  if (!path) return null;
  return createPortal(
    <span className="garden-flight" aria-hidden="true" style={{ left: path.x, top: path.y, ['--dx' as string]: `${path.dx}px`, ['--dy' as string]: `${path.dy}px` }}>
      {Array.from({ length: SEEDS }, (_, k) => <i key={k} style={{ ['--k' as string]: k, ['--spread' as string]: `${(k - (SEEDS - 1) / 2) * 7}px` }}/>)}
    </span>, document.body);
}

/**
 * Tumtum, B' (v2 plan 10.2 item 1; GPT G1 sprites): the Director picks the clip, never a value. Highlight shows the rest
 * pose; the neutral act is dig then plant (a step or a new outer round) or one drip (any other line); the react is fits
 * for a checked fits, look for a look again and the rest pose for saved or pattern; idle loops its breath and blink. Lite
 * (whose flat garden moves by CSS, Lite A), calm, reduced motion and the server keep the approved flat master and never fetch a sheet.
 */
function TumtumSprite({ phase, act, verdict, pose, friend }: { phase: string; act: string | null; verdict: string | null; pose: Pose; friend?: FriendState }) {
  const [moving] = useState(() => !still() && !liteMoves());
  const [now, setNow] = useState(0);
  const since = useRef(0);
  // The clock restarts with each phase; finite clips run on frames, idle at its own 6 fps, paused while the tab is hidden.
  useEffect(() => {
    if (!moving) return;
    since.current = performance.now(); setNow(0);
    let frame = 0; let timer: ReturnType<typeof setInterval> | undefined;
    const tick = () => setNow(performance.now() - since.current);
    if (phase === 'idle') timer = setInterval(() => { if (!document.hidden) tick(); }, 1000 / 6);
    else { const loop = () => { tick(); frame = requestAnimationFrame(loop); }; frame = requestAnimationFrame(loop); }
    return () => { cancelAnimationFrame(frame); if (timer) clearInterval(timer); };
  }, [moving, phase]);
  useEffect(() => { if (moving) for (const url of tumtumUrls()) { const image = new Image(); image.src = url; } }, [moving]);
  // One Tumtum everywhere (A5): the flat garden shows the still of the reworked model, not the older drawing.
  // The still is the shared Friend (Student v2 P2): the old look's pose, and the new look's state on data-state.
  if (!moving) return <Friend id="tumtum" state={friend ?? (pose === 'fits' ? 'cheering' : pose === 'look' ? 'puzzled' : 'idle')} pose={pose} className="garden-breathe"/>;
  const digging = act === 'step' || act === 'outer';
  const clip: TumtumClip | null = phase === 'act' ? (digging ? (now < 260 ? 'dig' : 'plant') : 'drip')
    : phase === 'react' ? (verdict === 'fits' ? 'fits' : verdict === 'look' ? 'look' : null)
    : phase === 'idle' ? 'idle' : null;
  const sheet = clip ? tumtumSheet(clip) : null;
  const at = clip ? tumtumFrame(clip, clip === 'plant' ? now - 260 : now) : null;
  return (
    <span className="garden-sprite" data-clip={clip ?? 'rest'} style={sheet && at ? {
      backgroundImage: `url("${sheet.url}")`, ['--aw' as string]: sheet.atlas[0], ['--ah' as string]: sheet.atlas[1], ['--fx' as string]: at.x, ['--fy' as string]: at.y,
    } : { backgroundImage: `url("${tumtumPoster()}")`, ['--aw' as string]: TUMTUM_CELL, ['--ah' as string]: TUMTUM_CELL, ['--fx' as string]: 0, ['--fy' as string]: 0 }}/>
  );
}

/**
 * C3 (v2 plan 10.2 item 1): the narrowed real-time 3D garden, behind ?garden=3d, in full mode only, so the Owner can
 * compare it with the sprite garden. three.js loads lazily on this path alone; Lite, calm, reduced motion and a failed
 * WebGL start keep the flat garden. The plots stay the same buttons over it (keyboard and screen readers unchanged).
 */
function useGarden3d() {
  // Garden v3 (plan §2): 3D is the full-mode default; the shared gate (islandGate.ts) keeps the sprite garden otherwise.
  const [on] = useState(() => island3d('garden'));
  return on;
}
/** Tumtum's Meshy model for the 3D garden (garden-assets/provenance.json; the G1 sprites still serve the flat garden). */
// Separate authored long garden preserves the lesson coordinates; never stretch the guest island.
const GARDEN_MODELS: GardenModelUrls = { activity: new URL('./garden-assets/activity-r12.glb', import.meta.url).href, environment: new URL('./garden-assets/environment-r12.glb', import.meta.url).href, tumtum: new URL('./garden-assets/tumtum.glb', import.meta.url).href, mok: new URL('./garden-assets/mok.glb', import.meta.url).href };
function Garden3DView({ world, stage, tour, pokes, replay, finale, cheer, friend, onLayout, onReady, onFail }: { world: World; stage: DirectorStage; tour: Tour; pokes: number; replay: number | null; finale: number; cheer: number; friend?: FriendState; onLayout: (layout: GardenLayout) => void; onReady: () => void; onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<Garden3D | null>(null);
  const latest = useRef({ world, stage, onLayout, onReady }); latest.current = { world, stage, onLayout, onReady };
  useEffect(() => {
    let live = true;
    // Mounts only if still live: under StrictMode the throwaway first mount must not make a renderer on this canvas, or its
    // dispose would lose the WebGL context the surviving mount shares (Relief 09:39 P2 6).
    void import('./garden3d.ts').then(({ mountGarden3D }) => (live ? mountGarden3D(canvas.current!, GARDEN_MODELS, layout => latest.current.onLayout(layout), () => latest.current.onReady(), () => { if (live) onFail(); }) : null)).then(made => {
      if (!made) return;
      if (!live) { made.dispose(); return; }
      view.current = made; made.update(latest.current.world, latest.current.stage);
    }).catch(() => { if (live) onFail(); });
    return () => { live = false; view.current?.dispose(); view.current = null; };
  }, []);
  useEffect(() => { view.current?.update(world, stage); }, [world, stage]);
  useEffect(() => { if (pokes > 0) view.current?.poke(pokes); }, [pokes]);
  // "Run my answers": each round the run reaches is re-planted in 3D; Stop (null) hands the garden back at once.
  useEffect(() => { view.current?.replay(replay); }, [replay]);
  // A saved pass on this visit: the garden's finale, once per pass.
  useEffect(() => { if (finale > 0) view.current?.finale(); }, [finale]);
  // A round finished right on this visit: the character's cheer, once per round (never replayed by a remount).
  const cheered = useRef(cheer);
  useEffect(() => { if (cheer > cheered.current) view.current?.cheer(); cheered.current = cheer; }, [cheer]);
  // The new look's encouraging (a failed hand-in): no beat acts it, so Tumtum plays its clip here (FRIEND_CLIPS).
  // The new look's reactions reach the 3D Tumtum too: a checked cell cheers or puzzles him (Relief 21 Oct P3).
  useEffect(() => { if (friend === 'encouraging' || friend === 'cheering' || friend === 'puzzled') view.current?.setFriendState(friend); }, [friend]);
  // Tumtum turns toward the child's pointer over the island (life, never a hint).
  useEffect(() => {
    const field = canvas.current?.parentElement;
    if (!field) return;
    const move = (event: PointerEvent) => { const box = field.getBoundingClientRect(); view.current?.gaze(((event.clientX - box.left) / (box.width || 1)) * 2 - 1); };
    const leave = () => view.current?.gaze(0);
    field.addEventListener('pointermove', move); field.addEventListener('pointerleave', leave);
    return () => { field.removeEventListener('pointermove', move); field.removeEventListener('pointerleave', leave); };
  }, []);
  useEffect(() => { if (tour === 'close' || tour === 'pull') view.current?.tour(tour); else if (tour === null) view.current?.tour('pull'); }, [tour]);
  return <canvas ref={canvas} className="garden-3d" aria-hidden="true"/>;
}

/** The first-visit tour's steps (v3 plan §2.1, F6): a close-up of Tumtum and the fog, a pull-back, the table in a spotlight. */
type Tour = 'close' | 'pull' | 'table' | null;
const TOUR_KEY = 'posn.gardenTour.v1';
/** Step lengths in ms: 2 s close-up, 1 s pull-back, then the table spotlight with its caption. */
export const TOUR_MS = { close: 2000, pull: 1000, table: 2600 } as const;
function tourSeen(): boolean { try { return window.localStorage.getItem(TOUR_KEY) === '1'; } catch { return true; } }
function markTourSeen() { try { window.localStorage.setItem(TOUR_KEY, '1'); } catch { /* private mode: the tour may show again */ } }

/** Grapheme clusters, so Thai vowels and tone marks type with their consonant (never half a cluster). */
export function graphemes(text: string): string[] {
  const Segmenter = (Intl as { Segmenter?: new (locale?: string, options?: { granularity: 'grapheme' }) => { segment(text: string): Iterable<{ segment: string }> } }).Segmenter;
  return Segmenter ? Array.from(new Segmenter(undefined, { granularity: 'grapheme' }).segment(text), part => part.segment) : Array.from(text);
}
/**
 * The coach line (v3 plan §2.2): types by grapheme cluster, the full text in a polite live region (at most once every 2 s).
 * It names the box and its row, never a value. Still devices show it whole at once.
 */
function CoachLine({ text, unseen = false }: { text: string; unseen?: boolean }) {
  const [shown, setShown] = useState(text);
  const spoken = useLiveLine(text);
  useEffect(() => {
    if (!text || still() || liteMoves()) { setShown(text); return; }
    const parts = graphemes(text); let k = 0; setShown('');
    const timer = setInterval(() => { k += 1; setShown(parts.slice(0, k).join('')); if (k >= parts.length) clearInterval(timer); }, 28);
    return () => clearInterval(timer);
  }, [text]);
  // Unseen: the scene is off screen behind the phone's pinned copy (which is inert), so the line is only spoken.
  return <p className={unseen ? 'garden-coach trace-sr' : 'garden-coach'} data-empty={text ? undefined : ''}><span aria-hidden="true">{shown}</span><span className="trace-sr" aria-live="polite">{spoken}</span></p>;
}

/** A13: the reward is for a checked fits only, from its react (saved, pattern and look stay neutral; the Owner, 21:32). */
export const rewarded = (phase: string, verdict: string | null) => phase === 'react' && verdict === 'fits';
/** How long the reward burst shows from the react (it ends near the beat's 900 ms cap). */
export const REWARD_MS = 280;

/** A17: a few soft fireflies over the garden (decorative; still in Lite and reduced motion). */
const FIREFLIES = [[12, 30], [28, 62], [47, 24], [63, 55], [81, 34]] as const;

/** The sky band: a fence and the lantern tower; the tower lights and lanterns rise when the goal is reached. */
function Sky({ lit }: { lit: boolean }) {
  return (
    <div className="garden-sky" aria-hidden="true">
      {FIREFLIES.map(([x, y], k) => <i key={k} className="garden-firefly" style={{ left: `${x}%`, top: `${y}%`, ['--k' as string]: k }}/>)}
      <svg className="garden-fence" viewBox="0 0 200 20" preserveAspectRatio="none" focusable="false">
        <path d="M0 12 H200 M0 17 H200" stroke="#b08a5a" strokeWidth="2"/>
        {Array.from({ length: 11 }, (_, k) => <path key={k} d={`M${k * 20 + 2} 20 V6 l2 -3 l2 3 V20`} fill="#d8b98c" stroke="#8a6440" strokeWidth="1"/>)}
      </svg>
      <svg className="garden-tower" data-lit={lit || undefined} viewBox="0 0 40 60" width="34" height="52" focusable="false">
        <path d="M12 58 L16 20 H24 L28 58 Z" fill="#e9dcc4" stroke="#8a6440" strokeWidth="1.5"/>
        <path d="M10 20 L20 8 L30 20 Z" fill="#c75b3a" stroke="#7a3320" strokeWidth="1.5"/>
        <circle className="garden-tower-lamp" cx="20" cy="27" r="4.5" fill={lit ? '#ffd36e' : '#f3ead8'} stroke="#8a6440" strokeWidth="1.2"/>
      </svg>
      {lit && <span className="garden-lanterns">{[0, 1, 2].map(k => (
        <svg key={k} className="garden-lantern" style={{ ['--k' as string]: k }} viewBox="0 0 16 22" width="16" height="22" focusable="false">
          <path d="M5 3 H11 M8 3 V5" stroke="#8a3f06" strokeWidth="1.2"/>
          <rect x="3" y="5" width="10" height="13" rx="5" fill="#ffb347" stroke="#8a3f06" strokeWidth="1.2"/>
          <path d="M6 20 H10" stroke="#8a3f06" strokeWidth="1.2"/>
        </svg>
      ))}</span>}
    </div>
  );
}

export function GardenScene({ t, locale, recipe, rows, names, at, row: r, col, example, target, current, view, source, roundOf, onPick, onChoose, stoneRef, soft, model, phase, act = null, verdict = null, quiet = false, commit = null, explorer, replay = null, finale = 0, cheer = 0, friend }: GameSceneProps) {
  // Only a checked fits cheers; a saved or own-pattern box stays neutral with its own words (the Owner, 10 Oct 21:32).
  const moodWord = (mood: string) => (mood === 'fits' ? `, ${t.stageFits}` : mood === 'look' ? `, ${t.stageLook}` : soft ? `, ${soft === 'pattern' ? t.softPattern : t.softSaved}` : '');
  // The Director (v2 plan 3.0): during the neutral act the world does the same thing for any value, so the chosen box's
  // verdict (Tumtum's pose, its packet, its plot's growth) waits for the react. The words (aria labels) never wait.
  const holding = phase === 'highlight' || phase === 'act';
  const marked = view?.mark === 'fits' ? 'fits' : view?.mark === 'look' ? 'look' : 'idle';
  const mood = holding ? 'idle' : marked;
  // The plot the playing commit belongs to: Tab or Enter has often moved the focus on already, so its acts aim here.
  const fxRow = commit?.row ?? r;
  // Beds: a start column for both loops groups the rounds by the child's outer value (2564 Q3's y then x, model.beds);
  // a table whose inner loop runs inside one row plants one full-width furrow per round, staked with its loop value.
  const loop = recipe.loop;
  const startOf = (name: string | undefined) => (name ? recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === name) : -1);
  const innerCol = loop?.outer ? startOf(loop.name) : -1;
  const grouped = startOf(loop?.outer) >= 0 && innerCol >= 0;
  const round = new Map(model.rounds.map(each => [each.row, each]));
  const stake = (name: string, value: string) => `${name} = ${value || '?'}`;
  // A table whose inner loop runs inside one row (2564 Q1) plants all its rounds in one furrow, each plot tagged with its
  // loop value, and the next plot and the fog close the same furrow (Relief 16:39 P2 16: a bed per round left ~2 in view).
  const allBeds = grouped
    ? model.beds.map(bed => ({ key: stake(loop!.outer!, bed.key), rows: bed.rows, whole: false }))
    : model.rounds.length ? [{ key: loop ? loop.name : '', rows: model.rounds.map(slot => slot.row), whole: true }] : [];
  // A bed keeps its key (its own first round) as its window moves, so a new plot never redraws the plots before it.
  const beds = allBeds.slice(-BED_WINDOW).map(bed => ({ ...bed, first: bed.rows[0], more: bed.rows.length > PLOT_WINDOW, rows: bed.rows.slice(-PLOT_WINDOW) }));
  // The verdict's signs in the world (the goal: the tower, Mok blown away, the "?" or saved sign; the fog's density; the
  // next plot that goes at the goal) keep their last settled state through the neutral act (review 23:40: they changed at
  // commit for a right value only). They catch up at the react.
  const thinNow = model.rounds.length ? model.rounds.filter(each => each.sprout).length / model.rounds.length : 0;
  const settledSigns = useRef({ goal: model.goal, thin: thinNow });
  if (!holding) settledSigns.current = { goal: model.goal, thin: thinNow };
  const { goal, thin } = settledSigns.current;
  // Every plot's picture keeps its settled state through the beat too (Relief 09:39 P2 1): a commit can change another
  // round's marks (a later row reads this one), and that plot must not flip before the react. The words never wait.
  const settledPlots = useRef(new Map<number, { state: SlotState; sprout: boolean }>());
  if (!holding) settledPlots.current = new Map(model.rounds.map(each => [each.row, { state: each.state, sprout: each.sprout }]));
  const pictured = (row: number) => (holding ? settledPlots.current.get(row) : round.get(row));
  const next = goal !== 'reached' ? model.nextRow : -1;
  const stops = [...beds.flatMap(bed => bed.rows), ...(next >= 0 ? [next] : [])];
  // The chosen round is marked current only where it is drawn; otherwise the last stop keeps the tab stop, claiming nothing.
  const chosen = stops.includes(r) ? r : -1;
  const tabStop = chosen >= 0 ? chosen : stops.at(-1) ?? -1;
  const keys = useStops(stops, col, onChoose);
  const [threeFailed, setThreeFailed] = useState(false);
  // While the phone's pinned copy shows the island, this (off-screen) scene lets its WebGL scene go, so only one runs
  // (Relief 09:39 P2 5); it comes back when the pin goes.
  const [pinnedAway, setPinnedAway] = useState(false);
  const sceneRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const work = quiet ? null : sceneRef.current?.closest('.trace-work');
    if (!work) return;
    const read = () => setPinnedAway(work.hasAttribute('data-pinned'));
    read();
    const watch = new MutationObserver(read); watch.observe(work, { attributes: true, attributeFilter: ['data-pinned'] });
    return () => watch.disconnect();
  }, [quiet]);
  const three = useGarden3d() && !threeFailed && !pinnedAway;
  // The 3D field shows only once its first frame is drawn; until then the sprite garden stays (no blank, Relief 01:20 P2 61).
  const [threeReady, setThreeReady] = useState(false);
  const [layout, setLayout] = useState<GardenLayout | null>(null);
  const takeLayout = (next: GardenLayout) => {
    const scene = sceneRef.current, field = scene?.querySelector('.garden-field');
    // Distant labels must not show through the translucent code chip or between variable cards.
    // Measure the actual wrapped HUD, including Thai/phone layouts, in the canvas coordinate space.
    const top = field?.getBoundingClientRect().top ?? 0;
    const hudBottom = Math.max(0, ...Array.from(scene?.querySelectorAll(':scope > .garden-packets, :scope > .garden-sum') ?? [])
      .map(element => element.getBoundingClientRect().bottom - top));
    const clear = { ...next,
      plots: Object.fromEntries(Object.entries(next.plots).filter(([, point]) => point.y - 24 >= hudBottom)),
      stakes: next.stakes.filter(point => point.y - 14 >= hudBottom),
    };
    setLayout(was => (JSON.stringify(was) === JSON.stringify(clear) ? was : clear));
  };
  const shown3d = three && threeReady && !!layout;
  // The first-visit tour (once per device; Esc, any key or a tap skips it, and typing is never blocked).
  const [tour, setTour] = useState<Tour>(null);
  const [pokes, setPokes] = useState(0);
  // A scene that let its 3D go shows the sprite garden until a new one has drawn.
  useEffect(() => { if (!three) { setThreeReady(false); setLayout(null); } }, [three]);
  useEffect(() => {
    // Not in the pinned copy (it is inert and would mark the tour seen unseen). While the page tour is open it waits, and
    // starts when that closes (Relief 09:39 P2 3: on phones the page tour opens first).
    if (quiet || !shown3d || tourSeen()) return;
    let at: ReturnType<typeof setTimeout>[] = [];
    const skip = () => { at.forEach(clearTimeout); setTour(null); };
    const start = () => {
      markTourSeen(); setTour('close');
      at = [setTimeout(() => setTour('pull'), TOUR_MS.close), setTimeout(() => setTour('table'), TOUR_MS.close + TOUR_MS.pull), setTimeout(() => setTour(null), TOUR_MS.close + TOUR_MS.pull + TOUR_MS.table)];
      document.addEventListener('keydown', skip, { once: true, capture: true }); document.addEventListener('pointerdown', skip, { once: true, capture: true });
    };
    let wait: MutationObserver | undefined;
    if (document.querySelector('.page-tour')) {
      wait = new MutationObserver(() => { if (!document.querySelector('.page-tour')) { wait?.disconnect(); wait = undefined; start(); } });
      wait.observe(document.body, { childList: true, subtree: true });
    } else start();
    return () => { wait?.disconnect(); at.forEach(clearTimeout); document.removeEventListener('keydown', skip, { capture: true }); document.removeEventListener('pointerdown', skip, { capture: true }); };
  }, [shown3d, quiet]);
  // The spotlight on the table lives on the player (the table is outside this scene).
  useEffect(() => {
    const player = sceneRef.current?.closest<HTMLElement>('.trace-player');
    if (!player) return;
    if (tour) player.setAttribute('data-garden-tour', tour); else player.removeAttribute('data-garden-tour');
    return () => player.removeAttribute('data-garden-tour');
  }, [tour]);
  // The coach line: the box being written and its row, by name only.
  // Once the lesson is passed there is no box left to ask for (Relief 15:34).
  const coach = finale === 0 && target >= 0 && r >= example ? fill(t.gardenCoach, { var: names[target]!, round: roundOf(r) }) : '';
  // An earlier focused/replayed window can have no rows in the flat garden's latest-bed slice.
  // Labels, current marker and keyboard navigation must all follow the renderer's projected global row IDs.
  const navigation3d = gardenPlotNavigation(layout?.plots ?? {}, r);
  const drawn3d = navigation3d.rows;
  const keys3d = useStops(drawn3d, col, onChoose);
  const tabStop3d = navigation3d.tabStop;
  // The plant tag: the child's inner value (grouped), else the value of the box being written in that round.
  const tagOf = (row: number) => norm(rows[row]?.[grouped ? innerCol : loop ? loop.column : col]) || '?';
  // One furrow: the next plot closes the last bed; grouped beds keep a bed of their own for the next round.
  const inline = !grouped && beds.length > 0;
  const word = (each: SlotState) => (each === 'walked' ? `, ${t.gameDone}` : each === 'look' ? `, ${t.stageLook}` : `, ${t.softSaved}`);
  // The helpers stand at the bed of the chosen round (brief 1.2: the explorer points, Tumtum plants): Tumtum cheers on a value
  // that fits (or a saved one), thinks on a look again, and waits otherwise. Every bed keeps their column, so the beds never shift.
  // When the chosen round is not drawn (behind the "⋮"), the helpers wait at the next bed, idle: no pose for a round not shown.
  const helperRow = chosen >= 0 ? chosen : next;
  // Tumtum reacts to the playing commit's verdict (the focus may be on the next, empty box by then); otherwise to the chosen box.
  const tumtum: Pose = phase === 'react' ? (verdict === 'fits' ? 'fits' : verdict === 'look' ? 'look' : 'idle')
    : holding || chosen < 0 ? 'idle' : mood === 'look' ? 'look' : mood === 'fits' ? 'fits' : 'idle';
  // A10: Tumtum leans toward the chosen plot, further for a plot further along its bed (the focus only, never a value).
  const lean = chosen >= 0 ? Math.min(10, 5 + Math.max(0, beds.find(bed => bed.rows.includes(chosen))?.rows.indexOf(chosen) ?? 0) * 1.5) : 0;
  // A11: a press on Tumtum dents and settles it, with a tap: the same neutral squish whatever the table holds.
  const [dent, setDent] = useState(0);
  const press = () => { setDent(value => value + 1); if (!quiet) cue('tap'); };
  const helpers = (here: boolean) => (
    <span className="garden-helpers" aria-hidden="true">
      {here && <>
        {explorer && <span className="garden-explorer"><span className="garden-breathe">{explorer}</span></span>}
        <span className="garden-tumtum" style={{ ['--lean' as string]: `${lean}deg` }} onPointerDown={press}>
          {/* Lean on the outer box, the dig on this one, the squish on the keyed inner one: no animation undoes another. */}
          <span className="garden-dig"><span key={dent} className="garden-dent" data-on={dent > 0 || undefined}><TumtumSprite phase={phase} act={act} verdict={verdict} pose={tumtum} friend={friend}/></span></span>
        </span>
      </>}
    </span>
  );
  // A13: the reward plays on a checked fits only (never saved, pattern or look): 300 ms from the react, then gone.
  const [burst, setBurst] = useState<number | null>(null);
  const burstTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (!rewarded(phase, verdict) || still()) return;
    setBurst(fxRow); clearTimeout(burstTimer.current);
    burstTimer.current = setTimeout(() => setBurst(null), REWARD_MS);
  }, [phase, verdict]);
  useEffect(() => () => clearTimeout(burstTimer.current), []);
  // A12: one flight per commit of a step (the loop's own value), from the main copy only.
  const [flight, setFlight] = useState<{ n: number; from: string; row: number } | null>(null);
  useEffect(() => {
    if (!quiet && commit && phase === 'highlight' && act === 'step') setFlight(was => ({ n: (was?.n ?? 0) + 1, from: commit.cellId, row: commit.row }));
  }, [phase, act, quiet, commit?.row, commit?.col]);
  // Where the soil scrolls on its own (a fitted laptop page), the chosen plot is kept in view: only the soil scrolls, never
  // the page (Relief 15:32 P1 10: the latest and chosen beds must stay visible).
  const soilRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = soilRef.current; const now = box?.querySelector<HTMLElement>('[data-now]') ?? box?.querySelector<HTMLElement>('[data-next]');
    if (!box || !now) return;
    // The whole bed of the chosen plot (its stake and helpers too: Relief 16:39 P2 15), once layout has settled.
    const bed = now.closest('.garden-bed') ?? now;
    const keep = (frame: Element, axis: 'x' | 'y', target: Element) => {
      const view = frame.getBoundingClientRect(); const spot = target.getBoundingClientRect();
      const [start, end, viewStart, viewEnd] = axis === 'y' ? [spot.top, spot.bottom, view.top, view.bottom] : [spot.left, spot.right, view.left, view.right];
      const shift = start < viewStart ? start - viewStart - 8 : end > viewEnd ? end - viewEnd + 8 : 0;
      if (axis === 'y') frame.scrollTop += shift; else frame.scrollLeft += shift;
    };
    // The plot's own furrow first (sideways), then the soil (up and down, the whole bed).
    let frame = 0;
    const run = () => {
      const furrow = now.closest('.garden-furrow');
      // One furrow (2564 Q1), the chosen round the latest or the next: its end comes into view, so the chosen plot, the
      // next plot, the fog and Mok are seen together (Relief 16:39 P2 20).
      const atEnd = inline && (chosen === next || chosen === model.rounds.at(-1)?.row);
      if (furrow && furrow.scrollWidth > furrow.clientWidth) { if (atEnd) furrow.scrollLeft = furrow.scrollWidth; else keep(furrow, 'x', now); }
      if (box.scrollHeight > box.clientHeight) keep(box, 'y', bed);
    };
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(run); });
    return () => cancelAnimationFrame(frame);
  }, [chosen, model.mok, beds.length]);
  // The fog lies beyond the next plot, Mok at its edge: one place past the child's newest round, so Mok's place is the
  // committed rounds and nothing else (brief R2, check 16), and the fog never covers a written plot.
  // A14: the fog thins with the rounds whose every checked box fits (their sprouts) and nothing else; it drifts a little
  // on a look again and holds on saved (the marks only: never a value, never a count on screen).
  const fog = <span className="garden-fog" aria-hidden="true" style={{ ['--fog' as string]: (1 - 0.55 * thin).toFixed(2) }}><span className="garden-mok"><RevisedFriendArt friend="mok" pose={model.mok > 0 ? 'retreat' : 'idle'} className="garden-breathe"/></span></span>;
  // Plant on action (v2 plan 3.1): once the child settles the next round's loop value, its seed is in the plot with the
  // child's own text on the tag, before the rest of the round is written (model.planted: whether it is written, never
  // whether it fits).
  const planted = next >= 0 && model.planted.includes(next);
  const nextArt = planted
    ? <><Plant state="saved"/><code className="garden-tag" translate="no" lang="en" dir="ltr" aria-hidden="true">{tagOf(next)}</code>{(next === fxRow || next === burst) && <Effects burst={burst === next}/>}</>
    : <Plant state="next"/>;
  const plot = (row: number, label: string, art: ReactNode, extra: Record<string, unknown>, stop = tabStop, arrows = keys, currentRow = chosen) => (
    <button key={row} ref={stoneRef(row)} type="button" className="garden-plot" data-stop={row} data-now={row === currentRow || undefined} {...extra}
      tabIndex={row === stop ? 0 : -1} aria-current={row === currentRow ? 'step' : undefined} aria-label={label}
      onClick={() => onPick(row, col)} onKeyDown={event => arrows.onKeyDown(event, row)}>{art}</button>
  );
  // B over the 3D field (Relief 01:20 P2 58-60): the same plot buttons (keys, labels, tab stop, focus ring), each placed on
  // its 3D plot, with the child's own tag and the commit's effects, and each bed's stake with the child's outer value. The
  // cast is all 3D now (the Owner 09:29: no flat sprites beside Tumtum): Mok in his fog, Wun's lantern as the pointer.
  // Nothing here is drawn from a value it computes.
  const overlay = (at: GardenLayout) => {
    const own = (bed: number) => (bed < allBeds.length ? allBeds[bed]!.key : grouped && next >= 0 && norm(rows[next]?.[startOf(loop?.outer)]) ? stake(loop!.outer!, norm(rows[next]?.[startOf(loop?.outer)])) : '');
    // One stake per bed value: the next bed repeats none that the bed before it already shows (Relief 01:52 P2 64).
    const stakeOf = (bed: number) => (bed > 0 && own(bed) === own(bed - 1) ? '' : own(bed));
    return (
      <div ref={soilRef} className="garden-overlay" role="group" aria-label={t.gameTrack}>
        {/* A tap on Tumtum makes him hop (every third a spin): play, not a control, so it has no tab stop or name;
            first, so every plot button paints over it. */}
        <span className="garden-poke garden-anchor" aria-hidden="true" style={{ left: at.tumtum.x, top: at.tumtum.y }} onPointerDown={() => setPokes(count => count + 1)}/>
        {at.stakes.map(each => stakeOf(each.bed) && <code key={`s${each.bed}`} className="garden-stake garden-anchor" data-edge="" translate="no" lang="en" dir="ltr" aria-hidden="true" style={{ left: each.x, top: each.y }}>{stakeOf(each.bed)}</code>)}
        {drawn3d.map(row => {
          const spot = at.plots[row]; if (!spot) return null;
          const isNext = row === next;
          const each = round.get(row)?.state ?? 'saved';
          const art = isNext ? (planted ? <code className="garden-tag" translate="no" lang="en" dir="ltr" aria-hidden="true">{tagOf(next)}</code> : null)
            : <code className="garden-tag" translate="no" lang="en" dir="ltr" aria-hidden="true">{tagOf(row)}</code>;
          return <span key={row} className="garden-anchor" style={{ left: spot.x, top: spot.y }}>
            {plot(row, isNext ? t.sceneNext : `${roundOf(row)}${word(each)}`, <>{art}{(row === fxRow || row === burst) && (!isNext || planted) && <Effects burst={burst === row}/>}</>, isNext ? { 'data-next': '' } : { 'data-state': each }, tabStop3d, keys3d, navigation3d.current)}
          </span>;
        })}
        {burst !== null && <b className="garden-ghost" aria-hidden="true">{t.stageFits}</b>}
      </div>
    );
  };
  const soilBlock = (
    <div ref={soilRef} className="garden-soil" role="group" aria-label={t.gameTrack}>
      {/* The beds sit in one block that centres itself while it fits and scrolls from its top when it does not. */}
      <div className="garden-beds">
      {allBeds.length > beds.length && <span className="garden-earlier" aria-hidden="true" title={t.sceneEarlier}>⋮</span>}
      {/* Tilled soil before any round: texture only, never a count. */}
      {!beds.length && <span className="garden-tilled" aria-hidden="true"><i/><i/><i/></span>}
      {beds.map(bed => (
        <div key={`${bed.key}-${bed.first}`} className="garden-bed" data-whole={bed.whole || undefined}>
          {helpers(bed.rows.includes(helperRow) || (inline && helperRow === next))}
          <code className="garden-stake" translate="no" lang="en" dir="ltr" aria-hidden="true">{bed.key}</code>
          <span className="garden-furrow">
            {bed.more && <span className="garden-earlier" aria-hidden="true" title={t.sceneEarlier}>⋮</span>}
            {bed.rows.map(row => {
              const each = round.get(row)?.state ?? 'saved';
              // The plant grows on a sprout (every box the code can check fits); the words keep the round's own state.
              // The chosen plot keeps its seed through the neutral act; the growth comes with the react.
              const shown = pictured(row);
              const grown: SlotState = row === fxRow && holding ? 'saved' : shown?.state === 'look' ? 'look' : shown?.sprout ? 'walked' : 'saved';
              return plot(row, `${roundOf(row)}${word(each)}`, <>
                <Plant state={grown}/><code className="garden-tag" translate="no" lang="en" dir="ltr" aria-hidden="true">{tagOf(row)}</code>
                {(row === fxRow || row === burst) && <Effects burst={burst === row}/>}
              </>, { 'data-state': each });
            })}
            {inline && next >= 0 && <>{plot(next, t.sceneNext, nextArt, { 'data-next': '' })}{fog}</>}
          </span>
        </div>
      ))}
      {!inline && next >= 0 && (
        <div className="garden-bed" data-next="">
          {helpers(helperRow === next)}
          {/* The next bed's stake: the child's own outer value once it is written (the outer act plants it, plan 3.1). */}
          {grouped && norm(rows[next]?.[startOf(loop?.outer)]) ? <code className="garden-stake" translate="no" lang="en" dir="ltr" aria-hidden="true">{stake(loop!.outer!, norm(rows[next]?.[startOf(loop?.outer)]))}</code>
            : <span className="garden-stake-space" aria-hidden="true"/>}
          <span className="garden-furrow">
            {plot(next, t.sceneNext, nextArt, { 'data-next': '' })}
            {fog}
          </span>
        </div>
      )}
      </div>
      {burst !== null && <b className="garden-ghost" aria-hidden="true">{t.stageFits}</b>}
      {goal === 'look' && <b className="garden-goal-sign" aria-hidden="true">?</b>}
      {goal === 'saved' && <b className="garden-goal-sign" aria-hidden="true">{t.softSaved}</b>}
    </div>
  );
  return (
    <div ref={sceneRef} className="trace-game-scene trace-garden" data-three={shown3d ? '' : undefined} data-goal={goal} data-beat={phase === 'idle' ? undefined : phase} data-act={act ?? undefined} data-verdict={verdict ?? undefined} style={{ ['--mok' as string]: model.mok }}>
      <SeedFlight run={flight} to={row => soilRef.current?.querySelector(`[data-stop="${row}"]`)}/>
      <Sky lit={goal === 'reached'}/>
      {/* At the goal the fog is gone and Mok is blown away across the sky (pose away), never bigger or stronger. */}
      {goal === 'reached' && !shown3d && <span className="garden-mok" data-away="" aria-hidden="true"><RevisedFriendArt friend="mok" pose="away"/></span>}
      {/* The variables as seed packets: the one being written speaks its sum, as the slimes do. */}
      <div className="garden-packets">
        {names.map((name, k) => {
          const value = at(name); const isTarget = k === target; const own = isTarget ? mood : 'idle';
          const pick = recipe.cells.findIndex(cell => cell.target === name);
          return (
            <button key={name} type="button" className="garden-packet" data-target={isTarget || undefined} data-mood={own} data-source={k === source || undefined}
              style={{ ['--band' as string]: COLOURS[k % COLOURS.length] }} disabled={r < example} aria-label={`${name} = ${value || '?'}${moodWord(isTarget ? marked : 'idle')}`} onClick={() => onPick(r, pick)}>
              <code className="garden-packet-name" translate="no" lang="en" dir="ltr" aria-hidden="true">{name}</code>
              <code className="garden-packet-value" translate="no" lang="en" dir="ltr" aria-hidden="true">{value || '?'}</code>
            </button>
          );
        })}
      </div>
      {/* What the box being written works out, on its own line under the packets (Relief 15:32 P2 12: a chip over a packet
          covered its neighbour and ran past the frame): the child's own numbers in the sum, its source, or the code line. */}
      {/* Always there (empty when no box is chosen), so the soil never moves when it comes and goes (Relief 00:28 P3). */}
      {target < 0 ? <p className="garden-sum" data-empty="" aria-hidden="true">{' '}</p> : (
        <p className="garden-sum" aria-hidden="true">
          {view?.filled ? <><code className="garden-sum-name" translate="no" lang="en" dir="ltr">{names[target]} =</code>{' '}<code translate="no" lang="en" dir="ltr"><Boxed text={view.filled} locale={locale}/></code></>
            : view?.from ? sourceName(t, recipe.cells[view.from.column], roundOf(r + view.from.row))
            : current.text ? <code translate="no" lang="en" dir="ltr"><Boxed text={current.text} locale={locale}/></code> : '?'}
        </p>
      )}
      {/* The soil plot: always there, beds of the child's committed rounds in it, the plain next plot, fog beyond. */}
      {three ? <div className="garden-field" data-3d={(threeReady && layout) ? '' : undefined}>
        <Garden3DView world={worldOf(model)} stage={{ phase, act, verdict, box: commit ? `${commit.row}-${commit.col}` : null }} tour={tour} pokes={pokes} replay={replay} finale={finale} cheer={cheer} friend={friend} onLayout={takeLayout} onReady={() => setThreeReady(true)} onFail={() => setThreeFailed(true)}/>
        {threeReady && layout ? overlay(layout) : soilBlock}
      </div> : soilBlock}
      {(shown3d || pinnedAway) && <CoachLine text={tour ? '' : coach} unseen={!shown3d}/>}
      {/* The status line is there from the start and fills at the table step, so its words are announced. */}
      {shown3d && !quiet && <p className="garden-tour" role="status" data-empty={tour === 'table' ? undefined : ''}>{tour === 'table' && <>{t.gardenTour} <small>{t.gardenTourSkip}</small></>}</p>}
    </div>
  );
}

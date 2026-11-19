// Q7 G1 (Owner 10 Nov 00:14, plan docs/proposals/2026-11-10-hkico-lesson-games-plan.md): Pong's desert trail in the
// lesson scene of a registered HKICO Blockly or Python lesson (islands-hkico.ts `game: 'trail'`). Presentation only: it
// draws what trek.ts reads from the step results the player already keeps, and never touches a check, a grade or a draft.
// Where the scene has room and 3D may run (want3d: no reduced motion, Lite, low power or missing WebGL), the 3D desert
// (blocks/Stage3D.tsx in trail mode) walks Pong one leg per right step; otherwise, and whenever the 3D fails, the flat
// trail shows the same trail: a sand band, a dot per leg, the place at the end and Pong's still (our own Blender render of
// desert-assets/pong.glb, pong-trail.webp). The scene is aria-hidden: the player reads trekLine out in its own live line.
// G2: Pong acts the run's line (trekBeat.ts): the 3D desert plays one of his clips, the flat still makes the move; and the
// trail tells the player where Pong stands (onAnchor), so the print bubble and the box sign hang on him.
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, Eye, Package, Sailboat, Tent, TreePalm, Wrench, type LucideIcon } from 'lucide-react';
import { Guard } from '../blocks/Stage3DSlot.tsx';
import { want3d } from '../blocks/scratch3d.ts';
import type { Anchor, Box, TrailArrival } from '../blocks/desert3d.ts';
import type { Locale } from '../types.ts';
import { SandBoatScene, StageLoading, formatElapsed } from '@algorithmics/ui';
import { lessonLoadingCopy } from '../components/lessonLoadingCopy.ts';
import { LOADING_SLOW, useLoadSeconds } from '../components/loadClock.ts';
import { trekCount, trekFrame, trekHow, trekLeft, trekLine, trekPlace, trekWho, trekWhy, type Leg, type TrekPlace, type TrekState } from './trek.ts';
import { anchorMoved, castAnchor, stillAnchor, type TrekAnchor, type TrekBeat } from './trekBeat.ts';
import './trek.css';

const Stage3D = lazy(() => import('../blocks/Stage3D.tsx'));
const PONG = new URL('./pong-trail.webp', import.meta.url).href;
/** The scene height (CSS px) from which the 3D desert shows; a shorter scene (a code step, a phone) keeps the flat trail. */
export const TRAIL_3D_MIN = 160;
/** Once the 3D trail has failed on this page, later trails are flat. */
let failed = false;
/** For tests: forget a failure. */
export const resetTrailFallback = () => { failed = false; };

const ICONS: Readonly<Record<TrekPlace, LucideIcon>> = { camp: Tent, tent: Package, oasis: TreePalm, nana: Wrench, yard: Sailboat };
/** P1-B: how long the 3D desert may take to dress Pong (ms) before the trail gives up on it and goes flat. */
export const TRAIL_3D_WAIT = 20000;
/** How often the seen-time wait checks (ms). */
export const SEEN_TICK = 500;
/** The loading veil's fade-out (trek.css, 240 ms) and a frame: the stage says busy until it has ended. */
export const VEIL_FADE_MS = 280;

/**
 * Calls `done` once `wait` ms have passed while the page was shown and `el` was on screen (Relief 14 Nov P1 fix 6).
 * Returns the stop function. Without IntersectionObserver the element counts as on screen.
 */
export function seenWait(el: Element | null, wait: number, done: () => void): () => void {
  let onScreen = true, seen = 0, last = Date.now();
  const io = el && typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver((entries) => { onScreen = entries.some((e) => e.isIntersecting); }) : null;
  if (io && el) io.observe(el);
  const tick = setInterval(() => {
    const now = Date.now(), step = now - last; last = now;
    if (!onScreen || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return;
    seen += step;
    if (seen >= wait) { stop(); done(); }
  }, SEEN_TICK);
  function stop() { clearInterval(tick); io?.disconnect(); }
  return stop;
}

/**
 * P1-B (PLAN_NOW sec 8): while the 3D desert loads its models, the kit's stage loading sits over the canvas: the desert
 * sand-boat scene with Pong (the real seal, his own still) riding the boat, the orbital rings, the words and the time
 * waited. It owns its one-second clock, so the trail itself does not draw again each second. One tip (the scene is
 * aria-hidden, so no button in it): the tip follows how far Pong has walked.
 */
function StageWait({ locale, walked, done }: { locale: Locale; walked: number; done: boolean }) {
  const t = lessonLoadingCopy[locale];
  // Relief 14 Nov P1 minors: the clock goes on from the page loader's (loadClock.ts), and after 15 s the words say the
  // wait is long and what the student can do, as every other loader does.
  const seconds = useLoadSeconds(!done);
  const slow = seconds * 1000 >= LOADING_SLOW;
  return <StageLoading scene={<SandBoatScene rider={PONG}/>} label={slow ? t.slow : t.stage} elapsed={formatElapsed(seconds)} tips={[t.tips[walked % t.tips.length]]}/>;
}

/**
 * The flat trail: the sand band, a dot per leg (big filled: walked, ring: shown, small filled: ahead), the place past the
 * last dot, Pong standing. G1b (Relief 02:03 item 3): Pong waits at the last dot until the lesson is complete, then stands
 * beside the place (trek.css), never over it.
 */
export function FlatTrail({ state, place, locale, beat, onStill, onSettle }: {
  state: TrekState; place: TrekPlace; locale: Locale; beat?: TrekBeat;
  /** G2: the still, so the trail can measure where Pong stands. */
  onStill?: (still: HTMLImageElement | null) => void;
  /** G2: the still has loaded or finished a walk: measure him again. */
  onSettle?: () => void;
}) {
  const frame = trekFrame(state), legs = frame.legs.length;
  const Icon = ICONS[place];
  const at = (i: number) => `calc(var(--trek-pad) + (100% - 2 * var(--trek-pad)) * ${i / (legs + 1)})`;
  const stand = state.arrived ? legs + 1 : Math.min(state.walked, legs);
  // G2: the move (trek.css, data-beat) uses the separate translate / rotate / scale properties. Relief G2 note o1: Pong's walk
  // (left and transform) is on the holder, which stays mounted, so a new line landing mid-walk never cuts the glide; only the
  // still inside is keyed by the line, so each new line plays its move from the start.
  // P6: the desert has depth (sky, a sun, far and near dunes as flat layers) and moves a little on its own: drifting sand
  // and Pong breathing while he waits (trek.css; still under reduced motion, calm and Lite).
  return (
    <div className="trek-flat" data-arrived={state.arrived || undefined} lang={locale}>
      <span className="trek-sun"/>
      <svg className="trek-land" viewBox="0 0 400 240" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className="trek-dune-far" d="M0 118C52 96 104 92 160 108S260 128 308 104 372 88 400 96V240H0Z"/>
        <path className="trek-dune-near" d="M0 152C64 136 124 140 188 154S300 168 352 150 388 140 400 142V240H0Z"/>
      </svg>
      <span className="trek-drift" data-n="1"/><span className="trek-drift" data-n="2"/><span className="trek-drift" data-n="3"/>
      <span className="trek-path"/>
      <span className="trek-dot" data-leg="start" style={{ left: at(0) }}/>
      {frame.legs.map((leg, i) => <span key={i} className="trek-dot" data-leg={leg} style={{ left: at(i + 1) }}/>)}
      <span className="trek-place" style={{ left: at(legs + 1) }}><Icon size={16} strokeWidth={2.25} aria-hidden="true"/></span>
      <span className="trek-pong-at" style={{ left: at(stand) }} onTransitionEnd={onSettle}>
        <img ref={onStill} className="trek-pong" src={PONG} width={256} height={256} alt="" aria-hidden="true" draggable={false}
          data-beat={beat?.move} data-alt={beat?.alt || undefined} key={beat?.key ?? 'still'} onLoad={onSettle}/>
      </span>
    </div>
  );
}

/**
 * The trail in the scene slot. `gust` counts new wrong tries (trek.ts nextGust); each rise blows one sand gust over the
 * trail, keyed by the count. The count the trail mounts with blows nothing (G1b, Relief 02:03 item 2: no gust on a reload
 * or on a return to a step that was already wrong). Pong never moves for it.
 */
export function TrailStage({ state, place, locale, label, gust, beat, onAnchor }: {
  state: TrekState; place: TrekPlace; locale: Locale; label: string; gust: number;
  /** G2: the run's line for Pong to act (trekBeat.ts); none while the line is quiet. */
  beat?: TrekBeat;
  /** G2: where Pong stands in the scene (the slot around the trail), sent when he moves 2 px or more; null when the trail goes. */
  onAnchor?: (anchor: TrekAnchor | null) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [born] = useState(gust);
  const [roomy, setRoomy] = useState(false);
  const [three, setThree] = useState(() => !failed && want3d());
  // G2: Pong's place, measured against the scene slot (the bubble and the sign are laid out in it, beside the trail).
  const told = useRef<TrekAnchor | null>(null);
  const tell = useRef(onAnchor); tell.current = onAnchor;
  const report = useCallback((anchor: TrekAnchor | null) => {
    if (!anchorMoved(told.current, anchor)) return;
    told.current = anchor; tell.current?.(anchor);
  }, []);
  const scene = useCallback(() => {
    const slot = box.current?.parentElement; if (!slot) return null;
    const r = slot.getBoundingClientRect();
    return { left: r.left + slot.clientLeft, top: r.top + slot.clientTop };
  }, []);
  const still = useRef<HTMLImageElement | null>(null);
  const measure = useCallback(() => {
    const img = still.current, at = scene();
    if (img?.isConnected && at) report(stillAnchor(img.getBoundingClientRect(), at));
  }, [report, scene]);
  const onStill = useCallback((img: HTMLImageElement | null) => { still.current = img; if (img) measure(); }, [measure]);
  const onPong = useCallback((head: Anchor, body: Box | null, canvas: HTMLCanvasElement) => {
    const at = scene(); if (at) report(castAnchor(head, body, canvas.getBoundingClientRect(), at));
  }, [report, scene]);
  useEffect(() => () => tell.current?.(null), []);
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const fit = () => { setRoomy(el.clientHeight >= TRAIL_3D_MIN); measure(); };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(fit); watch.observe(el);
    return () => watch.disconnect();
  }, [measure]);
  // The frame by content: a new render with the same results sends nothing new to the scene (no walk starts again).
  const key = JSON.stringify(state);
  // G4/G6: the 3D desert ends the trail at its place's own landmark (the camp's lantern, the supply tent, Nana's workshop,
  // the sand-boat yard), or at the oasis.
  const arrival: TrailArrival = place;
  const stage = useMemo(() => {
    const frame = trekFrame(JSON.parse(key) as TrekState);
    return {
      run: { sprite: frame.sprite, strokes: [], walks: frame.walks }, goal: frame.goal, ended: frame.ended,
      trail: { dots: frame.dots, legs: frame.legs, place: arrival },
    };
  }, [key, arrival]);
  const live = three && roomy;
  // A new step or a switch of trail (3D to flat) can move Pong without a walk: measure him again (the 3D sends his own).
  useLayoutEffect(() => { if (!live) measure(); }, [key, live, measure]);
  const flat = <FlatTrail state={state} place={place} locale={locale} beat={beat} onStill={onStill} onSettle={measure}/>;
  // A real failure (the scene threw, or WebGL was lost) makes later trails on this page flat; a slow load only makes this
  // trail flat, so the next step tries the 3D desert again (Relief 14 Nov P1 fix 6).
  const drop = useCallback(() => { failed = true; setThree(false); }, []);
  const giveUp = useCallback(() => setThree(false), []);
  // P1-B: the 3D desert is ready once Pong himself is in it (Stage3D onDressed); until then the stage loading covers it.
  const [ready, setReady] = useState(false);
  const dressed = useCallback(() => setReady(true), []);
  // Relief 19 Nov 18:07 M2: the veil fades for 240 ms (trek.css) after Pong is in, and a picture taken the moment the stage
  // stopped saying busy caught it half gone. The stage stays busy until the fade has ended.
  const [clear, setClear] = useState(false);
  useEffect(() => {
    if (!ready) { setClear(false); return; }
    const t = setTimeout(() => setClear(true), VEIL_FADE_MS);
    return () => clearTimeout(t);
  }, [ready]);
  // Relief 14 Nov P1 fix 6: the wait counts only time the student could see it (tab shown, trail on screen), so a hidden
  // tab or a trail scrolled away never gives up on a desert that was still loading.
  useEffect(() => {
    if (!live) { setReady(false); return; }
    if (ready) return;
    return seenWait(box.current, TRAIL_3D_WAIT, giveUp);
  }, [live, ready, giveUp]);
  let shown: ReactNode = flat;
  if (live) {
    shown = <>
      <div className="trek-3d"><Guard fallback={flat} onError={drop}><Suspense fallback={null}>
        <Stage3D run={stage.run} goal={stage.goal} ended={stage.ended} done={stage.ended} trail={stage.trail} label={label} locale={locale} compact onLost={drop}
          beat={beat && { key: beat.key, clip: beat.clip }} onPong={onPong} onDressed={dressed}/>
      </Suspense></Guard></div>
      <div className="trek-wait" data-done={ready || undefined}><StageWait locale={locale} walked={state.walked} done={ready}/></div>
    </>;
  }
  return (
    <div ref={box} className="py-scene-flat trek" data-trail={live ? '3d' : 'flat'} data-place={place} aria-busy={live && !clear ? true : undefined}>
      {shown}
      {gust > born && <span key={gust} className="trek-gust"/>}
    </div>
  );
}

/** Each part's mark on the meter, so its state is a shape as well as a fill (Relief 05:23 review 3). */
const LEG_MARK: Readonly<Record<Leg, ReactNode>> = {
  walked: <Check size={12} strokeWidth={3.5} aria-hidden="true"/>, shown: <Eye size={12} strokeWidth={3} aria-hidden="true"/>, ahead: null,
};

/**
 * P6 (overnight brief, gate line 10): Pong's card under the stage, in words. Who he is (his face acts the run's line as
 * the stage does), why he walks this trail, how it moves (only before the first leg: right steps walk him, a wrong try is
 * safe), and how far he is, as a count and a part meter. Relief 05:23 review 3: each part has its own mark, not a fill
 * alone (walked: filled with a tick, shown: pale with an eye, ahead: an empty dashed outline). The screen-reader line
 * (trekLine) stays live here; the meter and the stage are aria-hidden.
 */
// Thai has no spaces, and the line breaker does not know Pong's name, so it can split ป๋อ|ง across two lines (P2 self-score,
// 1440 TH). The name is kept whole; the words around it still wrap as Thai does.
const keepName = (text: string) => text.split(/(ป๋อง)/u).map((part, i) => (i % 2 ? <span key={i} className="trek-name">{part}</span> : part));

export function TrailCard({ state, place, locale, beat }: { state: TrekState; place: TrekPlace; locale: Locale; beat?: TrekBeat }) {
  return (
    <section className="trek-card" lang={locale} data-arrived={state.arrived || undefined}>
      <span className="trek-face-at" aria-hidden="true">
        <img className="trek-pong trek-face" src={PONG} width={256} height={256} alt="" draggable={false}
          data-beat={beat?.move} data-alt={beat?.alt || undefined} key={beat?.key ?? 'still'}/>
      </span>
      <div className="trek-card-text">
        <p className="trek-who">{trekWho(locale)}</p>
        <p className="trek-why">{keepName(trekWhy(locale, place, state.arrived))}</p>
        {!state.arrived && state.walked === 0 && <p className="trek-how">{keepName(trekHow(locale))}</p>}
        {!state.arrived && state.walked > 0 && <p className="trek-how" data-left="">{keepName(trekLeft(locale, state, place))}</p>}
      </div>
      <div className="trek-meter" aria-hidden="true">
        <ol className="trek-legs">{trekFrame(state).legs.map((leg, i) => <li key={i} data-leg={leg}>{LEG_MARK[leg]}</li>)}</ol>
        <span className="trek-count">{trekCount(locale, state)}</span>
      </div>
      <p className="trace-sr" aria-live="polite">{trekLine(locale, state, place)}</p>
    </section>
  );
}

/** The place's name for the scene's label (the stage caption, aria-hidden with the scene). */
export const trailLabel = (locale: Locale, place: TrekPlace) => (locale === 'th' ? `ทางเดินของป๋องไป${trekPlace(locale, place)}` : `Pong’s trail to ${trekPlace(locale, place)}`);

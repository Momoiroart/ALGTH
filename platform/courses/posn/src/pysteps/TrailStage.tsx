// Q7 G1 (Owner 10 Nov 00:14, plan docs/proposals/2026-11-10-hkico-lesson-games-plan.md): Pong's desert trail in the
// lesson scene of a registered HKICO Blockly or Python lesson (islands-hkico.ts `game: 'trail'`). Presentation only: it
// draws what trek.ts reads from the step results the player already keeps, and never touches a check, a grade or a draft.
// Where the scene has room and 3D may run (want3d: no reduced motion, Lite, low power or missing WebGL), the 3D desert
// (blocks/Stage3D.tsx in trail mode) walks Pong one leg per right step; otherwise, and whenever the 3D fails, the flat
// trail shows the same trail: a sand band, a dot per leg, the place at the end and Pong's still (our own Blender render of
// desert-assets/pong.glb, pong-trail.webp). The scene is aria-hidden: the player reads trekLine out in its own live line.
import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Package, Sailboat, Tent, TreePalm, Wrench, type LucideIcon } from 'lucide-react';
import { Guard } from '../blocks/Stage3DSlot.tsx';
import { want3d } from '../blocks/scratch3d.ts';
import type { Locale } from '../types.ts';
import { trekFrame, trekPlace, type TrekPlace, type TrekState } from './trek.ts';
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

/**
 * The flat trail: the sand band, a dot per leg (big filled: walked, ring: shown, small filled: ahead), the place past the
 * last dot, Pong standing. G1b (Relief 02:03 item 3): Pong waits at the last dot until the lesson is complete, then stands
 * beside the place (trek.css), never over it.
 */
export function FlatTrail({ state, place, locale }: { state: TrekState; place: TrekPlace; locale: Locale }) {
  const frame = trekFrame(state), legs = frame.legs.length;
  const Icon = ICONS[place];
  const at = (i: number) => `calc(var(--trek-pad) + (100% - 2 * var(--trek-pad)) * ${i / (legs + 1)})`;
  const stand = state.arrived ? legs + 1 : Math.min(state.walked, legs);
  return (
    <div className="trek-flat" data-arrived={state.arrived || undefined} lang={locale}>
      <span className="trek-path"/>
      <span className="trek-dot" data-leg="start" style={{ left: at(0) }}/>
      {frame.legs.map((leg, i) => <span key={i} className="trek-dot" data-leg={leg} style={{ left: at(i + 1) }}/>)}
      <span className="trek-place" style={{ left: at(legs + 1) }}><Icon size={16} strokeWidth={2.25} aria-hidden="true"/></span>
      <img className="trek-pong" src={PONG} width={256} height={256} alt="" aria-hidden="true" draggable={false} style={{ left: at(stand) }}/>
    </div>
  );
}

/**
 * The trail in the scene slot. `gust` counts new wrong tries (trek.ts nextGust); each rise blows one sand gust over the
 * trail, keyed by the count. The count the trail mounts with blows nothing (G1b, Relief 02:03 item 2: no gust on a reload
 * or on a return to a step that was already wrong). Pong never moves for it.
 */
export function TrailStage({ state, place, locale, label, gust }: { state: TrekState; place: TrekPlace; locale: Locale; label: string; gust: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [born] = useState(gust);
  const [roomy, setRoomy] = useState(false);
  const [three, setThree] = useState(() => !failed && want3d());
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const fit = () => setRoomy(el.clientHeight >= TRAIL_3D_MIN);
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(fit); watch.observe(el);
    return () => watch.disconnect();
  }, []);
  // The frame by content: a new render with the same results sends nothing new to the scene (no walk starts again).
  const key = JSON.stringify(state);
  const stage = useMemo(() => {
    const frame = trekFrame(JSON.parse(key) as TrekState);
    return { run: { sprite: frame.sprite, strokes: [], walks: frame.walks }, goal: frame.goal, ended: frame.ended, trail: { dots: frame.dots, legs: frame.legs } };
  }, [key]);
  const flat = <FlatTrail state={state} place={place} locale={locale}/>;
  const drop = () => { failed = true; setThree(false); };
  let shown: ReactNode = flat;
  if (three && roomy) {
    shown = <div className="trek-3d"><Guard fallback={flat} onError={drop}><Suspense fallback={flat}>
      <Stage3D run={stage.run} goal={stage.goal} ended={stage.ended} done={stage.ended} trail={stage.trail} label={label} locale={locale} compact onLost={drop}/>
    </Suspense></Guard></div>;
  }
  return (
    <div ref={box} className="py-scene-flat trek" data-trail={three && roomy ? '3d' : 'flat'} data-place={place}>
      {shown}
      {gust > born && <span key={gust} className="trek-gust"/>}
    </div>
  );
}

/** The place's name for the scene's label (the stage caption, aria-hidden with the scene). */
export const trailLabel = (locale: Locale, place: TrekPlace) => (locale === 'th' ? `ทางเดินของป๋องไป${trekPlace(locale, place)}` : `Pong’s trail to ${trekPlace(locale, place)}`);

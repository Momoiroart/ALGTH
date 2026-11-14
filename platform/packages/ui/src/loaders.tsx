// Loaders kit: the orbital ring loader, the shimmer skeleton, the 3-zone lesson skeleton and the stage loading scene.
// Learned from loadmo.re "Orbital Pulsing Ring Loader" (03-motion-texture 2: 1400 ms, 220 ms stagger, scale .85 to 1.45,
// opacity .8 to 0, 2 px ring), "Shimmer Skeleton" (03-motion-texture 4: 1500 ms sweep + 400 ms pause, 105 deg) and
// designspells.com "Latency Micro-Toy" (03-motion-texture 10: the toy only after 1200 ms); the status line with an elapsed timer is an
// idea from React Bits' lattice loader (MIT + Commons Clause, idea only, no code). Rebuilt in Lantern Isles tokens.
// A loader always says in words what it is waiting for. Calm: one still ring at 60%, a still tint, the words.
import { useEffect, useId, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { LessonWorkspace, ZonePanel } from './lessonShell';
import './kit-base.css';
import './loaders.css';

export interface OrbitalLoaderProps {
  /** What is loading, in words, always shown ("Preparing 3D Stage..."). */
  label: ReactNode;
  /** Ring size in px; 48 by default. */
  size?: number;
  /** Time waited so far, already in words or digits ("0:04"); set in mono under the label. */
  elapsed?: ReactNode;
  /** Something to sit in the middle of the rings (the boat, the guide's face). */
  children?: ReactNode;
}
export function OrbitalLoader({ label, size = 48, elapsed, children }: OrbitalLoaderProps) {
  return <div className="kit-orbital" role="status" style={{ '--kit-orbital-size': `${size}px` } as CSSProperties}>
    <span className="kit-orbital-rings" aria-hidden="true">
      <span className="kit-orbital-ring" /><span className="kit-orbital-ring" /><span className="kit-orbital-ring" />
      {children && <span className="kit-orbital-core">{children}</span>}
    </span>
    <span className="kit-orbital-label">{label}</span>
    {elapsed !== undefined && <span className="kit-orbital-time" aria-hidden="true">{elapsed}</span>}
  </div>;
}
/** "0:04" from a count of seconds, for the elapsed line. */
export function formatElapsed(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export type SkeletonShape = 'text' | 'card' | 'stage' | 'code';
export interface SkeletonProps {
  shape: SkeletonShape;
  /** Text and code: how many lines. */
  lines?: number;
  /** What is coming, for a screen reader ("Loading the task"). */
  label: string;
}
/** Holds the exact space of what is coming, so nothing jumps when it arrives. */
export function Skeleton({ shape, lines = 3, label }: SkeletonProps) {
  const rows = shape === 'text' || shape === 'code' ? Math.max(1, lines) : 1;
  return <div className="kit-skeleton" data-shape={shape} role="status">
    {Array.from({ length: rows }, (_, index) => <span className="kit-skeleton-bar" key={index} />)}
    <span className="kit-sr">{label}</span>
  </div>;
}

export interface LessonSkeletonProps {
  /** The workspace's name ("Lesson workspace"), the same as the loaded lesson's. */
  label: string;
  /** The three zone headings, the same words the loaded lesson shows, so the frame does not change when it lands. A heading
   *  that cannot be known yet (null: the trace zone says "Your code" or "Line-by-line trace" by step) is a shimmer bar,
   *  never a guess; a screen reader hears that zone's loading words. */
  titles: { trace: ReactNode | null; task: ReactNode | null; stage: ReactNode | null };
  /** The zone icons, the same ones the loaded lesson shows (lucide, stroke 2.25 for learners). */
  icons?: { trace?: ReactNode; task?: ReactNode; stage?: ReactNode };
  /** What a screen reader hears for each zone ("Loading the code", "Loading the task", "Loading the stage"). */
  loading: { trace: string; task: string; stage: string };
  /** Block lessons widen the trace zone; pass the same flag the lesson will use. */
  wideTrace?: boolean;
  /** The stage zone body: the stage loading scene, or a stage skeleton when left out. */
  stage?: ReactNode;
}
/** P1-B: the real 3-zone frame (same workspace, same zone panels) with shimmer bars inside, so nothing moves when the
 *  lesson lands; only the bars are swapped for content. */
export function LessonSkeleton({ label, titles, icons, loading, wideTrace, stage }: LessonSkeletonProps) {
  const id = useId();
  const title = (zone: 'trace' | 'task' | 'stage') => {
    const known = titles[zone];
    if (known !== null) return known;
    return <><span className="kit-skeleton-bar" data-title="" aria-hidden="true" /><span className="kit-sr">{loading[zone]}</span></>;
  };
  return <div className="kit-lesson-skeleton" aria-busy="true">
    <LessonWorkspace label={label} wideTrace={wideTrace}
      trace={<ZonePanel id={`${id}-trace`} title={title('trace')} icon={icons?.trace}><Skeleton shape="code" lines={8} label={loading.trace} /></ZonePanel>}
      task={<ZonePanel id={`${id}-task`} title={title('task')} icon={icons?.task}><Skeleton shape="text" lines={5} label={loading.task} /></ZonePanel>}
      stage={<ZonePanel id={`${id}-stage`} title={title('stage')} icon={icons?.stage}>{stage ?? <Skeleton shape="stage" label={loading.stage} />}</ZonePanel>} />
  </div>;
}

export interface StageLoadingProps {
  /** The still island scene behind the loader (the sand-boat picture). Hidden from a screen reader. */
  scene: ReactNode;
  /** The status line ("Preparing 3D Stage..."). */
  label: ReactNode;
  /** The elapsed line ("0:04"); see formatElapsed. */
  elapsed?: ReactNode;
  /** The waiting toy (Pong, the real seal). Shows only after 1200 ms and goes the moment loading ends. */
  toy?: ReactNode;
  /** Calm: tips shown one at a time in place of the toy, with a button for the next one. */
  tips?: readonly ReactNode[];
  /** "Next tip". */
  nextTip?: string;
}
export interface SandBoatSceneProps {
  /** Who rides in the boat: a picture URL (Pong's still, the real seal; never a stand-in shape). Left out = an empty boat. */
  rider?: string;
}
/** P1-B: the desert island's loading scene from the T1 lesson mock (docs/plan/pictures/mock/t1-lesson.png: the sand-boat on
 *  the dunes), drawn in tokens: a pale sky, the sun, three dune bands, a dotted trail and a sand-boat with a sail and a purple
 *  flag carrying the rider. The boat crosses the dunes (9 s, fading in and out at the edges so a cropped stage never shows it
 *  half-cut) and rocks as it goes (1.6 s). The motion is CSS, not GSAP, on purpose: the loading path must stay light (no
 *  GSAP chunk before the lesson arrives) and it is two looping transforms the compositor runs alone, the same reason the
 *  orbital rings are CSS. Calm and reduced motion: the boat stands still at the left third, clear of the loader card.
 *  The scene is decoration (aria-hidden); the loader in front says what is loading. */
export function SandBoatScene({ rider }: SandBoatSceneProps) {
  const sky = `${useId()}-sky`;
  return <svg className="kit-sandboat" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <defs><linearGradient id={sky} x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="kit-sandboat-sky-top" /><stop offset="1" className="kit-sandboat-sky-low" /></linearGradient></defs>
    <rect width="400" height="300" fill={`url(#${sky})`} />
    <circle className="kit-sandboat-sun" cx="316" cy="92" r="28" />
    <path className="kit-sandboat-dune-far" d="M0 196 C 60 172 124 176 184 190 S 306 168 400 184 V300 H0 Z" />
    <path className="kit-sandboat-dune-mid" d="M0 232 C 72 210 150 220 222 230 S 342 208 400 222 V300 H0 Z" />
    <path className="kit-sandboat-trail" d="M-10 276 C 80 266 162 282 242 272 S 360 266 410 272" />
    <path className="kit-sandboat-dune-near" d="M0 284 C 92 272 190 290 282 280 S 372 274 400 278 V300 H0 Z" />
    <g className="kit-sandboat-cross"><g className="kit-sandboat-bob">
      <path className="kit-sandboat-mast" d="M6 -18 V -78" />
      <path className="kit-sandboat-sail" d="M9 -74 L9 -24 L42 -26 Z" />
      <path className="kit-sandboat-flag" d="M6 -78 L-12 -72 L6 -66 Z" />
      {rider && <image className="kit-sandboat-rider" href={rider} x="-34" y="-66" width="44" height="44" preserveAspectRatio="xMidYMax meet" />}
      <path className="kit-sandboat-hull" d="M-44 -24 H44 Q40 -2 22 2 H-22 Q-40 -2 -44 -24 Z" />
      <path className="kit-sandboat-band" d="M-41 -16 H41" />
    </g></g>
  </svg>;
}

/** The waiting toy only appears once loading has taken this long (ms); short loads never show it. */
export const toyDelay = 1200;
/** P1-B: the orbital loader over the island scene, sized by the stage frame's canvas (no layout shift). */
export function StageLoading({ scene, label, elapsed, toy, tips = [], nextTip }: StageLoadingProps) {
  const [tip, setTip] = useState(0);
  const [toyIn, setToyIn] = useState(false);
  const canSkip = tips.length > 1 && Boolean(nextTip);
  const grain = `${useId()}-grain`;
  useEffect(() => {
    const timer = setTimeout(() => setToyIn(true), toyDelay);
    return () => clearTimeout(timer);
  }, []);
  return <div className="kit-stage-load">
    <div className="kit-stage-load-scene" aria-hidden="true">{scene}
      <svg className="kit-stage-load-grain" focusable="false"><filter id={grain}><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" stitchTiles="stitch" /></filter><rect width="100%" height="100%" filter={`url(#${grain})`} /></svg>
    </div>
    <div className="kit-stage-load-front">
      <OrbitalLoader label={label} elapsed={elapsed} size={64} />
      {toy && toyIn && <div className="kit-stage-load-toy">{toy}</div>}
      {tips.length > 0 && <div className="kit-stage-load-tip">
        <p className="kit-stage-load-tip-text" aria-live="polite">{tips[tip % tips.length]}</p>
        {canSkip && <button type="button" className="kit-stage-load-next" onClick={() => setTip(index => index + 1)}>{nextTip}</button>}
      </div>}
    </div>
  </div>;
}

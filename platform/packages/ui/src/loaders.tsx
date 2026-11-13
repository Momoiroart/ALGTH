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
  /** The three zone headings, the same words the loaded lesson shows, so the frame does not change when it lands. */
  titles: { trace: ReactNode; task: ReactNode; stage: ReactNode };
  /** What a screen reader hears for each zone ("Loading the code", "Loading the task", "Loading the stage"). */
  loading: { trace: string; task: string; stage: string };
  /** Block lessons widen the trace zone; pass the same flag the lesson will use. */
  wideTrace?: boolean;
  /** The stage zone body: the stage loading scene, or a stage skeleton when left out. */
  stage?: ReactNode;
}
/** P1-B: the real 3-zone frame (same workspace, same zone panels) with shimmer bars inside, so nothing moves when the
 *  lesson lands; only the bars are swapped for content. */
export function LessonSkeleton({ label, titles, loading, wideTrace, stage }: LessonSkeletonProps) {
  const id = useId();
  return <div className="kit-lesson-skeleton" aria-busy="true">
    <LessonWorkspace label={label} wideTrace={wideTrace}
      trace={<ZonePanel id={`${id}-trace`} title={titles.trace}><Skeleton shape="code" lines={8} label={loading.trace} /></ZonePanel>}
      task={<ZonePanel id={`${id}-task`} title={titles.task}><Skeleton shape="text" lines={5} label={loading.task} /></ZonePanel>}
      stage={<ZonePanel id={`${id}-stage`} title={titles.stage}>{stage ?? <Skeleton shape="stage" label={loading.stage} />}</ZonePanel>} />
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

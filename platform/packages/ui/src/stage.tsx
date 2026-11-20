// Stage kit (P1 stage zone): the frame round the 3D scene, and the guide's face card that answers every move.
// The scene itself is the lesson's own (raw three via @algorithmics/stage3d); the frame only gives it a size,
// a title, a loading state and a foot for its result line. Every word comes in as a prop; the kit holds no copy.
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ZoneScroll } from './lessonShell';
import './stage.css';

export interface StageFrameProps {
  /** The frame's name for a screen reader ("3D desert stage"). */
  label: string;
  title: ReactNode;
  /** A short state on the right of the title ("Live", "Paused"). */
  status?: ReactNode;
  /** Under the canvas: the face card or the expected-vs-got line. */
  footer?: ReactNode;
  /** The scene. */
  children: ReactNode;
  /** True while the scene loads; the loader shows in the canvas space, which keeps its size. */
  loading?: boolean;
  loader?: ReactNode;
  /** "More below": on a desktop the foot scrolls inside the zone; with this text it shows the zone's "More below" button
   *  while there is more of the result under the fold (P1 self-score 14 Nov: the run output was cut at 1366 with no hint). */
  more?: string;
}
/** The canvas keeps 240-340 px on tablets and phones and fills the zone on a desktop, so nothing jumps when it loads. */
export function StageFrame({ label, title, status, footer, children, loading, loader, more }: StageFrameProps) {
  return <section className="kit-stage" aria-label={label} aria-busy={loading ? true : undefined}>
    <header className="kit-stage-head">
      <p className="kit-stage-title">{title}</p>
      {status && <span className="kit-stage-status">{status}</span>}
    </header>
    <div className="kit-stage-canvas">
      {children}
      {loading && <div className="kit-stage-loading">{loader}</div>}
    </div>
    {footer && (more
      ? <ZoneScroll more={more} className="kit-zone-scroll kit-stage-foot-scroll" bodyClassName="kit-stage-foot">{footer}</ZoneScroll>
      : <div className="kit-stage-foot">{footer}</div>)}
  </section>;
}

/** idle; look = paying attention (a field has focus, the child is typing); right; wrong = a calm "hmm". */
export type FaceMood = 'idle' | 'look' | 'right' | 'wrong';
export type FaceTick = 'right' | 'wrong' | 'open';
export interface FaceCardProps {
  /** The guide's face: a picture or a small live render. */
  face: ReactNode;
  name: ReactNode;
  /** What the guide says now. Read out when it changes. */
  line: ReactNode;
  /** Changes whenever the line changes (a step id, a try count), so the new line fades in. */
  lineKey?: string | number;
  mood?: FaceMood;
  /** Optional small hint under the main line (C2, Owner 20 Nov: Pong talks with small hints). */
  hint?: ReactNode;
  /** Optional tick/cross per step (C2, Owner 20 Nov: tick/cross marks show which step is right). */
  ticks?: readonly { state: FaceTick; label: string }[];
  /** Accessible name for the tick strip ("Steps so far"). */
  ticksLabel?: string;
}
/** The guide reacts to every answer (RULES digest): a lift on right, a thinking tilt on wrong, words for both. */
export function FaceCard({ face, name, line, lineKey, mood = 'idle', hint, ticks, ticksLabel }: FaceCardProps) {
  return <figure className="kit-face" data-mood={mood}>
    <span className="kit-face-pic" aria-hidden="true">{face}</span>
    <figcaption className="kit-face-words">
      <span className="kit-face-name">{name}</span>
      <span className="kit-face-line" aria-live="polite"><span className="kit-face-say" key={lineKey}>{line}</span></span>
      {hint && <span className="kit-face-hint">{hint}</span>}
      {ticks && ticks.length > 0 && <ol className="kit-face-ticks" aria-label={ticksLabel}>
        {ticks.map((t, i) => <li key={i} className="kit-face-tick" data-state={t.state} aria-label={t.label}>
          <span aria-hidden="true">{t.state === 'right' ? '✓' : t.state === 'wrong' ? '✗' : ''}</span>
        </li>)}
      </ol>}
    </figcaption>
  </figure>;
}

/** How long a right or wrong reaction holds before the guide settles back to idle (S2: 600 ms at most). */
export const reactionHold = 600;
export interface GuideReaction { react: (next: FaceMood) => void; stop: () => void }
/** The guide's mood over time. "look" holds until the next call (focus in = look, focus out = idle); "right" and
 *  "wrong" play once and settle back to idle after `hold` ms; a new reaction cuts the one before short. */
export function createReaction(onMood: (mood: FaceMood) => void, hold = reactionHold): GuideReaction {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => { if (timer !== undefined) clearTimeout(timer); timer = undefined; };
  return {
    stop,
    react(next) {
      stop();
      onMood(next);
      if (next === 'right' || next === 'wrong') timer = setTimeout(() => { timer = undefined; onMood('idle'); }, hold);
    },
  };
}
/** `const { mood, react } = useGuideReaction()`, then `<FaceCard mood={mood} …>`; call react('look') on focus,
 *  react('idle') on blur, react('right' | 'wrong') on a check. */
export function useGuideReaction(hold = reactionHold): { mood: FaceMood; react: (next: FaceMood) => void } {
  const [mood, setMood] = useState<FaceMood>('idle');
  const [reaction] = useState(() => createReaction(setMood, hold));
  useEffect(() => reaction.stop, [reaction]);
  return { mood, react: reaction.react };
}

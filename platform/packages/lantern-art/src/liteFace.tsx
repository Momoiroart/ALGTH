// Card 1 Lite A0 (Owner 27 Oct 16:22 "the lite art is ok"): under Graphics Lite each friend is one blank painted body per
// pose (assets/lite-2d, the 3D eyes and mouth painted out by scripts/art/lite-2d/blank.py) with a flat 2D face drawn over it,
// so five moods cost two pictures. The face numbers are the sheet's (review 2026-10-27_claude-lite-a0-sheet), in the
// picture's own 320 space; scripts/art/lite-2d/face-anchors.json holds the same anchors (liteFace.test.ts keeps them equal).
// Decorative only: the wrapper sits inside the Friend's aria-hidden span and adds no text a reader hears.
import { useId, useSyncExternalStore, type ReactNode } from 'react';
import type { Friend as FriendId } from './index.tsx';
import type { FriendState } from './friendState.ts';
import wunStanding from '../assets/lite-2d/wun-standing.webp';
import wunAction from '../assets/lite-2d/wun-action.webp';
import youngStanding from '../assets/lite-2d/young-standing.webp';
import youngAction from '../assets/lite-2d/young-action.webp';
import tumtumStanding from '../assets/lite-2d/tumtum-standing.webp';
import tumtumAction from '../assets/lite-2d/tumtum-action.webp';
import taoStanding from '../assets/lite-2d/tao-standing.webp';
import taoAction from '../assets/lite-2d/tao-action.webp';
import mokStanding from '../assets/lite-2d/mok-standing.webp';
import mokAction from '../assets/lite-2d/mok-action.webp';
import './lite2d.css';

export type LitePose = 'standing' | 'action';
export type LiteMood = 'ready' | 'watching' | 'cheering' | 'puzzled' | 'proud';
type Box = readonly [cx: number, cy: number, w: number, h: number];
type Anchor = { eyes: readonly [Box, Box]; mouth: Box; tilt: number };

export const LITE_BODY: Record<FriendId, Record<LitePose, string>> = {
  wun: { standing: wunStanding, action: wunAction },
  young: { standing: youngStanding, action: youngAction },
  tumtum: { standing: tumtumStanding, action: tumtumAction },
  tao: { standing: taoStanding, action: taoAction },
  mok: { standing: mokStanding, action: mokAction },
};

/** Eyes viewer-left first [cx, cy, w, h]; mouth [cx, cy, w, h]; tilt in degrees, clockwise positive. */
export const LITE_FACE: Record<FriendId, Record<LitePose, Anchor>> = {
  wun: { standing: { eyes: [[129, 196, 12, 17], [171, 197, 12, 18]], mouth: [149, 217, 22, 8], tilt: 0 },
    action: { eyes: [[127, 120, 11, 20], [166, 121, 12, 21]], mouth: [144, 143, 23, 8], tilt: 0 } },
  young: { standing: { eyes: [[121, 214, 19, 28], [183, 215, 18, 28]], mouth: [150, 249, 48, 8], tilt: 0 },
    action: { eyes: [[121, 165, 19, 30], [182, 166, 19, 30]], mouth: [151, 202, 46, 8], tilt: 0 } },
  tumtum: { standing: { eyes: [[111, 119, 13, 22], [157, 130, 16, 21]], mouth: [121, 165, 27, 8], tilt: 13 },
    action: { eyes: [[118, 110, 13, 22], [166, 119, 17, 24]], mouth: [132, 155, 28, 8], tilt: 11 } },
  tao: { standing: { eyes: [[128, 119, 15, 26], [187, 120, 17, 26]], mouth: [151, 150, 27, 8], tilt: 0 },
    action: { eyes: [[130, 107, 19, 27], [189, 108, 20, 27]], mouth: [150, 139, 31, 8], tilt: 0 } },
  mok: { standing: { eyes: [[125, 204, 14, 22], [177, 196, 16, 23]], mouth: [160, 244, 22, 20], tilt: -9 },
    action: { eyes: [[128, 156, 13, 26], [176, 148, 15, 26]], mouth: [160, 204, 23, 22], tilt: -9 } },
};

/** Each friend's own face: brows where the sheet drew them, bigger eyes for the small-eyed, Tao's softer shine and blush. */
const LOOK: Record<FriendId, { brows?: boolean; eyeScale?: number; browDrop?: number; glint?: number; blush?: number }> = {
  wun: { brows: true }, young: { brows: true }, tumtum: { brows: true, eyeScale: 1.2, browDrop: 4 },
  tao: { eyeScale: 1.2, glint: 0.45, blush: 0.6 }, mok: {},
};

/** The five states onto the sheet's moods; a win (the last step done) is proud. Encouraging keeps the ready face: its
 * lean and heart stay friend.css's under the new look. */
export function liteMood(state: FriendState, win = false): { mood: LiteMood; pose: LitePose } {
  if (state === 'cheering') return { mood: win ? 'proud' : 'cheering', pose: 'action' };
  if (state === 'watching' || state === 'puzzled') return { mood: state, pose: 'standing' };
  return { mood: 'ready', pose: 'standing' };
}

const subscribe = (change: () => void) => {
  if (typeof document === 'undefined' || !document.documentElement || typeof MutationObserver === 'undefined') return () => {};
  const watch = new MutationObserver(change);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-lite'] });
  return () => watch.disconnect();
};
/** True while Graphics Lite is on (devicePrefs sets html[data-lite]); the server and the tests render the full look. */
export function useLite(): boolean {
  // A stubbed document (some player tests) has no root: the full look.
  return useSyncExternalStore(subscribe, () => document.documentElement?.hasAttribute('data-lite') ?? false, () => false);
}

const INK = '#1c2030', TONGUE = '#f26d85', BLUSH = '#ff8fa3';
const n = (v: number) => Math.round(v * 10) / 10;
const At = ({ x, y, t, children }: { x: number; y: number; t: number; children: ReactNode }) => <g transform={`translate(${n(x)} ${n(y)}) rotate(${t})`}>{children}</g>;
function star(r: number) {
  const points = Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 4 * i - Math.PI / 2, q = i % 2 ? r * 0.38 : r; return `${n(Math.cos(a) * q)},${n(Math.sin(a) * q)}`; });
  return <polygon points={points.join(' ')} fill="#fff"/>;
}

/** The face layer for one mood, drawn over the blank body in the picture's 320 space. */
export function LiteFace({ friend, mood, pose }: { friend: FriendId; mood: LiteMood; pose: LitePose }) {
  const clip = useId();
  const f = LOOK[friend], a = LITE_FACE[friend][pose];
  const e = a.eyes, t = a.tilt, ew = (e[0][2] + e[1][2]) / 2, eh = (e[0][3] + e[1][3]) / 2, sw = Math.max(2.4, ew * 0.26);
  const [mx, my, mw] = a.mouth;
  const es = f.eyeScale ?? 1, gl = f.glint ?? 1, bd = f.browDrop ?? 0;
  const line = (d: string, wd?: number) => <path d={d} fill="none" stroke={INK} strokeWidth={n(wd || sw)} strokeLinecap="round" strokeLinejoin="round"/>;
  const blush = (k: number) => e.map((p, i) => <At key={`b${i}`} x={p[0]} y={p[1]} t={t}><ellipse cx={n((i ? 1 : -1) * ew * 0.45)} cy={n(eh * 0.78)} rx={n(ew * 0.66)} ry={n(ew * 0.34)} fill={BLUSH} opacity={k}/></At>);
  const open = (wide: number) => {
    const w = mw * wide, d = `M${n(-w / 2)} 0 Q0 ${n(w * 0.95)} ${n(w / 2)} 0 Z`;
    return (
      <At x={mx} y={my - 1} t={t}>
        <clipPath id={clip}><path d={d}/></clipPath>
        <path d={d} fill={INK} stroke={INK} strokeWidth={n(sw * 0.6)} strokeLinejoin="round"/>
        <ellipse clipPath={`url(#${clip})`} cy={n(w * 0.42)} rx={n(w * 0.26)} ry={n(w * 0.16)} fill={TONGUE}/>
      </At>
    );
  };
  const eyeOf = (p: Box, dx: number, kx = 1, ky = 1) => {
    const w = p[2] * es * kx, h = p[3] * es * ky;
    return <>
      <ellipse cx={n(dx)} rx={n(w / 2)} ry={n(h / 2)} fill={INK}/>
      {gl > 0 && <circle cx={n(dx - w * 0.16)} cy={n(-h * 0.2)} r={n(w * 0.21 * gl)} fill="#fff"/>}
      {gl >= 1 && <circle cx={n(dx + w * 0.14)} cy={n(h * 0.18)} r={n(w * 0.09)} fill="#fff" opacity=".85"/>}
    </>;
  };
  const eyes = (dx: (p: Box) => number) => e.map((p, i) => <At key={`e${i}`} x={p[0]} y={p[1]} t={t}>{eyeOf(p, dx(p))}</At>);
  const brow = (p: Box, lift: number, curve: number, key: string) => {
    const h = p[3] * es;
    return <At key={key} x={p[0]} y={p[1]} t={t}>{line(`M${n(-ew * 0.62)} ${n(bd - h * lift)} Q0 ${n(bd - h * (lift + curve))} ${n(ew * 0.62)} ${n(bd - h * lift)}`, sw * 0.8)}</At>;
  };
  let parts: ReactNode;
  if (mood === 'ready') {
    parts = <>{eyes(() => 0)}<At x={mx} y={my} t={t}>{line(`M${n(-mw / 2)} 0 Q0 ${n(mw * 0.38)} ${n(mw / 2)} 0`)}</At></>;
  } else if (mood === 'watching') {
    // Attentive: the eyes turn toward the game (the viewer's right), the brows lift a little, a small closed smile.
    parts = <>{eyes(p => p[2] * es * 0.2)}{f.brows && e.map((p, i) => brow(p, 0.9, 0.12, `w${i}`))}<At x={mx + mw * 0.1} y={my} t={t}>{line(`M${n(-mw * 0.26)} 0 Q0 ${n(mw * 0.2)} ${n(mw * 0.26)} 0`)}</At></>;
  } else if (mood === 'cheering') {
    parts = <>
      {e.map((p, i) => { const w = p[2] * 1.15, h = p[3]; return <At key={`h${i}`} x={p[0]} y={p[1]} t={t}>{line(`M${n(-w / 2)} ${n(h * 0.12)} Q0 ${n(-h * 0.62)} ${n(w / 2)} ${n(h * 0.12)}`, sw * 1.1)}</At>; })}
      {open(1)}{blush(0.55 * (f.blush ?? 1))}
    </>;
  } else if (mood === 'puzzled') {
    // "Hmm, let's check": level eyes, one raised brow (or one slightly narrowed eye for a friend with no brows) and a
    // small sideways mouth. Kind, never cross.
    parts = <>
      <At x={e[0][0]} y={e[0][1]} t={t}>{eyeOf(e[0], 0)}</At>
      <At x={e[1][0]} y={e[1][1]} t={t}>{eyeOf(e[1], 0, 1, f.brows ? 1 : 0.55)}</At>
      {f.brows && brow(e[0], 1, 0.3, 'p')}
      <At x={mx + mw * 0.1} y={my + 1} t={t}>{line(`M${n(-mw * 0.24)} ${n(mw * 0.05)} L${n(mw * 0.24)} ${n(-mw * 0.07)}`, sw * 0.85)}</At>
    </>;
  } else {
    // A win: shining eyes (big ovals, a star in each), the widest open smile, a strong blush.
    parts = <>
      {e.map((p, i) => { const w = p[2] * es, h = p[3] * es; return (
        <At key={`s${i}`} x={p[0]} y={p[1]} t={t}>
          <ellipse rx={n(w * 0.58)} ry={n(h * 0.56)} fill={INK}/>
          <At x={-w * 0.12} y={-h * 0.14} t={0}>{star(w * 0.36)}</At>
          <circle cx={n(w * 0.2)} cy={n(h * 0.22)} r={n(w * 0.09)} fill="#fff"/>
        </At>
      ); })}
      {open(1.25)}{blush(0.7 * (f.blush ?? 1))}
    </>;
  }
  return <svg className="lite2d-face" viewBox="0 0 320 320" aria-hidden="true">{parts}</svg>;
}

const Spark = ({ left, top, delay }: { left: number; top: number; delay: number }) => (
  <span className="lite2d-spark" style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${delay}s` }}>
    <svg viewBox="-10 -10 20 20"><path d="M0-10 L2.6-2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6-2.6 Z" fill="currentColor"/></svg>
  </span>
);
const CONFETTI = ['#f2c14e', '#7cc6a4', '#e8a15a', '#8db8e8', '#f59a9a'];
/** The mood's marks: a ? bubble, three sparks, or confetti in the two side lanes (it never crosses a face). The ? is drawn,
 * not typed, so it scales with the friend and a reader hears nothing. */
export function LiteFx({ mood }: { mood: LiteMood }) {
  if (mood === 'puzzled') return <span className="lite2d-fx"><span className="lite2d-q"><svg viewBox="0 0 20 20"><text x="10" y="15" textAnchor="middle">?</text></svg></span></span>;
  if (mood === 'cheering') return <span className="lite2d-fx">{([[8, 18, 0], [80, 10, 0.35], [84, 46, 0.7]] as const).map(([l, tp, d]) => <Spark key={l} left={l} top={tp} delay={d}/>)}</span>;
  if (mood !== 'proud') return null;
  return (
    <span className="lite2d-fx">
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className="lite2d-conf" style={{ left: `${i % 2 ? 80 + (i * 7) % 15 : 3 + (i * 7) % 15}%`, background: CONFETTI[i % 5], animationDelay: `${(i * 0.23 % 1.6).toFixed(2)}s`, bottom: `${10 + (i * 37) % 60}%` }}/>
      ))}
      {([[6, 12, 0.2], [82, 8, 0.9]] as const).map(([l, tp, d]) => <Spark key={l} left={l} top={tp} delay={d}/>)}
    </span>
  );
}

/**
 * One friend under Lite: the blank body, its face and (with fx) the mood's marks, in a wrapper that does the mood's move
 * (lite2d.css, twice per mood change, still on a still device). The wrapper is what moves, so the consumer's own pose on
 * the outer span and liteMotion's moves never fight it. Keyed by mood, so each change plays its move again.
 */
export function LiteFriend2D({ friend, state, win = false, fx = false }: { friend: FriendId; state: FriendState; win?: boolean; fx?: boolean }) {
  const { mood, pose } = liteMood(state, win);
  return (
    <span key={mood} className="lite2d" data-friend={friend} data-mood={mood} onAnimationEnd={event => event.stopPropagation()}>
      <img className="friend-art revised-friend-art" data-friend={friend} data-pose={pose} src={LITE_BODY[friend][pose]} alt="" width={320} height={320} draggable={false}/>
      <LiteFace friend={friend} mood={mood} pose={pose}/>
      {fx && <LiteFx mood={mood}/>}
    </span>
  );
}

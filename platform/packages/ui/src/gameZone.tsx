// C3: fixed scene + persistent bottom dock. Theme art is ours; game rules and copy stay with the caller.
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { prefersCalm, type GsapLike } from './motion';
import desertBgFar from './art/desert-bg-far.webp';
import desertBgMid from './art/desert-bg-mid.webp';
import frostBgFar from './art/frost-bg-far.webp';
import frostBgMid from './art/frost-bg-mid.webp';
import starBgFar from './art/star-bg-far.webp';
import starBgMid from './art/star-bg-mid.webp';
import './gameZone.css';

export interface GameZoneProps {
  children: ReactNode;
  dock: ReactNode;
  theme?: 'desert' | 'frost' | 'star' | 'custom';
  /** A localized landmark/obstacle palette that leaves the course's world and sky intact. */
  obstacle?: 'cave';
  /** A surface pinned to the top of the scene (e.g. a queued program). It shares the fixed scene height, so the game area keeps one size on every lesson. */
  header?: ReactNode;
  background?: ReactNode;
  label: string;
  companion?: ReactNode;
  /** Normalized player position: scene layers respond to moves, never to a polling clock. */
  position?: { x: number; y: number };
  motion?: GsapLike | null;
  /** Shown over the board (e.g. "Stage clear" + Next / Play again). The dock stays mounted and the same size. */
  overlay?: ReactNode;
  /** Whole oasis blooms only after its beds and well are all complete. */
  bloom?: boolean;
  /** Learner paused the living background; drift and twinkle hold still. */
  paused?: boolean;
}
export function GameZone({ children, dock, theme = 'desert', obstacle, header, background, label, companion, position, motion, overlay, bloom, paused }: GameZoneProps) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const zone = root.current;
    if (!zone?.closest('.ck')) return;
    const dockNode = zone.querySelector<HTMLElement>('.kit-gamezone-dock');
    if (!dockNode || typeof ResizeObserver === 'undefined') return;
    // Reserve the real lesson head and dock, including repeat editors; never scroll to make a control fit.
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Convert viewport coordinates back to the initial scroll position, including nested scrolling containers.
        let top = zone.getBoundingClientRect().top;
        for (let ancestor = zone.parentElement; ancestor; ancestor = ancestor.parentElement) {
          top += ancestor.scrollTop;
        }
        const room = Math.max(160, Math.min(900, Math.floor(window.innerHeight - top - dockNode.getBoundingClientRect().height - 18)));
        const value = `${room}px`;
        if (zone.style.getPropertyValue('--ck-scene-room') !== value) zone.style.setProperty('--ck-scene-room', value);
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(dockNode);
    const lesson = zone.closest('.ck');
    const head = lesson?.querySelector('.ck-head');
    if (head) observer.observe(head);
    window.addEventListener('resize', measure);
    measure();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); window.removeEventListener('resize', measure); };
  }, []);
  useEffect(() => {
    const layers = root.current?.querySelectorAll<SVGElement>('[data-depth]');
    if (!layers || !motion) return;
    const calm = prefersCalm() || document.documentElement.getAttribute?.('data-lite') != null;
    layers.forEach(layer => {
      const depth = Number(layer.dataset.depth);
      motion.killTweensOf(layer);
      const vars = { x: calm ? 0 : ((position?.x ?? .5) - .5) * depth, y: calm ? 0 : ((position?.y ?? .5) - .5) * depth / 3 };
      if (calm) motion.set(layer, vars);
      else motion.to(layer, { ...vars, duration: .42, ease: 'power2.out' });
    });
    return () => layers.forEach(layer => motion.killTweensOf(layer));
  }, [motion, position?.x, position?.y]);
  return <div ref={root} className="kit-gamezone" role="region" aria-label={label} data-world={theme} data-obstacle={obstacle} data-bloom={bloom ? '' : undefined} data-paused={paused ? '' : undefined}>
    <div className="kit-gamezone-scene" data-header={header ? '' : undefined}>
      {background ?? <Landscape theme={theme}/>}
      {header && <div className="kit-gamezone-header">{header}</div>}
      <div className="kit-gamezone-board-slot">{children}</div>
      {companion && <div className="kit-gamezone-companion">{companion}</div>}
      {overlay && <div className="kit-gamezone-overlay">{overlay}</div>}
    </div>
    <div className="kit-gamezone-dock">{dock}</div>
  </div>;
}
function Palm({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M0 0 Q-10 -42 4 -83" className="gz-trunk" fill="none" strokeWidth="11"/>
    <path d="M4 -82 Q-38 -113 -62 -68 Q-25 -86 4 -82 M4 -82 Q39 -114 66 -69 Q28 -85 4 -82 M4 -82 Q-4 -126 -34 -116 Q-6 -97 4 -82 M4 -82 Q25 -127 47 -109 Q22 -96 4 -82" className="gz-leaves"/>
  </g>;
}
function Landscape({ theme }: { theme: NonNullable<GameZoneProps['theme']> }) {
  const plates = theme === 'desert' ? [desertBgFar, desertBgMid]
    : theme === 'frost' ? [frostBgFar, frostBgMid]
      : theme === 'star' ? [starBgFar, starBgMid] : undefined;
  if (plates) return <svg className="kit-gamezone-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <rect width="1000" height="600" className="gz-sky" />
    {/* Far layer: full landscape scene (depth 10) */}
    <g data-depth="10"><g className="gz-plate gz-plate-far"><image href={plates[0]} x="-40" y="-20" width="1080" height="640" preserveAspectRatio="xMidYMid slice" /></g></g>
    {/* The Dragon Tower night keeps its own twinkling stars over the painted plates. */}
    {theme === 'star' && <g data-depth="16">{Array.from({ length: 26 }, (_, i) => <circle key={i} cx={(i * 137 + 31) % 1000} cy={(i * 71 + 25) % 260} r={i % 3 + 1} className="gz-star" style={{ animationDelay: `${(i % 7) * 0.6}s` }} />)}</g>}
    {/* Mid layer: foreground terrain with transparent alpha above the horizon, seamlessly overlaying the far layer (depth 28) */}
    <g data-depth="28"><g className="gz-plate gz-plate-mid">{theme === 'star'
      ? <image href={plates[1]} x="-40" y="140" width="1080" height="480" preserveAspectRatio="xMidYMax slice" />
      : <image href={plates[1]} x="-40" y="-20" width="1080" height="640" preserveAspectRatio="xMidYMid slice" />}</g></g>
  </svg>;
  return <svg className="kit-gamezone-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <rect width="1000" height="600" className="gz-sky"/>
    <g data-depth="10">
      <circle cx="790" cy="110" r="67" className="gz-sun"/>
      {theme === 'star' && Array.from({ length: 24 }, (_, i) => <circle key={i} cx={(i * 137 + 31) % 1000} cy={(i * 71 + 25) % 280} r={i % 3 + 1} className="gz-star"/>)}
      <path d="M55 126 q18 -25 42 -11 q6 -22 32 -15 q24 2 27 20 q27 -2 36 16 H55 Z M430 80 q12 -24 32 -15 q9 -21 31 -11 q18 -2 27 20 q28 0 30 15 H430 Z" className="gz-cloud"/>
    </g>
    <g data-depth="18">
      <path d="M-40 330 Q130 170 315 307 T670 275 T1040 310 V650 H-40Z" className="gz-far"/>
      {theme === 'custom'
        ? <path d="M0 290 L42 220 72 290 140 184 192 290 250 232 305 290 392 158 455 290 525 212 604 290 690 168 745 290 808 206 866 290 932 174 1000 285 V650 H0Z" className="gz-tower"/>
        : <><path d="M650 280 V190 h18 v-24 h20 v24 h22 v-24 h20 v24 h18 v90 M666 190 v-55 h14 v-18 h13 v18 h13 v55" className="gz-tower"/><path d="M680 282 v-37 a13 13 0 0 1 26 0 v37" className="gz-door"/></>}
      {theme === 'custom' && <path d="M42 0 L70 104 92 0 M240 0 L267 140 293 0 M505 0 L532 96 555 0 M780 0 L808 132 834 0" className="gz-tower"/>}
      {theme === 'frost' && <path d="M-20 290 L135 98 280 290 500 130 730 320 870 100 1040 325 V600 H-20Z" className="gz-peaks"/>}
    </g>
    <g data-depth="28">
      <path d="M-40 400 Q205 290 420 386 T800 363 T1040 386 V650 H-40Z" className="gz-mid"/>
      <path d="M-20 510 Q175 455 360 492 T760 456 T1020 480 V630 H-20Z" className="gz-near"/>
      <path d="M50 500 q120 -60 210 -31 M704 496 q95 -40 234 -22 M70 529 q118 -18 192 -14" className="gz-contour" fill="none" strokeWidth="3"/>
      <Palm x={81} y={397} size={1.05}/><Palm x={130} y={410} size={.7}/><Palm x={933} y={385} size={1.2}/>
      <path d="M0 480 q20 -29 50 -14 l17 32 -51 13 Z M900 555 q21 -40 53 -25 l32 30 -65 15 Z" className="gz-rock"/>
      <path d="M162 490 l7 -40 h19 l7 40 Z M166 455 h26" className="gz-tower"/>
      <path d="M173 458 h12 v21 h-12Z" className="gz-lantern"/>
      {Array.from({ length: 16 }, (_, i) => <ellipse key={i} cx={(i * 191 + 45) % 1000} cy={420 + (i * 29) % 170} rx={3 + i % 4} ry="2" className="gz-pebble"/>)}
    </g>
  </svg>;
}

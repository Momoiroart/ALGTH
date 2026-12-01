// Grid game kit (Coding Knight, Owner 20 Nov 11:24): GridBoard (the tiles and the knight on them), MoveDock (the arrow and
// lightning buttons) and TaskTrail (the level's tasks as a trail of stops). Presentation only: the rules, the words and
// the pictures come in as props, so the kit holds no lesson data. Tokens only; calm branch in grid.css.
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import './grid.css';

export interface GridCell {
  kind: 'sand' | 'lantern' | 'rock' | 'gap' | 'flag' | 'bed' | 'crab' | 'pit' | 'crate' | 'guardian' | 'rubble' | 'key' | 'lock';
  /** Optional decorative artwork for a lesson-specific tile. */
  marker?: ReactNode;
  /** Stone-guardian state is explicit for visuals and assistive tooling: intact blocks, rubble is walkable. */
  guardianState?: 'intact' | 'rubble';
  /** Level 3: a crab the torch has scared away (it scuttles off; the tile is open). */
  scared?: boolean;
  /** A lantern that is lit. */
  lit?: boolean;
  /** A path tile that has just appeared (a lit lantern showed it): it glows once. */
  fresh?: boolean;
  /** Level 2: Seed bed variant (palm, flower, or well). */
  bedKind?: 'palm' | 'flower' | 'well';
  /** Level 2: Whether this seed bed has sprouted/bloomed/filled. */
  planted?: boolean;
  /** Transient visual growth beat: seed → sprout → final plant. */
  growth?: 'seed' | 'sprout' | 'grown';
}
export interface GridEffect { kind: 'seed' | 'water' | 'torch' | 'pit'; at: { x: number; y: number }; beat: number }
export interface GridBoardProps {
  /** One-shot effect tied to the acted-on tile, not the middle of the scene. */
  effect?: GridEffect;
  /** Rows of cells, top first. */
  cells: GridCell[][];
  /** Where the knight stands (column, row). */
  at: { x: number; y: number };
  /** The knight (e.g., Pong's sprite), drawn on its tile; it slides between tiles. */
  knight: ReactNode;
  /** Pictures for the tiles that have one. */
  art: {
    lantern?: string; flag?: string; rock?: string;
    palm?: string; flower?: string; well?: string; seed?: string;
    crab?: string; pit?: string; crate?: string; guardian?: string; rubble?: string; key?: string; lock?: string;
  };
  /** The board's name and a one-line reading for a screen reader. */
  label: string;
  reading: string;
  /** 'bump' shakes the knight's tile edge once; 'win' glows the flag. Change beat to replay it. */
  mood?: 'bump' | 'win';
  beat?: number;
  /** Extra marks drawn on the grid (a hold preview's footprints). Position them with gridColumn/gridRow. */
  marks?: ReactNode;
}

export function GridBoard({ cells, at, knight, art, label, reading, mood, beat, effect, marks }: GridBoardProps) {
  const height = cells.length; const width = cells[0]?.length ?? 0;
  return <div className="kit-grid-room"><div className="kit-grid" role="img" aria-label={`${label}. ${reading}`} data-mood={mood}
    style={{ '--cols': width, '--rows': height } as CSSProperties}>
    <div className="kit-grid-tiles" aria-hidden="true">
      {cells.flatMap((row, y) => row.map((cell, x) => <span key={`${x}-${y}`} className="kit-grid-tile" data-kind={cell.kind}
        data-lit={cell.lit ? '' : undefined} data-fresh={cell.fresh ? '' : undefined}
        data-scared={cell.scared ? '' : undefined} data-bed={cell.bedKind} data-planted={cell.planted ? '' : undefined} data-growth={cell.growth}
        data-guardian-state={cell.guardianState}>
        {cell.kind === 'lantern' && art.lantern && <img src={art.lantern} alt="" draggable={false} />}
        {cell.marker}
        {cell.kind === 'flag' && art.flag && <img src={art.flag} alt="" draggable={false} />}
        {cell.kind === 'rock' && art.rock && <img src={art.rock} alt="" draggable={false} />}
        {cell.fresh && <span className="kit-grid-bridge-mark" aria-hidden="true">
          <span className="kit-grid-bridge-support" />
          <span className="kit-grid-bridge-planks"><span className="kit-grid-bridge-plank" /><span className="kit-grid-bridge-plank" /><span className="kit-grid-bridge-plank" /></span>
          <span className="kit-grid-bridge-support" />
        </span>}
        {cell.kind === 'bed' && (!cell.planted || cell.growth === 'sprout') && art.seed && <img className={cell.growth === 'sprout' ? 'kit-bed-sprout' : undefined} src={art.seed} alt="" draggable={false} />}
        {cell.kind === 'bed' && cell.planted && cell.growth !== 'sprout' && cell.bedKind === 'palm' && art.palm && <img src={art.palm} alt="" draggable={false} />}
        {cell.kind === 'bed' && cell.planted && cell.growth !== 'sprout' && cell.bedKind === 'flower' && art.flower && <img src={art.flower} alt="" draggable={false} />}
        {cell.kind === 'bed' && cell.planted && cell.growth !== 'sprout' && cell.bedKind === 'well' && art.well && <img src={art.well} alt="" draggable={false} />}
        {cell.kind === 'crab' && !cell.marker && art.crab && <img src={art.crab} alt="" draggable={false} />}
        {cell.kind === 'pit' && art.pit && <img src={art.pit} alt="" draggable={false} />}
        {cell.kind === 'crate' && art.crate && <img src={art.crate} alt="" draggable={false} />}
        {cell.kind === 'key' && art.key && <img src={art.key} alt="" draggable={false} />}
        {cell.kind === 'lock' && art.lock && <img src={art.lock} alt="" draggable={false} />}
        {cell.kind === 'guardian' && art.guardian && <img src={art.guardian} alt="" draggable={false} />}
        {cell.kind === 'guardian' && !art.guardian && <svg className="kit-guardian-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <path className="kit-guardian-stone" d="M18 78 15 40 25 31 23 19 38 24 49 14 60 24 77 19 75 33 85 41 81 78 70 87 30 87Z" />
          <path className="kit-guardian-face" d="M31 45 43 43 42 54 31 55ZM57 43 69 45 69 55 58 54Z" />
          <path className="kit-guardian-mouth" d="M38 67 48 61 53 61 63 67 59 72 42 72Z" />
          <path className="kit-guardian-crack" d="m50 25-5 14 8 5-7 14 8 5-5 15" />
        </svg>}
        {cell.kind === 'rubble' && <svg className="kit-rubble-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <path className="kit-rubble-stone" d="m12 75 8-17 17-3 9 10-5 18-21 3ZM40 78l8-22 17-8 15 10 5 23-24 6ZM28 52l8-17 13-7 10 14-6 12-16 4ZM63 45l5-18 14 6 6 17-10 9Z" />
          <path className="kit-rubble-crack" d="m36 39-5 9 8 4m24 4 7 8-5 8" />
        </svg>}
        {cell.kind === 'bed' && cell.planted && (cell.bedKind === 'palm' ? art.palm : cell.bedKind === 'flower' ? art.flower : art.well) && <span className="kit-grid-growth-overlay" data-growing={cell.growth && cell.growth !== 'grown' ? '' : undefined} aria-hidden="true"><img src={cell.bedKind === 'palm' ? art.palm : cell.bedKind === 'flower' ? art.flower : art.well} alt="" draggable={false}/></span>}
      </span>))}
    </div>
    {effect && <span key={`effect-${effect.beat}`} className="kit-grid-effect" data-effect={effect.kind}
      data-effect-x={effect.at.x} data-effect-y={effect.at.y} aria-hidden="true"
      style={{ '--x': effect.at.x, '--y': effect.at.y } as CSSProperties} />}
    {marks}
    <span key={mood === 'bump' ? `bump-${beat}` : 'knight'} className="kit-grid-knight" aria-hidden="true"
      data-mood={mood} style={{ '--x': at.x, '--y': at.y } as CSSProperties}>{knight}</span>
  </div></div>;
}

export interface ProgramStep { id: string; label: string; key: string; icon?: ReactNode }
export interface ProgramStripProps {
  steps: readonly ProgramStep[];
  active?: number;
  failed?: number;
  playing?: boolean;
  label: string;
  playLabel: string;
  clearLabel: string;
  onPlay: () => void;
  onClear: () => void;
  onRemove: (index: number) => void;
  /** false: the strip shows only the queue, and the lesson puts ProgramControls in its bottom dock (fix pass 14). */
  controls?: boolean;
}
export interface ProgramControlsProps { count: number; playing?: boolean; playLabel: string; clearLabel: string; onPlay: () => void; onClear: () => void }
/** Play / Clear for a queued program; in a lesson they sit in the game area's bottom button panel. */
export function ProgramControls({ count, playing = false, playLabel, clearLabel, onPlay, onClear }: ProgramControlsProps) {
  return <div className="kit-program-controls">
    <button type="button" className="kit-program-play" aria-label={playLabel} disabled={!count || playing} onClick={onPlay}>{playLabel}</button>
    <button type="button" className="kit-program-clear" aria-label={clearLabel} disabled={!count || playing} onClick={onClear}>{clearLabel}</button>
  </div>;
}
/** A visible queued program; execution state is controlled by the lesson player. */
export function ProgramStrip({ steps, active = -1, failed = -1, playing = false, label, playLabel, clearLabel, onPlay, onClear, onRemove, controls = true }: ProgramStripProps) {
  return <section className="kit-program" aria-label={label} data-controls={controls ? undefined : 'dock'}>
    <ol className="kit-program-strip" aria-label={label}>
      {steps.map((step, index) => <li key={step.id} data-step={failed === index ? 'wrong' : active === index ? 'active' : playing && index < active ? 'done' : 'queued'}>
        {step.icon && <span className="kit-program-action-icon" aria-hidden="true">{step.icon}</span>}
        <span>{step.label}</span>
        {!playing && <button type="button" aria-label={`${clearLabel} ${index + 1}`} onClick={() => onRemove(index)}>×</button>}
      </li>)}
      {steps.length === 0 && <li data-step="empty">{label}</li>}
    </ol>
    {controls && <ProgramControls count={steps.length} playing={playing} playLabel={playLabel} clearLabel={clearLabel} onPlay={onPlay} onClear={onClear} />}
  </section>;
}

export type MoveKey = 'left' | 'right' | 'up' | 'down' | 'light' | 'plant' | 'torch' | 'push' | 'sword';
export interface MoveDockProps {
  /** Each button's name (read out and shown as its tooltip) and icon. */
  keys: Partial<Record<MoveKey, { name: string; icon: ReactNode }>>;
  onTap: (key: MoveKey) => void;
  disabled?: boolean;
  /** The buttons to show, in the dock's order (a stage that gives only some). All by default. */
  show?: readonly MoveKey[];
  /** Press and hold: the lesson counts up while the pointer stays down and commits on release. A click still taps once. */
  onHoldStart?: (key: MoveKey) => void;
  onHoldEnd?: (key: MoveKey) => void;
  /** True when the hold that just ended committed a repeat, so the trailing click must not queue again. */
  holdCommitted?: () => boolean;
}
/** ← → ↑ ↓ and action buttons. */
export function MoveDock({ keys, onTap, disabled, show, onHoldStart, onHoldEnd, holdCommitted }: MoveDockProps) {
  const order = (['left', 'up', 'down', 'right', 'light', 'plant', 'torch', 'push', 'sword'] as MoveKey[]).filter((k) => keys[k] && (!show || show.includes(k)));
  return <div className="kit-move-dock" role="group">
    {order.map((k) => {
      const item = keys[k];
      if (!item) return null;
      // Space never presses a focused dock key again (AppSheet ac909c8d, 9c8f9119, bdb86478): the browser would click the
      // focused arrow on Space and walk the Knight. The game's own key handler gives Space the stage action instead;
      // Enter and a click still press the key.
      return <button key={k} type="button" className="kit-move-key" data-key={k} aria-label={item.name} title={item.name}
        disabled={disabled} onClick={() => { if (holdCommitted?.()) return; onTap(k); }} onKeyUp={(event) => { if (event.key === ' ') event.preventDefault(); }}
        onPointerDown={onHoldStart ? () => onHoldStart(k) : undefined} onPointerUp={onHoldEnd ? () => onHoldEnd(k) : undefined} onPointerLeave={onHoldEnd ? () => onHoldEnd(k) : undefined} onPointerCancel={onHoldEnd ? () => onHoldEnd(k) : undefined}>{item.icon}{(k === 'light' || k === 'plant' || k === 'torch' || k === 'push' || k === 'sword') && <span className="kit-move-action-word">{item.name}</span>}</button>;
    })}
  </div>;
}

export interface TrailStop { id: string; label: string; state: 'done' | 'now' | 'open' | 'ahead'; stars?: number }
export interface TaskTrailProps {
  stops: TrailStop[];
  /** The trail's name for a screen reader (e.g., "Level 1 tasks"). */
  label: string;
  /** Name of a stop's state and stars, for its button. */
  stateName: (stop: TrailStop) => string;
  overflowHint?: string;
  previousLabel?: string;
  nextLabel?: string;
  onPick: (id: string) => void;
}
/** The level's tasks as a trail: completed stops show their stars, the current one is ringed, and future stops stay locked. */
export function TaskTrail({ stops, label, stateName, overflowHint, previousLabel, nextLabel, onPick }: TaskTrailProps) {
  const navRef = useRef<HTMLElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [canScrollBackward, setCanScrollBackward] = useState(false);
  const [canScrollForward, setCanScrollForward] = useState(false);
  const now = stops.findIndex((stop) => stop.state === 'now');
  useEffect(() => {
    const nav = navRef.current; if (!nav) return;
    const measure = () => {
      const hasOverflow = nav.scrollWidth > nav.clientWidth;
      setOverflow(hasOverflow);
      setCanScrollBackward(nav.scrollLeft > 0);
      setCanScrollForward(nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [stops.length]);
  useEffect(() => {
    const nav = navRef.current; const stop = nav?.querySelector<HTMLElement>('[aria-current=step]');
    if (!nav || !stop || nav.scrollWidth <= nav.clientWidth) return;
    if (now === 0) { nav.scrollLeft = 0; return; }
    nav.scrollLeft = stop.offsetLeft - (nav.clientWidth - stop.offsetWidth) / 2;
  }, [now]);
  const scrollByPage = (direction: -1 | 1) => {
    const nav = navRef.current; if (!nav) return;
    const reduceMotion = typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const maxScroll = Math.max(0, nav.scrollWidth - nav.clientWidth);
    const target = Math.max(0, Math.min(maxScroll, nav.scrollLeft + direction * Math.max(48, nav.clientWidth * .75)));
    nav.scrollLeft = target;
    if (!reduceMotion && typeof nav.scrollTo === 'function') nav.scrollTo({ left: target, behavior: 'smooth' });
    setCanScrollBackward(target > 0);
    setCanScrollForward(target < maxScroll);
    requestAnimationFrame(() => {
      if (!navRef.current) return;
      const current = navRef.current; setCanScrollBackward(current.scrollLeft > 0); setCanScrollForward(current.scrollLeft + current.clientWidth < current.scrollWidth - 1);
    });
  };
  return <div className="kit-trail-shell" data-overflow={overflow ? '' : undefined}>
    {overflow && previousLabel && <button type="button" className="kit-trail-nav kit-trail-previous" aria-label={previousLabel} disabled={!canScrollBackward} onClick={() => scrollByPage(-1)}>‹</button>}
    <nav ref={navRef} className="kit-trail" aria-label={label} data-overflow={overflow ? '' : undefined} onScroll={() => {
      const nav = navRef.current; if (!nav) return;
      setCanScrollBackward(nav.scrollLeft > 0); setCanScrollForward(nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1);
    }}>
      <ol>{stops.map((stop, i) => <li key={stop.id} data-state={stop.state}>
        {i > 0 && <span className="kit-trail-path" aria-hidden="true" />}
        <button type="button" className="kit-trail-stop" aria-current={stop.state === 'now' ? 'step' : undefined} aria-label={`${stop.label}, ${stateName(stop)}`} disabled={stop.state === 'ahead'} onClick={() => onPick(stop.id)}>
          <span className="kit-trail-num">{stop.label}</span>{stop.state === 'done' && <span className="kit-trail-stars" aria-hidden="true">{'★'.repeat(stop.stars ?? 0)}{'☆'.repeat(3 - (stop.stars ?? 0))}</span>}
        </button>
      </li>)}</ol>
      {overflow && overflowHint && <span className="kit-trail-overflow-hint" aria-hidden="true">{overflowHint}</span>}
    </nav>
    {overflow && nextLabel && <button type="button" className="kit-trail-nav kit-trail-next" aria-label={nextLabel} disabled={!canScrollForward} onClick={() => scrollByPage(1)}>›</button>}
  </div>;
}

// Grid game kit (Coding Knight, Owner 20 Nov 11:24): GridBoard (the tiles and the knight on them), MoveDock (the arrow and
// lightning buttons) and TaskTrail (the level's tasks as a trail of stops). Presentation only: the rules, the words and
// the pictures come in as props, so the kit holds no lesson data. Tokens only; calm branch in grid.css.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { isDrag, overTarget } from './dockDrag';
import type { DockDragState, DragPoint } from './dockDrag';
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
  /** Concealed route cell; never a playable tile or an objective marker. */
  fog?: boolean;
  /** Ground that has greened after a planting action. */
  grass?: boolean;
  /** Render the bed's plant once, on the tile rather than above it. */
  groundedPlant?: boolean;
  /** Level 2: Seed bed variant (palm, flower, or well). */
  bedKind?: 'palm' | 'flower' | 'well';
  /** Level 2: Whether this seed bed has sprouted/bloomed/filled. */
  planted?: boolean;
  /** Authored picture for this exact bed state, replacing the default seed/growth art. */
  bedArt?: string;
  /** Authored ground picture and clockwise quarter turns from its north-facing art. */
  groundArt?: { src: string; quarter: number };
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
        data-lit={cell.lit ? '' : undefined} data-fresh={cell.fresh ? '' : undefined} data-fog={cell.fog ? '' : undefined}
        data-grass={cell.grass ? '' : undefined} data-grounded-plant={cell.groundedPlant ? '' : undefined}
        data-scared={cell.scared ? '' : undefined} data-bed={cell.bedKind} data-planted={cell.planted ? '' : undefined} data-growth={cell.growth}
        data-guardian-state={cell.guardianState}>
        {cell.groundArt && <img className="kit-ground-art" src={cell.groundArt.src} alt="" draggable={false}
          style={cell.groundArt.quarter ? { transform: `rotate(${cell.groundArt.quarter * 90}deg)` } : undefined} />}
        {cell.kind === 'lantern' && art.lantern && <img src={art.lantern} alt="" draggable={false} />}
        {cell.marker}
        {cell.kind === 'flag' && art.flag && <img src={art.flag} alt="" draggable={false} />}
        {cell.kind === 'rock' && art.rock && <img src={art.rock} alt="" draggable={false} />}
        {cell.fresh && <span className="kit-grid-bridge-mark" aria-hidden="true">
          <span className="kit-grid-bridge-support" />
          <span className="kit-grid-bridge-planks"><span className="kit-grid-bridge-plank" /><span className="kit-grid-bridge-plank" /><span className="kit-grid-bridge-plank" /></span>
          <span className="kit-grid-bridge-support" />
        </span>}
        {cell.kind === 'bed' && cell.bedArt && <img className={cell.growth === 'sprout' ? 'kit-bed-sprout' : undefined} src={cell.bedArt} alt="" draggable={false} />}
        {cell.kind === 'bed' && !cell.bedArt && (!cell.planted || cell.growth === 'sprout') && art.seed && <img className={cell.growth === 'sprout' ? 'kit-bed-sprout' : undefined} src={art.seed} alt="" draggable={false} />}
        {cell.kind === 'bed' && cell.planted && !cell.groundedPlant && cell.growth !== 'sprout' && cell.bedKind === 'palm' && art.palm && <img src={art.palm} alt="" draggable={false} />}
        {cell.kind === 'bed' && cell.planted && !cell.groundedPlant && cell.growth !== 'sprout' && cell.bedKind === 'flower' && art.flower && <img src={art.flower} alt="" draggable={false} />}
        {cell.kind === 'bed' && cell.planted && !cell.groundedPlant && cell.growth !== 'sprout' && cell.bedKind === 'well' && art.well && <img src={art.well} alt="" draggable={false} />}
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
        {cell.kind === 'bed' && !cell.bedArt && cell.planted && (cell.bedKind === 'palm' ? art.palm : cell.bedKind === 'flower' ? art.flower : art.well) && <span className="kit-grid-growth-overlay" data-growing={cell.growth && cell.growth !== 'grown' ? '' : undefined} aria-hidden="true"><img src={cell.bedKind === 'palm' ? art.palm : cell.bedKind === 'flower' ? art.flower : art.well} alt="" draggable={false}/></span>}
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

export interface ProgramStep { id: string; label: string; key: string; icon?: ReactNode; editor?: ReactNode }

/** Insertion slot in the horizontal program strip; use the visible block midpoints. */
export function programSlot(strip: Element, point: DragPoint): number {
  const blocks = [...strip.querySelectorAll('.kit-program-strip > li:not([data-step=empty])')];
  const slot = blocks.findIndex(block => {
    const box = block.getBoundingClientRect();
    return point.x < (box.left + box.right) / 2;
  });
  return slot < 0 ? blocks.length : slot;
}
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
  /** A dock key is being dragged ('ready') or is over the strip ('over'): the strip shows where it will land. */
  drop?: 'ready' | 'over';
  /** Said politely to a screen reader (e.g. what a drop just queued); the caller's localized words.
   *  To say the same words twice, the caller sets '' first and the words a moment later (a live region reads changes only). */
  announce?: string;
  insertion?: number;
  locked?: boolean;
  reorder?: { move: (from: number, to: number) => void; earlier: (position: number) => string; later: (position: number) => string };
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
export function ProgramStrip({ steps, active = -1, failed = -1, playing = false, label, playLabel, clearLabel, onPlay, onClear, onRemove, controls = true, drop, announce, insertion, locked, reorder }: ProgramStripProps) {
  const strip = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const press = useRef<{ id: number; from: number; start: DragPoint; handle: HTMLElement; point?: DragPoint } | null>(null);
  const frame = useRef<number | null>(null);
  const [slot, setSlot] = useState<number>();
  const stopScroll = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }, []);
  const release = useCallback(() => {
    stopScroll();
    const previous = press.current;
    press.current = null;
    if (previous?.handle.hasPointerCapture?.(previous.id)) previous.handle.releasePointerCapture(previous.id);
  }, [stopScroll]);
  const cancel = useCallback(() => { release(); setSlot(undefined); }, [release]);
  const canReorder = !!reorder && !playing && !locked;
  useEffect(() => { if (!canReorder) cancel(); }, [canReorder, cancel]);
  useEffect(() => release, [release]);
  const edgeDirection = (point: DragPoint, scroller: HTMLOListElement) => {
    if (!overTarget(point, scroller)) return 0;
    const box = scroller.getBoundingClientRect();
    const edge = Math.min(32, (box.right - box.left) / 4);
    if (point.x < box.left + edge && scroller.scrollLeft > 0) return -1;
    if (point.x > box.right - edge && scroller.scrollLeft < scroller.scrollWidth - scroller.clientWidth - .5) return 1;
    return 0;
  };
  const scrollAtEdge = (time: number, previous: number) => {
    frame.current = null;
    const point = press.current?.point, scroller = list.current;
    if (!point || !scroller || !strip.current) return;
    const direction = edgeDirection(point, scroller);
    if (!direction) return;
    const delta = direction * Math.min(32, Math.max(1, time - previous)) * .65;
    scroller.scrollLeft = Math.max(0, Math.min(scroller.scrollWidth - scroller.clientWidth, scroller.scrollLeft + delta));
    setSlot(programSlot(strip.current, point));
    if (edgeDirection(point, scroller)) frame.current = requestAnimationFrame(next => scrollAtEdge(next, time));
  };
  useEffect(() => {
    if (!reorder) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !press.current) return;
      event.preventDefault();
      cancel();
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [Boolean(reorder), cancel]);
  const marker = slot ?? insertion;
  return <section ref={strip} className="kit-program" aria-label={label} data-controls={controls ? undefined : 'dock'} data-drop={drop}>
    <p className="kit-program-live" aria-live="polite" aria-atomic="true">{announce ?? ''}</p>
    <ol ref={list} className="kit-program-strip" aria-label={label}>
      {steps.map((step, index) => <li key={step.id} data-step={failed === index ? 'wrong' : active === index ? 'active' : playing && index < active ? 'done' : 'queued'} data-editable={reorder && !playing && !locked ? '' : undefined} data-insert={marker === index ? 'before' : index === steps.length - 1 && marker === steps.length ? 'after' : undefined}>
        {reorder && !playing && !locked && <span data-program-drag aria-hidden="true"
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0 || press.current) return;
            press.current = { id: event.pointerId, from: index, start: { x: event.clientX, y: event.clientY }, handle: event.currentTarget };
            event.currentTarget.setPointerCapture?.(event.pointerId);
          }} onPointerMove={event => {
            const p = press.current, point = { x: event.clientX, y: event.clientY };
            if (!p || p.id !== event.pointerId || !strip.current) return;
            if (!p.point && !isDrag(p.start, point)) return;
            p.point = point;
            setSlot(overTarget(point, strip.current) ? programSlot(strip.current, point) : undefined);
            if (list.current && edgeDirection(point, list.current)) {
              if (frame.current === null) {
                const now = performance.now();
                frame.current = requestAnimationFrame(next => scrollAtEdge(next, now));
              }
            } else stopScroll();
          }} onPointerUp={event => {
            const p = press.current, point = { x: event.clientX, y: event.clientY };
            if (!p || p.id !== event.pointerId) return;
            cancel();
            if (strip.current && isDrag(p.start, point) && overTarget(point, strip.current)) {
              const end = programSlot(strip.current, point);
              reorder.move(p.from, end > p.from ? end - 1 : end);
            }
          }} onPointerCancel={event => { if (press.current?.id === event.pointerId) cancel(); }} onLostPointerCapture={event => { if (press.current?.id === event.pointerId) cancel(); }}>⠿</span>}
        <span className="kit-program-step-label">{step.icon && <span className="kit-program-action-icon" aria-hidden="true">{step.icon}</span>}<span>{step.label}</span></span>
        {step.editor}
        {!playing && !locked && <>
          {reorder && <>
            <button type="button" aria-label={reorder.earlier(index + 1)} aria-disabled={index === 0} data-program-boundary={index === 0 ? '' : undefined} onClick={event => { if (index > 0) { event.currentTarget.focus(); reorder.move(index, index - 1); } }}>←</button>
            <button type="button" aria-label={reorder.later(index + 1)} aria-disabled={index === steps.length - 1} data-program-boundary={index === steps.length - 1 ? '' : undefined} onClick={event => { if (index + 1 < steps.length) { event.currentTarget.focus(); reorder.move(index, index + 1); } }}>→</button>
          </>}
          <button type="button" aria-label={`${clearLabel} ${index + 1}`} onClick={() => onRemove(index)}>×</button>
        </>}
      </li>)}
      {steps.length === 0 && <li data-step="empty">{label}</li>}
    </ol>
    {controls && <ProgramControls count={steps.length} playing={playing} playLabel={playLabel} clearLabel={clearLabel} onPlay={onPlay} onClear={onClear} />}
  </section>;
}

export type MoveKey = 'left' | 'right' | 'up' | 'down' | 'light' | 'plant' | 'torch' | 'push' | 'sword';
/** Drag a dock key onto the lesson's drop target (its program strip, or its board). The buttons stay the keyboard path. */
export interface MoveDockDrop {
  /** The element a key can be dropped on; measured at every move, so it may change size or scroll. */
  target: () => Element | null;
  /** A key dropped on the target. Called once per drag. */
  onDrop: (key: MoveKey) => void;
  /** Optional positioned drop for targets that distinguish insertion slots. */
  onDropAt?: (key: MoveKey, point: DragPoint) => void;
  onDragPoint?: (point: DragPoint | null) => void;
  /** A drag started or entered/left the target; null when it ends (dropped or cancelled). */
  onDragChange?: (drag: DockDragState<MoveKey> | null) => void;
}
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
  /** A hold that turned into a drag: stop counting and drop the preview, committing nothing. */
  onHoldCancel?: (key: MoveKey) => void;
  /** True when the hold that just ended committed a repeat, so the trailing click must not queue again. */
  holdCommitted?: () => boolean;
  /** Drag and drop (Pointer Events: mouse, pen and touch). Without it the dock is buttons only, as before. */
  drop?: MoveDockDrop;
}
interface DockPress { key: MoveKey; id: number; start: DragPoint; dragging: boolean; reported?: boolean; el: HTMLElement }
/** A lesson can give every MoveDock inside it a drop target without touching the dock's own props (the `drop` prop wins). */
export const MoveDockDropContext = createContext<MoveDockDrop | undefined>(undefined);
/** ← → ↑ ↓ and action buttons. */
export function MoveDock({ keys, onTap, disabled, show, onHoldStart, onHoldEnd, onHoldCancel, holdCommitted, drop: dropProp }: MoveDockProps) {
  const dropContext = useContext(MoveDockDropContext);
  const drop = dropProp ?? dropContext;
  const order = (['left', 'up', 'down', 'right', 'light', 'plant', 'torch', 'push', 'sword'] as MoveKey[]).filter((k) => keys[k] && (!show || show.includes(k)));
  const press = useRef<DockPress | null>(null);
  /** The key whose hold is live, so a hold ends (or cancels) once, however many pointer events follow. */
  const holdLive = useRef<MoveKey | null>(null);
  /** Set when a drag happened, so the click a browser sends after pointerup taps nothing. */
  const swallowClick = useRef(false);
  const [drag, setDrag] = useState<{ key: MoveKey; x: number; y: number; over: boolean } | null>(null);
  const dropRef = useRef(drop); dropRef.current = drop;
  const endHold = (k: MoveKey) => { if (holdLive.current === null) return; holdLive.current = null; onHoldEnd?.(k); };
  const finish = (dropAt?: DragPoint) => {
    const p = press.current; press.current = null;
    if (!p) return;
    try { if (p.el.hasPointerCapture?.(p.id)) p.el.releasePointerCapture(p.id); } catch { /* already released */ }
    if (!p.dragging) return;
    const target = dropRef.current;
    setDrag(null); target?.onDragChange?.(null); target?.onDragPoint?.(null);
    if (dropAt && target && overTarget(dropAt, target.target())) {
      if (target.onDropAt) target.onDropAt(p.key, dropAt);
      else target.onDrop(p.key);
    }
  };
  const finishRef = useRef(finish); finishRef.current = finish;
  // Escape, a disabled dock (a win) or leaving the page cancels a live drag; nothing is queued.
  useEffect(() => {
    if (!drag) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') finishRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drag !== null]);
  useEffect(() => { if (disabled) finishRef.current(); }, [disabled]);
  useEffect(() => () => finishRef.current(), []);
  const dragItem = drag ? keys[drag.key] : undefined;
  return <div className="kit-move-dock" role="group" data-drag={drop ? '' : undefined}>
    {order.map((k) => {
      const item = keys[k];
      if (!item) return null;
      // Space never presses a focused dock key again (AppSheet ac909c8d, 9c8f9119, bdb86478): the browser would click the
      // focused arrow on Space and walk the Knight. The game's own key handler gives Space the stage action instead;
      // Enter and a click still press the key.
      return <button key={k} type="button" className="kit-move-key" data-key={k} aria-label={item.name} title={item.name}
        data-dragging={drag?.key === k ? '' : undefined}
        disabled={disabled}
        onClick={(event) => {
          // A pointer click after a drag is the drag's own release; a keyboard click (detail 0) always taps.
          if (swallowClick.current && event.detail !== 0) { swallowClick.current = false; return; }
          if (holdCommitted?.()) return; onTap(k);
        }}
        onKeyUp={(event) => { if (event.key === ' ') event.preventDefault(); }}
        onPointerDown={(event) => {
          if (event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0)) return;
          swallowClick.current = false;
          if (drop) {
            press.current = { key: k, id: event.pointerId, start: { x: event.clientX, y: event.clientY }, dragging: false, el: event.currentTarget };
            try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* the pointer is already gone */ }
          }
          if (onHoldStart) { holdLive.current = k; onHoldStart(k); }
        }}
        onPointerMove={(event) => {
          const p = press.current; if (!p || p.id !== event.pointerId) return;
          const point = { x: event.clientX, y: event.clientY };
          if (!p.dragging) {
            if (!isDrag(p.start, point)) return;
            p.dragging = true; swallowClick.current = true;
            if (holdLive.current !== null) { holdLive.current = null; onHoldCancel?.(p.key); }
          }
          event.preventDefault();
          const over = overTarget(point, dropRef.current?.target());
          if (p.reported !== over) { p.reported = over; dropRef.current?.onDragChange?.({ key: p.key, over }); }
          dropRef.current?.onDragPoint?.(over ? point : null);
          setDrag({ key: p.key, x: point.x, y: point.y, over });
        }}
        onPointerUp={(event) => {
          const p = press.current;
          if (p && p.id === event.pointerId && p.dragging) { finish({ x: event.clientX, y: event.clientY }); return; }
          if (p && p.id === event.pointerId) finish();
          endHold(k);
        }}
        onPointerCancel={(event) => {
          if (press.current && press.current.id !== event.pointerId) return;
          finish();
          if (holdLive.current === k) { holdLive.current = null; onHoldCancel?.(k); }
        }}
        onLostPointerCapture={() => { if (press.current?.dragging) finish(); }}
        onPointerLeave={() => { if (press.current?.dragging) return; endHold(k); }}>{item.icon}{(k === 'light' || k === 'plant' || k === 'torch' || k === 'push' || k === 'sword') && <span className="kit-move-action-word">{item.name}</span>}</button>;
    })}
    {drag && dragItem && typeof document !== 'undefined' && createPortal(<span className="kit-move-drag" data-key={drag.key} data-over={drag.over ? '' : undefined} aria-hidden="true"
      style={{ '--drag-x': `${drag.x}px`, '--drag-y': `${drag.y}px` } as CSSProperties}>{dragItem.icon}</span>, document.body)}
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

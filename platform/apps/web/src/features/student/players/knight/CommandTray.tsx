import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent as Press, ReactNode } from 'react';
import { CirclePlus, Play, Square, Trash2 } from 'lucide-react';
import type { Tap } from './rules';
import './CommandTray.css';

export type Command = { id: number; tap: Tap };
type Props = {
  locale: 'th' | 'en';
  keys: readonly Tap[];
  icons: Partial<Record<Tap, { name: string; icon: ReactNode }>>;
  commands: readonly Command[];
  active: number;
  failed: number;
  won: boolean;
  onAdd: (tap: Tap, at?: number) => void;
  onEdit: (commands: Command[]) => void;
  onPlay: () => void;
  onStop: () => void;
};
type Gesture = {
  pointer: number; startX: number; startY: number; tap: Tap; from?: number;
  frame?: number; moved: boolean; emitted: boolean; timer?: ReturnType<typeof setTimeout>;
};
const rotation: Partial<Record<Tap, number>> = { right: 0, down: 90, left: 180, up: 270 };
function glyph(tap: Tap, icons: Props['icons']) {
  const angle = rotation[tap];
  return angle === undefined ? icons[tap]?.icon :
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path transform={`rotate(${angle} 16 16)`} fill="currentColor"
        d="M4 12 L15 12 L15 6 C15 4 16 3.667 18 5 L29 15 C29.667 15.667 29.667 16.333 29 17 L18 27 C16 28.333 15 28 15 26 L15 20 L4 20 C2.667 20 2 19.333 2 18 L2 14 C2 12.667 2.667 12 4 12 Z"/>
    </svg>;
}
function contains(node: HTMLElement | null, x: number, y: number) {
  const r = node?.getBoundingClientRect();
  return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

export function CommandTray({ locale, keys, icons, commands, active, failed, won, onAdd, onEdit, onPlay, onStop }: Props) {
  const th = locale === 'th';
  const playing = active >= 0;
  const locked = playing || won;
  const rail = useRef<HTMLDivElement>(null);
  const bin = useRef<HTMLButtonElement>(null);
  const press = useRef<Gesture | null>(null);
  const [selected, select] = useState<number>();
  const [target, aim] = useState<number>();
  const [ghost, show] = useState<{ x: number; y: number; tap: Tap }>();
  const count = commands.length;
  const last = useRef(0);
  const add = useRef(onAdd);
  useLayoutEffect(() => {
    add.current = onAdd;
    const strip = rail.current;
    const index = playing ? active : failed >= 0 ? failed : selected ?? (count > last.current ? count - 1 : -1);
    const item = strip?.children[index] as HTMLElement | undefined;
    if (strip && item) {
      const offset = item.offsetLeft - strip.scrollLeft;
      if (offset < 0 || offset + item.offsetWidth > strip.clientWidth)
        strip.scrollLeft = item.offsetLeft - (strip.clientWidth - item.offsetWidth) / 2;
    }
    last.current = count;
  }, [active, playing, count, failed, selected, onAdd]);

  function cancel() {
    if (press.current?.frame) cancelAnimationFrame(press.current.frame);
    clearTimeout(press.current?.timer);
    press.current = null;
    aim(undefined);
    show(undefined);
  }
  useEffect(() => {
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', cancel);
    return () => {
      if (press.current?.frame) cancelAnimationFrame(press.current.frame);
      clearTimeout(press.current?.timer);
      press.current = null;
      window.removeEventListener('blur', cancel);
      document.removeEventListener('visibilitychange', cancel);
    };
  }, []);
  useLayoutEffect(() => {
    if (locked) { cancel(); select(undefined); }
  }, [locked]);

  function begin(e: Press<HTMLButtonElement>, tap: Tap, from?: number) {
    if (locked || press.current || e.button !== 0 || !e.isPrimary) return;
    const g: Gesture = { pointer: e.pointerId, startX: e.clientX, startY: e.clientY, tap, from, moved: false, emitted: false };
    press.current = g;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (from !== undefined) return;
    select(undefined);
    function emit() {
      if (press.current !== g) return;
      g.emitted = true;
      add.current(tap);
      g.timer = setTimeout(emit, 180);
    }
    g.timer = setTimeout(emit, 300);
  }
  function slot(x: number, y: number, reorder: boolean) {
    const strip = rail.current;
    if (!strip || !contains(strip, x, y)) return;
    const index = Array.from(strip.children).findIndex(child => {
      const box = child.getBoundingClientRect();
      return x < (reorder ? box.right : box.left + box.width / 2);
    });
    return index < 0 ? count - (reorder ? 1 : 0) : index;
  }
  function move(e: Press) {
    const g = press.current;
    if (!g || e.pointerId !== g.pointer) return;
    const { clientX: x, clientY: y } = e;
    if (!g.moved && Math.hypot(x - g.startX, y - g.startY) < 7) return;
    g.moved = true;
    if (g.frame) cancelAnimationFrame(g.frame);
    const strip = rail.current;
    if (strip && contains(strip, x, y)) {
      const r = strip.getBoundingClientRect();
      const dx = x < r.left + 22 ? -6 : x > r.right - 22 ? 6 : 0;
      if (dx && g.from !== undefined) {
        const slide = () => {
          if (press.current !== g) return;
          const before = strip.scrollLeft;
          strip.scrollLeft += dx;
          if (strip.scrollLeft !== before) {
            aim(slot(x, y, true));
            g.frame = requestAnimationFrame(slide);
          }
        };
        slide();
      }
    }
    aim(g.from !== undefined && contains(bin.current, x, y) ? -1 : slot(x, y, g.from !== undefined));
    const bounds = rail.current!.closest('.ck-tray')!.getBoundingClientRect();
    show({ x: x - bounds.left, y: y - bounds.top, tap: g.tap });
  }
  function remove(index: number) {
    select(undefined);
    onEdit(commands.filter((_, i) => i !== index));
  }
  function reorder(from: number, to: number) {
    if (from === to || !commands[from] || !commands[to]) return;
    const next = [...commands];
    next.splice(to, 0, ...next.splice(from, 1));
    onEdit(next);
  }
  function pick(index: number) {
    if (selected === undefined) select(index);
    else { reorder(selected, index); select(undefined); }
  }
  function end(e: Press<HTMLButtonElement>) {
    const g = press.current;
    if (g?.pointer !== e.pointerId) return;
    cancel();
    if (locked || g.emitted) return; // A release never appends a bonus block.
    const { clientX: x, clientY: y } = e;
    const to = slot(x, y, g.from !== undefined);
    if (g.from === undefined) {
      if (contains(e.currentTarget, x, y)) onAdd(g.tap);
      else if (to !== undefined) onAdd(g.tap, to);
    } else if (contains(bin.current, x, y)) remove(g.from);
    else if (!g.moved && contains(e.currentTarget, x, y)) pick(g.from);
    else if (to !== undefined) { reorder(g.from, to); select(undefined); }
  }
  const pointer = {
    onPointerMove: move, onPointerUp: end,
    onPointerCancel: cancel, onLostPointerCapture: cancel,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };
  const block = (i: number) => th ? `คำสั่งที่ ${i + 1}` : `Block ${i + 1}`;
  const erase = selected === undefined ? (th ? 'ลบคำสั่งสุดท้าย' : 'Delete last block') :
    (th ? 'ลบ' : 'Delete ') + block(selected);
  const run = playing ? (th ? 'หยุดและกลับจุดเริ่ม' : 'Stop and rewind') : (th ? 'เล่นจากจุดเริ่ม' : 'Play from start');
  return <div className="ck-tray" role="group" aria-label={th ? 'วางแผนให้คิท' : 'Plan for Kit'}
    onKeyDown={e => { if (e.key === 'Escape') { cancel(); select(undefined); } }}>
    <div className="ck-source" data-many={keys.length > 5 || undefined}
      onKeyUp={e => { if (e.key === ' ' && keys.includes('push')) e.preventDefault(); }}>
      {keys.map(tap => <button key={tap} className="ck-gem" type="button" data-key={tap} disabled={locked}
        title={(icons[tap]?.name ?? tap)} aria-label={(icons[tap]?.name ?? tap)} {...pointer} onPointerDown={e => begin(e, tap)}
        onClick={e => { if (e.detail === 0) { select(undefined); onAdd(tap); } }}>{glyph(tap, icons)}</button>)}
    </div>
    <div className="ck-track" ref={rail}
      onWheel={e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) e.currentTarget.scrollLeft += e.deltaY; }} role="group" aria-label={th ? 'คิวคำสั่ง' : 'Program'}
      data-drop={target !== undefined && target >= 0 || undefined}>
      {commands.map(({ id, tap }, i) =>
        <button key={id} type="button" className="ck-gem" data-key={tap} disabled={locked}
          data-active={active === i || undefined} data-miss={failed === i || undefined}
          data-last={i === count - 1 || undefined} data-target={target === i || undefined}
          aria-pressed={selected === i} aria-label={block(i) + ' ' + (icons[tap]?.name ?? tap)}
          {...pointer} onPointerDown={e => begin(e, tap, i)}
          onClick={e => { if (e.detail === 0) pick(i); }}
          onKeyDown={e => {
            const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
            if (dir && e.altKey) {
              e.preventDefault(); reorder(i, i + dir); select(undefined);
            } else if (e.key === 'Delete' || e.key === 'Backspace') {
              e.preventDefault(); remove(i);
            }
          }}>{glyph(tap, icons)}</button>)}
      {!count && <CirclePlus aria-hidden="true"/>}
    </div>
    <span className="ck-tally" aria-live="polite" aria-atomic="true">
      <span className="ck-unseen">{th ? 'จำนวนคำสั่ง ' : 'Blocks '}</span>{count}
    </span>
    <button ref={bin} type="button" className="ck-gem ck-bin" disabled={locked || !count}
      aria-label={erase} title={erase} data-target={target === -1 || undefined}
      onClick={() => remove(selected ?? count - 1)}><Trash2 aria-hidden/></button>
    <button type="button" className="ck-gem ck-go" disabled={won || !count} title={run} aria-label={run}
      onClick={playing ? onStop : onPlay}>{playing ? <Square fill="currentColor" aria-hidden/> : <Play fill="currentColor" aria-hidden/>}</button>
    {ghost && <span className="ck-gem ck-ghost" aria-hidden="true" style={{ left: ghost.x, top: ghost.y }}>{glyph(ghost.tap, icons)}</span>}
  </div>;
}

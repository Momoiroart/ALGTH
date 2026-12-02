import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { isDrag, overTarget } from '@algorithmics/ui';

type Props = {
  command: string; label: string; category: string; disabled: boolean; children?: ReactNode;
  onPick: (command: string, category?: string) => void;
  getTargets: () => readonly HTMLElement[];
};
/** Pointer dragging is optional: native click/Enter/Space remain equivalent ways to add a block. */
export function TheaterBlock(props: Props) {
  const latest = useRef(props); latest.current = props;
  const press = useRef<{ id: number; x: number; y: number; drag: boolean; node: HTMLButtonElement } | null>(null);
  const swallow = useRef(false);
  const [visual, setVisual] = useState<{ x: number; y: number; box?: DOMRect } | null>(null);
  const finish = (point?: { x: number; y: number }, render = true) => {
    const p = press.current; press.current = null;
    if (!p) return;
    const target = p.drag && point && !latest.current.disabled
      ? latest.current.getTargets().find(node => overTarget(point, node)) : undefined;
    try { if (p.node.hasPointerCapture?.(p.id)) p.node.releasePointerCapture(p.id); } catch { /* Capture already ended. */ }
    if (render) setVisual(null);
    if (target) latest.current.onPick(latest.current.command, target.dataset.dropCategory);
  };
  const cancel = () => { if (press.current) swallow.current = true; finish(); };
  const actions = useRef({ finish, cancel }); actions.current = { finish, cancel };
  useEffect(() => {
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') actions.current.cancel(); };
    const blur = () => actions.current.cancel();
    window.addEventListener('keydown', escape); window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', escape); window.removeEventListener('blur', blur); actions.current.finish(undefined, false); };
  }, []);
  useEffect(() => { if (props.disabled) actions.current.cancel(); }, [props.disabled]);
  return <>
    <button type="button" data-command={props.command} data-category={props.category} disabled={props.disabled}
      aria-label={props.label} style={{ touchAction: 'none', userSelect: 'none' }}
      onClick={e => { if (e.detail !== 0 && swallow.current) { swallow.current = false; return; } if (!latest.current.disabled) latest.current.onPick(latest.current.command); }}
      onPointerDown={e => {
        if (props.disabled || press.current || e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)) return;
        swallow.current = false; press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false, node: e.currentTarget };
        try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch { cancel(); }
      }}
      onPointerMove={e => {
        const p = press.current; if (!p || p.id !== e.pointerId || latest.current.disabled) return;
        const point = { x: e.clientX, y: e.clientY };
        if (!p.drag && !isDrag(p, point)) return;
        p.drag = true; swallow.current = true; e.preventDefault();
        setVisual({ ...point, box: latest.current.getTargets().find(node => overTarget(point, node))?.getBoundingClientRect() });
      }}
      onPointerUp={e => { if (press.current?.id === e.pointerId) finish({ x: e.clientX, y: e.clientY }); }}
      onPointerCancel={e => { if (press.current?.id === e.pointerId) cancel(); }}
      onLostPointerCapture={e => { if (press.current?.id === e.pointerId) cancel(); }}>
      {props.children}<span>{props.label}</span>
    </button>
    {visual && createPortal(<div className="theater-drag-layer" aria-hidden="true">
      <span className="theater-drag-tile" style={{ left: visual.x + 12, top: visual.y + 12 }}>{props.children}{props.label}</span>
      {visual.box && <span className="theater-drop-indicator" style={{ left: visual.box.left, top: visual.box.top, width: visual.box.width, height: visual.box.height }}/>}
    </div>, document.body)}
  </>;
}

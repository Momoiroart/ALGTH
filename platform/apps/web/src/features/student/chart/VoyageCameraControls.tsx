import { useRef, type RefObject, type PointerEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react';
import type { StudentCopy } from '../../../i18n/student.en';
import type { ChartScene } from './scene';

type Runtime = RefObject<ChartScene | null>;
/** Camera drag is optional: all movement also has ordinary keyboard/tap buttons. */
export function useVoyageDrag(runtime: Runtime, mode: 'pan' | 'rotate' = 'rotate') {
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const end = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current?.id !== event.pointerId) return;
    pointer.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  return {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (event.button !== 0 || !runtime.current) return;
      pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const point = pointer.current;
      if (!point || point.id !== event.pointerId) return;
      const dx = event.clientX - point.x, dy = event.clientY - point.y;
      if (mode === 'pan') runtime.current?.pan(dx / Math.max(1, event.currentTarget.clientWidth), dy / Math.max(1, event.currentTarget.clientHeight));
      else runtime.current?.orbit(dx * .005, dy * .004);
      point.x = event.clientX; point.y = event.clientY;
    },
    onPointerUp: end, onPointerCancel: end,
    onLostPointerCapture() { pointer.current = null; },
  };
}
export function VoyageCameraControls({ runtime, t, mode = 'rotate' }: { runtime: Runtime; t: StudentCopy; mode?: 'pan' | 'rotate' }) {
  const move = (x: number, y: number) => mode === 'pan' ? runtime.current?.pan(x * .6, y) : runtime.current?.orbit(x, y);
  return <div className="voyage-camera-controls" role="group" aria-label={mode === 'pan' ? t.mapMove : t.mapRotate}>
    <button type="button" aria-label={mode === 'pan' ? t.mapMoveLeft : t.voyageLeft} onClick={() => move(-.2, 0)}><ArrowLeft size={18}/></button>
    <button type="button" aria-label={mode === 'pan' ? t.mapMoveUp : t.voyageUp} onClick={() => move(0, -.12)}><ArrowUp size={18}/></button>
    <button type="button" aria-label={mode === 'pan' ? t.mapMoveDown : t.voyageDown} onClick={() => move(0, .12)}><ArrowDown size={18}/></button>
    <button type="button" aria-label={mode === 'pan' ? t.mapMoveRight : t.voyageRight} onClick={() => move(.2, 0)}><ArrowRight size={18}/></button>
    <button type="button" aria-label={t.voyageReset} onClick={() => runtime.current?.resetCamera()}><RotateCcw size={18}/></button>
  </div>;
}

import { useRef, type RefObject, type PointerEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react';
import type { StudentCopy } from '../../../i18n/student.en';
import type { ChartScene } from './scene';

type Runtime = RefObject<ChartScene | null>;
/** Camera drag is optional: all movement also has ordinary keyboard/tap buttons. */
export function useVoyageDrag(runtime: Runtime) {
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
      runtime.current?.orbit((event.clientX - point.x) * .005, (event.clientY - point.y) * .004);
      point.x = event.clientX; point.y = event.clientY;
    },
    onPointerUp: end, onPointerCancel: end,
    onLostPointerCapture() { pointer.current = null; },
  };
}
export function VoyageCameraControls({ runtime, t }: { runtime: Runtime; t: StudentCopy }) {
  return <div className="voyage-camera-controls" role="group" aria-label={t.voyageOrbit}>
    <button type="button" aria-label={t.voyageLeft} onClick={() => runtime.current?.orbit(-.2, 0)}><ArrowLeft size={18}/></button>
    <button type="button" aria-label={t.voyageUp} onClick={() => runtime.current?.orbit(0, -.12)}><ArrowUp size={18}/></button>
    <button type="button" aria-label={t.voyageDown} onClick={() => runtime.current?.orbit(0, .12)}><ArrowDown size={18}/></button>
    <button type="button" aria-label={t.voyageRight} onClick={() => runtime.current?.orbit(.2, 0)}><ArrowRight size={18}/></button>
    <button type="button" aria-label={t.voyageReset} onClick={() => runtime.current?.resetCamera()}><RotateCcw size={18}/></button>
  </div>;
}

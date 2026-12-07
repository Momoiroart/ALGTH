import { useEffect, useRef, useState, type ReactNode } from 'react';
import { liteCeiling } from '@algorithmics/stage3d';
import { useDevicePrefs } from '../../../../lib/devicePrefs';
import type { DesertPicture } from './desertStageScene';
import type { Board } from './rules';
import './desertStage.css';

export function DesertStage({ board, picture, label, fallback }: {
  board: Board;
  picture: DesertPicture;
  label: string;
  fallback: ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const snapshot = useRef(picture);
  snapshot.current = picture;
  const [ready, setReady] = useState(false);
  const { lite, reducedMotion } = useDevicePrefs();
  const enabled = !lite && !reducedMotion && !liteCeiling() && typeof WebGL2RenderingContext !== 'undefined';

  useEffect(() => {
    setReady(false);
    const target = canvas.current;
    if (!enabled || !target) return;
    const controller = new AbortController();
    const fail = () => {
      if (controller.signal.aborted) return;
      controller.abort();
      setReady(false);
    };
    void import('./desertStageScene').then(({ startDesertStage }) => {
      if (controller.signal.aborted) return;
      return startDesertStage(target, board, () => snapshot.current, controller.signal, () => {
        if (!controller.signal.aborted) setReady(true);
      }, fail);
    }).catch(fail);
    return () => controller.abort();
  }, [board, enabled]);

  const live = ready && enabled;
  return <div className="ck-desert-stage" data-stage-live={live ? 'desert' : undefined}>
    {enabled && <canvas ref={canvas} className="ck-desert-stage-canvas" aria-hidden="true"/>}
    {live ? <span className="ck-desert-stage-reading" role="img" aria-label={label}/> : fallback}
  </div>;
}

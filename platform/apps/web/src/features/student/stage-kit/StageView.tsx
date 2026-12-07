// The stage kit's React side: one canvas that shows the lesson's picture as the 3D diorama. Full motion animates; Lite
// and reduced motion draw the same scene as stills (Owner #8207: Lite is not lower quality); with no WebGL, or if the
// scene cannot load, the caller's same-scene still shows (the same camera and light), and the lesson's flat board stays
// for assistive tech only.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import type { StageHandle, StageMode, StageTheme } from './stageScene';
import type { StagePicture } from './types';
import './stage-kit.css';

export function stageModeFor(prefs: { lite: boolean; reducedMotion: boolean }): StageMode {
  return prefs.lite || prefs.reducedMotion ? 'still' : 'full';
}
/** A real WebGL2 context, not just the class: a policy that disables WebGL must not even start a renderer. */
export function hasWebGL2() {
  if (typeof window === 'undefined' || typeof WebGL2RenderingContext === 'undefined') return false;
  try {
    const probe = document.createElement('canvas').getContext('webgl2');
    probe?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!probe;
  } catch { return false; }
}
const webgl = hasWebGL2;

export function StageView({ cols, rows, theme, picture, label, fallback, still, ground, boardKey }: {
  cols: number; rows: number; theme: StageTheme; picture: StagePicture; label: string;
  /** The lesson's flat board: shown until the 3D scene is on screen, and always what assistive tech reads. */
  fallback: ReactNode;
  /** The same scene as a still (same camera and light): shown when WebGL is missing or the scene failed. */
  still?: ReactNode;
  /** The theme's terrain-only still (same camera, no board, no Kit): the ground the live flat board draws over when
   * no exact-state still exists, so the fallback keeps the diorama look at every beat. */
  ground?: ReactNode;
  /** Changes when the board changes (a new stage): the scene is rebuilt. */
  boardKey: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(picture); latest.current = picture;
  const handle = useRef<StageHandle | undefined>(undefined);
  const prefs = useDevicePrefs();
  const mode = stageModeFor(prefs);
  const [state, setState] = useState<'loading' | 'live' | 'off'>(webgl() ? 'loading' : 'off');

  useEffect(() => {
    const target = canvas.current;
    if (!target || !webgl()) { setState('off'); return; }
    setState('loading');
    const controller = new AbortController();
    const fail = () => { if (controller.signal.aborted) return; controller.abort(); handle.current = undefined; setState('off'); };
    void import('./stageScene').then(({ startStage }) => {
      if (controller.signal.aborted) return;
      return startStage({ canvas: target, cols, rows, theme, mode, picture: () => latest.current, signal: controller.signal,
        ready: () => { if (!controller.signal.aborted) setState('live'); }, lost: fail })
        .then(stage => { if (!controller.signal.aborted) handle.current = stage; });
    }).catch(fail);
    return () => { controller.abort(); handle.current = undefined; };
  }, [boardKey, cols, rows, theme, mode]);

  // Every new picture wakes the scene: it tweens there (full) or draws it once (still).
  useEffect(() => { handle.current?.wake(); }, [picture]);

  // A still replaces the flat board on screen (the board stays in the page, visually hidden, for a screen reader).
  const plate = !!still && state !== 'live';
  return <div className="stage-kit" data-stage={state} data-stage-mode={mode} data-theme-id={theme.id} data-plate={plate ? '' : undefined}
    data-ground={state === 'off' && ground && !plate ? '' : undefined}>
    {state !== 'off' && <canvas ref={canvas} className="stage-kit-canvas" aria-hidden="true"/>}
    {state === 'off' && ground && !plate && <div className="stage-kit-ground" aria-hidden="true">{ground}</div>}
    {state === 'live' && <span className="stage-kit-reading" role="img" aria-label={label}/>}
    {plate && <div className="stage-kit-still" role="img" aria-label={label}>{still}</div>}
    <div className={plate || state === 'live' ? 'stage-kit-fallback stage-kit-sr' : 'stage-kit-fallback'}>{fallback}</div>
  </div>;
}

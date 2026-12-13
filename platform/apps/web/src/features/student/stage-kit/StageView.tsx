// The stage kit's React side: one canvas that shows the lesson's picture as the 3D diorama. Full motion animates; Lite
// and reduced motion draw the same scene as stills (Owner #8207: Lite is not lower quality); with no WebGL, or if the
// scene cannot load, the caller's same-scene still shows (the same camera and light), and the lesson's flat board stays
// for assistive tech only.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import { watchSlowRecovery } from '@algorithmics/stage3d';
import { createPortal } from 'react-dom';
import type { CameraView, StageHandle, StageMode, StageTheme } from './stageScene';
import { CameraSwitch } from './CameraSwitch';
import { m2For } from './world3d/m2/assets';
import { fieldFor } from './world3d/fieldAssets';
import type { StagePicture } from './types';
import { environmentFor } from './environments';
import './stage-kit.css';

// Only URL strings are imported. An absent plate produces no request. A failed image layer
// still leaves the gradient underneath. This sits in GameZone, outside the WebGL lifetime.
const plates = import.meta.glob<string>('./env/ck-env-l*.webp', { eager: true, query: '?url', import: 'default' });

export function stageBackdrop(theme: StageTheme, sources = plates) {
  const world = environmentFor(theme.id);
  if (!world) return undefined;
  const url = sources['./env/' + world.plate];
  const base = `radial-gradient(ellipse at 50% 52%, ${world.center} 8%, ${world.edge} 94%)`;
  // Lite turns off background-image across the app. Keep the painting in the DOM
  // and a world colour under it even when a plate is missing or fails to load.
  return <div className="ck-stage-environment" data-environment={theme.id} aria-hidden="true"
    style={{ backgroundImage: base, backgroundColor: world.center }}>
    {url && <img key={url} src={url} alt="" draggable={false} onError={event => { event.currentTarget.hidden = true; }}/>}
  </div>;
}

type Layers = { far: string; ground: string; fg: string; glow?: string };

// Do not even mount motion layers for a static board. A partial set must never leave holes.
export function resolveLayers(themeId: string, live: boolean, mode: StageMode, sources = plates): Layers | undefined {
  const world = environmentFor(themeId);
  if (!world || !live || mode !== 'full') return;
  const stem = './env/' + world.plate.slice(0, -5);
  const far = sources[stem + '-far.webp'];
  const ground = sources[stem + '-ground.webp'];
  const fg = sources[stem + '-fg.webp'];
  if (far && ground && fg) return { far, ground, fg, glow: sources[stem + '-glow.webp'] };
}

// Keep the flat plate visible until all three required images decode. A missing glow is harmless.
export function StageLayers({ layers, x, y, picture }: { layers: Layers; x: number; y: number; picture: StagePicture }) {
  const glow = useRef<HTMLImageElement>(null);
  // A second, quick breath follows the actual torch contact. Do not flash on a restored board.
  const lit = layers.glow ? picture.cells.reduce((sum, row) =>
    sum + row.filter(cell => cell.lantern?.lit || cell.crab?.scared || cell.hearth?.lit).length, 0) : 0;
  const previous = useRef({ lit, run: picture.run });
  useEffect(() => {
    const last = previous.current;
    previous.current = { lit, run: picture.run };
    if (last.run !== picture.run || lit <= last.lit) return;
    const pulse = glow.current?.animate?.([
      { opacity: 1, offset: .14 }, { opacity: .66, offset: .44 }, { opacity: 1, offset: .62 },
    ], { duration: 1250, easing: 'ease-in-out' });
    return () => pulse?.cancel();
  }, [lit, picture.run]);
  const [loaded, setLoaded] = useState(0);
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  const offset = (depth: number) => ({ transform: `translate3d(${x * depth}px, ${y * depth}px, 0)` });
  const plane = (slot: keyof Layers, bit: number) => {
    const src = layers[slot];
    if (!src) return null;
    return <img ref={slot === 'glow' ? glow : undefined} src={src} alt="" draggable={false} data-plane={slot}
      style={slot === 'far' ? offset(6) : undefined}
      onLoad={() => setLoaded(mask => mask | bit)}
      onError={event => {
        if (slot === 'glow') event.currentTarget.hidden = true;
        else setFailed(true);
      }}/>;
  };
  return <div className="ck-depth" aria-hidden="true" data-ready={loaded === 7 ? '' : undefined}>
    {plane('far', 1)}
    {plane('ground', 2)}
    <div className="ck-fringe" style={offset(-12)}>
      {plane('fg', 4)}
      {plane('glow', 0)}
    </div>
  </div>;
}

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


export function StageView({ cols, rows, theme, picture, label, fallback, still, ground, boardKey, cameraSlot, locale }: {
  cameraSlot?: HTMLElement | null;
  locale?: 'th' | 'en';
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
  const [cameraView, setCameraView] = useState<CameraView>('story');
  const currentView = useRef(cameraView);
  const prefs = useDevicePrefs();
  // Keep the cause separate: a failed device probe or lost context is not a stall.
  const [onDemand, setOnDemand] = useState<'slow' | 'probe' | null>(null);
  const mode = onDemand ? 'still' : stageModeFor(prefs);
  const pilot = !!m2For(theme.id) || !!fieldFor(theme.id) || theme.id === 'ck-cave-dark' || theme.id === 'ck-camp-dusk' || theme.id === 'ck-camp-dusk-pilot';
  // Probe once per mount, not on every tap or animation update.
  const [state, setState] = useState<'loading' | 'live' | 'off'>(() => hasWebGL2() ? 'loading' : 'off');

  useEffect(() => {
    const target = canvas.current;
    if (!target) { setState('off'); return; }
    setState('loading');
    const controller = new AbortController();
    const fail = () => { if (controller.signal.aborted) return; controller.abort(); handle.current = undefined; setState('off'); };
    void import('./stageScene').then(({ startStage }) => {
      if (controller.signal.aborted) return;
      return startStage({ canvas: target, cols, rows, theme, mode, picture: () => latest.current, signal: controller.signal,
        cameraView: currentView.current,
        ready: () => { if (!controller.signal.aborted) setState('live'); }, lost: reason => {
          if (controller.signal.aborted) return;
          if (pilot && mode === 'full' && (reason === 'slow' || reason === 'probe')) {
            setOnDemand(reason);
          } else fail();
        } })
        .then(stage => { if (!controller.signal.aborted) handle.current = stage; });
    }).catch(fail);
    return () => { controller.abort(); handle.current = undefined; };
  }, [boardKey, cols, rows, theme, mode, pilot]);

  useEffect(() => {
    if (!pilot || state !== 'live' || onDemand !== 'slow' || prefs.lite || prefs.reducedMotion) return;
    return watchSlowRecovery(() => setOnDemand(null));
  }, [pilot, state, onDemand, prefs.lite, prefs.reducedMotion]);

  // Every new picture wakes the scene: it tweens there (full) or draws it once (still).
  useEffect(() => { handle.current?.wake(); }, [picture]);

  // A still replaces the flat board on screen (the board stays in the page, visually hidden, for a screen reader).
  const layers = pilot ? undefined : resolveLayers(theme.id, state === 'live', mode);
  const axis = (value: number, count: number) => count <= 1 ? 0 : Math.max(-1, Math.min(1, value * 2 / (count - 1) - 1));
  const plate = !!still && state !== 'live';
  return <div className="stage-kit" data-stage={state} data-stage-mode={mode} data-theme-id={theme.id} data-plate={plate ? '' : undefined}
    data-camera-view={pilot && state === 'live' ? cameraView : undefined}
    data-ground={state === 'off' && ground && !plate ? '' : undefined}>
    {pilot && cameraSlot && state === 'live' && createPortal(
      <CameraSwitch thai={locale === 'th'} view={cameraView} onChange={view => {
        if (!handle.current) return;
        currentView.current = view;
        handle.current.setCameraView(view);
        setCameraView(view);
      }}/>, cameraSlot)}
    {layers && <StageLayers key={theme.id} layers={layers} picture={picture} x={axis(picture.at.x, cols)} y={axis(picture.at.y, rows)}/>}
    {/* Changing motion mode replaces the renderer. Give it a fresh context too. */}
    {state !== 'off' && <canvas key={mode} ref={canvas} className="stage-kit-canvas" aria-hidden="true"/>}
    {state === 'off' && ground && !plate && <div className="stage-kit-ground" aria-hidden="true">{ground}</div>}
    {state === 'live' && <span className="stage-kit-reading" role="img" aria-label={label}/>}
    {plate && <div className="stage-kit-still" role="img" aria-label={label}>{still}</div>}
    <div className={plate || state === 'live' ? 'stage-kit-fallback stage-kit-sr' : 'stage-kit-fallback'}>{fallback}</div>
  </div>;
}

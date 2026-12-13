// The Mars stage in 3D (lazy chunk: three.js loads only here). HTML tags for the Rover and the dock follow the camera
// after every drawn frame. Any load failure, lost context or slow device hands the stage to MarsBoard (onLost).
import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';
import { isCalm } from '@algorithmics/course-sdk';
import type { Cell, RoverRun } from '@algorithmics/posn/rover';
import type { MarsMission } from '@algorithmics/posn/mars';
import { mountMarsScene, type MarsFallback, type MarsSceneView } from './marsScene';
import type { CameraView } from './MarsCamera';
import { marsCopy } from './copy';

export interface StageProps {
  cameraView?: CameraView;
  mission: MarsMission; run: RoverRun | null; locale: 'en' | 'th';
  /** The lap the playback is currently on (the repeat block's badge); null when not looping. */
  lap: { lap: number; of: number } | null;
  /** The mission's planned route (M1L3): the scene draws ghost markers on these tiles before the run. */
  route?: readonly Cell[];
  api: MutableRefObject<{ play(run: RoverRun): Promise<void>; reset(): void; signal?(): void } | null>;
  onLap?: (info: { lap: number; of: number } | null) => void;
  onLost?: (reason: MarsFallback) => void;
}

export default function MarsStage3D({ cameraView = 'story', mission, run, locale, lap, route, api, onLap, onLost }: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<MarsSceneView | null>(null);
  const roverTag = useRef<HTMLSpanElement>(null), dockTag = useRef<HTMLSpanElement>(null), lapTag = useRef<HTMLSpanElement>(null);
  const [still, setStill] = useState(false);
  const [ready, setReady] = useState(false);
  const onLapRef = useRef(onLap); onLapRef.current = onLap;
  const t = marsCopy[locale];

  useLayoutEffect(() => {
    if (!canvas.current) return;
    const placeTags = () => {
      const v = view.current; if (!v) return;
      const width = canvas.current?.clientWidth ?? 0;
      const vehicle = v.project('rover'), dock = v.project('dock');
      const place = (el: HTMLSpanElement | null, point: typeof vehicle, shift = 0) => {
        if (!el) return;
        el.hidden = !point;
        if (!point) return;
        const inset = el.offsetWidth / 2 + 4;
        const x = Math.max(inset, Math.min(width - inset, point.x + shift));
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(point.y)}px) translate(-50%, -100%)`;
      };
      // Keep the dock name beside the rover on folded paths and when parked.
      const clearance = ((dockTag.current?.offsetWidth ?? 0) + (roverTag.current?.offsetWidth ?? 0)) / 2 + 10;
      const near = vehicle && dock && Math.abs(vehicle.y - dock.y) < 85 && Math.abs(vehicle.x - dock.x) < clearance;
      const side = vehicle && vehicle.x < width / 2 ? 1 : -1;
      place(roverTag.current, vehicle);
      place(dockTag.current, near ? { x: vehicle.x + side * clearance, y: vehicle.y } : dock);
      if (lapTag.current && !lapTag.current.hidden && vehicle) {
        place(lapTag.current, { x: vehicle.x, y: Math.max(24, vehicle.y - 30) });
      }
    };
    try {
      const calm = still || isCalm() || document.documentElement.hasAttribute('data-lite') ||
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
      view.current = mountMarsScene(canvas.current, { calm, effects: mission.id !== 'showpiece',
        onReady: () => { placeTags(); setReady(true); }, onFrame: placeTags, onLost: reason => {
          if (!calm && (reason === 'slow' || reason === 'probe')) setStill(true);
          else onLost?.(reason);
        } });
    } catch { onLost?.('renderer'); return; }
    if (!view.current) return;
    view.current.setMap(mission.map);
    view.current.setPlan(route ?? []);
    api.current = { play: async r => { await view.current?.play(r.steps, r.passed, info => onLapRef.current?.(info)); }, reset: () => view.current?.reset(), signal: () => view.current?.signal() };
    return () => { api.current = null; view.current?.dispose(); view.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one scene per mount
  }, [still]);
  useLayoutEffect(() => { view.current?.setCameraView(cameraView); }, [cameraView, still]);
  useEffect(() => { view.current?.setMap(mission.map); view.current?.setPlan(route ?? []); }, [mission, route]);
  useEffect(() => {
    if (still && run) void view.current?.play(run.steps, run.passed);
    // Restore the current result once when the quality guard switches to stills.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still]);
  useEffect(() => { if (!run) view.current?.reset(); }, [run]);

  return <div className="mars-3d" data-camera-view={cameraView} data-ready={ready || undefined}>
    <canvas key={String(still)} ref={canvas} aria-hidden="true"/>
    <span ref={roverTag} className="mars-tag" data-kind="rover">{t.rover}</span>
    <span ref={dockTag} className="mars-tag" data-kind="dock">{t.dock}</span>
    <span ref={lapTag} className="mars-lap" data-kind="lap" hidden={!lap} data-looping={lap ? true : undefined}>{lap ? t.lap(lap.lap, lap.of) : ''}</span>
    <p className="mars-where">{run?.passed ? t.atDock : t.at(Math.max(1, (run?.steps.filter(s => s.did === 'forward').length ?? 0) + 1), mission.map.tiles.length + mission.map.docks.length)}</p>
    <p className="sr-only" aria-live="polite">{run ? t.where(run) : t.startAt}</p>
  </div>;
}

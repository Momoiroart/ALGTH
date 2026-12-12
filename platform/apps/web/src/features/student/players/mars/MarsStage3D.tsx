// The Mars stage in 3D (lazy chunk: three.js loads only here). HTML tags for the Rover and the dock follow the camera
// after every drawn frame. Any load failure, lost context or slow device hands the stage to MarsBoard (onLost).
import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';
import { isCalm } from '@algorithmics/course-sdk';
import type { Cell, RoverRun } from '@algorithmics/posn/rover';
import type { MarsMission } from '@algorithmics/posn/mars';
import { mountMarsScene, type MarsFallback, type MarsSceneView } from './marsScene';
import { marsCopy } from './copy';

export interface StageProps {
  mission: MarsMission; run: RoverRun | null; locale: 'en' | 'th';
  /** The lap the playback is currently on (the repeat block's badge); null when not looping. */
  lap: { lap: number; of: number } | null;
  /** The mission's planned route (M1L3): the scene draws ghost markers on these tiles before the run. */
  route?: readonly Cell[];
  api: MutableRefObject<{ play(run: RoverRun): Promise<void>; reset(): void; signal?(): void } | null>;
  onLap?: (info: { lap: number; of: number } | null) => void;
  onLost?: (reason: MarsFallback) => void;
}

export default function MarsStage3D({ mission, run, locale, lap, route, api, onLap, onLost }: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<MarsSceneView | null>(null);
  const roverTag = useRef<HTMLSpanElement>(null), dockTag = useRef<HTMLSpanElement>(null), lapTag = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  const onLapRef = useRef(onLap); onLapRef.current = onLap;
  const t = marsCopy[locale];

  useLayoutEffect(() => {
    if (!canvas.current) return;
    const placeTags = () => {
      const v = view.current; if (!v) return;
      for (const [el, what, extra] of [[roverTag.current, 'rover', ''], [dockTag.current, 'dock', ''], [lapTag.current, 'rover', ' translate(-50%, -190%)']] as const) {
        if (el === lapTag.current && el?.hidden) continue;
        const p = v.project(what); if (!el) continue;
        el.hidden = !p; if (p) el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)${extra}`;
      }
      // Keep the dock tag clear of the Rover tag (labels never overlap).
      const a = dockTag.current?.getBoundingClientRect(), b = roverTag.current?.getBoundingClientRect();
      if (a && b && dockTag.current && a.right + 8 > b.left && b.right > a.left && Math.abs(a.top - b.top) < a.height + 6) {
        dockTag.current.style.transform += ` translateX(${-(a.right + 10 - b.left)}px)`;
      }
    };
    try {
      const calm = isCalm() || document.documentElement.hasAttribute('data-lite') ||
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
      view.current = mountMarsScene(canvas.current, { calm, effects: mission.id !== 'showpiece',
        onReady: () => { placeTags(); setReady(true); }, onFrame: placeTags, onLost: reason => onLost?.(reason) });
    } catch { onLost?.('renderer'); return; }
    if (!view.current) return;
    view.current.setMap(mission.map);
    view.current.setPlan(route ?? []);
    api.current = { play: async r => { await view.current?.play(r.steps, r.passed, info => onLapRef.current?.(info)); }, reset: () => view.current?.reset(), signal: () => view.current?.signal() };
    return () => { api.current = null; view.current?.dispose(); view.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one scene per mount
  }, []);
  useEffect(() => { view.current?.setMap(mission.map); view.current?.setPlan(route ?? []); }, [mission, route]);
  useEffect(() => { if (!run) view.current?.reset(); }, [run]);

  return <div className="mars-3d" data-ready={ready || undefined}>
    <canvas ref={canvas} aria-hidden="true"/>
    <span ref={roverTag} className="mars-tag" data-kind="rover">{t.rover}</span>
    <span ref={dockTag} className="mars-tag" data-kind="dock">{t.dock}</span>
    <span ref={lapTag} className="mars-lap" data-kind="lap" hidden={!lap} data-looping={lap ? true : undefined}>{lap ? t.lap(lap.lap, lap.of) : ''}</span>
    <p className="mars-where">{run?.passed ? t.atDock : t.at(Math.max(1, (run?.steps.filter(s => s.did === 'forward').length ?? 0) + 1), mission.map.tiles.length)}</p>
    <p className="sr-only" aria-live="polite">{run ? t.where(run) : t.startAt}</p>
  </div>;
}

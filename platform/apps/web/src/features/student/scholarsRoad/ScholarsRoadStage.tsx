// HKICO E4: the route-map / cutscene page surface. Full 3D on the map page only; Lite, reduced motion, no-WebGL and a
// failed scene all fall back to the same still Stage25D (never a blank panel). The three.js module is imported lazily so
// the test-taking surfaces never load it.
import { useEffect, useRef, useState } from 'react';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import type { RoadGate, RoadLocale } from './roadModel';
import { pairPoster, roadArt } from './roadArt';
import type { RoadStage } from './roadStage';
import { Stage25D } from './Stage25D';
import './scholarsRoad.css';

/** What the harness may drive on the real stage (gate focus, cutscene skip, pause) and whether it is mounted. */
export type RoadStageHandle = Pick<RoadStage, 'focusGate' | 'playCutscene' | 'setPaused'>;

export interface ScholarsRoadStageProps {
  gates: readonly RoadGate[];
  locale?: RoadLocale;
  title?: string;
  /** Called once the scene draws its first frame (the caller may hide a poster). */
  onReady?: () => void;
  /** The mounted stage handle, or null when the still fallback is shown / the scene is disposed. */
  onStage?: (stage: RoadStageHandle | null) => void;
  /** Harness stills only: keep the drawing buffer so the canvas can be captured. Never set on the learner route. */
  capture?: boolean;
  focus?: number;
  intro?: boolean;
}

export function ScholarsRoadStage({ gates, locale = 'th', title, onReady, onStage, capture = false, focus = 0, intro = false }: ScholarsRoadStageProps) {
  const prefs = useDevicePrefs();
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [runtime, setRuntime] = useState<RoadStage | null>(null);
  const still = prefs.lite || prefs.reducedMotion || failed;
  useEffect(() => { if (!still) runtime?.focusGate(focus); }, [runtime, focus, still]);
  useEffect(() => {
    if (!runtime || !intro || still) return;
    return runtime.playCutscene();
  }, [runtime, intro, still]);
  // The still path has no 3D handle: tell the caller explicitly (the harness used to read "booting" forever).
  useEffect(() => { if (still) onStage?.(null); }, [still, onStage]);
  useEffect(() => {
    if (still || !host.current) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    void import('./roadStage').then(({ mountRoadStage }) => {
      if (cancelled || !host.current) return;
      const stage = mountRoadStage(host.current, {
        gates,
        reducedMotion: prefs.reducedMotion,
        preserveDrawingBuffer: capture,
        art: roadArt,
        onReady: () => queueMicrotask(() => { if (!cancelled) { setRuntime(stage); onReady?.(); } }),
        onLost: () => { if (!cancelled) setFailed(true); },
      });
      onStage?.(stage);
      dispose = () => { stage.dispose(); onStage?.(null); };
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; dispose?.(); setRuntime(null); };
  }, [gates, still, prefs.reducedMotion, onReady, onStage, capture]);
  const poster = gates[focus] ?? gates[0];
  return (
    <div className="scholars-road-stage" data-mode={still ? 'still' : '3d'} data-testid="scholars-road-stage"
      role="img" aria-label={title} data-ready={!!runtime && !still || undefined}>
      {(still || !runtime) && <Stage25D locale={locale} className="scholars-road-stage-still"
        layers={poster ? [{ src: pairPoster(poster), depth: 0 }] : []} />}
      {!still && <div ref={host} className="scholars-road-stage-canvas" />}
    </div>
  );
}

// HKICO E4: the route-map / cutscene page surface. Full 3D on the map page only; Lite, reduced motion, no-WebGL and a
// failed scene all fall back to the same still Stage25D (never a blank panel). The three.js module is imported lazily so
// the test-taking surfaces never load it.
import { useEffect, useRef, useState } from 'react';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import type { RoadGate, RoadLocale } from './roadModel';
import { Stage25D } from './Stage25D';
import './scholarsRoad.css';

export interface ScholarsRoadStageProps {
  gates: readonly RoadGate[];
  locale?: RoadLocale;
  title?: string;
  /** Called once the scene draws its first frame (the caller may hide a poster). */
  onReady?: () => void;
}

export function ScholarsRoadStage({ gates, locale = 'th', title, onReady }: ScholarsRoadStageProps) {
  const prefs = useDevicePrefs();
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const still = prefs.lite || prefs.reducedMotion || failed;
  useEffect(() => {
    if (still || !host.current) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    void import('./roadStage').then(({ mountRoadStage }) => {
      if (cancelled || !host.current) return;
      const stage = mountRoadStage(host.current, {
        gates,
        reducedMotion: prefs.reducedMotion,
        onReady,
        onLost: () => { if (!cancelled) setFailed(true); },
      });
      dispose = () => stage.dispose();
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; dispose?.(); };
  }, [gates, still, prefs.reducedMotion, onReady]);
  return (
    <div className="scholars-road-stage" data-mode={still ? 'still' : '3d'} data-testid="scholars-road-stage">
      {still ? <Stage25D particles="lanterns" locale={locale} title={title} className="scholars-road-stage-still" /> : <div ref={host} className="scholars-road-stage-canvas" />}
    </div>
  );
}

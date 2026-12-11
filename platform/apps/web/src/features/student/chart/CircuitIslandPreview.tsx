import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import type { StudentCopy } from '../../../i18n/student.en';
import poster from './assets/ck8-circuit/ck8-world1-banner.webp';
import './circuit-island.css';

/** Local original Circuit Isle. Poster is loading/failure/Lite only; ready mode renders actual mesh geometry.
 *  Director 3560e6d8: this shell is statically reachable from StudentHome (via ModuleIslandScene), so it holds no three.js
 *  code; the scene lives in circuitIslandMount.ts, fetched only when a Circuit Isle preview mounts outside Lite. Poster,
 *  overlay, controls and the Lite / reduced / failure / retry states are the shell's, unchanged. */
export function CircuitIslandPreview({ title, t, overlay }: { title: string; t: StudentCopy; overlay?: ReactNode }) {
  const prefs = useDevicePrefs();
  const host = useRef<HTMLDivElement>(null);
  const action = useRef<() => void>(() => undefined);
  const motionChanged = useRef<() => void>(() => undefined);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false), [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [retry, setRetry] = useState(0);
  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    motionChanged.current();
  };
  useEffect(() => {
    setReady(false); setFailed(false);
    const target = host.current;
    if (prefs.lite || !target) return;
    let cancelled = false, stop: () => void = () => undefined;
    const fail = () => { if (!cancelled) { setFailed(true); setReady(false); } };
    // The scene chunk loads only here (not in Lite, not before mount); it then loads three.js and the GLTFs itself.
    void import('./circuitIslandMount').then(({ startCircuitIsland }) => {
      if (cancelled) return;
      const scene = startCircuitIsland(target, {
        reducedMotion: prefs.reducedMotion, pausedRef, action, motionChanged,
        onReady: () => { if (!cancelled) setReady(true); }, onFail: fail,
      });
      stop = () => scene.dispose();
    }).catch(fail);
    return () => { cancelled = true; stop(); };
  }, [prefs.lite, prefs.reducedMotion, retry]);
  const fallback = prefs.lite || failed || !ready;
  return <div className="circuit-preview" role="group" aria-label={title} data-mode={prefs.lite || failed ? 'fallback' : '3d'} data-ready={ready}>
    {!prefs.lite && <div ref={host} className="circuit-preview-canvas" aria-hidden="true"/>}
    {fallback && <img className="circuit-preview-poster" src={poster} alt=""/>}
    {overlay}
    <div className="circuit-preview-controls">
      {ready && !failed && !prefs.lite && <button type="button" onClick={() => action.current()}>{t.circuitActivate}</button>}
      {ready && !failed && !prefs.lite && !prefs.reducedMotion && <button type="button" aria-pressed={paused} onClick={togglePause}>{paused ? t.chartPlay : t.chartPause}</button>}
      {failed && <button type="button" onClick={() => setRetry(value => value + 1)}>{t.tryAgain}</button>}
    </div>
  </div>;
}

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ChartUnit, ChartView } from './model';
import type { ChartAnchor, ChartScene, mountChart } from './scene';

/** The scene and its late-arrival timer may both finish a ride; only the first opens the destination. */
export function arriveOnce(arrive: (id: string) => void) {
  let landed = '';
  return {
    land(id: string) { if (!id || landed === id) return; landed = id; arrive(id); },
    reset() { landed = ''; },
  };
}

export function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [box, setBox] = useState({ width: 0, height: 0, outerWidth: 0 });
  useLayoutEffect(() => {
    const node = ref.current; if (!node) return;
    const read = () => {
      const width = node.clientWidth, height = node.clientHeight;
      // Mode-dependent borders change clientWidth, not the allocated border-box width. offsetWidth is the border-box
      // width and ignores transforms; the rect is a fallback for environments that do not expose it.
      const outerWidth = node.offsetWidth || node.getBoundingClientRect().width || width;
      setBox(was => was.width === width && was.height === height && was.outerWidth === outerWidth ? was : { width, height, outerWidth });
    };
    read();
    if (typeof ResizeObserver !== 'function') return;
    const watch = new ResizeObserver(read); watch.observe(node);
    return () => watch.disconnect();
  }, []);
  return [ref, box] as const;
}

type SceneOptions = NonNullable<Parameters<typeof mountChart>[7]>;
/** Shared map lifecycle: lazy load, failure fallback, pause, one arrival per ride, and complete disposal. */
export function useChartScene({ off, friend, units, highlighted, options, onArrive }: {
  off: boolean; friend: 'wun' | 'tumtum' | 'tao'; units: ChartUnit[]; highlighted?: string; options: SceneOptions; onArrive: (id: string) => void;
}) {
  const [failed, setFailed] = useState(false), [ready, setReady] = useState(false), [paused, setPaused] = useState(false);
  const [anchors, setAnchors] = useState<ChartAnchor[]>([]), [riding, setRiding] = useState('');
  const host = useRef<HTMLDivElement>(null), runtime = useRef<ChartScene | null>(null);
  const fallback = off || failed;
  const view = useMemo<ChartView>(() => ({ units, selected: riding, highlighted, path: [] }), [units, riding, highlighted]);
  const currentView = useRef(view); currentView.current = view;
  const arrive = useRef(onArrive); arrive.current = onArrive;
  const ridingTo = useRef(riding); ridingTo.current = riding;
  const landing = useRef(arriveOnce(id => arrive.current(id)));
  // Asset composition changes remount; counts and selection update the running scene without throwing its camera away.
  const assetKey = units.map(unit => `${unit.id}:${unit.scene}:${unit.cluster?.join(',')}:${unit.earned?.join(',')}:${unit.ground}:${unit.group}:${unit.tint}:${unit.flag}`).join('|');
  const { paper, freeNavigation, desert, lift, onHeading, harbour } = options;
  useEffect(() => {
    if (fallback || !host.current || typeof window.requestAnimationFrame !== 'function') return;
    let cancelled = false; setReady(false); setAnchors([]);
    void import('./scene').then(({ mountChart }) => {
      if (cancelled || !host.current) return;
      runtime.current = mountChart(host.current, friend, currentView.current,
        () => { if (!cancelled) setReady(true); }, () => { if (!cancelled) setFailed(true); },
        points => { if (!cancelled) setAnchors(points); },
        id => { if (!cancelled && id && id === ridingTo.current) landing.current.land(id); },
        { paper, freeNavigation, desert, lift, onHeading, harbour });
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; runtime.current?.dispose(); runtime.current = null; };
  }, [fallback, friend, assetKey, paper, freeNavigation, desert, lift, onHeading, harbour]);
  useEffect(() => { runtime.current?.update(view); }, [view]);
  useEffect(() => { runtime.current?.setPaused(paused); }, [paused, ready]);
  useEffect(() => {
    if (!riding) return;
    const late = window.setTimeout(() => landing.current.land(riding), 4000);
    return () => window.clearTimeout(late);
  }, [riding]);
  const go = (id: string) => {
    if (!id) return;
    if (fallback || !ready || riding === id) { arrive.current(id); return; }
    // Reset before the scene update, not in a later effect: a synchronous arrival is protected too.
    landing.current.reset(); setRiding(id);
  };
  const overview = () => { setRiding(''); runtime.current?.resetCamera(); };
  return { host, runtime, fallback, ready, anchors, riding, paused, setPaused, go, overview };
}

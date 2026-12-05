// Checkpoint 01 (Owner #10147): the Lobby's course sea lifecycle — lazy import of the WebGL scene, Lite / no-WebGL
// fallback, selection, the boat's voyage and complete disposal. The scene is presentation only: the island buttons,
// links, class and progress stay in the DOM and the course map.
import { useEffect, useRef, useState } from 'react';
import type { HarborCourse } from './harborLayout';
import type { HarborAnchor, HarborScene, HarborSceneState } from './harborScene';

/** 'lite': the learner chose Lite; 'fallback': no WebGL or the scene failed; otherwise the scene's own state. */
export type HarborSeaMode = 'lite' | HarborSceneState;

/** A real WebGL context can be made (checked once; a blocked or missing GPU gives null). */
let webglChecked: boolean | undefined;
export function webglAvailable() {
  if (webglChecked !== undefined) return webglChecked;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    webglChecked = !!(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch { webglChecked = false; }
  return webglChecked;
}
/** Tests only: forget the cached answer. */
export function resetWebglCheck() { webglChecked = undefined; }

export function useHarborScene({ lite, active, courses, selected, still, tall = false, lobby = false }: {
  /** Lite never loads a model. */
  lite: boolean;
  /** Only the Map view draws the sea. */
  active: boolean;
  courses: HarborCourse[];
  selected: string;
  /** Reduced motion: the same 3D sea, without bobbing or the voyage. */
  still: boolean;
  /** Stacked phone sea with more than four courses (harborLayout tall). */
  tall?: boolean;
  lobby?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<HarborScene | null>(null);
  const [state, setState] = useState<HarborSceneState>('loading');
  const [anchors, setAnchors] = useState<HarborAnchor[]>([]);
  const chosen = useRef(selected); chosen.current = selected;
  const webgl = webglAvailable();
  const usable = !lite && active && webgl;
  const key = courses.map(course => `${course.id}:${course.slug}:${course.locked ? 1 : 0}`).join('|');
  const list = useRef(courses); list.current = courses;

  useEffect(() => {
    if (!usable) return;
    let cancelled = false;
    setState('loading'); setAnchors([]);
    void import('./harborScene').then(({ mountHarbor }) => {
      if (cancelled || !host.current) return;
      scene.current = mountHarbor(host.current, { courses: list.current, selected: chosen.current, still, tall, lobby }, {
        onState: next => { if (!cancelled) setState(next); },
        onAnchors: points => { if (!cancelled) setAnchors(points); },
      });
    }).catch(() => { if (!cancelled) setState('fallback'); });
    return () => { cancelled = true; scene.current?.dispose(); scene.current = null; };
  }, [usable, key, still, tall, lobby]);

  useEffect(() => { scene.current?.select(selected); }, [selected]);
  // Owner #10624: the island the camera has flown to (null: the whole sea). Kept here so a remount flies back in.
  const [focused, setFocused] = useState<string | null>(null);
  useEffect(() => { scene.current?.focus(focused); }, [focused, state]);
  useEffect(() => { if (!active) setFocused(null); }, [active]);

  const mode: HarborSeaMode = lite ? 'lite' : !webgl ? 'fallback' : state;
  /** Sails the 3D boat to the island; false when there is no ready scene to sail in. */
  const sail = (id: string) => mode === 'ready' && scene.current ? scene.current.sail(id).then(() => true, () => true) : Promise.resolve(false);
  return { host, mode, anchors, sail, usable, focused, focus: setFocused };
}

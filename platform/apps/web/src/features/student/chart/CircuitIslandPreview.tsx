import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import type { StudentCopy } from '../../../i18n/student.en';
import poster from './assets/ck8-circuit/ck8-world1-banner.webp';
import nodeUrl from './assets/ck8-circuit/circuit-power-node.glb?url';
import bridgeUrl from './assets/ck8-circuit/circuit-trace-bridge.glb?url';
import './circuit-island.css';

/** Local original Circuit Isle. Poster is loading/failure/Lite only; ready mode renders actual mesh geometry. */
export function CircuitIslandPreview({ title, t, overlay }: { title: string; t: StudentCopy; overlay?: ReactNode }) {
  const prefs = useDevicePrefs();
  const host = useRef<HTMLDivElement>(null);
  const action = useRef<() => void>(() => undefined);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false), [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [retry, setRetry] = useState(0);
  pausedRef.current = paused;
  useEffect(() => {
    setReady(false); setFailed(false);
    if (prefs.lite || !host.current) return;
    let cancelled = false, contextFailed = false, cleaned = false, cleanup = () => undefined;
    void Promise.all([import('three'), import('three/addons/loaders/GLTFLoader.js'), import('./assets/ck8-circuit/island-composition.mjs'), import('./assets/ck8-circuit/circuit-state.mjs')]).then(async ([T, { GLTFLoader }, { createCircuitIsland }, { bindCircuitState }]) => {
      if (cancelled || !host.current) return;
      const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 100);
      const canvas = renderer.domElement; host.current.append(canvas);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      scene.add(new T.HemisphereLight(0xffffff, 0x302640, 2));
      const light = new T.DirectionalLight(0xffecd0, 3); light.position.set(-3, 7, 5); scene.add(light);
      let frame = 0, observer: ResizeObserver | undefined, rigs: ReturnType<typeof bindCircuitState>[] = [];
      const lost = (event: Event) => { event.preventDefault(); contextFailed = true; setFailed(true); setReady(false); cleanup(); };
      canvas.addEventListener('webglcontextlost', lost);
      const geometries = new Set<import('three').BufferGeometry>(), materials = new Set<import('three').Material>(), textures = new Set<import('three').Texture>();
      const ownedLoads = new Set<import('three').Object3D>();
      const disposeTree = (tree: import('three').Object3D) => tree.traverse(object => {
        if (!(object instanceof T.Mesh)) return;
        if (!geometries.has(object.geometry)) { geometries.add(object.geometry); object.geometry.dispose(); }
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          if (materials.has(material)) continue;
          materials.add(material);
          for (const value of Object.values(material)) if (value instanceof T.Texture && !textures.has(value)) { textures.add(value); value.dispose(); }
          material.dispose();
        }
      });
      cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        cancelAnimationFrame(frame); observer?.disconnect(); canvas.removeEventListener('webglcontextlost', lost);
        for (const rig of rigs) rig.dispose?.();
        disposeTree(scene); ownedLoads.forEach(disposeTree); ownedLoads.clear();
        renderer.dispose(); canvas.remove(); action.current = () => undefined;
      };
      try {
        const loader = new GLTFLoader();
        const load = async (url: string) => {
          const result = await loader.loadAsync(url);
          if (cancelled || contextFailed || cleaned) { disposeTree(result.scene); throw new Error('Circuit load no longer active'); }
          ownedLoads.add(result.scene); return result;
        };
        const [power, bridge] = await Promise.all([load(nodeUrl), load(bridgeUrl)]);
        if (cancelled || contextFailed || cleaned) { cleanup(); return; }
        const island = createCircuitIsland(power.scene, bridge.scene);
        scene.add(island.root);
        rigs = [island.powerNode, island.relayNode, island.bridge].map(bindCircuitState);
        const box = new T.Box3().setFromObject(island.root), center = box.getCenter(new T.Vector3());
        camera.position.copy(center).add(new T.Vector3(7, 7, 10)); camera.lookAt(center); camera.updateMatrixWorld();
        const points = Array.from({ length: 8 }, (_, i) => new T.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(camera.matrixWorldInverse));
        const resize = () => {
          if (!host.current) return;
          const width = Math.max(1, host.current.clientWidth), height = Math.max(1, host.current.clientHeight), aspect = width / height;
          const extentX = Math.max(...points.map(point => Math.abs(point.x))), extentY = Math.max(...points.map(point => Math.abs(point.y)));
          const half = Math.max(extentY, extentX / aspect) * 1.18;
          camera.left = -half * aspect; camera.right = half * aspect; camera.top = half; camera.bottom = -half; camera.updateProjectionMatrix();
          renderer.setSize(width, height); renderer.render(scene, camera);
        };
        observer = new ResizeObserver(resize); observer.observe(host.current!); resize();
        let clock = 0, last = 0, activatedAt: number | null = null;
        action.current = () => { activatedAt = clock; };
        const render = (now: number) => {
          if (cancelled || contextFailed || cleaned) return;
          const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
          if (!pausedRef.current && !document.hidden) clock += dt;
          const staticMotion = prefs.reducedMotion || document.documentElement.dataset.motion === 'calm' || pausedRef.current;
          for (const rig of rigs) rig.set(activatedAt === null ? 'idle' : 'activate', activatedAt === null ? clock : clock - activatedAt, staticMotion);
          renderer.render(scene, camera); frame = requestAnimationFrame(render);
        };
        setReady(true); frame = requestAnimationFrame(render);
      } catch { cleanup(); if (!cancelled) { setFailed(true); setReady(false); } }
    }).catch(() => { if (!cancelled) { setFailed(true); setReady(false); } });
    return () => { cancelled = true; cleanup(); };
  }, [prefs.lite, prefs.reducedMotion, retry]);
  const fallback = prefs.lite || failed || !ready;
  return <div className="circuit-preview" role="group" aria-label={title} data-mode={prefs.lite || failed ? 'fallback' : '3d'} data-ready={ready}>
    {!prefs.lite && <div ref={host} className="circuit-preview-canvas" aria-hidden="true"/>}
    {fallback && <img className="circuit-preview-poster" src={poster} alt=""/>}
    {overlay}
    <div className="circuit-preview-controls">
      {ready && !failed && !prefs.lite && <button type="button" onClick={() => action.current()}>{t.circuitActivate}</button>}
      {ready && !failed && !prefs.lite && !prefs.reducedMotion && <button type="button" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? t.chartPlay : t.chartPause}</button>}
      {failed && <button type="button" onClick={() => setRetry(value => value + 1)}>{t.tryAgain}</button>}
    </div>
  </div>;
}

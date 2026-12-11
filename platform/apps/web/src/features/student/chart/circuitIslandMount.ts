// The Circuit Isle three.js scene, split out of CircuitIslandPreview.tsx (Director 3560e6d8 / Lead fc5f039e): the
// preview shell is statically reachable from StudentHome (ModuleIslandScene), so the WebGLRenderer code must live in a
// chunk that is only fetched when a Circuit Isle preview really mounts (scripts/check-lesson-chunks.mjs). The body is the
// former effect, moved as is: same imports, frame gate, motion, context-loss and disposal rules.
import type { MutableRefObject } from 'react';
import nodeUrl from './assets/ck8-circuit/circuit-power-node.glb?url';
import bridgeUrl from './assets/ck8-circuit/circuit-trace-bridge.glb?url';

export type CircuitIslandOptions = {
  /** Reduced motion at mount time (the shell remounts when it changes). */
  reducedMotion: boolean;
  /** The Pause toggle, read on every frame. */
  pausedRef: MutableRefObject<boolean>;
  /** Filled with the Activate action once the island is drawn; reset to a no-op on cleanup. */
  action: MutableRefObject<() => void>;
  /** Filled with the motion sync (Pause toggle); reset to a no-op on cleanup. */
  motionChanged: MutableRefObject<() => void>;
  onReady(): void;
  onFail(): void;
};

/** Starts loading and drawing into `target`. `dispose()` is safe at any point: before three has loaded, while the GLTFs
 *  load (they are disposed when they arrive) and after the first frame. */
export function startCircuitIsland(target: HTMLElement, { reducedMotion, pausedRef, action, motionChanged, onReady, onFail }: CircuitIslandOptions) {
  let cancelled = false, contextFailed = false, cleaned = false, cleanup = () => undefined;
  void Promise.all([import('three'), import('three/addons/loaders/GLTFLoader.js'), import('./assets/ck8-circuit/island-composition.mjs'), import('./assets/ck8-circuit/circuit-state.mjs')]).then(async ([T, { GLTFLoader }, { createCircuitIsland }, { bindCircuitState }]) => {
    if (cancelled) return;
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 100);
    const canvas = renderer.domElement; target.append(canvas);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    scene.add(new T.HemisphereLight(0xffffff, 0x302640, 2));
    const light = new T.DirectionalLight(0xffecd0, 3); light.position.set(-3, 7, 5); scene.add(light);
    let stopDrawing: (() => void) | undefined;
    let rigs: ReturnType<typeof bindCircuitState>[] = [];
    const fail = () => { cleanup(); if (!cancelled) onFail(); };
    const lost = (event: Event) => { event.preventDefault(); contextFailed = true; fail(); };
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
      stopDrawing?.(); canvas.removeEventListener('webglcontextlost', lost);
      for (const rig of rigs) rig.dispose?.();
      disposeTree(scene); ownedLoads.forEach(disposeTree); ownedLoads.clear();
      renderer.dispose(); canvas.remove();
      action.current = motionChanged.current = () => undefined;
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
      const extentX = Math.max(...points.map(point => Math.abs(point.x))), extentY = Math.max(...points.map(point => Math.abs(point.y)));
      let sizeDirty = true, painted = false, intersecting = false;
      let frame: number | null = null, last: number | null = null;
      let clock = 0, activatedAt: number | null = null;
      const root = document.documentElement;
      const canDraw = () => !cancelled && !cleaned && !contextFailed && intersecting && !document.hidden;
      const staticMotion = () => reducedMotion || root.dataset.motion === 'calm' || pausedRef.current;
      let still = staticMotion();
      const suspend = () => {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = last = null;
      };
      // All draws, including resizes, pass through a single visibility gate.
      const requestDraw = () => {
        if (canDraw() && frame === null) frame = requestAnimationFrame(draw);
      };
      const draw = (now: number) => {
        frame = null;
        if (!canDraw()) { last = null; return; }
        const isStatic = staticMotion();
        if (!isStatic && last !== null) clock += Math.min(.05, (now - last) / 1000);
        last = isStatic ? null : now;
        try {
          if (sizeDirty) {
            const width = Math.max(1, target.clientWidth), height = Math.max(1, target.clientHeight), aspect = width / height;
            const half = Math.max(extentY, extentX / aspect) * 1.18;
            camera.left = -half * aspect; camera.right = half * aspect; camera.top = half; camera.bottom = -half; camera.updateProjectionMatrix();
            renderer.setSize(width, height);
            sizeDirty = false;
          }
          for (const rig of rigs) rig.set(activatedAt === null ? 'idle' : 'activate', activatedAt === null ? clock : clock - activatedAt, isStatic);
          renderer.render(scene, camera);
        } catch { fail(); return; }
        if (!canDraw()) return;
        if (!painted) { painted = true; onReady(); }
        if (!isStatic) requestDraw();
      };
      const syncVisibility = () => { if (canDraw()) requestDraw(); else suspend(); };
      const syncMotion = () => {
        const next = staticMotion();
        if (still === next) return;
        still = next;
        suspend();
        requestDraw();
      };
      motionChanged.current = syncMotion;
      action.current = () => { activatedAt = clock; requestDraw(); };
      const intersection = new IntersectionObserver(entries => {
        const entry = entries.at(-1);
        if (!entry) return;
        const next = entry.isIntersecting && entry.intersectionRatio > 0;
        if (intersecting === next) return;
        intersecting = next;
        syncVisibility();
      }, { threshold: [0, Number.EPSILON] });
      const resize = new ResizeObserver(() => { sizeDirty = true; requestDraw(); });
      const motion = new MutationObserver(syncMotion);
      stopDrawing = () => {
        suspend(); intersection.disconnect(); resize.disconnect(); motion.disconnect();
        document.removeEventListener('visibilitychange', syncVisibility);
      };
      intersection.observe(target);
      resize.observe(target);
      motion.observe(root, { attributes: true, attributeFilter: ['data-motion'] });
      document.addEventListener('visibilitychange', syncVisibility);
    } catch { fail(); }
  }).catch(() => { if (!cancelled) onFail(); });
  return { dispose() { cancelled = true; cleanup(); } };
}

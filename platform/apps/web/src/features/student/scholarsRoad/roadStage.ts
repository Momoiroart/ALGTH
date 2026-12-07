// HKICO E4: the route-map / cutscene three.js stage (outline §4 items 2–3, §7 concept A v2). One scene shows the gate
// models of the selected path along the lantern road; the first-time cutscene dollies the same camera over the gates
// (≤8 s, skipable by the caller). The pure layout and timeline helpers are separated so they unit-test without WebGL.
// This module is loaded only by the map/cutscene page, never during an active test-taking surface.
import * as THREE from 'three';
import { antialiasFor, createRenderLoop, type RenderLoop } from '@algorithmics/stage3d';
import { createModelDecoder, disposeModels } from '../../auth/journey/models';
import { ROAD_GATES, type RoadGate } from './roadModel';

export const ROAD_STAGE_MODEL_TIMEOUT_MS = 20_000;
export interface GatePlacement { x: number; y: number; z: number; scale: number; turn: number }
/** The lantern road runs away from the camera: gate 0 nearest, each later gate further and slightly to the side. */
export function gatePlacements(count: number): GatePlacement[] {
  return Array.from({ length: Math.max(0, count) }, (_, index) => ({
    x: index % 2 === 0 ? -0.55 : 0.55,
    y: 0,
    z: 4.4 - index * 2.2,
    scale: 1 - index * 0.04,
    turn: index % 2 === 0 ? 0.22 : -0.22,
  }));
}
/** Unique gate models of the path, in stop order (a paper list may repeat a gate only by mistake). */
export function stageGates(stops: readonly { gate: RoadGate }[]): RoadGate[] {
  const seen = new Set<RoadGate>();
  return stops.map(stop => stop.gate).filter(gate => (seen.has(gate) ? false : (seen.add(gate), true)));
}

/** The opening cutscene: the child arrives at the port, the teacher points at the three paths, the qilin lifts a lantern.
 * Kept under 8 s (outline §5) and expressed in milliseconds so the component can skip it and tests can time it. */
export const CUTSCENE_BEATS = [
  { key: 'arrive', atMs: 0, copy: { en: 'The port gate opens on the Scholar\u2019s Road.', th: 'ประตูท่าเรือเปิดสู่เส้นทางสอบหลวง' } },
  { key: 'paths', atMs: 2_600, copy: { en: 'Three paths wait: Scratch, Blockly, Python.', th: 'สามเส้นทางรออยู่: Scratch, Blockly, Python' } },
  { key: 'qilin', atMs: 5_200, copy: { en: 'The jade qilin lifts a lantern for the first gate.', th: 'กิเลนหยกชูโคมไฟให้ด่านแรก' } },
] as const;
export const CUTSCENE_TOTAL_MS = 7_800;
export const cutsceneBeatAt = (ms: number) => {
  const at = Math.min(Math.max(0, ms), CUTSCENE_TOTAL_MS);
  return CUTSCENE_BEATS.reduce((current, beat) => (at >= beat.atMs ? beat : current), CUTSCENE_BEATS[0]);
};
export const cutsceneProgress = (ms: number) => Math.min(1, Math.max(0, ms / CUTSCENE_TOTAL_MS));

export interface RoadStageOptions {
  gates: readonly RoadGate[];
  reducedMotion?: boolean;
  /** Capture mode only (harness stills): keep the drawing buffer so canvas.toDataURL returns the frame. */
  preserveDrawingBuffer?: boolean;
  /** Capture mode only: show just the focused gate (neighbours would stand in front or behind the still). */
  isolateFocus?: boolean;
  onReady?: () => void;
  onLost?: (reason: string) => void;
}
export interface RoadStage {
  readonly ready: boolean;
  focusGate(index: number): void;
  setPaused(paused: boolean): void;
  playCutscene(done?: () => void): () => void;
  dispose(): void;
}

/** Mounts the scene into `host`. Failures call `onLost` and dispose cleanly; the caller keeps its still fallback. */
export function mountRoadStage(host: HTMLElement, options: RoadStageOptions): RoadStage {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  host.append(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: options.preserveDrawingBuffer ?? false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor('#2b2440');
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#2b2440', 10, 26);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  camera.position.set(0, 2.6, 9.4);
  const look = new THREE.Vector3(0, 1.1, 0);
  camera.lookAt(look);
  scene.add(new THREE.HemisphereLight('#ffe9c4', '#3a2c4e', 1.15));
  const key = new THREE.DirectionalLight('#ffd9a0', 2.1);
  key.position.set(-5, 8, 6);
  scene.add(key);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 30), new THREE.MeshStandardMaterial({ color: '#332a45', roughness: 1 }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.02, -4);
  scene.add(road);
  const loaded: THREE.Object3D[] = [];
  const decoder = createModelDecoder();
  const abort = new AbortController();
  let disposed = false, ready = false, paused = false, focus = 0;
  let loop: RenderLoop | undefined;
  const placements = gatePlacements(options.gates.length);
  const resize = (width: number, height: number) => { camera.aspect = width / Math.max(1, height); camera.updateProjectionMatrix(); };
  const draw = () => renderer.render(scene, camera);
  /** A gate's own size decides how far the camera stands, so a tall hall and a wide qilin both frame whole. */
  const radii: number[] = [];
  /** Keep depth in the live map without making neighboring roofs compete with the focused gate. */
  const gateModels: THREE.Object3D[] = [];
  const gateMaterials: [THREE.Material, number, boolean, boolean][][] = [];
  const placeCamera = () => {
    gateModels.forEach((model, index) => {
      model.visible = !options.isolateFocus || index === focus;
      for (const [material, opacity, transparent, depthWrite] of gateMaterials[index] ?? []) {
        const faded = !options.isolateFocus && index !== focus;
        material.opacity = opacity * (faded ? (index > focus ? 0.22 : 0.12) : 1);
        material.transparent = faded || transparent;
        material.depthWrite = !faded && depthWrite;
      }
    });
    const index = Math.min(focus, Math.max(0, placements.length - 1));
    const spot = placements[index] ?? placements[0];
    if (!spot) return;
    const distance = Math.max(4.6, (radii[index] ?? 1.4) * 2.6);
    camera.position.set(spot.x * 0.4, 2.6 + distance * 0.12, spot.z + distance);
    look.set(spot.x, 1.1, spot.z);
    camera.lookAt(look);
  };
  const load = async () => {
    const timeout = setTimeout(() => abort.abort(), ROAD_STAGE_MODEL_TIMEOUT_MS);
    try {
      await Promise.all(options.gates.map(async (gate, index) => {
        const response = await fetch(ROAD_GATES[gate].model, { signal: abort.signal, credentials: 'omit' });
        if (!response.ok) throw new Error('road-stage-model');
        const parsed = await decoder.parse(await response.arrayBuffer());
        if (disposed) { disposeModels([parsed.scene]); return; }
        const model = parsed.scene;
        model.name = `road-gate-${gate}`;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const scale = size.y > 0 ? Math.min(2.4 / size.y, 3.2 / Math.max(size.x, size.z, 0.001)) : 1;
        model.scale.setScalar(scale);
        radii[index] = size.length() * 0.5 * scale;
        const spot = placements[index] ?? placements[0]!;
        model.position.set(spot.x, spot.y, spot.z);
        model.rotation.y = spot.turn;
        scene.add(model);
        loaded.push(model);
        gateModels[index] = model;
        const materials = new Set<THREE.Material>();
        model.traverse(node => {
          const mesh = node as THREE.Mesh;
          if (mesh.isMesh) for (const material of [mesh.material].flat()) materials.add(material);
        });
        gateMaterials[index] = [...materials].map(m => [m, m.opacity, m.transparent, m.depthWrite]);
      }));
      if (disposed) return;
      ready = true;
      placeCamera();
      options.onReady?.();
      loop?.wake();
    } catch {
      if (!disposed) options.onLost?.('road-stage-load');
    } finally {
      clearTimeout(timeout);
    }
  };
  try {
    loop = createRenderLoop({
      canvas, renderer, draw, resize,
      onLost: reason => { options.onLost?.(reason); },
      deferProbe: true,
    });
    if (options.reducedMotion) loop.idle(null);
    else {
      let sway = 0;
      loop.idle(dt => {
        if (paused || !ready) return;
        sway += dt * 0.0004;
        camera.position.x = placements[Math.min(focus, placements.length - 1)]?.x * 0.4 + Math.sin(sway) * 0.08;
        camera.lookAt(look);
      });
    }
    resize(host.clientWidth || 1, host.clientHeight || 1);
    void load().then(() => loop?.probe());
  } catch {
    options.onLost?.('road-stage-webgl');
  }
  return {
    get ready() { return ready; },
    focusGate(index) { focus = Math.max(0, Math.min(index, Math.max(0, placements.length - 1))); if (ready) { placeCamera(); loop?.wake(); } },
    setPaused(value) { paused = value; },
    playCutscene(done) {
      if (!loop || disposed) { done?.(); return () => {}; }
      let playing = true;
      const started = performance.now();
      loop.animate(() => {
        if (disposed || !playing) return false;
        const ms = performance.now() - started;
        const t = cutsceneProgress(ms);
        camera.position.set(0, 2.6 + Math.sin(t * Math.PI) * 0.5, 9.4 - t * 3.2);
        camera.lookAt(look);
        if (ms >= CUTSCENE_TOTAL_MS) { playing = false; placeCamera(); done?.(); return false; }
        return true;
      });
      return () => {
        if (!playing || disposed) return;
        playing = false;
        placeCamera();
        loop?.wake();
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      abort.abort();
      loop?.dispose();
      disposeModels(loaded);
      renderer.dispose();
      canvas.remove();
    },
  };
}

// HKICO E4: the route-map / cutscene three.js stage (outline §4 items 2–3, §7 concept A v2). One scene shows the gate
// models of the selected path along the lantern road; the first-time cutscene dollies the same camera over the gates
// (≤8 s, skipable by the caller). The pure layout and timeline helpers are separated so they unit-test without WebGL.
// This module is loaded only by the map/cutscene page, never during an active test-taking surface.
import * as THREE from 'three';
import { antialiasFor, createRenderLoop, type RenderLoop } from '@algorithmics/stage3d';
import { createModelDecoder, disposeModels } from '../../auth/journey/models';
import { pairAt, type RoadArt } from './roadArt';
import { ROAD_GATES, type RoadGate } from './roadModel';

export const ROAD_STAGE_MODEL_TIMEOUT_MS = 20_000;
// CP-HK1. Local +X runs from the near landing to the far landing, Y=0 at water.
const radius = 1.24;
const deck = 0.24;
const span = 1.6;
const half = span / 2;
const yaw = Math.PI * 0.238;
export function islandPair() {
  const axis = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  return [-1, 1].map(side => ({
    centre: axis.clone().multiplyScalar(side * (half + radius - 0.1)),
    landing: axis.clone().multiplyScalar(side * half),
  }));
}

function stoneBridge() {
  const arch = new THREE.Shape();
  arch.moveTo(-half, deck);
  arch.quadraticCurveTo(0, 0.84, half, deck);
  arch.lineTo(half, 0);
  arch.lineTo(0.62, 0);
  arch.bezierCurveTo(0.54, 0.54, -0.54, 0.54, -0.62, 0);
  arch.lineTo(-half, 0);
  arch.closePath();
  const geometry = new THREE.ExtrudeGeometry(arch, { depth: 0.44, bevelSize: 0.015, bevelThickness: 0.015 });
  geometry.translate(0, 0, -0.22);
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0xe8c997 }));
}

function island(centre: THREE.Vector3) {
  const base = new THREE.Group();
  base.position.copy(centre);
  const disc = (top: number, bottom: number, height: number, y: number, color: number) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 14),
      new THREE.MeshStandardMaterial({ color, flatShading: true }));
    mesh.position.y = y;
    base.add(mesh);
  };
  disc(radius + 0.08, radius + 0.08, 0.012, 0.01, 0x376e78);
  disc(radius, radius - 0.12, 0.19, 0.095, 0x90755d);
  disc(radius, radius, 0.05, deck - 0.025, 0xb5c878);
  return base;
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
  preserveDrawingBuffer?: boolean;
  art?: RoadArt;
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
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-4, 4, 4, -4, 0.1, 60);
  const look = new THREE.Vector3(0, 0.7, 0);
  camera.position.set(0, 9.7, 10);
  camera.lookAt(look);
  scene.add(new THREE.HemisphereLight(0xfff5e0, 0x73849e, 1.55));
  const key = new THREE.DirectionalLight(0xffe3af, 2.1);
  key.position.set(-5, 8, 6);
  scene.add(key);
  const water = new THREE.PlaneGeometry(50, 50, 1, 40);
  water.rotateX(-Math.PI / 2);
  const colours = [];
  for (let i = 0; i < water.attributes.position.count; i++) {
    const t = THREE.MathUtils.smoothstep(water.attributes.position.getZ(i), -5, 5);
    colours.push(...new THREE.Color(0xb9e3ce).lerp(new THREE.Color(0x205471), t).toArray());
  }
  water.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  scene.add(new THREE.Mesh(water, new THREE.MeshBasicMaterial({ vertexColors: true })));
  const islands = islandPair();
  const pair = new THREE.Group();
  const pads = islands.map(point => island(point.centre));
  pair.add(...pads);
  scene.add(pair);
  const models = new Map<RoadGate, THREE.Object3D>();
  const decoder = createModelDecoder();
  const abort = new AbortController();
  let disposed = false, ready = false, paused = false, focus = 0;
  let loop: RenderLoop | undefined;
  let aspect = 1;
  function fitPair() {
    // Project only the two visible pads, the bridge and their mounted models into camera space.
    pair.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    const bounds = new THREE.Box3();
    pair.traverseVisible(node => {
      if (!(node instanceof THREE.Mesh)) return;
      const geometry = node.geometry;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      const transform = new THREE.Matrix4().multiplyMatrices(camera.matrixWorldInverse, node.matrixWorld);
      bounds.union(geometry.boundingBox.clone().applyMatrix4(transform));
    });
    if (bounds.isEmpty()) return;
    const halfWidth = Math.max(Math.abs(bounds.min.x), Math.abs(bounds.max.x));
    const halfHeight = 1.06 * Math.max(Math.abs(bounds.min.y), Math.abs(bounds.max.y), halfWidth / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.bottom = -halfHeight;
    camera.top = halfHeight;
    camera.updateProjectionMatrix();
  }
  const resize = (width: number, height: number) => {
    aspect = Math.max(1, width) / Math.max(1, height);
    fitPair();
  };
  const draw = () => renderer.render(scene, camera);
  function placePair() {
    const gates = pairAt(options.gates, focus);
    pads.forEach((pad, i) => { pad.visible = !!gates[i]; });
    for (const [gate, model] of models) {
      const i = gates.indexOf(gate);
      model.visible = i !== -1;
      if (i !== -1) {
        model.position.copy(islands[i].centre);
        model.position.y = deck;
        model.rotation.y = i ? -0.3 : 0.44;
      }
    }
    fitPair();
  }
  async function fetchModel(url: string) {
    const response = await fetch(url, { signal: abort.signal, credentials: 'omit' });
    if (!response.ok) throw Error('road-stage-model');
    const { scene: model } = await decoder.parse(await response.arrayBuffer());
    if (disposed) { disposeModels([model]); throw Error('road-stage-disposed'); }
    return model;
  }
  const load = async () => {
    const timeout = setTimeout(() => abort.abort(), ROAD_STAGE_MODEL_TIMEOUT_MS);
    try {
      const asset = options.art?.bridge;
      const bridge = asset ? await fetchModel(asset.url) : stoneBridge();
      if (disposed) { disposeModels([bridge]); return; }
      bridge.rotation.y = yaw;
      if (asset) bridge.scale.setScalar(span / asset.span);
      bridge.visible = options.gates.length >= 2;
      pair.add(bridge);
      await Promise.all([...new Set(options.gates)].map(async gate => {
        const model = await fetchModel(ROAD_GATES[gate].model);
        if (disposed) { disposeModels([model]); return; }
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const centre = box.getCenter(new THREE.Vector3());
        model.position.sub(new THREE.Vector3(centre.x, box.min.y, centre.z));
        const mount = new THREE.Group();
        mount.add(model);
        mount.scale.setScalar(Math.min(1.85 / size.y, 1.92 / Math.max(size.x, size.z)));
        pair.add(mount);
        models.set(gate, mount);
      }));
      if (disposed) return;
      placePair();
      ready = true;
      loop?.wake();
      options.onReady?.();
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
    loop.idle(null);
    resize(host.clientWidth || 1, host.clientHeight || 1);
    void load().then(() => loop?.probe());
  } catch {
    options.onLost?.('road-stage-webgl');
  }
  return {
    get ready() { return ready; },
    focusGate(index) {
      focus = Math.max(0, Math.min(index, options.gates.length - 1));
      if (ready) { placePair(); loop?.wake(); }
    },
    setPaused(value) { paused = value; },
    playCutscene(done) {
      if (!loop || disposed || options.reducedMotion) { done?.(); return () => {}; }
      let playing = true;
      const started = performance.now();
      loop.animate(() => {
        if (disposed || !playing) return false;
        if (paused) return true;
        const ms = performance.now() - started;
        const t = cutsceneProgress(ms);
        camera.zoom = 1 - 0.06 * Math.sin(t * Math.PI);
        camera.updateProjectionMatrix();
        if (ms >= CUTSCENE_TOTAL_MS) { playing = false; done?.(); return false; }
        return true;
      });
      return () => {
        if (!playing || disposed) return;
        playing = false;
        camera.zoom = 1;
        camera.updateProjectionMatrix();
        loop?.wake();
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      abort.abort();
      loop?.dispose();
      disposeModels([scene]);
      renderer.dispose();
      canvas.remove();
    },
  };
}

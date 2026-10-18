import { SHARED_MODEL_URLS } from '@algorithmics/lantern-art/models';
// Loaded only by the optional scene, never by the immediate sign-in shell.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import basisJS from 'three/addons/libs/basis/basis_transcoder.js?url';
import basisWasm from 'three/addons/libs/basis/basis_transcoder.wasm?url';

export const MODEL_NAMES = ['dock', 'meadow', 'garden', 'sprout', 'train', 'fog', 'beacon', 'boat', 'engine', 'carriage', 'wun', 'young', 'tumtum', 'tao', 'mok', 'traveller', 'route'] as const;
export type ModelName = typeof MODEL_NAMES[number];
// One inventory drives both actual requests and the complete-transfer budget test.
export const MODEL_FILES = {
  dock: 'island-world-r12/dock.glb', meadow: 'island-world-r12/meadow.glb', garden: 'island-world-r12/garden.glb',
  train: 'island-world-r12/train.glb', fog: 'island-world-r12/fog.glb', beacon: 'island-world-r12/beacon.glb',
  boat: 'runtime/boat.glb', sprout: 'island-world-r12/sprout.glb', engine: 'shared/engine.glb', carriage: 'shared/cart.glb',
  wun: 'characters-r2/wun.glb', tumtum: 'characters-r2/tumtum.glb', tao: 'characters-r2/tao.glb', mok: 'characters-r2/mok.glb',
  young: 'slime-r2/young.glb', traveller: 'shared/explorer.glb', route: 'island-world-r12/route.glb',
} satisfies Record<ModelName, string>;
// A4's narrow glob (only what MODEL_FILES selects is bundled); the engine, cart and explorer come from the shared package (A3).
const localModels = import.meta.glob([
  './assets/{characters-r2,island-world-r12,slime-r2}/*.glb',
  './assets/runtime/boat.glb',
], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export type JourneyModels = Record<ModelName, GLTF>;

export function modelUrl(name: ModelName): string {
  const url = name in SHARED_MODEL_URLS
    ? SHARED_MODEL_URLS[name as keyof typeof SHARED_MODEL_URLS]
    : localModels[`./assets/${MODEL_FILES[name]}`];
  if (!url) throw new Error('journey-model-missing');
  return url;
}

/** One transcoder for a mounted journey; stop requests own their fetches and parsed assets. */
export function createModelDecoder(renderer: THREE.WebGLRenderer) {
  const manager = new THREE.LoadingManager();
  manager.setURLModifier(url => url.endsWith('basis_transcoder.js') ? basisJS : url.endsWith('basis_transcoder.wasm') ? basisWasm : url);
  const ktx = new KTX2Loader(manager).setTranscoderPath('journey-basis/').setWorkerLimit(1).detectSupport(renderer);
  const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx);
  return { parse: (bytes: ArrayBuffer) => loader.parseAsync(bytes, ''), dispose: () => ktx.dispose() };
}

/** Keep only visible-stop textures resident on the GPU. dispose() releases the
 * GPU allocation but retains the decoded source for re-upload on a return trip.
 * Final disposeModels still closes image sources when the journey unmounts. */
export function evictHiddenTextures(roots: THREE.Object3D[], world: THREE.Object3D) {
  const active = new Set<THREE.Texture>(), all = new Set<THREE.Texture>();
  const collect = (node: THREE.Object3D, into: Set<THREE.Texture>) => {
    const mesh = node as THREE.Mesh;
    for (const material of mesh.material ? Array.isArray(mesh.material) ? mesh.material : [mesh.material] : []) {
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) into.add(value);
    }
  };
  world.traverseVisible(node => collect(node, active));
  roots.forEach(root => root.traverse(node => collect(node, all)));
  all.forEach(texture => { if (!active.has(texture)) texture.dispose(); });
}

/** Shared clones have shared buffers/textures. Release each resource once. */
export function disposeModels(roots: THREE.Object3D[]) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
  const skeletons = new Set<THREE.Skeleton>();
  for (const root of roots) root.traverse(node => {
    const mesh = node as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) skeletons.add((mesh as THREE.SkinnedMesh).skeleton);
    for (const material of mesh.material ? Array.isArray(mesh.material) ? mesh.material : [mesh.material] : []) {
      materials.add(material);
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
    }
  });
  geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
  skeletons.forEach(s => s.dispose());
  textures.forEach(t => { t.dispose(); const image = t.source?.data as { close?: () => void } | undefined; image?.close?.(); });
}

export type ModelRequest = { promise: Promise<JourneyModels>; dispose: () => void };
export function loadJourneyModels(renderer: THREE.WebGLRenderer): ModelRequest {
  return loadModels(renderer, MODEL_NAMES);
}
/** A lobby mounts only its dock, boat and current island/friend. */
export function loadModels<T extends ModelName>(renderer: THREE.WebGLRenderer, names: readonly T[]) {
  const abort = new AbortController(), manager = new THREE.LoadingManager();
  manager.setURLModifier(url => url.endsWith('basis_transcoder.js') ? basisJS : url.endsWith('basis_transcoder.wasm') ? basisWasm : url);
  const ktx = new KTX2Loader(manager).setTranscoderPath('journey-basis/').setWorkerLimit(1).detectSupport(renderer);
  const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx);
  const loaded: THREE.Object3D[] = [];
  let disposed = false, lost = () => {};
  // A lost context fails the request now; the scenes' 20 s timers stay only as the last safety net.
  const contextLost = new Promise<never>((_, reject) => { lost = () => reject(new Error('journey-context-lost')); });
  const canvas = renderer.domElement as HTMLCanvasElement | undefined;
  canvas?.addEventListener('webglcontextlost', lost);
  const dispose = () => { if (disposed) return; disposed = true; canvas?.removeEventListener('webglcontextlost', lost); abort.abort(); ktx.dispose(); disposeModels(loaded); loaded.length = 0; };
  const promise = Promise.race([contextLost, Promise.all(names.map(async name => {
    const url = modelUrl(name);
    const response = await fetch(url, { signal: abort.signal, credentials: 'omit' });
    if (!response.ok) throw new Error('journey-model-unavailable');
    const data = await loader.parseAsync(await response.arrayBuffer(), '');
    if (disposed) { disposeModels([data.scene]); throw new Error('journey-disposed'); }
    loaded.push(data.scene);
    return [name, data] as const;
  })).then(entries => Object.fromEntries(entries) as Record<T, GLTF>)])
    .then(models => { canvas?.removeEventListener('webglcontextlost', lost); return models; }, error => { dispose(); throw error; });
  return { promise, dispose };
}

/** The thin inverted hull uses the same skeleton as the approved character. */
export function outlineCharacter(root: THREE.Object3D) {
  const hulls: THREE.Mesh[] = [];
  const meshes: THREE.Mesh[] = [];
  root.traverse(node => { if ((node as THREE.Mesh).isMesh) meshes.push(node as THREE.Mesh); });
  for (const mesh of meshes) {
    const material = new THREE.ShaderMaterial({
      uniforms: { ink: { value: new THREE.Color('#715348') } }, side: THREE.BackSide,
      vertexShader: `#include <common>
        #include <skinning_pars_vertex>
        void main() {
          #include <beginnormal_vertex>
          #include <skinbase_vertex>
          #include <skinnormal_vertex>
          #include <begin_vertex>
          #include <skinning_vertex>
          vec4 viewPosition = modelViewMatrix * vec4(transformed, 1.0);
          // Expand only the silhouette and keep the hull behind the painted skin.
          // A full XYZ extrusion pushed backfaces through thin hats and apron seams.
          vec3 viewNormal = normalize(normalMatrix * objectNormal);
          viewPosition.xy += viewNormal.xy * 0.008;
          viewPosition.z -= 0.012;
          gl_Position = projectionMatrix * viewPosition;
        }`,
      fragmentShader: 'uniform vec3 ink; void main() { gl_FragColor = vec4(ink, 1.0);\n#include <colorspace_fragment>\n}',
    });
    const hull = mesh.clone(false); hull.material = material; hull.name = `${mesh.name}-outline`;
    if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
      const original = mesh as THREE.SkinnedMesh, skin = hull as THREE.SkinnedMesh;
      skin.bindMode = original.bindMode; skin.bind(original.skeleton, original.bindMatrix);
    }
    hulls.push(hull);
    // A sibling retains the original's transform and does not scale bone origins.
    mesh.parent!.add(hull);
  }
  return hulls;
}

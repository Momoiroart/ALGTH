// C10b: the HKICO desert map's own models (Blender-built, art/desert-map-r1). Loaded only by the optional chart scene and
// only for a map that shows the desert, so the sea maps fetch nothing new. Mirrors journey/models' loadModels.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { hallFor } from '../harbor/hkicoHall';
import type { DesertModel } from './desertPlaces';

/** The chart's desert models plus the Lobby's Coding Knight headland (HARBOR-10328 A1 v2; its own budget in harborHeadland.test.ts). */
export type ChartModel = DesertModel | 'headland';

// The Coding Knight lantern island (Owner findings 4/7, 1 Dec) is a Blender chart model too; it lives with the sea-map art.
const files = import.meta.glob(['./assets/desert-map-r1/*.glb', './assets/sea-map-r1/knight.glb', './assets/harbor-10328/headland.glb'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export function desertModelUrl(name: ChartModel): string {
  // HARBOR-10328 A1 v2: the Lobby's Coding Knight lantern headland (Engineer pack, Tripo job 882c589d…, Blender-reduced).
  const url = name === 'hkico-hall' ? hallFor('hkico-papers')?.model
    : files[`./assets/desert-map-r1/${name}.glb`] ?? files[`./assets/sea-map-r1/${name}.glb`] ?? files[`./assets/harbor-10328/${name}.glb`];
  if (!url) throw new Error('desert-model-missing');
  return url;
}

/** Shared clones share buffers and textures: release each once. */
function release(roots: THREE.Object3D[]) {
  const owned = new Set<{ dispose(): void }>();
  for (const root of roots) root.traverse(node => {
    const mesh = node as THREE.Mesh; if (mesh.geometry) owned.add(mesh.geometry);
    for (const material of mesh.material ? Array.isArray(mesh.material) ? mesh.material : [mesh.material] : []) {
      owned.add(material); for (const value of Object.values(material)) if (value instanceof THREE.Texture) owned.add(value);
    }
  });
  owned.forEach(each => each.dispose());
}

export function loadDesertModels<T extends ChartModel>(names: readonly T[]) {
  const abort = new AbortController(), loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), loaded: THREE.Object3D[] = [];
  let disposed = false;
  const dispose = () => { if (disposed) return; disposed = true; abort.abort(); release(loaded); loaded.length = 0; };
  const promise = Promise.all(names.map(async name => {
    const response = await fetch(desertModelUrl(name), { signal: abort.signal, credentials: 'omit' });
    if (!response.ok) throw new Error('desert-model-unavailable');
    const data = await loader.parseAsync(await response.arrayBuffer(), '');
    if (disposed) { release([data.scene]); throw new Error('desert-disposed'); }
    loaded.push(data.scene); return [name, data] as const;
  })).then(entries => Object.fromEntries(entries) as Record<T, GLTF>, error => { dispose(); throw error; });
  return { promise, dispose };
}

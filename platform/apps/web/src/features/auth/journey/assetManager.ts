import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { createModelDecoder, disposeModels, modelUrl, type JourneyModels, type ModelName } from './models';

export const STOP_MODELS = [['dock'], ['meadow', 'wun', 'young'], ['garden', 'tumtum', 'sprout'], ['train', 'tao', 'engine', 'carriage'], ['fog', 'mok'], ['beacon']] as const;
export type StopIndex = 0 | 1 | 2 | 3 | 4 | 5;
export type CoreModels = Pick<JourneyModels, 'boat' | 'traveller' | 'route'>;
export type StopAssets = { [I in StopIndex]: { index: I; models: Pick<JourneyModels, typeof STOP_MODELS[I][number]> } }[StopIndex];
const MIB = 1024 * 1024;
// Core + redesigned garden is the largest texture load measured here (26.94 MiB including FX).
export const PREFETCH_LIMIT = 2 * MIB, TEXTURE_LIMIT = 27 * MIB, DECODED_LIMIT = 32 * MIB;
const FX_TEXTURE_RESERVE = 256 * 1024;
export class AssetCancelled extends Error { constructor() { super('journey-request-superseded'); } }
export interface AssetTransport {
  read(name: ModelName, signal: AbortSignal): Promise<ArrayBuffer>;
  parse(bytes: ArrayBuffer): Promise<GLTF>;
  dispose(): void;
}
const transportFor = (): AssetTransport => {
  const decoder = createModelDecoder();
  return { ...decoder, async read(name, signal) {
    const response = await fetch(modelUrl(name), { signal, credentials: 'omit' });
    if (!response.ok) throw new Error('journey-model-unavailable');
    return response.arrayBuffer();
  } };
};

/** Conservative payload estimates, not a claim about total browser/driver process memory. */
export function residentBytes(models: readonly GLTF[]) {
  const textures = new Set<THREE.Texture>(), buffers = new Set<ArrayBufferLike>();
  for (const asset of models) {
    asset.scene.traverse(node => {
      const mesh = node as THREE.Mesh; if (!mesh.isMesh) return;
      for (const attribute of [...Object.values(mesh.geometry.attributes), ...Object.values(mesh.geometry.morphAttributes).flat(), mesh.geometry.index]) {
        if (!attribute) continue;
        const a = attribute as THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
        const array = 'data' in a ? a.data.array : a.array;
        buffers.add(array.buffer);
      }
      const skin = node as THREE.SkinnedMesh;
      if (skin.isSkinnedMesh && skin.skeleton.boneMatrices) buffers.add(skin.skeleton.boneMatrices.buffer);
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
      }
    });
    for (const clip of asset.animations) for (const track of clip.tracks) { buffers.add(track.times.buffer); buffers.add(track.values.buffer); }
  }
  let textureBytes = 0;
  for (const texture of textures) {
    const image = texture.image as { width?: number; height?: number } | undefined;
    if (!image?.width || !image.height) throw new Error('journey-texture-size-unavailable');
    textureBytes += Math.ceil(image.width * image.height * 4 * 4 / 3);
  }
  return { textureBytes, decodedBytes: textureBytes + [...buffers].reduce((sum, buffer) => sum + buffer.byteLength, 0) };
}

export interface JourneyAssets {
  core: Promise<CoreModels>;
  prepare(index: StopIndex): void;
  activate(index: StopIndex): Promise<StopAssets>;
  release(): void;
  retry(index: StopIndex): void;
  cancelPending(): void;
  dispose(): void;
}

/** One live stop, one compressed look-ahead, one serial decode queue. HTTP cache handles return trips. */
export function createJourneyAssets(_renderer: THREE.WebGLRenderer, transport = transportFor()): JourneyAssets {
  let disposed = false, generation = 0;
  let queue = Promise.resolve();
  const coreAbort = new AbortController();
  let common: CoreModels | undefined, active: StopAssets | undefined;
  type Payloads = [ModelName, ArrayBuffer][];
  type Pending = { index: StopIndex; generation: number; abort: AbortController; payloads: Payloads; bytes: Promise<Payloads>; activation?: Promise<StopAssets>; timer: ReturnType<typeof setTimeout> };
  let pending: Pending | undefined;
  const alive = () => !disposed;
  const serial = <T,>(work: () => Promise<T>): Promise<T> => {
    const result = queue.then(work); queue = result.then(() => undefined, () => undefined); return result;
  };
  const decode = async (bytes: [ModelName, ArrayBuffer][], current: () => boolean) => {
    const loaded: [ModelName, GLTF][] = [];
    try {
      for (const [name, buffer] of bytes) {
        if (!current()) throw new AssetCancelled();
        const asset = await transport.parse(buffer); loaded.push([name, asset]);
        if (!current()) throw new AssetCancelled();
      }
      return Object.fromEntries(loaded);
    } catch (error) { disposeModels(loaded.map(([, asset]) => asset.scene)); throw error; }
    finally { bytes.length = 0; }
  };
  const read = async (names: readonly ModelName[], abort: AbortController, bytes: Payloads = []) => {
    // Sequential responses bound the compressed buffer even if a future asset exceeds its manifest allowance.
    let total = 0;
    try {
      for (const name of names) {
        if (abort.signal.aborted || disposed) throw new AssetCancelled();
        const buffer = await transport.read(name, abort.signal);
        if (abort.signal.aborted || disposed) throw new AssetCancelled();
        total += buffer.byteLength;
        if (total > PREFETCH_LIMIT) throw new Error('journey-prefetch-budget');
        bytes.push([name, buffer]);
      }
      return bytes;
    } catch (error) { bytes.length = 0; throw error; }
  };
  const checkBudget = (models: GLTF[]) => {
    const bytes = residentBytes(models);
    if (bytes.textureBytes + FX_TEXTURE_RESERVE > TEXTURE_LIMIT || bytes.decodedBytes > DECODED_LIMIT) throw new Error('journey-residency-budget');
  };
  const core = read(['boat', 'traveller', 'route'], coreAbort).then(bytes => serial(() => decode(bytes, alive))).then(models => {
    const loaded = models as CoreModels;
    try { if (disposed) throw new AssetCancelled(); checkBudget(Object.values(loaded)); } catch (error) { disposeModels(Object.values(loaded).map(asset => asset.scene)); throw error; }
    common = loaded; return loaded;
  });
  void core.catch(() => {});
  const cancel = () => { generation++; if (pending) { pending.abort.abort(); pending.payloads.length = 0; clearTimeout(pending.timer); pending = undefined; } };
  const prepare = (index: StopIndex) => {
    if (disposed || pending?.index === index || active?.index === index) return;
    cancel();
    const abort = new AbortController(), payloads: Payloads = [];
    const item: Pending = { index, generation, abort, payloads, bytes: read(STOP_MODELS[index], abort, payloads), timer: setTimeout(() => { abort.abort(); payloads.length = 0; }, 20_000) };
    pending = item; void item.bytes.catch(() => {});
  };
  const release = () => { if (active) { disposeModels(Object.values(active.models).map(asset => asset.scene)); active = undefined; } };
  return {
    core, prepare, release, cancelPending: cancel,
    retry(index) { cancel(); prepare(index); },
    activate(index) {
      if (disposed) return Promise.reject(new AssetCancelled());
      if (active?.index === index) return Promise.resolve(active);
      prepare(index); const item = pending!;
      if (item.activation) return item.activation;
      const current = () => !disposed && item.generation === generation && !item.abort.signal.aborted;
      item.activation = Promise.all([core, item.bytes]).then(([, bytes]) => serial(async () => {
        if (!current()) throw new AssetCancelled();
        if (active) throw new Error('journey-release-before-activate');
        const models = await decode(bytes, current);
        try { if (!current()) throw new AssetCancelled(); checkBudget([...Object.values(common!), ...Object.values(models)]); }
        catch (error) { disposeModels(Object.values(models).map(asset => asset.scene)); throw error; }
        active = { index, models } as StopAssets;
        clearTimeout(item.timer); if (pending === item) pending = undefined; return active;
      })).catch(error => { item.abort.abort(); item.payloads.length = 0; clearTimeout(item.timer); throw error; });
      return item.activation;
    },
    dispose() {
      if (disposed) return;
      disposed = true; cancel(); coreAbort.abort(); release();
      if (common) { disposeModels(Object.values(common).map(asset => asset.scene)); common = undefined; }
      // A parser has no abort API. Let its stale result dispose before terminating its worker.
      void queue.then(() => transport.dispose());
    },
  };
}

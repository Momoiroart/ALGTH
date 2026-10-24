import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { disposeWorldAsset } from './worldEnvironment';

/** Each mount owns this download and decoded tree; no shared resource cache. */
export async function loadWorldAsset(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`World asset request failed: ${response.status}`);
  const bytes = await response.arrayBuffer();
  signal.throwIfAborted();
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, new URL('.', url).href);
  // Decoding cannot be cancelled: release its result if the host went away meanwhile.
  if (signal.aborted) { disposeWorldAsset(gltf.scene); signal.throwIfAborted(); }
  return gltf;
}

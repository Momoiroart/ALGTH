import { afterEach, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { createJourneyAssets, residentBytes, STOP_MODELS, PREFETCH_LIMIT, type AssetTransport } from './assetManager';
import { MODEL_NAMES, type ModelName } from './models';

const pending = <T,>() => { let resolve!: (value: T) => void, reject!: (error: Error) => void; const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; }); return {promise, resolve, reject}; };
const settle = async () => { for (let n = 0; n < 30; n++) await Promise.resolve(); };
const managers: ReturnType<typeof createJourneyAssets>[] = [];
afterEach(() => { managers.forEach(manager => manager.dispose()); managers.length = 0; });
function harness() {
  const parsed: {name: ModelName; asset: GLTF; dispose: ReturnType<typeof vi.spyOn>}[] = [];
  const read = vi.fn(async (name: ModelName, _signal: AbortSignal): Promise<ArrayBuffer> => new Uint8Array([MODEL_NAMES.indexOf(name)]).buffer);
  const parse = vi.fn(async (bytes: ArrayBuffer) => {
    const name = MODEL_NAMES[new Uint8Array(bytes)[0]!]!;
    const geometry = new THREE.BoxGeometry(1, 1, 1), scene = new THREE.Group(); scene.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial()));
    const asset = {scene, animations: []} as unknown as GLTF;
    parsed.push({name, asset, dispose: vi.spyOn(geometry, 'dispose')}); return asset;
  });
  const transport: AssetTransport = {read, parse, dispose: vi.fn()};
  const manager = createJourneyAssets({} as THREE.WebGLRenderer, transport); managers.push(manager);
  return {manager, read, parse, transport, parsed};
}
it('starts with only the core, prefetches compressed stop bytes, then decodes a complete stop', async () => {
  const h = harness(); await h.manager.core;
  expect(h.read.mock.calls.map(c => c[0])).toEqual(['boat', 'traveller']);
  h.manager.prepare(2); await settle();
  expect(h.parsed.map(row => row.name)).toEqual(['boat', 'traveller']);
  const garden = await h.manager.activate(2);
  expect(Object.keys(garden.models)).toEqual([...STOP_MODELS[2]]);
  h.manager.prepare(3); await settle();
  expect(h.parsed.map(row => row.name)).not.toContain('train');
  await expect(h.manager.activate(3)).rejects.toThrow('release-before-activate');
  expect(h.parsed.find(row => row.name === 'garden')!.dispose).not.toHaveBeenCalled();
  h.manager.release(); h.manager.retry(3); await h.manager.activate(3);
  expect(h.parsed.find(row => row.name === 'garden')!.dispose).toHaveBeenCalledOnce();
  expect(h.parsed.find(row => row.name === 'boat')!.dispose).not.toHaveBeenCalled();
});
it('serializes parsing and rejects a stale stop even when its parser cannot abort', async () => {
  const h = harness(); await h.manager.core;
  const gate = pending<GLTF>(), original = h.parse.getMockImplementation()!;
  let stale!: GLTF;
  h.parse.mockImplementationOnce(async bytes => { stale = await original(bytes); await gate.promise; return stale; });
  const abandoned = h.manager.activate(2); const rejected = expect(abandoned).rejects.toThrow('superseded');
  await settle(); expect(h.parsed.at(-1)!.name).toBe('garden');
  const next = h.manager.activate(4); await settle();
  expect(h.parsed.some(row => row.name === 'fog')).toBe(false);
  gate.resolve(stale); await rejected;
  expect((await next).index).toBe(4);
  expect(h.parsed.find(row => row.name === 'garden')!.dispose).toHaveBeenCalledOnce();
  expect(h.parsed.some(row => row.name === 'tumtum')).toBe(false);
});
it('aborts superseded network requests, permits explicit local retry and reloads a released stop', async () => {
  const h = harness(); await h.manager.core;
  h.read.mockRejectedValueOnce(new Error('offline'));
  await expect(h.manager.activate(1)).rejects.toThrow('offline');
  h.manager.retry(1); await h.manager.activate(1); h.manager.release();
  await h.manager.activate(1);
  expect(h.parsed.filter(row => row.name === 'wun')).toHaveLength(2);
  h.manager.release(); h.manager.prepare(2); const signal = h.read.mock.calls.at(-1)![1];
  h.manager.prepare(4); expect(signal.aborted).toBe(true);
  await h.manager.activate(4);
});
it('disposes late decoded roots and common assets once after unmount', async () => {
  const h = harness(); await h.manager.core;
  const gate = pending<GLTF>(), original = h.parse.getMockImplementation()!; let late!: GLTF;
  h.parse.mockImplementationOnce(async bytes => { late = await original(bytes); await gate.promise; return late; });
  const loading = h.manager.activate(2), rejected = expect(loading).rejects.toThrow('superseded'); await settle();
  h.manager.dispose(); h.manager.dispose(); gate.resolve(late); await rejected;
  for (const row of h.parsed) expect(row.dispose).toHaveBeenCalledOnce();
  expect(h.transport.dispose).toHaveBeenCalledOnce();
});
it('counts shared texture/buffer payloads once and refuses oversized stop residency', async () => {
  const h = harness(); await h.manager.core;
  const texture = new THREE.Texture({width: 4096, height: 4096} as TexImageSource), original = h.parse.getMockImplementation()!;
  h.parse.mockImplementation(async bytes => {
    const asset = await original(bytes); (asset.scene.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>).material.map = texture; return asset;
  });
  await expect(h.manager.activate(2)).rejects.toThrow('residency-budget');
  const garden = h.parsed.find(row => row.name === 'garden')!;
  expect(garden.dispose).toHaveBeenCalledOnce();
  expect(residentBytes([garden.asset, garden.asset])).toEqual(residentBytes([garden.asset]));
});
it('bounds compressed look-ahead and lets another island load after an oversize response', async () => {
  const h = harness(); await h.manager.core;
  h.read.mockResolvedValueOnce(new ArrayBuffer(PREFETCH_LIMIT + 1));
  await expect(h.manager.activate(2)).rejects.toThrow('prefetch-budget');
  expect((await h.manager.activate(0)).index).toBe(0);
});

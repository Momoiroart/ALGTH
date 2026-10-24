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
function observePayloadContainers(h: ReturnType<typeof harness>) {
  // Observe owned containers, not nondeterministic garbage-collection timing.
  const buffers = new Set<ArrayBuffer>(), containers = new Set<unknown[]>();
  const originalRead = h.read.getMockImplementation()!, push = Array.prototype.push;
  h.read.mockImplementation(async (name, signal) => { const bytes = await originalRead(name, signal); buffers.add(bytes); return bytes; });
  Array.prototype.push = function (this: unknown[], ...items: unknown[]) {
    if (items.some(item => Array.isArray(item) && buffers.has(item[1]))) containers.add(this);
    return push.apply(this, items);
  };
  return { containers, restore: () => { Array.prototype.push = push; } };
}
it('starts with only the core, prefetches compressed stop bytes, then decodes a complete stop', async () => {
  const h = harness(); await h.manager.core;
  expect(h.read.mock.calls.map(c => c[0])).toEqual(['boat', 'traveller', 'route']);
  h.manager.prepare(2); await settle();
  expect(h.parsed.map(row => row.name)).toEqual(['boat', 'traveller', 'route']);
  const garden = await h.manager.activate(2);
  expect(Object.keys(garden.models)).toEqual([...STOP_MODELS[2]]);
  h.manager.prepare(3); await settle();
  expect(h.parsed.map(row => row.name)).not.toContain('train');
  await expect(h.manager.activate(3)).rejects.toThrow('release-before-activate');
  expect(h.parsed.find(row => row.name === 'garden')!.dispose).not.toHaveBeenCalled();
  h.manager.release(); h.manager.retry(3); await h.manager.activate(3);
  expect(h.parsed.find(row => row.name === 'garden')!.dispose).toHaveBeenCalledOnce();
  for (const name of ['boat', 'traveller', 'route']) expect(h.parsed.find(row => row.name === name)!.dispose).not.toHaveBeenCalled();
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
it('disposes a route parser completing after core cancellation without mounting or leaking the earlier core models', async () => {
  const h = harness(), gate = pending<GLTF>(), original = h.parse.getMockImplementation()!;
  let route!: GLTF;
  h.parse.mockImplementation(async bytes => {
    const model = await original(bytes);
    if (MODEL_NAMES[new Uint8Array(bytes)[0]!] === 'route') { route = model; await gate.promise; }
    return model;
  });
  const rejected = expect(h.manager.core).rejects.toThrow('superseded');
  await settle(); expect(route).toBeDefined(); h.manager.dispose(); gate.resolve(route); await rejected;
  expect(h.parsed.map(row => row.name)).toEqual(['boat', 'traveller', 'route']);
  for (const row of h.parsed) expect(row.dispose).toHaveBeenCalledOnce();
});
it('includes the persistent route in core residency and cleans all core resources on rejection', async () => {
  const h = harness(), original = h.parse.getMockImplementation()!;
  h.parse.mockImplementation(async bytes => {
    const model = await original(bytes);
    if (MODEL_NAMES[new Uint8Array(bytes)[0]!] === 'route') {
      (model.scene.children[0] as THREE.Mesh).geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * 1024 * 1024), 3));
    }
    return model;
  });
  await expect(h.manager.core).rejects.toThrow('residency-budget');
  for (const row of h.parsed) expect(row.dispose).toHaveBeenCalledOnce();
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

it('releases canceled compressed arrays immediately while a non-abortable parser holds the queue', async () => {
  const h = harness(); await h.manager.core;
  const gate = pending<GLTF>(), originalParse = h.parse.getMockImplementation()!;
  let inFlight!: ArrayBuffer, parsed!: GLTF;
  h.parse.mockImplementationOnce(async bytes => { inFlight = bytes; parsed = await originalParse(bytes); await gate.promise; return parsed; });
  const { containers, restore } = observePayloadContainers(h);
  try {
    const abandoned = h.manager.activate(2).catch(error => error); await settle();
    const canceled = [];
    for (const index of [1, 3, 4] as const) {
      canceled.push(h.manager.activate(index).catch(error => error)); await settle();
      h.manager.cancelPending();
      expect([...containers].every(container => container.length === 0)).toBe(true);
    }
    expect(inFlight.byteLength).toBe(1); // The parser may still need this one buffer.
    expect(h.parse).toHaveBeenCalledTimes(4); // Three core models and held garden only.
    gate.resolve(parsed);
    for (const result of await Promise.all([abandoned, ...canceled])) expect(result.message).toBe('journey-request-superseded');
  } finally { restore(); gate.resolve(parsed); }
});

it('clears partial downloads on cancel and discards a late response from a transport ignoring abort', async () => {
  const h = harness(); await h.manager.core;
  const gate = pending<ArrayBuffer>(), originalRead = h.read.getMockImplementation()!;
  h.read.mockImplementation((name, signal) => name === 'tumtum' ? gate.promise : originalRead(name, signal));
  const { containers, restore } = observePayloadContainers(h);
  try {
    const loading = h.manager.activate(2).catch(error => error); await settle();
    expect([...containers].map(container => container.length)).toEqual([1]);
    h.manager.cancelPending();
    expect([...containers].map(container => container.length)).toEqual([0]);
    gate.resolve(new Uint8Array([MODEL_NAMES.indexOf('tumtum')]).buffer);
    expect((await loading).message).toBe('journey-request-superseded');
    expect([...containers].map(container => container.length)).toEqual([0]);
    expect(h.parse).toHaveBeenCalledTimes(3);
  } finally { restore(); gate.resolve(new ArrayBuffer(0)); }
});

it('releases prefetched bytes at the local timeout even before activation', async () => {
  const h = harness(); await h.manager.core;
  const { containers, restore } = observePayloadContainers(h);
  vi.useFakeTimers();
  try {
    h.manager.prepare(2); await settle();
    expect([...containers].map(container => container.length)).toEqual([3]);
    vi.advanceTimersByTime(20_000);
    expect([...containers].map(container => container.length)).toEqual([0]);
    await expect(h.manager.activate(2)).rejects.toThrow('superseded');
    expect(h.parse).toHaveBeenCalledTimes(3);
  } finally { restore(); vi.useRealTimers(); }
});

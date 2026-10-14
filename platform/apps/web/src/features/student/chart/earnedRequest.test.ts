import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
const mock = vi.hoisted(() => ({ parse: vi.fn(), dispose: vi.fn(), release: vi.fn() }));
vi.mock('../../auth/journey/models', () => ({
  createModelDecoder: () => ({ parse: mock.parse, dispose: mock.dispose }),
  disposeModels: mock.release,
}));
import { EARNED_COMPANION_URLS, requestEarnedCompanion } from './companion3d';
const renderer = {} as THREE.WebGLRenderer;
const urls = EARNED_COMPANION_URLS as Record<string, string | null>;
const original = { ...urls };
afterEach(() => { Object.assign(urls, original); vi.unstubAllGlobals(); vi.clearAllMocks(); });
it('never requests accessory data without canonical completion', async () => {
  urls.mok = '/mok.glb'; const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
  const request = requestEarnedCompanion(renderer, new THREE.Group(), 'mok', false);
  expect(await request.promise).toBe(false); request.dispose();
  expect(fetch).not.toHaveBeenCalled(); expect(mock.dispose).not.toHaveBeenCalled();
});
it('keeps the base usable on failed download', async () => {
  urls.mok = '/mok.glb'; vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
  const base = new THREE.Group(), request = requestEarnedCompanion(renderer, base, 'mok', true);
  expect(await request.promise).toBe(false); expect(base.children).toHaveLength(0);
  expect(mock.dispose).toHaveBeenCalledOnce(); request.dispose();
});
it('attaches Mok to its animated node without changing initial world placement, then detaches before disposal', async () => {
  urls.mok = '/mok.glb'; vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }));
  const base = new THREE.Group(), reaction = new THREE.Group(); reaction.name = 'MokReaction'; reaction.position.y = 2; base.add(reaction);
  const accessory = new THREE.Group(); accessory.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()));
  accessory.position.y = 3; mock.parse.mockResolvedValue({ scene: accessory });
  const request = requestEarnedCompanion(renderer, base, 'mok', true);
  expect(await request.promise).toBe(true); expect(accessory.parent).toBe(reaction);
  expect(accessory.getWorldPosition(new THREE.Vector3()).y).toBeCloseTo(3);
  reaction.position.y += 1; expect(accessory.getWorldPosition(new THREE.Vector3()).y).toBeCloseTo(4);
  request.dispose(); request.dispose(); expect(accessory.parent).toBeNull(); expect(mock.release).toHaveBeenCalledOnce();
});
it('releases a late parsed accessory after disposal without attaching it', async () => {
  urls.mok = '/mok.glb'; vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }));
  let resolve!: (value: {scene: THREE.Group}) => void;
  mock.parse.mockImplementation(() => new Promise(done => { resolve = done; }));
  const base = new THREE.Group(), request = requestEarnedCompanion(renderer, base, 'mok', true);
  await vi.waitFor(() => expect(resolve).toBeDefined()); request.dispose();
  const scene = new THREE.Group(); resolve({ scene });
  expect(await request.promise).toBe(false); expect(scene.parent).toBeNull(); expect(mock.release).toHaveBeenCalledWith([scene]);
});

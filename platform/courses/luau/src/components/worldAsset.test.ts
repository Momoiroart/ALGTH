import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';

const mocks = vi.hoisted(() => ({ parse: vi.fn() }));
vi.mock('three/addons/loaders/GLTFLoader.js', () => ({ GLTFLoader: class {
  setMeshoptDecoder() { return this; }
  parseAsync(...args: unknown[]) { return mocks.parse(...args); }
} }));
import { loadWorldAsset } from './worldAsset';
import { disposeWorldAsset } from './worldEnvironment';

const URL = 'http://127.0.0.1:5231/assets/qualified-world.glb';
function fixture() {
  const scene = new THREE.Group(), texture = new THREE.Texture();
  const material = new THREE.MeshStandardMaterial({ map: texture }), geometry = new THREE.BoxGeometry();
  scene.add(new THREE.Mesh(geometry, material), new THREE.Mesh(geometry, material));
  return { scene, animations: [], geometry, material, texture };
}
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe('mount-owned Luau GLB loading', () => {
  it('passes cancellation to fetch and gives the live caller sole decoded-resource ownership', async () => {
    const asset = fixture(), release = vi.spyOn(asset.geometry, 'dispose');
    const request = vi.fn().mockResolvedValue(new Response(new ArrayBuffer(8)));
    vi.stubGlobal('fetch', request); mocks.parse.mockResolvedValue(asset);
    const abort = new AbortController(), result = await loadWorldAsset(URL, abort.signal);
    expect(request).toHaveBeenCalledWith(URL, { signal: abort.signal });
    expect(mocks.parse).toHaveBeenCalledWith(expect.any(ArrayBuffer), 'http://127.0.0.1:5231/assets/');
    expect(result.scene).toBe(asset.scene); expect(release).not.toHaveBeenCalled();
    disposeWorldAsset(result.scene); expect(release).toHaveBeenCalledTimes(1);
  });
  it('rejects HTTP failures for the host text fallback without decoding a broken response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })));
    await expect(loadWorldAsset(URL, new AbortController().signal)).rejects.toThrow('503');
    expect(mocks.parse).not.toHaveBeenCalled();
  });
  it('does not decode if cancellation occurs while reading the response', async () => {
    const abort = new AbortController();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => { abort.abort(); return new ArrayBuffer(8); } }));
    await expect(loadWorldAsset(URL, abort.signal)).rejects.toMatchObject({ name: 'AbortError' });
    expect(mocks.parse).not.toHaveBeenCalled();
  });
  it('releases a decode that completes after unmount exactly once, including shared textures', async () => {
    const asset = fixture(), abort = new AbortController();
    const releases = [asset.geometry, asset.material, asset.texture].map(resource => vi.spyOn(resource, 'dispose'));
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(new ArrayBuffer(8))));
    mocks.parse.mockImplementation(async () => { abort.abort(); return asset; });
    await expect(loadWorldAsset(URL, abort.signal)).rejects.toMatchObject({ name: 'AbortError' });
    releases.forEach(release => expect(release).toHaveBeenCalledTimes(1));
    expect(asset.scene.children).toHaveLength(0);
  });
  it('propagates decoder rejection without adopting a partial world', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(new ArrayBuffer(8))));
    mocks.parse.mockRejectedValueOnce(new Error('Invalid native asset'));
    await expect(loadWorldAsset(URL, new AbortController().signal)).rejects.toThrow('Invalid native asset');
  });
  it('releases a shared skinned explorer skeleton once with its bone texture', () => {
    const root = new THREE.Group(), geometry = new THREE.BoxGeometry(), material = new THREE.MeshStandardMaterial();
    const skeleton = new THREE.Skeleton([]); skeleton.boneTexture = new THREE.DataTexture();
    const texture = vi.spyOn(skeleton.boneTexture, 'dispose'), release = vi.spyOn(skeleton, 'dispose');
    for (let i = 0; i < 2; i++) { const mesh = new THREE.SkinnedMesh(geometry, material); mesh.skeleton = skeleton; root.add(mesh); }
    disposeWorldAsset(root); disposeWorldAsset(root);
    expect(release).toHaveBeenCalledTimes(1); expect(texture).toHaveBeenCalledTimes(1);
  });
});

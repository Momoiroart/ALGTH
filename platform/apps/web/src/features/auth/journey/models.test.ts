import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { disposeModels, evictHiddenTextures, outlineCharacter, loadJourneyModels, loadModels, MODEL_NAMES } from './models';

const parsing = vi.hoisted(() => ({ parse: vi.fn() }));
vi.mock('three/addons/loaders/GLTFLoader.js', () => ({ GLTFLoader: class {
  setMeshoptDecoder() { return this; }
  parseAsync(...args: unknown[]) { return parsing.parse(...args); }
} }));
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); parsing.parse.mockReset(); });

it('evicts only hidden GPU textures and retains their sources for a return trip', () => {
  const a = new THREE.Texture({ width: 1024 } as TexImageSource), b = new THREE.Texture({ width: 768 } as TexImageSource);
  const first = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ map: a }));
  const second = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ map: b }));
  const world = new THREE.Group(); world.add(first, second); second.visible = false;
  const da = vi.spyOn(a, 'dispose'), db = vi.spyOn(b, 'dispose');
  evictHiddenTextures([first, second], world);
  expect(da).not.toHaveBeenCalled(); expect(db).toHaveBeenCalledOnce(); expect(b.source.data).toMatchObject({ width: 768 });
  first.visible = false; second.visible = true;
  evictHiddenTextures([first, second], world);
  expect(da).toHaveBeenCalledOnce(); expect(db).toHaveBeenCalledOnce(); expect(a.source.data).toMatchObject({ width: 1024 });
  disposeModels([first, second]);
});

it('loads the revised four friends through the same local abortable loader, including lobby subsets', async () => {
  parsing.parse.mockImplementation(async () => ({ scene: new THREE.Group(), animations: [] }));
  const fetch = vi.fn(async (_url: string) => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }));
  vi.stubGlobal('fetch', fetch);
  const request = loadModels({} as THREE.WebGLRenderer, ['wun', 'tumtum', 'mok', 'tao', 'dock']);
  expect(Object.keys(await request.promise)).toEqual(['wun', 'tumtum', 'mok', 'tao', 'dock']);
  for (const [i, name] of ['wun', 'tumtum', 'mok', 'tao'].entries()) expect(fetch.mock.calls[i]?.[0]).toContain(`/characters-r2/${name === 'tumtum' || name === 'mok' ? `${name}-redesign` : name}.glb`);
  expect(fetch.mock.calls[4]?.[0]).toContain('/island-world-r12/dock.glb');
  request.dispose();
});

it('releases shared geometry, materials, textures and decoded images once across cloned actors', () => {
  const close = vi.fn(), texture = new THREE.Texture({ close } as unknown as TexImageSource), material = new THREE.MeshStandardMaterial({ map: texture });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material), other = mesh.clone();
  const geometry = vi.spyOn(mesh.geometry, 'dispose'), mat = vi.spyOn(material, 'dispose'), tex = vi.spyOn(texture, 'dispose');
  disposeModels([mesh, other]); expect(geometry).toHaveBeenCalledOnce(); expect(mat).toHaveBeenCalledOnce(); expect(tex).toHaveBeenCalledOnce(); expect(close).toHaveBeenCalledOnce();
});
it('includes the local traveller in the journey without adding it to lobby subsets', async () => {
  parsing.parse.mockImplementation(async () => ({ scene: new THREE.Group(), animations: [] }));
  const fetch = vi.fn(async (_url: string) => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }));
  vi.stubGlobal('fetch', fetch);
  const request = loadJourneyModels({} as THREE.WebGLRenderer); await request.promise;
  expect(fetch.mock.calls.filter(([url]) => url.includes('/models/explorer.glb'))).toHaveLength(1);
  request.dispose(); fetch.mockClear();
  const lobby = loadModels({} as THREE.WebGLRenderer, ['dock', 'boat', 'wun']); await lobby.promise;
  expect(fetch.mock.calls.some(([url]) => url.includes('/models/explorer.glb'))).toBe(false); lobby.dispose();
});
it('adds one thin inverted hull per original mesh, sharing its geometry and skin', () => {
  const root = new THREE.Group(), skin = new THREE.SkinnedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  const bone = new THREE.Bone(); skin.add(bone); skin.bind(new THREE.Skeleton([bone])); root.add(skin);
  const [hull] = outlineCharacter(root);
  expect(root.children).toHaveLength(2); expect(hull!.geometry).toBe(skin.geometry); expect((hull as THREE.SkinnedMesh).skeleton).toBe(skin.skeleton);
  expect(hull!.material).toMatchObject({ side: THREE.BackSide });
  expect((hull!.material as THREE.ShaderMaterial).vertexShader).toContain('normalMatrix * objectNormal');
});
it('aborts pending fetches and disposes GLBs that finish parsing after the journey closes', async () => {
  const finish: ((value: unknown) => void)[] = [];
  parsing.parse.mockImplementation(() => new Promise(resolve => { finish.push(resolve); }));
  const signals: AbortSignal[] = [];
  vi.stubGlobal('fetch', vi.fn(async (_url: string, options: { signal: AbortSignal; credentials: string }) => {
    signals.push(options.signal); expect(options.credentials).toBe('omit');
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) };
  }));
  const request = loadJourneyModels({} as THREE.WebGLRenderer);
  // All readers are intentionally pending in the parser.
  await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
  expect(signals).toHaveLength(MODEL_NAMES.length); request.dispose(); request.dispose(); expect(signals.every(s => s.aborted)).toBe(true);
  // Resolve every parser independently; no late scene or texture is retained.
  expect(finish).toHaveLength(MODEL_NAMES.length);
  const disposed = finish.map(resolve => {
    const geometry = new THREE.BoxGeometry(), spy = vi.spyOn(geometry, 'dispose');
    resolve({ scene: new THREE.Mesh(geometry), animations: [] }); return spy;
  });
  await expect(request.promise).rejects.toThrow('journey-disposed'); disposed.forEach(spy => expect(spy).toHaveBeenCalledOnce());
});
it('releases a shared skeleton and its generated bone texture once', () => {
  const skin = new THREE.SkinnedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  const bone = new THREE.Bone(); skin.add(bone); skin.bind(new THREE.Skeleton([bone])); skin.skeleton.computeBoneTexture();
  const skeleton = vi.spyOn(skin.skeleton, 'dispose'), texture = vi.spyOn(skin.skeleton.boneTexture!, 'dispose');
  disposeModels([skin, skin.clone()]); expect(skeleton).toHaveBeenCalledOnce(); expect(texture).toHaveBeenCalledOnce();
});
it('fails at once, not after the 20 s scene timer, when a model fetch, a parse or the WebGL context fails', async () => {
  vi.useFakeTimers();
  try {
    const failedBy = async (setup: () => THREE.WebGLRenderer, trigger: (canvas: HTMLCanvasElement) => void = () => {}) => {
      const renderer = setup(); const request = loadModels(renderer, ['wun']);
      const outcome = vi.fn(); request.promise.catch(error => outcome((error as Error).message));
      trigger(renderer.domElement); for (let i = 0; i < 20; i++) await Promise.resolve();
      expect(vi.getTimerCount()).toBe(0); return outcome;
    };
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
    expect(await failedBy(() => ({ domElement: new EventTarget() }) as unknown as THREE.WebGLRenderer)).toHaveBeenCalledWith('journey-model-unavailable');
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) })));
    parsing.parse.mockRejectedValue(new Error('texture-load-failed'));
    expect(await failedBy(() => ({ domElement: new EventTarget() }) as unknown as THREE.WebGLRenderer)).toHaveBeenCalledWith('texture-load-failed');
    parsing.parse.mockReset(); parsing.parse.mockImplementation(() => new Promise(() => {})); // a decoder that never answers
    const lost = await failedBy(() => ({ domElement: new EventTarget() }) as unknown as THREE.WebGLRenderer, canvas => canvas.dispatchEvent(new Event('webglcontextlost')));
    expect(lost).toHaveBeenCalledWith('journey-context-lost');
  } finally { vi.useRealTimers(); }
});
it('ships no KTX2 (KHR_texture_basisu) texture, so no Basis transcoder worker or eval is needed', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const dirs = ['./assets/characters-r2/', './assets/island-world-r12/', './assets/slime-r2/', './assets/runtime/', './assets/earned-r12/',
    '../../../../../../courses/posn/src/components/scenes/island-assets/', '../../../../../../courses/posn/src/components/scenes/garden-assets/',
    '../../../../../../packages/lantern-art/assets/models/'].map(dir => new URL(dir, import.meta.url));
  const files = dirs.flatMap(dir => readdirSync(dir).filter(name => name.endsWith('.glb')).map(name => new URL(name, dir)));
  expect(files.length).toBeGreaterThan(20);
  for (const file of files) {
    const bytes = readFileSync(file), json = bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12));
    expect(json.includes('KHR_texture_basisu') || json.includes('image/ktx2'), file.pathname).toBe(false);
  }
});

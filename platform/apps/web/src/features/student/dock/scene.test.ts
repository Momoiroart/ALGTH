import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pageQuality, StageQuality } from '@algorithmics/stage3d';
import { disposeModels, MODEL_FILES, type ModelName } from '../../auth/journey/models';
import { mountDock, type DockScene } from './scene';

const state = vi.hoisted(() => ({
  draws: [] as number[], world: null as unknown, models: {} as Record<string, unknown>,
  release: vi.fn(), rendererDispose: vi.fn(), contextLoss: vi.fn(),
}));
vi.mock('three', async importOriginal => {
  const real = await importOriginal<typeof THREE>();
  return { ...real, PMREMGenerator:class {fromScene(){return{texture:new real.Texture(),dispose:vi.fn()};}dispose(){}}, WebGLRenderer: class {
    shadowMap={enabled:false,type:0};
    outputColorSpace = ''; info = { render: { triangles: 0, calls: 0 } };
    setClearColor() {} setPixelRatio() {} setSize() {}
    render(scene: THREE.Scene) {
      state.world = scene; let triangles = 0;
      scene.traverseVisible(node => {
        const mesh = node as THREE.Mesh;
        if (mesh.isMesh) triangles += mesh.geometry.userData.assetTriangles ??
          (mesh.geometry.index?.count ?? mesh.geometry.attributes.position!.count) / 3;
      });
      this.info.render.triangles = triangles; state.draws.push(triangles);
    }
    dispose() { state.rendererDispose(); } forceContextLoss() { state.contextLoss(); }
  } };
});
vi.mock('../../auth/journey/models', async importOriginal => {
  const real = await importOriginal<typeof import('../../auth/journey/models')>();
  return { ...real, loadModels: (_renderer: unknown, names: ModelName[]) => ({
    promise: Promise.resolve(Object.fromEntries(names.map(name => [name, state.models[name]]))), dispose: state.release,
  }) };
});

// Read the current GLB scene inventory; renderer doubles retain its triangle totals, without textures/GPU.
function assetTriangles(name: ModelName) {
  const file = MODEL_FILES[name];
  const bytes = readFileSync(file.startsWith('shared/')
    ? new URL(`../../../../../../packages/lantern-art/assets/models/${file.slice(7)}`, import.meta.url)
    : new URL(`../../auth/journey/assets/${file}`, import.meta.url));
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString()) as {
    scene?: number; scenes: { nodes: number[] }[]; nodes: { mesh?: number; children?: number[] }[];
    meshes: { primitives: { indices?: number; attributes: { POSITION: number } }[] }[]; accessors: { count: number }[];
  };
  const count = (index: number): number => {
    const node = gltf.nodes[index]!;
    return (node.mesh === undefined ? 0 : gltf.meshes[node.mesh]!.primitives.reduce((sum, primitive) =>
      sum + gltf.accessors[primitive.indices ?? primitive.attributes.POSITION]!.count / 3, 0)) +
      (node.children ?? []).reduce((sum, child) => sum + count(child), 0);
  };
  return gltf.scenes[gltf.scene ?? 0]!.nodes.reduce((sum, node) => sum + count(node), 0);
}

describe('dock tier budget with the real shared loop and a renderer double', () => {
  const savedQuality = { ...pageQuality };
  let callbacks: Map<number, FrameRequestCallback>, mounted: DockScene[], canvas: HTMLCanvasElement;
  let coarse: boolean;
  beforeEach(() => {
    vi.stubGlobal('addEventListener', vi.fn()); vi.stubGlobal('removeEventListener', vi.fn());
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('location', { search: '?look=classic' });
    vi.stubGlobal('sessionStorage', { getItem: () => 'classic', setItem() {} });
    vi.useFakeTimers(); vi.clearAllMocks(); Object.assign(pageQuality, new StageQuality());
    state.draws = []; state.world = null; state.models = {}; callbacks = new Map(); mounted = []; coarse = false;
    canvas = { style: {}, getContext: () => null, clientWidth: 640, clientHeight: 220, dataset: {}, setAttribute: vi.fn(),
      addEventListener: vi.fn(), removeEventListener: vi.fn(), remove: vi.fn() } as unknown as HTMLCanvasElement;
    vi.stubGlobal('document', { hidden: false, createElement: () => canvas, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal('window', { devicePixelRatio: 1, matchMedia: (query: string) => ({
      matches: query === '(pointer: coarse)' && coarse, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    }) });
    vi.stubGlobal('navigator', { hardwareConcurrency: 8, deviceMemory: 8 });
    let sequence = 0;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { callbacks.set(++sequence, callback); return sequence; });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => callbacks.delete(id));
    for (const name of ['dock', 'boat', 'garden', 'tumtum'] as const) {
      const scene = new THREE.Group(), geometry = new THREE.BoxGeometry(1, 2, 1);
      geometry.userData.assetTriangles = assetTriangles(name);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial()); mesh.name = name;
      scene.add(mesh); state.models[name] = { scene, animations: [] };
    }
    state.release.mockImplementation(() => disposeModels(Object.values(state.models).map(model => (model as { scene: THREE.Group }).scene)));
  });
  afterEach(() => {
    mounted.forEach(scene => scene.dispose()); Object.assign(pageQuality, savedQuality);
    vi.useRealTimers(); vi.unstubAllGlobals();
  });
  const mount = async () => {
    const ready = vi.fn(), failed = vi.fn();
    const dock = mountDock({ appendChild: vi.fn() } as unknown as HTMLElement, 'tumtum', ready, failed);
    mounted.push(dock); await Promise.resolve(); await Promise.resolve(); return { dock, ready, failed };
  };
  const outlines = () => {
    const meshes: THREE.Object3D[] = [];
    (state.world as THREE.Scene).traverse(node => { if (node.name.endsWith('-outline')) meshes.push(node); });
    return meshes;
  };
  const expectLow = () => {
    expect(outlines()).toHaveLength(1); expect(outlines().every(mesh => !mesh.visible)).toBe(true);
    for (const name of ['dock', 'boat', 'garden', 'tumtum']) expect((state.world as THREE.Scene).getObjectByName(name)?.visible).toBe(true);
    const expected = ['dock', 'boat', 'garden', 'tumtum'].reduce((sum, name) => sum + assetTriangles(name as ModelName), 2);
    expect(state.draws.at(-1)).toBe(expected); expect(expected).toBeLessThanOrEqual(60_000);
  };
  it('mounts default cel life and releases it on disposal', async () => {
    vi.stubGlobal('location', { search: '' });
    vi.stubGlobal('sessionStorage', { getItem: () => null, setItem() {} });
    const { dock, failed } = await mount();
    expect(failed).not.toHaveBeenCalled();
    const world = (state.world as THREE.Scene).getObjectByName('living-world')!;
    expect(world).toBeDefined();
    dock.dispose(); dock.dispose();
    expect(world.parent).toBeNull(); expect(state.release).toHaveBeenCalledOnce();
    expect(state.rendererDispose).toHaveBeenCalledOnce();
  });
  it.each(['measured', 'coarse'] as const)('starts below the Low budget from the first draw on %s devices', async mode => {
    if (mode === 'measured') pageQuality.limit('low'); else coarse = true;
    const { ready, failed } = await mount();
    expect(canvas.dataset.tier).toBe('low'); expectLow();
    expect(Math.max(...state.draws)).toBeLessThanOrEqual(60_000);
    expect(ready).toHaveBeenCalledOnce(); expect(failed).not.toHaveBeenCalled();
  });
  it('retains the outline on Medium, then removes its draw cost after the real probe downgrades', async () => {
    await mount(); expect(canvas.dataset.tier).toBe('medium');
    expect(outlines().every(mesh => mesh.visible)).toBe(true); expect(state.draws.at(-1)).toBeGreaterThan(60_000);
    const start = performance.now();
    for (let frame = 1; frame <= 62; frame++) {
      const pending = [...callbacks.values()]; callbacks.clear(); pending.forEach(callback => callback(start + frame * 40));
    }
    expect(pageQuality.tier).toBe('low'); expect(canvas.dataset.tier).toBe('low'); expectLow();
  });
  it('still releases the hidden hull material, models, loop and canvas exactly once', async () => {
    pageQuality.limit('low'); const { dock } = await mount();
    const hull = outlines()[0] as THREE.Mesh, material = vi.spyOn(hull.material as THREE.Material, 'dispose');
    dock.setPaused(true); dock.dispose(); dock.dispose();
    expect(material).toHaveBeenCalledOnce(); expect(state.release).toHaveBeenCalledOnce();
    expect(state.rendererDispose).toHaveBeenCalledOnce(); expect(state.contextLoss).toHaveBeenCalledOnce();
    expect(canvas.remove).toHaveBeenCalledOnce(); expect(callbacks.size).toBe(0); expect(vi.getTimerCount()).toBe(0);
  });
  it('uses contact lighting without doubling the native environments in the shadow pass',async()=>{
    const {dock}=await mount();const world=state.world as THREE.Scene;
    expect(world.fog).toBeNull();expect(world.environment).toBeInstanceOf(THREE.Texture);
    const key=world.children.find(node=>node instanceof THREE.DirectionalLight&&node.castShadow) as THREE.DirectionalLight;
    const release=vi.spyOn(key.shadow,'dispose');
    let shadowTriangles=0;
    world.traverseVisible(node=>{const mesh=node as THREE.Mesh;if(mesh.isMesh&&mesh.castShadow)shadowTriangles+=mesh.geometry.userData.assetTriangles??0;});
    expect(shadowTriangles).toBe(assetTriangles('tumtum'));
    expect(state.draws.at(-1)!+shadowTriangles).toBeLessThanOrEqual(120000);
    expect((world.getObjectByName('dock') as THREE.Mesh).receiveShadow).toBe(true);
    dock.dispose();dock.dispose();expect(release).toHaveBeenCalledOnce();
  });
});

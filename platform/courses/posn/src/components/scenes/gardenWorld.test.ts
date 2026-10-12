import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildGardenWorld, GARDEN_LANTERN_NAMES, type GardenEnvironment } from './gardenWorld.ts';
import type { Stage } from './stage3d.ts';
import { mountGarden3D } from './garden3d.ts';
import { createStage } from './stage3d.ts';
import { loadModel } from './cast3d.ts';

vi.mock('./stage3d.ts', () => ({ createStage: vi.fn() }));
vi.mock('./cast3d.ts', () => ({ loadModel: vi.fn() }));

function fixture(tier: Stage['tier'] = 'medium') {
  const scene = new THREE.Scene(), environment = new THREE.Group(); environment.name = 'garden-environment';
  const ground = new THREE.Mesh(new THREE.BoxGeometry(20, .6, 38), new THREE.MeshStandardMaterial());
  ground.name = 'garden-ground'; ground.position.set(0, -.3, -9); environment.add(ground);
  const rich = new THREE.Group(); rich.name = 'garden-rich'; environment.add(rich);
  for (const [index, name] of GARDEN_LANTERN_NAMES.entries()) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.1), new THREE.MeshStandardMaterial({ emissive: 0xffc66b, emissiveIntensity: .4 }));
    lamp.name = name; lamp.position.set(4, 1.16, -index * 3); lamp.scale.set(1, 2, 1); environment.add(lamp);
  }
  const asset: GardenEnvironment = { scene: environment, animations: [] };
  const stage = { scene, tier, renderer: {} as THREE.WebGLRenderer, animate: vi.fn(), dispose: vi.fn() } as unknown as Stage;
  return { asset, stage, ground, rich, environment };
}

afterEach(() => vi.restoreAllMocks());

describe('authored Moon Garden environment adapter', () => {
  it('retains world coordinates and authored materials without mutating cached assets', () => {
    const { asset, stage, ground, environment } = fixture();
    const texture = new THREE.Texture(); ground.material.normalMap = texture;
    const world = buildGardenWorld(stage, asset);
    const shown = stage.scene.getObjectByName('garden-ground') as THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>;
    expect(shown.position.toArray()).toEqual([0, -.3, -9]);
    expect(shown.geometry).toBe(ground.geometry);
    expect(shown.material).not.toBe(ground.material);
    expect(shown.material.normalMap).toBe(texture);
    expect(environment.parent).toBeNull();
    world.dispose();
  });

  it('rejects missing nodes and a guest-sized island before adding anything to the stage', () => {
    const missing = fixture(); missing.environment.remove(missing.environment.getObjectByName('garden-lantern-07')!);
    expect(() => buildGardenWorld(missing.stage, missing.asset)).toThrow('garden-environment-missing:garden-lantern-07');
    expect(missing.stage.scene.children).toHaveLength(0);
    const small = fixture(); small.ground.scale.z = .2;
    expect(() => buildGardenWorld(small.stage, small.asset)).toThrow('garden-environment-ground-does-not-cover-lesson');
    expect(small.stage.scene.children).toHaveLength(0);
  });

  it('hides optional detail on initial Low and on a later downgrade without hiding required lamps', () => {
    for (const tier of ['low', 'medium'] as const) {
      const { asset, stage, rich } = fixture(tier); const world = buildGardenWorld(stage, asset);
      expect(stage.scene.getObjectByName('garden-rich')!.visible).toBe(tier !== 'low');
      world.lower();
      expect(stage.scene.getObjectByName('garden-rich')!.visible).toBe(false);
      expect(stage.scene.getObjectByName('garden-lantern-00')!.visible).toBe(true);
      expect(rich.visible).toBe(true);
      world.dispose();
    }
  });

  it('plays the authored idle clip on the clone only', () => {
    const { asset, stage, rich } = fixture();
    asset.animations = [new THREE.AnimationClip('garden-idle', 2, [new THREE.NumberKeyframeTrack('garden-rich.rotation[z]', [0, 1, 2], [0, .1, 0])])];
    const world = buildGardenWorld(stage, asset); world.idle(1);
    expect(stage.scene.getObjectByName('garden-rich')!.rotation.z).toBeCloseTo(.1);
    expect(rich.rotation.z).toBe(0);
    world.dispose(); world.idle(1);
  });

  it('celebrates lamps in authored order, preserves original scale and cancels stale/disposed ticks', () => {
    const { asset, stage, environment } = fixture(); const world = buildGardenWorld(stage, asset);
    vi.spyOn(performance, 'now').mockReturnValue(100);
    world.celebrate();
    const first = vi.mocked(stage.animate).mock.calls[0]![0];
    expect(first(0, 420)).toBe(true);
    const lamp = stage.scene.getObjectByName('garden-lantern-00') as THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
    expect(lamp.scale.y).toBeCloseTo(2.6);
    expect(lamp.material.emissiveIntensity).toBeCloseTo(1);
    expect(stage.scene.getObjectByName('garden-lantern-07')!.scale.y).toBe(2);
    expect(environment.getObjectByName('garden-lantern-00')!.scale.y).toBe(2);
    world.celebrate(); expect(first(0, 2000)).toBe(false);
    const second = vi.mocked(stage.animate).mock.calls[1]![0];
    expect(second(0, 2000)).toBe(false);
    expect(lamp.scale.y).toBeCloseTo(2.6);
    world.dispose(); expect(second(0, 2100)).toBe(false);
  });

  it('disposes cloned state once while leaving cached geometry and textures reusable', () => {
    const { asset, stage, ground } = fixture();
    const before = new THREE.Color('blue'); stage.scene.background = before;
    const texture = new THREE.Texture(); ground.material.map = texture;
    const geometryDispose = vi.spyOn(ground.geometry, 'dispose'), textureDispose = vi.spyOn(texture, 'dispose'), cachedDispose = vi.spyOn(ground.material, 'dispose');
    const world = buildGardenWorld(stage, asset);
    const shown = stage.scene.getObjectByName('garden-ground') as THREE.Mesh;
    const cloneDispose = vi.spyOn(shown.material as THREE.Material, 'dispose');
    world.dispose(); world.dispose();
    expect(cloneDispose).toHaveBeenCalledTimes(1);
    expect(geometryDispose).not.toHaveBeenCalled(); expect(textureDispose).not.toHaveBeenCalled(); expect(cachedDispose).not.toHaveBeenCalled();
    expect(stage.scene.children).toHaveLength(0); expect(stage.scene.background).toBe(before);
  });

  it('loads a configured environment through the renderer-aware GLB path and releases the stage on failure', async () => {
    const { stage } = fixture(); vi.mocked(createStage).mockReturnValue(stage);
    vi.mocked(loadModel).mockRejectedValueOnce(new Error('asset unavailable'));
    await expect(mountGarden3D({} as HTMLCanvasElement, { tumtum: 'bear', mok: 'mist', environment: 'authored-garden.glb' }, vi.fn(), vi.fn())).rejects.toThrow('asset unavailable');
    expect(loadModel).toHaveBeenCalledWith('authored-garden.glb', stage.renderer);
    expect(stage.dispose).toHaveBeenCalledTimes(1);
  });
});

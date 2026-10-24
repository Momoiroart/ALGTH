import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import type { SceneState } from '../types';
import { adoptWorldHardHat, createWorldEnvironment, disposeWorldAsset, pickWorldPart, tweenWorldPart, worldPartCentre } from './worldEnvironment';

function fixture() {
  const root = new THREE.Group();
  const texture = new THREE.Texture();
  const material = new THREE.MeshStandardMaterial({ color: '#887b67', map: texture });
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const nodes: Record<string, THREE.Group> = {};
  for (const name of ['LeftIsland', 'RightIsland', 'Bridge', 'Gate', 'Garden', 'Pond', 'Lookout', 'Platform', 'Platform2']) {
    const group = new THREE.Group(); group.name = name; nodes[name] = group;
    (name === 'Platform' || name === 'Platform2' ? nodes.Bridge! : root).add(group);
    if (name !== 'Bridge') group.add(new THREE.Mesh(geometry, material));
  }
  nodes.Platform!.position.set(-2.7, -.15, 0); nodes.Platform2!.position.set(2.7, -.15, 0);
  nodes.Gate!.position.set(6.8, 1.15, 0);
  // Nested rail, plus an array-material mesh, expose partial application/sharing mistakes.
  const rail = new THREE.Group(); rail.add(new THREE.Mesh(geometry, Array.from({ length: 6 }, () => material))); nodes.Platform!.add(rail);
  return { root, nodes, material, texture, geometry };
}
const state = (): SceneState => ({
  Platform: { Color: '#cc8833', Transparency: 0, CanCollide: true },
  Platform2: { Color: '#4488cc', Transparency: .25, CanCollide: false },
  Gate: { Color: '#884466', Transparency: 1, CanCollide: false },
});
const partMaterials = (root: THREE.Object3D) => {
  const materials: THREE.MeshStandardMaterial[] = [];
  root.traverse(node => {
    const mesh = node as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[]>;
    if (mesh.isMesh) materials.push(...(Array.isArray(mesh.material) ? mesh.material : [mesh.material]));
  });
  return materials;
};

describe('optional authored Luau world', () => {
  it.each(['LeftIsland', 'RightIsland', 'Bridge', 'Platform', 'Platform2', 'Gate', 'Garden', 'Pond', 'Lookout'])('rejects a missing %s before taking ownership', name => {
    const asset = fixture(); const removed = asset.nodes[name]!; removed.removeFromParent();
    expect(() => createWorldEnvironment(asset.root)).toThrow(/Missing/);
    expect(asset.material.opacity).toBe(1); expect(asset.nodes.Garden!.visible).toBe(true);
    asset.root.add(removed); disposeWorldAsset(asset.root);
  });
  it('rejects duplicate names even in nested decoration and leaves the source untouched', () => {
    const asset = fixture(); const duplicate = new THREE.Group(); duplicate.name = 'Gate'; asset.nodes.Garden!.add(duplicate);
    const release = vi.spyOn(asset.material, 'dispose');
    expect(() => createWorldEnvironment(asset.root)).toThrow('Duplicate Luau environment node: Gate');
    expect(release).not.toHaveBeenCalled(); expect(partMaterials(asset.nodes.Platform!)[0]).toBe(asset.material);
    disposeWorldAsset(asset.root);
  });
  it('rejects a part outside Bridge and an empty authored branch', () => {
    const asset = fixture(); asset.root.add(asset.nodes.Platform!);
    expect(() => createWorldEnvironment(asset.root)).toThrow('Wrong Luau environment parent: Platform');
    asset.nodes.Bridge!.add(asset.nodes.Platform!); asset.nodes.Pond!.clear();
    expect(() => createWorldEnvironment(asset.root)).toThrow('Empty Luau environment node: Pond');
    disposeWorldAsset(asset.root);
  });
  it('validates all part materials before cloning any of them', () => {
    const asset = fixture(); const unsupported = new THREE.MeshBasicMaterial();
    (asset.nodes.Gate!.children[0] as THREE.Mesh).material = unsupported;
    expect(() => createWorldEnvironment(asset.root)).toThrow('Unsupported Luau part material: Gate');
    expect(partMaterials(asset.nodes.Platform!)[0]).toBe(asset.material);
    disposeWorldAsset(asset.root);
  });
  it('rejects bridge decoration outside the programmable parts so hiding them leaves no crossing', () => {
    const asset = fixture(); const decoration = new THREE.Group();
    decoration.add(new THREE.Mesh(asset.geometry, asset.material)); asset.nodes.Bridge!.add(decoration);
    expect(() => createWorldEnvironment(asset.root)).toThrow('Uncontrolled Luau bridge mesh');
    expect(partMaterials(asset.nodes.Platform!)[0]).toBe(asset.material);
    disposeWorldAsset(asset.root);
  });
  it('keeps authored transforms/hierarchy and tags every nested selectable part', () => {
    const asset = fixture(); const environment = createWorldEnvironment(asset.root);
    for (const id of ['Platform', 'Platform2', 'Gate'] as const) {
      expect(environment.parts[id]).toBe(asset.nodes[id]);
      environment.parts[id].traverse(node => expect(node.userData.partId).toBe(id));
    }
    expect(environment.parts.Platform.parent).toBe(asset.nodes.Bridge);
    expect(environment.parts.Platform.position.toArray()).toEqual([-2.7, -.15, 0]);
    expect(environment.parts.Gate.position.toArray()).toEqual([6.8, 1.15, 0]);
    expect(asset.nodes.LeftIsland!.userData.partId).toBeUndefined();
    environment.dispose();
  });
  it('applies each property to every surface without tinting static land or another part', () => {
    const asset = fixture(); const environment = createWorldEnvironment(asset.root); const values = state();
    environment.update(values);
    for (const id of ['Platform', 'Platform2', 'Gate'] as const) for (const material of partMaterials(environment.parts[id])) {
      expect(material.color.getHexString()).toBe(values[id].Color.slice(1));
      expect(material.opacity).toBe(1 - values[id].Transparency);
      expect(material.map).toBe(asset.texture);
    }
    expect(asset.material.color.getHexString()).toBe('887b67'); expect(asset.material.opacity).toBe(1);
    expect(partMaterials(environment.parts.Platform)[0]).not.toBe(partMaterials(environment.parts.Platform2)[0]);
    expect(values).toEqual(state()); environment.dispose();
  });
  it('fully hides bridge dress/gate, restores them, and keeps CanCollide separate from visibility', () => {
    const asset = fixture(); const environment = createWorldEnvironment(asset.root); const values = state();
    for (const value of Object.values(values)) { value.Transparency = 1; value.CanCollide = true; }
    environment.update(values);
    for (const root of Object.values(environment.parts)) {
      root.traverse(node => { if ((node as THREE.Mesh).isMesh) expect((node as THREE.Mesh).castShadow).toBe(false); });
      for (const material of partMaterials(root)) {
        expect(material.opacity).toBe(0); expect(material.transparent).toBe(true); expect(material.depthWrite).toBe(false);
      }
      expect(root.visible).toBe(true); // semantic selection remains possible
    }
    for (const value of Object.values(values)) { value.Transparency = 0; value.CanCollide = false; }
    environment.update(values);
    for (const root of Object.values(environment.parts)) for (const material of partMaterials(root)) {
      expect(material.opacity).toBe(1); expect(material.transparent).toBe(false); expect(material.depthWrite).toBe(true);
    }
    environment.dispose();
  });
  it('toggles only authored upgrade roots, including removal and unknown IDs', () => {
    const asset = fixture(); const environment = createWorldEnvironment(asset.root);
    for (const name of ['Garden', 'Pond', 'Lookout']) expect(asset.nodes[name]!.visible).toBe(false);
    environment.setUpgrades(['garden', 'lookout', 'unknown']);
    expect(asset.nodes.Garden!.visible).toBe(true); expect(asset.nodes.Lookout!.visible).toBe(true); expect(asset.nodes.Pond!.visible).toBe(false);
    environment.setUpgrades(['pond']);
    expect(asset.nodes.Garden!.visible).toBe(false); expect(asset.nodes.Lookout!.visible).toBe(false); expect(asset.nodes.Pond!.visible).toBe(true);
    expect(asset.nodes.LeftIsland!.visible).toBe(true); environment.dispose();
  });
  it('releases shared geometry, original/cloned materials and texture exactly once on unmount', () => {
    const asset = fixture(); const scene = new THREE.Scene(); scene.add(asset.root);
    const environment = createWorldEnvironment(asset.root);
    const owned = new Set([asset.material, ...Object.values(environment.parts).flatMap(partMaterials)]);
    const materials = [...owned].map(material => vi.spyOn(material, 'dispose'));
    const geometry = vi.spyOn(asset.geometry, 'dispose'), texture = vi.spyOn(asset.texture, 'dispose');
    environment.dispose(); environment.dispose(); environment.update(state()); environment.setUpgrades(['garden']);
    materials.forEach(spy => expect(spy).toHaveBeenCalledTimes(1));
    expect(geometry).toHaveBeenCalledTimes(1); expect(texture).toHaveBeenCalledTimes(1);
    expect(scene.children).toEqual([]); expect(asset.root.children).toEqual([]);
  });
  it('can release an unadopted late load without constructing or attaching an adapter', () => {
    const asset = fixture();
    const geometry = vi.spyOn(asset.geometry, 'dispose'), material = vi.spyOn(asset.material, 'dispose'), texture = vi.spyOn(asset.texture, 'dispose');
    disposeWorldAsset(asset.root); disposeWorldAsset(asset.root);
    expect(geometry).toHaveBeenCalledTimes(1); expect(material).toHaveBeenCalledTimes(1); expect(texture).toHaveBeenCalledTimes(1);
    expect(asset.root.children).toEqual([]);
  });
  it('centres baked programmable pivots without moving any authored surface', () => {
    const asset = fixture();
    const original = asset.nodes.Platform!;
    original.position.set(0, 0, 0); original.rotation.y = .2;
    const mesh = original.children[0]!; mesh.position.set(-2.7, -.15, 0);
    asset.root.updateMatrixWorld(true); const before = mesh.matrixWorld.clone();
    const environment = createWorldEnvironment(asset.root);
    asset.root.updateMatrixWorld(true);
    expect(worldPartCentre(environment.parts.Platform).toArray()).toEqual([-2.7, -.15, 0]);
    expect(environment.parts.Platform.parent).toBe(asset.nodes.Bridge);
    expect(mesh.matrixWorld.elements).toEqual(before.elements);
    expect(mesh.userData.partId).toBe('Platform');
    environment.dispose();
  });
  it('tweens every distinct nested material, including an interrupted transition', () => {
    const asset = fixture(), environment = createWorldEnvironment(asset.root);
    const second = new THREE.MeshStandardMaterial({ color: '#ffffff', opacity: .5, transparent: true });
    const extra = new THREE.Mesh(asset.geometry, second); environment.parts.Platform.add(extra);
    const first = partMaterials(environment.parts.Platform)[0]!;
    const from = first.color.clone(), tween = tweenWorldPart(environment.parts.Platform, '#000000', 0);
    tween(.5);
    expect(first.color.equals(from.multiplyScalar(.5))).toBe(true);
    expect(first.opacity).toBe(.5); expect(second.opacity).toBe(.25);
    const resume = tweenWorldPart(environment.parts.Platform, '#ff0000', 1);
    resume(.5); expect(first.opacity).toBe(.75); expect(second.opacity).toBe(.625);
    resume(1);
    for (const material of [first, second]) {
      expect(material.color.getHexString()).toBe('ff0000'); expect(material.opacity).toBe(1);
      expect(material.transparent).toBe(false); expect(material.depthWrite).toBe(true);
    }
    expect(extra.castShadow).toBe(true);
    extra.removeFromParent(); second.dispose(); environment.dispose();
  });
  it('picks nested authored surfaces by semantic ID even when their opacity is zero', () => {
    const asset = fixture(), environment = createWorldEnvironment(asset.root);
    tweenWorldPart(environment.parts.Platform, '#ffffff', 0)(1);
    asset.root.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(new THREE.Vector3(-2.7, 5, 0), new THREE.Vector3(0, -1, 0));
    expect(pickWorldPart(ray, environment.parts)).toBe('Platform');
    ray.ray.origin.x = 100; expect(pickWorldPart(ray, environment.parts)).toBeNull();
    environment.dispose();
  });
  it('adopts the authored default hardhat at its anchor and retains reward-hat visibility', () => {
    const parent = new THREE.Group(), fallback = new THREE.Group(); parent.add(fallback);
    parent.position.set(-9, 2.81, 0); parent.visible = false; // reward hat currently selected
    const root = new THREE.Group(), hat = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    hat.name = 'HardHat'; root.add(hat);
    const release = vi.spyOn(hat.geometry, 'dispose');
    const adopted = adoptWorldHardHat(root, parent);
    expect(parent.visible).toBe(false); expect(fallback.visible).toBe(false);
    expect(root.position.toArray()).toEqual([0, 0, 0]); expect(root.parent).toBe(parent);
    adopted.dispose(); adopted.dispose(); expect(release).toHaveBeenCalledTimes(1);
    expect(fallback.visible).toBe(true); expect(parent.visible).toBe(false);
  });
  it('rejects a missing, duplicate or empty hardhat before hiding the fallback', () => {
    const parent = new THREE.Group(), fallback = new THREE.Group(); parent.add(fallback);
    const root = new THREE.Group();
    expect(() => adoptWorldHardHat(root, parent)).toThrow('Expected one');
    const empty = new THREE.Group(); empty.name = 'HardHat'; root.add(empty);
    expect(() => adoptWorldHardHat(root, parent)).toThrow('Empty');
    root.add(empty.clone()); expect(() => adoptWorldHardHat(root, parent)).toThrow('Expected one');
    expect(fallback.visible).toBe(true); expect(root.parent).toBeNull();
  });
});

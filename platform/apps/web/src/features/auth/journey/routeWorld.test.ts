import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { createRouteEnvironment, ROUTE_BUOY_COUNT } from './routeWorld';

const owned: { dispose(): void }[] = [];
afterEach(() => { owned.splice(0).forEach(resource => resource.dispose()); });
function asset() {
  const scene = new THREE.Group(), material = new THREE.MeshStandardMaterial({ color: '#7786a1' }); owned.push(material);
  const coastGeometry = new THREE.BoxGeometry(30, 8, 12); coastGeometry.clearGroups(); coastGeometry.translate(40, 4, -40); owned.push(coastGeometry);
  const buoyGeometry = new THREE.BoxGeometry(.3, .8, .3); buoyGeometry.clearGroups(); buoyGeometry.translate(0, .4, 0); owned.push(buoyGeometry);
  const coast = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(coastGeometry, material);
  const buoy = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(buoyGeometry, material);
  coast.name = 'route-coast'; buoy.name = 'route-buoy'; scene.add(coast, buoy);
  return { scene, animations: [] as THREE.AnimationClip[], coast, buoy, material };
}
const path = new THREE.LineCurve3(new THREE.Vector3(0, 0, 8), new THREE.Vector3(0, 0, -143));
const farTargets = () => Array.from({ length: 6 }, (_, index) => new THREE.Vector3(100, 0, -index * 20));
const matrix = (mesh: THREE.InstancedMesh, index: number) => { const result = new THREE.Matrix4(); mesh.getMatrixAt(index, result); return result; };

it('preserves the source coast and places bounded authored buoys alongside the same rail', () => {
  const source = asset(), targets = farTargets(), route = createRouteEnvironment(source, path, targets); owned.push(route);
  route.update(new THREE.Vector3(0, 20, 20), false);
  expect(route.root.getObjectByName('route-coast')).not.toBe(source.coast);
  expect((route.root.getObjectByName('route-coast') as THREE.Mesh).geometry).toBe(source.coast.geometry);
  expect(route.buoys.count).toBe(ROUTE_BUOY_COUNT); expect(route.buoys.count).toBe(32);
  for (let index = 0; index < 32; index++) {
    const transform = matrix(route.buoys, index), point = new THREE.Vector3().setFromMatrixPosition(transform);
    expect(point.x).toBeCloseTo(index % 2 ? 3.4 : -3.4); expect(point.y).toBeCloseTo(-.12);
    expect(point.z).toBe(Math.fround(path.getPoint(index / 31).z));
    const scale = new THREE.Vector3().setFromMatrixScale(transform);
    expect(scale.y * .8).toBeGreaterThanOrEqual(.55 - 1e-6); expect(scale.y * .8).toBeLessThanOrEqual(.8 + 1e-6);
  }
  expect(source.coast.parent).toBe(source.scene); expect(source.buoy.parent).toBe(source.scene);
  expect(targets).toEqual(farTargets());
});

it('retains island-apron and camera-near clearance, sheet hiding, and deterministic paused updates', () => {
  const source = asset(), targets = farTargets(); targets[0]!.set(-3.4, 0, 8);
  const route = createRouteEnvironment(source, path, targets); owned.push(route);
  route.update(new THREE.Vector3(100, 20, 20), false);
  expect(new THREE.Vector3().setFromMatrixScale(matrix(route.buoys, 0)).length()).toBe(0);
  const point = path.getPoint(31 / 31).add(new THREE.Vector3(3.4, 0, 0));
  route.update(point, false);
  expect(new THREE.Vector3().setFromMatrixScale(matrix(route.buoys, 31)).length()).toBe(0);
  const before = Array.from(route.buoys.instanceMatrix.array); route.update(point, false);
  expect(Array.from(route.buoys.instanceMatrix.array)).toEqual(before);
  route.update(point, true); expect(route.buoys.visible).toBe(false);
  route.update(point, false); expect(route.buoys.visible).toBe(true);
});

it('rejects missing/duplicate names, transformed, textured, oversized or animated art before mounting', () => {
  const mutations = [
    (a: ReturnType<typeof asset>) => a.buoy.removeFromParent(),
    (a: ReturnType<typeof asset>) => { a.coast.name = 'route-buoy'; },
    (a: ReturnType<typeof asset>) => { a.scene.position.x = 1; },
    (a: ReturnType<typeof asset>) => { a.material.map = new THREE.Texture(); owned.push(a.material.map); },
    (a: ReturnType<typeof asset>) => { a.material.transparent = true; },
    (a: ReturnType<typeof asset>) => { a.buoy.geometry.scale(3, 1, 1); },
    (a: ReturnType<typeof asset>) => { a.animations.push(new THREE.AnimationClip('idle', 1, [])); },
    (a: ReturnType<typeof asset>) => { const geometry = new THREE.SphereGeometry(1, 16, 16); owned.push(geometry); a.buoy.geometry = geometry; },
    (a: ReturnType<typeof asset>) => { a.buoy.geometry.getAttribute('position').setX(0, NaN); },
  ];
  for (const mutate of mutations) {
    const source = asset(); mutate(source);
    expect(() => createRouteEnvironment(source, path, farTargets())).toThrow(/route-asset/);
    expect(source.scene.parent).toBeNull();
  }
});

it('disposes only the mounted instance buffer once and never the manager-owned source', () => {
  const source = asset(), route = createRouteEnvironment(source, path, farTargets()), scene = new THREE.Scene(); scene.add(route.root);
  const geometry = vi.spyOn(source.buoy.geometry, 'dispose'), coast = vi.spyOn(source.coast.geometry, 'dispose'), material = vi.spyOn(source.material, 'dispose');
  const instances = vi.spyOn(route.buoys, 'dispose');
  route.dispose(); route.dispose(); route.update(new THREE.Vector3(), false);
  expect(instances).toHaveBeenCalledOnce(); expect(geometry).not.toHaveBeenCalled(); expect(coast).not.toHaveBeenCalled(); expect(material).not.toHaveBeenCalled();
  expect(scene.children).toEqual([]); expect(source.scene.children).toHaveLength(2);
});

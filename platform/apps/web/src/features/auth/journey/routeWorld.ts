import * as THREE from 'three';
import { smooth } from './rail';

export const ROUTE_BUOY_COUNT = 32;

/** Optional, inactive authored coast/buoy adapter. The asset manager retains ownership
 * of source buffers/materials. The caller attaches root and calls update from its
 * existing scene frame; no loader, clock, rail mutation or resource cache lives here. */
export function createRouteEnvironment(asset: { scene: THREE.Object3D; animations: readonly THREE.AnimationClip[] }, path: THREE.Curve<THREE.Vector3>, targets: readonly THREE.Vector3[]) {
  if (asset.animations.length || targets.length !== 6 || targets.some(target => !target.toArray().every(Number.isFinite))) throw new Error('route-asset-input');
  asset.scene.updateMatrixWorld(true);
  const meshes: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  asset.scene.traverse(node => { if ((node as THREE.Mesh).isMesh) meshes.push(node as typeof meshes[number]); });
  if (meshes.length !== 2) throw new Error('route-asset-mesh-count');
  const identity = new THREE.Matrix4();
  const part = (name: string, maximum: number) => {
    const matches: THREE.Object3D[] = [];
    asset.scene.traverse(node => { if (node.name === name) matches.push(node); });
    const mesh = matches[0] as typeof meshes[number] | undefined;
    if (matches.length !== 1 || !mesh?.isMesh || mesh.children.length || mesh instanceof THREE.SkinnedMesh) throw new Error(`route-asset-node:${name}`);
    if (!mesh.matrixWorld.elements.every((value, index) => Number.isFinite(value) && Math.abs(value - identity.elements[index]!) < 1e-6)) throw new Error(`route-asset-transform:${name}`);
    const material = mesh.material;
    if (!(material instanceof THREE.MeshStandardMaterial) || material.transparent || material.opacity !== 1
      || Object.values(material).some(value => (value as THREE.Texture | null)?.isTexture)) throw new Error(`route-asset-material:${name}`);
    const position = mesh.geometry.getAttribute('position');
    const triangles = (mesh.geometry.index?.count ?? position?.count ?? 0) / 3;
    if (!position || triangles <= 0 || !Number.isInteger(triangles) || triangles > maximum || mesh.geometry.groups.length > 1
      || Object.keys(mesh.geometry.morphAttributes).length) throw new Error(`route-asset-geometry:${name}`);
    for (let index = 0; index < position.count; index++) if (![position.getX(index), position.getY(index), position.getZ(index)].every(Number.isFinite)) throw new Error(`route-asset-geometry:${name}`);
    return mesh;
  };
  const sourceCoast = part('route-coast', 300), sourceBuoy = part('route-buoy', 24);
  sourceBuoy.geometry.computeBoundingBox();
  const bounds = sourceBuoy.geometry.boundingBox!;
  if (bounds.min.x < -.181 || bounds.max.x > .181 || bounds.min.z < -.181 || bounds.max.z > .181
    || Math.abs(bounds.min.y) > .001 || bounds.max.y > .801 || bounds.max.y < .1) throw new Error('route-asset-buoy-bounds');

  // Sample before allocating: a malformed curve must not leave an instance buffer behind.
  const positions = Array.from({ length: ROUTE_BUOY_COUNT }, (_, index) => {
    const point = path.getPoint(index / (ROUTE_BUOY_COUNT - 1)).clone();
    if (!point.toArray().every(Number.isFinite)) throw new Error('route-asset-path');
    point.x += index % 2 ? 3.4 : -3.4;
    return point;
  });
  const clearances = positions.map(point => smooth((Math.min(...targets.map(target => Math.hypot(target.x - point.x, target.z - point.z))) - 7) / 2));
  const root = new THREE.Group(); root.name = 'authored-route';
  const coast = sourceCoast.clone(false);
  const buoys = new THREE.InstancedMesh(sourceBuoy.geometry, sourceBuoy.material, ROUTE_BUOY_COUNT);
  buoys.name = 'channel-buoys'; buoys.frustumCulled = false;
  root.add(coast, buoys);
  const pose = new THREE.Object3D();
  let disposed = false;
  return {
    root, buoys,
    update(cameraPosition: THREE.Vector3, sheet: boolean) {
      if (disposed) return;
      buoys.visible = !sheet;
      positions.forEach((point, index) => {
        const amount = clearances[index]! * smooth((point.distanceTo(cameraPosition) - 2.5) / 3);
        // Authored local top is at most .8m; deterministic scale keeps the marker .55–.8m.
        pose.position.set(point.x, -.12, point.z);
        pose.rotation.y = index * 2.399963229728653;
        pose.scale.setScalar(amount * (.6875 + (index % 3) * .15625));
        pose.updateMatrix(); buoys.setMatrixAt(index, pose.matrix);
      });
      buoys.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      if (disposed) return;
      disposed = true; root.removeFromParent(); root.clear();
      buoys.dispose(); // Source geometry/material disposal belongs to the asset manager.
    },
  };
}

import * as THREE from 'three';

/** Authored Y-up templates in lesson metres. Origins are activity contacts, not bounding-box centres. */
export const GARDEN_ACTIVITY_PARTS = ['plot', 'seed', 'sprout', 'look-stake', 'bed-stake', 'bed', 'link', 'step', 'lantern'] as const;
export type GardenActivityPart = typeof GARDEN_ACTIVITY_PARTS[number];
type Primitive = { geometry: THREE.BufferGeometry; material: THREE.Material; matrix: THREE.Matrix4 };
type Placement = { transform: THREE.Object3D; bindings: { mesh: THREE.InstancedMesh; index: number; local: THREE.Matrix4 }[] };

/** Cache owns GLB geometry/textures; each mount owns materials, placements and instance buffers. */
export function createGardenActivity(source: THREE.Object3D) {
  source.updateMatrixWorld(true);
  const templates = new Map<GardenActivityPart, Primitive[]>();
  for (const part of GARDEN_ACTIVITY_PARTS) {
    const name = `activity-${part}`, found: THREE.Object3D[] = [];
    source.traverse(node => { if (node.name === name) found.push(node); });
    if (found.length !== 1) throw new Error(`garden-activity-node:${name}`);
    const template = found[0]!;
    if (!template.matrix.equals(new THREE.Matrix4())) throw new Error(`garden-activity-contact-transform:${name}`);
    const inverse = template.matrixWorld.clone().invert(), primitives: Primitive[] = [];
    template.traverse(node => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      if ((mesh as THREE.SkinnedMesh).isSkinnedMesh || Array.isArray(mesh.material) || mesh.morphTargetInfluences?.length) throw new Error(`garden-activity-static-primitive:${name}`);
      if (!mesh.geometry.getAttribute('position')?.count) throw new Error(`garden-activity-empty:${name}`);
      mesh.geometry.computeBoundingBox(); const box = mesh.geometry.boundingBox!;
      if (box.isEmpty() || ![...box.min.toArray(), ...box.max.toArray()].every(Number.isFinite)) throw new Error(`garden-activity-bounds:${name}`);
      primitives.push({ geometry: mesh.geometry, material: mesh.material, matrix: inverse.clone().multiply(mesh.matrixWorld) });
    });
    if (!primitives.length || primitives.length > 2) throw new Error(`garden-activity-primitive-count:${name}`);
    templates.set(part, primitives);
  }
  const materials = new Map<THREE.Material, THREE.Material>();
  for (const primitives of templates.values()) for (const primitive of primitives) {
    const original = primitive.material;
    if (!materials.has(original)) materials.set(original, original.clone());
    primitive.material = materials.get(original)!;
  }
  const root = new THREE.Group(); root.name = 'garden-activity';
  const placements = new Map<GardenActivityPart, Placement[]>();
  const batches = new Set<() => void>();
  let generation = 0, disposed = false;
  const reset = () => {
    generation++;
    for (const mesh of root.children) (mesh as THREE.InstancedMesh).dispose();
    root.clear(); placements.clear();
  };
  const place = (part: GardenActivityPart, x: number, y: number, z: number, scale: readonly [number, number, number] = [1, 1, 1], turn = 0) => {
    if (disposed) throw new Error('garden-activity-disposed');
    const transform = new THREE.Object3D(); transform.position.set(x, y, z); transform.rotation.y = turn; transform.scale.set(...scale); transform.updateMatrix();
    const placement: Placement = { transform, bindings: [] };
    let list = placements.get(part); if (!list) placements.set(part, list = []); list.push(placement);
    const token = generation;
    return (growth: number) => {
      if (disposed || token !== generation) return false;
      transform.scale.set(...scale).multiplyScalar(growth); transform.updateMatrix();
      for (const { mesh, index, local } of placement.bindings) {
        mesh.setMatrixAt(index, transform.matrix.clone().multiply(local)); mesh.instanceMatrix.needsUpdate = true;
      }
      return true;
    };
  };
  const flush = () => {
    for (const [part, list] of placements) for (const primitive of templates.get(part)!) {
      const mesh = new THREE.InstancedMesh(primitive.geometry, primitive.material, list.length);
      mesh.name = `activity-${part}`; mesh.frustumCulled = false;
      list.forEach((placement, index) => {
        mesh.setMatrixAt(index, placement.transform.matrix.clone().multiply(primitive.matrix));
        placement.bindings.push({ mesh, index, local: primitive.matrix });
      });
      root.add(mesh);
    }
  };
  // Animated floating props are scene-owned objects sharing the same mount-owned materials and cached geometry.
  const object = (part: GardenActivityPart) => {
    if (disposed) throw new Error('garden-activity-disposed');
    const group = new THREE.Group(); group.name = `activity-${part}`;
    for (const primitive of templates.get(part)!) {
      const mesh = new THREE.Mesh(primitive.geometry, primitive.material);
      primitive.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale); group.add(mesh);
    }
    return group;
  };
  const batch = (part: GardenActivityPart, count: number) => {
    if (disposed) throw new Error('garden-activity-disposed');
    const group = new THREE.Group(), transform = new THREE.Object3D();
    const meshes = templates.get(part)!.map(primitive => {
      const mesh = new THREE.InstancedMesh(primitive.geometry, primitive.material, count); mesh.frustumCulled = false;
      for (let i = 0; i < count; i++) mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
      group.add(mesh); return { mesh, local: primitive.matrix };
    });
    let released = false;
    const release = () => { if (released) return; released = true; meshes.forEach(({ mesh }) => mesh.dispose()); group.removeFromParent(); group.clear(); batches.delete(release); };
    batches.add(release);
    return { root: group, dispose: release, set(index: number, x: number, y: number, z: number) {
      if (released) return;
      transform.position.set(x, y, z); transform.updateMatrix();
      for (const { mesh, local } of meshes) { mesh.setMatrixAt(index, transform.matrix.clone().multiply(local)); mesh.instanceMatrix.needsUpdate = true; }
    } };
  };
  return { root, reset, place, flush, object, batch, dispose() { if (disposed) return; disposed = true; reset(); batches.forEach(release => release()); root.removeFromParent(); materials.forEach(material => material.dispose()); } };
}

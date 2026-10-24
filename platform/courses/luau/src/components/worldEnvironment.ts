import * as THREE from 'three';
import type { PartId, SceneState } from '../types';
import type { UpgradeId } from '../lib/world';

const partIds = ['Platform', 'Platform2', 'Gate'] as const satisfies readonly PartId[];
const upgradeNodes = { garden: 'Garden', pond: 'Pond', lookout: 'Lookout' } as const satisfies Record<UpgradeId, string>;
const names = ['LeftIsland', 'RightIsland', 'Bridge', ...partIds, ...Object.values(upgradeNodes)] as const;
const centres: Record<PartId, [number, number, number]> = { Platform: [-2.7, -.15, 0], Platform2: [2.7, -.15, 0], Gate: [6.8, 1.15, 0] };

/** Both legacy meshes and authored groups use the same property/replay path. */
export function worldPartMaterials(part: THREE.Object3D) {
  const result = new Set<THREE.MeshStandardMaterial>();
  part.traverse(node => {
    const mesh = node as THREE.Mesh;
    if (mesh.isMesh) for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (material instanceof THREE.MeshStandardMaterial) result.add(material);
    }
  });
  return [...result];
}

export function worldPartCentre(part: THREE.Object3D) {
  return part.getWorldPosition(new THREE.Vector3());
}

/** Preserve each authored surface's current colour when a replay starts mid-transition. */
export function tweenWorldPart(part: THREE.Object3D, color: string, opacity: number) {
  const to = new THREE.Color(color);
  const surfaces = worldPartMaterials(part).map(material => ({ material, color: material.color.clone(), opacity: material.opacity }));
  return (progress: number) => {
    const t = THREE.MathUtils.clamp(progress, 0, 1);
    for (const from of surfaces) {
      const material = from.material;
      material.color.copy(from.color).lerp(to, t);
      material.opacity = THREE.MathUtils.lerp(from.opacity, opacity, t);
      material.transparent = material.opacity < 1;
      material.depthWrite = material.opacity > .5;
      material.needsUpdate = true;
    }
    part.traverse(node => {
      const mesh = node as THREE.Mesh;
      if (mesh.isMesh) mesh.castShadow = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).some(material => material.opacity > .5);
    });
  };
}

export function pickWorldPart(ray: THREE.Raycaster, parts: Record<PartId, THREE.Object3D>): PartId | null {
  const hit = ray.intersectObjects(Object.values(parts), true)[0];
  if (!hit) return null;
  let node: THREE.Object3D | null = hit.object;
  while (node) {
    const id = node.userData.partId as PartId;
    if (partIds.includes(id)) return id;
    node = node.parent;
  }
  return null;
}

function resources(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const skeletons = new Set<THREE.Skeleton>();
  root.traverse(node => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) skeletons.add((mesh as THREE.SkinnedMesh).skeleton);
    geometries.add(mesh.geometry);
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      materials.add(material);
      for (const value of Object.values(material)) if ((value as THREE.Texture | null)?.isTexture) textures.add(value as THREE.Texture);
    }
  });
  return { geometries, materials, textures, skeletons };
}

function release(root: THREE.Object3D, owned: ReturnType<typeof resources>) {
  root.removeFromParent();
  owned.geometries.forEach(item => item.dispose());
  owned.materials.forEach(item => item.dispose());
  owned.textures.forEach(item => item.dispose());
  owned.skeletons.forEach(item => item.dispose());
  root.clear();
}

/** Free an unadopted GLTF scene/group, including a load that arrives after its host unmounts. */
export function disposeWorldAsset(root: THREE.Object3D) {
  release(root, resources(root));
}

/**
 * Optional authored replacement; no loader, scene mounting, physics or animation.
 * The supplied group owns all its resources (never a clone sharing another live asset).
 * Required direct children: LeftIsland, RightIsland, Bridge, Gate, Garden, Pond, Lookout.
 * Bridge owns Platform and Platform2 directly; every bridge mesh belongs to one of them.
 * Names are unique throughout the asset.
 * All coordinates are already in the existing Y-up world; this adapter never rescales them.
 * Platform/2: (+/-2.7,-.15,0), 5.1 x .65 x 3.25; Gate: (6.8,1.15,0), .5 x 3.2 x 4.6.
 * Validation is atomic: failure leaves ownership with the caller. Success transfers it
 * to this adapter. A caller abandoning a late load uses disposeWorldAsset instead.
 */
export function createWorldEnvironment(root: THREE.Group) {
  const nodes = new Map<string, THREE.Object3D>();
  root.traverse(node => {
    if (!(names as readonly string[]).includes(node.name)) return;
    if (nodes.has(node.name)) throw new Error(`Duplicate Luau environment node: ${node.name}`);
    nodes.set(node.name, node);
  });
  for (const name of names) {
    const node = nodes.get(name);
    if (!node) throw new Error(`Missing Luau environment node: ${name}`);
    const parent = name === 'Platform' || name === 'Platform2' ? nodes.get('Bridge') : root;
    if (node.parent !== parent) throw new Error(`Wrong Luau environment parent: ${name}`);
    let count = 0;
    node.traverse(child => { if ((child as THREE.Mesh).isMesh) count++; });
    if (!count) throw new Error(`Empty Luau environment node: ${name}`);
  }
  const parts = Object.fromEntries(partIds.map(id => [id, nodes.get(id)!])) as Record<PartId, THREE.Object3D>;
  nodes.get('Bridge')!.traverse(node => {
    if (!(node as THREE.Mesh).isMesh) return;
    let ancestor: THREE.Object3D | null = node;
    while (ancestor && ancestor !== parts.Platform && ancestor !== parts.Platform2) ancestor = ancestor.parent;
    if (!ancestor) throw new Error('Uncontrolled Luau bridge mesh: every surface must belong to Platform or Platform2');
  });
  const meshes = Object.fromEntries(partIds.map(id => {
    const list: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[]>[] = [];
    parts[id].traverse(node => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (!(Array.isArray(mesh.material) ? mesh.material : [mesh.material]).every(material => material instanceof THREE.MeshStandardMaterial)) {
        throw new Error(`Unsupported Luau part material: ${id}`);
      }
      list.push(mesh as typeof list[number]);
    });
    return [id, list];
  })) as Record<PartId, THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[]>[]>;

  const owned = resources(root);
  root.updateMatrixWorld(true);
  for (const id of partIds) {
    // Exports may bake vertices in world coordinates. Give each programmable object
    // the lesson's centre without moving its surfaces or the selection/camera cue.
    const source = parts[id], parent = source.parent!;
    const centre = parent.worldToLocal(root.localToWorld(new THREE.Vector3(...centres[id])));
    if (!source.position.equals(centre)) {
      const pivot = new THREE.Group(); pivot.name = id; pivot.position.copy(centre);
      parent.add(pivot); pivot.updateMatrixWorld(true); pivot.attach(source);
      source.name = `${id}Geometry`; parts[id] = pivot;
    }
    // Exporters may share a material across land, bridge and gate. Each programmable
    // object needs its own colour/opacity without changing the others or the land.
    const copies = new Map<THREE.MeshStandardMaterial, THREE.MeshStandardMaterial>();
    parts[id].traverse(node => { node.userData.partId = id; });
    for (const mesh of meshes[id]) {
      const copy = (source: THREE.MeshStandardMaterial) => {
        let material = copies.get(source);
        if (!material) { material = source.clone(); copies.set(source, material); owned.materials.add(material); }
        return material;
      };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(copy) : copy(mesh.material);
    }
  }
  let disposed = false;
  const setUpgrades = (ids: readonly string[]) => {
    if (disposed) return;
    for (const [id, name] of Object.entries(upgradeNodes)) nodes.get(name)!.visible = ids.includes(id);
  };
  setUpgrades([]);
  return {
    root, parts,
    setUpgrades,
    update(state: SceneState) {
      if (disposed) return;
      for (const id of partIds) for (const mesh of meshes[id]) {
        const part = state[id];
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          material.color.set(part.Color);
          material.opacity = 1 - part.Transparency;
          material.transparent = part.Transparency > 0;
          material.depthWrite = part.Transparency < .5;
          material.needsUpdate = true;
        }
        mesh.castShadow = part.Transparency < .5;
        // CanCollide remains lesson state. Existing canWalk has no state-dependent
        // collision physics; invisible parts remain selectable through their IDs.
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true; release(root, owned);
    },
  };
}

/** A separately qualified hardhat uses its authored local origin at the head anchor.
 * No guessed rescaling: its packed dimensions must already fit the explorer. */
export function adoptWorldHardHat(root: THREE.Group, parent: THREE.Group) {
  const hats: THREE.Object3D[] = [];
  root.traverse(node => { if (node.name === 'HardHat') hats.push(node); });
  if (hats.length !== 1) throw new Error('Expected one authored HardHat node');
  let meshes = 0; hats[0]!.traverse(node => { if ((node as THREE.Mesh).isMesh) meshes++; });
  if (!meshes) throw new Error('Empty authored HardHat');
  const fallback = [...parent.children];
  fallback.forEach(node => { node.visible = false; }); parent.add(root);
  let disposed = false;
  return { dispose() {
    if (disposed) return; disposed = true;
    disposeWorldAsset(root); fallback.forEach(node => { node.visible = true; });
  } };
}

/** Keep the fitted world-space hat pose, then inherit actual head motion and turns. */
export function bindWorldHardHat(explorer: THREE.Object3D, hat: THREE.Group) {
  const head = explorer.getObjectByName('Head');
  if (!head || !(head as THREE.Bone).isBone) return false;
  head.updateWorldMatrix(true, false); hat.updateWorldMatrix(true, false);
  head.attach(hat);
  return true;
}

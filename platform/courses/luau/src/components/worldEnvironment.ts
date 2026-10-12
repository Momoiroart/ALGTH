import * as THREE from 'three';
import type { PartId, SceneState } from '../types';
import type { UpgradeId } from '../lib/world';

const partIds = ['Platform', 'Platform2', 'Gate'] as const satisfies readonly PartId[];
const upgradeNodes = { garden: 'Garden', pond: 'Pond', lookout: 'Lookout' } as const satisfies Record<UpgradeId, string>;
const names = ['LeftIsland', 'RightIsland', 'Bridge', ...partIds, ...Object.values(upgradeNodes)] as const;

function resources(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  root.traverse(node => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    geometries.add(mesh.geometry);
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      materials.add(material);
      for (const value of Object.values(material)) if ((value as THREE.Texture | null)?.isTexture) textures.add(value as THREE.Texture);
    }
  });
  return { geometries, materials, textures };
}

function release(root: THREE.Object3D, owned: ReturnType<typeof resources>) {
  root.removeFromParent();
  owned.geometries.forEach(item => item.dispose());
  owned.materials.forEach(item => item.dispose());
  owned.textures.forEach(item => item.dispose());
  root.clear();
}

/** Free an unadopted GLTF scene/group, including a load that arrives after its host unmounts. */
export function disposeWorldAsset(root: THREE.Group) {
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
  for (const id of partIds) {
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

import { Mesh, MeshStandardMaterial, type Object3D } from 'three';

export const propFiles = { tile: 'mars-tile.glb', dock: 'mars-dock-v1.gltf' } as const;
type PropKind = keyof typeof propFiles;

function namedPart(root: Object3D, name: string) {
  const matches: Object3D[] = [];
  root.traverse(node => { if (node.name === name) matches.push(node); });
  return matches.length === 1 ? matches[0] : undefined;
}

function namedMesh(root: Object3D, name: string) {
  const part = namedPart(root, name);
  return part instanceof Mesh ? part : null;
}

function parts(kind: PropKind, root: Object3D) {
  const ring = namedMesh(root, kind === 'tile' ? 'EdgeLight' : 'RingLight');
  if (!ring) return null;
  if (kind === 'tile') {
    const top = namedPart(root, 'TileTop');
    const surfaces: Mesh[] = [];
    top?.traverse(node => { if (node instanceof Mesh) surfaces.push(node); });
    return surfaces.length && !surfaces.includes(ring) ? { kind, ring, surfaces } : null;
  }
  const slot = namedMesh(root, 'BatterySlot');
  return slot && slot.material instanceof MeshStandardMaterial ? { kind, ring, slot, material: slot.material } : null;
}

export function tileLighting(surfaces: Mesh[], ring: Mesh) {
  const idle = surfaces.map(mesh => mesh.material);
  const ringIdle = ring.material;
  return (lit?: { top: Mesh['material']; ring: Mesh['material'] }) => {
    surfaces.forEach((mesh, i) => { mesh.material = lit ? lit.top : idle[i]!; });
    ring.material = lit ? lit.ring : ringIdle;
  };
}

export async function loadMarsProp(kind: PropKind, load: (file: string) => Promise<Object3D>) {
  try {
    const root = await load(propFiles[kind]);
    return parts(kind, root) ? root : null;
  } catch { return null; }
}

export function instantiateMarsProp(kind: 'tile', source: Object3D): { root: Object3D; surfaces: Mesh[]; ring: Mesh } | null;
export function instantiateMarsProp(kind: 'dock', source: Object3D): { root: Object3D; ring: Mesh; slot: Mesh; slotMaterial: MeshStandardMaterial } | null;
export function instantiateMarsProp(kind: PropKind, source: Object3D): { root: Object3D } | null;
export function instantiateMarsProp(kind: PropKind, source: Object3D) {
  const root = source.clone(true);
  const named = parts(kind, root);
  if (!named) return null;
  const { ring } = named;
  root.traverse(node => { if (node instanceof Mesh) node.castShadow = node.receiveShadow = true; });
  if (named.kind === 'tile') return { root, surfaces: named.surfaces, ring };
  const slotMaterial = named.material.clone();
  named.slot.material = slotMaterial;
  return { root, ring, slot: named.slot, slotMaterial };
}

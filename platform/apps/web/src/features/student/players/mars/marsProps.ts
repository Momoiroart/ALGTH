import { Mesh, MeshStandardMaterial, type Object3D } from 'three';

export const propFiles = { tile: 'mars-tile.glb', dock: 'mars-dock-v1.gltf' } as const;
type PropKind = keyof typeof propFiles;

function namedMesh(root: Object3D, name: string) {
  const matches: Object3D[] = [];
  root.traverse(node => { if (node.name === name) matches.push(node); });
  return matches.length === 1 && matches[0] instanceof Mesh ? matches[0] : null;
}

function parts(kind: PropKind, root: Object3D) {
  const ring = namedMesh(root, kind === 'tile' ? 'EdgeLight' : 'RingLight');
  const part = namedMesh(root, kind === 'tile' ? 'TileTop' : 'BatterySlot');
  if (!ring || !part || (kind === 'dock' && !(part.material instanceof MeshStandardMaterial))) return null;
  return { ring, part };
}

export async function loadMarsProp(kind: PropKind, load: (file: string) => Promise<Object3D>) {
  try {
    const root = await load(propFiles[kind]);
    return parts(kind, root) ? root : null;
  } catch { return null; }
}

export function instantiateMarsProp(kind: 'tile', source: Object3D): { root: Object3D; top: Mesh; ring: Mesh } | null;
export function instantiateMarsProp(kind: 'dock', source: Object3D): { root: Object3D; ring: Mesh; slot: Mesh; slotMaterial: MeshStandardMaterial } | null;
export function instantiateMarsProp(kind: PropKind, source: Object3D): { root: Object3D } | null;
export function instantiateMarsProp(kind: PropKind, source: Object3D) {
  const root = source.clone(true);
  const named = parts(kind, root);
  if (!named) return null;
  const { ring, part } = named;
  root.traverse(node => { if (node instanceof Mesh) node.castShadow = node.receiveShadow = true; });
  if (kind === 'tile') return { root, top: part, ring };
  const slotMaterial = (part.material as MeshStandardMaterial).clone();
  part.material = slotMaterial;
  return { root, ring, slot: part, slotMaterial };
}

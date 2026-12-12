import * as THREE from 'three';
import type { StageAsset, StagePicture } from '../types';

// Art's R5-Contract.md. Height is measured before burial, not the longest
// dimension used by the host loader.
export const heights = {
  tent: 2.20, palm: 3.10, hearth: .93, lantern: .86, mesa: 4.10,
  sand: 1.42, vault: 6.45, crystals: 2.12, cave: 1.42,
} as const;
const prop = (name: string): StageAsset => ({ group: 'props', name });
const model = (name: string): StageAsset => ({ group: 'models', name });
const torch = prop('ck-fire-torch');
export const slots = { torch: 0, rock: 1, tent: 2, palm: 3, mesa: 4, vault: 2, crystals: 3 } as const;
const camp: StageAsset[] = [
  model('ck-hearth-g2'), prop('ck-sand-rocks-g2'), model('ck-camp-tent-g2'),
  model('ck-palm-g2'), prop('ck-mesa-g2'),
];
const cave: StageAsset[] = [
  torch, prop('ck-cave-rocks-g2'), prop('ck-cave-vault-g2'), prop('ck-jade-crystals-g2'),
];

export function worldAssets(id: string) {
  if (id === 'ck-cave-dark') return cave;
  if (id === 'ck-camp-dusk' || id === 'ck-camp-dusk-pilot') return camp;
  return undefined;
}

export function campAnchors(rear: number, kit: number) {
  return {
    tent: [slots.tent, heights.tent, 2.24, rear - 2.70, THREE.MathUtils.degToRad(-14), .04 * kit],
    palm: [slots.palm, heights.palm, -1.36, rear - 2.70, THREE.MathUtils.degToRad(-16), .04 * kit],
    hearth: [-.21, rear - 1.43],
  } as const;
}

export function fitHeight(root: THREE.Group, height: number) {
  const box = new THREE.Box3().setFromObject(root);
  const h = box.max.y - box.min.y;
  if (h > 0) root.scale.multiplyScalar(height / h);
}

// Measure the rotated footprint, not the raw depth. Keep at least .35 clear
// behind the last row even if a replacement has a longer awning.
export function clearRear(root: THREE.Group, z: number, rear: number) {
  const front = new THREE.Box3().setFromObject(root).max.z;
  return Math.min(z, rear - .35 - front);
}

// StageScene owns the animated holder and its .74 fit. Attach at the base
// inside it, so the retreat tween can still scale and translate the holder.
// G2 opts in via the GLTF scene name. No second loader, actor or mixer.
export function bindActors(scene: THREE.Scene, first: StagePicture) {
  const rows = first.cells.length, cols = first.cells[0].length;
  for (const holder of scene.children) {
    if (!(holder instanceof THREE.Group) || holder.children.length !== 1) continue;
    const model = holder.children[0];
    if (!(model instanceof THREE.Group)) continue;
    const x = holder.position.x + (cols - 1) / 2, y = holder.position.z + (rows - 1) / 2;
    const cell = first.cells[y]?.[x];
    // StageScene loads the lantern (models/ck-lantern-g2.glb at G2) and
    // owns its animated LanternGlass material. Keep the shared light intact.
    if (cell?.lantern && model.name === 'CK_Lantern_G2') {
      fitHeight(holder, heights.lantern);
      // The host owns an independent glass material per light. Darken the
      // painted yellow while off, without muting its animated emission.
      model.traverse(node => {
        if (node instanceof THREE.Mesh && node.material.name === 'LanternGlass') {
          node.material.color.multiplyScalar(.18);
        }
      });
      holder.name = 'Lantern anchor ' + x + ',' + y;
    }
    if (!cell?.crab) continue;
    holder.name = 'Crab anchor ' + x + ',' + y;
    if (model.name !== 'CK_Crab_G2') continue;
    const factor = .91 / .74;
    model.position.multiplyScalar(factor);
    model.scale.multiplyScalar(factor);
    holder.rotation.y = THREE.MathUtils.degToRad(-14);
  }
}

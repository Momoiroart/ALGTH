import { dimensions } from './world3d/m2/assets';
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { CLEAR_MS, TOKEN_SIZE, guardianFrame, makeSwordGesture } from './guardianMotion';
import { ICE_HEIGHT, placeIce } from './frostMotion';
import type { StagePicture, StagePoint } from './types';
import type { KitActor } from './kitActor';

type Fit = (model: GLTF, size: number) => { holder: THREE.Group };

// A ridge behind the path, evergreens outside its edges. Clone the two
// scenery assets locally so the camera never needs a black sky or a poster.
export function snowPass(scene: THREE.Scene, cols: number, _rows: number, ridge: GLTF, tree: GLTF, fit: Fit, floorY: number) {
  const range = fit(ridge, 8).holder;
  const pine = fit(tree, dimensions.tree).holder;
  const height = (node: THREE.Group) => new THREE.Box3().setFromObject(node, true).getSize(new THREE.Vector3()).y;
  range.scale.setScalar(dimensions.peak / height(range));
  pine.scale.setScalar(dimensions.tree / height(pine));
  for (const side of [-2, -1, 0, 1, 2]) {
    const peak = range.clone();
    peak.name = 'frost-ridge';
    const outer = Math.abs(side) > 1;
    peak.scale.multiplyScalar(outer ? 0.88 : side ? 0.83 : 1);
    peak.position.set(outer ? side * 7.6 : side * 7, floorY - 0.14, outer ? -18.5 : -16 + Math.abs(side) * 2);
    scene.add(peak);
    if (side !== -1 && side !== 1) continue;
    for (const n of [0, 1, 2, 3]) {
      const fir = pine.clone();
      fir.name = 'snow-pine';
      fir.scale.multiplyScalar(1 - n * 0.065);
      fir.position.set(side * (Math.max(5.7, cols / 2 + 1.4) + n * 1.18), floorY - 0.055, -4 - n * 1.55);
      scene.add(fir);
    }
  }
}

export function frozenWalls(scene: THREE.Scene, first: StagePicture, actor: KitActor,
  at: (p: StagePoint) => THREE.Vector3, fit: Fit, [solid, split, shards, action]: GLTF[]) {
  const token = fit(action, TOKEN_SIZE).holder;
  token.name = 'ice-action';
  token.traverse(node => {
    if (node instanceof THREE.Mesh && node.material instanceof THREE.MeshStandardMaterial) {
      node.material.emissive.setHex(0xffbc55);
      node.material.emissiveIntensity = .42;
    }
  });
  scene.add(token);
  const gesture = makeSwordGesture(actor.body, actor.root, token);
  const shardGeom = new THREE.OctahedronGeometry(0.11, 0);
  const shardMat = new THREE.MeshStandardMaterial({ color: 0xaee6ff, roughness: 0.42 });
  const walls = first.cells.flatMap((row, y) => row.flatMap((cell, x) => {
    if (!cell.ice) return [];
    const origin = at({ x, y });
    const models = [solid, split, shards].map((asset, index) => {
      const model = fit(asset, index < 2 ? ICE_HEIGHT : 0.72).holder;
      model.name = ['ice-intact', 'ice-cracked', 'ice-broken'][index];
      if (index === 2) {
        // M2-A broken shards ship as a single walkable manifold; drive radial shards via code.
        const burst = new THREE.Group();
        burst.name = 'ice-burst-group';
        burst.visible = false;
        burst.scale.setScalar(0.001);
        for (const [sx, sy, sz] of [[-0.14, 0.12, -0.1], [0.16, 0.16, 0.08], [-0.1, 0.14, 0.16], [0.12, 0.18, -0.14]] as const) {
          const chip = new THREE.Mesh(shardGeom, shardMat);
          chip.castShadow = chip.receiveShadow = true;
          chip.position.set(sx, sy, sz);
          chip.userData = { restX: sx, restY: sy, restZ: sz };
          burst.add(chip);
        }
        model.add(burst);
      }
      model.position.copy(origin);
      scene.add(model);
      return model;
    });
    return [{ x, y, origin, models }];
  }));
  return {
    update(now: StagePicture, snap: boolean) {
      token.visible = false;
      let active: ReturnType<typeof guardianFrame> | undefined;
      let state = 'none';
      for (const { x, y, origin, models } of walls) {
        const ice = now.cells[y][x].ice!;
        const age = !snap && ice.start !== undefined ? performance.now() - ice.start : undefined;
        if (age !== undefined && age < CLEAR_MS) active = guardianFrame(age);
        state = placeIce(models, origin, age ?? (ice.broken ? CLEAR_MS : 0));
      }
      return { active, state };
    },
    pose(frame: ReturnType<typeof guardianFrame>) {
      gesture(frame);
      token.visible = frame.show > 0;
      token.scale.x *= 1.46;
      token.scale.z *= 1.46;
    },
  };
}

import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { CLEAR_MS, TOKEN_SIZE, guardianFrame, makeSwordGesture } from './guardianMotion';
import { ICE_HEIGHT, ICE_WIDTH, placeIce } from './frostMotion';
import type { StagePicture, StagePoint } from './types';
import type { KitActor } from './kitActor';

type Fit = (model: GLTF, size: number) => { holder: THREE.Group };

// A ridge behind the path, evergreens outside its edges. Clone the two
// scenery assets locally so the camera never needs a black sky or a poster.
export function snowPass(scene: THREE.Scene, cols: number, rows: number, ridge: GLTF, tree: GLTF, fit: Fit, floorY: number) {
  const range = fit(ridge, 4.3).holder;
  const pine = fit(tree, 1.75).holder;
  for (const side of [-1, 1]) {
    const peak = range.clone();
    peak.name = 'frost-ridge';
    peak.scale.set(cols / 7, .73, .83);
    peak.position.set(side * cols * .28, floorY, -rows / 2 - 1.85);
    peak.rotation.y = side * .32;
    scene.add(peak);
    for (const n of [0, 1]) {
      const fir = pine.clone();
      fir.name = 'snow-pine';
      fir.scale.setScalar(n ? .65 : 1);
      fir.position.set(side * (cols / 2 + .32 + n * .4), floorY, -rows * .44 + n * 1.1);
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
  const walls = first.cells.flatMap((row, y) => row.flatMap((cell, x) => {
    if (!cell.ice) return [];
    const origin = at({ x, y });
    const models = [solid, split, shards].map((asset, index) => {
      const model = fit(asset, ICE_WIDTH).holder;
      model.name = ['ice-intact', 'ice-cracked', 'ice-broken'][index];
      if (index < 2) {
        const cap = model.getObjectByName(index ? 'Snow_layer001' : 'Snow_layer') ?? model;
        model.scale.y = ICE_HEIGHT / new THREE.Box3().setFromObject(cap, true).max.y;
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

import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { StagePicture, StagePoint } from './types';
import type { KitActor } from './kitActor';
import { CASTLE_BEAT_MS, DOOR_HEIGHT, KEY_SIZE, castleFrame, placeDoor, showKey } from './castleMotion';

type Fit = (model: GLTF, size: number) => { holder: THREE.Group };

export function castleScene(scene: THREE.Scene, first: StagePicture, actor: KitActor,
  at: (point: StagePoint) => THREE.Vector3, fit: Fit, [keyAsset, doorAsset, wallAsset]: GLTF[], floorY: number) {
  const width = first.cells[0].length, depth = first.cells.length;
  const wall = fit(wallAsset, 1.65).holder;
  // The old arch looked like an extra exit. Join the measured 1.61-wide stone bases behind the path.
  const ends = width >= 7 ? 2 : 1;
  for (let i = -ends; i <= ends; i++) {
    const rampart = wall.clone();
    rampart.name = 'castle-battlement';
    rampart.position.set(i * 1.6, floorY, -depth / 2 - .83);
    scene.add(rampart);
  }

  const key = fit(keyAsset, KEY_SIZE).holder;
  key.traverse(node => {
    if (node instanceof THREE.Mesh && node.material instanceof THREE.MeshStandardMaterial) {
      node.material.emissive.setHex(0xffae2e);
      node.material.emissiveIntensity = .32;
    }
  });
  const held = key.clone();
  held.name = 'castle-in-hand';
  scene.add(held);
  const props = first.cells.flatMap((row, y) => row.flatMap((cell, x) => {
    if (!cell.castleKey && !cell.castleDoor) return [];
    const prop = cell.castleKey ? key.clone() : fit(doorAsset, DOOR_HEIGHT).holder;
    prop.name = `castle-${cell.castleKey ? 'key' : 'door'}-${x},${y}`;
    scene.add(prop);
    return [{ x, y, prop, origin: at({ x, y }) }];
  }));

  return {
    update(now: StagePicture, snap: boolean) {
      const beat = now.castleBeat;
      const ms = !snap && beat ? performance.now() - beat.start : CASTLE_BEAT_MS;
      const active = beat && ms < CASTLE_BEAT_MS ? castleFrame(beat.action, ms) : undefined;
      held.visible = false;
      for (const { x, y, prop, origin } of props) {
        const cell = now.cells[y][x];
        const here = beat?.at.x === x && beat.at.y === y ? active : undefined;
        if (cell.castleKey) {
          if (cell.castleKey.taken || here) prop.visible = false;
          else showKey(prop, origin, actor.root, actor.rightHand);
        } else if (cell.castleDoor?.open && !here) prop.visible = false;
        else placeDoor(prop, origin, here, cell.castleDoor?.stairs);
      }
      return active;
    },
    pose(point: StagePoint, frame: ReturnType<typeof castleFrame>) {
      showKey(held, at(point), actor.root, actor.rightHand, frame);
    },
  };
}

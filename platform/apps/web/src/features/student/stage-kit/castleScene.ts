import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { StagePicture, StagePoint } from './types';
import type { KitActor } from './kitActor';
import { rearMarker } from './world3d/m2/assets';
import { CASTLE_BEAT_MS, DOOR_HEIGHT, KEY_SIZE, castleFrame, placeDoor, showKey } from './castleMotion';

type Fit = (model: GLTF, size: number) => { holder: THREE.Group };

function enableShadows(root: THREE.Object3D) {
  root.traverse(node => {
    if (node instanceof THREE.Mesh) node.castShadow = node.receiveShadow = true;
  });
}

function addKeyEmissive(root: THREE.Object3D) {
  root.traverse(node => {
    if (node instanceof THREE.Mesh && node.material instanceof THREE.MeshStandardMaterial) {
      node.material = node.material.clone();
      node.material.emissive.setHex(0xffae2e);
      node.material.emissiveIntensity = 0.28;
    }
  });
}

export function castleScene(
  scene: THREE.Scene,
  first: StagePicture,
  actor: KitActor,
  at: (point: StagePoint) => THREE.Vector3,
  fit: Fit,
  [keyAsset, doorAsset, wallAsset]: GLTF[],
  floorY: number
) {
  const width = first.cells[0].length;
  const wall = fit(wallAsset, 1.65).holder;
  const ends = Math.max(4, Math.ceil(width / 1.6));
  for (let i = -ends; i <= ends; i++) {
    const rampart = wall.clone();
    rampart.name = 'castle-battlement';
    rampart.position.set(i * 1.6, floorY - 0.38, -8.35);
    scene.add(rampart);
  }

  // #17 ck-castle-key-v2.glb ships separate Key & Plinth child nodes (0.083m air gap, minY=0).
  const keyChild = keyAsset.scene.getObjectByName('Key');
  const plinthChild = keyAsset.scene.getObjectByName('Plinth');
  const heldKeyTemplate = keyChild
    ? fit({ scene: new THREE.Group().add(keyChild.clone(true)), animations: [] } as unknown as GLTF, KEY_SIZE).holder
    : fit(keyAsset, KEY_SIZE).holder;
  addKeyEmissive(heldKeyTemplate);
  const held = heldKeyTemplate.clone(true) as THREE.Group;
  held.name = 'castle-in-hand';
  scene.add(held);

  const lockHaloMat = new THREE.MeshBasicMaterial({ color: 0xffe87d });
  const keyHaloMat = new THREE.MeshBasicMaterial({ color: 0xffdf7a, transparent: true, opacity: 0.55, depthWrite: false });

  function pickupSpot(point: StagePoint) {
    const position = at(point);
    if (first.cells[point.y][point.x].castleKey && rearMarker(first, point)) {
      position.x -= 0.15;
    }
    return position;
  }

  const props = first.cells.flatMap((row, y) =>
    row.flatMap((cell, x) => {
      if (!cell.castleKey && !cell.castleDoor) return [];
      const spot = pickupSpot({ x, y });
      let halo: THREE.Mesh | undefined;
      let doorHalo: THREE.Mesh | undefined;
      let prop: THREE.Group;

      if (cell.castleKey) {
        if (plinthChild) {
          const plinth = new THREE.Group();
          plinth.name = `castle-plinth-${x},${y}`;
          plinth.position.copy(spot);
          const plinthMesh = plinthChild.clone(true);
          enableShadows(plinthMesh);
          plinth.add(plinthMesh);
          halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.016, 8, 22), keyHaloMat);
          halo.rotation.x = Math.PI / 2;
          halo.position.y = 0.025;
          plinth.add(halo);
          scene.add(plinth);
        }
        if (keyChild) {
          prop = new THREE.Group();
          const keyMesh = keyChild.clone(true);
          enableShadows(keyMesh);
          addKeyEmissive(keyMesh);
          prop.add(keyMesh);
        } else {
          prop = heldKeyTemplate.clone(true);
        }
        prop.name = `castle-key-${x},${y}`;
      } else {
        // #18 ck-castle-twin-gate.glb ships at exact 1.0x contract size (0.94 x 1.18 x 0.40, minY=0).
        const hasTwinNodes = !!doorAsset.scene.getObjectByName('Hinge_L') && !!doorAsset.scene.getObjectByName('Hinge_R');
        if (hasTwinNodes) {
          prop = new THREE.Group();
          const gateMesh = doorAsset.scene.clone(true);
          enableShadows(gateMesh);
          prop.add(gateMesh);
        } else {
          prop = fit(doorAsset, DOOR_HEIGHT).holder;
        }
        prop.name = `castle-door-${x},${y}`;
        doorHalo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 22), lockHaloMat);
        doorHalo.position.set(0, 0.42, 0.19);
        doorHalo.visible = false;
        prop.add(doorHalo);
      }

      scene.add(prop);
      return [{ x, y, prop, origin: spot, halo, doorHalo, hasSeparateKey: !!keyChild }];
    })
  );

  return {
    update(now: StagePicture, snap: boolean) {
      const beat = now.castleBeat;
      const ms = !snap && beat ? performance.now() - beat.start : CASTLE_BEAT_MS;
      const active = beat && ms < CASTLE_BEAT_MS ? castleFrame(beat.action, ms) : undefined;
      const t = snap ? 0 : performance.now() / 1000;
      held.visible = false;
      for (const { x, y, prop, origin, halo, doorHalo, hasSeparateKey } of props) {
        const cell = now.cells[y][x];
        const here = beat?.at.x === x && beat?.at.y === y ? active : undefined;
        if (cell.castleKey) {
          if (halo) halo.visible = !cell.castleKey.taken;
          if (cell.castleKey.taken || here) {
            prop.visible = false;
          } else {
            prop.visible = true;
            prop.scale.setScalar(1);
            prop.position.copy(origin);
            if (hasSeparateKey && !snap) {
              prop.position.y += 0.03 * Math.sin(t * 2.4 + x * 0.7);
              prop.rotation.set(0, 0.16 * Math.sin(t * 1.4 + x), 0);
            } else {
              prop.rotation.set(0, 0, 0);
            }
          }
        } else if (cell.castleDoor) {
          const stairs = !!cell.castleDoor.stairs;
          const isOpen = !!cell.castleDoor.open;
          placeDoor(prop, origin, here, stairs, isOpen);
          if (doorHalo) {
            doorHalo.visible = !!here && here.glow > 0.02;
            if (doorHalo.visible && here) doorHalo.scale.setScalar(0.85 + 0.45 * here.glow);
          }
        }
      }
      return active;
    },
    pose(atPoint: StagePoint, frame: ReturnType<typeof castleFrame>) {
      showKey(held, pickupSpot(atPoint), actor.root, actor.rightHand, frame);
    },
  };
}

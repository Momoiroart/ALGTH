import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { StageCellView, StagePicture } from '../types';
import type { KitActor } from '../kitActor';
import { fitFlame, TORCH_SIZE } from '../dragonMotion';
import { dressPath } from './tiles';
import { skyline } from './skyline';
import { stageLens, type CameraView } from './camera';
import { mineralLight, stageSun } from './lighting';
import { SOIL, terrain } from './terrain';
import { slots, campAnchors, bindActors, heights, fitHeight, clearRear } from './anchors';
export type { CameraView } from './camera';
export { worldAssets } from './anchors';

export type WorldOptions = {
  cameraView?: CameraView;
  scene: THREE.Scene; sun: THREE.DirectionalLight; cols: number; rows: number;
  kit: number; full: boolean; cave: boolean; models: GLTF[];
  fit: (asset: GLTF, size: number) => { holder: THREE.Group };
};

/** Static scenery is built once. The host owns all scene geometry, textures, lights,
 * the render loop and disposal. No second canvas, model loader or animation clock. */
export function createWorld(options: WorldOptions) {
  const { scene, sun, cols, rows, kit, full, cave, models, fit } = options;
  // Keep the idle flicker on the receiver. Refresh the actual shadow on
  // movement and pose changes, plus a low-rate idle pass for breathing.
  let lastShadow = -1;
  let previousClip = '';
  sun.shadow.autoUpdate = false;
  const lens = stageLens(scene, cols, rows, kit, cave, full, options.cameraView);
  const basin = terrain(scene, cols, rows, cave);
  stageSun(sun, cols, rows);
  const half = cols / 2, rear = -rows / 2;
  const height = cave ? heights.vault : heights.mesa;
  const landmark = fit(models[cave ? slots.vault : slots.mesa], height).holder;
  fitHeight(landmark, height);
  skyline(scene, cave, rear, cave ? fit(models[slots.rock], heights.cave).holder : landmark);
  landmark.position.set(cave ? 2.72 : -12, SOIL, rear - (cave ? 7.5 : 8.3));
  landmark.traverse(node => {
    if (node instanceof THREE.Mesh) node.castShadow = false;
  });
  scene.add(landmark);
  const fire = fit(models[slots.torch], cave ? TORCH_SIZE : heights.hearth).holder;
  if (cave) {
    fitFlame(fire);
    fire.traverse(node => {
      if (!(node instanceof THREE.Mesh) || !node.name.startsWith('Flame')) return;
      if (node.material instanceof THREE.MeshStandardMaterial) {
        node.material = node.material.clone();
        node.material.emissive.setHex(0xff8e16);
        node.material.emissiveIntensity = 1.85;
        node.castShadow = false;
      }
    });
  }
  const warmth = new THREE.PointLight(0xffa34d, 0, 3.2, 1.7);
  scene.add(fire, warmth);

  function place(index: number, size: number, x: number, z: number, yaw: number, burial: number) {
    const root = fit(models[index], size).holder;
    root.rotation.y = yaw;
    fitHeight(root, size);
    if (index === slots.tent) z = clearRear(root, z, rear);
    root.position.set(x, basin.height(x, z) - burial, z);
    const bounds = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
    const palm = index === slots.palm;
    root.name = palm ? 'P - palm' : index === slots.tent ? 'T - shelter' : 'R - boulders';
    basin.contact(x, z, palm ? .4 : bounds.x * .53, palm ? .4 : bounds.z * .53);
    root.traverse(node => {
      if (!(node instanceof THREE.Mesh) || !(node.material instanceof THREE.MeshStandardMaterial)) return;
      const mat = node.material.clone();
      mat.metalness = 0;
      if (!mat.roughnessMap) mat.roughness = index === slots.rock ? .88 : palm ? .81 : .92;
      if (index === slots.rock) mat.side = THREE.FrontSide;
      node.material = mat;
    });
    scene.add(root);
    return root;
  }

  // Irregular rear silhouettes carry scale. Keep tall forms behind the last row
  // and use only low lips in front so the camera never loses Kit or Crab B.
  function rock(x: number, z: number, height: number, yaw: number) {
    place(slots.rock, height, x, z, yaw, .08 * kit);
  }
  for (const side of [-1, 1]) {
    rock(side * Math.max(5.2, half + 1.22), rear - .85, cave ? heights.cave : heights.sand, side * .86);
    if (cave || rows > 2) rock(side * (half + 1.56), .16, kit * .55, side * 1.24);
    rock(side * (half + .6), -rear + .42, kit * .18, side * .23);
  }
  let pulse: ((t: number) => void) | undefined;
  if (cave) {
    const fill = new THREE.DirectionalLight(0xc6e4ff, .54);
    fill.position.set(-2, 1.5, 4);
    scene.add(fill);
    const seams: THREE.Vector3[] = [];
    const crystal = fit(models[slots.crystals], heights.crystals).holder;
    fitHeight(crystal, heights.crystals);
    const paint: THREE.MeshStandardMaterial[] = [];
    crystal.traverse(node => {
      if (node instanceof THREE.Mesh && node.material instanceof THREE.MeshStandardMaterial) {
        node.material = node.material.clone();
        node.material.side = THREE.FrontSide;
        paint.push(node.material);
      }
    });
    function seam(x: number, z: number, size: number, yaw: number) {
      const y = basin.height(x, z);
      const root = crystal.clone(true);
      root.scale.multiplyScalar(size / heights.crystals);
      root.rotation.y = yaw;
      root.position.set(x, y - .04, z);
      scene.add(root);
      basin.contact(x, z, size * .41, size * .31);
      seams.push(new THREE.Vector3(x, y + Math.min(.46, size * .35), z));
    }
    seam(-half - .75, .42, kit * .38, .41);
    seam(half + .84, .48, kit * .38, -.3);
    seam(1.38, rear - 2.5, heights.crystals, 0);
    seam(-4.65, rear - 2.15, 1.5, .64);
    seam(5.3, rear - 2.04, 2.16, -.44);
    const power = mineralLight(scene, seams);
    pulse = t => {
      power.value = .7 + .09 * Math.sin(t * 1.8);
      for (const m of paint) m.emissiveIntensity = power.value * 1.12;
    };
    fire.visible = false;
  } else {
    const camp = campAnchors(rear, kit);
    place(...camp.tent);
    place(...camp.palm);
    const x = camp.hearth[0];
    fitHeight(fire, heights.hearth);
    const z = clearRear(fire, camp.hearth[1], rear);
    fire.name = 'H - campfire';
    const y = basin.height(x, z);
    fire.position.set(x, y - .025, z);
    warmth.position.set(x, y + .46, z);
    basin.contact(x, z, .63, .52);
  }
  basin.finish();

  // The cave adapter supplies pit separately from an ordinary gap. Keep game
  // semantics in the adapter, including reset and the hidden-road decision.
  let syncPath: (() => void) | undefined;
  let initial: StagePicture | undefined;
  function markPits(first: StagePicture) {
    initial = first;
    if (!cave) return;
    first.cells.forEach((row, y) => row.forEach((cell: StageCellView & { pit?: boolean }, x) => {
      if (!cell.pit) return;
      const pit = new THREE.Group();
      pit.position.set(x - (cols - 1) / 2, SOIL + .005, y - (rows - 1) / 2);
      const throat = new THREE.Mesh(new THREE.CircleGeometry(.425, 16),
        new THREE.MeshStandardMaterial({ color: 0x100e24, roughness: 1 }));
      throat.rotation.x = -Math.PI / 2;
      const lip = new THREE.Mesh(new THREE.TorusGeometry(.423, .058, 5, 16),
        new THREE.MeshStandardMaterial({ color: 0x987eaf, roughness: .91 }));
      lip.rotation.x = Math.PI / 2;
      lip.castShadow = lip.receiveShadow = true;
      pit.add(throat, lip);
      scene.add(pit);
    }));
  }

  const offset = new THREE.Vector3();
  // The torch clip reaches towards the crab with the left hand. Tilt the
  // shaft out from that wrist, keeping the flame and its light together.
  let torchHand: THREE.Object3D | undefined;
  function update(actor: KitActor, elapsed: number) {
    lens.tickCamera();
    if (initial) {
      syncPath = dressPath(scene, initial, cave);
      bindActors(scene, initial);
      if (!cave) {
        // The host owns visibility and opacity. Tint only the camp's mist
        // sprites and additive lamp pools once, never the warm point light.
        for (const node of scene.children) {
          if (node instanceof THREE.Sprite && node.renderOrder === 3) {
            node.material.color.multiplyScalar(.58);
          } else if (node instanceof THREE.Mesh && node.material instanceof THREE.MeshBasicMaterial &&
            node.material.blending === THREE.AdditiveBlending && node.position.y === .015) {
            node.material.color.multiplyScalar(.55);
          }
        }
      }
      initial = undefined;
    }
    syncPath?.();
    const t = full ? elapsed : 0;
    if (!full || actor.clip !== 'idle' || actor.clip !== previousClip || t - lastShadow >= .15) {
      sun.shadow.needsUpdate = true;
      lastShadow = t;
      previousClip = actor.clip;
    }
    const flicker = full ? .08 * Math.sin(t * 7.7) + .04 * Math.sin(t * 11.3) : 0;
    if (pulse) {
      pulse(t);
      fire.visible = actor.clip === 'torch';
      // Follow the live hand after the mixer has advanced. Never move a joint or
      // change the clip time, even in the static forward-facing torch pose.
      if (fire.visible) {
        fire.quaternion.copy(actor.root.quaternion);
        torchHand ??= actor.body.getObjectByName('LeftHand') ?? actor.rightHand;
        fire.rotateX(.98);
        fire.rotateZ(-.38);
        torchHand.getWorldPosition(fire.position);
        fire.position.sub(offset.set(0, .25, 0).applyQuaternion(fire.quaternion));
        warmth.position.copy(fire.position).add(offset.set(0, .69, 0).applyQuaternion(fire.quaternion));
      }
    }
    warmth.intensity = fire.visible ? (cave ? 3.4 : 1.5) * (1 + flicker) : 0;
  }
  return { camera: lens.camera, resize: lens.resize, setCameraView: lens.setCameraView, update, markPits };
}

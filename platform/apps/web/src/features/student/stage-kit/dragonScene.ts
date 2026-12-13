import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { KitActor } from './kitActor';
import type { StagePicture, StagePoint } from './types';
import {
  DRAGON_EULER, DRAGON_OFFSET_Z, FLARE_MS, ROOF, SANCTUARY_Z, TORCH_MS, TORCH_SIZE, TOWER_BASE,
  dragonGreeting, fitFlame, goalFrame, holdTorch, torchFrame, towerAnimation, victoryPose,
} from './dragonMotion';

type Fit = (model: GLTF, size: number) => { holder: THREE.Group; object: THREE.Object3D; clips: THREE.AnimationClip[] };

function enableShadows(root: THREE.Object3D) {
  root.traverse(node => {
    if (node instanceof THREE.Mesh) node.castShadow = node.receiveShadow = true;
  });
}

function buildHearthFlame() {
  const fire = new THREE.Group();
  fire.name = 'dragon-hearth-fire';
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.14, 0.42, 7),
    new THREE.MeshBasicMaterial({ color: 0xffe06b })
  );
  core.position.y = 0.21;
  fire.add(core);
  for (const side of [-1, 1]) {
    const tongue = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.09, 0.26, 7),
      new THREE.MeshBasicMaterial({ color: 0xff7b24 })
    );
    tongue.position.set(side * 0.09, 0.13, 0);
    tongue.rotation.z = -side * 0.26;
    fire.add(tongue);
  }
  fire.visible = false;
  return fire;
}

export function dragonScene(scene: THREE.Scene, first: StagePicture, actor: KitActor, at: (p: StagePoint) => THREE.Vector3,
  fit: Fit, assets: { dragon: GLTF; tower: GLTF; torch?: GLTF; target?: GLTF }) {
  const cheer = victoryPose(actor.body);

  // #19 ck-dragon-sanctuary.glb (4.80 x 4.85 x 4.00, flat balcony Y=3.2400) placed at scale=1.
  const sanctuaryObj = clone(assets.tower.scene);
  enableShadows(sanctuaryObj);
  const tower = new THREE.Group().add(sanctuaryObj);
  tower.name = 'dragon-tower';
  tower.position.set(0, TOWER_BASE, SANCTUARY_Z);

  // #25 ck-lantern-dragon.glb (1.64 x 1.28 x 1.10) placed at relative (0, 3.24, +0.26), scale=1,
  // with exact parent Euler XYZ radians (0.022, 0, -0.001) so all 4 paws seat flush on deck.
  const dragonObj = clone(assets.dragon.scene);
  enableShadows(dragonObj);
  const dragonHolder = new THREE.Group().add(dragonObj);
  dragonHolder.name = 'lantern-dragon';
  dragonHolder.position.set(0, ROOF, SANCTUARY_Z + DRAGON_OFFSET_Z);
  dragonHolder.rotation.order = 'XYZ';
  dragonHolder.rotation.set(DRAGON_EULER[0], DRAGON_EULER[1], DRAGON_EULER[2]);

  const mixer = new THREE.AnimationMixer(dragonObj);
  const fly = towerAnimation(mixer, assets.dragon.animations);
  const greet = dragonGreeting(dragonHolder);
  const goal = at(first.tower!.flag);
  scene.add(tower, dragonHolder);

  const torch = assets.torch && fit(assets.torch, TORCH_SIZE).holder;
  const glow = new THREE.PointLight(0xffa536, 0, 2.7, 1.7);
  if (torch) {
    torch.name = 'tower-torch';
    fitFlame(torch);
    torch.traverse(node => {
      if (/^Flame/.test(node.name) && node instanceof THREE.Mesh && node.material instanceof THREE.MeshStandardMaterial) {
        node.material.emissive.setHex(0xff8e16);
        node.material.emissiveIntensity = 1.8;
      }
    });
    scene.add(torch, glow);
  }

  // #23 ck-dragon-hearth.glb (0.75 x 0.83 x 0.65, unlit charcoal bowl) + runtime fire FX.
  const targets = first.cells.flatMap((row, y) => row.flatMap((cell, x) => {
    if (!cell.hearth || !assets.target) return [];
    const hearthObj = clone(assets.target.scene);
    enableShadows(hearthObj);
    const body = new THREE.Group().add(hearthObj);
    const origin = at({ x, y });
    body.name = 'dragon-hearth';
    body.position.copy(origin);
    const fire = buildHearthFlame();
    fire.position.set(0, 0.78, 0);
    body.add(fire);
    const lamp = new THREE.PointLight(0xffb132, 0, 4.4, 1.5);
    lamp.position.set(origin.x, 0.96, origin.z);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 20),
      new THREE.MeshBasicMaterial({ color: 0xffb457, transparent: true, opacity: 0, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(origin.x, 0.015, origin.z);
    scene.add(body, lamp, disc);
    return [{ body, fire, lamp, disc, origin, x, y }];
  }));

  return {
    update(now: StagePicture, elapsed: number, snap: boolean, camera: THREE.OrthographicCamera, winAge: number) {
      const beat = now.tower?.beat;
      const age = beat && !snap ? Math.max(0, performance.now() - beat.start) : TORCH_MS;
      const frame = age < TORCH_MS ? torchFrame(age) : undefined;
      if (torch) torch.visible = false;
      glow.intensity = 0;
      let lit = 0;
      for (const { x, y, body, fire, lamp, disc, origin } of targets) {
        const hearth = now.cells[y][x].hearth!;
        const active = beat?.at.x === x && beat?.at.y === y ? frame : undefined;
        if (hearth.lit) lit++;
        const shifted = active ? active.retreat : hearth.lit ? 1 : 0;
        body.position.copy(origin);
        // Keep the lit beacon centred. It folds down into the walkway.
        body.scale.setScalar(1 - .37 * shifted);
        body.scale.y = 1 - .88 * shifted;
        const ignited = hearth.lit || (!!active && age >= FLARE_MS);
        fire.visible = ignited;
        if (ignited) fire.scale.setScalar(snap ? 1 : 1 + 0.08 * Math.sin(elapsed * 9));
        lamp.intensity = ignited ? 3.8 : 0;
        (disc.material as THREE.MeshBasicMaterial).opacity = ignited ? 0.28 : 0;
      }
      const reacting = frame && age >= FLARE_MS;
      const clip = now.won || (lit > 0 && !reacting) ? 'wing' : reacting ? 'breath' : 'idle';
      // Reduced-motion / snap holds clean rest pose (t=0) without foot drift or bounce.
      fly(clip, snap ? 0 : now.won ? winAge : reacting ? (age - FLARE_MS) / 1000 : elapsed);
      greet(now.won && !snap ? winAge : 0);

      if (first.tower!.finale) {
        const view = camera.top - camera.bottom;
        const aspect = (camera.right - camera.left) / view;
        const focus = goalFrame(now.won ? (snap ? 2 : winAge) : 0, view, aspect);
        camera.position.set(.7, 5.6, aspect < 1.45 ? 7.4 : 7);
        camera.position.x += (goal.x - .52) * focus.progress;
        camera.position.y += .76 * focus.progress;
        camera.position.z += goal.z * focus.progress;
        if (camera.zoom !== focus.zoom) { camera.zoom = focus.zoom; camera.updateProjectionMatrix(); }
      }
      return { frame, lit, clip };
    },
    pose(frame: ReturnType<typeof torchFrame>) {
      if (!torch) return;
      holdTorch(actor.root, actor.rightHand, torch, frame);
      glow.position.copy(torch.localToWorld(new THREE.Vector3(0, .69, 0)));
      glow.intensity = frame.shine * (1.15 + 2.8 * frame.flash);
    },
    cheer,
    dispose() {
      mixer.stopAllAction(); mixer.uncacheRoot(mixer.getRoot());
    },
  };
}

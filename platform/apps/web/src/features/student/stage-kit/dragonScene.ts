import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { KitActor } from './kitActor';
import type { StagePicture, StagePoint } from './types';
import { dragonGreeting, fitFlame, DRAGON_SIZE, FLARE_MS, ROOF, TORCH_MS, TORCH_SIZE, TOWER_BASE, TOWER_SIZE,
  goalFrame, holdTorch, torchFrame, towerAnimation, victoryPose } from './dragonMotion';

type Fit = (model: GLTF, size: number) => { holder: THREE.Group; object: THREE.Object3D; clips: THREE.AnimationClip[] };

export function dragonScene(scene: THREE.Scene, first: StagePicture, actor: KitActor, at: (p: StagePoint) => THREE.Vector3,
  fit: Fit, assets: { dragon: GLTF; tower: GLTF; torch?: GLTF; target?: GLTF }) {
  const cheer = victoryPose(actor.body);
  const tower = fit(assets.tower, TOWER_SIZE).holder;
  tower.name = 'dragon-tower';
  const baby = fit(assets.dragon, DRAGON_SIZE);
  baby.holder.name = 'lantern-dragon';
  const mixer = new THREE.AnimationMixer(baby.object);
  const fly = towerAnimation(mixer, baby.clips);
  const greet = dragonGreeting(baby.holder);
  const goal = at(first.tower!.flag);
  // Keep the tower behind the back row, on the inside of the flag even
  // when the route runs right-to-left. The dragon stands on the parapet.
  const side = goal.x < 0 ? -1 : 1;
  const z = at({ x: 0, y: 0 }).z - 1.24;
  tower.position.set(goal.x - side * 1.36, TOWER_BASE, z);
  baby.holder.position.set(tower.position.x, ROOF, z);
  baby.holder.rotation.y = side * .44;
  scene.add(tower, baby.holder);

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
  const targets = first.cells.flatMap((row, y) => row.flatMap((cell, x) => {
    if (!cell.hearth || !assets.target) return [];
    const model = fit(assets.target, .83);
    const body = model.holder;
    const origin = at({ x, y });
    body.name = 'dragon-hearth';
    body.position.copy(origin);
    const panels: THREE.MeshStandardMaterial[] = [];
    body.traverse(node => {
      if (!(node instanceof THREE.Mesh) || !(node.material instanceof THREE.MeshStandardMaterial)) return;
      if (node.name === 'Glowing_panels') {
        node.material.emissive.setHex(0xffb132);
        panels.push(node.material);
      }
    });
    scene.add(body);
    return [{ body, panels, origin, x, y }];
  }));

  return {
    update(now: StagePicture, elapsed: number, snap: boolean, camera: THREE.OrthographicCamera, winAge: number) {
      const beat = now.tower?.beat;
      const age = beat && !snap ? Math.max(0, performance.now() - beat.start) : TORCH_MS;
      const frame = age < TORCH_MS ? torchFrame(age) : undefined;
      if (torch) torch.visible = false;
      glow.intensity = 0;
      let lit = 0;
      for (const { x, y, body, panels, origin } of targets) {
        const hearth = now.cells[y][x].hearth!;
        const active = beat?.at.x === x && beat.at.y === y ? frame : undefined;
        if (hearth.lit) lit++;
        const shifted = active ? active.retreat : hearth.lit ? 1 : 0;
        body.position.copy(origin);
        body.position.z -= .36 * shifted;
        body.position.x += .24 * shifted;
        body.scale.setScalar(1 - .37 * shifted);
        for (const panel of panels) panel.emissiveIntensity = hearth.lit ? 1.9 : 0;
      }
      const reacting = frame && age >= FLARE_MS;
      const clip = now.won ? 'wing' : reacting ? 'breath' : 'idle';
      fly(clip, snap ? (now.won ? .26 : 0) : now.won ? winAge : reacting ? (age - FLARE_MS) / 1000 : elapsed);

      greet(now.won ? snap ? 1.15 : winAge : 0);

      // Only the finale moves in, after Kit arrives. Keep the #7016 camera
      // angle, fit the dragon AND flag and always restore the full route.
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

import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { StagePicture, StagePoint } from './types';
import type { KitActor } from './kitActor';
import { CHIME_MS, CLEAR_MS, GUARD_TURN, GUARDIAN_SIZE, RECOIL, TOKEN_SIZE, guardianActor, guardianFrame, makeSwordGesture } from './guardianMotion';

type Fit = (model: GLTF, size: number) => { holder: THREE.Group; object: THREE.Object3D; clips: THREE.AnimationClip[] };

// Build once per board. Only the selected guardian responds; previously cleared
// tiles remain walkable rubble even when the next guardian starts moving.
export function stoneGuardians(scene: THREE.Scene, first: StagePicture, actor: KitActor,
  at: (point: StagePoint) => THREE.Vector3, fit: Fit, guardian: GLTF, sword: GLTF, pads: GLTF, rocks: GLTF) {
  const token = fit(sword, TOKEN_SIZE).holder;
  token.name = 'guardian-action';
  // Keep the small prop readable over Kit's dark armour at phone size.
  token.traverse(node => {
    if (node instanceof THREE.Mesh && node.material instanceof THREE.MeshStandardMaterial) {
      node.material.emissive.setHex(0xffe3a6);
      node.material.emissiveIntensity = .36;
    }
  });
  const gesture = makeSwordGesture(actor.body, actor.root, token);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.83, 1, 32),
    new THREE.MeshBasicMaterial({ color: 0xffdc72, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  scene.add(token, ring);

  const guards = first.cells.flatMap((row, y) => row.flatMap((cell, x) => {
    if (!cell.guardian) return [];
    const model = fit(guardian, GUARDIAN_SIZE);
    const mixer = new THREE.AnimationMixer(model.object);
    const respond = guardianActor(model.holder, mixer, model.clips);
    const rubble = fit(rocks, .62).holder;
    const chips = rubble.clone();
    const point = { x, y }, origin = at(point);
    // ART-018 ships three alternatives laid out side by side. Seat just
    // one at a time flush with the tile instead of stacking three plinths.
    const steps = ['guard', 'answer', 'retreat'].map(state => {
      const mesh = pads.scene.getObjectByName('art018_' + state)!.clone();
      mesh.position.set(0, 0, 0);
      const box = new THREE.Box3().setFromObject(mesh);
      const extent = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
      const scale = .91 / Math.max(extent.x, extent.z);
      mesh.scale.multiplyScalar(scale);
      mesh.position.copy(origin).sub(new THREE.Vector3(center.x, box.max.y, center.z).multiplyScalar(scale));
      mesh.traverse(part => {
        if (part instanceof THREE.Mesh) part.castShadow = part.receiveShadow = true;
      });
      scene.add(mesh);
      return mesh;
    });
    model.holder.name = `guardian-${x},${y}`;
    rubble.name = `rubble-${x},${y}`;
    rubble.position.copy(origin).add(new THREE.Vector3(-.14, 0, -.13));
    chips.position.copy(origin).add(new THREE.Vector3(.26, 0, .21));
    chips.rotation.y = 1.35;
    scene.add(model.holder, rubble, chips);
    return [{ point, origin, mixer, respond, body: model.holder, rubble, chips, steps }];
  }));

  return {
    update(now: StagePicture, elapsed: number, snap: boolean, facing: number, camera: THREE.Camera) {
      token.visible = ring.visible = false;
      let active: ReturnType<typeof guardianFrame> | undefined;
      let cleared = 0;
      for (const { point, origin, respond, body, rubble, chips, steps } of guards) {
        const state = now.cells[point.y][point.x].guardian!;
        const age = snap || state.start === undefined ? CLEAR_MS : performance.now() - state.start;
        const frame = age < CLEAR_MS ? guardianFrame(age) : undefined;
        const level = frame?.clear ?? (state.cleared ? 1 : 0);
        steps.forEach((mesh, i) => { mesh.visible = i === (level === 1 ? 2 : frame ? 1 : 0); });
        rubble.visible = chips.visible = level > 0;
        rubble.scale.set(.77 * level, .5 * level, .77 * level);
        chips.scale.set(.53 * level, .35 * level, .53 * level);
        body.visible = level < 1;
        if (state.cleared) cleared++;
        if (frame) {
          active = frame;
          const pulse = (age - CHIME_MS) / 230;
          if (pulse >= 0 && pulse < 1) {
            ring.visible = true;
            ring.position.copy(origin).addScaledVector(new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing)), -.32);
            ring.position.y = .78;
            ring.quaternion.copy(camera.quaternion);
            ring.scale.setScalar(.08 + .48 * pulse);
            ring.material.opacity = 1 - pulse;
          }
        }
        if (!body.visible) continue;
        const turn = frame ? facing - Math.PI / 2 : 0;
        body.rotation.y = GUARD_TURN + turn;
        body.position.copy(origin);
        if (frame) {
          body.position.x += Math.sin(facing) * RECOIL * frame.recoil;
          body.position.z += Math.cos(facing) * RECOIL * frame.recoil;
        }
        respond(elapsed + point.x * .13, frame);
      }
      return { active, cleared };
    },
    pose(frame: ReturnType<typeof guardianFrame>) {
      token.visible = frame.show > 0;
      gesture(frame);
    },
    dispose() {
      for (const { mixer } of guards) { mixer.stopAllAction(); mixer.uncacheRoot(mixer.getRoot()); }
    },
  };
}

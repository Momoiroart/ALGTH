// CPU-only swap gate. Exercise the shipped skin and clips through the same fit, rotation and mixer as the stage.
// Node cannot decode browser images here. Geometry and animation stay real, only texture decoding is stubbed.
import { readFileSync } from 'node:fs';
import { Group, Box3, LoopOnce, LoopRepeat, SkinnedMesh, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { expect, it } from 'vitest';
import { crabTorchClip, createStageCrab } from '../../stage-kit/stageScene';
import { buildKitActor } from '../../stage-kit/kitActor';
import { actionCommitAt } from './actionFeel';
import { CAVE_THEME } from './caveStage';

async function decodeRig(bytes: Uint8Array) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(() => ({ name: 'EXT_texture_webp', loadTexture: async () => new Texture() }));
  return loader.parseAsync(Uint8Array.from(bytes).buffer, '');
}

const joints = ['Root', 'Shell', 'Claw.L', 'Claw.R', 'Eye.L', 'Eye.R',
  'Leg1.L', 'Leg1.R', 'Leg2.L', 'Leg2.R', 'Leg3.L', 'Leg3.R'];

it('loads the ART-016 crab, fits its feet to the tile and plays both named clips', async () => {
  const style = CAVE_THEME.crab!;
  expect(style).toMatchObject({ group: 'characters', name: 'ck-cave-crab', size: .74, idle: 'Crab_Idle', retreat: 'Crab_TorchRetreat' });
  const bytes = readFileSync(new URL('../../../../../public/ck8-kit/characters/ck-cave-crab.glb', import.meta.url));
  const asset = await decodeRig(bytes);
  const { skins, nodes } = asset.parser.json;
  expect(skins).toHaveLength(1);
  // GLTFLoader sanitises dots in runtime node names. Check the original file before that conversion.
  expect(skins[0].joints.map((index: number) => nodes[index].name).sort()).toEqual([...joints].sort());
  expect(asset.animations.map(clip => clip.name).sort()).toEqual([style.idle, style.retreat]);
  asset.scene.updateMatrixWorld(true);
  const position = (name: string) => asset.scene.getObjectByProperty('name', name.replace('.', ''))!.getWorldPosition(new Vector3());
  expect(Math.abs(new Box3().setFromObject(asset.scene, true).min.y)).toBeLessThan(.005);
  const shell = position('Shell');
  expect(position('Claw.L').x).toBeGreaterThan(shell.x);
  expect(position('Claw.R').x).toBeLessThan(shell.x);
  for (const eye of ['Eye.L', 'Eye.R']) expect(position(eye).z).toBeGreaterThan(shell.z);

  const origin = new Vector3(3, 0, 2);
  const { holder, idle, retreat, update } = createStageCrab(asset, style, origin);
  const direction = new Vector3(0, 0, 1).applyQuaternion(holder.quaternion);
  expect(direction.x).toBeCloseTo(-.529919264, 6);
  expect(direction.z).toBeCloseTo(.848048096, 6);
  // The width is measured in rig space, before the holder's yaw.
  expect(new Box3().setFromObject(asset.scene, true).getSize(new Vector3()).x).toBeCloseTo(.74, 5);
  expect(holder.children[0]!.scale.x).toBeCloseTo(1, 5);
  expect(idle.isRunning()).toBe(true);
  expect(idle.loop).toBe(LoopRepeat);
  expect(idle.getClip().duration).toBeCloseTo(1.6, 5);
  expect(retreat.loop).toBe(LoopOnce);
  expect(retreat.clampWhenFinished).toBe(true);
  expect(retreat.getClip().duration).toBeCloseTo(.8, 5);

  // Measure the skinned toes, not a static box or the origin of the bones.
  const mesh = holder.getObjectByProperty('isSkinnedMesh', true) as SkinnedMesh;
  const indices = mesh.geometry.getAttribute('skinIndex');
  const toe = new Vector3();
  const soles = new Map<string, number[]>();
  holder.updateMatrixWorld(true);
  for (let i = 0; i < indices.count; i++) {
    const bone = mesh.skeleton.bones[indices.getX(i)]!.name;
    if (!bone.startsWith('Leg') || mesh.getVertexPosition(i, toe).applyMatrix4(mesh.matrixWorld).y > .0001) continue;
    if (!soles.has(bone)) soles.set(bone, []);
    soles.get(bone)!.push(i);
  }
  expect([...soles.keys()].sort()).toEqual(['Leg1L', 'Leg1R', 'Leg2L', 'Leg2R', 'Leg3L', 'Leg3R']);
  function checkFeet() {
    holder.updateMatrixWorld(true);
    for (const [leg, vertices] of soles) {
      const floor = Math.min(...vertices.map(i => mesh.getVertexPosition(i, toe).applyMatrix4(mesh.matrixWorld).y));
      expect(Math.abs(floor), leg).toBeLessThan(.00001);
    }
  }
  for (let frame = 0; frame < 96; frame++) {
    expect(update(false, 1 / 60, false)).toBe(false);
    checkFeet();
  }
  for (let frame = 1; frame <= 54; frame++) {
    const busy = update(true, 1 / 60, false);
    checkFeet();
    expect(holder.position.x).toBe(3);
    expect(holder.position.z).toBeCloseTo(2 - frame / 60, 5);
    expect(holder.visible).toBe(frame < 54);
    expect(busy).toBe(holder.visible);
    if (frame === 20) expect(retreat.time).toBeCloseTo(10 / 30, 5);
    if (frame === 51) expect(retreat.paused).toBe(true);
  }
  expect(holder.scale.x).toBeCloseTo(.5, 5);
  expect(update(false, 0, true)).toBe(false);
  expect(holder.position).toEqual(origin);
  expect(holder.visible && idle.isRunning()).toBe(true);
  expect(retreat.isRunning()).toBe(false);
  expect(holder.scale.x).toBe(1);
  checkFeet();
  // A mid-fade reset and a Lite snap must both work without another animation frame.
  update(true, .04, false);
  update(false, 0, true);
  expect(idle.getEffectiveWeight()).toBe(1);
  expect(holder.position).toEqual(origin);
  expect(update(true, 0, true)).toBe(false);
  expect(holder.position.z).toBeCloseTo(1.1, 5);
  expect(holder.visible).toBe(false);
  update(false, 0, true);
  expect(holder.visible).toBe(true);
  checkFeet();
  expect(() => createStageCrab({ ...asset, animations: [] }, style, origin)).toThrow('Missing crab animation');
});

it('faces both the raised hand and the gaze towards the crab at contact in Full and Lite', async () => {
  const { scene, animations } = await decodeRig(readFileSync(new URL('../../../../../public/ck8-kit/characters/kit-meshy-web.glb', import.meta.url)));
  const original = animations.find(clip => clip.name === 'kit_torch')!;
  const at = (name: string) => scene.getObjectByName(name)!.getWorldPosition(new Vector3());
  for (const mode of ['full', 'still'] as const) {
    const torch = crabTorchClip(original, mode);
    const actor = buildKitActor({ holder: new Group().add(scene), object: scene, clips: animations.map(c => c === original ? torch : c) }, mode === 'still');
    actor.play('torch', true);
    if (mode === 'still') actor.mixer.setTime(0);
    else actor.mixer.update(actionCommitAt('torch', false) / 1000);
    expect(actor.mixer.existingAction(torch)?.getEffectiveWeight()).toBe(1);
    const aim = at('headfront').sub(at('Head')).normalize();
    expect(aim.z).toBeGreaterThan(.8);
    expect(at('LeftHand').z).toBeGreaterThan(at('Head').z);
    actor.mixer.stopAllAction();
  }
});

import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { CharacterMotion, tumtumMotionClips } from './character-motion';

it('blends from the displayed pose when interrupted, holds a finished pose, and settles to idle', () => {
  const root = new THREE.Group(); root.name = 'actor';
  const clips = ['idle', 'plant', 'fits'].map((name, i) => new THREE.AnimationClip(name, 1, [new THREE.NumberKeyframeTrack('.position[x]', [0, 1], [i, i])]));
  const motion = new CharacterMotion(root, clips);
  motion.play('idle', { fade: 0 }); motion.advance(0);
  motion.play('plant', { once: true, fade: .4 }); motion.advance(.2);
  const midway = root.position.x;
  expect(midway).toBeCloseTo(.5);
  motion.play('fits', { once: true, fade: .4 }); motion.advance(0);
  expect(root.position.x).toBeCloseTo(midway);
  motion.advance(.4); expect(root.position.x).toBeCloseTo(2);
  motion.advance(.7); expect(motion.finished).toBe(true); expect(root.position.x).toBeCloseTo(2);
  motion.play('idle'); motion.advance(0); expect(root.position.x).toBeCloseTo(2);
  motion.advance(.3); expect(root.position.x).toBeCloseTo(0);
  motion.dispose();
});

it('uses the redesigned Tumtum rig: reaches soil, holds contact, fully recovers, and celebrates without a loop seam', async () => {
  const source = readFileSync(new URL('../../../apps/web/src/features/auth/journey/assets/characters-r2/tumtum-redesign.glb', import.meta.url));
  const jsonLength = source.readUInt32LE(12), doc = JSON.parse(source.subarray(20, 20 + jsonLength).toString());
  // Geometry, rig and animation bytes are real; only textures are excluded from this CPU-only pose test.
  delete doc.materials; delete doc.textures; delete doc.images;
  for (const mesh of doc.meshes) for (const primitive of mesh.primitives) delete primitive.material;
  doc.extensionsRequired = doc.extensionsRequired.filter((name: string) => !['KHR_texture_basisu', 'EXT_texture_webp'].includes(name));
  const json = Buffer.from(JSON.stringify(doc)), padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32); padded.set(json);
  const binary = source.subarray(20 + jsonLength), header = Buffer.from(source.subarray(0, 20));
  header.writeUInt32LE(20 + padded.length + binary.length, 8); header.writeUInt32LE(padded.length, 12);
  const file = Buffer.concat([header, padded, binary]);
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), '');
  const clips = tumtumMotionClips(gltf.animations, 2.5);
  const mixer = new THREE.AnimationMixer(gltf.scene);
  const hand = gltf.scene.getObjectByName('RightHand')!, pos = new THREE.Vector3();
  const height = (time: number) => { mixer.setTime(time); gltf.scene.updateMatrixWorld(true); return hand.getWorldPosition(pos).y; };
  for (const name of ['plant', 'fits']) {
    const clip = clips.find(clip => clip.name === name)!;
    for (const track of clip.tracks) {
      const size = track.getValueSize();
      if (track.ValueTypeName === 'quaternion') {
        const start = new THREE.Quaternion().fromArray(track.values);
        const end = new THREE.Quaternion().fromArray(track.values, track.values.length - size);
        expect(Math.abs(start.dot(end))).toBeCloseTo(1, 5);
      } else for (let i = 0; i < size; i++) expect(track.values[i]).toBeCloseTo(track.values[track.values.length - size + i]!, 5);
    }
  }
  const plant = clips.find(clip => clip.name === 'plant')!;
  expect(plant.duration).toBeCloseTo(2.4);
  mixer.clipAction(plant).setLoop(THREE.LoopOnce, 1).play();
  const resting = height(0), contact = height(1.2);
  expect(contact).toBeLessThan(resting - .4);
  const hips = gltf.scene.getObjectByName('Hips')!;
  const head = gltf.scene.getObjectByName('Head')!;
  const torso = () => head.getWorldPosition(new THREE.Vector3()).sub(hips.getWorldPosition(new THREE.Vector3())).normalize().y;
  expect(torso()).toBeGreaterThan(.65);
  expect(height(1.1)).toBeCloseTo(contact, 3);
  expect(height(1.3)).toBeCloseTo(contact, 3);
  expect(height(2.39)).toBeCloseTo(resting, 2);
  mixer.stopAllAction(); mixer.uncacheRoot(gltf.scene);
});

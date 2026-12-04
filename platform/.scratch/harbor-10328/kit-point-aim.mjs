// Read-only: parse kit-point.glb (textures stripped) and measure where kit_point aims in Kit's model space at its last frame.
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const file = process.argv[2];
const b = fs.readFileSync(file); const len = b.readUInt32LE(12); const j = JSON.parse(b.slice(20, 20 + len).toString());
delete j.images; delete j.textures; delete j.samplers; j.extensionsUsed = []; delete j.extensionsRequired;
for (const m of j.materials ?? []) { if (m.pbrMetallicRoughness) { delete m.pbrMetallicRoughness.baseColorTexture; delete m.pbrMetallicRoughness.metallicRoughnessTexture; } delete m.normalTexture; delete m.occlusionTexture; delete m.emissiveTexture; }
const rest = b.slice(20 + len);
let text = Buffer.from(JSON.stringify(j)); const pad = (4 - text.length % 4) % 4; text = Buffer.concat([text, Buffer.alloc(pad, 0x20)]);
const head = Buffer.alloc(20); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + text.length + rest.length, 8); head.writeUInt32LE(text.length, 12); head.writeUInt32LE(0x4E4F534A, 16);
const glb = Buffer.concat([head, text, rest]);
const gltf = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length), '');
const root = gltf.scene; root.updateMatrixWorld(true);
const bones = []; root.traverse(n => { if (n.isBone) bones.push(n); });
console.log('bones', bones.map(b => b.name).join(' '));
const box = new THREE.Box3().setFromObject(root); console.log('bounds', box.min.toArray().map(v => v.toFixed(2)), box.max.toArray().map(v => v.toFixed(2)));
const mixer = new THREE.AnimationMixer(root);
const clip = gltf.animations.find(a => a.name === process.argv[3]); console.log('clip', clip.name, clip.duration.toFixed(3));
const act = mixer.clipAction(clip); act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; act.play();
const w = n => root.getObjectByName(n).getWorldPosition(new THREE.Vector3());
const reach = [];
for (let t = 0; t <= clip.duration + 1e-6; t += clip.duration / 20) { mixer.setTime(t); root.updateMatrixWorld(true); reach.push(`${t.toFixed(3)}:${w('RightHand').distanceTo(w('RightArm')).toFixed(3)}/${(w('RightHand').y - w('RightArm').y).toFixed(3)}`); }
console.log('reach', reach.join(' '));
for (const t of []) {
  mixer.setTime(t); root.updateMatrixWorld(true);
  const parts = bones.filter(b => /hand|arm|fore|shoulder|head|hips|spine/i.test(b.name)).map(b => `${b.name}=${w(b.name).toArray().map(v => v.toFixed(3)).join(',')}`);
  console.log('t', t.toFixed(2), parts.join(' | '));
}

// Load the production GLB with Three's real loader without a browser or WebGL.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const [model, threeDirectory] = process.argv.slice(2);
assert(model && threeDirectory, 'Usage: node gltf-check.mjs MODEL THREE_DIRECTORY');
const threeUrl = pathToFileURL(resolve(threeDirectory) + '/');
const { GLTFLoader } = await import(new URL('examples/jsm/loaders/GLTFLoader.js', threeUrl));
const { AnimationMixer, LoopOnce } = await import(new URL('build/three.module.js', threeUrl));
const bytes = readFileSync(model);
const gltf = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
const expected = { idle: 4, dig: .26, plant: .22, drip: .36, fits: .24, look: .24 };
assert.equal(gltf.animations.length, 6);
const mixer = new AnimationMixer(gltf.scene);
let skins = 0, vertices = 0;
gltf.scene.traverse(node => {
  if (!node.isSkinnedMesh) return;
  skins++; vertices += node.geometry.attributes.position.count;
  const a = node.geometry.attributes.skinWeight;
  for (let i = 0; i < a.count; i++) assert(Math.abs(a.getX(i) + a.getY(i) + a.getZ(i) + a.getW(i) - 1) < 1e-6);
});
assert(skins > 0);
const tool = gltf.scene.getObjectByName('ToolAttachment'); assert(tool);
for (const clip of gltf.animations) {
  assert(Math.abs(clip.duration - expected[clip.name]) < 1e-6, `${clip.name}: ${clip.duration}`);
  mixer.stopAllAction(); const action = mixer.clipAction(clip); action.setLoop(LoopOnce, 1); action.clampWhenFinished = true; action.play();
  for (const time of [0, clip.duration / 2, clip.duration]) {
    mixer.setTime(time); gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(node => assert(node.matrixWorld.elements.every(Number.isFinite), `${clip.name}: invalid transform`));
  }
}
console.log(JSON.stringify({ result: 'PASS', loader: 'Three GLTFLoader (no browser/WebGL)', clips: gltf.animations.map(c => ({ name: c.name, seconds: c.duration })), skinnedPrimitives: skins, vertices, toolAttachment: true }));

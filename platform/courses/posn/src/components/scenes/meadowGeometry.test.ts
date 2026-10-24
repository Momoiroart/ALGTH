import { readFileSync } from 'node:fs';
import { AnimationMixer, Box3, Mesh, Object3D, PerspectiveCamera, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { beforeAll, expect, it } from 'vitest';
import { ringSpot } from './meadow3d.ts';

/** Decode the shipped meshes and clips in Node; only GPU-only texture material data is omitted. */
async function castBounds(file: string, clips: string[]) {
  const bytes = readFileSync(new URL(`./island-assets/${file}`, import.meta.url));
  const length = bytes.readUInt32LE(12), doc = JSON.parse(bytes.toString('utf8', 20, 20 + length));
  const bin = bytes.subarray(28 + length);
  delete doc.images; delete doc.textures; delete doc.samplers; doc.materials = [];
  for (const mesh of doc.meshes) for (const primitive of mesh.primitives) delete primitive.material;
  doc.extensionsRequired = doc.extensionsRequired.filter((extension: string) => extension !== 'KHR_texture_basisu');
  const json = Buffer.from(JSON.stringify(doc)), padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32); padded.set(json);
  const packed = Buffer.alloc(28 + padded.length + bin.length);
  packed.write('glTF'); packed.writeUInt32LE(2, 4); packed.writeUInt32LE(packed.length, 8);
  packed.writeUInt32LE(padded.length, 12); packed.write('JSON', 16); padded.copy(packed, 20);
  packed.writeUInt32LE(bin.length, 20 + padded.length); packed.write('BIN\0', 24 + padded.length); bin.copy(packed, 28 + padded.length);
  await MeshoptDecoder.ready;
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength), '');
  const mixer = new AnimationMixer(gltf.scene), bounds = new Box3();
  for (const name of clips) {
    const clip = gltf.animations.find(each => each.name === name)!;
    expect(clip, `${file}: ${name}`).toBeDefined();
    mixer.stopAllAction(); mixer.clipAction(clip).play();
    for (const fraction of [0, .25, .5, .75]) {
      mixer.setTime(clip.duration * fraction); gltf.scene.updateMatrixWorld(true);
      // getVertexPosition includes skin deformation, unlike an unanimated accessor bounding box.
      gltf.scene.traverse(node => {
        const mesh = node as Mesh;
        if (!mesh.isMesh) return;
        for (let i = 0; i < mesh.geometry.attributes.position!.count; i++) {
          bounds.expandByPoint(mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld));
        }
      });
    }
  }
  return bounds;
}

let wun: Box3, young: Box3;
beforeAll(async () => { [wun, young] = await Promise.all([castBounds('wun.glb', ['idle', 'count']), castBounds('young.glb', ['idle', 'hop'])]); });

it.each([480, 702])('keeps the real animated cast and label lanes separate at %i CSS px, before and throughout a verdict step', width => {
  // Use the actual CSS viewport after reserving round navigation, including when story details is open.
  // The old full-height canvas put the same projected feet/faces beneath the Track fog.
  const css = readFileSync(new URL('../../trace.css', import.meta.url), 'utf8');
  const sceneHeight = Number(css.match(/>\.trace-slimes\[data-three\]\{min-height:(\d+)px;padding:0;gap:0\}/)?.[1]);
  const trackHeight = Number(css.match(/\.trace-slimes\[data-three\]>\.scene-track\{box-sizing:border-box;height:(\d+)px\}/)?.[1]);
  const reserved = Number(css.match(/\.trace-slimes\[data-three\]>\.meadow-field\{bottom:(\d+)px\}/)?.[1]);
  expect(reserved).toBe(trackHeight);
  expect(trackHeight).toBeGreaterThanOrEqual(76); // 44 px targets plus the explorer above the stone.
  const height = sceneHeight - reserved;
  expect(height).toBeGreaterThanOrEqual(187);
  // These are the real stage rig and meadow focus; fail explicitly if that camera contract changes.
  const stageSource = readFileSync(new URL('./stage3d.ts', import.meta.url), 'utf8');
  const meadowSource = readFileSync(new URL('./meadow3d.ts', import.meta.url), 'utf8');
  expect(stageSource).toContain('new THREE.PerspectiveCamera(38, 1, 0.1, 240)');
  expect(stageSource).toContain('new THREE.Vector3(0, 2.9, 6.3)');
  // At rest the free look adds nothing (no turn, no tilt): the play view is this rig.
  expect(stageSource).toContain('let yaw = 0, pitch = 0, raised = 0;');
  expect(stageSource).toContain('camera.lookAt(look.x, look.y + 0.4 + Math.tan(pitch + raised) * turned.length() * dist, look.z)');
  expect(meadowSource).toContain('stage.focus(new THREE.Vector3(0, 0.35, -1.0), true, 0.92)');
  const camera = new PerspectiveCamera(38, width / height, .1, 240);
  camera.position.set(0, .35 + 2.9 * .92, -1 + 6.3 * .92); camera.lookAt(0, .75, -1); camera.updateMatrixWorld(true);
  const screenX = (point: Vector3) => (point.project(camera).x + 1) * width / 2;
  const span = (bounds: Box3, root: Object3D) => {
    root.updateMatrixWorld(true);
    const xs = [];
    for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
      const world = new Vector3(x, y, z).applyMatrix4(root.matrixWorld);
      const screenY = (1 - world.clone().project(camera).y) * height / 2;
      expect(screenY, 'animated silhouette stays above the separate Track band').toBeLessThan(height - 8);
      expect(screenY, 'animated silhouette stays inside the canvas top').toBeGreaterThan(0);
      xs.push(screenX(world));
    }
    return { min: Math.min(...xs), max: Math.max(...xs) };
  };
  const guide = new Object3D(); guide.position.z = -1.6;
  const guideSpan = span(wun, guide);
  for (const count of [1, 2, 3, 4]) for (const fraction of [0, .25, .5, .75, 1]) {
    const occupied = [guideSpan];
    for (let k = 0; k < count; k++) {
      const from = ringSpot(k, count, false), to = ringSpot(k, count, true);
      const root = new Object3D(); root.position.set(from.x, Math.sin(fraction * Math.PI) * .15, from.z + (to.z - from.z) * fraction);
      root.scale.setScalar(.72); root.lookAt(0, 0, 6);
      const body = span(young, root), tag = screenX(new Vector3(root.position.x, 1, root.position.z));
      occupied.push({ min: Math.min(body.min, tag - 24), max: Math.max(body.max, tag + 24) });
    }
    occupied.sort((a, b) => a.min - b.min);
    expect(occupied[0]!.min, `${count} characters, step ${fraction}: left edge`).toBeGreaterThan(8);
    expect(occupied.at(-1)!.max, `${count} characters, step ${fraction}: right edge`).toBeLessThan(width - 8);
    for (let i = 1; i < occupied.length; i++) {
      expect(occupied[i]!.min - occupied[i - 1]!.max, `${count} slimes, step ${fraction}: projected gap ${i}`).toBeGreaterThan(8);
    }
  }
});

import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { dockArrivalCamera } from './dockCamera';
import { dressVoyage } from './stationLife';
import { disposeModels } from './models';

// Keep real geometry, skin and clips; omit image decoding for this CPU-only check.
async function geometryOnly(file: string) {
  const bytes = readFileSync(file === 'shared/explorer.glb'
    ? new URL('../../../../../../packages/lantern-art/assets/models/explorer.glb', import.meta.url)
    : new URL(`./assets/${file}`, import.meta.url));
  const length = bytes.readUInt32LE(12), doc = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const binary = bytes.subarray(28 + length);
  delete doc.images; delete doc.textures; delete doc.samplers; doc.materials = [];
  for (const mesh of doc.meshes) for (const primitive of mesh.primitives) delete primitive.material;
  doc.extensionsRequired = (doc.extensionsRequired ?? []).filter((extension: string) => !['KHR_texture_basisu', 'EXT_texture_webp'].includes(extension));
  const json = Buffer.from(JSON.stringify(doc)), padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32); padded.set(json);
  const packed = Buffer.alloc(28 + padded.length + binary.length);
  packed.write('glTF'); packed.writeUInt32LE(2, 4); packed.writeUInt32LE(packed.length, 8);
  packed.writeUInt32LE(padded.length, 12); packed.write('JSON', 16); padded.copy(packed, 20);
  packed.writeUInt32LE(binary.length, 20 + padded.length); packed.write('BIN\0', 24 + padded.length); binary.copy(packed, 28 + padded.length);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength), '');
}
let hull: GLTF, traveller: GLTF, dock: GLTF;
beforeAll(async () => {
  [hull, traveller, dock] = await Promise.all([
    geometryOnly('runtime/boat.glb'), geometryOnly('shared/explorer.glb'), geometryOnly('island-world-r12/dock.glb'),
  ]);
});
afterAll(() => disposeModels([hull.scene, traveller.scene, dock.scene]));

// Real CSS scene sizes: desktop/tablet subtract 76px header; phone subtracts66px.
const sizes = [[1440, 824], [834, 1036], [768, 948], [390, 778], [360, 734]] as const;
function cameraFor(width: number, height: number) {
  const camera = new THREE.PerspectiveCamera(48, width / height, .1, 240);
  const framing = dockArrivalCamera(new THREE.Vector3(), camera.aspect, camera.fov);
  camera.position.copy(framing.position); camera.lookAt(framing.target);
  if (camera.aspect < .8) camera.setViewOffset(width, height, 0, height * .18, width, height);
  camera.updateMatrixWorld(true); return camera;
}
function screenBounds(root: THREE.Object3D, camera: THREE.Camera, width: number, height: number) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box2(), point = new THREE.Vector3();
  root.traverse(node => {
    if (!(node instanceof THREE.Mesh) || !node.visible) return;
    const positions = node.geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      node.getVertexPosition(i, point).applyMatrix4(node.matrixWorld).project(camera);
      box.expandByPoint(new THREE.Vector2((point.x + 1) * width / 2, (1 - point.y) * height / 2));
    }
  });
  return box;
}

describe('Dock arrival framing with the actual packed boat and passenger', () => {
  it('reproduces the old camera exclusion without changing the voyage position', () => {
    for (const [width, height] of sizes) {
      const portrait = width / height < .8, camera = new THREE.PerspectiveCamera(48, width / height, .1, 240);
      camera.position.set(portrait ? 3.2 : 4.5, portrait ? 2.15 : 3.15, portrait ? 11.7 : 8.7);
      camera.lookAt(0, 1.35, 1.2); camera.updateMatrixWorld(true);
      expect(new THREE.Vector3(7.5, .12, 1).project(camera).x).toBeGreaterThan(1);
    }
  });
  it.each(sizes)('frames the hull, waving passenger and landing at %i×%i', (width, height) => {
    const boat = new THREE.Group();
    const life = dressVoyage({ boat: hull, traveller, route: dock }, boat);
    life.setOutlines(false);
    // Exact first-stop tangent and rail point relative to its island; no berth teleport.
    boat.position.set(7.5, .12, 1); boat.rotation.y = -.01563939052383533;
    const camera = cameraFor(width, height);
    try {
      for (let sample = 0; sample < 8; sample++) {
        life.tick(.2, 0, false, true);
        boat.position.y = .12 + Math.sin(sample * .2 * 1.7) * .055;
        const boatBox = screenBounds(boat, camera, width, height);
        const passenger = screenBounds(life.traveller, camera, width, height);
        expect(boatBox.min.x).toBeGreaterThan(12); expect(boatBox.max.x).toBeLessThan(width - 12);
        expect(boatBox.min.y).toBeGreaterThan(120);
        if (camera.aspect < .8) {
          // Reserve the lower45% for the longest retained phone caption and navigation.
          expect(boatBox.max.y).toBeLessThan(height * .55);
        } else {
          // Wider layouts place the caption left of the boat instead of beneath it.
          expect(boatBox.min.x).toBeGreaterThan(width > 900 ? Math.max(270, width * .21) + 340 : 372);
          expect(boatBox.max.y).toBeLessThan(height * .8);
        }
        expect(passenger.getSize(new THREE.Vector2()).y).toBeGreaterThan(38);
      }
      if (camera.aspect >= .6 && camera.aspect < 1.2) {
        // Tablet portrait: the whole dock island stays on screen (gate S fix 8: it was cut at the left edge).
        const island = screenBounds(dock.scene, camera, width, height);
        expect(island.min.x).toBeGreaterThan(0); expect(island.max.x).toBeLessThan(width);
      }
      const ray = new THREE.Raycaster(new THREE.Vector3(0, 4, 1.2), new THREE.Vector3(0, -1, 0));
      dock.scene.updateMatrixWorld(true);
      const landing = ray.intersectObject(dock.scene, true)[0]; expect(landing).toBeDefined();
      const projected = landing!.point.clone().project(camera);
      expect(projected.x).toBeGreaterThan(-.9); expect(projected.x).toBeLessThan(.9);
      expect(projected.y).toBeGreaterThan(-.1); expect(projected.y).toBeLessThan(.75);
    } finally { life.dispose(); }
  });
  it('translates with the island without mutating it or changing camera direction', () => {
    const origin = new THREE.Vector3(-7.086048, 0, -1.891008), before = origin.clone();
    const local = dockArrivalCamera(new THREE.Vector3(), .5), world = dockArrivalCamera(origin, .5);
    expect(origin).toEqual(before);
    expect(world.position.clone().sub(origin).distanceTo(local.position)).toBeLessThan(1e-10);
    expect(world.target.clone().sub(origin).distanceTo(local.target)).toBeLessThan(1e-10);
  });
});

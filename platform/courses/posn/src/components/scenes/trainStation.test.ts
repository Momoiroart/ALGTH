import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DETECTOR_AT, STATION_ART, STATION_CLEAR, buildGround, mergeStationArt, type StationPart } from './trainStation.ts';

/** A stand-in for GPT's library: five named groups, each with one mesh (quantized like gltfpack: Int16 normalized positions
 * scaled back by the node), all sharing one material, all overlapping at the origin. */
const library = () => {
  const root = new THREE.Group(); const material = new THREE.MeshStandardMaterial();
  const parts: StationPart[] = ['station-building', 'canopy', 'detector', 'plants', 'signal'];
  for (const name of parts) {
    const box = new THREE.BoxGeometry(2, 1, 1); const pos = box.attributes.position!;
    const quantized = new Int16Array(pos.count * 3); for (let i = 0; i < pos.count * 3; i++) quantized[i] = Math.round((pos.array[i] as number) * 32767);
    box.setAttribute('position', new THREE.BufferAttribute(quantized, 3, true));
    const group = new THREE.Group(); group.name = name; const mesh = new THREE.Mesh(box, material); mesh.scale.setScalar(3); group.add(mesh); root.add(group);
  }
  return root;
};

describe('the Train lesson station (the Owner 00:53: GPT\'s Meshy art, not code-made buildings)', () => {
  it('places every library part and merges them into one geometry with the one shared material (one draw call)', () => {
    const lib = library(); const art = mergeStationArt(lib);
    expect(art.material).toBe((lib.getObjectByName('canopy')!.children[0] as THREE.Mesh).material);
    expect(art.geometry.groups).toEqual([]);
    expect(art.geometry.index).toBeNull();
    // 12 triangles per stand-in box, one box per placement.
    expect(art.geometry.attributes.position!.count).toBe(STATION_ART.length * 36);
    expect(art.geometry.attributes.position!.array).toBeInstanceOf(Float32Array);
    // Each part is scaled to its width and stands on the ground at its spot (dequantized: the node scale is baked in).
    const detector = art.boxes.detector!;
    expect(detector.max.x - detector.min.x).toBeCloseTo(DETECTOR_AT.width, 5);
    expect(detector.min.y).toBeCloseTo(0, 5);
    expect((detector.min.x + detector.max.x) / 2).toBeCloseTo(DETECTOR_AT.x, 5);
    expect((detector.min.z + detector.max.z) / 2).toBeCloseTo(DETECTOR_AT.z, 5);
    // The library's own geometry (shared by the model cache) is untouched.
    expect(((lib.getObjectByName('signal')!.children[0] as THREE.Mesh).geometry.attributes.position!.array)).toBeInstanceOf(Int16Array);
    art.geometry.dispose();
  });

  it('puts nothing from the art in front of the track, nor on top of the gate passage or Tao, except the detector itself', () => {
    for (const at of STATION_ART) if (at.part !== 'detector') expect(at.z).toBeLessThan(-0.9);
    const { x0, x1 } = STATION_CLEAR;
    for (const at of STATION_ART) if (at.part !== 'detector' && at.z > -2.6) expect(at.x + at.width / 2 < x0 || at.x - at.width / 2 > x1).toBe(true);
  });

  it('retains the remodelled library palette when merging quantized vertex colours', () => {
    const lib = library();
    lib.traverse(node => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      const colours = new Uint8Array(mesh.geometry.attributes.position!.count * 3);
      for (let i = 0; i < colours.length; i += 3) colours.set([128, 200, 64], i);
      mesh.geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3, true));
      (mesh.material as THREE.MeshStandardMaterial).vertexColors = true;
    });
    const art = mergeStationArt(lib);
    const colours = art.geometry.getAttribute('color');
    expect(colours.count).toBe(art.geometry.getAttribute('position').count);
    expect(colours.getX(0)).toBeCloseTo(128 / 255);
    expect(colours.getY(colours.count - 1)).toBeCloseTo(200 / 255);
    expect((art.material as THREE.MeshStandardMaterial).vertexColors).toBe(true);
    art.geometry.dispose();
  });

  it('keeps the ground (platform and fence) one vertex-coloured mesh with the gate and Tao clear', () => {
    const ground = buildGround(color => new THREE.MeshToonMaterial({ color }));
    expect((ground.material as THREE.MeshToonMaterial).vertexColors).toBe(true);
    const pos = ground.geometry.attributes.position!; const { x0, x1, z0, z1, y0, y1 } = STATION_CLEAR; const blocked: number[] = [];
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); if (x > x0 && x < x1 && z > z0 && z < z1 && y > y0 && y < y1) blocked.push(i); }
    expect(blocked).toEqual([]);
    ground.geometry.dispose();
  });
});

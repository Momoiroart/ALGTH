import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STATION_CLEAR, buildStation } from './trainStation.ts';

describe('the Train lesson station (the Owner 00:4x: a designed station)', () => {
  const station = buildStation(color => new THREE.MeshToonMaterial({ color }));
  const points = (mesh: THREE.Mesh) => { const pos = mesh.geometry.attributes.position!; return Array.from({ length: pos.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(pos, i)); };
  const solid = points(station.solid);

  it('is one vertex-coloured mesh for every solid part (one draw call, inside the Low budget), plus the lit panes', () => {
    expect(station.solid.geometry.attributes.color!.count).toBe(solid.length);
    expect((station.solid.material as THREE.MeshToonMaterial).vertexColors).toBe(true);
    expect(solid.length % 3).toBe(0);
    expect(points(station.lit).length).toBeGreaterThan(0);
    // No document in the test runner: the name board (a canvas texture) is left out, never drawn half-made.
    expect(station.board).toBeNull();
  });

  it('keeps the gate and Captain Tao clear, and puts nothing low beside the track', () => {
    const { x0, x1, z0, z1, y0, y1 } = STATION_CLEAR;
    expect(solid.filter(v => v.x > x0 && v.x < x1 && v.z > z0 && v.z < z1 && v.y > y0 && v.y < y1)).toEqual([]);
    // Toward the track only the canopy's valance reaches, high over the cars.
    expect(solid.filter(v => v.z > -0.77 && v.y < 1.8)).toEqual([]);
  });

  it('stays inside the frame the lesson camera shows (below about 2.9 behind the track)', () => {
    expect(Math.max(...solid.map(v => v.y))).toBeLessThan(2.9);
    station.dispose();
  });
});

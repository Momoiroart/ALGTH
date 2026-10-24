import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from '../../../apps/web/node_modules/three/build/three.module.js';
import { splitOar } from '../../../apps/web/src/features/auth/journey/stationLife';

it('keeps the packed craft within the measured 1794-triangle remaining scene allowance and retains its explicit hinge', () => {
  const bytes = readFileSync(new URL('../../../apps/web/src/features/auth/journey/assets/runtime/boat.glb', import.meta.url));
  const doc = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  const triangles = doc.meshes.flatMap((m: any) => m.primitives).reduce((n: number, p: any) => n + doc.accessors[p.indices].count / 3, 0);
  expect(triangles).toBeLessThanOrEqual(1794);
  expect(doc.nodes.some((n: any) => n.name === 'BoatOarPivot' && n.children?.length)).toBe(true);
  expect(doc.images ?? []).toHaveLength(0);
});

it('rows only the authored hinge, leaving fenders and hull fixed and returning to rest', () => {
  const craft = new THREE.Group(), pivot = new THREE.Group(), fender = new THREE.Group();
  pivot.name = 'BoatOarPivot'; pivot.position.x = -.8; pivot.add(new THREE.Mesh());
  craft.add(fender, pivot);
  const row = splitOar(craft, g => g)!;
  row.row(.35, true, .5);
  expect(Math.abs(pivot.rotation.y)).toBeGreaterThan(.3);
  expect(fender.rotation.toArray().slice(0, 3)).toEqual([0, 0, 0]);
  row.row(1, false, 2);
  expect(pivot.rotation.y).toBeCloseTo(0, 5);
});

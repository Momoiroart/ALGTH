import { expect, it } from 'vitest';
import * as THREE from 'three';
import { createMokMist } from './fog';

it('pushes visible local fog away on hold, freezes on pause and restores it after release', () => {
  const fog = createMokMist(), camera = new THREE.PerspectiveCamera();
  const matrix = new THREE.Matrix4();
  fog.update(camera, 0, false, .1, false, false);
  fog.mesh.getMatrixAt(0, matrix); const initial = new THREE.Vector3().setFromMatrixPosition(matrix);
  expect(fog.material.uniforms.clear!.value).toBe(0);
  for (let i = 0; i < 20; i++) fog.update(camera, i / 10, true, .1, false, false);
  expect(fog.material.uniforms.clear!.value).toBeGreaterThan(.99);
  fog.mesh.getMatrixAt(0, matrix);
  expect(new THREE.Vector3().setFromMatrixPosition(matrix).x - initial.x).toBeGreaterThan(2);
  const held = fog.material.uniforms.clear!.value;
  fog.update(camera, 2, false, 3, true, false);
  expect(fog.material.uniforms.clear!.value).toBe(held);
  fog.update(camera, 3, false, 1, false, false);
  expect(fog.material.uniforms.clear!.value).toBeLessThan(.4);
  fog.update(camera, 3, true, 0, false, true);
  expect(fog.material.uniforms.clear!.value).toBe(1);
  fog.geometry.dispose(); fog.material.dispose(); fog.mesh.dispose();
});

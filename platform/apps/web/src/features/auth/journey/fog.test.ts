import { expect, it } from 'vitest';
import * as THREE from 'three';
import { createMokMist, SIGN_IN_MIST } from './fog';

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

it('keeps a smaller, thinner ring of fog round Mok on sign-in, never clearing it; calm jumps, Pause freezes', () => {
  const fog = createMokMist(), camera = new THREE.PerspectiveCamera(), matrix = new THREE.Matrix4();
  const size = () => { fog.mesh.getMatrixAt(0, matrix); return new THREE.Vector3().setFromMatrixScale(matrix).x; };
  fog.update(camera, 0, false, .1, false, false, false);
  const full = size();
  for (let i = 0; i < 40; i++) fog.update(camera, i / 10, false, .1, false, false, true);
  expect(fog.material.uniforms.thin!.value).toBeGreaterThan(.99);
  expect(fog.material.uniforms.clear!.value).toBe(0); // the fog stays (PLAN_NOW S): never the held, cleared state
  expect(size() / full).toBeCloseTo(SIGN_IN_MIST.scale, 2);
  expect(SIGN_IN_MIST.alpha).toBeGreaterThan(.3); // still visible fog, not a hint of it
  fog.update(camera, 5, false, 2, true, false, false);
  expect(fog.material.uniforms.thin!.value).toBeGreaterThan(.99);
  fog.update(camera, 5, false, 0, false, true, false);
  expect(fog.material.uniforms.thin!.value).toBe(0);
  expect(size()).toBeCloseTo(full, 5);
  fog.geometry.dispose(); fog.material.dispose(); fog.mesh.dispose();
});

import * as THREE from 'three';

/** Sign-in mist: the camera stands close to Mok there, so full-size puffs would veil the whole pane.
 *  The fog stays (PLAN_NOW S, gate S #5) but its puffs shrink and thin to a ring round Mok, as in the target picture. */
export const SIGN_IN_MIST = { alpha: .5, scale: .62 } as const;

/** Soft local mist, rather than distance fog behind an already nearby friend. */
export function createMokMist() {
  const geometry = new THREE.PlaneGeometry(1, 1);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { clear: { value: 0 }, thin: { value: 0 }, time: { value: 0 }, tint: { value: new THREE.Color('#b9c9db') } },
    vertexShader: `varying vec2 mistUv;
      void main() { mistUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 mistUv; uniform float clear; uniform float thin; uniform float time; uniform vec3 tint;
      void main() {
        vec2 p = (mistUv - .5) * 2.;
        float edge = 1. - smoothstep(.18, 1., dot(p, p));
        float billow = .8 + .2 * sin(p.x * 6. + time * .25) * cos(p.y * 5. - time * .17);
        gl_FragColor = vec4(tint, edge * billow * mix(.42, .045, clear) * mix(1., ${SIGN_IN_MIST.alpha.toFixed(2)}, thin));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, 14);
  mesh.name = 'mok-local-mist'; mesh.frustumCulled = false; mesh.renderOrder = 2;
  const pose = new THREE.Object3D();
  /** `signIn` eases the puffs to the thinner sign-in ring (and back on Back); calm jumps, Pause freezes. */
  function update(camera: THREE.Camera, seconds: number, held: boolean, delta: number, paused: boolean, reduced: boolean, signIn = false) {
    const target = held ? 1 : 0, thinTo = signIn ? 1 : 0;
    const uniforms = material.uniforms;
    if (reduced) { uniforms.clear!.value = target; uniforms.thin!.value = thinTo; }
    else if (!paused) {
      uniforms.clear!.value += (target - uniforms.clear!.value) * (1 - Math.exp(-delta * (held ? 2.8 : 1.2)));
      uniforms.thin!.value += (thinTo - uniforms.thin!.value) * (1 - Math.exp(-delta * 1.6));
    }
    uniforms.time!.value = seconds;
    const cleared = uniforms.clear!.value as number, size = 1 + (SIGN_IN_MIST.scale - 1) * (uniforms.thin!.value as number);
    for (let i = 0; i < 14; i++) {
      const angle = i * Math.PI * 2 / 14;
      const radius = 1.2 + i % 3 * .65 + cleared * 2.2;
      pose.position.set(Math.cos(angle) * radius, .8 + i % 4 * .45, 1.2 + Math.sin(angle) * radius);
      pose.position.y += reduced ? 0 : Math.sin(seconds * .3 + i) * .08;
      pose.quaternion.copy(camera.quaternion); pose.scale.set(3.2 * size, 1.9 * size, 1); pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, geometry, material, update };
}

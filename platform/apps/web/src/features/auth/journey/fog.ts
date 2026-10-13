import * as THREE from 'three';

/** Soft local mist, rather than distance fog behind an already nearby friend. */
export function createMokMist() {
  const geometry = new THREE.PlaneGeometry(1, 1);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { clear: { value: 0 }, time: { value: 0 }, tint: { value: new THREE.Color('#b9c9db') } },
    vertexShader: `varying vec2 mistUv;
      void main() { mistUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 mistUv; uniform float clear; uniform float time; uniform vec3 tint;
      void main() {
        vec2 p = (mistUv - .5) * 2.;
        float edge = 1. - smoothstep(.18, 1., dot(p, p));
        float billow = .8 + .2 * sin(p.x * 6. + time * .25) * cos(p.y * 5. - time * .17);
        gl_FragColor = vec4(tint, edge * billow * mix(.42, .045, clear));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, 14);
  mesh.name = 'mok-local-mist'; mesh.frustumCulled = false; mesh.renderOrder = 2;
  const pose = new THREE.Object3D();
  function update(camera: THREE.Camera, seconds: number, held: boolean, delta: number, paused: boolean, reduced: boolean) {
    const target = held ? 1 : 0;
    if (reduced) material.uniforms.clear!.value = target;
    else if (!paused) material.uniforms.clear!.value += (target - material.uniforms.clear!.value) * (1 - Math.exp(-delta * (held ? 2.8 : 1.2)));
    material.uniforms.time!.value = seconds;
    const cleared = material.uniforms.clear!.value as number;
    for (let i = 0; i < 14; i++) {
      const angle = i * Math.PI * 2 / 14;
      const radius = 1.2 + i % 3 * .65 + cleared * 2.2;
      pose.position.set(Math.cos(angle) * radius, .8 + i % 4 * .45, 1.2 + Math.sin(angle) * radius);
      pose.position.y += reduced ? 0 : Math.sin(seconds * .3 + i) * .08;
      pose.quaternion.copy(camera.quaternion); pose.scale.set(3.2, 1.9, 1); pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, geometry, material, update };
}

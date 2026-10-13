import * as THREE from 'three';

/** One camera-centred dusk backdrop: no downloaded texture, animation or hard horizon seam. */
export function createJourneySky() {
  const geometry = new THREE.SphereGeometry(180, 24, 12);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      horizon: { value: new THREE.Color('#b7c3c9') },
      dusk: { value: new THREE.Color('#627995') },
      zenith: { value: new THREE.Color('#253952') },
    },
    vertexShader: `varying vec3 direction;
      void main() { direction = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 horizon; uniform vec3 dusk; uniform vec3 zenith; varying vec3 direction;
      void main() {
        vec3 ray = normalize(direction);
        vec3 colour = mix(horizon, dusk, smoothstep(-0.04, 0.35, ray.y));
        colour = mix(colour, zenith, smoothstep(0.25, 0.95, ray.y));
        // Sparse, still stars above the horizon; quiet enough to keep faces and controls primary.
        vec2 uv = vec2(atan(ray.z, ray.x), asin(ray.y)) * 48.0;
        vec2 cell = floor(uv);
        float seed = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
        float star = (1.0 - smoothstep(0.015, 0.12, length(fract(uv) - 0.5))) * step(0.965, seed);
        colour += vec3(0.55, 0.51, 0.40) * star * smoothstep(0.05, 0.35, ray.y);
        gl_FragColor = vec4(colour, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(geometry, material);
  sky.name = 'journey-dusk-sky'; sky.frustumCulled = false; sky.renderOrder = -10;
  return sky;
}

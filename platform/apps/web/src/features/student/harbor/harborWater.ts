// Owner #10624 "the sea need to be more than plain blues, it active and alive": the Lobby sea as one stylised water
// plane (one draw). Depth is read from the distance to each island's shore: shallow turquoise hugging every coast, a
// middle blue and the deep harbour blue, broken by slow large patches so no band is a perfect ring. White foam laps
// each shore and small rings run out from it; thin wave crests drift with the wind and a few sun glints twinkle. Refs
// (study only): HARBOR-10624 §1.5 tropical level map (three water tones, foam on every beach) and §3 stylised water
// notes ("noise too high reads as static", "foam must follow the coast"). Still mode freezes time: the same picture.
import * as THREE from 'three';

export type WaterIsland = { x: number; z: number; radius: number; aspect: number };
export type HarborWater = {
  mesh: THREE.Mesh;
  setIslands(islands: readonly WaterIsland[]): void;
  /** Seconds since the sea started (frozen in still mode). */
  tick(time: number): void;
  dispose(): void;
};

export const WATER_MAX_ISLANDS = 6;

const vertex = /* glsl */`
varying vec2 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const fragment = /* glsl */`
uniform float uTime;
uniform vec4 uIslands[${WATER_MAX_ISLANDS}];
uniform int uCount;
uniform vec3 uDeep; uniform vec3 uMid; uniform vec3 uShallow; uniform vec3 uFoam; uniform vec3 uGlint;
varying vec2 vWorld;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

void main() {
  // Distance to the nearest shore (island units: an ellipse per island), and the angle round it (for the foam's wobble).
  float shore = 1e3; float around = 0.0;
  for (int i = 0; i < ${WATER_MAX_ISLANDS}; i++) {
    if (i >= uCount) break;
    vec4 island = uIslands[i];
    vec2 d = vWorld - island.xy; d.y /= island.w;
    float edge = length(d) - island.z;
    if (edge < shore) { shore = edge; around = atan(d.y, d.x); }
  }
  // Large slow patches so depth bands never read as perfect rings.
  float blotch = noise(vWorld * 0.09 + vec2(uTime * 0.01, -uTime * 0.006));
  float depth = shore + (blotch - 0.5) * 1.6;
  vec3 colour = mix(uShallow, uMid, smoothstep(0.15, 1.6, depth));
  colour = mix(colour, uDeep, smoothstep(1.8, 5.2, depth));

  // Shallow caustic shimmer near the coast.
  float caustic = noise(vWorld * 1.7 + vec2(uTime * 0.25, uTime * 0.18)) * noise(vWorld * 2.3 - vec2(uTime * 0.2, 0.0));
  colour += uFoam * caustic * 0.16 * (1.0 - smoothstep(0.0, 1.3, shore));

  // Foam lapping the shore, wobbling round the coast, and thin rings running out from it.
  float wobble = 0.07 * sin(uTime * 1.3 + around * 7.0) + 0.05 * (noise(vec2(around * 3.0, uTime * 0.4)) - 0.5);
  float lap = 1.0 - smoothstep(0.0, 0.22, shore + wobble);
  float ring = fract(uTime * 0.22 - shore * 0.55);
  float rings = smoothstep(0.0, 0.05, ring) * (1.0 - smoothstep(0.05, 0.13, ring)) * (1.0 - smoothstep(0.2, 1.5, shore));
  float foam = clamp(max(lap, rings * 0.7), 0.0, 1.0) * step(-0.25, shore);
  colour = mix(colour, uFoam, foam * 0.92);

  // Wave crests: thin streaks drifting with the wind, mostly out in open water.
  // Long, thin and few: two noise layers must agree, so crests read as calm swell lines, never as static.
  float crest = noise(vec2(vWorld.x * 0.35 + uTime * 0.12, vWorld.y * 3.2 + sin(vWorld.x * 0.25) * 0.8))
    * noise(vec2(vWorld.x * 0.12 - uTime * 0.05, vWorld.y * 0.4));
  colour = mix(colour, uFoam, smoothstep(0.55, 0.68, crest) * 0.18 * smoothstep(0.8, 2.6, shore));

  // A few sun glints that twinkle (sparse on purpose: dense noise reads as a screen fault).
  float glint = noise(vWorld * 3.0 + vec2(uTime * 0.5, -uTime * 0.35)) * noise(vWorld * 0.7 - vec2(uTime * 0.07, 0.0));
  colour += uGlint * smoothstep(0.62, 0.8, glint) * 0.4 * smoothstep(0.4, 1.8, shore);

  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
}`;

export function harborWater({ size, deep, mid, shallow, foam, glint = '#fff7da' }: {
  size: number; deep: string; mid: string; shallow: string; foam: string; glint?: string;
}): HarborWater {
  const islands = Array.from({ length: WATER_MAX_ISLANDS }, () => new THREE.Vector4(0, 0, 0, 1));
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment,
    uniforms: {
      uTime: { value: 0 }, uIslands: { value: islands }, uCount: { value: 0 },
      uDeep: { value: new THREE.Color(deep) }, uMid: { value: new THREE.Color(mid) }, uShallow: { value: new THREE.Color(shallow) },
      uFoam: { value: new THREE.Color(foam) }, uGlint: { value: new THREE.Color(glint) },
    },
  });
  const geometry = new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'harbor-water'; mesh.renderOrder = -1;
  return {
    mesh,
    setIslands(list) {
      const count = Math.min(WATER_MAX_ISLANDS, list.length);
      for (let i = 0; i < count; i++) islands[i]!.set(list[i]!.x, list[i]!.z, list[i]!.radius, list[i]!.aspect || 1);
      material.uniforms.uCount!.value = count;
    },
    tick(time) { material.uniforms.uTime!.value = time; },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}

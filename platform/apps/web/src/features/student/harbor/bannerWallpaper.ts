// Owner #10762 / Director #10765: the Lobby's Coding Knight banner as a real layered wallpaper (Wallpaper Engine recipe,
// HARBOR-10624 §2): a dusk sky with stars and drifting clouds, two far mesa ridges, god rays from the low sun, the camp
// in the middle, Kit in front and a soft out-of-focus foreground frame, with campfire embers, fireflies and blowing sand.
// Everything here is built in code (no new asset, no texture download) and moves slowly and continuously; nothing
// flashes. The lantern event stays with the Talk button (bannerScene). Reduced motion keeps the scenery and drops the
// particles (the still pictures are rendered from this same scene).
import * as THREE from 'three';

export type WallpaperLayers = { far: THREE.Object3D; mid: THREE.Object3D; kit: THREE.Object3D; fore: THREE.Object3D; light: THREE.Object3D };
export type Wallpaper = {
  /** Seconds since start; moves clouds, stars, rays, embers, fireflies and the foreground sway. */
  tick(time: number): void;
  /** The campfire light (flickered by the banner with the flames). */
  fireLight: THREE.PointLight;
};

/** Dusk palette (Lantern Isles desert camp): indigo zenith, violet band, peach horizon, a warm low sun at the back left. */
export const WALLPAPER_SKY = { zenith: '#232a5c', band: '#6b5591', horizon: '#f4a476', sun: '#ffd29a' } as const;
const RIDGE_FAR = '#b98494', RIDGE_NEAR = '#8c5c78';

export const SKY_VERTEX = /* glsl */`
varying vec3 vDir;
void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const SKY_FRAGMENT = /* glsl */`
uniform vec3 uZenith; uniform vec3 uBand; uniform vec3 uHorizon; uniform vec3 uSun; uniform vec3 uSunDir; uniform float uTime;
varying vec3 vDir;
float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -0.2, 1.0);
  vec3 colour = mix(uHorizon, uBand, smoothstep(0.02, 0.22, h));
  colour = mix(colour, uZenith, smoothstep(0.2, 0.62, h));
  // The low sun's glow at the back left, wide and soft.
  float toward = max(0.0, dot(d, normalize(uSunDir)));
  colour += uSun * (pow(toward, 9.0) * 0.55 + pow(toward, 80.0) * 0.8);
  // Stars in the upper sky only: a sparse grid, each twinkling slowly at its own phase (never a fast flash).
  vec3 cell = floor(d * 140.0);
  float seed = hash3(cell);
  float star = step(0.9955, seed) * smoothstep(0.09, 0.2, h);
  float twinkle = 0.55 + 0.45 * sin(uTime * (0.6 + seed * 0.8) + seed * 40.0);
  colour += vec3(1.0, 0.96, 0.9) * star * twinkle * 0.85;
  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
}`;

export const CARD_VERTEX = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const NOISE = /* glsl */`
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x), u.y);
}`;
/** A soft cloud: a lumpy ellipse with a lit top and a warm underside. */
export const CLOUD_FRAGMENT = /* glsl */`
uniform vec3 uTop; uniform vec3 uUnder; uniform float uSeed; uniform float uOpacity;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float lump = noise2(vec2(vUv.x * 5.0 + uSeed, uSeed)) * 0.35 + noise2(vec2(vUv.x * 11.0, uSeed * 2.0)) * 0.15;
  float shape = 1.0 - length(vec2(p.x, (p.y + 0.15) / (0.45 + lump)));
  float alpha = smoothstep(0.0, 0.35, shape) * uOpacity;
  gl_FragColor = vec4(mix(uUnder, uTop, smoothstep(-0.4, 0.5, p.y)), alpha);
  #include <colorspace_fragment>
}`;
/** A god ray: bright at the sun end, fading along its length and at its soft edges; it breathes slowly. */
export const RAY_FRAGMENT = /* glsl */`
uniform vec3 uColour; uniform float uStrength;
varying vec2 vUv;
void main() {
  float across = 1.0 - abs(vUv.x * 2.0 - 1.0);
  float alpha = smoothstep(0.0, 0.8, across) * pow(vUv.y, 1.6) * uStrength;
  gl_FragColor = vec4(uColour * alpha, alpha);
}`;
/** An out-of-focus foreground mound (rock or shrub): a lumpy silhouette with a deliberately soft edge (fake depth of field). */
export const MOUND_FRAGMENT = /* glsl */`
uniform vec3 uColour; uniform vec3 uRim; uniform float uSeed; uniform float uSoft; uniform float uSpiky;
varying vec2 vUv;
${NOISE}
void main() {
  float x = vUv.x;
  float hill = sin(x * 3.14159) * 0.78;
  float lumps = (noise2(vec2(x * 4.0 + uSeed, 0.0)) - 0.5) * 0.3;
  float spikes = uSpiky * pow(abs(sin(x * 38.0 + uSeed * 3.0)), 6.0) * (0.25 + 0.75 * noise2(vec2(x * 9.0, uSeed)));
  float top = hill + lumps + spikes;
  float inside = smoothstep(top + uSoft, top - uSoft, vUv.y);
  // Warm rim light on the upper edge from the campfire side.
  float rim = smoothstep(top - uSoft * 3.0, top - uSoft * 0.5, vUv.y) * 0.55;
  gl_FragColor = vec4(mix(uColour, uRim, rim), inside * 0.96);
  #include <colorspace_fragment>
}`;

/** A flat ridge silhouette (a row of mesas with flat tops and steep sides), facing the camera. */
export function ridgeShape(seed: number, width: number, low: number, high: number) {
  const shape = new THREE.Shape();
  let x = -width / 2, rand = seed;
  const next = () => { rand = (rand * 16807) % 2147483647; return (rand - 1) / 2147483646; };
  shape.moveTo(x, -4);
  shape.lineTo(x, low);
  while (x < width / 2) {
    const flat = 1.2 + next() * 3.2, rise = .3 + next() * .6;
    const top = low + next() * (high - low);
    shape.lineTo(x + rise, top); shape.lineTo(x + rise + flat, top + (next() - .5) * .15);
    x += rise + flat + .3 + next() * .8;
    shape.lineTo(x, low + next() * .4);
  }
  shape.lineTo(width / 2, -4);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

export function buildWallpaper(scene: THREE.Scene, layers: WallpaperLayers, opts: {
  eye: THREE.Vector3; target: THREE.Vector3; fire: THREE.Vector3; path: readonly THREE.Vector2[]; still: boolean;
}): Wallpaper {
  const { eye, target, still } = opts;
  const view = new THREE.Vector3().subVectors(target, eye).setY(0).normalize();
  const yaw = Math.atan2(-view.x, -view.z);
  const across = new THREE.Vector3(-view.z, 0, view.x);
  /** A point `ahead` units into the scene from the eye, `side` units to the right, at height `y`. */
  const into = (ahead: number, side: number, y: number) => eye.clone().addScaledVector(view, ahead).addScaledVector(across, side).setY(y);
  const sunDir = new THREE.Vector3().addScaledVector(view, 1).addScaledVector(across, -.85).setY(.12).normalize();

  // ---- Far: sky dome (stars), clouds, two mesa ridges ----
  const sky = new THREE.Mesh(new THREE.SphereGeometry(45, 32, 16), new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uZenith: { value: new THREE.Color(WALLPAPER_SKY.zenith) }, uBand: { value: new THREE.Color(WALLPAPER_SKY.band) },
      uHorizon: { value: new THREE.Color(WALLPAPER_SKY.horizon) }, uSun: { value: new THREE.Color(WALLPAPER_SKY.sun) },
      uSunDir: { value: sunDir }, uTime: { value: 0 },
    },
  }));
  sky.name = 'banner-sky'; sky.position.copy(eye); sky.renderOrder = -10; sky.frustumCulled = false;
  scene.add(sky);

  const ridges = [
    { ahead: 30, colour: RIDGE_FAR, low: .6, high: 3.6, seed: 7 },
    { ahead: 21, colour: RIDGE_NEAR, low: .2, high: 2.4, seed: 31 },
  ].map(({ ahead, colour, low, high, seed }, index) => {
    const ridge = new THREE.Mesh(ridgeShape(seed, 70, low, high), new THREE.MeshBasicMaterial({ color: colour, fog: false }));
    ridge.name = `banner-ridge-${index + 1}`;
    ridge.position.copy(into(ahead, 0, -1.2)); ridge.rotation.y = yaw; ridge.renderOrder = -9 + index;
    layers.far.add(ridge);
    return ridge;
  });

  const clouds = [
    { ahead: 34, side: -9, y: 5.4, w: 11, h: 1.7, seed: 1.3, speed: .55 }, { ahead: 36, side: 6, y: 7, w: 14, h: 1.9, seed: 4.1, speed: .38 },
    { ahead: 32, side: 16, y: 4.6, w: 9, h: 1.4, seed: 7.7, speed: .7 }, { ahead: 35, side: -20, y: 7.6, w: 10, h: 1.5, seed: 2.9, speed: .45 },
  ].map(({ ahead, side, y, w, h, seed, speed }, index) => {
    const cloud = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
      vertexShader: CARD_VERTEX, fragmentShader: CLOUD_FRAGMENT, transparent: true, depthWrite: false, fog: false,
      uniforms: { uTop: { value: new THREE.Color('#f6d6d0') }, uUnder: { value: new THREE.Color('#c98a8f') }, uSeed: { value: seed }, uOpacity: { value: .72 } },
    }));
    cloud.name = `banner-cloud-${index + 1}`; cloud.rotation.y = yaw; cloud.renderOrder = -8;
    layers.far.add(cloud);
    return { cloud, ahead, side, y, speed };
  });
  const placeClouds = (t: number) => clouds.forEach(({ cloud, ahead, side, y, speed }) => {
    // They cross slowly left to right and wrap far outside the frame.
    const drift = ((side + t * speed + 30) % 60 + 60) % 60 - 30;
    cloud.position.copy(into(ahead, drift, y));
  });
  placeClouds(0);

  // ---- Light: god rays from the low sun, the campfire's warm light ----
  // Shafts from the low sun just off the left edge, slanting down across the camp in front of the far sandstone.
  const rayRoot = into(10, -7.5, 3.6);
  const rays = [-.3, -.16, -.04, .1].map((tilt, index) => {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(.7 + index * .35, 12).translate(0, -6, 0), new THREE.ShaderMaterial({
      vertexShader: CARD_VERTEX, fragmentShader: RAY_FRAGMENT, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      uniforms: { uColour: { value: new THREE.Color('#ffcf98') }, uStrength: { value: .12 } },
    }));
    ray.name = `banner-ray-${index + 1}`; ray.position.copy(rayRoot); ray.rotation.set(0, yaw, 1.15 + tilt); ray.renderOrder = -7;
    layers.light.add(ray);
    return ray;
  });
  const fireLight = new THREE.PointLight(0xff9a48, 2.2, 5.5, 2);
  fireLight.name = 'banner-fire-light'; fireLight.position.copy(opts.fire).add(new THREE.Vector3(0, .35, 0));
  layers.light.add(fireLight);

  // ---- Foreground: soft rocks and a shrub framing the bottom corners (they slide most when the view moves) ----
  // `drop` is how far below eye level each silhouette's base sits (the frame's bottom edge cuts through it); a near card
  // fills a big part of the frame, so they stay small and at the corners.
  const mounds = [
    { ahead: 1.6, side: -.9, drop: .8, w: .8, h: .42, seed: 3.1, soft: .02, spiky: 0, colour: '#3c2730' },
    { ahead: 1.75, side: 1.2, drop: .82, w: .6, h: .5, seed: 8.4, soft: .04, spiky: .55, colour: '#352a2a' },
    { ahead: 2.3, side: 1.32, drop: .92, w: 1.1, h: .5, seed: 5.6, soft: .03, spiky: 0, colour: '#4a2f33' },
  ].map(({ ahead, side, drop, w, h, seed, soft, spiky, colour }, index) => {
    const mound = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), new THREE.ShaderMaterial({
      vertexShader: CARD_VERTEX, fragmentShader: MOUND_FRAGMENT, transparent: true, depthWrite: false, fog: false,
      uniforms: { uColour: { value: new THREE.Color(colour) }, uRim: { value: new THREE.Color('#b8715a') }, uSeed: { value: seed }, uSoft: { value: soft }, uSpiky: { value: spiky } },
    }));
    mound.name = `banner-fore-${index + 1}`; mound.position.copy(into(ahead, side, eye.y - drop)); mound.rotation.y = yaw; mound.renderOrder = 20 - index;
    layers.fore.add(mound);
    return { mound, spiky };
  });

  // ---- Particles (not in reduced motion): campfire embers, fireflies along the path ----
  const additive = (count: number, size: number) => {
    const positions = new Float32Array(count * 3), colours = new Float32Array(count * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    const points = new THREE.Points(geometry, new THREE.PointsMaterial({ size, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    points.frustumCulled = false;
    return { points, positions, colours };
  };
  const ember = new THREE.Color('#ff9440'), fly = new THREE.Color('#e9ff9a');
  const embers = still ? undefined : additive(30, .06);
  const flies = still ? undefined : additive(16, .075);
  if (embers) { embers.points.name = 'banner-fire-embers'; layers.light.add(embers.points); }
  if (flies) { flies.points.name = 'banner-fireflies'; layers.light.add(flies.points); }
  const golden = (i: number, k: number) => (i * .6180339 + k * .3819660) % 1;
  const along = (u: number) => {
    // A point on the lantern path (u 0..1 from Kit to the flag).
    const path = opts.path, at = u * (path.length - 1), i = Math.min(path.length - 2, Math.floor(at)), f = at - i;
    return new THREE.Vector2().lerpVectors(path[i]!, path[i + 1]!, f);
  };
  const flyHome = Array.from({ length: flies ? 16 : 0 }, (_, i) => along(.08 + golden(i, 1) * .9));

  const tick = (t: number) => {
    (sky.material as THREE.ShaderMaterial).uniforms.uTime!.value = t;
    placeClouds(t);
    rays.forEach((ray, index) => {
      (ray.material as THREE.ShaderMaterial).uniforms.uStrength!.value = .22 + .12 * Math.sin(t * (.21 + index * .05) + index * 1.9);
    });
    mounds.forEach(({ mound, spiky }, index) => {
      // The shrub sways in the wind from its base; rocks stay put.
      mound.rotation.z = spiky ? Math.sin(t * .9 + index) * .025 : 0;
    });
    fireLight.intensity = 2.2 * (.85 + .1 * Math.sin(t * 8.3) + .05 * Math.sin(t * 19.1));
    if (embers) {
      for (let i = 0; i < 30; i++) {
        const life = (t * (.32 + golden(i, 2) * .2) + golden(i, 0)) % 1;
        embers.positions[i * 3] = opts.fire.x + Math.sin(t * 1.4 + i * 2.3) * .12 * life + (golden(i, 3) - .5) * .18;
        embers.positions[i * 3 + 1] = opts.fire.y + .3 + life * 1.9;
        embers.positions[i * 3 + 2] = opts.fire.z + Math.cos(t * 1.1 + i * 1.7) * .1 * life;
        const glow = (1 - life) * (1 - life);
        embers.colours[i * 3] = ember.r * glow; embers.colours[i * 3 + 1] = ember.g * glow; embers.colours[i * 3 + 2] = ember.b * glow;
      }
      embers.points.geometry.attributes.position!.needsUpdate = true; embers.points.geometry.attributes.color!.needsUpdate = true;
    }
    if (flies) {
      for (let i = 0; i < 16; i++) {
        const home = flyHome[i]!;
        flies.positions[i * 3] = home.x + Math.sin(t * .37 + i * 1.3) * .45;
        flies.positions[i * 3 + 1] = .35 + golden(i, 4) * .9 + Math.sin(t * .6 + i * 2.1) * .12;
        flies.positions[i * 3 + 2] = home.y + Math.cos(t * .29 + i * .8) * .4;
        // Each glows up and fades over 3-6 s: a slow pulse, never a blink.
        const pulse = Math.max(0, Math.sin(t * (1.1 + golden(i, 5) * .9) + i * 2.7)) ** 2;
        flies.colours[i * 3] = fly.r * pulse; flies.colours[i * 3 + 1] = fly.g * pulse; flies.colours[i * 3 + 2] = fly.b * pulse;
      }
      flies.points.geometry.attributes.position!.needsUpdate = true; flies.points.geometry.attributes.color!.needsUpdate = true;
    }
  };
  tick(0);
  void ridges;
  return { tick, fireLight };
}

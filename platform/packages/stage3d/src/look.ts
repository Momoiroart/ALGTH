// The stylized cel-shade look (the Owner 13 Oct: "i want it stylized, cellshade. like in aniimo"; review/2026-10-13_render-look):
// a soft anime toon, not hard comic bands. AgX colour (the transform Blender's previews use), a two-tone ramp with a soft
// terminator and a lifted shadow floor (no muddy band), a thin rim of light, a little more colour, and skinned-aware
// inverted-hull outlines on characters. Off by default: the look lab turns it on with ?look=cel so the Owner can compare.
import * as THREE from 'three';

export type Look = 'classic' | 'cel';
/** The page's look: ?look=cel turns the stylized look on (the look lab); anything else keeps today's look. */
export const pageLook = (): Look => {
  if (typeof location === 'undefined') return 'classic';
  // The choice lasts for the tab (the app's own links drop the query): ?look=cel turns it on, ?look=classic off.
  const asked = new URLSearchParams(location.search).get('look');
  try { if (asked === 'cel' || asked === 'classic') sessionStorage.setItem('look', asked); return sessionStorage.getItem('look') === 'cel' ? 'cel' : 'classic'; }
  catch { return asked === 'cel' ? 'cel' : 'classic'; }
};

/** Shadow floor and terminator of the soft two-tone ramp: lit side 1, shadow side SHADOW, a soft step around the edge. */
const SHADOW = 0.66, EDGE = 0.46, SOFT = 0.08;
export function softRamp(): THREE.DataTexture {
  const size = 32; const data = new Uint8Array(size);
  for (let i = 0; i < size; i++) {
    const x = i / (size - 1); const t = Math.min(1, Math.max(0, (x - (EDGE - SOFT)) / (2 * SOFT))); const s = t * t * (3 - 2 * t);
    data[i] = Math.round(255 * (SHADOW + (1 - SHADOW) * s));
  }
  const ramp = new THREE.DataTexture(data, size, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true;
  return ramp;
}

/** Rim strength, its width on the silhouette, and the colour lift. */
const RIM = 0.32, RIM_FROM = 0.6, RIM_TO = 0.74, SATURATION = 1.28;
/** Adds the rim of light and the colour lift to a toon material (its own lighting is untouched). */
export function celShade(material: THREE.MeshToonMaterial): THREE.MeshToonMaterial {
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float celFres = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
      outgoingLight += outgoingLight * smoothstep(${RIM_FROM.toFixed(2)}, ${RIM_TO.toFixed(2)}, celFres) * ${RIM.toFixed(2)};
      outgoingLight = mix(vec3(dot(outgoingLight, vec3(0.299, 0.587, 0.114))), outgoingLight, ${SATURATION.toFixed(2)});
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'cel';
  return material;
}

/**
 * The whole island in the cel look, once its models are in: every lit material (the authored worlds come from Blender as
 * standard materials, which never pass through the stage's toon()) becomes the cel toon, keeping its colour, texture,
 * normal map and glow; the light rig is brightened and warmed (the islands' dusk rigs wash everything lilac-grey); the
 * fog is pushed back so the far island stays clear; the sky becomes the painted dusk gradient (the fog takes its horizon
 * colour); large plain ground gets the grass/soil detail; with `shadows` (High only) the key light casts soft shadows, the
 * depth Blender's renders have. Returns what it made (materials and textures), for the stage to free.
 */
export function stylizeScene(scene: THREE.Scene, toon: (color: number) => THREE.MeshToonMaterial, shadows = false, brighten = true): { dispose(): void }[] {
  const owned: { dispose(): void }[] = [];
  const sky = paintedSky(); if (sky) { scene.background = sky; owned.push(sky); }
  const detail = groundDetail(); if (detail) owned.push(detail);
  const made = celMaterials(scene, toon);
  // Each light, the fog and the sky keep their dusk values beside the bright ones, so celMood can move between them.
  const keep = (light: THREE.Light) => { const hemi = light as THREE.HemisphereLight; light.userData.celDusk = { intensity: light.intensity, color: light.color.clone(), ground: hemi.groundColor?.clone() }; };
  if (brighten) scene.traverse(node => {
    const light = node as THREE.Light;
    if ((light as THREE.DirectionalLight).isDirectionalLight) { keep(light); light.intensity *= 1.7; light.color.lerp(new THREE.Color(0xfff2dc), 0.45); }
    if ((light as THREE.HemisphereLight).isHemisphereLight) { keep(light); const hemi = light as THREE.HemisphereLight; hemi.intensity *= 1.25; hemi.color.lerp(new THREE.Color(0xeaf4ff), 0.4); hemi.groundColor.lerp(new THREE.Color(0xb8a98a), 0.45); }
    if (light.userData.celDusk) { const hemi = light as THREE.HemisphereLight; light.userData.celDay = { intensity: light.intensity, color: light.color.clone(), ground: hemi.groundColor?.clone() }; }
  });
  const fogDusk = scene.fog && { color: scene.fog.color.clone(), density: (scene.fog as THREE.FogExp2).density, near: (scene.fog as THREE.Fog).near, far: (scene.fog as THREE.Fog).far };
  if (scene.fog instanceof THREE.Fog) { scene.fog.near *= 2.2; scene.fog.far *= 2.2; }
  else if (scene.fog instanceof THREE.FogExp2) scene.fog.density *= 0.4;
  if (scene.fog && sky) scene.fog.color.set(SKY_HORIZON);
  if (fogDusk && scene.fog) scene.userData.celFog = { dusk: fogDusk, day: { color: scene.fog.color.clone(), density: (scene.fog as THREE.FogExp2).density, near: (scene.fog as THREE.Fog).near, far: (scene.fog as THREE.Fog).far } };
  if (sky) scene.userData.celSky = sky;

  // Ground: a large, flat, untextured surface (the island's grass, a field, a path) gets the detail in world space.
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3(); const size = new THREE.Vector3(); const grounds = new Set<THREE.MeshToonMaterial>();
  scene.traverse(node => {
    const mesh = node as THREE.Mesh; const material = mesh.material as THREE.MeshToonMaterial;
    if (!mesh.isMesh || mesh.userData.plain || Array.isArray(mesh.material) || !(material instanceof THREE.MeshToonMaterial) || material.map || (mesh as THREE.InstancedMesh).isInstancedMesh) return;
    box.setFromObject(mesh).getSize(size);
    if (Math.max(size.x, size.z) > 3 && size.y < 0.2 * Math.max(size.x, size.z)) grounds.add(material);
  });
  if (detail) for (const material of grounds) withGroundDetail(material, detail);

  // Depth: one soft shadow from the strongest directional light, fitted to the island (High only: it doubles the draws).
  if (shadows) {
    let key: THREE.DirectionalLight | null = null;
    scene.traverse(node => { const light = node as THREE.DirectionalLight; if (light.isDirectionalLight && (!key || light.intensity > key.intensity)) key = light; });
    const sun = key as THREE.DirectionalLight | null;
    if (sun) {
      const island = new THREE.Box3();
      scene.traverse(node => { const mesh = node as THREE.Mesh; if (mesh.isMesh && !mesh.userData.plain && !(mesh.material as THREE.Material).transparent) { mesh.castShadow = true; mesh.receiveShadow = true; island.expandByObject(mesh); } });
      const centre = island.getCenter(new THREE.Vector3()); const half = Math.min(14, island.getSize(new THREE.Vector3()).length() / 2);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
      const dir = sun.position.clone().sub(sun.target.position).normalize();
      sun.target.position.copy(centre); sun.position.copy(centre).addScaledVector(dir, half * 2); scene.add(sun.target);
      Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 0.1, far: half * 4 }); sun.shadow.camera.updateProjectionMatrix();
    }
  }
  owned.push(...made);
  return owned;
}

/** Lit materials converted to the cel toon, per source material (a model loaded twice, or a later stop, reuses them). */
const converted = new WeakMap<THREE.Material, THREE.MeshToonMaterial>();
/**
 * Every lit material under `root` (Blender exports come as standard materials) becomes the cel toon, keeping its colour,
 * texture, normal map and glow. Safe to run again as more models arrive (a toon is left alone); returns the toons it made.
 */
export function celMaterials(root: THREE.Object3D, toon: (color: number) => THREE.MeshToonMaterial): THREE.MeshToonMaterial[] {
  const made: THREE.MeshToonMaterial[] = [];
  const convert = (before: THREE.Material): THREE.Material => {
    if (!(before instanceof THREE.MeshStandardMaterial) && !(before instanceof THREE.MeshLambertMaterial) && !(before instanceof THREE.MeshPhongMaterial)) return before;
    const done = converted.get(before); if (done) return done;
    const after = toon(0xffffff);
    after.color.copy(before.color); after.map = before.map; after.normalMap = before.normalMap; after.normalScale.copy(before.normalScale ?? new THREE.Vector2(1, 1));
    after.emissive.copy(before.emissive); after.emissiveMap = before.emissiveMap; after.emissiveIntensity = before.emissiveIntensity;
    after.transparent = before.transparent; after.opacity = before.opacity; after.alphaTest = before.alphaTest; after.side = before.side;
    after.vertexColors = before.vertexColors; after.name = before.name;
    converted.set(before, after); made.push(after); return after;
  };
  root.traverse(node => { const mesh = node as THREE.Mesh; if (mesh.isMesh && mesh.material) mesh.material = Array.isArray(mesh.material) ? mesh.material.map(convert) : convert(mesh.material); });
  return made;
}

/** The painted dusk sky (the islands keep their dusk story, but bright): deep blue at the top to warm peach at the horizon. */
const SKY_TOP = '#4f6bd8', SKY_MID = '#8aa6ef', SKY_HORIZON = '#ffd2ae';
/** The gloomy end of celMood: the islands' old moon-blue dusk (dusk.ts), in the cel look. */
const GLOOM_TOP = '#27386b', GLOOM_MID = '#5d6aa3', GLOOM_HORIZON = '#c9a9b4';
const paintSky = (canvas: HTMLCanvasElement, top: string, mid: string, horizon: string) => {
  const g = canvas.getContext('2d'); if (!g) return;
  const sky = g.createLinearGradient(0, 0, 0, canvas.height); sky.addColorStop(0, top); sky.addColorStop(0.55, mid); sky.addColorStop(1, horizon);
  g.fillStyle = sky; g.fillRect(0, 0, canvas.width, canvas.height);
};
/**
 * The cel look's mood (the Owner 13 Oct: "start gloomy like before ... when you procede a pogress on task. it get more
 * brighter ... cel-shading gloomy"): 0 is the old moon-blue dusk (its lights, haze and sky), 1 the bright cel look, in
 * between a blend. Real-time: lights, fog, sky and exposure move; materials stay the cel toon. Needs stylizeScene first.
 */
export function celMood(scene: THREE.Scene, renderer: THREE.WebGLRenderer, t: number): void {
  const k = Math.min(1, Math.max(0, t)); const mix = (a: THREE.Color, b: THREE.Color, out: THREE.Color) => out.copy(a).lerp(b, k);
  scene.traverse(node => {
    const light = node as THREE.Light; const dusk = light.userData.celDusk, day = light.userData.celDay; if (!dusk || !day) return;
    light.intensity = dusk.intensity + (day.intensity - dusk.intensity) * k; mix(dusk.color, day.color, light.color);
    const hemi = light as THREE.HemisphereLight; if (hemi.isHemisphereLight && dusk.ground) mix(dusk.ground, day.ground, hemi.groundColor);
  });
  const fog = scene.userData.celFog;
  if (fog && scene.fog) {
    mix(fog.dusk.color, fog.day.color, scene.fog.color);
    if (scene.fog instanceof THREE.FogExp2) scene.fog.density = fog.dusk.density + (fog.day.density - fog.dusk.density) * k;
    else if (scene.fog instanceof THREE.Fog) { scene.fog.near = fog.dusk.near + (fog.day.near - fog.dusk.near) * k; scene.fog.far = fog.dusk.far + (fog.day.far - fog.dusk.far) * k; }
  }
  const sky = scene.userData.celSky as THREE.CanvasTexture | undefined;
  if (sky?.image instanceof HTMLCanvasElement) {
    const at = (a: string, b: string) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
    paintSky(sky.image, at(GLOOM_TOP, SKY_TOP), at(GLOOM_MID, SKY_MID), at(GLOOM_HORIZON, SKY_HORIZON)); sky.needsUpdate = true;
  }
  renderer.toneMappingExposure = 0.92 + 0.38 * k;
}
export function paintedSky(): THREE.CanvasTexture | null {
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas'); const g = canvas?.getContext('2d');
  if (!canvas || !g) return null;
  canvas.width = 4; canvas.height = 256;
  const sky = g.createLinearGradient(0, 0, 0, 256); sky.addColorStop(0, SKY_TOP); sky.addColorStop(0.55, SKY_MID); sky.addColorStop(1, SKY_HORIZON);
  g.fillStyle = sky; g.fillRect(0, 0, 4, 256);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
}

/** A seamless greyscale detail for the ground (grass speckles and soft patches), multiplied over the ground's own colour. */
export function groundDetail(): THREE.CanvasTexture | null {
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas'); const g = canvas?.getContext('2d');
  if (!canvas || !g) return null;
  const size = 256; canvas.width = canvas.height = size;
  g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, size, size);
  let seed = 7; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // Soft patches, drawn wrapped so the tile repeats without a seam.
  const blot = (x: number, y: number, r: number, shade: number) => {
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      const grad = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      grad.addColorStop(0, `rgba(${shade},${shade},${shade},0.6)`); grad.addColorStop(1, `rgba(${shade},${shade},${shade},0)`);
      g.fillStyle = grad; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  };
  for (let i = 0; i < 26; i++) blot(rand() * size, rand() * size, 18 + rand() * 40, rand() < 0.5 ? 165 : 255);
  // Little strokes: blades of grass or grains of soil.
  for (let i = 0; i < 700; i++) {
    const x = rand() * size, y = rand() * size, shade = 120 + Math.floor(rand() * 100);
    g.strokeStyle = `rgba(${shade},${shade},${shade},0.7)`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rand() - 0.5) * 3, y - 2 - rand() * 4); g.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas); texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4; return texture;
}
/** Detail tiles per world unit. */
const GROUND_TILE = 0.3;
/** Multiplies the detail over a ground material's colour, looked up in world space (the authored ground has no tiling UVs). */
export function withGroundDetail(material: THREE.MeshToonMaterial, detail: THREE.Texture): void {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.celGround = { value: detail };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCelGround;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\nvCelGround = (modelMatrix * vec4(transformed, 1.0)).xz * ${GROUND_TILE.toFixed(3)};`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D celGround;\nvarying vec2 vCelGround;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(vec3(1.0), texture2D(celGround, vCelGround).rgb * 1.12, 0.85);');
  };
  material.customProgramCacheKey = () => 'cel-ground';
}

/** The renderer's colour for the look: AgX for cel, today's plain sRGB for classic. */
export function lookRenderer(renderer: THREE.WebGLRenderer, look: Look) {
  if (look !== 'cel') return;
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.3;
}

/**
 * Inverted-hull outlines on every mesh of `root` (a SkinnedMesh copy bound to its skeleton, so the line follows every
 * clip), in `color`, pushed out along the normals by `fraction` of each mesh's own size (models come in different units).
 * Returns the outline materials so the caller can free them.
 */
export function outline(root: THREE.Object3D, color: number, fraction: number): THREE.Material[] {
  const made: THREE.Material[] = [];
  const hullMaterial = (width: number) => {
    const material = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `transformed += normalize(objectNormal) * ${width.toExponential(4)};\n#include <project_vertex>`);
    };
    material.customProgramCacheKey = () => `outline-${width.toExponential(4)}`;
    made.push(material); return material;
  };
  const meshes: THREE.Mesh[] = [];
  root.traverse(node => { if ((node as THREE.Mesh).isMesh) meshes.push(node as THREE.Mesh); });
  for (const mesh of meshes) {
    mesh.geometry.computeBoundingBox(); const size = mesh.geometry.boundingBox!.getSize(new THREE.Vector3());
    const material = hullMaterial(Math.max(size.x, size.y, size.z) * fraction);
    const skinned = mesh as THREE.SkinnedMesh; let hull: THREE.Mesh;
    if (skinned.isSkinnedMesh) { const copy = new THREE.SkinnedMesh(mesh.geometry, material); copy.bind(skinned.skeleton, skinned.bindMatrix); hull = copy; }
    else hull = new THREE.Mesh(mesh.geometry, material);
    hull.position.copy(mesh.position); hull.quaternion.copy(mesh.quaternion); hull.scale.copy(mesh.scale); hull.renderOrder = -1;
    mesh.parent?.add(hull);
  }
  return made;
}

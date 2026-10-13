// The stylized cel-shade look (the Owner 13 Oct: "i want it stylized, cellshade. like in aniimo"; review/2026-10-13_render-look):
// a soft anime toon, not hard comic bands. AgX colour (the transform Blender's previews use), a two-tone ramp with a soft
// terminator and a lifted shadow floor (no muddy band), a thin rim of light, a little more colour, and skinned-aware
// inverted-hull outlines on characters. Off by default: the look lab turns it on with ?look=cel so the Owner can compare.
import * as THREE from 'three';

export type Look = 'classic' | 'cel';
/** The page's look: ?look=cel turns the stylized look on (the look lab); anything else keeps today's look. */
export const pageLook = (): Look => (typeof location !== 'undefined' && new URLSearchParams(location.search).get('look') === 'cel' ? 'cel' : 'classic');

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
 * fog is pushed back so the far island stays clear. Returns the materials it made, for the stage to free.
 */
export function stylizeScene(scene: THREE.Scene, toon: (color: number) => THREE.MeshToonMaterial): THREE.Material[] {
  const made = new Map<THREE.Material, THREE.MeshToonMaterial>();
  const convert = (before: THREE.Material): THREE.Material => {
    if (!(before instanceof THREE.MeshStandardMaterial) && !(before instanceof THREE.MeshLambertMaterial) && !(before instanceof THREE.MeshPhongMaterial)) return before;
    const done = made.get(before); if (done) return done;
    const after = toon(0xffffff);
    after.color.copy(before.color); after.map = before.map; after.normalMap = before.normalMap; after.normalScale.copy(before.normalScale ?? new THREE.Vector2(1, 1));
    after.emissive.copy(before.emissive); after.emissiveMap = before.emissiveMap; after.emissiveIntensity = before.emissiveIntensity;
    after.transparent = before.transparent; after.opacity = before.opacity; after.alphaTest = before.alphaTest; after.side = before.side;
    after.vertexColors = before.vertexColors; after.name = before.name;
    made.set(before, after); return after;
  };
  scene.traverse(node => {
    const mesh = node as THREE.Mesh;
    if (mesh.isMesh && mesh.material) mesh.material = Array.isArray(mesh.material) ? mesh.material.map(convert) : convert(mesh.material);
    const light = node as THREE.Light;
    if ((light as THREE.DirectionalLight).isDirectionalLight) { light.intensity *= 1.7; light.color.lerp(new THREE.Color(0xfff2dc), 0.45); }
    if ((light as THREE.HemisphereLight).isHemisphereLight) { const hemi = light as THREE.HemisphereLight; hemi.intensity *= 1.25; hemi.color.lerp(new THREE.Color(0xeaf4ff), 0.4); hemi.groundColor.lerp(new THREE.Color(0xb8a98a), 0.45); }
  });
  if (scene.fog instanceof THREE.Fog) { scene.fog.near *= 2.2; scene.fog.far *= 2.2; }
  else if (scene.fog instanceof THREE.FogExp2) scene.fog.density *= 0.4;
  return [...made.values()];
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

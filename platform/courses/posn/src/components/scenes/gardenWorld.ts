// The Moon Garden's world (v3 plan §2.1 and playbook D3, D4, D6, D7, D10; the Owner 11 Oct 09:29: "the fog and
// environment still need work"): a moon-blue dusk over a garden island. A gradient sky with a moon and stars, layered
// hills fading into the haze, water with a foam rim, a sandy path the plots sit on, grass, flowers, bushes and round
// moon-pear trees (some close to the lens for depth), lantern posts along the path and drifting fireflies. Everything
// here is fixed scenery: nothing depends on the table, a value or the answer, and the path has one length for every
// lesson (it runs into Mok's fog), so it never counts rows. Repeated props are instanced (plan §1.7); Low skips the halos.
import * as THREE from 'three';
import type { Stage } from './stage3d.ts';
import { plotSpot } from './gardenLayout.ts';
import { buildDusk, SKY_MID, FOG } from './dusk.ts';

export { SKY_TOP, SKY_MID, HORIZON, FOG } from './dusk.ts';
/** How far the path runs (in plot steps): past the last plot any lesson opens in view, then into the fog. */
const PATH_STEPS = 16;
/** Half the crop field's width across the plots' curve. */
const FIELD = 3.1;

/** A small seeded random (mulberry32): the same garden every visit, on every device. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** A soft round sprite (white, alpha falling off to the rim) for fog puffs, halos and fireflies. */
export function softTexture(size = 64, power = 2): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2);
    const i = (y * size + x) * 4; data[i] = data[i + 1] = data[i + 2] = 255; data[i + 3] = Math.max(0, 1 - d) ** power * 255;
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat); tex.needsUpdate = true; return tex;
}

/** How far from the path's centre line the crop field and its edge reach (the living world's grass stays outside). */
export const FIELD_CLEAR = FIELD + 1.8;

/** The nearest distance from (x, z) to the path's centre line (sampled), so props keep off it. */
export function pathDistance(x: number, z: number): number {
  let best = Infinity;
  for (let k = -3; k <= PATH_STEPS; k += 0.25) { const s = plotSpot(k); best = Math.min(best, Math.hypot(s.x - x, s.z - z)); }
  return best;
}

export interface GardenWorld { idle(dt: number): void; dispose(): void; /** The tier dropped to Low after the build: hide what Low leaves out. */ lower(): void;
  /** The finale after a saved pass: the lantern posts light up one by one along the path, nearest first. */ celebrate(): void }

/** A static, Y-up world exported at the lesson's existing coordinates, never fitted to the guest island. */
export interface GardenEnvironment { scene: THREE.Object3D; animations: readonly THREE.AnimationClip[] }
export const GARDEN_LANTERN_NAMES = Array.from({ length: 8 }, (_, index) => `garden-lantern-${String(index).padStart(2, '0')}`);

/** Clone only instance-owned state; the GLB cache retains geometry and textures for later mounts. */
function authoredGardenWorld(stage: Stage, asset: GardenEnvironment): GardenWorld {
  const required = ['garden-environment', 'garden-ground', ...GARDEN_LANTERN_NAMES];
  for (const name of required) if (!asset.scene.getObjectByName(name)) throw new Error(`garden-environment-missing:${name}`);
  asset.scene.updateMatrixWorld(true);
  const ground = new THREE.Box3().setFromObject(asset.scene.getObjectByName('garden-ground')!);
  if (ground.isEmpty() || ![...ground.min.toArray(), ...ground.max.toArray()].every(Number.isFinite)
    || ground.min.x > -4.7 || ground.max.x < 4.7 || ground.min.z > -27.2 || ground.max.z < 5.1) {
    throw new Error('garden-environment-ground-does-not-cover-lesson');
  }
  const group = asset.scene.clone(true), owned = new Set<THREE.Material>();
  group.traverse(node => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const copy = (material: THREE.Material) => { const made = material.clone(); owned.add(made); return made; };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(copy) : copy(mesh.material);
  });
  const lanterns = GARDEN_LANTERN_NAMES.map(name => {
    const node = group.getObjectByName(name)!;
    const materials: { material: THREE.MeshStandardMaterial; intensity: number }[] = [];
    node.traverse(child => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if ('emissiveIntensity' in material) materials.push({ material: material as THREE.MeshStandardMaterial, intensity: (material as THREE.MeshStandardMaterial).emissiveIntensity });
      }
    });
    return { node, scale: node.scale.clone(), materials };
  });
  const rich = group.getObjectByName('garden-rich');
  const lower = () => { if (rich) rich.visible = false; };
  if (stage.tier === 'low') lower();
  const beforeBackground = stage.scene.background, beforeFog = stage.scene.fog;
  stage.scene.background = new THREE.Color(SKY_MID); stage.scene.fog = new THREE.FogExp2(FOG, .042);
  const lights = new THREE.Group();
  lights.add(new THREE.HemisphereLight(0xbcc6f4, 0x4f5f44, 1.1));
  const sun = new THREE.DirectionalLight(0xffbf8f, 1.15); sun.position.set(-8, 6, -6); lights.add(sun);
  const moon = new THREE.DirectionalLight(0xa9bcff, .85); moon.position.set(7, 9, 5); lights.add(moon);
  stage.scene.add(group, lights);
  const mixer = new THREE.AnimationMixer(group), idle = asset.animations.find(clip => clip.name === 'garden-idle');
  if (idle) mixer.clipAction(idle).play();
  let disposed = false, celebration = 0;
  return {
    lower,
    idle(dt) { if (!disposed && idle) mixer.update(Math.max(0, dt)); },
    celebrate() {
      if (disposed) return;
      const generation = ++celebration, start = performance.now();
      stage.animate((_, now) => {
        if (disposed || generation !== celebration) return false;
        let running = false;
        lanterns.forEach(({ node, scale, materials }, index) => {
          const t = Math.min(1, Math.max(0, (now - start - index * 140) / 320));
          if (t < 1) running = true;
          node.scale.copy(scale).multiplyScalar(1 + .3 * t + .3 * Math.sin(t * Math.PI));
          for (const { material, intensity } of materials) material.emissiveIntensity = intensity + t * .6;
        });
        return running;
      });
    },
    dispose() {
      if (disposed) return;
      disposed = true; celebration++;
      mixer.stopAllAction(); mixer.uncacheRoot(group);
      stage.scene.remove(group, lights); owned.forEach(material => material.dispose());
      stage.scene.background = beforeBackground; stage.scene.fog = beforeFog;
    },
  };
}

/** The lantern posts' light, before the finale brightens it. */
const POST_LIGHT = 0xffc66b;

export function buildGardenWorld(stage: Stage, authored?: GardenEnvironment): GardenWorld {
  if (authored) return authoredGardenWorld(stage, authored);
  const { scene, toon } = stage;
  const low = stage.tier === 'low';
  // What Low leaves out (plan §1.7: Low ≤ 60 draw calls); built above Low, hidden if the probe or a step down lands on Low.
  const rich: THREE.Object3D[] = [];
  const rand = seeded(20261011);
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(made: T) => { owned.push(made); return made; };
  const group = new THREE.Group(); scene.add(group);
  const dummy = new THREE.Object3D();
  const soft = own(softTexture());

  // The shared dusk (dusk.ts): sky, moon, stars, light, water and far hills, the same on every island.
  buildDusk({ stage, group, own, rand, low, rich, soft, dummy });
  const island = new THREE.Mesh(own(new THREE.CylinderGeometry(1, 1.06, 0.6, 48)), toon(0x7db56c));
  island.position.set(0, -0.3, -9); island.scale.set(10, 1, 19); group.add(island);
  const foam = new THREE.Mesh(own(new THREE.RingGeometry(1.06, 1.13, 48)), own(new THREE.MeshBasicMaterial({ color: 0xdfe8f5 })));
  foam.rotation.x = -Math.PI / 2; foam.position.set(0, -0.3, -9); foam.scale.set(10, 19, 1); group.add(foam);

  // Scatter: keep off the path, inside the island's oval.
  const spot = (minPath: number, near = false): [number, number] => {
    for (let tries = 0; tries < 40; tries++) {
      const x = (rand() - 0.5) * (near ? 9 : 17), z = near ? 1.2 + rand() * 2.6 : -9 + (rand() - 0.5) * 34;
      if (((x / 9.4) ** 2 + ((z + 9) / 18) ** 2) > 1) continue;
      if (pathDistance(x, z) >= minPath) return [x, z];
    }
    return [9, -9];
  };
  const scatter = (geo: THREE.BufferGeometry, mat: THREE.Material, count: number, place: (i: number) => { x: number; z: number; y?: number; s: number; color?: number }) => {
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    for (let i = 0; i < count; i++) {
      const p = place(i); dummy.position.set(p.x, p.y ?? 0, p.z); dummy.scale.setScalar(p.s); dummy.rotation.set(0, rand() * Math.PI * 2, 0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      if (p.color !== undefined) mesh.setColorAt(i, new THREE.Color(p.color));
    }
    group.add(mesh); return mesh;
  };
  // The crop field (the Owner 12:45: "more of crop field than the road"): a strip of tilled soil along the plots' curve,
  // from just behind the camera into Mok's fog, with crop rows on raised ridges either side of the plots (leafy greens
  // nearer, golden wheat further out) and a low wooden fence along its edges. It has one length for every lesson.
  const ribbon = (half: number, y: number, color: number) => {
    const at: number[] = []; const index: number[] = []; const steps = (PATH_STEPS + 3) * 4;
    for (let i = 0; i <= steps; i++) {
      const k = -3 + i / 4; const s = plotSpot(k); const nx = Math.cos(s.heading), nz = Math.sin(s.heading);
      at.push(s.x - nx * half, y, s.z - nz * half, s.x + nx * half, y, s.z + nz * half);
      if (i > 0) { const a = (i - 1) * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = own(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); geo.setIndex(index); geo.computeVertexNormals();
    group.add(new THREE.Mesh(geo, toon(color)));
  };
  // Light tilled soil, so the dark plots, the ridges and the stakes read against it.
  ribbon(FIELD, 0.01, 0xa8875e);
  // Each row follows the curve at a fixed offset: ridge segments, and a crop every other step.
  // Rows from just beside the plots (clear of Tumtum's spot) to the edge, so the field is crops with a narrow working strip.
  const rows = (low ? [1.6, 2.3, 2.9] : [1.6, 2.0, 2.4, 2.8]).flatMap(o => [o, -o]);
  const ridgeAt: { x: number; z: number; len: number; turn: number }[] = []; const leafAt: [number, number][] = []; const stalkAt: [number, number][] = [];
  for (const offset of rows) {
    let prev: [number, number] | null = null;
    for (let k = -2.5, n = 0; k <= PATH_STEPS; k += 0.3, n++) {
      const s = plotSpot(k); const x = s.x + Math.cos(s.heading) * offset, z = s.z + Math.sin(s.heading) * offset;
      if (prev) ridgeAt.push({ x: (x + prev[0]) / 2, z: (z + prev[1]) / 2, len: Math.hypot(x - prev[0], z - prev[1]), turn: Math.atan2(x - prev[0], z - prev[1]) });
      prev = [x, z];
      if (n % 2) (Math.abs(offset) < 2.1 ? leafAt : stalkAt).push([x, z]);
    }
  }
  const ridges = new THREE.InstancedMesh(own(new THREE.BoxGeometry(0.34, 0.08, 1)), toon(0x82603f), ridgeAt.length);
  ridgeAt.forEach(({ x, z, len, turn }, i) => { dummy.position.set(x, 0.04, z); dummy.rotation.set(0, turn, 0); dummy.scale.set(1, 1, len + 0.02); dummy.updateMatrix(); ridges.setMatrixAt(i, dummy.matrix); });
  group.add(ridges);
  const leafy = [0x6fb05c, 0x84c46a, 0x5c9c52];
  scatter(own(new THREE.IcosahedronGeometry(0.15, 1)), toon(0xffffff), leafAt.length, i => ({ x: leafAt[i]![0], z: leafAt[i]![1], y: 0.14, s: 0.85 + rand() * 0.3, color: leafy[i % 3] }));
  scatter(own(new THREE.CapsuleGeometry(0.05, 0.22, 3, 6)), toon(0xe2c26a), stalkAt.length, i => ({ x: stalkAt[i]![0] + (rand() - 0.5) * 0.06, z: stalkAt[i]![1], y: 0.24, s: 0.85 + rand() * 0.3 }));
  // No fence: a fenced lane read as a road (review of the Owner's 12:45 crop field).

  // Grass tufts in three greens, flowers in moon colours.
  const greens = [0x6caa62, 0x82bd6e, 0x5d9b5a];
  const grass = scatter(own(new THREE.ConeGeometry(0.06, 0.22, 3)), toon(0xffffff), low ? 260 : 520, () => { const [x, z] = spot(FIELD + 0.4); return { x, z, y: 0.08, s: 0.7 + rand() * 0.6, color: greens[Math.floor(rand() * 3)] }; });
  const blooms = [0xf6b6c8, 0xfff1a8, 0xffffff, 0xc9b6f6];
  if (!low) rich.push(scatter(own(new THREE.IcosahedronGeometry(0.07, 0)), toon(0xffffff), 110, () => { const [x, z] = spot(FIELD + 0.4); return { x, z, y: 0.09, s: 0.8 + rand() * 0.6, color: blooms[Math.floor(rand() * 4)] }; }));
  // Bushes along the island, two of them close to the lens on each side (near-miss foreground, D5/D6).
  const bushGeo = own(new THREE.IcosahedronGeometry(0.6, 1));
  scatter(bushGeo, toon(0x62a35a), 16, i => { const [x, z] = i < 4 ? [(i % 2 ? 1 : -1) * (3.4 + rand() * 0.8), 1.6 + rand() * 1.4] : spot(FIELD + 0.9); return { x, z, y: 0.15, s: i < 4 ? 1.3 + rand() * 0.4 : 0.6 + rand() * 0.7 }; });
  // Round moon-pear trees: a trunk and a two-tone crown, framing the path left and right, smaller far away.
  const trees = [[-5.2, -2.4, 1.1], [5.4, -4, 1.2], [-5.8, -8.5, 1.3], [5.4, -11.5, 1.2], [-4.9, -15.5, 1.3], [4.5, -19, 1.1], [-7.4, 1.4, 1.2]] as const;
  scatter(own(new THREE.CylinderGeometry(0.1, 0.14, 1.3, 6)), toon(0x6b4a2f), trees.length, i => ({ x: trees[i]![0], z: trees[i]![1], y: 0.6 * trees[i]![2], s: trees[i]![2] }));
  scatter(own(new THREE.IcosahedronGeometry(0.85, 1)), toon(0x6fb06a), trees.length, i => ({ x: trees[i]![0], z: trees[i]![1], y: 1.75 * trees[i]![2], s: trees[i]![2] }));
  if (!low) rich.push(scatter(own(new THREE.IcosahedronGeometry(0.5, 1)), toon(0xa3d67f), trees.length, i => ({ x: trees[i]![0] + 0.25, z: trees[i]![1] + 0.2, y: 2.25 * trees[i]![2], s: trees[i]![2] })));
  // Near reeds at the water's edge.
  scatter(own(new THREE.ConeGeometry(0.05, 1, 5)), toon(0x5f8f4e), 26, i => { const side = i % 2 ? 1 : -1; return { x: side * (5.2 + rand() * 1.6), z: 2.6 - rand() * 2, y: 0.25, s: 0.8 + rand() * 0.5 }; });

  // Lantern posts along the field's edge (D4: a rhythm as the camera moves), each lantern glowing; a halo on High/Medium.
  const posts: [number, number][] = [];
  for (let k = 0.5; k < PATH_STEPS; k += 2) { const s = plotSpot(k); const side = Math.round(k) % 4 === 0 ? 1 : -1; posts.push([s.x + Math.cos(s.heading) * (FIELD + 0.45) * side, s.z + Math.sin(s.heading) * (FIELD + 0.45) * side]); }
  scatter(own(new THREE.CylinderGeometry(0.035, 0.045, 1.1, 6)), toon(0x5b4026), posts.length, i => ({ x: posts[i]![0], z: posts[i]![1], y: 0.55, s: 1 }));
  const postLights = scatter(own(new THREE.SphereGeometry(0.11, 10, 8)), own(new THREE.MeshBasicMaterial({ color: 0xffffff })), posts.length, i => ({ x: posts[i]![0], z: posts[i]![1], y: 1.16, s: 1, color: POST_LIGHT }));
  if (!low) {
    const halo = new Float32Array(posts.length * 3); posts.forEach(([x, z], i) => halo.set([x, 1.16, z], i * 3));
    const haloGeo = own(new THREE.BufferGeometry()); haloGeo.setAttribute('position', new THREE.BufferAttribute(halo, 3));
    const halos = new THREE.Points(haloGeo, own(new THREE.PointsMaterial({ map: soft, color: 0xffb656, size: 0.75, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })));
    group.add(halos); rich.push(halos);
  }

  // Fireflies: a few soft lights drifting over the grass (life between beats; they rest with the stage's idle).
  const flyCount = low ? 14 : 30; const flies = new Float32Array(flyCount * 3); const home: number[] = [];
  for (let i = 0; i < flyCount; i++) { const [x, z] = spot(0.6); home.push(x, 0.5 + rand() * 1.2, z, rand() * 6); flies.set([x, home[i * 4 + 1]!, z], i * 3); }
  const flyGeo = own(new THREE.BufferGeometry()); const flyPos = new THREE.BufferAttribute(flies, 3); flyGeo.setAttribute('position', flyPos);
  group.add(new THREE.Points(flyGeo, own(new THREE.PointsMaterial({ map: soft, color: 0xfff0a0, size: 0.22, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))));
  let clock = 0;

  let celebration = 0;
  return {
    celebrate() {
      const gen = ++celebration; const start = performance.now(); const dim = new THREE.Color(POST_LIGHT), bright = new THREE.Color(0xfff6d8); const lit = new THREE.Color();
      stage.animate((_, now) => {
        if (gen !== celebration) return false;
        let running = false;
        posts.forEach(([x, z], i) => {
          const t = Math.min(1, Math.max(0, (now - start - i * 140) / 320)); if (t < 1) running = true;
          // A pop up to 1.6x that settles at 1.3x, and the warm light turning bright: it stays lit.
          const s = 1 + 0.3 * t + 0.3 * Math.sin(t * Math.PI);
          dummy.position.set(x, 1.16, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); postLights.setMatrixAt(i, dummy.matrix);
          postLights.setColorAt(i, lit.copy(dim).lerp(bright, t));
        });
        postLights.instanceMatrix.needsUpdate = true; if (postLights.instanceColor) postLights.instanceColor.needsUpdate = true;
        return running;
      });
    },
    lower() { for (const each of rich) each.visible = false; grass.count = Math.min(grass.count, 260); flyGeo.setDrawRange(0, 14); },
    idle(dt) {
      clock += dt;
      for (let i = 0; i < flyCount; i++) {
        const t = clock * 0.35 + home[i * 4 + 3]!;
        flies[i * 3] = home[i * 4]! + Math.sin(t) * 0.5; flies[i * 3 + 1] = home[i * 4 + 1]! + Math.sin(t * 1.7) * 0.18; flies[i * 3 + 2] = home[i * 4 + 2]! + Math.cos(t * 0.8) * 0.5;
      }
      flyPos.needsUpdate = true;
    },
    dispose() { scene.remove(group); owned.forEach(each => each.dispose()); },
  };
}

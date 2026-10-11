// The Moon Garden's world (v3 plan §2.1 and playbook D3, D4, D6, D7, D10; the Owner 11 Oct 09:29: "the fog and
// environment still need work"): a moon-blue dusk over a garden island. A gradient sky with a moon and stars, layered
// hills fading into the haze, water with a foam rim, a sandy path the plots sit on, grass, flowers, bushes and round
// moon-pear trees (some close to the lens for depth), lantern posts along the path and drifting fireflies. Everything
// here is fixed scenery: nothing depends on the table, a value or the answer, and the path has one length for every
// lesson (it runs into Mok's fog), so it never counts rows. Repeated props are instanced (plan §1.7); Low skips the halos.
import * as THREE from 'three';
import type { Stage } from './stage3d.ts';
import { plotSpot } from './gardenLayout.ts';

/** The dusk palette (D7: the garden is moon-blue). The fog colour is the horizon's, so far things melt into the sky. */
export const SKY_TOP = 0x27386b, SKY_MID = 0x6f7fb8, HORIZON = 0xe9c3b4, FOG = 0xb7b6d6;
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

/** The nearest distance from (x, z) to the path's centre line (sampled), so props keep off it. */
function pathDistance(x: number, z: number): number {
  let best = Infinity;
  for (let k = -3; k <= PATH_STEPS; k += 0.25) { const s = plotSpot(k); best = Math.min(best, Math.hypot(s.x - x, s.z - z)); }
  return best;
}

export interface GardenWorld { idle(dt: number): void; dispose(): void; /** The tier dropped to Low after the build: hide what Low leaves out. */ lower(): void;
  /** The finale after a saved pass: the lantern posts light up one by one along the path, nearest first. */ celebrate(): void }

/** The lantern posts' light, before the finale brightens it. */
const POST_LIGHT = 0xffc66b;

export function buildGardenWorld(stage: Stage): GardenWorld {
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

  // Sky: a gradient dome (deep moon-blue overhead, dusk glow at the horizon), a moon with a halo, and stars.
  scene.background = new THREE.Color(SKY_MID);
  scene.fog = new THREE.FogExp2(FOG, 0.042);
  const sky = new THREE.Mesh(own(new THREE.SphereGeometry(100, 24, 12)), own(new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(SKY_TOP) }, mid: { value: new THREE.Color(SKY_MID) }, low: { value: new THREE.Color(HORIZON) } },
    vertexShader: 'varying float h; void main() { h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying float h; void main() { vec3 c = h > 0.18 ? mix(mid, top, smoothstep(0.18, 0.75, h)) : mix(low, mid, smoothstep(-0.02, 0.18, h)); gl_FragColor = vec4(c, 1.0); }',
  })));
  sky.renderOrder = -10; group.add(sky);
  const glowMat = (color: number, opacity: number) => own(new THREE.SpriteMaterial({ map: soft, color, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  // A crescent (a plain disc read as an unexplained white plane, the Owner 10:03), drawn once on a small canvas.
  const crescent = (() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128; const g = canvas.getContext('2d'); if (!g) return null;
    g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(88, 50, 50, 0, Math.PI * 2); g.fill();
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; return own(tex);
  })();
  const moon = new THREE.Mesh(own(new THREE.PlaneGeometry(6.4, 6.4)), own(new THREE.MeshBasicMaterial({ color: 0xffffff, map: crescent, transparent: true, depthWrite: false, fog: false })));
  moon.position.set(16, 13, -58); moon.lookAt(0, 0, 0); group.add(moon);
  // Low (≤ 60 draw calls, plan §1.7) keeps the moon but not its halo, the stars, the flowers or the trees' top crowns.
  if (!low) { const moonHalo = new THREE.Sprite(glowMat(0xffe9b8, 0.55)); moonHalo.position.copy(moon.position); moonHalo.scale.setScalar(14); group.add(moonHalo); rich.push(moonHalo); }
  const starCount = low ? 60 : 140; const stars = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const yaw = rand() * Math.PI * 2, pitch = 0.32 + rand() * 1.1;
    stars.set([Math.cos(yaw) * Math.cos(pitch) * 90, Math.sin(pitch) * 90, Math.sin(yaw) * Math.cos(pitch) * 90], i * 3);
  }
  const starGeo = own(new THREE.BufferGeometry()); starGeo.setAttribute('position', new THREE.BufferAttribute(stars, 3));
  if (!low) { const starPoints = new THREE.Points(starGeo, own(new THREE.PointsMaterial({ map: soft, color: 0xffffff, size: 0.9, transparent: true, depthWrite: false, fog: false }))); group.add(starPoints); rich.push(starPoints); }

  // Light: a warm low sun behind the hills on the left, the moon's cool light from the right, a blue sky dome.
  scene.add(new THREE.HemisphereLight(0xbcc6f4, 0x4f5f44, 1.1));
  const sun = new THREE.DirectionalLight(0xffbf8f, 1.15); sun.position.set(-8, 6, -6); scene.add(sun);
  const moonLight = new THREE.DirectionalLight(0xa9bcff, 0.85); moonLight.position.set(7, 9, 5); scene.add(moonLight);

  // Water around the island with a pale foam rim, and far hills in two layers of haze (D3, D6).
  const water = new THREE.Mesh(own(new THREE.CircleGeometry(90, 48)), toon(0x5a76a8)); water.rotation.x = -Math.PI / 2; water.position.y = -0.32; group.add(water);
  const island = new THREE.Mesh(own(new THREE.CylinderGeometry(1, 1.06, 0.6, 48)), toon(0x7db56c));
  island.position.set(0, -0.3, -9); island.scale.set(10, 1, 19); group.add(island);
  const foam = new THREE.Mesh(own(new THREE.RingGeometry(1.06, 1.13, 48)), own(new THREE.MeshBasicMaterial({ color: 0xdfe8f5 })));
  foam.rotation.x = -Math.PI / 2; foam.position.set(0, -0.3, -9); foam.scale.set(10, 19, 1); group.add(foam);
  const hillGeo = own(new THREE.ConeGeometry(1, 1, 7));
  const hills = (count: number, ring: number, height: number, color: number) => {
    const mesh = new THREE.InstancedMesh(hillGeo, toon(color), count);
    for (let i = 0; i < count; i++) {
      const yaw = -Math.PI * 0.95 + (i / (count - 1)) * Math.PI * 0.9 + (rand() - 0.5) * 0.12;
      const r = height * (0.7 + rand() * 0.6);
      dummy.position.set(Math.cos(yaw) * ring, r / 2 - 0.4, Math.sin(yaw) * ring - 10); dummy.scale.set(r * 1.4, r, r * 1.4); dummy.rotation.set(0, rand() * 3, 0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    }
    group.add(mesh);
  };
  hills(9, 34, 9, 0x6b78a8); hills(11, 52, 14, 0x5d6898);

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

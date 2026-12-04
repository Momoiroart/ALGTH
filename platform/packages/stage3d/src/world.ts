// The living world (the Owner 13 Oct: "it look empty in bg just blue and prob are little. make it more lively ... for all 3d
// Field in this site ... i need free look to be more freedom and more detail on all island"): what lies around an island so
// it never floats in an empty sky. Far islands across a sea, clouds drifting, a sun, birds circling, and grass, flowers and
// pebbles on the island's own ground; plus the free look, a drag that turns the view and springs back.
// Every kind is one instanced or merged mesh (one draw). Low keeps the far islands, the sea, the clouds and the sun (≤ 4
// draws); Medium adds birds, grass and pebbles; High adds flowers and the sea's sparkle. Reduced motion: nothing drifts.
// Placed from the camera's own view (heights follow the eye), so each island's frame gets its share whatever its rig.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Tier } from './quality.ts';

export interface WorldOptions {
  /** The island's middle (on its ground) and its radius: far islands and clouds stay outside it. */
  centre: THREE.Vector3; radius: number; tier: Tier; camera: THREE.Camera;
  /** A sea disc at this height for an island with no water of its own. */
  sea?: number;
  /** The sea disc's colour (a CSS hex the page resolved from its tokens); default the world's own blue. */
  seaColor?: string;
  /** Where the sun sits: across the view (-1 left .. 1 right) and degrees above the horizon. Default: a little right, low. */
  sunAt?: readonly [number, number];
  /** The sun starts hidden (the garden shows it when Mok's fog lifts: revealSun). */
  sunHidden?: boolean;
  /** Grass, flowers and pebbles grow on these meshes (dropped from above), never where keepClear says. */
  ground?: readonly THREE.Object3D[]; keepClear?: (x: number, z: number) => boolean;
  /** Each island's own scatter, the same every visit. */
  seed?: number;
  /** Reduced motion: everything stands still. */
  still?: boolean;
  /** A map seen from above (the module selector): clouds and birds float low over the sea, no sun, the far islands closer. */
  overhead?: boolean;
  /** false: no islets (the sea chart draws its own still islets in the page, inside its frame). Default true. */
  islets?: boolean;
  /** false: no clouds (the sea chart: from above they stood cut at its frame, over its letters). Default true. */
  clouds?: boolean;
}
export interface LivingWorld {
  group: THREE.Group;
  /** Drift (clouds, birds, sparkle); call from the scene's idle or frame tick. */
  tick(dt: number): void;
  /** The sun rising out of the haze: 0 hidden, 1 shown. */
  revealSun(t: number): void;
  dispose(): void;
}

/** mulberry32: the same world every visit, on every device. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Paints every vertex of a geometry one colour (merged meshes keep their parts' colours in one draw). */
function painted(geometry: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const g = geometry.index ? geometry.toNonIndexed() : geometry; const c = new THREE.Color(color); const count = g.attributes.position!.count;
  const data = new Float32Array(count * 3); for (let i = 0; i < count; i++) c.toArray(data, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(data, 3)); g.deleteAttribute('uv'); return g;
}
const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = sx, sz = sx) => g.scale(sx, sy, sz).translate(x, y, z);

const GRASS = 0x8cc46e, GRASS_DARK = 0x6a9f58, SAND = 0xf0dcae, ROCK = 0xb9ad9c, TRUNK = 0x8a6040, LEAVES = 0x6cbf74, CLOUD = 0xffffff, SEA = 0x63c3d6;
const PETALS = [0xffd166, 0xff9ebb, 0xffffff, 0xb79cff] as const;

export function livingWorld(options: WorldOptions): LivingWorld {
  const { centre, radius, tier, camera, still = false, overhead = false } = options;
  const rand = seeded(options.seed ?? 7);
  const group = new THREE.Group(); group.name = 'living-world';
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(made: T) => { owned.push(made); return made; };
  // Lambert with vertex colours: the cel look turns it into its toon (stylizeScene), the plain look lights it softly.
  const lit = own(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const medium = tier !== 'low', high = tier === 'high';
  camera.updateMatrixWorld();
  const eye = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
  const facing = new THREE.Vector3(); camera.getWorldDirection(facing); facing.y = 0; facing.normalize();
  const heading = Math.atan2(facing.x, -facing.z);
  /** Overhead: a random point of the sea the camera sees (off keepClear), or null. */
  const seaPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(options.sea ?? 0)); const viewRay = new THREE.Raycaster();
  const inView = (reach = 0.95): THREE.Vector3 | null => {
    for (let tries = 0; tries < 40; tries++) {
      viewRay.setFromCamera(new THREE.Vector2((rand() * 2 - 1) * reach, (rand() * 2 - 1) * reach), camera);
      const hit = viewRay.ray.intersectPlane(seaPlane, new THREE.Vector3()); if (hit && !options.keepClear?.(hit.x, hit.z)) return hit;
    }
    return null;
  };
  /** A height `distance` away from the eye that sits `degrees` above the eye line. */
  const above = (distance: number, degrees: number) => eye.y + distance * Math.tan(THREE.MathUtils.degToRad(degrees));

  // The sea: one wide disc under the island, its far edge lost in the fog.
  if (options.sea !== undefined) {
    const sea = new THREE.Mesh(own(painted(new THREE.CircleGeometry(160, 48).rotateX(-Math.PI / 2), options.seaColor ? new THREE.Color(options.seaColor).getHex() : SEA)), lit);
    sea.position.set(centre.x, options.sea, centre.z); group.add(sea);
  }

  // Far islands: a ring of green hills on sand rims, some with a tree or two, all one merged mesh. Most sit in the half the
  // camera looks toward, so the horizon is never bare.
  const isles: THREE.BufferGeometry[] = [];
  const count = options.islets === false ? 0 : medium ? 9 : 6;
  for (let i = 0; i < count; i++) {
    const turn = heading + (i / count - 0.5) * Math.PI * 1.5 + (rand() - 0.5) * 0.25; const far = radius * 2.4 + rand() * radius * 2.2;
    // Overhead the islets sit in the sea the map shows, between the lesson islands.
    // Overhead (the sea chart, Part 2 fix pass 7) an islet stands well inside the view, its whole rim clear of the chart's
    // margins (grid letters, compass, edges), and stays small beside the course islands.
    const size = overhead ? 0.4 + rand() * 0.35 : 2.5 + rand() * 4.5;
    const spot = overhead ? (() => { for (let k = 0; k < 12; k++) { const hit = inView(0.6); if (!hit) continue;
      const rimFits = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dz]) => { const p = new THREE.Vector3(hit.x + dx! * size * 1.6, 0, hit.z + dz! * size * 1.6).project(camera); return Math.abs(p.x) <= 0.8 && Math.abs(p.y) <= 0.76; });
      if (rimFits) return hit; } return null; })() : null;
    if (overhead && !spot) continue;
    const x = spot ? spot.x : centre.x + Math.sin(turn) * far, z = spot ? spot.z : centre.z - Math.cos(turn) * far; const height = size * (0.35 + rand() * 0.4); const base = options.sea ?? 0;
    isles.push(painted(at(new THREE.CylinderGeometry(size * 1.08, size * 1.18, 0.5, 18), x, base + 0.05, z), SAND));
    // Overhead (the sea chart, Part 2 fix pass 9) an islet is a low sand bar: a green dome with trees read as another course.
    if (overhead) { isles.push(painted(at(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), x, base + 0.15, z, size, size * 0.12, size * (0.7 + rand() * 0.3)), SAND)); continue; }
    isles.push(painted(at(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), x, base + 0.25, z, size, height, size * (0.75 + rand() * 0.3)), rand() < 0.5 ? GRASS : GRASS_DARK));
    // Trees stand on the dome's surface (its height where they stand), a few per island.
    for (let t = 1 + Math.floor(rand() * 3); t > 0; t--) {
      const u = (rand() - 0.5) * 1.1, v = (rand() - 0.5) * 0.9; const tx = x + u * size, tz = z + v * size;
      const ty = base + 0.25 + height * Math.sqrt(Math.max(0, 1 - u * u - v * v)) - 0.1; const s = size / 5;
      isles.push(painted(at(new THREE.CylinderGeometry(0.1, 0.16, 1.2, 6), tx, ty + 0.6 * s, tz, s), TRUNK));
      isles.push(painted(at(new THREE.IcosahedronGeometry(0.8, 1), tx, ty + 1.55 * s, tz, s, s * 1.1, s), LEAVES));
    }
  }
  // No islet fits the view (a tiny or odd camera): the world simply has none, it never fails.
  const isleGeometry = isles.length ? own(mergeGeometries(isles)!) : null; isles.forEach(each => each.dispose());
  if (isleGeometry) { const isleMesh = new THREE.Mesh(isleGeometry, lit); isleMesh.name = 'world-isles'; group.add(isleMesh); }

  // Clouds: puffs of a few balls each, instanced, drifting slowly sideways and wrapping round.
  const puff = own(mergeGeometries([0, 1, 2, 3, 4].map(k => painted(at(new THREE.IcosahedronGeometry(1, 2), (k - 2) * 1.1, k % 2 ? 0.35 : 0, (k % 3) * 0.3, k === 2 ? 1.5 : 1.05), CLOUD)))!);
  const cloudMat = own(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xc9cedb, fog: false }));
  const cloudCount = options.clouds === false ? 0 : overhead ? (medium ? 5 : 3) : medium ? 10 : 6;
  const clouds = new THREE.InstancedMesh(puff, cloudMat, cloudCount); clouds.name = 'world-clouds'; group.add(clouds);
  const cloudAt = Array.from({ length: cloudCount }, (_, i) => overhead ? (() => { const spot = inView() ?? centre; return { turn: Math.atan2(spot.x - centre.x, centre.z - spot.z), far: Math.hypot(spot.x - centre.x, spot.z - centre.z), lift: rand() * 2, size: 0.16 + rand() * 0.12 }; })() : ({
    turn: heading + (i / cloudCount - 0.5) * Math.PI * 1.3 + (rand() - 0.5) * 0.2, far: radius * 4.5 + rand() * radius * 3, lift: 1.5 + rand() * 7, size: 2.2 + rand() * 2.2,
  }));
  const slot = new THREE.Object3D();
  const placeClouds = (drift: number) => cloudAt.forEach((each, i) => {
    // Overhead a cloud only sways where it was put (a drift would carry it over the islands it was kept off).
    const turn = overhead ? each.turn + Math.sin(drift * 0.15 + i) * 0.2 / Math.max(1, each.far) : each.turn + drift * (0.6 + (i % 3) * 0.2) / each.far;
    slot.position.set(centre.x + Math.sin(turn) * each.far, overhead ? 0.9 + each.lift * 0.3 : above(each.far, each.lift), centre.z - Math.cos(turn) * each.far);
    slot.rotation.set(0, -turn, 0); slot.scale.set(each.size, each.size * 0.7, each.size * 0.8); slot.updateMatrix(); clouds.setMatrixAt(i, slot.matrix);
  });
  placeClouds(0);

  // The sun: a warm disc with a soft glow, far behind the island where the play view shows it; never fogged or tone-mapped.
  const sunTexture = (() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128; const g = canvas.getContext('2d'); if (!g) return null;
    const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, 'rgba(255,250,228,1)'); glow.addColorStop(0.26, 'rgba(255,244,205,1)'); glow.addColorStop(0.32, 'rgba(255,214,150,0.55)'); glow.addColorStop(1, 'rgba(255,190,120,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
  })();
  const sunMat = own(new THREE.SpriteMaterial({ map: sunTexture ? own(sunTexture) : null, color: 0xffffff, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  const sun = new THREE.Sprite(sunMat); sun.renderOrder = -1;
  // Placed from the camera's heading when it first shows (a garden's finale view is not its build-time view).
  const [sunAcross, sunUp] = options.sunAt ?? [0.35, 3];
  const sunHome = new THREE.Vector3(), sunLow = new THREE.Vector3(); let sunPlaced = false;
  const placeSun = () => {
    camera.updateMatrixWorld(); const from = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
    const look = new THREE.Vector3(); camera.getWorldDirection(look); const turn = Math.atan2(look.x, -look.z) + sunAcross * 0.45;
    const lift = THREE.MathUtils.degToRad(sunUp);
    sunHome.set(Math.sin(turn) * Math.cos(lift), Math.sin(lift), -Math.cos(turn) * Math.cos(lift)).multiplyScalar(85).add(from);
    sunLow.copy(sunHome); sunLow.y = from.y - 8; sunPlaced = true;
  };
  sun.scale.setScalar(14); if (!overhead) group.add(sun);
  const revealSun = (t: number) => {
    if (t <= 0) sunPlaced = false; else if (!sunPlaced) placeSun();
    const e = 1 - (1 - Math.min(1, Math.max(0, t))) ** 3; sun.position.lerpVectors(sunLow, sunHome, e); sunMat.opacity = e; sun.visible = e > 0.01;
  };
  revealSun(options.sunHidden ? 0 : 1);

  // Birds: little V shapes circling over the far side, wings flapping (one instanced mesh).
  const birdCount = medium ? 7 : 0;
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.5, 0.18, -0.1, -0.12, 0, 0.12, 0, 0, 0, 0.12, 0, 0.12, 0.5, 0.18, -0.1], 3)); wing.computeVertexNormals();
  const birdMat = own(new THREE.MeshBasicMaterial({ color: overhead ? 0xffffff : 0x3b3550, side: THREE.DoubleSide }));
  const birds = birdCount ? new THREE.InstancedMesh(own(wing), birdMat, birdCount) : null; if (birds) group.add(birds);
  const birdRing = radius * (overhead ? 0.55 : 1.6), birdCentre = overhead ? centre.clone() : new THREE.Vector3(centre.x + facing.x * radius * 1.4, 0, centre.z + facing.z * radius * 1.4);
  const placeBirds = (time: number) => {
    if (!birds) return;
    for (let i = 0; i < birdCount; i++) {
      const turn = time * 0.12 + i * 0.35 + (i % 2) * 0.12; const ring = birdRing * (0.85 + (i % 3) * 0.1);
      slot.position.set(birdCentre.x + Math.sin(turn) * ring, (overhead ? 2.6 + (i % 3) * 0.3 : above(eye.distanceTo(birdCentre), 1.5 + (i % 3) * 0.8)) + Math.sin(time * 0.7 + i) * 0.3, birdCentre.z - Math.cos(turn) * ring * 0.5);
      slot.rotation.set(0, -turn + Math.PI / 2, 0); const flap = still ? 1 : 0.55 + 0.45 * Math.sin(time * 7 + i * 1.7);
      const bird = overhead ? 0.45 : 0.9; slot.scale.set(bird, (flap * 0.9 + 0.1) * bird, bird); slot.updateMatrix(); birds.setMatrixAt(i, slot.matrix);
    }
    birds.instanceMatrix.needsUpdate = true;
  };
  placeBirds(0);

  // Grass tufts, pebbles and flowers dropped onto the island's ground (only where it is flat, and off the play area).
  const spots: THREE.Vector3[] = [];
  if (medium && options.ground?.length) {
    const ray = new THREE.Raycaster(); const down = new THREE.Vector3(0, -1, 0); const from = new THREE.Vector3();
    options.ground.forEach(each => each.updateMatrixWorld(true));
    for (let tries = 0; tries < 900 && spots.length < 160; tries++) {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * radius * 1.3; const x = centre.x + Math.cos(a) * r, z = centre.z + Math.sin(a) * r;
      if (options.keepClear?.(x, z)) continue;
      ray.set(from.set(x, centre.y + 30, z), down); const hit = ray.intersectObjects(options.ground as THREE.Object3D[], true)[0];
      if (!hit?.face || hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y < 0.85) continue;
      spots.push(hit.point);
    }
  }
  const scatter = (geometry: THREE.BufferGeometry, material: THREE.Material, picks: THREE.Vector3[], size: () => number) => {
    if (!picks.length) return;
    const mesh = new THREE.InstancedMesh(own(geometry), material, picks.length);
    picks.forEach((p, i) => { const s = size(); slot.position.copy(p); slot.rotation.set(0, rand() * Math.PI * 2, 0); slot.scale.setScalar(s); slot.updateMatrix(); mesh.setMatrixAt(i, slot.matrix); });
    group.add(mesh);
  };
  const tuft = mergeGeometries([0, 1, 2, 3, 4].map(k => painted(new THREE.ConeGeometry(0.035, 0.16 + (k % 3) * 0.04, 3).translate(0, 0.08, 0).rotateZ((k - 2) * 0.28).rotateY(k * 1.3).translate(Math.cos(k * 1.3) * 0.04, 0, Math.sin(k * 1.3) * 0.04), k % 2 ? GRASS : GRASS_DARK)))!;
  scatter(tuft, lit, spots.filter((_, i) => i % 4 !== 3), () => 0.8 + rand() * 0.7);
  scatter(painted(new THREE.DodecahedronGeometry(0.12, 0).scale(1, 0.6, 1), ROCK), lit, spots.filter((_, i) => i % 8 === 3), () => 0.7 + rand() * 1.2);
  if (high) {
    const flowerParts = PETALS.map(color => mergeGeometries([
      painted(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 4).translate(0, 0.13, 0), GRASS_DARK),
      ...[0, 1, 2, 3, 4].map(k => painted(new THREE.SphereGeometry(0.045, 6, 4).translate(Math.cos(k * 1.257) * 0.05, 0.27, Math.sin(k * 1.257) * 0.05), color)),
      painted(new THREE.SphereGeometry(0.03, 6, 4).translate(0, 0.28, 0), 0xffb703),
    ])!);
    const flower = mergeGeometries(flowerParts.map((each, k) => each.clone().translate((k - 1.5) * 0.14, 0, (k % 2) * 0.12)))!; flowerParts.forEach(each => each.dispose());
    scatter(flower, lit, spots.filter((_, i) => i % 4 === 3), () => 0.9 + rand() * 0.5);
  }

  // The sea's sparkle: small flat glints near the island that twinkle.
  const glintCount = high && options.sea !== undefined ? 36 : 0;
  const glintMat = own(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
  const glints = glintCount ? new THREE.InstancedMesh(own(new THREE.PlaneGeometry(0.5, 0.08).rotateX(-Math.PI / 2)), glintMat, glintCount) : null; if (glints) group.add(glints);
  const glintAt = Array.from({ length: glintCount }, () => { const spot = overhead ? inView() : null; if (spot) return { x: spot.x, z: spot.z, phase: rand() * 6 }; const a = heading - Math.PI / 2 + (rand() - 0.5) * Math.PI * 1.4; const r = radius * (1.15 + rand() * 1.4); return { x: centre.x + Math.sin(a) * r, z: centre.z - Math.cos(a) * r, phase: rand() * 6 }; });
  const placeGlints = (time: number) => {
    if (!glints) return;
    glintAt.forEach((each, i) => { const s = still ? 1 : Math.max(0, Math.sin(time * 1.6 + each.phase)); slot.position.set(each.x, (options.sea ?? 0) + 0.02, each.z); slot.rotation.set(0, each.phase, 0); slot.scale.set(s, 1, s); slot.updateMatrix(); glints.setMatrixAt(i, slot.matrix); });
    glints.instanceMatrix.needsUpdate = true;
  };
  placeGlints(0);

  // The world is scenery: no ground detail on the sea or far islands, no shadow frustum stretched over them (stylizeScene).
  group.traverse(node => { node.userData.plain = true; });
  let time = 0;
  return {
    group, revealSun,
    tick(dt) {
      if (still) return;
      time += dt; placeClouds(time * 0.4); clouds.instanceMatrix.needsUpdate = true; placeBirds(time); placeGlints(time);
    },
    dispose() { group.removeFromParent(); owned.forEach(each => each.dispose()); },
  };
}

/**
 * The free look: drag (mouse, pen or a sideways swipe) anywhere on the scene (its overlays too) to turn the view around the island, a little up and down; let go
 * and it springs back to the lesson's view. Taps never move it (a 6 px threshold), vertical swipes still scroll the page
 * (touch-action: pan-y), and reduced motion snaps back instead of easing. `apply` places the camera for a turn (radians).
 */
export function freeLook(canvas: HTMLElement, apply: (yaw: number, pitch: number) => void, options: { still?: boolean; maxYaw?: number; maxPitch?: number } = {}) {
  const { still = false, maxYaw = 0.75, maxPitch = 0.28 } = options;
  let yaw = 0, pitch = 0, from: { x: number; y: number; yaw: number; pitch: number; id: number } | null = null, dragging = false, frame = 0;
  canvas.style.touchAction = 'pan-y';
  const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
  const inside = (event: PointerEvent) => { const r = canvas.getBoundingClientRect(); return event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom; };
  const down = (event: PointerEvent) => { if (event.button > 0 || !inside(event) || (event.target as Element | null)?.closest?.('input, textarea, select, [contenteditable="true"]')) return; cancelAnimationFrame(frame); from = { x: event.clientX, y: event.clientY, yaw, pitch, id: event.pointerId }; dragging = false; };
  const move = (event: PointerEvent) => {
    if (!from || event.pointerId !== from.id) return;
    const dx = event.clientX - from.x, dy = event.clientY - from.y;
    if (!dragging && Math.hypot(dx, dy) < 6) return;
    if (!dragging) { dragging = true; document.documentElement.style.cursor = 'grabbing'; getSelection()?.removeAllRanges(); }
    event.preventDefault();
    yaw = clamp(from.yaw - dx * 0.006, maxYaw); pitch = event.pointerType === 'touch' ? 0 : clamp(from.pitch + dy * 0.004, maxPitch); apply(yaw, pitch);
  };
  const up = (event: PointerEvent) => {
    if (!from || event.pointerId !== from.id) return;
    from = null; document.documentElement.style.cursor = ''; if (!dragging) return; dragging = false;
    // The release after a turn is not a tap on whatever lies under it.
    addEventListener('click', swallow, { capture: true, once: true }); setTimeout(() => removeEventListener('click', swallow, { capture: true }), 0);
    if (still) { yaw = pitch = 0; apply(0, 0); return; }
    const y0 = yaw, p0 = pitch, start = performance.now();
    const back = (now: number) => { const t = Math.min(1, (now - start) / 700); const e = 1 - (1 - t) ** 3; yaw = y0 * (1 - e); pitch = p0 * (1 - e); apply(yaw, pitch); if (t < 1) frame = requestAnimationFrame(back); };
    frame = requestAnimationFrame(back);
  };
  const swallow = (event: Event) => { event.stopPropagation(); event.preventDefault(); };
  addEventListener('pointerdown', down, { capture: true }); addEventListener('pointermove', move, { capture: true });
  addEventListener('pointerup', up, { capture: true }); addEventListener('pointercancel', up, { capture: true });
  return {
    get yaw() { return yaw; }, get pitch() { return pitch; },
    dispose() { cancelAnimationFrame(frame); removeEventListener('pointerdown', down, { capture: true }); removeEventListener('pointermove', move, { capture: true }); removeEventListener('pointerup', up, { capture: true }); removeEventListener('pointercancel', up, { capture: true }); },
  };
}

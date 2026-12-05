// Owner #10624: the Lobby sea's three islands and what the camera finds when it flies in. Pure three.js, no new
// downloads: the Mars island is built here in the A Basecamp direction the Owner chose (rust mesa, glass dome, hangar
// with a teal door light, a radio mast and dish, a rover), in the Lantern Isles low-poly look, zero generation credits.
// Each island also gets a close-up layer (shown only when the camera is in close) that moves on its own: Coding Knight's
// path lanterns flicker, its tower flag waves and gulls circle the tower; Mars' rover drives its loop, the dish turns and
// the mast light blinks; the HKICO exam island's practice sheets drift and its pond shimmers. Still mode: one pose.
import * as THREE from 'three';

export type IslandLife = {
  /** The close-up layer (hidden in the overview). */
  detail: THREE.Group;
  /** Moves the island's own life; `t` in seconds. */
  tick(t: number): void;
  /** Number of independent motions (the plan asks at least three per island). */
  motions: string[];
  dispose(): void;
};

const flat = (color: number | string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, flatShading: true, ...extra });

/** Lightly jitter a low-poly shape so the mesa reads hand-made, never machine round. */
function jitter(geometry: THREE.BufferGeometry, amount: number, seed: number) {
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  let s = seed;
  const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 - 0.5; };
  const moved = new Map<string, [number, number, number]>();
  for (let i = 0; i < position.count; i++) {
    const key = `${position.getX(i).toFixed(3)},${position.getY(i).toFixed(3)},${position.getZ(i).toFixed(3)}`;
    if (!moved.has(key)) moved.set(key, [rand() * amount, rand() * amount * 0.4, rand() * amount]);
    const [dx, dy, dz] = moved.get(key)!;
    position.setXYZ(i, position.getX(i) + dx, position.getY(i) + dy, position.getZ(i) + dz);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** The Mars island (A Basecamp): about 2 units wide before the scene fits it to an island footprint. */
export function buildMarsIsland(): THREE.Group {
  const root = new THREE.Group(); root.name = 'mars-island';
  const rust = flat('#9d4028'), mesa = flat('#c4633a'), ledge = flat('#d98a55'), dark = flat('#6e2c1c');
  const shell = flat('#efe6d8', { roughness: 0.6 }), trim = flat('#e08a2e'), glass = flat('#c9e7f0', { roughness: 0.2, transparent: true, opacity: 0.82, emissive: new THREE.Color('#7fc8de'), emissiveIntensity: 0.25 });
  const teal = new THREE.MeshBasicMaterial({ color: '#5fe3e0' });
  // Mesa: a wide rust base, a stepped ledge and the plateau.
  const base = new THREE.Mesh(jitter(new THREE.CylinderGeometry(1.0, 1.12, 0.34, 11), 0.06, 11), rust); base.position.y = 0.17;
  const step = new THREE.Mesh(jitter(new THREE.CylinderGeometry(0.86, 0.96, 0.16, 11), 0.05, 23), mesa); step.position.y = 0.42;
  const plateau = new THREE.Mesh(jitter(new THREE.CylinderGeometry(0.8, 0.84, 0.05, 11), 0.03, 31), ledge); plateau.position.y = 0.52; plateau.name = 'mars-plateau';
  // A crater on the plateau (Mars' own landmark, never the knight's tower).
  const crater = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 5, 12).rotateX(-Math.PI / 2), dark); crater.position.set(0.42, 0.55, 0.28); crater.scale.y = 0.5;
  // Habitat: glass dome on a ring, a tube to the hangar, the hangar arch with its teal door light.
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.06, 14), trim); ring.position.set(-0.35, 0.58, -0.12);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), glass); dome.position.set(-0.35, 0.6, -0.12);
  const tube = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.13), shell); tube.position.set(-0.02, 0.61, -0.12);
  const hangar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.36, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), shell);
  hangar.position.set(0.26, 0.55, -0.16);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.13), teal); door.position.set(0.26, 0.62, 0.025); door.name = 'mars-door';
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.16), flat('#b9b2a6')); ramp.position.set(0.26, 0.55, 0.09); ramp.rotation.x = 0.2;
  // Radio mast with its blinking light, and the dish.
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.62, 5), shell); mast.position.set(-0.58, 0.86, 0.32);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff5a3d' })); beacon.position.set(-0.58, 1.18, 0.32); beacon.name = 'mars-beacon';
  const dishArm = new THREE.Group(); dishArm.name = 'mars-dish'; dishArm.position.set(-0.1, 0.66, 0.36);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2.4), shell); dish.rotation.x = -1.1; dish.position.y = 0.12;
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.12, 5), trim); stand.position.y = 0.05;
  dishArm.add(stand, dish);
  // Boulders on the ledge.
  const rocks = [[0.7, 0.47, -0.42, 0.09], [-0.75, 0.45, -0.38, 0.07], [0.62, 0.47, 0.55, 0.06]].map(([x, y, z, r]) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r!, 0), dark); rock.position.set(x!, y!, z!); return rock;
  });
  root.add(base, step, plateau, crater, ring, dome, tube, hangar, door, ramp, mast, beacon, dishArm, ...rocks);
  return root;
}

/** Disposes every geometry and material under `root` (for objects this file made). */
function freeAll(root: THREE.Object3D) {
  root.traverse(node => {
    if (node instanceof THREE.Mesh || node instanceof THREE.Points || node instanceof THREE.Line) {
      node.geometry.dispose();
      (Array.isArray(node.material) ? node.material : [node.material]).forEach(material => material.dispose());
    }
  });
}

/** Three gulls circling a point (a V of two wing quads each). */
function gulls(centre: THREE.Vector3, ring: number, height: number, count = 3) {
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.5, 0.16, -0.1, -0.1, 0, 0.12, 0, 0, 0, 0.1, 0, 0.12, 0.5, 0.16, -0.1], 3));
  wing.computeVertexNormals();
  const material = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const birds = new THREE.InstancedMesh(wing, material, count); birds.name = 'island-gulls';
  const slot = new THREE.Object3D();
  const place = (t: number) => {
    for (let i = 0; i < count; i++) {
      const turn = t * 0.45 + i * (Math.PI * 2 / count);
      slot.position.set(centre.x + Math.sin(turn) * ring, height + Math.sin(t * 0.9 + i) * ring * 0.08, centre.z + Math.cos(turn) * ring * 0.8);
      slot.rotation.set(0, turn + Math.PI / 2, Math.sin(t * 0.6 + i) * 0.25);
      const flap = 0.45 + 0.55 * Math.abs(Math.sin(t * 6 + i * 1.3));
      slot.scale.set(ring * 0.16, ring * 0.16 * flap, ring * 0.16); slot.updateMatrix(); birds.setMatrixAt(i, slot.matrix);
    }
    birds.instanceMatrix.needsUpdate = true;
  };
  place(0);
  return { birds, place };
}

/** A small waving flag (the cloth's vertices ripple). */
function flag(color: string, size: number) {
  const group = new THREE.Group(); group.name = 'island-flag';
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.03, size * 0.03, size * 1.3, 5), flat('#3b2a20')); pole.position.y = size * 0.65;
  const cloth = new THREE.PlaneGeometry(size * 0.8, size * 0.5, 8, 2).translate(size * 0.4, 0, 0);
  const rest = Float32Array.from(cloth.getAttribute('position').array);
  const fabric = new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.8 }));
  fabric.position.y = size * 1.05; fabric.name = 'island-flag-cloth';
  group.add(pole, fabric);
  const wave = (t: number) => {
    const position = cloth.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < position.count; i++) {
      const x = rest[i * 3]!;
      position.setZ(i, Math.sin(x / size * 7 - t * 4.2) * size * 0.07 * (x / (size * 0.8)));
    }
    position.needsUpdate = true;
  };
  wave(0);
  return { group, wave };
}

/** A warm flame glow: a soft disc that always faces the camera, flickering. */
function glow(color: string, size: number) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 32;
  const paint = canvas.getContext('2d');
  if (paint) {
    const g = paint.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.35, 'rgba(255,190,90,0.75)'); g.addColorStop(1, 'rgba(255,140,40,0)');
    paint.fillStyle = g; paint.fillRect(0, 0, 32, 32);
  }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sprite.scale.setScalar(size); sprite.name = 'island-glow';
  return sprite;
}

/** The close-up life of one island. `island` is the prepared model (in its holder's space), `foot` its footprint. */
export function islandLife(model: 'knight' | 'mars' | 'oasis' | string, island: THREE.Object3D, foot: number): IslandLife {
  const detail = new THREE.Group(); detail.name = `island-detail-${model}`; detail.visible = false;
  // Everything below is placed in the holder's own space (the detail group is added to the island's holder, which the
  // scene scales and lifts), so world positions are turned back into holder space first.
  const holder = island.parent!;
  holder.updateMatrixWorld(true);
  const toLocal = (world: THREE.Vector3) => holder.worldToLocal(world.clone());
  const box = new THREE.Box3().setFromObject(island);
  const worldCentre = box.getCenter(new THREE.Vector3());
  const centre = toLocal(worldCentre), top = toLocal(new THREE.Vector3(worldCentre.x, box.max.y, worldCentre.z)).y;
  const local = (node: THREE.Object3D | undefined) => node ? toLocal(node.getWorldPosition(new THREE.Vector3())) : undefined;
  const ticks: ((t: number) => void)[] = [];
  const motions: string[] = [];
  const extra: THREE.Object3D[] = [];

  if (model === 'knight') {
    // Path lanterns: a flickering glow on each (the model's own anchors).
    const lanterns = ['CK_PathLanternA', 'CK_PathLanternB', 'CK_PathLanternC'].map(name => local(island.getObjectByName(name))).filter(Boolean) as THREE.Vector3[];
    const glows = lanterns.map(at => { const g = glow('#ffd08a', foot * 0.12); g.position.copy(at).add(new THREE.Vector3(0, foot * 0.05, 0)); detail.add(g); return g; });
    ticks.push(t => glows.forEach((g, i) => { const f = 0.85 + 0.15 * Math.sin(t * 9 + i * 2.1) + 0.06 * Math.sin(t * 23 + i); g.scale.setScalar(foot * 0.12 * f); }));
    motions.push('lantern flames flicker');
    // The tower flag.
    const tower = local(island.getObjectByName('CK_TowerLandmark')) ?? new THREE.Vector3(centre.x, top, centre.z);
    const banner = flag('#553878', foot * 0.12); banner.group.position.copy(tower).add(new THREE.Vector3(0, foot * 0.02, 0)); detail.add(banner.group);
    ticks.push(banner.wave); motions.push('tower flag waves');
    // Gulls round the tower.
    const flock = gulls(tower, foot * 0.32, tower.y + foot * 0.12); detail.add(flock.birds); ticks.push(flock.place); motions.push('gulls circle the tower');
    // Embers rising from the lanterns.
    const embers = new THREE.BufferGeometry(); const count = 18; const points = new Float32Array(count * 3);
    embers.setAttribute('position', new THREE.BufferAttribute(points, 3));
    const sparks = new THREE.Points(embers, new THREE.PointsMaterial({ color: '#ffc46b', size: foot * 0.012, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    sparks.name = 'island-embers'; sparks.frustumCulled = false; detail.add(sparks);
    ticks.push(t => {
      for (let i = 0; i < count; i++) {
        const from = lanterns[i % Math.max(1, lanterns.length)] ?? centre; const life = (t * 0.35 + i / count) % 1;
        points[i * 3] = from.x + Math.sin(i * 2.3 + t) * foot * 0.015; points[i * 3 + 1] = from.y + foot * 0.05 + life * foot * 0.16; points[i * 3 + 2] = from.z;
      }
      embers.getAttribute('position').needsUpdate = true;
    });
    motions.push('embers rise');
  } else if (model === 'mars') {
    const rover = new THREE.Group(); rover.name = 'mars-rover';
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.1), flat('#f2c46d')); body.position.y = 0.06;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.08), flat('#efe6d8')); cab.position.set(0.04, 0.11, 0);
    const wheel = new THREE.CylinderGeometry(0.028, 0.028, 0.03, 8).rotateX(Math.PI / 2);
    const tyre = flat('#3a2a26');
    const wheels = [[-0.05, -0.055], [0.05, -0.055], [-0.05, 0.055], [0.05, 0.055]].map(([x, z]) => { const w = new THREE.Mesh(wheel, tyre); w.position.set(x!, 0.028, z!); return w; });
    rover.add(body, cab, ...wheels); rover.scale.setScalar(foot / 2.2);
    detail.add(rover);
    const plateau = local(island.getObjectByName('mars-plateau')) ?? new THREE.Vector3(centre.x, top, centre.z);
    const loop = foot * 0.2;
    ticks.push(t => {
      const a = t * 0.35;
      rover.position.set(plateau.x + Math.cos(a) * loop * 1.1, plateau.y + foot * 0.012, plateau.z + 0.1 * foot + Math.sin(a) * loop * 0.55);
      rover.rotation.y = -a - Math.PI / 2;
      wheels.forEach(w => { w.rotation.z = -t * 6; });
    });
    motions.push('rover drives its loop');
    const dish = island.getObjectByName('mars-dish'); if (dish) { ticks.push(t => { dish.rotation.y = t * 0.6; }); motions.push('dish turns'); }
    const beacon = island.getObjectByName('mars-beacon') as THREE.Mesh | undefined;
    if (beacon) { ticks.push(t => { beacon.visible = Math.sin(t * 3.2) > -0.2; }); motions.push('mast light blinks'); }
    const door = island.getObjectByName('mars-door') as THREE.Mesh | undefined;
    if (door) { const m = door.material as THREE.MeshBasicMaterial; const base = m.color.clone(); ticks.push(t => { m.color.copy(base).multiplyScalar(0.75 + 0.25 * Math.sin(t * 1.7)); }); motions.push('hangar light breathes'); }
    // Red dust drifting over the plateau.
    const dust = new THREE.BufferGeometry(); const count = 26; const points = new Float32Array(count * 3);
    dust.setAttribute('position', new THREE.BufferAttribute(points, 3));
    const motes = new THREE.Points(dust, new THREE.PointsMaterial({ color: '#f0a070', size: foot * 0.01, transparent: true, opacity: 0.7, depthWrite: false }));
    motes.frustumCulled = false; detail.add(motes);
    ticks.push(t => {
      for (let i = 0; i < count; i++) {
        const drift = ((t * 0.05 + i / count) % 1) * 2 - 1;
        points[i * 3] = centre.x + drift * foot * 0.5; points[i * 3 + 1] = top * (0.55 + 0.3 * ((i * 0.37) % 1)) + Math.sin(t + i) * foot * 0.01; points[i * 3 + 2] = centre.z + (((i * 0.61) % 1) - 0.5) * foot * 0.7;
      }
      dust.getAttribute('position').needsUpdate = true;
    });
    motions.push('red dust drifts');
  } else {
    // HKICO exam island (interim, the oasis model until an approved island exists): practice sheets drift on the breeze,
    // the pond shimmers and gulls circle.
    const sheets = Array.from({ length: 4 }, (_, i) => {
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(foot * 0.06, foot * 0.08), new THREE.MeshStandardMaterial({ color: i % 2 ? '#fdf8ee' : '#f4ddad', side: THREE.DoubleSide }));
      detail.add(sheet); return sheet;
    });
    ticks.push(t => sheets.forEach((sheet, i) => {
      const a = t * 0.3 + i * Math.PI / 2;
      sheet.position.set(centre.x + Math.cos(a) * foot * 0.3, top + foot * (0.05 + 0.04 * Math.sin(t * 0.8 + i)), centre.z + Math.sin(a) * foot * 0.22);
      sheet.rotation.set(Math.sin(t + i) * 0.6, a, Math.cos(t * 1.3 + i) * 0.4);
    }));
    motions.push('practice sheets drift');
    const pond = glow('#bfefff', foot * 0.25); pond.position.set(centre.x, top * 0.55, centre.z); detail.add(pond);
    ticks.push(t => { (pond.material as THREE.SpriteMaterial).opacity = 0.35 + 0.25 * Math.sin(t * 1.4); });
    motions.push('pond shimmers');
    const flock = gulls(centre, foot * 0.4, top + foot * 0.1); detail.add(flock.birds); ticks.push(flock.place); motions.push('gulls circle');
  }
  extra.push(detail);
  return {
    detail, motions,
    tick: t => ticks.forEach(each => each(t)),
    dispose: () => extra.forEach(freeAll),
  };
}

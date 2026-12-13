import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { IMPACT_MS } from '../courtyardMotion';
import type { StagePicture } from '../types';
import type { Slot } from './fieldAssets';
import { SOIL } from './terrain';

export const COURT_LAYOUT = {
  reserveZ: [-0.9, 0.9] as const,
  keepGroundY: -1.59,
  wallZ: -7.5,
  wallsX: [-10, -6, -2, 2, 6, 10, 14] as const,
  towersXZ: [[-3.5, -7.5], [6.6, -7.5]] as const,
  bannersX: [-1.87, 5.21] as const,
  bannerZ: -7.10,
  archesXZ: [[-0.3, -6.7], [1.75, -6.7], [3.8, -6.7]] as const,
  keep: { x: 5.7, z: -21, y: -1.59 },
  cart: { x: -2.86, z: -3.12, yaw: -0.12 },
  // Quartermaster supply cluster: all 3 barrels live exclusively beside the supply cart.
  barrels: [
    { x: -3.56, z: -4.76, scale: 1 },
    { x: -3.27, z: -4.14, scale: 0.78 },
    { x: -4.45, z: -3.55, scale: 0.9 },
  ] as const,
  dummy: { x: 3.34, z: -3.17, yaw: -0.35 },
  rack: { x: 4.88, z: -3.85, yaw: -0.42 },
  // Right brazier nudged slightly left/back from [2.03, -1.98] -> [1.58, -2.06]
  // to open 17.3 deg Story flag clearance on stages 1-3 (QA Low #1).
  braziersXZ: [[-1.15, -1.98], [1.58, -2.06]] as const,
  // Symmetrical rampart & wing perimeter planters.
  plantsXZ: [
    [-6.10, -5.65], [-2.23, -5.70], [5.57, -5.67], [8.35, -5.65],
    [-5.51, -1.83], [6.17, -4.59], [9.45, -2.05],
  ] as const,
  // Purposeful architectural south terrace planters seated symmetrically in outer curb bays (Z >= 2.14).
  fgPlanters: [
    { x: -7.3, z: 2.52, yaw: 0 }, { x: -4.4, z: 2.52, yaw: 0 },
    { x: 4.4, z: 2.52, yaw: 0 }, { x: 7.3, z: 2.52, yaw: 0 },
  ] as const,
  fgCurbZ: 3.12,
  fgPiersX: [-8.8, -5.8, -3.0, 3.0, 5.8, 8.8] as const,
  compassXZ: [0.53, -3.78] as const,
  parapetsX: [-10.8, 11.8] as const,
  parapetZ: -5.18,
} as const;

type GroundContact = { contact(x: number, z: number, rx: number, rz: number): void };
type CourtyardOptions = {
  scene: THREE.Scene;
  ground: GroundContact;
  optional: (slot: Slot) => THREE.Group | undefined;
  full: boolean;
};

const PALETTE = {
  pale: 0xe9e5dc,
  ash: 0xb99d73,
  basalt: 0x536573,
  iron: 0x2f333a,
  cedar: 0x764829,
  cedarSeam: 0x3e2414,
  brassStud: 0xdba84c,
  mist: 0xd3a764,
  cloud: 0xe3c68f,
  teal: 0x26756b,
  honey: 0xffc466,
  brass: 0xc99c4e,
  slate: 0x42586a,
  blueRoof: 0x39727d,
  edge: 0xead7b0,
  oak: 0x906446,
  straw: 0xe2b467,
  terracotta: 0x994b37,
  rust: 0xa45a42,
} as const;

function hash2(ix: number, iy: number) {
  let h = (Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function periodicNoise(u: number, v: number, period: number, seed: number) {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const wrap = (n: number) => ((n % period) + period) % period;
  const x1 = wrap(x0 + 1);
  const y1 = wrap(y0 + 1);
  const wx0 = wrap(x0);
  const wy0 = wrap(y0);
  const a = hash2(wx0 + seed * 97, wy0 + seed * 31);
  const b = hash2(x1 + seed * 97, wy0 + seed * 31);
  const c = hash2(wx0 + seed * 97, y1 + seed * 31);
  const d = hash2(x1 + seed * 97, y1 + seed * 31);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// Pure typed-array stylized sandstone PBR maps (identical in WebGL2 & CPU Vitest stubs).
function createStoneTextures() {
  const size = 256;
  const albedoBytes = new Uint8Array(size * size * 4);
  const bumpBytes = new Uint8Array(size * size * 4);
  const roughBytes = new Uint8Array(size * size * 4);
  const seamlessAlbedoBytes = new Uint8Array(size * size * 4);
  const seamlessBumpBytes = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const broad = periodicNoise(u, v, 4, 1);
      const med = periodicNoise(u, v, 12, 2);
      const fine = periodicNoise(u, v, 32, 3);
      const grain = broad * 0.52 + med * 0.32 + fine * 0.16;
      const vein = Math.sin(v * Math.PI * 4 + broad * 3.1) * 0.038;

      const d = Math.min(u, 1 - u, v, 1 - v);
      const edgeDrop = d < 0.055 ? (1 - d / 0.055) : 0;
      const chamfer = d >= 0.055 && d < 0.115 ? Math.sin(((d - 0.055) / 0.06) * Math.PI) : 0;
      const sunRim = (u < 0.115 || v > 0.885 ? 1 : -0.75) * chamfer * 0.055;

      const baseLum = Math.min(1.03, Math.max(0.80, 0.91 + (grain - 0.5) * 0.15 + vein));
      const slabLum = Math.min(1.03, Math.max(0.76, baseLum + sunRim - edgeDrop * 0.14));
      const baseBump = Math.min(1, Math.max(0, 0.58 + (grain - 0.5) * 0.26 + vein * 0.85));
      const slabBump = Math.min(1, Math.max(0, baseBump + chamfer * 0.15 - edgeDrop * 0.40));
      const rough = Math.min(0.97, Math.max(0.81, 0.855 + (1 - grain) * 0.065 + edgeDrop * 0.08));

      const idx = (y * size + x) * 4;
      // Warm neutral-cream base tint multiplied cleanly by per-instance sandstone hexes.
      albedoBytes[idx] = Math.round(Math.min(255, 250 * slabLum));
      albedoBytes[idx + 1] = Math.round(Math.min(255, 238 * slabLum));
      albedoBytes[idx + 2] = Math.round(Math.min(255, 217 * slabLum));
      albedoBytes[idx + 3] = 255;

      seamlessAlbedoBytes[idx] = Math.round(Math.min(255, 250 * baseLum));
      seamlessAlbedoBytes[idx + 1] = Math.round(Math.min(255, 238 * baseLum));
      seamlessAlbedoBytes[idx + 2] = Math.round(Math.min(255, 217 * baseLum));
      seamlessAlbedoBytes[idx + 3] = 255;

      const bVal = Math.round(slabBump * 255);
      bumpBytes[idx] = bVal;
      bumpBytes[idx + 1] = bVal;
      bumpBytes[idx + 2] = bVal;
      bumpBytes[idx + 3] = 255;

      const sbVal = Math.round(baseBump * 255);
      seamlessBumpBytes[idx] = sbVal;
      seamlessBumpBytes[idx + 1] = sbVal;
      seamlessBumpBytes[idx + 2] = sbVal;
      seamlessBumpBytes[idx + 3] = 255;

      const rVal = Math.round(rough * 255);
      roughBytes[idx] = rVal;
      roughBytes[idx + 1] = rVal;
      roughBytes[idx + 2] = rVal;
      roughBytes[idx + 3] = 255;
    }
  }

  const setup = (data: Uint8Array, srgb: boolean) => {
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  return {
    albedo: setup(albedoBytes, true),
    bump: setup(bumpBytes, false),
    roughness: setup(roughBytes, false),
    seamlessAlbedo: setup(seamlessAlbedoBytes, true),
    seamlessBump: setup(seamlessBumpBytes, false),
  };
}

function createMossTexture() {
  const size = 64;
  const bytes = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const dy = (y / size - 0.5) * 2;
    for (let x = 0; x < size; x++) {
      const dx = (x / size - 0.5) * 2;
      const angle = Math.atan2(dy, dx);
      const lobe = 1 + 0.14 * Math.cos(angle * 5) + 0.09 * Math.sin(angle * 3 + 0.7);
      const r = Math.hypot(dx, dy) / lobe;
      const speck = hash2(x, y);
      const alpha = r >= 1 ? 0 : Math.pow(1 - r, 1.55) * (0.78 + speck * 0.22);
      const shade = 0.85 + speck * 0.30;
      const idx = (y * size + x) * 4;
      bytes[idx] = Math.round(Math.min(255, 86 * shade));
      bytes[idx + 1] = Math.round(Math.min(255, 132 * shade));
      bytes[idx + 2] = Math.round(Math.min(255, 58 * shade));
      bytes[idx + 3] = Math.round(Math.min(255, alpha * 235));
    }
  }
  const tex = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function tileRepeat(src: THREE.DataTexture, rx: number, ry: number) {
  const copy = src.clone();
  copy.repeat.set(rx, ry);
  copy.needsUpdate = true;
  return copy;
}

function contactTexture() {
  const size = 64;
  const art = document.createElement('canvas');
  art.width = art.height = size;
  const g = art.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(34,25,16,0.66)');
  grad.addColorStop(0.55, 'rgba(38,28,18,0.28)');
  grad.addColorStop(1, 'rgba(38,28,18,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(art);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function buildCourtyard({ scene, ground, optional, full }: CourtyardOptions) {
  const stone = createStoneTextures();
  const mossTex = createMossTexture();
  const clonedTex: THREE.DataTexture[] = [];
  const paints = new Map<string, THREE.MeshStandardMaterial>();
  const mat = (color: number, flat = false) => {
    const key = `${color}-${flat ? 1 : 0}`;
    if (!paints.has(key)) paints.set(key, new THREE.MeshStandardMaterial({ color, roughness: .84, flatShading: flat }));
    return paints.get(key)!;
  };
  const stoneMat = (color: number, bumpScale = .028, rx = 1, ry = 1, seamless = false) => {
    const key = `stone-${color}-${bumpScale}-${rx}x${ry}-${seamless ? 1 : 0}`;
    if (!paints.has(key)) {
      let map = seamless ? stone.seamlessAlbedo : stone.albedo;
      let bumpMap = seamless ? stone.seamlessBump : stone.bump;
      let roughnessMap = stone.roughness;
      if (rx !== 1 || ry !== 1) {
        map = tileRepeat(map, rx, ry);
        bumpMap = tileRepeat(bumpMap, rx, ry);
        roughnessMap = tileRepeat(stone.roughness, rx, ry);
        clonedTex.push(map, bumpMap, roughnessMap);
      }
      paints.set(key, new THREE.MeshStandardMaterial({
        color, map, bumpMap, bumpScale, roughnessMap, roughness: 1, metalness: .04,
      }));
    }
    return paints.get(key)!;
  };
  const brassMat = new THREE.MeshStandardMaterial({ color: PALETTE.brass, roughness: .52, metalness: .35 });

  const add = (
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: number | THREE.Material,
    x = 0, y = 0, z = 0,
    flat = false,
  ) => {
    const mesh = new THREE.Mesh(geometry, typeof material === 'number' ? mat(material, flat) : material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const group = (parent: THREE.Object3D, x = 0, y = 0, z = 0, name?: string) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    if (name) g.name = name;
    parent.add(g);
    return g;
  };
  const box = (parent: THREE.Object3D, material: number | THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, r = .035) =>
    add(parent, new RoundedBoxGeometry(w, h, d, 1, Math.min(r, Math.min(w, h, d) / 3)), material, x, y, z);
  const cyl = (parent: THREE.Object3D, material: number | THREE.Material, x: number, y: number, z: number, top: number, base: number, h: number, radial = 12) =>
    add(parent, new THREE.CylinderGeometry(top, base, h, radial), material, x, y, z, radial < 10);
  const ball = (parent: THREE.Object3D, material: number | THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) => {
    const sphere = add(parent, new THREE.SphereGeometry(.5, 16, 12), material, x, y, z);
    sphere.scale.set(w, h, d);
    return sphere;
  };
  const bar = (parent: THREE.Object3D, material: number | THREE.Material, a: readonly [number, number, number], b: readonly [number, number, number], r: number) => {
    const p = new THREE.Vector3(...a);
    const q = new THREE.Vector3(...b);
    const mid = p.clone().lerp(q, .5);
    const shaft = cyl(parent, material, mid.x, mid.y, mid.z, r, r, p.distanceTo(q), 10);
    shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize());
    return shaft;
  };
  const shape = (parent: THREE.Object3D, material: number | THREE.Material, outline: readonly [number, number][], depth: number, z: number, bevel = .015) => {
    const path = new THREE.Shape(outline.map(([px, py]) => new THREE.Vector2(px, py)));
    path.closePath();
    return add(parent, new THREE.ExtrudeGeometry(path, { depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 }), material, 0, 0, z);
  };

  // Contact AO decals & wall-base moss cushions placed over the flagstones (Box3 pure).
  const aoRoot = group(scene, 0, 0, 0, 'Courtyard contact');
  const aoMat = new THREE.MeshBasicMaterial({ map: contactTexture(), transparent: true, opacity: .66, depthWrite: false });
  const aoGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const aoDecal = (x: number, z: number, w: number, d: number, y = SOIL + .019) => {
    const decal = new THREE.Mesh(aoGeo, aoMat);
    decal.position.set(x, y, z);
    decal.scale.set(w, 1, d);
    decal.renderOrder = 1;
    aoRoot.add(decal);
  };
  const mossRoot = group(scene, 0, 0, 0, 'Courtyard moss');
  const mossMat = new THREE.MeshBasicMaterial({ map: mossTex, transparent: true, opacity: .52, depthWrite: false });
  const mossDecal = (x: number, z: number, w: number, d: number, yaw = 0) => {
    const m = new THREE.Mesh(aoGeo, mossMat);
    m.position.set(x, SOIL + .018, z);
    m.rotation.y = yaw;
    m.scale.set(w, 1, d);
    m.renderOrder = 1;
    mossRoot.add(m);
  };
  for (const [mx, mz, mw, md, myaw] of [
    [-8.0, -7.02, 1.35, .58, .12], [-4.6, -7.02, 1.15, .52, -.18],
    [-1.5, -6.96, 1.05, .48, .22], [5.3, -6.96, 1.15, .50, -.14],
    [8.1, -7.02, 1.25, .56, .16], [11.4, -7.02, 1.35, .58, -.10],
    [-3.95, -6.42, 1.25, .72, .35], [7.05, -6.42, 1.25, .72, -.35],
    [-7.3, 2.84, 1.35, .44, 0], [-4.4, 2.84, 1.35, .44, 0],
    [4.4, 2.84, 1.35, .44, 0], [7.3, 2.84, 1.35, .44, 0],
  ] as const) {
    mossDecal(mx, mz, mw, md, myaw);
  }

  // Stylized warm fantasy travertine flagstones darker/warmer than #efeae0 walkable tiles.
  const paving = group(scene, 0, 0, 0, 'Courtyard paving');
  const paverMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: stone.albedo,
    bumpMap: stone.bump,
    bumpScale: .036,
    roughnessMap: stone.roughness,
    roughness: 1,
    metalness: .04,
  });
  const inlayMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    bumpMap: stone.bump,
    bumpScale: .014,
    roughness: .84,
    metalness: .04,
  });
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  const mossTint = new THREE.Color(0x9ca67c);
  const foreTones = [0xc9aa7c, 0xbda072, 0xd2b588, 0xb5966a, 0xc3a476, 0xae8f65] as const;
  const rearTones = [0xc6a97d, 0xbc9e72, 0xcfb287, 0xb4966b, 0xc1a377] as const;

  const foreGeo = new RoundedBoxGeometry(1.36, .076, 1.19, 1, .022);
  const forePavers = new THREE.InstancedMesh(foreGeo, paverMat, 23 * 13);
  forePavers.receiveShadow = true;
  let idx = 0;
  for (let i = -10; i <= 12; i++) for (let j = -1; j <= 11; j++) {
    const h = hash2(i + 37, j + 59);
    const jy = (h - .5) * .004;
    forePavers.setMatrixAt(idx, matrix.makeTranslation(i * 1.42 + (j % 2) * .66, SOIL - .036 + jy, j * 1.25 + .12));
    color.setHex(foreTones[Math.floor(h * foreTones.length) % foreTones.length]!);
    if (j >= 2 && h > 0.62) color.lerp(mossTint, .12);
    forePavers.setColorAt(idx++, color);
  }
  forePavers.instanceMatrix.needsUpdate = true;
  if (forePavers.instanceColor) forePavers.instanceColor.needsUpdate = true;
  foreGeo.addEventListener('dispose', () => {
    forePavers.dispose();
    paverMat.dispose();
    inlayMat.dispose();
    mossMat.dispose();
    brassMat.dispose();
    stone.albedo.dispose();
    stone.bump.dispose();
    stone.roughness.dispose();
    stone.seamlessAlbedo.dispose();
    stone.seamlessBump.dispose();
    mossTex.dispose();
    for (const tex of clonedTex) tex.dispose();
  });

  const rearGeo = new RoundedBoxGeometry(1.39, .08, 1.11, 1, .025);
  const rearPavers = new THREE.InstancedMesh(rearGeo, paverMat, 5 * 19);
  rearPavers.receiveShadow = true;
  idx = 0;
  for (let i = 0; i < 5; i++) for (let j = -8; j <= 10; j++) {
    const h = hash2(j + 91, i + 17);
    const jy = (h - .5) * .003;
    rearPavers.setMatrixAt(idx, matrix.makeTranslation(j * 1.45 + (i % 2) * .68, SOIL - .025 + jy, -2.35 - i * 1.17));
    color.setHex(rearTones[Math.floor(h * rearTones.length) % rearTones.length]!);
    if (i === 4 && h > 0.38) color.lerp(mossTint, .18);
    rearPavers.setColorAt(idx++, color);
  }
  rearPavers.instanceMatrix.needsUpdate = true;
  if (rearPavers.instanceColor) rearPavers.instanceColor.needsUpdate = true;
  rearGeo.addEventListener('dispose', () => rearPavers.dispose());
  paving.add(forePavers, rearPavers);

  // Carved sandstone & inlaid emerald-ivory walk-lane borders kept strictly outside Z ±0.90.
  const borderRoot = group(scene, 0, SOIL, 0, 'Courtyard border');
  const diamondGeo = new RoundedBoxGeometry(.185, .012, .185, 1, .003);
  const diamondTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4);
  const diamondPos = new THREE.Vector3();
  const unitScale = new THREE.Vector3(1, 1, 1);
  const borderRailMat = stoneMat(0x8c6e4c, .02, 24, 1, true);
  const borderAccentMat = stoneMat(0xc49c64, .018, 24, 1, true);
  for (const dir of [-1, 1] as const) {
    const side = group(borderRoot, 0, 0, 0, dir < 0 ? 'court-border-north' : 'court-border-south');
    for (const [d, railMat, w] of [[1.23, borderRailMat, .060], [1.54, borderAccentMat, .048]] as const) {
      box(side, railMat, 1.1, .009, d * dir, 32, .010, w, .002).castShadow = false;
    }
    const diamonds = new THREE.InstancedMesh(diamondGeo, inlayMat, 51);
    diamonds.receiveShadow = true;
    for (let i = -24, k = 0; i <= 26; i++, k++) {
      diamondPos.set(.56 * i, .011, 1.389 * dir);
      diamonds.setMatrixAt(k, matrix.compose(diamondPos, diamondTurn, unitScale));
      diamonds.setColorAt(k, color.setHex(i % 2 ? PALETTE.edge : PALETTE.teal));
    }
    diamonds.instanceMatrix.needsUpdate = true;
    if (diamonds.instanceColor) diamonds.instanceColor.needsUpdate = true;
    diamondGeo.addEventListener('dispose', () => diamonds.dispose());
    side.add(diamonds);
  }

  // Authored low South Courtyard Terrace Curb replacing flat grey trim & scatter.
  const fgCurb = group(borderRoot, 0, 0, 0, 'court-fg-curb');
  const curbPlinthMat = stoneMat(0xa68252, .024, 16, 1, true);
  const curbBlockMat = stoneMat(0xd9b985, .026, 1, 1);
  const curbPierMat = stoneMat(0xcf9b52, .026, 1, 1);
  const curbCapMat = stoneMat(0xe6cc98, .022, 1, 1);
  box(fgCurb, curbPlinthMat, 0, .050, COURT_LAYOUT.fgCurbZ, 24, .10, .42, .016).castShadow = false;
  for (let i = -7; i <= 7; i++) {
    box(fgCurb, curbBlockMat, i * 1.56, .132, COURT_LAYOUT.fgCurbZ, 1.50, .065, .46, .018).castShadow = false;
  }
  for (const px of COURT_LAYOUT.fgPiersX) {
    box(fgCurb, curbPierMat, px, .120, COURT_LAYOUT.fgCurbZ, .46, .24, .46, .022);
    box(fgCurb, curbCapMat, px, .265, COURT_LAYOUT.fgCurbZ, .54, .055, .54, .016);
    ball(fgCurb, brassMat, px, .312, COURT_LAYOUT.fgCurbZ, .13, .085, .13).castShadow = false;
  }
  // Symmetrical royal terrace overlook threshold diamonds centered between [-3.0 .. +3.0].
  const bayTrimDiamonds = new THREE.InstancedMesh(diamondGeo, inlayMat, 9);
  bayTrimDiamonds.receiveShadow = true;
  for (let k = 0; k < 9; k++) {
    diamondPos.set(-1.8 + k * .45, .009, 2.86);
    bayTrimDiamonds.setMatrixAt(k, matrix.compose(diamondPos, diamondTurn, unitScale));
    bayTrimDiamonds.setColorAt(k, color.setHex(k % 2 ? PALETTE.edge : PALETTE.teal));
  }
  bayTrimDiamonds.instanceMatrix.needsUpdate = true;
  if (bayTrimDiamonds.instanceColor) bayTrimDiamonds.instanceColor.needsUpdate = true;
  diamondGeo.addEventListener('dispose', () => bayTrimDiamonds.dispose());
  fgCurb.add(bayTrimDiamonds);

  // Carved stone & antique-brass compass rose medallion anchored in central courtyard apron.
  const compass = group(scene, COURT_LAYOUT.compassXZ[0], SOIL, COURT_LAYOUT.compassXZ[1], 'Courtyard compass');
  const compassBase = cyl(compass, stoneMat(0xd2b68a, .020, 2, 2, true), 0, .016, 0, 1.38, 1.42, .032, 48);
  compassBase.castShadow = false;
  const grooveRing = add(compass, new THREE.RingGeometry(1.13, 1.29, 48), stoneMat(0x6b533b, .016, 2, 2, true), 0, .033, 0);
  grooveRing.rotation.x = -Math.PI / 2;
  grooveRing.castShadow = false;
  for (const [r, tube] of [[1.12, .021], [.68, .018]] as const) {
    const brassRing = add(compass, new THREE.TorusGeometry(r, tube, 8, 48), brassMat, 0, .031, 0);
    brassRing.rotation.x = Math.PI / 2;
    brassRing.castShadow = false;
  }
  for (let j = 0; j < 8; j++) {
    const petal = group(compass, 0, .033, 0);
    petal.rotation.y = j * Math.PI / 4;
    const tip = shape(petal, j % 2 ? PALETTE.edge : PALETTE.teal, [[-.084, .21], [0, .97], [.084, .21]], .009, 0, .002);
    tip.rotation.x = -Math.PI / 2;
    tip.castShadow = false;
  }
  const boss = cyl(compass, brassMat, 0, .041, 0, .11, .19, .034, 24);
  boss.castShadow = false;

  // Continuous rear battlement walls (M1 Core 08 socket + fallback, minY=0, buried .04).
  COURT_LAYOUT.wallsX.forEach((x, index) => {
    const wall = optional('wall') ?? (() => {
      const m = new THREE.Group();
      box(m, 0xa0aaae, 0, .99, 0, 4, 1.98, .62, .028);
      box(m, 0x828f99, 0, .2, .03, 4, .4, .65);
      box(m, 0xc6cccc, 0, 1.98, 0, 4, .2, .65);
      for (let i = 0; i < 4; i++) box(m, 0xaab7ba, i - 1.5, 2.22, 0, .58, .36, .62);
      for (const px of [-1.35, 0, 1.35]) box(m, PALETTE.ash, px, 1, .21, .32, 2, .22);
      return m;
    })();
    wall.name = `court-wall-${index}`;
    wall.position.set(x, SOIL - .04, COURT_LAYOUT.wallZ);
    scene.add(wall);
  });

  // Flanking side walls using G7 sandstone wall (08) without obstructing Z ±0.90.
  COURT_LAYOUT.parapetsX.forEach(x => {
    const side = group(scene, x, SOIL, COURT_LAYOUT.parapetZ, x < 0 ? 'court-parapet-left' : 'court-parapet-right');
    const wing = optional('wall') ?? (() => {
      const m = new THREE.Group();
      box(m, 0xd4a45a, 0, .99, 0, 4, 1.98, .62, .028);
      box(m, 0xa87840, 0, .2, .03, 4, .4, .65);
      return m;
    })();
    wing.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
    side.add(wing);
  });

  // Flanking guard towers (M1 Core 09 socket + fallback, 2.16 x 4.50 x 2.16, buried .04).
  COURT_LAYOUT.towersXZ.forEach(([x, z], index) => {
    const tower = optional('tower') ?? (() => {
      const t = new THREE.Group();
      cyl(t, 0x94a3ab, 0, 1.93, 0, .88, .99, 3.86, 12);
      for (const [y, r, depth] of [[.19, 1.08, .38], [.52, 1.02, .14], [2.21, .974, .12], [3.66, 1.012, .17], [3.87, 1.08, .25]]) {
        cyl(t, PALETTE.pale, 0, y, 0, r, r + .015, depth, 12);
      }
      for (let j = 0; j < 10; j++) {
        const turn = j * Math.PI * 2 / 10;
        box(t, 0xc3c9ca, Math.sin(turn) * .92, 4.24, Math.cos(turn) * .92, .35, .52, .31).rotation.y = turn;
      }
      for (const j of [-1, 0, 1]) {
        box(t, PALETTE.basalt, Math.sin(j * .8) * .9, 2.96, Math.cos(j * .8) * .9, .14, .64, .075, .034).rotation.y = j * .8;
      }
      return t;
    })();
    tower.name = `court-tower-${index}`;
    tower.position.set(x, SOIL - .04, z);
    scene.add(tower);
    ground.contact(x, z, 1.42, 1.2);
  });

  // Green hanging wall banners (M1 Core 10 socket + fallback, 0.60 x 1.10 x 0.06, minY=0).
  const banners: { holder: THREE.Group; phase: number }[] = [];
  COURT_LAYOUT.bannersX.forEach((x, index) => {
    const mount = group(scene, x, SOIL + 1.98, COURT_LAYOUT.bannerZ, `court-banner-${index}`);
    bar(mount, PALETTE.basalt, [-.36, .04, 0], [.36, .04, 0], .042);
    const sway = group(mount, 0, 0, 0);
    const banner = optional('banner') ?? (() => {
      const b = new THREE.Group();
      shape(b, PALETTE.teal, [[-.285, 1.085], [.285, 1.085], [.285, .23], [0, .015], [-.285, .23]], .03, 0, .012);
      shape(b, PALETTE.pale, [[-.2, .63], [0, .5], [.2, .63], [.2, .5], [0, .36], [-.2, .5]], .012, .038, .005);
      return b;
    })();
    banner.position.y = -1.1;
    sway.add(banner);
    banners.push({ holder: sway, phase: x });
  });

  // Game-owned 3 sealed warm-sandstone gatehouse archways with cedar plank doors & iron portcullis (never a second exit).
  const archDoorMat = stoneMat(PALETTE.cedar, .016, 2, 2, true);
  const archOchreMat = stoneMat(0xcf9546, .028);
  const archCreamMat = stoneMat(0xe3c68f, .026);
  const archKeystoneMat = stoneMat(0xdfa650, .030);
  const archPlinthMat = stoneMat(0xa47741, .028);
  const archSillMat = stoneMat(0xb2844c, .026, 2, 1, true);
  COURT_LAYOUT.archesXZ.forEach(([x, z], index) => {
    const m = group(scene, x, SOIL, z, `court-arch-${index}`);
    box(m, archDoorMat, 0, .95, -.27, 1.72, 1.9, .1);
    for (const seamX of [-.36, 0, .36]) {
      box(m, PALETTE.cedarSeam, seamX, .90, -.218, .025, 1.65, .014, .004);
    }
    for (const strapY of [.48, 1.08]) {
      box(m, PALETTE.iron, 0, strapY, -.215, 1.44, .065, .028, .006);
      for (const sx of [-.48, 0, .48]) ball(m, PALETTE.brassStud, sx, strapY, -.196, .048, .048, .026);
    }
    for (const side of [-1, 1]) {
      box(m, archOchreMat, .84 * side, .525, 0, .26, 1.05, .48);
      box(m, archPlinthMat, .84 * side, .095, 0, .36, .19, .54);
      box(m, archCreamMat, .84 * side, 1.01, 0, .36, .19, .54);
    }
    for (let i = -5; i <= 5; i++) {
      const a = i * Math.PI / 11;
      const voussoirMat = i === 0 ? archKeystoneMat : Math.abs(i) % 2 ? archOchreMat : archCreamMat;
      box(m, voussoirMat, Math.sin(a) * .852, 1.04 + .852 * Math.cos(a), 0, .238, i ? .272 : .39, .47).rotation.z = -a;
    }
    box(m, PALETTE.iron, 0, 1.02, -.19, 1.42, .055, .055, .01);
    for (let j = -2; j <= 2; j++) box(m, PALETTE.iron, j * .27, .65, -.19, .080, 1.25, .076);
    box(m, archSillMat, 0, .14, 0, 1.45, .28, .39);
  });

  // Richness Prop 1/7: Three-turret Keep landmark behind the rear wall (minY=0 at keepGroundY=-1.59).
  const keep = optional('keep') ?? (() => {
    const hub = new THREE.Group();
    box(hub, 0xc4c4bd, 0, 2.3, 0, 3.65, 4.6, 2.25);
    box(hub, PALETTE.edge, 0, 4.64, 0, 3.88, .25, 2.58);
    for (let i = -3; i <= 3; i++) box(hub, PALETTE.cloud, i * .56, 4.92, 1.1, .35, .38, .4);
    for (const j of [-1, 0, 1]) {
      const t = group(hub, j * 1.64, 0, j ? .6 : -.44);
      const h = j ? 4.64 : 5.58;
      const r = j ? .56 : .92;
      cyl(t, j ? 0xc4cbca : PALETTE.edge, 0, h / 2, 0, r, r + .06, h, 12);
      cyl(t, PALETTE.pale, 0, h - .1, 0, r + .08, r + .025, .23, 12);
      for (const a of [-.83, 0, .83]) {
        const w = group(t, Math.sin(a) * r, h - .67, Math.cos(a) * r);
        w.rotation.y = a;
        box(w, PALETTE.slate, 0, 0, 0, .147, .49, .048, .023);
        ball(w, PALETTE.slate, 0, .238, 0, .15, .15, .048);
      }
      cyl(t, PALETTE.blueRoof, 0, h + .44, 0, .056, r + .132, .92, 12);
      ball(t, PALETTE.honey, 0, h + .95, 0, .14, .14, .14);
    }
    for (const dx of [-1, 0, 1]) box(hub, PALETTE.slate, dx * .72, 3.73, 1.14, .28, .81, .08);
    return hub;
  })();
  keep.name = 'court-keep';
  keep.position.set(COURT_LAYOUT.keep.x, COURT_LAYOUT.keep.y, COURT_LAYOUT.keep.z);
  scene.add(keep);

  // Richness Prop 3/7 helper: Wood barrel (also mounted inside supply cart fallback).
  const makeBarrel = () => {
    const c = new THREE.Group();
    cyl(c, PALETTE.oak, 0, .21, 0, .38, .328, .42);
    cyl(c, 0xaa7952, 0, .63, 0, .33, .38, .42);
    for (const h of [.08, .68, .81]) cyl(c, PALETTE.slate, 0, h, 0, .36, .36, .055);
    cyl(c, PALETTE.straw, 0, .835, 0, .31, .31, .02);
    return c;
  };

  // Richness Prop 2/7: Supply cart with strapped cask and crate (2.15 x 1.48 x 1.15, minY=0).
  const cart = optional('cart') ?? (() => {
    const m = new THREE.Group();
    for (const j of [-1, 1]) {
      const wheel = group(m, -.17, .375, j * .49);
      add(wheel, new THREE.TorusGeometry(.318, .057, 8, 16), PALETTE.slate).rotation.y = Math.PI;
      for (let k = 0; k < 4; k++) box(wheel, PALETTE.oak, 0, 0, 0, .56, .049, .058).rotation.z = k * Math.PI / 4;
      ball(wheel, PALETTE.straw, 0, 0, 0, .17, .17, .15);
      bar(m, PALETTE.oak, [.24, .45, j * .26], [1.08, .055, j * .26], .055);
    }
    box(m, PALETTE.oak, -.22, .444, 0, 1.64, .16, .86);
    box(m, 0xbe905f, -.22, .668, 0, 1.62, .25, .85);
    for (const v of [-.93, -.23, .49]) box(m, PALETTE.slate, v, .6, 0, .074, .41, .907);
    const cask = makeBarrel();
    cask.position.set(-.61, .72, 0);
    cask.scale.setScalar(.86);
    m.add(cask);
    box(m, PALETTE.oak, .12, 1.08, 0, .65, .62, .65);
    for (const j of [-1, 1]) box(m, PALETTE.edge, .12 + .16 * j, 1.086, 0, .06, .658, .69);
    return m;
  })();
  cart.name = 'court-supply-cart';
  cart.position.set(COURT_LAYOUT.cart.x, SOIL, COURT_LAYOUT.cart.z);
  cart.rotation.y = COURT_LAYOUT.cart.yaw;
  scene.add(cart);
  ground.contact(COURT_LAYOUT.cart.x, COURT_LAYOUT.cart.z, 1.35, .85);
  aoDecal(COURT_LAYOUT.cart.x, COURT_LAYOUT.cart.z, 2.9, 1.6);

  // Richness Prop 3/7: Standing wood barrels grouped strictly in the West Supply Yard (0.76 x 0.85 x 0.76, minY=0).
  COURT_LAYOUT.barrels.forEach(({ x, z, scale }, index) => {
    const barrel = optional('barrel') ?? makeBarrel();
    barrel.name = `court-barrel-${index}`;
    barrel.position.set(x, SOIL, z);
    barrel.scale.setScalar(scale);
    scene.add(barrel);
    ground.contact(x, z, .55 * scale, .55 * scale);
    aoDecal(x, z, 1.05 * scale, 1.05 * scale);
  });

  // Shared heraldic shield builder for dummy and shield rack.
  const makeShield = (parent: THREE.Object3D, x: number, y: number, z: number, k: number, paint: number) => {
    const s = group(parent, x, y, z);
    s.scale.setScalar(k);
    shape(s, PALETTE.edge, [[-.35, .37], [.35, .37], [.31, -.12], [0, -.4], [-.31, -.12]], .07, 0);
    shape(s, paint, [[-.29, .31], [.29, .31], [.25, -.08], [0, -.33], [-.25, -.08]], .04, .08);
    box(s, PALETTE.honey, 0, .03, .135, .205, .205, .036).rotation.z = Math.PI / 4;
  };

  // Richness Prop 4/7: Straw practice dummy with shield (1.05 x 1.60 x 0.85, minY=0).
  const dummy = optional('dummy') ?? (() => {
    const m = new THREE.Group();
    cyl(m, PALETTE.slate, 0, .07, 0, .31, .423, .14);
    cyl(m, PALETTE.oak, 0, .59, 0, .085, .1, 1.02);
    bar(m, PALETTE.oak, [-.49, .94, 0], [.49, .94, 0], .077);
    cyl(m, PALETTE.straw, 0, .923, 0, .306, .237, .53);
    ball(m, PALETTE.straw, 0, 1.33, 0, .47, .414, .435);
    for (const j of [-1, 1]) {
      cyl(m, PALETTE.oak, j * .43, .956, 0, .068, .068, .23);
      ball(m, PALETTE.slate, j * .085, 1.34, .204, .04, .065, .03);
      ball(m, PALETTE.straw, j * .43, 1.093, 0, .135, .16, .135);
    }
    cyl(m, PALETTE.teal, 0, 1.497, 0, .18, .28, .116);
    ball(m, PALETTE.teal, 0, 1.54, 0, .364, .118, .364);
    makeShield(m, 0, .833, .272, .92, PALETTE.terracotta);
    return m;
  })();
  dummy.name = 'court-dummy';
  dummy.position.set(COURT_LAYOUT.dummy.x, SOIL, COURT_LAYOUT.dummy.z);
  dummy.rotation.y = COURT_LAYOUT.dummy.yaw;
  scene.add(dummy);
  ground.contact(COURT_LAYOUT.dummy.x, COURT_LAYOUT.dummy.z, .75, .58);
  aoDecal(COURT_LAYOUT.dummy.x, COURT_LAYOUT.dummy.z, 1.5, 1.1);

  // Richness Prop 5/7: Three-shield weapon rack (1.76 x 1.10 x 0.65, minY=0).
  const rack = optional('rack') ?? (() => {
    const m = new THREE.Group();
    for (const i of [-1, 1]) {
      box(m, PALETTE.oak, i * .77, .544, 0, .125, 1.088, .155);
      box(m, PALETTE.slate, i * .77, .078, 0, .236, .156, .65);
    }
    box(m, PALETTE.oak, 0, .82, 0, 1.72, .135, .129);
    for (let j = -1; j <= 1; j++) makeShield(m, j * .493, .735, .076, .644, j ? PALETTE.teal : PALETTE.rust);
    return m;
  })();
  rack.name = 'court-shield-rack';
  rack.position.set(COURT_LAYOUT.rack.x, SOIL, COURT_LAYOUT.rack.z);
  rack.rotation.y = COURT_LAYOUT.rack.yaw;
  scene.add(rack);
  ground.contact(COURT_LAYOUT.rack.x, COURT_LAYOUT.rack.z, .95, .5);
  aoDecal(COURT_LAYOUT.rack.x, COURT_LAYOUT.rack.z, 2, .95);

  // Richness Prop 6/7: Twin stone braziers with game-owned reactive flames & point lights.
  const outerFlameMat = new THREE.MeshBasicMaterial({ color: 0xff8522 });
  const centerFlameMat = new THREE.MeshBasicMaterial({ color: 0xffd65b });
  const coreFlameMat = new THREE.MeshBasicMaterial({ color: 0xfff5b7 });
  const braziers: { fire: THREE.Group; light: THREE.PointLight; flareAt: number; wasLit: boolean }[] = [];
  COURT_LAYOUT.braziersXZ.forEach(([x, z], index) => {
    const brazier = optional('brazier') ?? (() => {
      const m = new THREE.Group();
      for (const [y, r, s, h, c] of [
        [.065, .31, .37, .13, PALETTE.slate],
        [.32, .171, .241, .42, PALETTE.ash],
        [.536, .26, .26, .11, PALETTE.edge],
        [.664, .36, .181, .19, PALETTE.slate],
        [.79, .369, .361, .118, PALETTE.edge],
      ] as const) {
        cyl(m, c, 0, y, 0, r, s, h, 8);
      }
      return m;
    })();
    brazier.name = `court-brazier-${index}`;
    brazier.position.set(x, SOIL, z);

    const fire = group(brazier, 0, .83, 0, `court-brazier-flame-${index}`);
    for (let i = -1; i <= 1; i++) {
      const flame = cyl(fire, i ? outerFlameMat : centerFlameMat, i * .1, .153, 0, .006, i ? .096 : .158, i ? .306 : .52, 7);
      flame.rotation.z = -i * .28;
      flame.castShadow = flame.receiveShadow = false;
    }
    const core = ball(fire, coreFlameMat, 0, .106, .116, .14, .238, .1);
    core.castShadow = core.receiveShadow = false;
    fire.scale.setScalar(.84);

    const light = new THREE.PointLight(0xff9b35, 2.2, 3.4, 1.45);
    light.name = `court-brazier-light-${index}`;
    light.position.y = 1.13;
    brazier.add(light);

    scene.add(brazier);
    ground.contact(x, z, .65, .65);
    aoDecal(x, z, 1.25, 1.25);
    braziers.push({ fire, light, flareAt: -10, wasLit: false });
  });

  // Richness Prop 7/7: Perimeter & foreground shrub planters framing the yard strictly outside Z ±0.90 (minY=0).
  const shrubGeo = new THREE.DodecahedronGeometry(.32, 0);
  const makePlanterFallback = () => {
    const m = new THREE.Group();
    box(m, PALETTE.ash, 0, .135, 0, 1.36, .27, .69);
    box(m, PALETTE.edge, 0, .263, 0, 1.4, .056, .74);
    for (const j of [-1, 0, 1]) {
      const bush = add(m, shrubGeo, [0x478575, 0x629777, 0x82a45b][j + 1]!, j * .41, .413, 0, true);
      bush.scale.y = j ? .71 : .88;
      ball(m, j ? PALETTE.honey : PALETTE.pale, j * .41 + .093, .55, .24, .106, .11, .109);
    }
    return m;
  };
  COURT_LAYOUT.plantsXZ.forEach(([x, z], index) => {
    const planter = optional('planter') ?? makePlanterFallback();
    planter.name = `court-planter-${index}`;
    planter.position.set(x, SOIL, z);
    scene.add(planter);
    ground.contact(x, z, .95, .58);
    aoDecal(x, z, 1.9, 1.18);
  });
  COURT_LAYOUT.fgPlanters.forEach(({ x, z, yaw }, index) => {
    const planter = optional('planter') ?? makePlanterFallback();
    planter.name = `court-planter-fg-${index}`;
    planter.position.set(x, SOIL, z);
    planter.rotation.y = yaw;
    scene.add(planter);
    ground.contact(x, z, .95, .58);
    aoDecal(x, z, 1.9, 1.18);
  });

  let settled = false;
  function update(now: StagePicture, time: number, canvas: HTMLCanvasElement) {
    let filled = 0;
    for (const row of now.cells) for (const cell of row) {
      if (!cell.bridge?.filled) continue;
      if (!full || cell.bridge.start === undefined || performance.now() - cell.bridge.start >= IMPACT_MS) filled++;
    }
    canvas.dataset.braziers = String(Math.min(filled, braziers.length));

    for (let i = 0; i < braziers.length; i++) {
      const b = braziers[i]!;
      const lit = filled > i;
      if (!lit) b.flareAt = -10;
      else if (!b.wasLit && settled && full && time > 0) b.flareAt = time;
      b.wasLit = lit;

      if (!full) {
        b.fire.scale.setScalar(lit ? 1.28 : .84);
        b.light.intensity = lit ? 4.6 : 2.2;
      } else {
        const age = time - b.flareAt;
        const flare = lit && b.flareAt >= 0 && age >= 0 && age < .34 ? Math.sin((age / .34) * Math.PI) : 0;
        const flicker = Math.sin(time * 8.5 + i * 2.1) * .055 + Math.sin(time * 14.3 + i) * .025;
        b.fire.scale.setScalar((lit ? 1.28 : .84) * (1 + flicker) + flare * .22);
        b.light.intensity = (lit ? 4.6 : 2.2) * (1 + flicker * 1.6) + flare * 1.4;
      }
    }
    settled = true;

    if (full) {
      for (const { holder, phase } of banners) holder.rotation.y = .04 * Math.sin(time * 1.9 + phase);
    }
  }

  return { update };
}

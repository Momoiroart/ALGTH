// The Train lesson's station (the Owner 00:4x: "make better design than this on station"): a designed stop behind the
// track, built in code in the lesson's toon palette. A paved platform with a kerb and a yellow safety line; a canopy on
// slim columns with a scalloped valance, a hanging clock and a bench; the station house with arched windows, flower boxes,
// a gable clock, a name board, a door with a lit transom and a hipped roof; a water tower, a luggage cart with crates
// (the lesson's own cargo) and a picket fence. Every solid part is merged into one vertex-coloured mesh (one draw call,
// so Low keeps it inside its budget, plan §1.7); the lit windows and the name board are two more meshes, above Low only.
// Fixed scenery, never from the table. The gate and Captain Tao keep a clear space (STATION_CLEAR).
import * as THREE from 'three';

/** The space the station keeps free above the paving and below its eaves: the detector gate and Captain Tao stand here. */
export const STATION_CLEAR = { x0: -1.0, x1: 1.85, z0: -2.45, z1: -0.7, y0: 0.08, y1: 1.75 } as const;

const STONE = 0xd9ccb2, STONE_LIGHT = 0xe6dcc6, GROUT = 0x9c8f7a, KERB = 0xb9a98d, SAFETY = 0xf2c14e;
const WALL = 0xf3e6c8, WALL_SHADE = 0xe3cfa8, BASE = 0xa58f74, TEAL = 0x3f8f8a, NAVY = 0x3a4768, CREAM = 0xfff4dc;
const ROOF = 0xc8664a, ROOF_DARK = 0xa4503a, WOOD = 0x8a6440, WOOD_DARK = 0x6b4a2f, IRON = 0x4a5568, GLASS = 0x5b4b3c;
const CRATE = 0xe8c27a, LEAF = 0x5f9f5a, LIT = 0xffd98a;
const FLOWERS = [0xf6b6c8, 0xfff1a8, 0xc9b6f6, 0xffffff] as const;

/** Collects parts in world space with a colour each, then merges them into one non-indexed geometry with vertex colours. */
class Parts {
  private positions: number[] = []; private normals: number[] = []; private colors: number[] = [];
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler();
  add(geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (!flat.attributes.normal) flat.computeVertexNormals();
    this.m.compose(new THREE.Vector3(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    flat.applyMatrix4(this.m);
    const c = new THREE.Color(color); const pos = flat.attributes.position!, nor = flat.attributes.normal!;
    for (let i = 0; i < pos.count; i++) {
      this.positions.push(pos.getX(i), pos.getY(i), pos.getZ(i)); this.normals.push(nor.getX(i), nor.getY(i), nor.getZ(i)); this.colors.push(c.r, c.g, c.b);
    }
    if (flat !== geometry) flat.dispose(); geometry.dispose();
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: number, rx = 0, ry = 0, rz = 0) { this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); }
  /** A cylinder standing up (axis y), or facing the camera with `facing` (axis z). */
  cyl(r: number, h: number, x: number, y: number, z: number, color: number, facing = false, seg = 16, rTop = r) { this.add(new THREE.CylinderGeometry(rTop, r, h, seg), color, x, y, z, facing ? Math.PI / 2 : 0); }
  get count() { return this.positions.length / 3; }
  build(): THREE.BufferGeometry {
    const made = new THREE.BufferGeometry();
    made.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    made.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    made.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    made.computeBoundingSphere(); return made;
  }
}

/** A hipped roof: eaves w × d at y = 0, the ridge h above, running along x. */
const hipRoof = (w: number, d: number, h: number) => {
  const r = Math.max(0, w / 2 - d / 2);
  const a = [-w / 2, 0, d / 2], b = [w / 2, 0, d / 2], c = [w / 2, 0, -d / 2], e = [-w / 2, 0, -d / 2], p = [-r, h, 0], q = [r, h, 0];
  const tris = [a, b, q, a, q, p, c, e, p, c, p, q, b, c, q, e, a, p];
  const made = new THREE.BufferGeometry(); made.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3)); made.computeVertexNormals(); return made;
};
/** A gable triangle facing the camera: base w, height h, depth d. */
const gable = (w: number, h: number, d: number) => { const shape = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]); const made = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }); made.translate(0, 0, -d / 2); return made; };
/** A round arch (half disc) facing the camera. */
const arch = (r: number, d: number) => new THREE.CylinderGeometry(r, r, d, 16, 1, false, -Math.PI / 2, Math.PI);

/** A clock face toward the camera at (x, y, z): rim, face, hour marks, and hands at ten past ten. */
const clock = (parts: Parts, x: number, y: number, z: number, r: number, twoSided: boolean) => {
  parts.cyl(r, 0.08, x, y, z, NAVY, true, 24);
  for (const side of twoSided ? [1, -1] : [1]) {
    const fz = z + side * 0.042;
    parts.cyl(r * 0.84, 0.006, x, y, fz, CREAM, true, 24);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; parts.box(0.012, i % 3 ? 0.02 : 0.04, 0.008, x + Math.sin(a) * r * 0.68, y + Math.cos(a) * r * 0.68, fz + side * 0.004, NAVY, 0, 0, -a); }
    parts.box(0.022, r * 0.45, 0.008, x - Math.sin(1.05) * r * 0.2, y + Math.cos(1.05) * r * 0.2, fz + side * 0.008, NAVY, 0, 0, 1.05);
    parts.box(0.016, r * 0.66, 0.008, x + Math.sin(0.35) * r * 0.3, y + Math.cos(0.35) * r * 0.3, fz + side * 0.009, NAVY, 0, 0, -0.35);
  }
};

/** The name board: a navy board with a train pictogram between two lanterns (no words, so it reads in Thai and English). */
const boardTexture = (): THREE.CanvasTexture | null => {
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  const g = canvas?.getContext('2d'); if (!canvas || !g) return null;
  canvas.width = 512; canvas.height = 96;
  g.fillStyle = '#3a4768'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#fff4dc'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 80);
  g.fillStyle = '#fff4dc';
  // The engine and two cars.
  g.fillRect(170, 34, 60, 30); g.fillRect(212, 22, 18, 14); g.fillRect(178, 24, 10, 12); g.fillRect(238, 38, 46, 26); g.fillRect(292, 38, 46, 26);
  for (const cx of [184, 216, 252, 270, 306, 324]) { g.beginPath(); g.arc(cx, 68, 7, 0, Math.PI * 2); g.fill(); }
  g.fillRect(150, 76, 212, 4);
  // A lantern at each end (the Lantern Night line).
  for (const cx of [70, 442]) { g.fillStyle = '#ffd98a'; g.beginPath(); g.ellipse(cx, 50, 16, 22, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff4dc'; g.fillRect(cx - 10, 24, 20, 5); g.fillRect(cx - 10, 72, 20, 5); }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
};

export interface Station { solid: THREE.Mesh; lit: THREE.Mesh; board: THREE.Mesh | null; dispose(): void }

/** Builds the station; `toon` is the stage's toon material maker (the solid mesh takes the vertex colours). */
export function buildStation(toon: (color: number) => THREE.MeshToonMaterial): Station {
  const s = new Parts(); const lit = new Parts();

  // 1. The platform: grout, a checker of stone tiles, the kerb along the track and its yellow safety line.
  s.box(17, 0.03, 1.8, 1, 0, -1.67, GROUT);
  s.box(17, 0.07, 0.17, 1, 0.035, -0.865, KERB); s.box(17, 0.008, 0.06, 1, 0.074, -0.88, SAFETY);
  for (let row = 0; row < 3; row++) for (let col = 0; col < 34; col++) s.box(0.46, 0.012, 0.46, -7.25 + col * 0.5, 0.021, -1.2 - row * 0.5, (row + col) % 2 ? STONE : STONE_LIGHT);
  s.box(17, 0.05, 0.1, 1, 0.025, -2.6, KERB);

  // 2. The canopy right of the house: three slim columns at the back, a teal roof sloping toward the track over a cream
  // soffit, a scalloped valance along the front, a clock hanging under it and a bench.
  const CX = 7.2, CW = 3.6;
  for (const x of [CX - 1.6, CX, CX + 1.6]) {
    s.box(0.18, 0.08, 0.18, x, 0.07, -2.2, NAVY); s.cyl(0.055, 1.95, x, 1.05, -2.2, NAVY, false, 10); s.box(0.16, 0.08, 0.16, x, 2.02, -2.2, NAVY);
    s.box(0.04, 0.04, 0.9, x, 1.88, -1.8, NAVY, -0.5);
  }
  s.box(CW + 0.2, 0.06, 1.75, CX, 2.12, -1.5, TEAL, 0.1); s.box(CW, 0.03, 1.65, CX, 2.075, -1.5, CREAM, 0.1);
  s.box(CW + 0.2, 0.1, 0.04, CX, 2.02, -0.63, TEAL);
  for (let i = 0; i < 20; i++) s.cyl(0.085, 0.02, CX - CW / 2 + 0.1 + i * (CW - 0.2) / 19, 1.965, -0.62, i % 2 ? CREAM : WALL_SHADE, true, 12);
  s.cyl(0.012, 0.22, CX - 0.8, 1.9, -1.2, IRON, false, 6); clock(s, CX - 0.8, 1.66, -1.2, 0.17, true);
  const bench = (x: number, z: number) => {
    for (const dx of [-0.38, 0.38]) { s.box(0.05, 0.3, 0.05, x + dx, 0.15, z + 0.08, IRON); s.box(0.05, 0.55, 0.05, x + dx, 0.27, z - 0.1, IRON); }
    for (const dz of [-0.07, 0.03, 0.13]) s.box(0.92, 0.035, 0.08, x, 0.31, z + dz, WOOD);
    for (const dy of [0.44, 0.53]) s.box(0.92, 0.07, 0.025, x, dy, z - 0.12, WOOD);
  };
  bench(CX + 0.8, -1.95);

  // 3. The station house behind Tao: a stone base, cream walls with corner pilasters, a teal cornice and a hipped roof with a
  // chimney; a gable in the middle with a clock, the name board, a door with a lit arched transom and wall lanterns, and
  // two arched windows each side with flower boxes.
  const HX = 2.7, HZ = -3.3, FRONT = -2.65;
  s.box(5.3, 0.3, 1.4, HX, 0.15, HZ, BASE); s.box(5.2, 1.45, 1.3, HX, 1.025, HZ, WALL);
  for (const x of [HX - 2.55, HX + 2.55]) s.box(0.16, 1.45, 0.1, x, 1.025, FRONT + 0.02, WALL_SHADE);
  s.box(5.45, 0.12, 1.5, HX, 1.81, HZ, TEAL);
  s.add(hipRoof(5.8, 1.95, 0.78), ROOF, HX, 1.87, HZ); s.box(5.8 - 1.95, 0.06, 0.08, HX, 2.65, HZ, ROOF_DARK);
  s.box(0.28, 0.6, 0.28, HX + 1.6, 2.35, -3.65, BASE); s.box(0.34, 0.06, 0.34, HX + 1.6, 2.66, -3.65, ROOF_DARK);
  // The middle bay steps forward and carries the gable.
  const BAY = -2.5, BF = BAY + 0.2;
  s.box(1.6, 1.45, 0.3, HX, 1.025, BAY + 0.05, WALL); s.box(1.7, 0.12, 0.42, HX, 1.81, BAY + 0.05, TEAL);
  s.add(gable(1.6, 0.72, 0.3), WALL, HX, 1.87, BAY + 0.05);
  const pitch = Math.atan2(0.72, 0.8), slope = Math.hypot(0.8, 0.72) + 0.16;
  for (const side of [-1, 1]) s.box(slope, 0.07, 0.46, HX + side * 0.4, 1.87 + 0.36 + 0.04, BAY + 0.05, ROOF, 0, 0, -side * pitch);
  clock(s, HX, 2.17, BF + 0.04, 0.17, false);
  s.box(1.5, 0.28, 0.05, HX, 1.6, BF + 0.025, NAVY);
  // The door: frame, two leaves, the arched transom (lit), the step.
  s.box(0.74, 0.92, 0.05, HX, 0.76, BF + 0.02, TEAL); s.add(arch(0.37, 0.05), TEAL, HX, 1.22, BF + 0.02, Math.PI / 2);
  for (const dx of [-0.15, 0.15]) s.box(0.28, 0.84, 0.05, HX + dx, 0.72, BF + 0.03, WOOD);
  s.add(arch(0.29, 0.05), GLASS, HX, 1.22, BF + 0.03, Math.PI / 2); lit.add(arch(0.27, 0.01), LIT, HX, 1.22, BF + 0.057, Math.PI / 2);
  s.box(0.95, 0.06, 0.25, HX, 0.03, BF + 0.12, KERB);
  for (const dx of [-0.58, 0.58]) { s.box(0.1, 0.16, 0.1, HX + dx, 1.18, BF + 0.06, IRON); lit.box(0.07, 0.11, 0.02, HX + dx, 1.18, BF + 0.1215, LIT); s.box(0.12, 0.03, 0.12, HX + dx, 1.275, BF + 0.06, IRON); }
  // The windows: teal frame and arch, glass (lit above Low), a cross bar, a sill and a flower box.
  for (const x of [HX - 1.95, HX - 1.15, HX + 1.15, HX + 1.95]) {
    s.box(0.5, 0.62, 0.05, x, 0.98, FRONT + 0.01, TEAL); s.add(arch(0.25, 0.05), TEAL, x, 1.29, FRONT + 0.01, Math.PI / 2);
    s.box(0.4, 0.56, 0.05, x, 0.98, FRONT + 0.02, GLASS); s.add(arch(0.2, 0.05), GLASS, x, 1.27, FRONT + 0.02, Math.PI / 2);
    lit.box(0.36, 0.52, 0.01, x, 0.98, FRONT + 0.05, LIT); lit.add(arch(0.18, 0.01), LIT, x, 1.27, FRONT + 0.05, Math.PI / 2);
    s.box(0.03, 0.56, 0.02, x, 0.98, FRONT + 0.065, TEAL); s.box(0.4, 0.03, 0.02, x, 1.06, FRONT + 0.065, TEAL);
    s.box(0.58, 0.04, 0.12, x, 0.66, FRONT + 0.06, CREAM);
    s.box(0.52, 0.13, 0.14, x, 0.57, FRONT + 0.09, WOOD_DARK); s.box(0.5, 0.05, 0.12, x, 0.655, FRONT + 0.09, LEAF);
    for (let i = 0; i < 5; i++) s.add(new THREE.IcosahedronGeometry(0.045, 0), FLOWERS[(i + Math.round(x * 2)) % 4]!, x - 0.2 + i * 0.1, 0.7, FRONT + 0.1 + (i % 2) * 0.03);
  }

  // 4. The water tower at the far left: four legs with braces, a banded wooden tank, a cone roof and the spout.
  const TX = -6.4, TZ = -3.0;
  for (const [dx, dz] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]] as const) s.box(0.08, 1.32, 0.08, TX + dx, 0.66, TZ + dz, WOOD_DARK, dz * 0.12, 0, -dx * 0.12);
  for (const dz of [-0.36, 0.36]) s.box(0.78, 0.05, 0.04, TX, 0.7, TZ + dz, WOOD_DARK);
  s.box(0.95, 0.06, 0.95, TX, 1.32, TZ, WOOD_DARK);
  s.cyl(0.55, 0.72, TX, 1.7, TZ, WOOD, false, 20);
  for (const y of [1.45, 1.95]) s.cyl(0.565, 0.05, TX, y, TZ, IRON, false, 20);
  s.add(new THREE.ConeGeometry(0.64, 0.38, 20), ROOF, TX, 2.25, TZ);
  s.box(0.08, 0.08, 0.6, TX + 0.25, 1.55, TZ + 0.75, NAVY, -0.5);

  // 5. The luggage cart left of the gate with the day's crates and a mail sack, and a barrel by the fence.
  const LX = -2.75, LZ = -1.75;
  s.box(1.0, 0.06, 0.52, LX, 0.24, LZ, WOOD_DARK);
  for (const [dx, dz] of [[-0.36, 0.27], [0.36, 0.27], [-0.36, -0.27], [0.36, -0.27]] as const) s.cyl(0.1, 0.04, LX + dx, 0.1, LZ + dz, IRON, true, 12);
  s.box(0.04, 0.5, 0.04, LX - 0.52, 0.48, LZ, IRON, 0, 0, 0.3);
  for (const [dx, dy, ry] of [[-0.2, 0.43, 0.1], [0.18, 0.43, -0.15], [-0.02, 0.75, 0.3]] as const) { s.box(0.32, 0.32, 0.3, LX + dx, dy, LZ, CRATE, 0, ry); s.box(0.33, 0.04, 0.31, LX + dx, dy, LZ, WOOD, 0, ry); }
  s.add(new THREE.IcosahedronGeometry(0.2, 1), CREAM, LX + 0.38, 0.38, LZ - 0.05, 0, 0, 0, 1, 0.8, 0.9);
  s.cyl(0.2, 0.46, -3.75, 0.23, -2.2, WOOD, false, 14); for (const y of [0.1, 0.36]) s.cyl(0.21, 0.035, -3.75, y, -2.2, IRON, false, 14);

  // 6. A white picket fence along the back of the platform, either side of the house.
  const fence = (from: number, to: number) => {
    const n = Math.floor((to - from) / 0.2);
    for (let i = 0; i <= n; i++) { const x = from + i * 0.2; s.box(0.06, 0.42, 0.03, x, 0.24, -2.52, CREAM); s.add(new THREE.ConeGeometry(0.045, 0.07, 4), CREAM, x, 0.485, -2.52, 0, Math.PI / 4); }
    for (const y of [0.16, 0.34]) s.box(to - from + 0.06, 0.04, 0.025, (from + to) / 2, y, -2.545, CREAM);
  };
  fence(-5.4, HX - 2.75); fence(HX + 2.75, 9.4);

  const solidMaterial = toon(0xffffff); solidMaterial.vertexColors = true;
  const solid = new THREE.Mesh(s.build(), solidMaterial);
  const litGeometry = lit.build(); const litMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });
  const litMesh = new THREE.Mesh(litGeometry, litMaterial);
  const texture = boardTexture(); let board: THREE.Mesh | null = null;
  if (texture) { board = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.24), new THREE.MeshBasicMaterial({ map: texture })); board.position.set(HX, 1.6, BF + 0.058); }
  return {
    solid, lit: litMesh, board,
    dispose() { solid.geometry.dispose(); litGeometry.dispose(); litMaterial.dispose(); if (board) { board.geometry.dispose(); (board.material as THREE.Material).dispose(); } texture?.dispose(); },
  };
}

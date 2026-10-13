// The Train lesson's station (the Owner 00:4x: "make better design than this on station"; 00:53: "not lazy model"). The
// buildings and props are GPT's overnight Meshy art (island-assets/provenance.json): the station building, a canopy, the
// detector frame, plant clusters and a signal, from one shared-atlas library. Each part is placed here, baked and merged
// into ONE mesh with the library's one material (one draw call on every tier, plan §1.7: Low ≤ 60). The ground stays
// code: a paved platform with a kerb and a yellow safety line, and a picket fence, merged into one vertex-coloured mesh.
// Fixed scenery, never from the table. The gate passage and Captain Tao keep a clear space (STATION_CLEAR).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** The space the ground keeps free: the detector gate and Captain Tao stand here. */
export const STATION_CLEAR = { x0: -1.0, x1: 1.85, z0: -2.45, z1: -0.7, y0: 0.08, y1: 1.75 } as const;

export type StationPart = 'station-building' | 'canopy' | 'detector' | 'plants' | 'signal';
/** Where each library part stands: its centre on the ground at (x, z), scaled to `width` along x, turned by `ry`. */
export interface Placement { part: StationPart; x: number; z: number; width: number; ry?: number }

/** The detector frame over the track, centred on the gate (train3d's GATE_X, GATE_Z). */
export const DETECTOR_AT = { x: 0, z: -0.62, width: 2.1 } as const;
export const STATION_ART: readonly Placement[] = [
  { part: 'station-building', x: 2.9, z: -3.7, width: 4.2 },
  { part: 'canopy', x: 7.3, z: -1.75, width: 3.9 },
  { part: 'detector', ...DETECTOR_AT },
  { part: 'signal', x: -7.4, z: -1.0, width: 0.55 },
  // Plant clusters behind the platform and at its ends, never in front of the track.
  { part: 'plants', x: -5.6, z: -3.0, width: 2.2 },
  { part: 'plants', x: -2.6, z: -3.6, width: 1.9, ry: 1.2 },
  { part: 'plants', x: -9.0, z: -3.4, width: 2.4, ry: 2.4 },
  { part: 'plants', x: 10.2, z: -3.2, width: 2.3, ry: 0.6 },
  { part: 'plants', x: 6.4, z: -4.4, width: 2.0, ry: 3.4 },
];

const STONE = 0xd9ccb2, STONE_LIGHT = 0xe6dcc6, GROUT = 0x9c8f7a, KERB = 0xb9a98d, SAFETY = 0xf2c14e, CREAM = 0xfff4dc;

/** Collects code-made ground parts in world space with a colour each, merged into one non-indexed vertex-coloured geometry. */
class Parts {
  private positions: number[] = []; private normals: number[] = []; private colors: number[] = [];
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler();
  add(geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number, ry = 0) {
    const flat = geometry.toNonIndexed();
    this.m.compose(new THREE.Vector3(x, y, z), this.q.setFromEuler(this.e.set(0, ry, 0)), new THREE.Vector3(1, 1, 1));
    flat.applyMatrix4(this.m);
    const c = new THREE.Color(color); const pos = flat.attributes.position!, nor = flat.attributes.normal!;
    for (let i = 0; i < pos.count; i++) { this.positions.push(pos.getX(i), pos.getY(i), pos.getZ(i)); this.normals.push(nor.getX(i), nor.getY(i), nor.getZ(i)); this.colors.push(c.r, c.g, c.b); }
    flat.dispose(); geometry.dispose();
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: number) { this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z); }
  build(): THREE.BufferGeometry {
    const made = new THREE.BufferGeometry();
    made.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    made.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    made.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    made.computeBoundingSphere(); return made;
  }
}

/** The platform and fence: one vertex-coloured mesh (flat ground pieces, not buildings). */
export function buildGround(toon: (color: number) => THREE.MeshToonMaterial): THREE.Mesh {
  const s = new Parts();
  s.box(17, 0.03, 1.8, 1, 0, -1.67, GROUT);
  s.box(17, 0.07, 0.17, 1, 0.035, -0.865, KERB); s.box(17, 0.008, 0.06, 1, 0.074, -0.88, SAFETY);
  for (let row = 0; row < 3; row++) for (let col = 0; col < 34; col++) s.box(0.46, 0.012, 0.46, -7.25 + col * 0.5, 0.021, -1.2 - row * 0.5, (row + col) % 2 ? STONE : STONE_LIGHT);
  s.box(17, 0.05, 0.1, 1, 0.025, -2.6, KERB);
  // A picket fence along the back of the platform, either side of the station building.
  const fence = (from: number, to: number) => {
    const n = Math.floor((to - from) / 0.2);
    for (let i = 0; i <= n; i++) { const x = from + i * 0.2; s.box(0.06, 0.42, 0.03, x, 0.24, -2.52, CREAM); s.add(new THREE.ConeGeometry(0.045, 0.07, 4), CREAM, x, 0.485, -2.52, Math.PI / 4); }
    for (const y of [0.16, 0.34]) s.box(to - from + 0.06, 0.04, 0.025, (from + to) / 2, y, -2.545, CREAM);
  };
  fence(-7.2, -0.2); fence(5.5, 9.2);
  const material = toon(0xffffff); material.vertexColors = true;
  return new THREE.Mesh(s.build(), material);
}

/** One library part's first mesh, as a plain float geometry baked into the library's space (gltfpack quantizes attributes). */
const partGeometry = (library: THREE.Object3D, part: StationPart): { geometry: THREE.BufferGeometry; material: THREE.Material } => {
  const node = library.getObjectByName(part); let mesh: THREE.Mesh | undefined;
  node?.traverse(each => { if (!mesh && (each as THREE.Mesh).isMesh) mesh = each as THREE.Mesh; });
  if (!mesh) throw new Error(`station library has no ${part}`);
  const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  const made = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv', 'color'] as const) {
    const attr = source.getAttribute(name); if (!attr) continue;
    const out = new Float32Array(attr.count * attr.itemSize);
    for (let i = 0; i < attr.count; i++) for (let j = 0; j < attr.itemSize; j++) out[i * attr.itemSize + j] = attr.getComponent(i, j);
    made.setAttribute(name, new THREE.BufferAttribute(out, attr.itemSize));
  }
  if (source !== mesh.geometry) source.dispose();
  made.applyMatrix4(mesh.matrixWorld);
  return { geometry: made, material: mesh.material as THREE.Material };
};

export interface StationArt { geometry: THREE.BufferGeometry; material: THREE.Material; boxes: Partial<Record<StationPart, THREE.Box3>> }

/**
 * Places every part of the library (STATION_ART), bakes the placements and merges them into one geometry with the
 * library's one material. `boxes` holds where the first copy of each part ended up (the gate's lamp sits on the detector).
 * The library's own geometry is not touched (it is shared by the model cache).
 */
export function mergeStationArt(library: THREE.Object3D, placements: readonly Placement[] = STATION_ART): StationArt {
  library.updateMatrixWorld(true);
  const pieces: THREE.BufferGeometry[] = []; const boxes: StationArt['boxes'] = {}; let material: THREE.Material | null = null;
  const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const up = new THREE.Vector3(0, 1, 0);
  for (const at of placements) {
    const { geometry, material: own } = partGeometry(library, at.part); material ??= own;
    geometry.computeBoundingBox(); const box = geometry.boundingBox!; const size = box.getSize(new THREE.Vector3()); const centre = box.getCenter(new THREE.Vector3());
    const scale = at.width / Math.max(size.x, 1e-6);
    geometry.translate(-centre.x, -box.min.y, -centre.z);
    geometry.applyMatrix4(m.compose(new THREE.Vector3(at.x, 0, at.z), q.setFromAxisAngle(up, at.ry ?? 0), new THREE.Vector3(scale, scale, scale)));
    geometry.computeBoundingBox(); boxes[at.part] ??= geometry.boundingBox!.clone();
    pieces.push(geometry);
  }
  const merged = mergeGeometries(pieces, false); pieces.forEach(each => each.dispose());
  if (!merged || !material) throw new Error('station art did not merge');
  merged.computeBoundingSphere();
  return { geometry: merged, material, boxes };
}

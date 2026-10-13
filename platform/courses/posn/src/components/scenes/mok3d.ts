// Mok, the fog's cloud, in 3D as close to his approved 2D master as a cloud can be (the Owner 11 Oct 12:45: "i love his
// 2d design more"; lantern-art FriendArt mok): a pale blue-grey cloud (#dce4ed) with a blue outline (#7e91ab), the fog
// wisps trailing at his sides (#c2cddd), the white highlight on his top left, his slanted brows and the master's eyes with
// their glints. His face follows the mark (the Owner 12:45): calm as drawn; unhappy when a fitting answer blows his fog
// back; happy (a pleased little bounce) when the answer is look again, because he gets to stay longer; away (dizzy and
// sad) when the end check fits. Cannot check and saved never change it. Plain three.js, a handful of draw calls.
import * as THREE from 'three';

export type MokFace = 'calm' | 'unhappy' | 'happy' | 'away';
export interface Mok3D {
  group: THREE.Group;
  /** Sets the expression (held until the next call). */
  face(next: MokFace): void;
  /** Blinks, breathes and bounces; call once per rendered frame. */
  tick(dt: number): void;
  dispose(): void;
}

/** The master's colours: the cloud, its outline, the fog wisps, the ink of his face. */
const BODY = 0xdce4ed, OUTLINE = 0x7e91ab, WISP = 0xc2cddd, INK = 0x293442, BROW = 0x556881, SHINE = 0xffffff;
/** Seconds between blinks, and how long one lasts. */
const BLINK_EVERY = 3.6, BLINK_FOR = 0.13;
/** The cloud as the master draws it: a wide body with bumps along its top (x, y, radius), flattened in depth. */
const PUFFS = [[0, -0.05, 0.62], [-0.48, -0.12, 0.42], [0.5, -0.1, 0.44], [-0.3, 0.3, 0.36], [0.06, 0.4, 0.4], [0.42, 0.28, 0.34]] as const;
const DEPTH = 0.62;

export function createMok(toon: (color: number) => THREE.Material): Mok3D {
  const group = new THREE.Group();
  const made: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(thing: T) => { made.push(thing); return thing; };
  const place = new THREE.Object3D();
  const set = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, rz = 0) => {
    place.position.set(x, y, z); place.rotation.set(0, 0, rz); place.scale.set(sx, sy, sz); place.updateMatrix(); mesh.setMatrixAt(i, place.matrix); mesh.instanceMatrix.needsUpdate = true;
  };
  const ball = keep(new THREE.SphereGeometry(1, 22, 16));
  // The body and its outline: each puff drawn again a little larger from the back, so the union carries one blue line.
  const outlineMat = keep(new THREE.MeshBasicMaterial({ color: OUTLINE, side: THREE.BackSide }));
  const hull = new THREE.InstancedMesh(ball, outlineMat, PUFFS.length); group.add(hull);
  const bodyMat = toon(BODY) as THREE.MeshToonMaterial; bodyMat.emissive = new THREE.Color(0x96a2b4);
  const body = new THREE.InstancedMesh(ball, bodyMat, PUFFS.length); group.add(body);
  PUFFS.forEach(([x, y, r], i) => { set(body, i, x, y, 0, r, r, r * DEPTH); set(hull, i, x, y, 0, r + 0.05, r + 0.05, r * DEPTH + 0.05); });
  // The fog wisps trailing at his sides (the master's fog-tail), and his white highlight on the top left.
  // Unlit, so the wisps read as pale fog and never as dark shaded blobs.
  const wisps = new THREE.InstancedMesh(ball, keep(new THREE.MeshBasicMaterial({ color: WISP })), 4); group.add(wisps);
  set(wisps, 0, -0.98, -0.02, -0.12, 0.26, 0.16, 0.12, 0.4); set(wisps, 1, -0.92, -0.32, -0.1, 0.22, 0.13, 0.1, -0.3);
  set(wisps, 2, 0.98, 0.04, -0.12, 0.25, 0.15, 0.12, -0.4); set(wisps, 3, 0.9, -0.3, -0.1, 0.2, 0.12, 0.1, 0.3);
  const highlight = new THREE.Mesh(ball, keep(new THREE.MeshBasicMaterial({ color: SHINE, transparent: true, opacity: 0.7 })));
  highlight.scale.set(0.12, 0.05, 0.03); highlight.position.set(-0.36, 0.42, 0.24); highlight.rotation.z = 0.7; group.add(highlight);

  // His face, on the front of the middle puff: eyes, glints and brows in one mesh, the mouth as an arc.
  const FRONT = 0.4;
  const face = new THREE.InstancedMesh(ball, keep(new THREE.MeshBasicMaterial({ color: 0xffffff })), 6); group.add(face);
  [INK, INK, SHINE, SHINE, BROW, BROW].forEach((color, i) => face.setColorAt(i, new THREE.Color(color)));
  const arc = keep(new THREE.TorusGeometry(0.06, 0.012, 6, 16, Math.PI));
  const inkMat = keep(new THREE.MeshBasicMaterial({ color: INK }));
  const mouth = new THREE.Mesh(arc, inkMat); group.add(mouth);
  // Happy eyes are arcs (the master's "fits" eyes: ^ ^), shown only for the happy face.
  const happyEyes = [new THREE.Mesh(arc, inkMat), new THREE.Mesh(arc, inkMat)];
  happyEyes.forEach((eye, i) => { eye.position.set(i ? 0.15 : -0.15, 0.07, FRONT + 0.005); eye.scale.setScalar(0.62); eye.visible = false; group.add(eye); });

  let current: MokFace = 'calm'; let clock = 0; let open = 1; let bounce = 0;
  const draw = () => {
    const happy = current === 'happy'; const down = current === 'unhappy' || current === 'away';
    // Eyes: the master's tall ovals with a glint; squeezed when unhappy or blown away; the ^ ^ instead when happy.
    const tall = 0.06 * open * (down ? 0.55 : 1);
    for (const [i, side] of [[0, -1], [1, 1]] as const) {
      set(face, i, side * 0.15, 0.08, FRONT, happy ? 0.001 : 0.042, happy ? 0.001 : Math.max(0.006, tall), 0.02);
      const glint = !happy && open > 0.5 ? 0.014 : 0.001;
      set(face, 2 + i, side * 0.15 + 0.012, 0.1, FRONT + 0.012, glint, glint, 0.01);
    }
    happyEyes.forEach(eye => { eye.visible = happy; });
    // Brows: the master's slant (inner ends low: a stern little cloud); raised in the middle when unhappy (worried);
    // lifted and softened when happy.
    const browTilt = down ? -0.45 : happy ? 0.1 : 0.35;
    for (const [i, side] of [[4, -1], [5, 1]] as const) set(face, i, side * 0.16, happy ? 0.22 : 0.19, FRONT - 0.01, 0.07, 0.014, 0.02, side * browTilt);
    // Mouth: the master's small downturned pout when calm; a deeper frown when unhappy or away; a wide smile when happy.
    mouth.position.set(0, down ? -0.07 : -0.04, FRONT + 0.004);
    mouth.rotation.z = happy ? Math.PI : 0;
    mouth.scale.set(happy ? 1.3 : 0.8, happy ? 1.2 : down ? 0.7 : 0.45, 1);
  };
  draw();

  return {
    group,
    face(next) {
      if (next === current) return; current = next;
      // The bounce belongs to the happy face only: any other face stops it (it must not carry into the next beat's act).
      if (next === 'happy') bounce = 0.6; else if (bounce) { bounce = 0; group.scale.setScalar(1); }
      draw();
    },
    tick(dt) {
      clock += dt;
      const next = clock % BLINK_EVERY < BLINK_FOR ? 0.1 : 1;
      if (next !== open) { open = next; draw(); }
      // A pleased little bounce when he is happy (a squash and stretch, then still).
      if (bounce > 0) {
        bounce = Math.max(0, bounce - dt); const s = Math.sin(bounce * 21) * 0.05;
        group.scale.set(1 + s, 1 - s, 1); if (!bounce) group.scale.setScalar(1);
      }
    },
    dispose() { made.forEach(each => each.dispose()); },
  };
}

/** The cloud's width in the garden, matching the drawn Mok it replaces (puffs and wisps span about 2.2). */
const MODEL_WIDTH = 2.2;
/**
 * The reworked Mok (GPT's characters-r2, the Owner 12 Oct: "use the reworked model"): a full-volume cloud model whose
 * face is painted in its texture. Its reactions are body language on the same beats as the drawn Mok: calm breathes;
 * happy bounces (the squash and stretch the drawn one has); unhappy and away sink and lean back, a little smaller.
 * `model` is the parsed scene, shared by later mounts: it is cloned here and never freed.
 */
export function createMokModel(model: THREE.Object3D, toon: (color: number) => THREE.Material, glow = 0.3): Mok3D {
  const group = new THREE.Group(); const body = model.clone(true); const painted: THREE.Material[] = [];
  body.traverse(node => {
    const mesh = node as THREE.Mesh; if (!mesh.isMesh) return;
    const before = mesh.material as THREE.MeshStandardMaterial; const made = toon(0xffffff) as THREE.MeshToonMaterial;
    made.map = before.map ?? null; if (!before.map) made.color.copy(before.color ?? new THREE.Color(BODY));
    // A cloud reads pale: its own colours glow a little so the toon bands never turn it grey.
    made.emissiveMap = made.map; made.emissive = new THREE.Color(0xffffff); made.emissiveIntensity = glow;
    mesh.material = made; painted.push(made);
  });
  const box = new THREE.Box3().setFromObject(body); const size = box.getSize(new THREE.Vector3()); const centre = box.getCenter(new THREE.Vector3());
  const scale = MODEL_WIDTH / Math.max(size.x, 1e-6); body.scale.setScalar(scale); body.position.copy(centre).multiplyScalar(-scale);
  group.add(body);
  let current: MokFace = 'calm'; let clock = 0; let bounce = 0; let sink = 0;
  return {
    group,
    face(next) {
      if (next === current) return; current = next;
      // The bounce belongs to the happy face only, as with the drawn Mok.
      bounce = next === 'happy' ? 0.6 : 0;
      if (!bounce) group.scale.setScalar(1);
    },
    tick(dt) {
      clock += dt;
      // Sinking and leaning back eases in and out (unhappy and away), a soft breath otherwise.
      const want = current === 'unhappy' || current === 'away' ? 1 : 0;
      sink += (want - sink) * Math.min(1, dt * 8);
      body.position.y = -centre.y * scale - sink * 0.08 + Math.sin(clock * 1.6) * 0.015;
      body.rotation.z = sink * 0.14; body.rotation.x = -sink * 0.1;
      if (bounce > 0) {
        bounce = Math.max(0, bounce - dt); const s = Math.sin(bounce * 21) * 0.05;
        group.scale.set(1 + s, 1 - s, 1); if (!bounce) group.scale.setScalar(1);
      } else if (sink > 0.01) group.scale.setScalar(1 - sink * 0.06);
      else if (group.scale.x !== 1) group.scale.setScalar(1);
    },
    dispose() { painted.forEach(each => each.dispose()); },
  };
}

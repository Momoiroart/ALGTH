// Mok, the fog's cloud (the Owner 11 Oct 10:03: "more cute element on our main char ... the cloud it face and expression
// is focus"): a 3D cloud with big glossy eyes, blush and a small mouth. He blinks on his own, smiles while calm, goes "whoa"
// (eyes round and wide, mouth an "o") when a fitting answer blows his fog back, and is happy when he floats away at the end.
// A look-again or a cannot-check answer never changes his face (he never gloats). Plain three.js, a few draw calls.
import * as THREE from 'three';

export type MokFace = 'calm' | 'whoa' | 'happy';
export interface Mok3D {
  group: THREE.Group;
  /** Sets the expression (held until the next call). */
  face(next: MokFace): void;
  /** Blinks and breathes; call from the idle tick. */
  tick(dt: number): void;
  dispose(): void;
}

const BODY = 0xf3f4fb, EYE = 0x2f2438, CHEEK = 0xf6a8bd, SHINE = 0xffffff;
/** Seconds between blinks, and how long one lasts. */
const BLINK_EVERY = 3.6, BLINK_FOR = 0.13;

export function createMok(toon: (color: number) => THREE.Material, model?: THREE.Object3D): Mok3D {
  const group = new THREE.Group();
  const made: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(thing: T) => { made.push(thing); return thing; };
  const place = new THREE.Object3D();
  // The face's dots (set once they exist): their z follows the body's front surface.
  let faceDots: THREE.InstancedMesh | null = null;
  const set = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    place.position.set(x, y, mesh === faceDots ? z + faceZ : z); place.rotation.set(0, 0, 0); place.scale.set(sx, sy, sz); place.updateMatrix(); mesh.setMatrixAt(i, place.matrix); mesh.instanceMatrix.needsUpdate = true;
  };

  // The body: Meshy's puffy cloud when it loaded (garden-assets/mok.glb), fitted to the face; else five soft puffs.
  const puffs = [[0, 0, 0, 1], [-0.42, -0.06, -0.05, 0.72], [0.42, -0.05, -0.05, 0.74], [0.12, 0.3, -0.1, 0.7], [-0.2, 0.26, -0.12, 0.6]] as const;
  // A soft inner glow keeps him white in the dusk light (he is a cloud, not a grey rock).
  const bodyMat = toon(BODY) as THREE.MeshToonMaterial; bodyMat.emissive = new THREE.Color(0x76768f);
  // How far the face moves forward or back from the puffs' front (z 0.5), to sit on the body's surface.
  let faceZ = 0;
  // The mouth sits lower than the eyes, where the body's surface is further back: its own ray.
  let mouthZ = 0.5;
  if (model) {
    const body = model.clone(true);
    body.traverse(node => { const mesh = node as THREE.Mesh; if (mesh.isMesh) { const painted = toon(0xffffff) as THREE.MeshToonMaterial; painted.map = (mesh.material as THREE.MeshStandardMaterial).map ?? null; painted.emissiveMap = painted.map; painted.emissive = new THREE.Color(0xffffff); painted.emissiveIntensity = 0.55; mesh.material = painted; } });
    // About as wide as the puffs were (1.7), centred, its front surface found by a ray so the face sits on it.
    const box = new THREE.Box3().setFromObject(body); const size = box.getSize(new THREE.Vector3()); const centre = box.getCenter(new THREE.Vector3());
    const scale = 1.7 / Math.max(size.x, 0.001); body.scale.setScalar(scale); body.position.copy(centre).multiplyScalar(-scale);
    group.add(body); group.updateMatrixWorld(true);
    const hit = new THREE.Raycaster(new THREE.Vector3(0, 0.03, 5), new THREE.Vector3(0, 0, -1)).intersectObject(body, true)[0];
    faceZ = (hit ? hit.point.z : 0.5) - 0.5;
    const low = new THREE.Raycaster(new THREE.Vector3(0, -0.08, 5), new THREE.Vector3(0, 0, -1)).intersectObject(body, true)[0];
    mouthZ = (low ? low.point.z : 0.5 + faceZ) + 0.008;
  } else {
    const body = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(0.5, 20, 14)), bodyMat, puffs.length);
    puffs.forEach(([x, y, z, r], i) => set(body, i, x, y, z, r, r * 0.85, r));
    group.add(body);
  }

  // The face sits on the front puff's surface (z ≈ 0.5 in the middle, ≈ 0.45 out at the cheeks).
  const dot = keep(new THREE.SphereGeometry(0.05, 12, 10));
  // One draw call for every dot on his face: eyes 0-1, shines 2-5, cheeks 6-7, a colour each (plan §1.7 budgets).
  const dots = new THREE.InstancedMesh(dot, keep(new THREE.MeshBasicMaterial({ color: 0xffffff })), 8); group.add(dots); faceDots = dots;
  [EYE, EYE, SHINE, SHINE, SHINE, SHINE, CHEEK, CHEEK].forEach((color, i) => dots.setColorAt(i, new THREE.Color(color)));
  set(dots, 6, -0.26, -0.07, 0.44, 1.6, 0.85, 0.4); set(dots, 7, 0.26, -0.07, 0.44, 1.6, 0.85, 0.4);
  const smile = new THREE.Mesh(keep(new THREE.TorusGeometry(0.055, 0.013, 6, 14, Math.PI)), toon(EYE));
  smile.rotation.z = Math.PI; smile.position.set(0, -0.07, mouthZ); group.add(smile);
  const oh = new THREE.Mesh(dot, toon(EYE)); oh.scale.set(0.8, 1, 0.3); oh.position.set(0, -0.09, mouthZ); oh.visible = false; group.add(oh);

  let current: MokFace = 'calm'; let clock = Math.random() * BLINK_EVERY; let open = 1;
  const draw = () => {
    // Eyes: tall glossy ovals; round and wide open for "whoa" (surprised, O_O), happy arcs (short and wide) for "happy".
    const tall = current === 'whoa' ? 1.5 : current === 'happy' ? 0.45 : 1.25 * open;
    const wide = current === 'whoa' ? 1.15 : 1;
    set(dots, 0, -0.14, 0.06, 0.49, wide * 1.2, Math.max(0.12, tall) * 1.2, 0.45);
    set(dots, 1, 0.14, 0.06, 0.49, wide * 1.2, Math.max(0.12, tall) * 1.2, 0.45);
    // Two shines per eye while the eyes are open (calm or surprised).
    const shining = (current === 'calm' && open > 0.5) || current === 'whoa' ? 1 : 0.001;
    set(dots, 2, -0.122, 0.1, 0.52, 0.36 * shining, 0.36 * shining, 0.3); set(dots, 3, 0.158, 0.1, 0.52, 0.36 * shining, 0.36 * shining, 0.3);
    set(dots, 4, -0.152, 0.035, 0.52, 0.18 * shining, 0.18 * shining, 0.3); set(dots, 5, 0.128, 0.035, 0.52, 0.18 * shining, 0.18 * shining, 0.3);
    smile.visible = current !== 'whoa'; oh.visible = current === 'whoa';
    smile.scale.setScalar(current === 'happy' ? 1.35 : 1);
  };
  draw();

  return {
    group,
    face(next) { if (next === current) return; current = next; draw(); },
    tick(dt) {
      clock += dt;
      const phase = clock % BLINK_EVERY;
      const next = phase < BLINK_FOR ? 0.1 : 1;
      if (next !== open) { open = next; draw(); }
    },
    dispose() { made.forEach(each => each.dispose()); },
  };
}

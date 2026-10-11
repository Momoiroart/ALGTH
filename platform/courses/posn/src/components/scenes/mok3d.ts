// Mok, the fog's cloud (the Owner 11 Oct 10:03: "more cute element on our main char ... the cloud it face and expression
// is focus"): a 3D cloud with big glossy eyes, blush and a small mouth. He blinks on his own, smiles while calm, goes "whoa"
// (eyes squeezed, mouth an "o") when a fitting answer blows his fog back, and is happy when he floats away at the end.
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

export function createMok(toon: (color: number) => THREE.Material): Mok3D {
  const group = new THREE.Group();
  const made: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(thing: T) => { made.push(thing); return thing; };
  const place = new THREE.Object3D();
  const set = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, rz = 0) => {
    place.position.set(x, y, z); place.rotation.set(0, 0, rz); place.scale.set(sx, sy, sz); place.updateMatrix(); mesh.setMatrixAt(i, place.matrix); mesh.instanceMatrix.needsUpdate = true;
  };

  // The body: five soft puffs (one draw call), a little lavender underneath from the toon ramp.
  const puffs = [[0, 0, 0, 1], [-0.42, -0.06, -0.05, 0.72], [0.42, -0.05, -0.05, 0.74], [0.12, 0.3, -0.1, 0.7], [-0.2, 0.26, -0.12, 0.6]] as const;
  // A soft inner glow keeps him white in the dusk light (he is a cloud, not a grey rock).
  const bodyMat = toon(BODY) as THREE.MeshToonMaterial; bodyMat.emissive = new THREE.Color(0x76768f);
  const body = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(0.5, 20, 14)), bodyMat, puffs.length);
  puffs.forEach(([x, y, z, r], i) => set(body, i, x, y, z, r, r * 0.85, r));
  group.add(body);

  // The face sits on the front puff's surface (z ≈ 0.5 in the middle, ≈ 0.45 out at the cheeks).
  const dot = keep(new THREE.SphereGeometry(0.05, 12, 10));
  const eyes = new THREE.InstancedMesh(dot, toon(EYE), 2); group.add(eyes);
  const shine = new THREE.InstancedMesh(dot, keep(new THREE.MeshBasicMaterial({ color: SHINE })), 4); group.add(shine);
  const cheeks = new THREE.InstancedMesh(dot, keep(new THREE.MeshBasicMaterial({ color: CHEEK })), 2); group.add(cheeks);
  set(cheeks, 0, -0.26, -0.07, 0.44, 1.6, 0.85, 0.4); set(cheeks, 1, 0.26, -0.07, 0.44, 1.6, 0.85, 0.4);
  const smile = new THREE.Mesh(keep(new THREE.TorusGeometry(0.055, 0.013, 6, 14, Math.PI)), toon(EYE));
  smile.rotation.z = Math.PI; smile.position.set(0, -0.07, 0.5); group.add(smile);
  const oh = new THREE.Mesh(dot, toon(EYE)); oh.scale.set(0.6, 0.75, 0.3); oh.position.set(0, -0.09, 0.5); oh.visible = false; group.add(oh);

  let current: MokFace = 'calm'; let clock = Math.random() * BLINK_EVERY; let open = 1;
  const draw = () => {
    // Eyes: tall glossy ovals; squeezed into flat lines for "whoa", happy arcs (short and wide) for "happy".
    const tall = current === 'whoa' ? 0.25 : current === 'happy' ? 0.45 : 1.25 * open;
    const wide = current === 'whoa' ? 1.3 : 1;
    set(eyes, 0, -0.14, 0.06, 0.49, wide * 1.2, Math.max(0.12, tall) * 1.2, 0.45, current === 'whoa' ? 0.35 : 0);
    set(eyes, 1, 0.14, 0.06, 0.49, wide * 1.2, Math.max(0.12, tall) * 1.2, 0.45, current === 'whoa' ? -0.35 : 0);
    // Two shines per eye, only while the eyes are open and calm.
    const shining = current === 'calm' && open > 0.5 ? 1 : 0.001;
    set(shine, 0, -0.122, 0.1, 0.52, 0.36 * shining, 0.36 * shining, 0.3); set(shine, 1, 0.158, 0.1, 0.52, 0.36 * shining, 0.36 * shining, 0.3);
    set(shine, 2, -0.152, 0.035, 0.52, 0.18 * shining, 0.18 * shining, 0.3); set(shine, 3, 0.128, 0.035, 0.52, 0.18 * shining, 0.18 * shining, 0.3);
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

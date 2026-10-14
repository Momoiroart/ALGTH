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
const BODY = 0xdce4ed;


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
  // His face (GPT's A1): the model carries calm, happy and look face shapes; the Director's mood eases between them.
  const faces: { mesh: THREE.Mesh; index: Record<string, number> }[] = [];
  body.traverse(node => {
    const mesh = node as THREE.Mesh; if (!mesh.isMesh) return;
    if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) faces.push({ mesh, index: mesh.morphTargetDictionary });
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
      // happy smiles; unhappy and away take the worried 'look' shape; calm rests.
      const shape = current === 'happy' ? 'happy' : current === 'calm' ? 'calm' : 'look';
      for (const { mesh, index } of faces) for (const [name, at] of Object.entries(index)) { const now = mesh.morphTargetInfluences![at] ?? 0; mesh.morphTargetInfluences![at] = now + ((name === shape ? 1 : 0) - now) * Math.min(1, dt * 10); }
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

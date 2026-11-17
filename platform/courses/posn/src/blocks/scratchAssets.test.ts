// Desert C0: the stage's models are exact copies of GPT's accepted deliveries, carry the clips and nodes the stage looks
// up, and the whole Low stage (the real Low art dressed in, the Low cast, the trail and every overlay) keeps to plan §1.7.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { CAST, LOW_BUDGET, OASIS_ART, SCENERY, SCENERY_NODES, modelFor } from './scratchAssets.ts';
import { buildDesert, sceneCost, NANA_AT, PONG_RIGHT, PONG_WRONG, type Desert, type DesertState } from './desert3d.ts';
import { WALK_CLIP_M_PER_S, toM } from './scratch3d.ts';

const live = new URL('./desert-assets/', import.meta.url);
const art = new URL('../../../../art/', import.meta.url);
const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
function read(name: string, root = live) {
  const bytes = readFileSync(new URL(name, root)), length = bytes.readUInt32LE(12);
  return { bytes, doc: JSON.parse(bytes.subarray(20, 20 + length).toString()), binary: bytes.subarray(28 + length) };
}
const fileOf = (url: string) => url.slice(url.lastIndexOf('/') + 1);
/** The model with its images and materials stripped (Node has no image decoder): geometry, nodes, skins and clips only. */
async function geometryOnly(name: string): Promise<GLTF> {
  const { doc, binary } = read(name);
  delete doc.images; delete doc.textures; delete doc.samplers; doc.materials = [];
  for (const mesh of doc.meshes) for (const primitive of mesh.primitives) delete primitive.material;
  doc.extensionsRequired = (doc.extensionsRequired ?? []).filter((extension: string) => !['KHR_texture_basisu', 'EXT_texture_webp'].includes(extension));
  const json = Buffer.from(JSON.stringify(doc)), padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32); padded.set(json);
  const packed = Buffer.alloc(28 + padded.length + binary.length);
  packed.write('glTF'); packed.writeUInt32LE(2, 4); packed.writeUInt32LE(packed.length, 8);
  packed.writeUInt32LE(padded.length, 12); packed.write('JSON', 16); padded.copy(packed, 20);
  packed.writeUInt32LE(binary.length, 20 + padded.length); packed.write('BIN\0', 24 + padded.length); binary.copy(packed, 28 + padded.length);
  await MeshoptDecoder.ready;
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength), '');
}

describe('the copies in desert-assets', () => {
  const provenance = JSON.parse(readFileSync(new URL('provenance.json', live), 'utf8')) as { assets: { file: string; from: string; sha256: string }[] };
  const safari = JSON.parse(readFileSync(new URL('safari-delivery/manifest.json', art), 'utf8')) as { assets: { file: string; sha256: string; clips: string[] }[]; pong_walk: { speed_m_per_s: number; fps: number; frames: number } };
  const desert = JSON.parse(readFileSync(new URL('desert-oasis/delivery-manifest.json', art), 'utf8')) as { files: { file: string; sha256: string; nodes: string[] }[] };
  const urls = [CAST.pong.full, CAST.pong.low, CAST.nana.full, CAST.nana.low, ...Object.values(SCENERY).flatMap(each => [each.full, each.low])];

  it('are byte copies of the accepted deliveries, as provenance.json says', () => {
    const files = [...new Set(urls.map(fileOf))];
    expect(files.sort()).toEqual(provenance.assets.map(each => each.file).sort());
    for (const entry of provenance.assets) {
      const sha = hash(read(entry.file).bytes);
      expect(sha, entry.file).toBe(entry.sha256);
      const delivered = [...safari.assets, ...desert.files].find(each => each.file === entry.file);
      expect(delivered?.sha256, entry.file).toBe(sha);
      expect(hash(readFileSync(new URL(entry.from, art.href.replace(/art\/$/, ''))))).toBe(sha);
    }
  });
  it("has GPT's walk loop and the clips the stage plays", () => {
    for (const file of ['pong.glb', 'pong-low.glb']) {
      const clips = (read(file).doc.animations ?? []).map((each: { name: string }) => each.name);
      for (const clip of ['walk', 'hop', 'idle', 'wave', 'pop-point', PONG_RIGHT, PONG_WRONG]) expect(clips, `${file} ${clip}`).toContain(clip);
      expect(safari.assets.find(each => each.file === file)!.clips).toEqual(expect.arrayContaining(['walk', PONG_RIGHT, PONG_WRONG]));
    }
    for (const file of ['nana.glb', 'nana-low.glb']) {
      const clips = (read(file).doc.animations ?? []).map((each: { name: string }) => each.name);
      expect(clips).toEqual(expect.arrayContaining(['idle', 'wave']));
    }
    // The walk contract the stage paces Pong by (scratch3d.ts walkPace): 0.34 m/s, a 25-frame loop at 24 fps.
    expect(safari.pong_walk).toMatchObject({ speed_m_per_s: WALK_CLIP_M_PER_S, fps: 24, frames: 25 });
    expect(CAST.pong.travel[0]).toBe('walk');
  });
  it("has Pong's P2-b answer reactions: short one-shots that start and end on his rest pose", () => {
    const gestures = (JSON.parse(readFileSync(new URL('safari-delivery/manifest.json', art), 'utf8')) as { pong_gestures: Record<string, { seconds: number; one_shot: boolean; for: string }> }).pong_gestures;
    // Relief 14 Nov P1 minor: the names themselves, so a swap (right looking again, wrong cheering) fails here.
    expect(PONG_RIGHT).toBe('cheer'); expect(PONG_WRONG).toBe('look-again');
    expect(gestures[PONG_RIGHT]).toMatchObject({ one_shot: true, for: 'right answer' });
    expect(gestures[PONG_WRONG]).toMatchObject({ one_shot: true, for: 'wrong answer' });
    for (const file of ['pong.glb', 'pong-low.glb']) {
      const animations = (read(file).doc.animations ?? []) as { name: string; channels: unknown[] }[];
      for (const name of [PONG_RIGHT, PONG_WRONG]) {
        const clip = animations.find(each => each.name === name)!;
        // It drives the same channels as idle (the clip fully owns the pose while it plays), and is over within 2 s.
        expect(clip.channels.length, `${file} ${name}`).toBe(animations.find(each => each.name === 'idle')!.channels.length);
        expect(gestures[name].seconds, name).toBeLessThanOrEqual(2);
      }
    }
  });
  it('has every node the stage looks up', () => {
    const names = (file: string) => (read(file).doc.nodes as { name?: string }[]).map(each => each.name);
    for (const tier of ['high', 'low'] as const) {
      expect(names(fileOf(modelFor(SCENERY.desert, tier)))).toEqual(expect.arrayContaining(Object.values(SCENERY_NODES.desert)));
      const { palms, ...oasis } = SCENERY_NODES.oasis;
      expect(names(fileOf(modelFor(SCENERY.oasis, tier)))).toEqual(expect.arrayContaining([...Object.values(oasis), ...palms]));
      expect(names(fileOf(modelFor(SCENERY.trail, tier)))).toContain(SCENERY_NODES.trail.prints);
    }
    expect(fileOf(modelFor(CAST.pong, 'low'))).toBe('pong-low.glb'); expect(fileOf(modelFor(CAST.pong, 'lite'))).toBe('pong-low.glb');
    expect(fileOf(modelFor(SCENERY.desert, 'medium'))).toBe('desert.glb'); expect(fileOf(modelFor(SCENERY.oasis, 'low'))).toBe('oasis-low.glb');
  });
});

describe('the Low stage with the real Low art', () => {
  let models: Record<'desert' | 'oasis' | 'trail' | 'pong' | 'nana', GLTF>;
  let desert: Desert;
  beforeAll(async () => {
    const [d, o, t, p, n] = await Promise.all([
      geometryOnly(fileOf(SCENERY.desert.low)), geometryOnly(fileOf(SCENERY.oasis.low)), geometryOnly(fileOf(SCENERY.trail.low)),
      geometryOnly(fileOf(CAST.pong.low)), geometryOnly(fileOf(CAST.nana.low)),
    ]);
    models = { desert: d, oasis: o, trail: t, pong: p, nana: n };
    desert = buildDesert({ tier: 'low', ground: false });
    // The loader's own clone (desert3d.ts, mountDesert): skeleton-aware, as the page does it.
    desert.dress({ desert: cloneSkinned(d.scene), oasis: cloneSkinned(o.scene), trail: cloneSkinned(t.scene) });
    // The cast inside their holders, as mountDesert puts them (Low draws no outline pass, cast3d.ts).
    desert.pongBody.add(p.scene); desert.nana.add(n.scene);
  });
  afterAll(() => {
    desert?.dispose();
    const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
    for (const model of Object.values(models ?? {})) model.scene.traverse(node => {
      const mesh = node as THREE.Mesh; if (!mesh.isMesh) return;
      geometries.add(mesh.geometry); (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(made => materials.add(made));
    });
    geometries.forEach(each => each.dispose()); materials.forEach(each => each.dispose());
  });
  const settle = () => { for (let i = 0; i < 4000 && desert.tick(1 / 30); i++); };
  const run = (state: Partial<DesertState> & Pick<DesertState, 'sprite' | 'walks'>) => {
    desert.set({ goal: { x: 50, y: 0 }, pass: false, notYet: false, step: 'fix', ...state }); settle();
  };

  it('dresses the stage: the art replaces the stand-ins, Nana stands at her socket', () => {
    expect(desert.dressed).toBe(true);
    expect(desert.root.getObjectByName('sand')!.visible).toBe(false);
    expect(desert.root.getObjectByName('tent')!.visible).toBe(false);
    expect(desert.root.getObjectByName(SCENERY_NODES.desert.terrain)).toBeDefined();
    const socket = toM(...NANA_AT);
    expect(desert.nana.position.x).toBeCloseTo(socket.x, 4); expect(desert.nana.position.z).toBeCloseTo(socket.z, 4); expect(desert.nana.position.y).toBe(0);
    expect(desert.nana.quaternion.y).toBeCloseTo(0.574, 2);
    // The oasis is one skinned mesh and its baked outline; water, grass, stake and palms are its joints.
    for (const name of [SCENERY_NODES.oasis.water, SCENERY_NODES.oasis.grass, SCENERY_NODES.oasis.stake, ...SCENERY_NODES.oasis.palms]) {
      expect((desert.oasis.getObjectByName(name) as THREE.Bone | undefined)?.isBone, name).toBe(true);
    }
    expect(desert.oasis.getObjectByName('pool')!.visible).toBe(false);
    // FIX-V (Relief 1 Nov 00:22): every bone of every skinned mesh under oasis-spot is inside oasis-spot, so the pond is
    // drawn where dress() puts it (round Pong), never at the ruler's 0 in its bind pose.
    const outside: string[] = [];
    let skinned = 0;
    desert.oasis.traverse(node => {
      const mesh = node as THREE.SkinnedMesh; if (!mesh.isSkinnedMesh) return;
      skinned++;
      for (const bone of mesh.skeleton.bones) {
        let at: THREE.Object3D | null = bone;
        while (at && at !== desert.oasis) at = at.parent;
        if (!at) outside.push(`${mesh.name}: ${bone.name}`);
      }
    });
    expect(desert.oasis.name).toBe('oasis-spot'); expect(skinned).toBeGreaterThan(0); expect(outside).toEqual([]);
    // The baked outlines stay on, single-sided (never outlined again: no extra shells), on the stage's plain materials.
    for (const name of [SCENERY_NODES.desert.outline, SCENERY_NODES.oasis.outline, SCENERY_NODES.oasis.mesh]) {
      const node = desert.root.getObjectByName(name) as THREE.Mesh;
      expect(node?.isMesh, name).toBe(true); expect(node.visible, name).toBe(true);
      expect((node.material as THREE.Material).side, name).toBe(THREE.FrontSide);
      expect((node.material as THREE.Material).type, name).toBe('MeshLambertMaterial');
    }
    const shells: string[] = []; desert.root.traverse(node => { if (/outline/.test(node.name)) shells.push(node.name); });
    expect(shells.sort()).toEqual([SCENERY_NODES.desert.outline, SCENERY_NODES.oasis.outline].sort());
    // The palms keep their pivots (README.md), moved out with the grass, behind the pond east of Pong.
    run({ sprite: { x: 0, y: 0, direction: 90 }, walks: [[[0, 0]]] });
    const ground = desert.radius / OASIS_ART.ground;
    const pivots = () => SCENERY_NODES.oasis.palms.map(name => {
      const at = desert.oasis.getObjectByName(name)!.position;
      return [at.x / ground, at.y, at.z / ground].map(n => +n.toFixed(3) || 0);
    });
    expect(pivots()).toEqual([[0.045, 0, -0.125], [-0.062, 0, -0.118], [0.112, 0, -0.078]]);
    // ... and mirrored (x only) when the pond lies west of him, a goal near the map's east edge.
    run({ sprite: { x: 0, y: 0, direction: 90 }, walks: [[[0, 0]]], goal: { x: 200, y: 0 } });
    expect(pivots()).toEqual([[-0.045, 0, -0.125], [0.062, 0, -0.118], [-0.112, 0, -0.078]]);
  });

  it('keeps the whole Low stage within 60k triangles and 60 draw calls in every state', () => {
    const long: [number, number][] = [[0, 0], [240, 0], [240, 180], [-240, 180], [-240, -180], [240, -180], [240, 0], [100, 0], [70, 0]];
    const costs: Record<string, { triangles: number; calls: number }> = {};
    run({ sprite: { x: 0, y: 0, direction: 90 }, walks: [[[0, 0]]] }); costs.storm = sceneCost(desert.root);
    run({ sprite: { x: 70, y: 0, direction: 90 }, walks: [long], notYet: true }); costs.wrong = sceneCost(desert.root);
    expect(desert.miss).toBe(true); expect(desert.prints).toBeGreaterThan(100); const wrongPrints = desert.prints;
    run({ sprite: { x: 50, y: 0, direction: 90 }, walks: [[[0, 0]], [[100, 0], [50, 0]]], pass: true }); costs.found = sceneCost(desert.root);
    // The grid overlay (a 2-triangle plane, one call) is off in Node (no canvas to draw it on).
    for (const [state, cost] of Object.entries(costs)) {
      const total = { triangles: cost.triangles + 2, calls: cost.calls + 1 };
      console.info(`desert C0 Low ${state}: ${Math.round(total.triangles)} triangles, ${total.calls} draw calls`);
      expect(total.triangles, state).toBeLessThanOrEqual(LOW_BUDGET.triangles);
      expect(total.calls, state).toBeLessThanOrEqual(LOW_BUDGET.calls);
    }
    // The worst case: the longest trail (360 footprint pairs, its cap) on the wrong stop's whole scene.
    const pair = models.trail.scene.getObjectByName(SCENERY_NODES.trail.prints) as THREE.Mesh;
    const pairTriangles = (pair.geometry.index ? pair.geometry.index.count : pair.geometry.getAttribute('position').count) / 3;
    const worst = costs.wrong!.triangles + 2 + (360 - wrongPrints) * pairTriangles;
    console.info(`desert C0 Low worst case: ${Math.round(worst)} triangles (${pairTriangles} a footprint pair)`);
    expect(worst).toBeLessThanOrEqual(LOW_BUDGET.triangles);
  });

  it('shows no oasis at a wrong stop (the storm stays over it), and never scales the art up (Owner 31 Oct 19:17 item 5)', () => {
    // L1's fix step (goal x 50, from x 100) and write step (goal x 30, y 40), each with its likely slips and near misses.
    const stops: ['fix' | 'write', [number, number], [number, number]][] = [
      ...([[70, 0], [100, 0], [60, 0], [30, 0], [50, 20], [50, -20]] as [number, number][]).map((at): ['fix', [number, number], [number, number]] => ['fix', [50, 0], at]),
      ...([[10, 0], [30, 0], [10, 40], [40, 30], [40, 40]] as [number, number][]).map((at): ['write', [number, number], [number, number]] => ['write', [30, 40], at]),
    ];
    for (const [step, goal, at] of stops) {
      run({ sprite: { x: 0, y: 0, direction: 90 }, walks: [[[0, 0]]], goal: { x: goal[0], y: goal[1] }, step });
      run({ sprite: { x: at[0], y: at[1], direction: 90 }, walks: [[[0, 0], [at[0], 0], at]], notYet: true, goal: { x: goal[0], y: goal[1] }, step });
      const where = `${step} stop ${at}`;
      expect(desert.state, where).toBe('wrong'); expect(desert.miss, where).toBe(true); expect(desert.oasis.visible, where).toBe(false);
      expect(desert.storm.group.visible, where).toBe(true); expect(desert.storm.cleared, where).toBe(false);
      const water = desert.oasis.getObjectByName(SCENERY_NODES.oasis.water)!, grass = desert.oasis.getObjectByName(SCENERY_NODES.oasis.grass)!;
      expect(water.scale.x).toBeLessThanOrEqual(1); expect(grass.scale.x).toBeLessThanOrEqual(1);
      // No target stake any more: the storm hides the goal and Nana gives its x.
      expect(desert.oasis.getObjectByName(SCENERY_NODES.oasis.stake)!.scale.x).toBe(0);
    }
  });

  it('grows the oasis in round Pong only once he stands on the goal (Owner 31 Oct 19:17 item 4), with no stake', () => {
    run({ sprite: { x: 0, y: 0, direction: 90 }, walks: [[[0, 0]]] });
    const find = (name: string) => desert.oasis.getObjectByName(name)!;
    const water = find(SCENERY_NODES.oasis.water), grass = find(SCENERY_NODES.oasis.grass), palm = find(SCENERY_NODES.oasis.palms[0]), stake = find(SCENERY_NODES.oasis.stake);
    // Under the storm it is hidden, every joint at its smallest.
    expect(desert.oasis.visible).toBe(false);
    expect(water.scale.x).toBeLessThan(0.01); expect(grass.scale.x).toBeLessThan(0.01); expect(palm.scale.x).toBe(1e-3); expect(stake.scale.x).toBe(0);
    desert.set({ sprite: { x: 50, y: 0, direction: 90 }, walks: [[[0, 0], [50, 0]]], goal: { x: 50, y: 0 }, pass: true, notYet: false, step: 'fix' });
    for (let i = 0; i < 400 && !desert.settled; i++) { expect(desert.oasis.visible).toBe(false); desert.tick(1 / 30); }
    settle();
    expect(desert.state).toBe('found'); expect(desert.oasis.visible).toBe(true); expect(desert.storm.cleared).toBe(true);
    // Grown in: the pond to the found pond (0.45 m with the stand-in reach), the grass to the oasis, the palms in full.
    expect(water.scale.x).toBeCloseTo(0.45 / OASIS_ART.water, 6); expect(grass.scale.x).toBeCloseTo(desert.radius / OASIS_ART.ground, 6);
    expect(palm.scale.x).toBe(1); expect(stake.scale.x).toBe(0);
    // FIX-V: the art is drawn there too, skinned by those joints: its middle on the oasis's spot east of x 50, not at the ruler's 0.
    desert.root.updateMatrixWorld(true);
    const drawn = new THREE.Box3(), spot = desert.oasis.getWorldPosition(new THREE.Vector3());
    desert.oasis.traverse(node => {
      const mesh = node as THREE.SkinnedMesh; if (!mesh.isSkinnedMesh) return;
      mesh.computeBoundingBox(); drawn.union(mesh.boundingBox!.clone().applyMatrix4(mesh.matrixWorld));
    });
    const middle = drawn.getCenter(new THREE.Vector3());
    expect(spot.x).toBeGreaterThan(toM(50, 0).x);
    expect(Math.abs(middle.x - spot.x)).toBeLessThan(0.4 * desert.radius); expect(Math.abs(middle.z - spot.z)).toBeLessThan(0.6 * desert.radius);
    expect(drawn.max.x - drawn.min.x).toBeGreaterThan(1.5 * desert.radius);
  });
});

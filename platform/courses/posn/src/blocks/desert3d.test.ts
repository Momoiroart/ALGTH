// Desert C0: the 3D desert scene (desert3d.ts) with its stand-ins, built in Node with no renderer: the oasis states, the
// walk and its footprints, the gap marker, the camera framing and the clarity rule on screen, and the clean-up.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ACTION, BIRD_PITCH, FOLLOW_REACH, FRAMED, NANA_AT, PLAY_PITCH, buildDesert, fitCamera, footprints, frameCamera, framedWith, placeCamera, screenBox, screenDisc, sceneCost, type Box, type Desert, type DesertState } from './desert3d.ts';
import { headingY, toM } from './scratch3d.ts';

const FIX = { goal: { x: 50, y: 0 }, step: 'fix' } as const; // L1 fix: go to 100, change x by -30 (says 70), goal x 50
const WRITE = { goal: { x: 30, y: 40 }, step: 'write' } as const; // L1 write: 30 right and 40 up
const start = (desert: Desert, rules: { goal: { x: number; y: number }; step: string } = FIX) =>
  desert.set({ sprite: { x: 0, y: 0, direction: 90 }, walks: [[[0, 0]]], pass: false, notYet: false, ...rules });
const settle = (desert: Desert) => { let n = 0; while (desert.tick(1 / 30) && n++ < 4000); return n; };
const named = <T extends THREE.Object3D = THREE.Mesh>(desert: Desert, name: string) => desert.root.getObjectByName(name) as T;
const stop = (desert: Desert, at: [number, number], extra: Partial<DesertState> = {}, rules: { goal: { x: number; y: number }; step: string } = FIX) =>
  desert.set({ sprite: { x: at[0], y: at[1], direction: 90 }, walks: [[[0, 0]], [[100, 0], at]], pass: false, notYet: true, ...rules, ...extra });

describe('the oasis follows the lesson state', () => {
  it('is hidden with no goal', () => {
    const desert = buildDesert({ ground: false });
    desert.set({ sprite: { x: 0, y: 0, direction: 90 }, walks: [[[0, 0]]], pass: false, notYet: false });
    expect(desert.state).toBe('hidden'); expect(desert.oasis.visible).toBe(false); expect(desert.gapAt).toBeNull();
    desert.dispose();
  });
  it('is a faint mirage at the goal before a Check', () => {
    const desert = buildDesert({ ground: false }); start(desert);
    expect(desert.state).toBe('mirage'); expect(desert.oasis.visible).toBe(true);
    const goal = toM(50, 0); expect(desert.oasis.position.x).toBe(goal.x); expect(desert.oasis.position.z).toBe(-0);
    const grass = named(desert, 'grass').material as THREE.Material;
    expect(grass.transparent).toBe(true); expect(grass.opacity).toBeCloseTo(0.38, 9);
    expect(named(desert, 'shine').visible).toBe(false);
    expect(desert.radius).toBeCloseTo(0.18, 9);
    desert.dispose();
  });
  it('walks Pong to a wrong stop exactly, leaves footprints as he goes, then shows the gap marker', () => {
    const desert = buildDesert({ ground: false }); start(desert);
    expect(stop(desert, [70, 0])).toBe(true);
    expect(desert.state).toBe('wrong'); expect(desert.settled).toBe(false);
    // The marker waits for Pong to arrive; the oasis is drawn in full at once.
    expect(desert.gapAt).toBeNull(); expect((named(desert, 'grass').material as THREE.Material).opacity).toBe(1);
    const seen: number[] = [];
    while (desert.tick(1 / 30)) seen.push(desert.prints);
    seen.push(desert.prints);
    expect(seen.every((n, i) => i === 0 || n >= seen[i - 1]!)).toBe(true);
    expect(desert.prints).toBe(footprints([[[0, 0]], [[100, 0], [70, 0]]]).length);
    expect(desert.prints).toBeGreaterThan(0);
    expect(desert.pose()).toMatchObject({ x: 70, y: 0, lift: 0, moving: false });
    expect(named(desert, 'pong').position.x).toBe(1.4);
    expect(named(desert, 'pong').rotation.y).toBeCloseTo(headingY(90), 6);
    expect(desert.gapAt).not.toBeNull(); expect(named(desert, 'gap').visible).toBe(true);
    expect(named<THREE.InstancedMesh>(desert, 'cross').count).toBe(2);
    expect(named<THREE.InstancedMesh>(desert, 'gap-line').count).toBeGreaterThan(4);
    expect(named(desert, 'target').visible).toBe(true);
    // The grass stops short of a Pong on dry sand.
    expect(desert.radius).toBeLessThanOrEqual(0.4 - 0.2 - 0.03 + 1e-9);
    desert.dispose();
  });
  it('hops a go to (lifted), and places Pong for a frame that does not carry on', () => {
    const desert = buildDesert({ ground: false }); start(desert);
    stop(desert, [70, 0]);
    desert.tick(0.21);
    expect(desert.pose().hop).toBe(true); expect(named(desert, 'pong-body').position.y).toBeGreaterThan(0.2);
    // Back to the first frame: placed, not walked.
    start(desert);
    expect(desert.settled).toBe(true); expect(desert.pose()).toMatchObject({ x: 0, y: 0, moving: false });
    desert.dispose();
  });
  it('finds the oasis on a pass: the stake hides under Pong, the sparkles rise once he arrives', () => {
    const desert = buildDesert({ ground: false }); start(desert);
    stop(desert, [50, 0], { pass: true, notYet: false });
    expect(desert.state).toBe('found');
    const sparks = named<THREE.InstancedMesh>(desert, 'sparkles');
    expect(sparks.count).toBe(0); expect(named(desert, 'target').visible).toBe(true);
    settle(desert);
    expect(desert.pose()).toMatchObject({ x: 50, y: 0 });
    expect(sparks.count).toBe(8); expect(named(desert, 'target').visible).toBe(false);
    expect(desert.gapAt).toBeNull(); expect(named(desert, 'gap').visible).toBe(false);
    expect(named(desert, 'shine').visible).toBe(true);
    desert.dispose();
  });
  it('turns the palms and pennant away from Pong', () => {
    const desert = buildDesert({ ground: false }); start(desert);
    stop(desert, [70, 0]); settle(desert);
    const right = named(desert, 'pennant').rotation.y;
    start(desert); desert.set({ sprite: { x: 20, y: 0, direction: -90 }, walks: [[[0, 0], [20, 0]]], pass: false, notYet: true, ...FIX }); settle(desert);
    expect(named(desert, 'pennant').rotation.y).not.toBeCloseTo(right, 3);
    desert.dispose();
  });
});

describe('footprints', () => {
  it('fall along the walks, not the hops, in order', () => {
    const prints = footprints([[[0, 0], [50, 0]], [[100, 0], [100, 50]]], 0.25, 0);
    expect(prints.map(p => [p.x, p.z])).toEqual([[0.125, 0], [0.375, 0], [0.625, 0], [0.875, 0], [2, -0.125], [2, -0.375], [2, -0.625], [2, -0.875]]);
    expect(prints.every((p, i) => i === 0 || p.along > prints[i - 1]!.along)).toBe(true);
    expect(prints[0]!.yaw).toBeCloseTo(Math.PI / 2, 9); expect(prints[4]!.yaw).toBeCloseTo(Math.PI, 9);
  });
});

describe('the camera and the clarity rule on screen', () => {
  const sizes: [number, number][] = [[640, 480], [358, 268]];
  const views = [['play', PLAY_PITCH], ['bird', BIRD_PITCH]] as const;
  it('keeps the play area, the camp and Nana with room for her line in every view', () => {
    for (const [width, height] of sizes) for (const [, pitch] of views) {
      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 80); frameCamera(camera, pitch);
      for (const point of FRAMED) {
        const v = point.clone().project(camera);
        expect(Math.abs(v.x)).toBeLessThanOrEqual(0.951); expect(Math.abs(v.y)).toBeLessThanOrEqual(0.951); expect(v.z).toBeLessThan(1);
      }
      // Nana is 1.40 m at Pong's scale (README.md); her line sits just over her head.
      const nana = toM(...NANA_AT); const head = new THREE.Vector3(nana.x, 1.4 + 0.15, nana.z).project(camera);
      expect(Math.abs(head.x)).toBeLessThan(1); expect(Math.abs(head.y)).toBeLessThan(1);
    }
  });
  const metre = (camera: THREE.PerspectiveCamera, width: number) =>
    ((new THREE.Vector3(1, 0, 0).project(camera).x - new THREE.Vector3(0, 0, 0).project(camera).x) / 2) * width;
  it('shows the grid larger than the whole-map frame did (Owner 31 Oct c0a), with every L1 goal and wrong stop in ACTION', () => {
    // The whole-map frame drew 1 m at 46 px on a 640 x 480 stage (play view) and 26 px on a 358 x 268 one.
    for (const [width, least] of [[640, 58], [358, 32]] as const) {
      const camera = new THREE.PerspectiveCamera(34, width / (width * 0.75), 0.1, 80); frameCamera(camera, PLAY_PITCH);
      expect(metre(camera, width)).toBeGreaterThanOrEqual(least);
    }
    const inside = ([x, y]: [number, number]) => x >= ACTION.left && x <= ACTION.right && y >= ACTION.bottom && y <= ACTION.top;
    const stops: [number, number][] = [[0, 0], [50, 0], [30, 40], [70, 0], [100, 0], [20, 0], [10, 0], [30, 0], [10, 40], [40, 30]];
    expect(stops.filter(stop => !inside(stop))).toEqual([]);
  });
  it('follows a Run past ACTION: its far end comes into view, and a Run inside keeps the close frame', () => {
    for (const [width, height] of sizes) for (const [, pitch] of views) {
      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 80);
      const near = fitCamera(camera, pitch, 0.95, framedWith([[[0, 0], [100, 0], [70, 0]]]));
      expect(near.distance).toBeCloseTo(fitCamera(camera, pitch).distance, 6);
      const far = fitCamera(camera, pitch, 0.95, framedWith([[[0, 0], [240, 180]], [[400, -300]]]));
      expect(far.distance).toBeGreaterThan(near.distance);
      placeCamera(camera, pitch, far);
      for (const [x, y] of [[240, 180], [240, -180]] as const) {
        const m = toM(x, y); const v = new THREE.Vector3(m.x, 0, m.z).project(camera);
        expect(Math.abs(v.x)).toBeLessThanOrEqual(0.951); expect(Math.abs(v.y)).toBeLessThanOrEqual(0.951);
      }
    }
  });
  it('follows Pong off the sand: a Run to x 300 keeps him and the air over him in view; a typo far out is held at FOLLOW_REACH (Relief 31 Oct 08:13 S1)', () => {
    for (const [width, height] of sizes) for (const [, pitch] of views) {
      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 80);
      placeCamera(camera, pitch, fitCamera(camera, pitch, 0.95, framedWith([[[50, 0], [300, 0]]])));
      const m = toM(300, 0);
      for (const lift of [0, 0.85]) {
        const v = new THREE.Vector3(m.x, lift, m.z).project(camera);
        expect(Math.abs(v.x)).toBeLessThanOrEqual(0.951); expect(Math.abs(v.y)).toBeLessThanOrEqual(0.951);
      }
      const reach = fitCamera(camera, pitch, 0.95, framedWith([[[FOLLOW_REACH.x, 0]]])).distance;
      expect(fitCamera(camera, pitch, 0.95, framedWith([[[5000, 0]]])).distance).toBeCloseTo(reach, 6);
    }
  });
  const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  it("never overlaps Pong's screen box with the oasis at L1's likely wrong stops (gate: starter code)", () => {
    // cc0f3437's Pong at 0.70 m (pong-low.glb x0.477): his tail lies on the sand behind him.
    const body = new THREE.Box3(new THREE.Vector3(-0.13, 0, -0.335), new THREE.Vector3(0.13, 0.7, 0.132));
    const cases: [typeof FIX | typeof WRITE, [number, number]][] = [[FIX, [70, 0]], [FIX, [100, 0]], [FIX, [20, 0]], [WRITE, [10, 0]], [WRITE, [30, 0]], [WRITE, [10, 40]]];
    const fails: string[] = [];
    for (const [rules, at] of cases) {
      const desert = buildDesert({ ground: false }); start(desert, rules);
      desert.setReach({ minX: body.min.x, maxX: body.max.x, minZ: body.min.z, maxZ: body.max.z }, body.max.y);
      desert.set({ sprite: { x: at[0], y: at[1], direction: 90 }, walks: [[[0, 0], [at[0], 0], at]], pass: false, notYet: true, ...rules });
      settle(desert); desert.root.updateMatrixWorld(true);
      for (const [width, height] of sizes) for (const [view, pitch] of views) {
        const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 80); frameCamera(camera, pitch);
        const pong = screenBox(body, desert.pongBody, camera, width, height)!, oasis = screenDisc(desert.radius, desert.oasis, camera, width, height)!;
        if (overlaps(pong, oasis)) fails.push(`${rules.step} stop ${at} ${view} ${width}: Pong ${JSON.stringify(pong)} oasis ${JSON.stringify(oasis)} r ${desert.radius.toFixed(3)}`);
      }
      desert.dispose();
    }
    expect(fails).toEqual([]);
  });
  it('measures a screen box and a disc on the canvas', () => {
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10); camera.position.set(0, 5, 0); camera.up.set(0, 0, -1); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    const spot = new THREE.Object3D(); spot.updateMatrixWorld();
    expect(screenDisc(0.5, spot, camera, 200, 200)).toEqual({ x: 50, y: 50, w: 100, h: 100 });
    expect(screenDisc(0, spot, camera, 200, 200)).toBeNull();
    expect(screenBox(new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.5, 1, 0.5)), spot, camera, 200, 200)).toEqual({ x: 100, y: 100, w: 50, h: 50 });
    expect(screenBox(new THREE.Box3(), spot, camera, 200, 200)).toBeNull();
  });
});

describe('budget and clean-up', () => {
  it('draws the stand-in Low scene in few calls', () => {
    const desert = buildDesert({ tier: 'low', ground: false }); start(desert); stop(desert, [70, 0]); settle(desert);
    const cost = sceneCost(desert.root);
    expect(cost.triangles).toBeLessThan(20_000); expect(cost.calls).toBeLessThanOrEqual(30);
    desert.dispose();
  });
  it('disposes every geometry, material and texture it made, and leaves its parent', () => {
    const scene = new THREE.Scene(); const desert = buildDesert({ ground: false }); scene.add(desert.root);
    start(desert); stop(desert, [50, 0], { pass: true, notYet: false }); settle(desert);
    const made = new Set<{ addEventListener(type: 'dispose', fn: () => void): void }>();
    desert.root.traverse(node => {
      const mesh = node as THREE.Mesh; if (!mesh.isMesh) return;
      made.add(mesh.geometry);
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        made.add(material);
        const map = (material as THREE.MeshToonMaterial).gradientMap; if (map) made.add(map);
      }
    });
    const left = new Set(made);
    for (const each of made) each.addEventListener('dispose', () => left.delete(each));
    desert.dispose();
    expect(left.size).toBe(0); expect(scene.children).toEqual([]);
    expect(made.size).toBeGreaterThan(20);
  });
});

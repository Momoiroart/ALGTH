// Desert C0: the 3D desert scene (desert3d.ts) with its stand-ins, built in Node with no renderer: the sandstorm fix's
// states (Owner 31 Oct 19:17: the storm over the far side, the sand ruler, the red cross on a wrong stop, the oasis that
// grows in round Pong on the goal), the walk in from camp and its footprints, the found cheer, the camera framing and the
// clarity rule on screen, Stage3D's data-acting, and the clean-up.
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ACTION, BIRD_PITCH, CAMP_AT, PONG_RIGHT, PONG_WRONG, pongGesture, CHEER_S, CROSS_GAP, CROSS_M, CROSS_THICK, FOLLOW_REACH, FRAMED, GROWN_S, NANA_AT, PLAY_PITCH, RULER_Y, WALK_IN_S, buildDesert, cheerPose,
  fitCamera, footprints, frameCamera, framedWith, placeCamera, screenBox, screenDisc, screenSpan, sceneCost, seenBy, trailShare, type Box, type Desert, type DesertState, type Walks,
} from './desert3d.ts';
import { headingY, toM, walkPace, type Footprint } from './scratch3d.ts';
import Stage3D, { COMPASS_REACH, compassLabels, STONE_REACH, stoneLabels } from './Stage3D.tsx';
import { COMPASS_MIN, COMPASS_PAD, COMPASS_TICK, STONE_NEAR, STONE_MAX, glowStones } from './desert3d.ts';
import { runSprite } from './sprite.ts';
import { spriteSamples } from './samples.ts';

const FIX = { goal: { x: 50, y: 0 }, step: 'fix' } as const; // L1 fix: go to 100, change x by -30 (says 70), goal x 50
const WRITE = { goal: { x: 30, y: 40 }, step: 'write' } as const; // L1 write: 30 right and 40 up
const start = (desert: Desert, rules: { goal: { x: number; y: number }; step: string } = FIX) =>
  desert.set({ sprite: { x: 0, y: 0, direction: 90 }, walks: [[[0, 0]]], pass: false, notYet: false, ...rules });
const settle = (desert: Desert) => { let n = 0; while (desert.tick(1 / 30) && n++ < 4000); return n; };
const named = <T extends THREE.Object3D = THREE.Mesh>(desert: Desert, name: string) => desert.root.getObjectByName(name) as T;
const stop = (desert: Desert, at: [number, number], extra: Partial<DesertState> = {}, rules: { goal: { x: number; y: number }; step: string } = FIX) =>
  desert.set({ sprite: { x: at[0], y: at[1], direction: 90 }, walks: [[[0, 0]], [[100, 0], at]], pass: false, notYet: true, ...rules, ...extra });
// cc0f3437's Pong at 0.70 m (pong-low.glb x0.477): his tail lies on the sand behind him.
const BODY = new THREE.Box3(new THREE.Vector3(-0.13, 0, -0.335), new THREE.Vector3(0.13, 0.7, 0.132));
const FOOT: Footprint = { minX: BODY.min.x, maxX: BODY.max.x, minZ: BODY.min.z, maxZ: BODY.max.z };

describe('the sandstorm, the ruler and the oasis follow the lesson state (Owner 31 Oct 19:17)', () => {
  it('is hidden with no goal: no storm, no ruler, no oasis', () => {
    const desert = buildDesert({ ground: false });
    desert.set({ sprite: { x: 0, y: 0, direction: 90 }, walks: [[[0, 0]]], pass: false, notYet: false });
    expect(desert.state).toBe('hidden'); expect(desert.oasis.visible).toBe(false);
    expect(desert.storm.group.visible).toBe(false); expect(desert.marks).toEqual([]);
    expect(named<THREE.InstancedMesh>(desert, 'ruler').count).toBe(0);
    desert.dispose();
  });
  it('covers the far side with the storm before a Check, the oasis hidden under it, the ruler drawn over it (item 1, 2)', () => {
    const desert = buildDesert({ ground: false }); start(desert);
    expect(desert.state).toBe('storm'); expect(desert.oasis.visible).toBe(false);
    expect(desert.storm.group.visible).toBe(true); expect(desert.storm.cleared).toBe(false);
    expect(named(desert, 'cross').visible).toBe(false); expect(desert.miss).toBe(false);
    // The ruler's numbers: camp, 0, the goal and the farthest wrong stop, on the x line RULER_Y south of the track.
    const z = toM(0, RULER_Y).z;
    expect(desert.marks).toEqual([-200, 0, 50, 100].map(value => ({ axis: 'x', value, x: value / 50, z })));
    expect(z).toBeCloseTo(0.8, 9);
    const ruler = named<THREE.InstancedMesh>(desert, 'ruler');
    expect(ruler.count).toBeGreaterThan(30); expect(ruler.renderOrder).toBe(10); expect(named(desert, 'cross').renderOrder).toBe(10);
    // The ruler and the cross draw after the storm (transparent, renderOrder at most 1, writing no depth).
    for (const name of ['storm-veil', 'storm-puffs', 'storm-streaks']) {
      const mesh = named(desert, name);
      expect(mesh.visible, name).toBe(true); expect(mesh.renderOrder, name).toBeLessThanOrEqual(1);
      expect((mesh.material as THREE.Material).depthWrite, name).toBe(false);
    }
    expect((ruler.material as THREE.Material).transparent).toBe(true);
    // A goal off the x axis adds only the y line's marks.
    start(desert, WRITE);
    expect(desert.marks.filter(mark => mark.axis === 'y')).toEqual([0, 40].map(value => ({ axis: 'y', value, x: 2.4, z: toM(0, value).z })));
    expect(desert.marks.filter(mark => mark.axis === 'x').map(mark => mark.value)).toEqual([-200, 0, 30, 40]);
    desert.dispose();
  });
  it('keeps Pong at camp, facing the far side, until a Run (Owner 31 Oct 14:30: walk toward the oasis)', () => {
    const desert = buildDesert({ ground: false });
    expect(desert.set({ sprite: { x: 0, y: 0, direction: 90 }, walks: [], pass: false, notYet: false, ...FIX })).toBe(false);
    expect(desert.settled).toBe(true); expect(desert.cheering).toBe(false);
    expect(desert.pose()).toMatchObject({ x: CAMP_AT[0], y: CAMP_AT[1], lift: 0, moving: false });
    expect(named(desert, 'pong').position.x).toBe(-4); expect(named(desert, 'pong').rotation.y).toBeCloseTo(headingY(90), 9);
    expect(desert.prints).toBe(0); expect(desert.state).toBe('storm');
    desert.dispose();
  });
  it('walks in from camp to the run\'s start in WALK_IN_S (never a jump there), and again for a new run', () => {
    const desert = buildDesert({ ground: false });
    desert.set({ sprite: { x: 0, y: 0, direction: 90 }, walks: [], pass: false, notYet: false, ...FIX });
    expect(start(desert)).toBe(true);
    expect(desert.settled).toBe(false); expect(desert.pose()).toMatchObject({ x: -200, y: 0, moving: true, hop: false });
    desert.tick(WALK_IN_S / 2);
    expect(desert.pose().x).toBeCloseTo(-100, 6); expect(desert.pose().lift).toBe(0); expect(desert.prints).toBeGreaterThan(0);
    // 4 m in WALK_IN_S: his walk clip runs faster to keep his feet planted.
    expect(desert.pose().rate).toBeCloseTo(4 / WALK_IN_S / 0.5, 6);
    desert.tick(WALK_IN_S / 2 + 1e-6);
    expect(desert.pose()).toMatchObject({ x: 0, y: 0, moving: false }); expect(desert.settled).toBe(true);
    // A new run (its first frame, not carrying on from the last frame shown) walks in from camp again.
    stop(desert, [70, 0]); settle(desert);
    expect(start(desert)).toBe(true); expect(desert.pose()).toMatchObject({ x: -200, moving: true });
    desert.dispose();
  });
  it('walks Pong to a wrong stop exactly, leaves footprints as he goes, then puts the red cross in front of him; the storm stays (item 5)', () => {
    const desert = buildDesert({ ground: false }); start(desert);
    expect(stop(desert, [70, 0])).toBe(true);
    expect(desert.state).toBe('wrong'); expect(desert.settled).toBe(false);
    // The cross waits for Pong to arrive.
    expect(desert.miss).toBe(false); expect(named(desert, 'cross').visible).toBe(false); expect(desert.crossCorners).toEqual([]);
    const seen: number[] = [];
    while (desert.tick(1 / 30)) { seen.push(desert.prints); if (!desert.settled) expect(desert.miss).toBe(false); }
    seen.push(desert.prints);
    expect(seen.every((n, i) => i === 0 || n >= seen[i - 1]!)).toBe(true);
    expect(desert.prints).toBe(footprints([[CAMP_AT, [0, 0]], [[100, 0], [70, 0]]]).length);
    expect(desert.prints).toBeGreaterThan(0);
    expect(desert.pose()).toMatchObject({ x: 70, y: 0, lift: 0, moving: false });
    expect(named(desert, 'pong').position.x).toBe(1.4);
    expect(named(desert, 'pong').rotation.y).toBeCloseTo(headingY(90), 6);
    const cross = named<THREE.InstancedMesh>(desert, 'cross');
    expect(desert.miss).toBe(true); expect(cross.visible).toBe(true); expect(cross.count).toBe(2);
    // FIX-V (Relief 1 Nov 00:24 item 5): on the sand in front of him (toward the camera, +z), past his reach and gap, so his
    // body never hides it; the miss label's anchor (crossNear) is its near edge. Bars CROSS_M long at least; longer on a
    // small stage (setCross), never shorter.
    const drawn = () => {
      const box = new THREE.Box3(), m = new THREE.Matrix4();
      for (let i = 0; i < cross.count; i++) {
        cross.getMatrixAt(i, m);
        for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const) box.expandByPoint(new THREE.Vector3(x, 0, z).applyMatrix4(m));
      }
      return box;
    };
    for (const reach of [0.2, Math.max(-FOOT.minX, FOOT.maxX, -FOOT.minZ, FOOT.maxZ)]) {
      desert.setReach(reach);
      for (const length of [CROSS_M, 1.3]) {
        desert.setCross(length);
        const box = drawn(), where = `reach ${reach}, bars ${length}`;
        expect((box.min.x + box.max.x) / 2, where).toBeCloseTo(1.4, 6);
        expect(box.min.z, where).toBeCloseTo(reach + CROSS_GAP, 6); expect(box.max.z, where).toBeCloseTo(desert.crossNear, 6);
        expect(box.max.x - box.min.x, where).toBeGreaterThan(length * Math.SQRT1_2);
        // Relief 1 Nov 01:26 item 1: its bars' corners (the labels' and the probe's box on screen) span exactly what is drawn.
        const corners = desert.crossCorners, span = new THREE.Box3().setFromPoints(corners.map(c => new THREE.Vector3(c.x, 0, c.z)));
        expect(corners, where).toHaveLength(8);
        for (const side of ['min', 'max'] as const) for (const axis of ['x', 'z'] as const) expect(span[side][axis], `${where} ${side} ${axis}`).toBeCloseTo(box[side][axis], 6);
      }
    }
    expect(desert.setCross(0.1)).toBe(true); expect(drawn().max.x - drawn().min.x).toBeCloseTo(CROSS_M * (1 + CROSS_THICK) * Math.SQRT1_2, 6);
    // A change within 5% draws nothing new.
    expect(desert.setCross(CROSS_M * 1.03)).toBe(false);
    // No oasis and no hint where it is: the storm stays, full.
    expect(desert.oasis.visible).toBe(false);
    expect(desert.storm.group.visible).toBe(true); expect(desert.storm.cleared).toBe(false);
    desert.dispose();
  });
  it('hops a go to high over the goal after the walk in, and places Pong for a frame that does not carry on', () => {
    const desert = buildDesert({ ground: false }); start(desert);
    stop(desert, [70, 0]);
    desert.tick(WALK_IN_S); desert.tick(0.21);
    expect(desert.pose().hop).toBe(true); expect(named(desert, 'pong-body').position.y).toBeGreaterThan(0.66);
    settle(desert);
    // Back to a middle frame: placed, not walked.
    desert.set({ sprite: { x: 100, y: 0, direction: 90 }, walks: [[[0, 0]], [[100, 0]]], pass: false, notYet: false, ...FIX });
    expect(desert.settled).toBe(true); expect(desert.pose()).toMatchObject({ x: 100, y: 0, moving: false });
    desert.dispose();
  });
  it('finds the oasis on a pass: once Pong arrives the storm blows off and the oasis grows in round him, then he cheers (item 4)', () => {
    const desert = buildDesert({ ground: false }); start(desert);
    desert.setReach(FOOT);
    stop(desert, [50, 0], { pass: true, notYet: false });
    expect(desert.state).toBe('found');
    const sparks = named<THREE.InstancedMesh>(desert, 'sparkles'), body = desert.pongBody;
    expect(sparks.count).toBe(0);
    // Nothing on the way: the oasis waits under the storm until he stands on the goal.
    for (let n = 0; !desert.settled && n < 4000; n++) {
      expect(desert.cheering).toBe(false); expect(desert.oasis.visible).toBe(false); expect(desert.storm.cleared).toBe(false);
      desert.tick(1 / 30);
    }
    expect(desert.pose()).toMatchObject({ x: 50, y: 0 });
    expect(desert.cheering).toBe(true);
    let t = 0, high = 0, spun = 0, squashed = 0, stretched = 0, sparkled = 0, still = 0, blownAt = -1;
    while (desert.cheering && t < 6) {
      const going = desert.tick(1 / 60); t += 1 / 60;
      if (desert.cheering) expect(going).toBe(true);
      if (blownAt < 0 && desert.storm.cleared) blownAt = t;
      // The reveal first: Pong stands still and no sparkles until the oasis is all in.
      if (t < GROWN_S - 0.05) { expect(sparks.count).toBe(0); expect(body.position.y).toBe(0); still = t; }
      high = Math.max(high, body.position.y); spun = Math.max(spun, Math.abs(body.rotation.y));
      squashed = Math.max(squashed, 1 - body.scale.y); stretched = Math.max(stretched, body.scale.y - 1); sparkled = Math.max(sparkled, sparks.count);
    }
    expect(still).toBeGreaterThan(GROWN_S - 0.1);
    expect(blownAt).toBeGreaterThan(0.7); expect(blownAt).toBeLessThan(0.9);
    expect(t).toBeGreaterThan(GROWN_S + CHEER_S - 0.1); expect(t).toBeLessThan(GROWN_S + CHEER_S + 0.05);
    expect(high).toBeGreaterThan(0.18); expect(spun).toBeGreaterThan(Math.PI); expect(squashed).toBeGreaterThan(0.1); expect(stretched).toBeGreaterThan(0.05);
    expect(sparkled).toBe(8);
    settle(desert);
    expect(body.position.y).toBe(0); expect(body.rotation.y).toBe(0); expect(body.scale.y).toBe(1); expect(body.scale.x).toBe(1);
    expect(sparks.count).toBe(8); expect(desert.cheering).toBe(false);
    expect(desert.storm.cleared).toBe(true); expect(desert.oasis.visible).toBe(true); expect(desert.grown).toBeCloseTo(1, 9);
    expect(named(desert, 'shine').visible).toBe(true); expect(named(desert, 'cross').visible).toBe(false);
    // He stands at the pond's near edge on the grass, never on the water, and the pond is over 1.5 times his width.
    desert.root.updateMatrixWorld(true);
    const pond = named(desert, 'pond'), pondR = pond.getWorldScale(new THREE.Vector3()).x;
    const centre = pond.getWorldPosition(new THREE.Vector3()), goal = toM(50, 0);
    const reach = Math.max(-FOOT.minX, FOOT.maxX, -FOOT.minZ, FOOT.maxZ);
    expect(Math.hypot(centre.x - goal.x, centre.z - goal.z) - pondR).toBeGreaterThanOrEqual(reach);
    expect(2 * pondR).toBeGreaterThanOrEqual(1.5 * (FOOT.maxX - FOOT.minX));
    expect(desert.radius).toBeGreaterThan(Math.hypot(centre.x - goal.x, centre.z - goal.z)); // the grass reaches under him
    desert.dispose();
  });
  it('under reduced motion cuts to the found oasis at once, with no cheer, no sparkles and a still storm (item 7)', () => {
    const desert = buildDesert({ ground: false, reduced: true }); start(desert);
    expect(named(desert, 'storm-streaks').visible).toBe(false); expect(desert.idle(1 / 30)).toBe(false);
    stop(desert, [50, 0], { pass: true, notYet: false });
    for (let n = 0; !desert.settled && n < 4000; n++) { expect(desert.oasis.visible).toBe(false); desert.tick(1 / 30); }
    expect(desert.oasis.visible).toBe(true); expect(desert.grown).toBeCloseTo(1, 9); expect(desert.storm.cleared).toBe(true);
    expect(desert.cheering).toBe(false); expect(named<THREE.InstancedMesh>(desert, 'sparkles').count).toBe(0);
    expect(desert.idle(1 / 30)).toBe(false);
    desert.dispose();
  });
  it('drifts the storm only while it shows and is not blown away (idle)', () => {
    const desert = buildDesert({ ground: false });
    expect(desert.idle(1 / 30)).toBe(false); // no goal: no storm
    start(desert); expect(desert.idle(1 / 30)).toBe(true);
    stop(desert, [50, 0], { pass: true, notYet: false }); settle(desert);
    expect(desert.idle(1 / 30)).toBe(false);
    // A new run puts the full storm back.
    start(desert); expect(desert.storm.cleared).toBe(false); expect(desert.oasis.visible).toBe(false); expect(desert.idle(1 / 30)).toBe(true);
    desert.dispose();
  });
  it('lays the pond on the far side of the goal, east of Pong, west near the map\'s east edge', () => {
    const desert = buildDesert({ ground: false }); start(desert);
    expect(desert.oasis.position.x).toBeGreaterThan(1); expect(desert.oasis.position.z).toBeLessThan(0);
    start(desert, { goal: { x: 200, y: 0 }, step: 'fix' });
    expect(desert.oasis.position.x).toBeLessThan(4); expect(desert.oasis.position.z).toBeLessThan(0);
    desert.dispose();
  });
  it('cheers 3 hops, each a crouch then a stretched jump, the last with a full spin, still at both ends', () => {
    expect(cheerPose(0)).toEqual({ lift: 0, spin: 0, squash: 0 }); expect(cheerPose(CHEER_S)).toEqual({ lift: 0, spin: 0, squash: 0 });
    expect(CHEER_S).toBeGreaterThanOrEqual(1.2); expect(CHEER_S).toBeLessThanOrEqual(1.6);
    let hops = 0, wasUp = false;
    for (let t = 0; t <= CHEER_S; t += 0.005) { const up = cheerPose(t).lift > 0.02; if (up && !wasUp) hops++; wasUp = up; }
    expect(hops).toBe(3);
    expect(cheerPose(CHEER_S * 0.99).spin).toBeGreaterThan(Math.PI * 1.9); expect(cheerPose(CHEER_S * 0.5).spin).toBe(0);
  });
  it("shows no oasis and keeps the storm at L1's likely wrong stops (gate: starter code)", () => {
    const cases: [typeof FIX | typeof WRITE, [number, number]][] = [[FIX, [70, 0]], [FIX, [100, 0]], [FIX, [20, 0]], [WRITE, [10, 0]], [WRITE, [30, 0]], [WRITE, [10, 40]]];
    for (const [rules, at] of cases) {
      const desert = buildDesert({ ground: false }); start(desert, rules); desert.setReach(FOOT);
      desert.set({ sprite: { x: at[0], y: at[1], direction: 90 }, walks: [[[0, 0], [at[0], 0], at]], pass: false, notYet: true, ...rules });
      settle(desert);
      const where = `${rules.step} ${at}`;
      expect(desert.state, where).toBe('wrong'); expect(desert.oasis.visible, where).toBe(false); expect(desert.miss, where).toBe(true);
      expect(desert.storm.group.visible, where).toBe(true); expect(desert.storm.cleared, where).toBe(false);
      desert.dispose();
    }
  });
});

describe('Q5 sc1-l2: the sand compass in the dock world (Owner 10 Nov 07:00, 26a)', () => {
  const at = (desert: Desert, world?: DesertState['world'], extra: Partial<DesertState> = {}) =>
    desert.set({ sprite: { x: 0, y: 0, direction: 90 }, walks: [[[0, 0]]], pass: false, notYet: false, ...FIX, world, ...extra });
  it('shows only in the dock world: never in the lantern world, with no world, or in trail mode', () => {
    for (const [world, extra, on] of [['dock', {}, true], ['lantern', {}, false], [undefined, {}, false], ['dock', { trail: { dots: [], legs: [] } }, false]] as const) {
      const desert = buildDesert({ ground: false }); at(desert, world, extra); settle(desert);
      const where = `${world} ${'trail' in extra}`;
      expect(desert.compass.on, where).toBe(on);
      expect(named(desert, 'compass').visible, where).toBe(on); expect(named(desert, 'compass-needle').visible, where).toBe(on);
      expect(desert.compassMarks.length, where).toBe(on ? 4 : 0);
      desert.dispose();
    }
  });
  it('lies under Pong and goes where he goes, its ring COMPASS_PAD past his reach; the needle is his own, so it turns with him', () => {
    const desert = buildDesert({ ground: false }); at(desert, 'dock'); settle(desert);
    const pong = named(desert, 'pong'), compass = named(desert, 'compass'), needle = named(desert, 'compass-needle');
    expect(compass.position.x).toBeCloseTo(pong.position.x, 9); expect(compass.position.z).toBeCloseTo(pong.position.z, 9);
    expect(needle.parent).toBe(pong); expect(desert.compass.heading).toBe(pong.rotation.y);
    expect(desert.compass.heading).toBeCloseTo(headingY(90), 9);
    expect(desert.compass.radius).toBe(COMPASS_MIN);
    desert.setReach(FOOT);
    const reach = Math.max(desert.compass.radius - COMPASS_PAD, 0);
    expect(desert.compass.radius).toBeGreaterThanOrEqual(COMPASS_MIN); expect(reach).toBeGreaterThan(0.2);
    expect(compass.scale.x).toBeCloseTo(desert.compass.radius, 9); expect(needle.scale.x).toBeCloseTo(desert.compass.radius, 9);
    // He walks on: the ring follows him (it never turns), the needle stays his.
    desert.set({ sprite: { x: 100, y: 0, direction: 90 }, walks: [[[0, 0]], [[0, 0], [100, 0]]], pass: false, notYet: true, ...FIX, world: 'dock' }); settle(desert);
    expect(compass.position.x).toBeCloseTo(pong.position.x, 9); expect(compass.position.x).toBeCloseTo(2, 6);
    expect(compass.rotation.y).toBe(0);
    desert.dispose();
  });
  it('puts each direction past its tick: 0 up the map (-z), 90 east (+x), 180 down (+z), -90 west; the one he faces is on', () => {
    const desert = buildDesert({ ground: false }); at(desert, 'dock'); settle(desert);
    const centre = named(desert, 'compass').position, far = desert.compass.radius * COMPASS_TICK;
    const by = Object.fromEntries(desert.compassMarks.map(mark => [mark.value, mark]));
    expect(Object.keys(by).sort()).toEqual(['-90', '0', '180', '90']);
    expect(by[0]!.z).toBeCloseTo(centre.z - far, 9); expect(by[0]!.x).toBeCloseTo(centre.x, 9);
    expect(by[90]!.x).toBeCloseTo(centre.x + far, 9); expect(by[180]!.z).toBeCloseTo(centre.z + far, 9); expect(by[-90]!.x).toBeCloseTo(centre.x - far, 9);
    expect(desert.compassMarks.filter(mark => mark.on).map(mark => mark.value)).toEqual([90]);
    desert.dispose();
  });
  it("keeps l1's wrong stops to the lantern world: l2's fix step draws no storm or ruler mark at L1's 100", () => {
    const lantern = buildDesert({ ground: false }); at(lantern, 'lantern');
    const dock = buildDesert({ ground: false }); at(dock, 'dock');
    expect(lantern.marks.map(mark => mark.value)).toContain(100);
    expect(dock.marks.map(mark => mark.value)).not.toContain(100);
    expect(dock.marks.map(mark => mark.value)).toEqual(expect.arrayContaining([0, 50]));
    lantern.dispose(); dock.dispose();
  });
  it('labels the directions in Stage3D, the facing one marked data-on, each on its own side; none on a small stage', () => {
    // A tiny stand-in for the DOM (these tests run in Node): enough for compassLabels' spans.
    const made: { className: string; dataset: Record<string, string>; textContent: string; on: boolean }[] = [];
    const span = () => { const el = { className: '', dataset: {} as Record<string, string>, textContent: '', on: false,
      hasAttribute: () => el.on, toggleAttribute: (_: string, on: boolean) => { el.on = on; } }; made.push(el); return el; };
    vi.stubGlobal('document', { createElement: span });
    const host = { dataset: {} as Record<string, string>, children: [] as unknown[], replaceChildren(...kids: unknown[]) { this.children = kids; } };
    const marks = ([0, 90, 180, -90] as const).map(value => ({ value, on: value === 180, at: { x: 100, y: 100, on: true } }));
    const labels = compassLabels(host as unknown as HTMLElement, marks);
    expect(labels.map(label => label.seat)).toEqual(['above', 'right', 'below', 'left']);
    expect(labels.every(label => label.reach === COMPASS_REACH)).toBe(true);
    expect(made.map(el => el.textContent)).toEqual(['0', '90', '180', '-90']);
    expect(made.map(el => el.className)).toEqual(Array(4).fill('stage3d-pin stage3d-compass-mark'));
    expect(made.filter(el => el.on).map(el => el.dataset.value)).toEqual(['180']);
    // The spans are made once; a new facing only moves data-on.
    compassLabels(host as unknown as HTMLElement, marks.map(mark => ({ ...mark, on: mark.value === 0 })));
    expect(made).toHaveLength(4); expect(made.filter(el => el.on).map(el => el.dataset.value)).toEqual(['0']);
    expect(compassLabels(host as unknown as HTMLElement, marks, true)).toEqual([]);
    vi.unstubAllGlobals();
  });
  it('passes the world to the 3D stage and keeps a layer for the compass labels', () => {
    const html = renderToStaticMarkup(createElement(Stage3D, { run: runSprite(spriteSamples[0]!.program), label: 'Stage', world: 'dock', onLost: () => {} }));
    expect(html).toContain('data-world="dock"'); expect(html).toContain('class="stage3d-ruler stage3d-compass"');
  });
  it('places glowing stones along the walk trajectory in world path matching the 2D contract (STONE_NEAR=14, STONE_MAX=12)', () => {
    const walks: Walks = [[[0, 0], [50, 0], [100, 0], [105, 0], [130, 0]]];
    const stones = glowStones(walks);
    expect(stones).toEqual([[50, 0], [100, 0], [130, 0]]);
    expect(STONE_NEAR).toBe(14);
    expect(STONE_MAX).toBe(12);

    const desert = buildDesert({ ground: false });
    desert.set({ sprite: { x: 130, y: 0, direction: 90 }, walks, pass: false, notYet: false, world: 'path' });
    expect(desert.stoneMarks).toEqual([
      { index: 1, x: 1, z: 0 },
      { index: 2, x: 2, z: 0 },
      { index: 3, x: 2.6, z: 0 },
    ]);
    const halos = named<THREE.InstancedMesh>(desert, 'stone-halos');
    const pebbles = named<THREE.InstancedMesh>(desert, 'stone-pebbles');
    const rims = named<THREE.InstancedMesh>(desert, 'stone-rims');
    expect(halos.count).toBe(3);
    expect(pebbles.count).toBe(3);
    expect(rims.count).toBe(3);
    expect(halos.renderOrder).toBe(10);
    expect(pebbles.renderOrder).toBe(10);
    expect(rims.renderOrder).toBe(10);

    desert.set({ sprite: { x: 130, y: 0, direction: 90 }, walks, pass: false, notYet: false, world: 'dock' });
    expect(desert.stoneMarks).toEqual([]);
    expect(halos.count).toBe(0);

    desert.dispose();
  });
  it('labels the glowing stones in Stage3D with stone numbers; none on a small stage', () => {
    const made: { className: string; dataset: Record<string, string>; textContent: string }[] = [];
    const span = () => { const el = { className: '', dataset: {} as Record<string, string>, textContent: '',
      hasAttribute: () => false, toggleAttribute: () => {} }; made.push(el); return el; };
    vi.stubGlobal('document', { createElement: span });
    const host = { dataset: {} as Record<string, string>, children: [] as unknown[], replaceChildren(...kids: unknown[]) { this.children = kids; } };
    const marks = [{ index: 1, at: { x: 50, y: 50, on: true } }, { index: 2, at: { x: 100, y: 100, on: true } }];
    const labels = stoneLabels(host as unknown as HTMLElement, marks);
    expect(labels.map(l => l.seat)).toEqual(['above', 'above']);
    expect(labels.every(l => l.reach === STONE_REACH)).toBe(true);
    expect(made.map(el => el.textContent)).toEqual(['1', '2']);
    expect(made.map(el => el.className)).toEqual(Array(2).fill('stage3d-pin stage3d-stone-mark'));
    expect(stoneLabels(host as unknown as HTMLElement, marks, true)).toEqual([]);
    vi.unstubAllGlobals();
  });
  it('passes world path to the 3D stage and keeps a layer for the stone labels', () => {
    const html = renderToStaticMarkup(createElement(Stage3D, { run: runSprite(spriteSamples[0]!.program), label: 'Stage', world: 'path', onLost: () => {} }));
    expect(html).toContain('data-world="path"'); expect(html).toContain('class="stage3d-ruler stage3d-stones"');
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
  it("keeps the found pond's screen disc off Pong's screen box (he stands at its edge, never on the water)", () => {
    const fails: string[] = [];
    for (const rules of [FIX, WRITE]) {
      const desert = buildDesert({ ground: false }); start(desert, rules); desert.setReach(FOOT);
      const at: [number, number] = [rules.goal.x, rules.goal.y];
      desert.set({ sprite: { x: at[0], y: at[1], direction: 90 }, walks: [[[0, 0], [at[0], 0], at]], pass: true, notYet: false, ...rules });
      settle(desert); desert.root.updateMatrixWorld(true);
      const pond = named(desert, 'pond'), r = pond.getWorldScale(new THREE.Vector3()).x;
      for (const [width, height] of sizes) for (const [view, pitch] of views) {
        const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 80); frameCamera(camera, pitch);
        // Pong's feet (his box's lowest 0.1 m): the water must not reach under them.
        const feet = new THREE.Box3(BODY.min.clone(), new THREE.Vector3(BODY.max.x, 0.1, BODY.max.z));
        const pong = screenBox(feet, desert.pongBody, camera, width, height)!, water = screenDisc(r * 0.7, pond, camera, width, height)!;
        if (overlaps(pong, water)) fails.push(`${rules.step} ${view} ${width}: Pong ${JSON.stringify(pong)} pond ${JSON.stringify(water)}`);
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
    // The cross's corners on the sand: their box, out to the next 0.1 px (never short of them); none while it is hidden.
    const covers = (got: Box | null, want: Box) => {
      expect(got).not.toBeNull();
      const [g, w] = [[got!.x, got!.y, got!.x + got!.w, got!.y + got!.h], [want.x, want.y, want.x + want.w, want.y + want.h]];
      for (const i of [0, 1]) { expect(g[i]!).toBeLessThanOrEqual(w[i]!); expect(g[i]!).toBeGreaterThan(w[i]! - 0.11); }
      for (const i of [2, 3]) { expect(g[i]!).toBeGreaterThanOrEqual(w[i]!); expect(g[i]!).toBeLessThan(w[i]! + 0.21); }
    };
    covers(screenSpan([{ x: 0, z: 0 }, { x: 0.5, z: 0.5 }, { x: -0.25, z: 0.1 }], 0, camera, 200, 200), { x: 75, y: 100, w: 75, h: 50 });
    covers(screenSpan([{ x: 0.0004, z: 0.0004 }, { x: 0.1, z: 0.1 }], 0, camera, 200, 200), { x: 100.04, y: 100.04, w: 9.96, h: 9.96 });
    expect(screenSpan([], 0, camera, 200, 200)).toBeNull();
  });
});

describe("the fix step's opening: Pong walks toward the goal (Owner 31 Oct 14:30; Relief 15:08 gate)", () => {
  // Relief's gate: from when the stage appears, the centre of Pong's screen box to the goal's spot, every 0.12 s for 6 s. It
  // starts a quarter of the stage away (145 px of 578 at 1366), never grows by more than 10 px. The goal is under the storm
  // now (Owner 19:17), so the spot is measured where it lies, as the oasis stand-in stood there before.
  // The run is the fix starter auto-played (go to x:100 y:0, change x by -30), held up to 1.5 s for the scene, 0.7 s a line.
  const frames: [number, number][][][] = [[[[0, 0]]], [[[0, 0]], [[100, 0]]], [[[0, 0]], [[100, 0], [70, 0]]]];
  const ends: [number, number][] = [[0, 0], [100, 0], [70, 0]];
  const centre = (b: Box) => [b.x + b.w / 2, b.y + b.h / 2] as const;
  const spot = new THREE.Object3D(); { const g = toM(50, 0); spot.position.set(g.x, 0, g.z); spot.updateMatrixWorld(); }
  const measure = (width: number, hold: number, phase: number) => {
    const height = width * 0.75, camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 80); frameCamera(camera, PLAY_PITCH);
    const desert = buildDesert({ ground: false });
    desert.setReach(FOOT);
    desert.setPace(walkPace(0.477, 1.5)); // Pong's real pace (pong-low.glb at 0.70 m, walk clip x1.5)
    desert.set({ sprite: { x: 0, y: 0, direction: 90 }, walks: [], pass: false, notYet: false, ...FIX });
    const out = { start: 0, rise: 0, onScreen: false };
    let next = 0, sample = phase, low = Infinity;
    for (let t = 0; t < 6; t += 1 / 60) {
      if (next < frames.length && t >= hold + next * 0.7) {
        desert.set({ sprite: { x: ends[next]![0], y: ends[next]![1], direction: 90 }, walks: frames[next]!, pass: false, notYet: false, ...FIX }); next++;
      }
      if (t >= sample) {
        desert.root.updateMatrixWorld(true);
        const p = centre(screenBox(BODY, desert.pongBody, camera, width, height)!), box = screenDisc(0.18, spot, camera, width, height)!, o = centre(box);
        const gap = Math.hypot(p[0] - o[0], p[1] - o[1]);
        if (sample === phase) { out.start = gap; out.onScreen = box.x >= 0 && box.y >= 0 && box.x + box.w <= width && box.y + box.h <= height; }
        out.rise = Math.max(out.rise, gap - low); low = Math.min(low, gap); sample += 0.12;
      }
      desert.tick(1 / 60);
    }
    desert.dispose();
    return out;
  };
  it('starts far off with the goal in view, and never walks away from it by 10 px, even as the go to jumps past it', () => {
    for (const width of [578, 358]) for (const hold of [0, 0.2, 0.9, 1.5]) for (const phase of [0, 0.04, 0.08]) {
      const { start: from, rise, onScreen } = measure(width, hold, phase);
      expect(onScreen, `${width} ${hold} ${phase}`).toBe(true);
      expect(from, `${width} ${hold} ${phase}`).toBeGreaterThanOrEqual(width / 4);
      expect(rise, `${width} ${hold} ${phase}`).toBeLessThanOrEqual(width === 578 ? 8 : 10);
    }
  });
});

describe("Stage3D's data-acting (the party paper waits for the walk, the result drawer for the cheer)", () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const page = (reduce: boolean, calm = false) => {
    vi.stubGlobal('window', { location: { search: '' }, matchMedia: () => ({ matches: reduce }) });
    vi.stubGlobal('document', { documentElement: { hasAttribute: () => false, getAttribute: (name: string) => (calm && name === 'data-motion' ? 'calm' : null) } });
  };
  const sprite = runSprite(spriteSamples[0]!.program);
  const html = (walks: [number, number][][], extra: { cheer?: boolean } = {}) => renderToStaticMarkup(createElement(Stage3D, {
    run: { ...sprite, walks }, label: 'Stage', world: 'path', step: 'fix', goal: { x: 50, y: 0, direction: 90 }, locale: 'en', onLost: () => {}, ...extra,
  }));
  it('says walk from the very commit a run starts in, and nothing with Pong waiting at camp', () => {
    page(false);
    expect(html([[[0, 0]]])).toContain('data-acting="walk"');
    expect(html([[[0, 0], [50, 0]]], { cheer: true })).toContain('data-acting="walk"');
    expect(html([])).not.toContain('data-acting');
  });
  it('says nothing under reduced motion, calm, or with no page: nothing waits on a still pose (a Lite page draws no 3D)', () => {
    page(true); expect(html([[[0, 0]]])).not.toContain('data-acting');
    page(false, true); expect(html([[[0, 0]]])).not.toContain('data-acting');
    vi.unstubAllGlobals(); expect(html([[[0, 0]]])).not.toContain('data-acting');
  });
});

describe('budget and clean-up', () => {
  it('draws the stand-in Low scene in few calls, the storm included', () => {
    const desert = buildDesert({ tier: 'low', ground: false }); start(desert); stop(desert, [70, 0]); settle(desert);
    const cost = sceneCost(desert.root);
    expect(cost.triangles).toBeLessThan(20_000); expect(cost.calls).toBeLessThanOrEqual(30);
    desert.dispose();
  });
  it('disposes every geometry, material and texture it made, the storm\'s too, and leaves its parent', () => {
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
    expect(desert.root.getObjectByName('storm-veil')).toBeTruthy();
    const left = new Set(made);
    for (const each of made) each.addEventListener('dispose', () => left.delete(each));
    desert.dispose();
    expect(left.size).toBe(0); expect(scene.children).toEqual([]);
    expect(made.size).toBeGreaterThan(20);
  });
});
describe('trail mode (Q7 G1: Pong\'s desert trail, pysteps/trek.ts)', () => {
  const DOTS: [number, number][] = [[-200, 0], [-120, 40], [-30, 60], [50, 50], [110, 30]];
  const trail = (walked: number, legs: ('walked' | 'shown' | 'ahead')[], extra: Partial<DesertState> = {}, instant = false): DesertState => {
    const at = DOTS[walked]!;
    return {
      sprite: { x: at[0], y: at[1], direction: 90 }, walks: walked ? [DOTS.slice(1, walked + 1)] : [],
      goal: { x: 110, y: 30 }, pass: false, notYet: false, trail: { dots: DOTS, legs, instant }, ...extra,
    };
  };
  it('draws no ruler and no cross, a dot per leg end (a ring for a shown leg), and walks one leg at a time', () => {
    const desert = buildDesert({ ground: false });
    desert.set(trail(0, ['ahead', 'ahead', 'ahead', 'ahead']));
    expect(desert.marks).toEqual([]); expect(named<THREE.InstancedMesh>(desert, 'ruler').count).toBe(0);
    expect(named<THREE.InstancedMesh>(desert, 'trail-dots').count).toBe(4); expect(named<THREE.InstancedMesh>(desert, 'trail-rings').count).toBe(0);
    expect(named(desert, 'trail-dots').renderOrder).toBe(10);
    expect(desert.pose()).toMatchObject({ x: -200, y: 0, moving: false });
    // A right step: Pong walks the first leg (never a jump), footprints as he goes.
    expect(desert.set(trail(1, ['walked', 'ahead', 'ahead', 'ahead']))).toBe(true);
    expect(desert.pose().moving).toBe(true);
    settle(desert);
    expect(desert.pose()).toMatchObject({ x: -120, y: 40, moving: false }); expect(desert.prints).toBeGreaterThan(0);
    // A shown step: the next leg walks too, its end a ring.
    desert.set(trail(2, ['walked', 'shown', 'ahead', 'ahead']));
    expect(desert.pose().moving).toBe(true); settle(desert);
    expect(desert.pose()).toMatchObject({ x: -30, y: 60 });
    expect(named<THREE.InstancedMesh>(desert, 'trail-dots').count).toBe(3); expect(named<THREE.InstancedMesh>(desert, 'trail-rings').count).toBe(1);
    expect(desert.miss).toBe(false); expect(named(desert, 'cross').visible).toBe(false); expect(desert.state).toBe('storm');
    desert.dispose();
  });
  it('clears the place on arrival and cheers; shown at once (reopen) it stands there grown in with no walk and no cheer', () => {
    const all = ['walked', 'walked', 'walked', 'walked'] as const;
    const end = (instant: boolean) => trail(4, [...all], { pass: true, ended: true }, instant);
    const desert = buildDesert({ ground: false });
    desert.set(trail(3, [...all.slice(0, 3), 'ahead'])); settle(desert);
    desert.set(end(false)); expect(desert.state).toBe('found');
    settle(desert);
    expect(desert.storm.cleared).toBe(true); expect(desert.oasis.visible).toBe(true); expect(desert.cheering).toBe(false);
    desert.dispose();
    const again = buildDesert({ ground: false });
    expect(again.set(end(true))).toBe(false);
    expect(again.pose()).toMatchObject({ x: 110, y: 30, moving: false });
    expect(again.storm.cleared).toBe(true); expect(again.oasis.visible).toBe(true); expect(again.grown).toBeCloseTo(1, 9); expect(again.cheering).toBe(false);
    again.dispose();
  });
  it('G4: a trail to the camp ends at a lantern that lights, to the supply tent at a tent with crates, never the oasis', () => {
    const all = ['walked', 'walked', 'walked', 'walked'] as const;
    const to = (place: 'camp' | 'tent' | undefined, walked: number, legs: readonly ('walked' | 'ahead')[], instant: boolean, end = false): DesertState => {
      const base = trail(walked, [...legs], end ? { pass: true, ended: true } : {}, instant);
      return { ...base, trail: { ...base.trail!, ...(place && { place }) } };
    };
    const lamp = (desert: Desert) => (named<THREE.Mesh>(desert, 'lantern-lamp').material as THREE.MeshBasicMaterial).color.getHex();
    // Walked in: the lantern shows only as far as the glimpse (Owner 14 Nov) and stays dark until Pong arrives, then stands
    // there whole and lit, where the oasis would be.
    const camp = buildDesert({ ground: false });
    camp.set(to('camp', 3, [...all.slice(0, 3), 'ahead'], false)); settle(camp);
    expect(camp.landmark.visible).toBe(true); expect(camp.landmark.scale.x).toBeLessThan(1); expect(lamp(camp)).not.toBe(0xffd36b);
    expect(camp.oasis.visible).toBe(false);
    camp.set(to('camp', 4, all, false, true)); settle(camp);
    expect(camp.state).toBe('found'); expect(camp.oasis.visible).toBe(false); expect(camp.landmark.visible).toBe(true);
    expect(named(camp, 'lantern').visible).toBe(true); expect(named(camp, 'supply-tent').visible).toBe(false);
    expect(lamp(camp)).toBe(0xffd36b); expect(camp.cheering).toBe(false);
    camp.dispose();
    // Shown at once (a reopen): the supply tent stands there grown in, crates and all.
    const tent = buildDesert({ ground: false });
    tent.set(to('tent', 4, all, true, true));
    expect(tent.oasis.visible).toBe(false); expect(tent.landmark.visible).toBe(true);
    expect(named(tent, 'supply-tent').visible).toBe(true); expect(named(tent, 'lantern').visible).toBe(false);
    expect(named(tent, 'supply-crates').scale.x).toBeCloseTo(1, 6);
    tent.dispose();
    // No place: the oasis, as in G1 to G3.
    const oasis = buildDesert({ ground: false });
    oasis.set(to(undefined, 4, all, true, true));
    expect(oasis.oasis.visible).toBe(true); expect(oasis.landmark.visible).toBe(false);
    oasis.dispose();
  });
  it('G6: a trail to Nana ends at her workshop with a gear that turns, to the yard at a sand boat whose sail rises', () => {
    const all = ['walked', 'walked', 'walked', 'walked'] as const;
    const to = (place: 'nana' | 'yard', walked: number, legs: readonly ('walked' | 'ahead')[], instant: boolean, end = false): DesertState => {
      const base = trail(walked, [...legs], end ? { pass: true, ended: true } : {}, instant);
      return { ...base, trail: { ...base.trail!, place } };
    };
    const others = (desert: Desert, own: string) => ['lantern', 'supply-tent', 'workshop', 'boat-yard']
      .filter(name => name !== own).map(name => named(desert, name).visible);
    // Walked in: the workshop shows only as far as the glimpse, its gear short of a quarter, until Pong arrives; then it
    // stands there whole, the gear turned a quarter.
    const nana = buildDesert({ ground: false });
    nana.set(to('nana', 3, [...all.slice(0, 3), 'ahead'], false)); settle(nana);
    expect(nana.landmark.visible).toBe(true); expect(named(nana, 'workshop-gear').rotation.y).toBeLessThan(Math.PI / 2 - 0.1);
    nana.set(to('nana', 4, all, false, true)); settle(nana);
    expect(nana.state).toBe('found'); expect(nana.oasis.visible).toBe(false); expect(nana.landmark.visible).toBe(true);
    expect(named(nana, 'workshop').visible).toBe(true); expect(others(nana, 'workshop')).toEqual([false, false, false]);
    expect(named(nana, 'workshop-gear').rotation.y).toBeCloseTo(Math.PI / 2, 6);
    nana.dispose();
    // Shown at once (a reopen): the boat stands there with its sail all the way up.
    const yard = buildDesert({ ground: false });
    yard.set(to('yard', 4, all, true, true));
    expect(yard.oasis.visible).toBe(false); expect(yard.landmark.visible).toBe(true);
    expect(named(yard, 'boat-yard').visible).toBe(true); expect(others(yard, 'boat-yard')).toEqual([false, false, false]);
    expect(named(yard, 'boat-sail').scale.y).toBeCloseTo(1, 6);
    yard.dispose();
  });
  it('G6 r2 (Relief 08:00 M1, M2): the camera keeps every trail place whole, the boat with its sail up, at any stage shape', () => {
    const all = ['walked', 'walked', 'walked', 'walked'] as const;
    const point = new THREE.Vector3();
    for (const place of ['camp', 'tent', 'nana', 'yard', undefined] as const) {
      const desert = buildDesert({ ground: false }), base = trail(4, [...all], { pass: true, ended: true }, true);
      desert.set({ ...base, trail: { ...base.trail!, ...(place && { place }) } });
      const corners = desert.placeFrame;
      expect(corners.length, `${place}`).toBeGreaterThanOrEqual(6);
      if (place === 'yard') {
        // The sail's top (0.84 m up) is in the box: it is measured at full size, not as it grows.
        expect(Math.max(...corners.map(c => c.y))).toBeGreaterThan(0.8);
        desert.root.updateMatrixWorld(true);
        const sail = new THREE.Box3().setFromObject(named(desert, 'boat-sail'));
        expect(sail.max.y - sail.min.y).toBeGreaterThan(0.5);
      }
      for (const aspect of [16 / 9, 4 / 3, 1, 0.75]) {
        const camera = new THREE.PerspectiveCamera(34, aspect, 0.1, 80);
        placeCamera(camera, PLAY_PITCH, fitCamera(camera, PLAY_PITCH, 0.95, [...framedWith(base.walks), ...corners]));
        for (const corner of corners) {
          point.copy(corner).project(camera);
          expect(Math.abs(point.x), `${place} at ${aspect.toFixed(2)}`).toBeLessThanOrEqual(1);
          expect(Math.abs(point.y), `${place} at ${aspect.toFixed(2)}`).toBeLessThanOrEqual(1);
        }
      }
      desert.dispose();
    }
    // Outside trail mode there is no place to keep: L1's framing is unchanged.
    const plain = buildDesert({ ground: false });
    plain.set({ sprite: { x: 110, y: 30, direction: 90 }, walks: [[[0, 0], [110, 30]]], goal: { x: 110, y: 30 }, pass: true, notYet: false, ended: true });
    expect(plain.placeFrame).toEqual([]);
    plain.dispose();
  });
  it('Owner 14 Nov: each leg shows more of the place (the glimpse), the camera peeks at it, water only on arrival', () => {
    expect(trailShare(['walked', 'shown', 'ahead', 'ahead'])).toBe(0.5); expect(trailShare([])).toBe(0);
    expect(seenBy(0.5, 0, 1)).toBe(0.5); expect(seenBy(0.1, 0.2, 0.4)).toBe(0); expect(seenBy(0.9, 0.2, 0.4)).toBe(1);
    const desert = buildDesert({ ground: false });
    desert.set(trail(0, ['ahead', 'ahead', 'ahead', 'ahead']));
    expect(desert.glimpsed).toBe(0); expect(desert.peeking).toBe(false); expect(desert.oasis.visible).toBe(false);
    // A right step: Pong walks first; only once he stops does the camera peek and the first part grow in.
    expect(desert.set(trail(1, ['walked', 'ahead', 'ahead', 'ahead']))).toBe(true);
    let peeked = false, grewWhileWalking = false;
    for (let n = 0; n < 4000 && desert.tick(1 / 30); n++) {
      if (desert.pose().moving && desert.glimpsed > 0) grewWhileWalking = true;
      if (desert.peeking) peeked = true;
    }
    expect(grewWhileWalking).toBe(false); expect(peeked).toBe(true); expect(desert.peeking).toBe(false);
    expect(desert.glimpsed).toBeCloseTo(0.25, 9); expect(desert.oasis.visible).toBe(true);
    const pond = named(desert, 'pond');
    expect(pond.scale.x).toBeLessThan(0.01);
    // More legs, more of it; the water still waits for Pong to arrive.
    desert.set(trail(3, ['walked', 'shown', 'walked', 'ahead'])); settle(desert);
    expect(desert.glimpsed).toBeCloseTo(0.75, 9); expect(pond.scale.x).toBeLessThan(0.01);
    desert.dispose();
    // A trail shown at once (a reopen) shows the glimpse at once; the camera still peeks at it once, and nothing grows.
    const again = buildDesert({ ground: false });
    expect(again.set(trail(2, ['walked', 'walked', 'ahead', 'ahead'], {}, true))).toBe(true);
    expect(again.glimpsed).toBeCloseTo(0.5, 9); expect(again.oasis.visible).toBe(true);
    let looked = false, steady = true;
    for (let n = 0; n < 4000 && again.tick(1 / 30); n++) { if (again.peeking) looked = true; if (Math.abs(again.glimpsed - 0.5) > 1e-9) steady = false; }
    expect(looked).toBe(true); expect(steady).toBe(true); expect(again.peeking).toBe(false);
    // Under reduced motion it neither peeks nor waits.
    const calm = buildDesert({ ground: false, reduced: true });
    expect(calm.set(trail(2, ['walked', 'walked', 'ahead', 'ahead'], {}, true))).toBe(false);
    expect(calm.glimpsed).toBeCloseTo(0.5, 9); expect(calm.peeking).toBe(false);
    calm.dispose();
    // Fewer legs (a new lesson) cut it back at once.
    again.set(trail(0, ['ahead', 'ahead', 'ahead', 'ahead'], {}, true));
    expect(again.glimpsed).toBe(0); expect(again.oasis.visible).toBe(false);
    again.dispose();
  });
  it('under reduced motion places Pong at the end of the leg with no walk', () => {
    const desert = buildDesert({ ground: false, reduced: true });
    desert.set(trail(0, ['ahead', 'ahead', 'ahead', 'ahead']));
    expect(desert.set(trail(1, ['walked', 'ahead', 'ahead', 'ahead']))).toBe(false);
    expect(desert.pose()).toMatchObject({ x: -120, y: 40, moving: false });
    desert.dispose();
  });
  it('turns trail mode off again for a Scratch step: the ruler is back and no dots show', () => {
    const desert = buildDesert({ ground: false });
    desert.set(trail(1, ['walked', 'ahead', 'ahead', 'ahead'])); settle(desert);
    start(desert);
    expect(desert.marks.length).toBeGreaterThan(0); expect(named<THREE.InstancedMesh>(desert, 'trail-dots').count).toBe(0);
    desert.dispose();
  });
});

describe('Pong answer gestures (Relief P1 minor: right cheers, wrong looks again, never when still)', () => {
  it('a pass on the found oasis cheers, with Nana waving and the oasis grown', () => {
    expect(pongGesture('party', false)).toEqual({ pong: PONG_RIGHT, nana: 'wave', grown: true });
    expect(PONG_RIGHT).toBe('cheer');
  });
  it('a wrong stop looks again, with no wave', () => {
    expect(pongGesture('wrong', false)).toEqual({ pong: PONG_WRONG });
    expect(PONG_WRONG).toBe('look-again');
  });
  it('reduced motion or a trail shown at once plays neither', () => {
    expect(pongGesture('party', true)).toEqual({});
    expect(pongGesture('wrong', true)).toEqual({});
  });
  it('any other mood plays nothing', () => {
    expect(pongGesture('found', false)).toEqual({});
    expect(pongGesture('', false)).toEqual({});
  });
});

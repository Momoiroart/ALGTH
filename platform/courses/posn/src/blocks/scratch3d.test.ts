// Desert C0: the pure rules of the 3D desert stage (scratch3d.ts), with no three.js and no page.
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CAMP, CELL, DESERT_COPY, HOP_M, HOP_RISE, HOP_S, HOP_TOP_M, MAX_LAG_S, OASIS_FALLBACK_M, OASIS_MIN_M, RULER_TICK, WRONG_ENDS, createWalker,
  directionOf, fromM, headingY, hopOf, missLabel, missOf, nanaLine, oasisRadius, oasisState, pathBetween, placeLabel, pongChip, pongSide, reachOf,
  rulerOf, shortTurn, shown, stageActing, stormOf, toM, walkPace, walkTimeScale, want3d, wrapDirection, type Footprint,
} from './scratch3d.ts';
import type { Point } from './sprite.ts';

const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;

describe('mapping: 50 Scratch steps are 1 m, Scratch y is three -Z', () => {
  it('maps and maps back exactly, with no rounding', () => {
    expect(toM(50, 50)).toEqual({ x: 1, z: -1 });
    expect(toM(240, -180)).toEqual({ x: 4.8, z: 3.6 });
    const odd: Point = [33.333, -17.25]; const m = toM(...odd);
    expect(fromM(m.x, m.z)[0]).toBeCloseTo(odd[0], 12); expect(fromM(m.x, m.z)[1]).toBeCloseTo(odd[1], 12);
    expect(CELL).toBe(50);
  });
  it('turns a Scratch direction into a turn about Y for a model facing +Z', () => {
    const facing = (direction: number) => { const a = headingY(direction); return { x: Math.sin(a), z: Math.cos(a) }; };
    expect(near(facing(90).x, 1) && near(facing(90).z, 0)).toBe(true); // right is +X
    expect(near(facing(0).z, -1)).toBe(true); // up (Scratch +y) is -Z
    expect(near(facing(-90).x, -1)).toBe(true);
    expect(near(facing(180).z, 1)).toBe(true);
    expect(wrapDirection(270)).toBe(-90); expect(wrapDirection(-180)).toBe(180); expect(wrapDirection(90)).toBe(90);
    expect(directionOf([0, 0], [10, 0])).toBe(90); expect(directionOf([0, 0], [0, 10])).toBe(0); expect(directionOf([5, 5], [5, 5])).toBe(90);
    expect(near(shortTurn(0.1, 2 * Math.PI - 0.1), -0.1)).toBe(true);
  });
});

describe('pathBetween: the legs from one replay frame to the next', () => {
  it('walks a move, hops a go to, and skips a step that goes nowhere', () => {
    expect(pathBetween([[[0, 0]]], [[[0, 0], [30, 0]]])).toEqual([{ from: [0, 0], to: [30, 0], hop: false }]);
    expect(pathBetween([[[0, 0], [30, 0]]], [[[0, 0], [30, 0]], [[100, 0]]])).toEqual([{ from: [30, 0], to: [100, 0], hop: true }]);
    expect(pathBetween([[[0, 0]]], [[[0, 0], [0, 0]]])).toEqual([]);
    expect(pathBetween([[[0, 0]]], [[[0, 0], [10, 0], [10, 40]]])).toEqual([
      { from: [0, 0], to: [10, 0], hop: false }, { from: [10, 0], to: [10, 40], hop: false },
    ]);
  });
  it('is null when the next frame does not carry on (Back, a new run, a reset)', () => {
    expect(pathBetween([[[0, 0], [30, 0]]], [[[0, 0]]])).toBeNull();
    expect(pathBetween([[[0, 0], [30, 0]]], [[[0, 0], [20, 0]]])).toBeNull();
    expect(pathBetween([[[0, 0]], [[100, 0]]], [[[0, 0]]])).toBeNull();
    expect(pathBetween([], [[[0, 0]]])).toBeNull();
    expect(pathBetween([[[0, 0]]], [])).toBeNull();
  });
});

describe('createWalker: Pong between frames', () => {
  it('interpolates a walk at his pace and ends exactly on the point', () => {
    const walker = createWalker([0, 0], 90, 0.5);
    walker.walk([{ from: [0, 0], to: [25, 0], hop: false }], 0); // 0.5 m: 1 s, within MAX_LAG_S
    expect(walker.busy).toBe(true);
    expect(walker.step(0.5)).toBe(true);
    expect(walker.pose()).toMatchObject({ x: 12.5, y: 0, moving: true, hop: false, facing: 90 });
    expect(walker.rate).toBe(1);
    expect(walker.walkLeft()).toBeCloseTo(0.25, 12);
    expect(walker.step(5)).toBe(false);
    expect(walker.pose()).toEqual({ x: 25, y: 0, lift: 0, facing: 0, moving: false, hop: false, span: 0 });
  });
  it('never rounds: an odd point is reached exactly', () => {
    const walker = createWalker([0, 0]);
    walker.walk([{ from: [0, 0], to: [33.3333, -17.125], hop: false }], 90);
    for (let i = 0; i < 100; i++) walker.step(1 / 60);
    walker.step(10);
    expect(walker.pose().x).toBe(33.3333); expect(walker.pose().y).toBe(-17.125);
  });
  it('hops a short go to in HOP_S, lifted HOP_M at the middle', () => {
    const walker = createWalker([0, 0]);
    walker.walk([{ from: [0, 0], to: [10, 0], hop: true }], 90);
    walker.step(HOP_S / 2);
    const mid = walker.pose();
    expect(mid.hop).toBe(true); expect(mid.lift).toBeCloseTo(HOP_M, 9); expect(mid.x).toBeCloseTo(5, 9); expect(mid.span).toBeCloseTo(HOP_S, 9);
    expect(walker.walkLeft()).toBe(0);
    walker.step(HOP_S / 2 + 1e-9);
    expect(walker.pose()).toMatchObject({ x: 10, y: 0, lift: 0, moving: false });
  });
  it("jumps the fix step's 2 m go to high over the oasis: up first, then across (Owner 31 Oct 14:30, Relief 15:08)", () => {
    const jump = hopOf([0, 0], [100, 0]);
    expect(jump.lift).toBeCloseTo(Math.min(HOP_TOP_M, HOP_RISE * 2), 9); expect(jump.lift).toBeGreaterThan(0.66 + 0.3);
    expect(jump.seconds).toBeCloseTo(HOP_S * Math.sqrt(jump.lift / HOP_M), 9);
    expect(hopOf([0, 0], [1000, 0]).lift).toBe(HOP_TOP_M);
    const walker = createWalker([0, 0]);
    walker.walk([{ from: [0, 0], to: [100, 0], hop: true }], 90);
    walker.step(jump.seconds / 4);
    // A quarter in he is most of the way up but only 16% across (smoothstep along, sine up): he rises before he crosses.
    const rising = walker.pose();
    expect(rising.x).toBeCloseTo(100 * 0.15625, 6); expect(rising.lift).toBeCloseTo(jump.lift * Math.SQRT1_2, 6);
    walker.step(jump.seconds / 4);
    expect(walker.pose().x).toBeCloseTo(50, 6); expect(walker.pose().lift).toBeCloseTo(jump.lift, 6);
    walker.step(jump.seconds);
    expect(walker.pose()).toMatchObject({ x: 100, lift: 0, moving: false });
  });
  it('times the walk in from camp on its own: never sped up by the replay queued behind it', () => {
    const walker = createWalker([-200, 0], 90, 0.25);
    walker.walk([{ from: [-200, 0], to: [0, 0], hop: false, seconds: 2.8 }, { from: [0, 0], to: [500, 0], hop: false }], 90);
    walker.step(0.01);
    // 4 m in 2.8 s at a 0.25 m/s pace: the walk clip runs (4 / 2.8) / 0.25 times faster to keep his feet planted.
    expect(walker.rate).toBeCloseTo(4 / 2.8 / 0.25, 9);
    walker.step(1.39);
    expect(walker.pose().x).toBeCloseTo(-100, 6);
    walker.step(1.4);
    expect(walker.pose().x).toBeCloseTo(0, 6);
    // Then the replay's own 10 m (40 s at 0.25 m/s) runs under the lag rule.
    walker.step(0.01);
    expect(walker.rate).toBeGreaterThan(30);
  });
  it('speeds up past MAX_LAG_S of queued walking, then back to 1', () => {
    const walker = createWalker([0, 0], 90, 0.5);
    walker.walk([{ from: [0, 0], to: [500, 0], hop: false }], 90); // 10 m: 20 s at 0.5 m/s
    walker.step(0.01);
    expect(walker.rate).toBeCloseTo(20 / MAX_LAG_S, 3);
    walker.step(100);
    expect(walker.rate).toBe(1); expect(walker.pose().x).toBe(500);
  });
  it('keeps where he is along a leg when his pace changes', () => {
    const walker = createWalker([0, 0], 90, 0.5);
    walker.walk([{ from: [0, 0], to: [30, 0], hop: false }], 90); // 0.6 m: 1.2 s
    walker.step(0.5);
    expect(walker.pose().x).toBeCloseTo(12.5, 9);
    walker.pace = 1;
    expect(walker.pose().x).toBeCloseTo(12.5, 9);
    walker.step(0.2);
    expect(walker.pose().x).toBeCloseTo(22.5, 9);
  });
  it('is placed, not walked, by place()', () => {
    const walker = createWalker([0, 0]);
    walker.walk([{ from: [0, 0], to: [100, 0], hop: false }], 90);
    walker.place([70, 0], -90);
    expect(walker.busy).toBe(false); expect(walker.pose()).toMatchObject({ x: 70, y: 0, facing: -90, moving: false });
  });
});

describe("GPT's walk clip contract", () => {
  it('pace and time scale are inverses (0.34 m/s x scale x time scale)', () => {
    for (const scale of [0.4, 1, 2.3]) for (const time of [1, 1.5, 2]) {
      expect(walkPace(scale, time)).toBeCloseTo(0.34 * scale * time, 12);
      expect(walkTimeScale(scale, walkPace(scale, time))).toBeCloseTo(time, 12);
    }
  });
});

describe('oasisState: the same exact goal test as program.ts', () => {
  it('hidden, storm, found and wrong', () => {
    expect(oasisState({ at: { x: 0, y: 0 } })).toBe('hidden');
    expect(oasisState({ goal: { x: 100, y: 0 }, at: { x: 0, y: 0 } })).toBe('storm');
    expect(oasisState({ goal: { x: 100, y: 0 }, at: { x: 100, y: 0 }, pass: true })).toBe('found');
    expect(oasisState({ goal: { x: 100, y: 0 }, at: { x: 70, y: 0 }, notYet: true })).toBe('wrong');
    // A near miss is never found.
    expect(oasisState({ goal: { x: 100, y: 0 }, at: { x: 99.999, y: 0 }, pass: true, notYet: true })).toBe('wrong');
    // Before a Check or the end of the child's own Run, the storm stays, even with Pong on the goal (Owner 19:17 item 6).
    expect(oasisState({ goal: { x: 100, y: 0 }, at: { x: 100, y: 0 }, notYet: false })).toBe('storm');
  });
  it("ends on the last frame of the child's own Run, with no Check", () => {
    expect(oasisState({ goal: { x: 50, y: 0 }, at: { x: 50, y: 0 }, ended: true })).toBe('found');
    expect(oasisState({ goal: { x: 50, y: 0 }, at: { x: 70, y: 0 }, ended: true })).toBe('wrong');
    expect(oasisState({ goal: { x: 50, y: 0 }, at: { x: 70, y: 0 }, ended: false })).toBe('storm');
  });
});

describe('missOf and missLabel: the one label under a wrong stop (Owner 19:17 item 5)', () => {
  it('is too far past the goal or short of it on the one axis that is off, from camp', () => {
    expect(CAMP).toEqual([-200, 0]);
    expect(missOf([50, 0], [70, 0])).toEqual({ kind: 'far', steps: 20 });
    expect(missOf([50, 0], [30, 0])).toEqual({ kind: 'short', steps: 20 });
    expect(missOf([50, 0], [100, 0])).toEqual({ kind: 'far', steps: 50 });
    expect(missOf([30, 40], [30, 0])).toEqual({ kind: 'short', steps: 40 });
    expect(missOf([30, 40], [30, 60])).toEqual({ kind: 'far', steps: 20 });
    expect(missOf([30, 40], [10, 40])).toEqual({ kind: 'short', steps: 20 });
  });
  it('gives both gaps when both axes are off, or the off axis runs through camp, and null on the goal', () => {
    expect(missOf([30, 40], [10, 0])).toEqual({ kind: 'off', x: 20, y: 40 });
    expect(missOf([50, 0], [50, 20])).toEqual({ kind: 'off', x: 0, y: 20 });
    expect(missOf([50, 0], [50, 0])).toBeNull();
  });
  it('reads in steps, EN and TH, as display only', () => {
    expect(missLabel([50, 0], [70, 0], 'en')).toBe('20 steps too far');
    expect(missLabel([50, 0], [30, 0], 'en')).toBe('20 steps short');
    expect(missLabel([50, 0], [70, 0], 'th')).toBe('เลยไป 20 ก้าว');
    expect(missLabel([50, 0], [30, 0], 'th')).toBe('ยังไม่ถึง อีก 20 ก้าว');
    expect(missLabel([50, 0], [51, 0], 'en')).toBe('1 step too far');
    expect(missLabel([30, 40], [10, 0], 'en')).toBe('x 20, y 40 off');
    expect(missLabel([30, 40], [10, 0], 'th')).toBe('ห่าง x 20, y 40');
    expect(missLabel([100, 0], [80.0000000001, 0], 'en')).toBe('20 steps short');
    expect(missLabel([50, 0], [50, 0], 'en')).toBe('');
    expect(shown(19.9999999999)).toBe('20'); expect(shown(12.5)).toBe('12.5');
  });
});

describe('rulerOf and stormOf: the sand ruler and the storm cover (Owner 19:17 items 1 and 2)', () => {
  it('runs the ruler from camp to past the farthest likely stop, numbered at camp, 0, the goal and that stop', () => {
    expect(rulerOf([50, 0], WRONG_ENDS.fix)).toEqual({ x: { from: -200, to: 120, numbers: [-200, 0, 50, 100] } });
    // A run's own end past them stretches it, inside the play area.
    expect(rulerOf([50, 0], WRONG_ENDS.fix, [300, 0]).x.to).toBe(230);
  });
  it('adds only the y marks for a goal off the x axis', () => {
    const ruler = rulerOf([30, 40], WRONG_ENDS.write);
    expect(ruler).toEqual({ x: { from: -200, to: 60, numbers: [-200, 0, 30, 40] }, y: { at: 120, from: 0, to: 60, numbers: [0, 40] } });
    for (const value of [ruler.x.from, ruler.x.to, ruler.y!.at, ruler.y!.from, ruler.y!.to]) expect(Math.abs(value % RULER_TICK)).toBe(0);
  });
  it('covers the goal and every likely wrong stop, never camp', () => {
    const box = stormOf([50, 0], WRONG_ENDS.fix);
    expect(box).toEqual({ minX: 0, maxX: 140, minY: -60, maxY: 60 });
    const inside = ([x, y]: Point) => x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY;
    expect([[50, 0], ...WRONG_ENDS.fix!].every(point => inside(point as Point))).toBe(true);
    expect(inside(CAMP)).toBe(false);
    expect(stormOf([50, 0], WRONG_ENDS.fix, [300, 0]).maxX).toBe(240);
    const write = stormOf([30, 40], WRONG_ENDS.write);
    expect([[30, 40], ...WRONG_ENDS.write!].every(([x, y]) => x! >= write.minX && x! <= write.maxX && y! >= write.minY && y! <= write.maxY)).toBe(true);
  });
});

describe("stageActing: Stage3D's data-acting for the party paper and the result drawer", () => {
  const idle = { still: false, run: false, found: false, freshWalks: false, freshPass: false, settled: true, cheering: false };
  it('walk from the commit that starts a run, cheer once Pong is on the found oasis, then none', () => {
    expect(stageActing(idle)).toBeUndefined(); // waiting at camp
    // The run's first commit: the scene has not drawn it yet (and still says settled), so it already says walk.
    expect(stageActing({ ...idle, run: true, freshWalks: true })).toBe('walk');
    expect(stageActing({ ...idle, run: true, settled: false })).toBe('walk');
    // A right run: walking still wins until he arrives, then the cheer, then nothing.
    expect(stageActing({ ...idle, run: true, found: true, freshPass: true, settled: false })).toBe('walk');
    expect(stageActing({ ...idle, run: true, found: true, cheering: true })).toBe('cheer');
    expect(stageActing({ ...idle, run: true, found: true })).toBeUndefined();
    // A Check that passes a run already standing on the goal: the cheer from its first commit.
    expect(stageActing({ ...idle, run: true, found: true, freshPass: true })).toBe('cheer');
    // A wrong stop: walk, then none (no cheer).
    expect(stageActing({ ...idle, run: true, settled: true })).toBeUndefined();
  });
  it('acts nothing under still poses (reduced motion, calm, Lite) or on a stalled scene, so nothing waits', () => {
    for (const flag of ['still', 'stalled'] as const) {
      expect(stageActing({ ...idle, [flag]: true, run: true, freshWalks: true, settled: false })).toBeUndefined();
      expect(stageActing({ ...idle, [flag]: true, run: true, found: true, freshPass: true, cheering: true })).toBeUndefined();
    }
  });
});

describe('oasisRadius: the 20:31 clarity rule', () => {
  it('is 9 steps (0.18 m) with nothing near', () => {
    expect(OASIS_FALLBACK_M).toBeCloseTo(0.18, 12);
    expect(oasisRadius([100, 0])).toBeCloseTo(0.18, 12);
    expect(oasisRadius([100, 0], WRONG_ENDS.fix)).toBeCloseTo(0.18, 12);
  });
  it('stays under half the smallest gap to any wrong stop', () => {
    expect(oasisRadius([100, 0], [], [90, 0])).toBeCloseTo(0.45 * 0.2, 12);
    for (let gap = 1; gap <= 120; gap += 1.5) for (const [dx, dy] of [[1, 0], [0, 1], [0.6, 0.8]] as const) {
      const at: Point = [100 + dx * gap, dy * gap];
      expect(oasisRadius([100, 0], [], at)).toBeLessThan(gap / CELL / 2);
    }
    for (const step of ['fix', 'write'] as const) for (const goal of [[100, 0], [40, 40], [30, 40]] as Point[]) {
      const r = oasisRadius(goal, WRONG_ENDS[step]);
      for (const wrong of WRONG_ENDS[step]!) {
        const gap = Math.hypot(wrong[0] - goal[0], wrong[1] - goal[1]) / CELL;
        if (gap > 0) expect(r).toBeLessThan(gap / 2);
      }
    }
  });
  it('stops the grass short of the body of a Pong on dry sand, never under OASIS_MIN_M', () => {
    // On the sand 0.03 m short of him; side by side on screen 0.05 m (the screen boxes are only approximate; the closer c0a camera needs the extra 0.01 m).
    expect(oasisRadius([100, 0], [], [80, 0], 0.2)).toBeCloseTo(0.4 - 0.2 - 0.05, 12);
    expect(oasisRadius([100, 0], [], [90, 0], 0.2)).toBe(OASIS_MIN_M);
    expect(oasisRadius([100, 0], [], [100, 0], 0.2)).toBeCloseTo(0.18, 12);
  });
  // cc0f3437's Pong at 0.70 m: 0.26 m wide, his tail on the sand 0.335 m behind him, his nose 0.132 m in front.
  const PONG: Footprint = { minX: -0.13, maxX: 0.13, minZ: -0.335, maxZ: 0.132 };
  const BEHIND = 0.7 / Math.tan((52 * Math.PI) / 180);
  it('measures how far his body reaches towards the goal, by where he faces', () => {
    // At (70, 0), the goal at x 50: facing right his tail points at it; facing left, his nose.
    expect(reachOf(PONG, 90, [50, 0], [70, 0]).toward).toBeCloseTo(0.335, 9);
    expect(reachOf(PONG, -90, [50, 0], [70, 0]).toward).toBeCloseTo(0.132, 9);
    expect(reachOf(PONG, 0, [50, 0], [70, 0]).toward).toBeCloseTo(0.13, 9);
    const up = reachOf(PONG, 90, [30, 40], [30, 0]);
    expect(up.deep).toBeCloseTo(0.13, 9); expect(up.across).toBeCloseTo(0.335, 9);
    expect(reachOf(PONG, 180, [30, 40], [30, 0]).deep).toBeCloseTo(0.335, 9);
    // A short Pong facing his tail at the goal still keeps the grass off it (OASIS_MIN_M at least).
    expect(oasisRadius([50, 0], WRONG_ENDS.fix, [70, 0], reachOf(PONG, 90, [50, 0], [70, 0]), BEHIND)).toBe(OASIS_MIN_M);
  });
  it("keeps the grass out from behind his head when the goal is up the map from him (the tilted view)", () => {
    // L1 write: goal (30, 40), Pong stopped at (30, 0) facing right. His head shows BEHIND (0.55 m) up the sand.
    const r = oasisRadius([30, 40], WRONG_ENDS.write, [30, 0], reachOf(PONG, 90, [30, 40], [30, 0]), BEHIND);
    expect(r).toBeCloseTo(0.8 - 0.13 - 0.05 - BEHIND, 9);
    expect(r).toBeGreaterThanOrEqual(OASIS_MIN_M);
    // At (10, 0) the sideways gap clears him (it shrinks a little with the depth between them), within the clarity cap.
    const side = oasisRadius([30, 40], [], [10, 0], reachOf(PONG, 90, [30, 40], [10, 0]), BEHIND);
    expect(side).toBeCloseTo(0.4 - 0.132 - 0.05 - 0.1 * 0.8, 9);
    expect(oasisRadius([30, 40], WRONG_ENDS.write, [10, 0], reachOf(PONG, 90, [30, 40], [10, 0]), BEHIND)).toBeCloseTo(0.45 * Math.hypot(10, 10) / CELL, 9);
    // With his tail up the map nothing on screen can clear him, so the oasis keeps its size on the sand (never a dot).
    expect(oasisRadius([30, 40], [], [30, 0], reachOf(PONG, 180, [30, 40], [30, 0]), BEHIND)).toBeCloseTo(0.18, 12);
    // Below him, his head is not in the way: the depth rule alone.
    expect(oasisRadius([30, -40], [], [30, 0], 0.2, 0.48)).toBeCloseTo(0.18, 12);
    // Sideways, the gap shrinks a little with the depth between them.
    expect(oasisRadius([100, 10], [], [80, 0], 0.2, 0.48)).toBeCloseTo(0.4 - 0.2 - 0.05 - 0.1 * 0.2, 12);
  });
  it('tells which side of the goal Pong is on', () => {
    expect(pongSide(100, 70)).toBe(-1); expect(pongSide(100, 120)).toBe(1); expect(pongSide(100, 100)).toBe(1);
  });
});

describe('the words on the stage', () => {
  it('has the same words in English and Thai, and Thai in the Thai', () => {
    expect(Object.keys(DESERT_COPY.th).sort()).toEqual(Object.keys(DESERT_COPY.en).sort());
    for (const [key, value] of Object.entries(DESERT_COPY.th)) {
      const text = typeof value === 'function' ? (value as (s: string) => string)('x: 50') : value;
      if (key !== 'play') expect(text, key).toMatch(/[฀-๿]/);
    }
    expect(DESERT_COPY.en.camp).toBe('Camp'); expect(DESERT_COPY.th.camp).toBe('แคมป์');
  });
  it("gives the goal's place and Pong's live chip", () => {
    expect(placeLabel(100, 0)).toBe('x: 100'); expect(placeLabel(30, 40)).toBe('x: 30, y: 40');
    expect(pongChip(70, 0, 'en')).toBe('Pong  x: 70  y: 0');
    expect(pongChip(-200, 0, 'th')).toBe('ป๋อง  x: -200  y: 0');
  });
  it("gives Nana's line for each state: the clue in the storm, no number on a wrong stop", () => {
    expect(nanaLine('hidden', undefined, [0, 0], 'en')).toBe('');
    expect(nanaLine('storm', [50, 0], [0, 0], 'en')).toBe('The oasis is at x: 50');
    expect(nanaLine('storm', [50, 0], [0, 0], 'th')).toBe('โอเอซิสอยู่ที่ x: 50');
    expect(nanaLine('storm', [30, 40], [0, 0], 'en')).toBe('The oasis is at x: 30, y: 40');
    expect(nanaLine('found', [100, 0], [100, 0], 'th')).toBe(DESERT_COPY.th.found);
    expect(nanaLine('found', [100, 0], [100, 0], 'en', true)).toBe('');
    expect(nanaLine('wrong', [100, 0], [120, 0], 'en')).toBe(DESERT_COPY.en.tooFar);
    expect(nanaLine('wrong', [100, 0], [70, 0], 'en')).toBe(DESERT_COPY.en.short);
    expect(nanaLine('wrong', [100, 0], [0, 100], 'th')).toBe(DESERT_COPY.th.wrongSpot);
    for (const locale of ['en', 'th'] as const) for (const at of [[120, 0], [70, 0], [0, 100]] as Point[]) {
      expect(nanaLine('wrong', [100, 0], at, locale)).not.toMatch(/\d/);
    }
  });
});

describe('want3d: the 2D fallback rules', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
  /** A fake page: `search`, reduced motion, root attributes and whether WebGL2 is there. */
  const page = ({ search = '', reduced = false, attrs = [] as string[], webgl = true } = {}) => {
    vi.stubGlobal('window', { location: { search }, matchMedia: (query: string) => ({ matches: reduced && query.includes('reduce') }) });
    vi.stubGlobal('document', {
      documentElement: { hasAttribute: (name: string) => attrs.includes(name), getAttribute: () => null },
      createElement: () => ({ getContext: () => (webgl ? { getExtension: () => ({ loseContext() {} }) } : null) }),
    });
  };
  const fresh = async () => (await import('./scratch3d.ts')).want3d;

  it('is false with no page (a server render or Node)', () => { expect(want3d()).toBe(false); });
  it('is true on a page with WebGL2 and nothing against it', async () => { page(); expect((await fresh())()).toBe(true); });
  it('is false for ?scratch=2d', async () => { page({ search: '?scratch=2d' }); expect((await fresh())()).toBe(false); });
  it('is false with reduced motion', async () => { page({ reduced: true }); expect((await fresh())()).toBe(false); });
  it('is false on Lite and in low-power mode', async () => {
    page({ attrs: ['data-lite'] }); expect((await fresh())()).toBe(false);
    vi.resetModules(); page({ attrs: ['data-low-power'] }); expect((await fresh())()).toBe(false);
  });
  it('is false once the page measured Lite', async () => {
    page(); const quality = await import('@algorithmics/stage3d'); const want = await fresh();
    quality.pageQuality.limit('lite');
    expect(want()).toBe(false);
  });
  it('is false with no WebGL2', async () => { page({ webgl: false }); expect((await fresh())()).toBe(false); });
});

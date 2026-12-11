// Art c238e8e0 / 7fb43d83: over Art's painted layers the live cast must land where Art paints it. Project the cast-only
// layout with the module camera onto the 1800x700 banner canvas: Kit, the guest and the Talk lights stand right of
// centre (clear of the desktop copy panel), every foot is inside the 1600x600 safe area, and heads, feet and lights all
// fit every layer box the banner draws (bannerCrop BANNER_BOXES at the CSS anchor), so no crop cuts a face.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BANNER_ANCHOR, BANNER_ANCHOR_PHONE, BANNER_BOXES, BANNER_CANVAS, BANNER_OVERSCAN, PEEK, coverWindow, peekBox } from './bannerCrop';
import { CAST_ONLY_LAYOUTS } from './moduleWallpaper';

const W = BANNER_CANVAS.w, H = BANNER_CANVAS.h;
const CAMERAS = {
  'ck-m1': { eye: new THREE.Vector3(.4, 1.1, 5.4), target: new THREE.Vector3(.2, .8, -1.6) },
  'ck-m2': { eye: new THREE.Vector3(.4, 1.15, 5.4), target: new THREE.Vector3(.2, .9, -1.6) },
} as const;
function projector(key: keyof typeof CAMERAS) {
  // Same rule as moduleWallpaper resize(): vertical fov = max(30 deg, the one giving a 56 deg horizontal fov).
  const aspect = W / H, tall = THREE.MathUtils.degToRad(30) / 2, wide = THREE.MathUtils.degToRad(56) / 2;
  const camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.max(tall, Math.atan(Math.tan(wide) / aspect))), aspect, .1, 80);
  camera.position.copy(CAMERAS[key].eye); camera.lookAt(CAMERAS[key].target); camera.updateMatrixWorld(true); camera.updateProjectionMatrix();
  return (p: THREE.Vector3) => { const v = p.clone().project(camera); return [Math.round((v.x + 1) / 2 * W), Math.round((1 - v.y) / 2 * H)] as const; };
}
/** Half-widths (canvas px) of each figure's head and feet, from Art's M1 blocking alpha boxes (crops.json). */
const HALF = { kit: 80, guest: { 'ck-m1': 155, 'ck-m2': 110 }, guest2: 60 } as const;

describe('cast-only scene draws no lamps of its own (Director 476e37c2)', () => {
  it('the painted under-cast beats own the trail and cave light; the full 3D banner keeps its lamps', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync(new URL('./moduleWallpaper.ts', import.meta.url), 'utf8');
    expect(source).toMatch(/const lights = \(castOnly \? \[\] : layout\.lights\)\.map\(/);
    expect(source).toMatch(/host\.dataset\.lamps = String\(lights\.length\);/);
  });
});

describe.each(['ck-m1', 'ck-m2'] as const)('cast-only layout %s', key => {
  const layout = CAST_ONLY_LAYOUTS[key];
  const at = projector(key);
  const cast = [layout.kit, layout.guest, ...(layout.guest2 ? [layout.guest2] : [])];

  it('every figure stands right of the copy panel with its feet inside the safe area and its head on the canvas', () => {
    for (const figure of cast) {
      const [fx, fy] = at(new THREE.Vector3(figure.at.x, 0, figure.at.y));
      const [, hy] = at(new THREE.Vector3(figure.at.x, figure.height, figure.at.y));
      // Paint-safe box x 860-1720 (contract): the layer box sits right of the copy panel, so this is the cast's left limit.
      expect(fx).toBeGreaterThanOrEqual(860);
      expect(fx).toBeLessThan(1700);
      expect(fy).toBeLessThanOrEqual(650);
      expect(hy).toBeGreaterThanOrEqual(50);
    }
  });

  it('Kit stands in front of (lower than) the guest', () => {
    const [, kitFeet] = at(new THREE.Vector3(layout.kit.at.x, 0, layout.kit.at.y));
    const [, guestFeet] = at(new THREE.Vector3(layout.guest.at.x, 0, layout.guest.at.y));
    expect(kitFeet).toBeGreaterThan(guestFeet);
    expect(layout.lights).toHaveLength(3);
  });

  it.each(BANNER_BOXES.map(box => [box.name, box] as const))('heads, feet and Talk lights fit the %s layer box', (_name, box) => {
    // The layer element is the box plus the overscan on every side; only the part inside the box is on screen.
    const ov = BANNER_OVERSCAN;
    const win = coverWindow(box.w + 2 * ov, box.h + 2 * ov, box.phone ? BANNER_ANCHOR_PHONE : BANNER_ANCHOR);
    const m = ov / win.scale;
    const inside = (x: number, y: number, what: string) => {
      expect(x, `${what} x`).toBeGreaterThanOrEqual(win.x + m); expect(x, `${what} x`).toBeLessThanOrEqual(win.x + win.w - m);
      expect(y, `${what} y`).toBeGreaterThanOrEqual(win.y + m); expect(y, `${what} y`).toBeLessThanOrEqual(win.y + win.h - m);
    };
    const figures = [['kit', layout.kit, HALF.kit], ['guest', layout.guest, HALF.guest[key]], ...(layout.guest2 ? [['guest2', layout.guest2, HALF.guest2] as const] : [])] as const;
    for (const [name, figure, half] of figures) {
      const [fx, fy] = at(new THREE.Vector3(figure.at.x, 0, figure.at.y));
      const [hx, hy] = at(new THREE.Vector3(figure.at.x, figure.height, figure.at.y));
      inside(hx, hy - 6, `${name} head top`);
      inside(hx - half / 2, hy + 40, `${name} face left`); inside(hx + half / 2, hy + 40, `${name} face right`);
      inside(fx - half / 2, fy + 8, `${name} feet left`); inside(fx + half / 2, fy + 8, `${name} feet right`);
    }
    layout.lights.forEach((light, i) => { const [x, y] = at(light); inside(x, y, `light ${i + 1}`); });
  });

  it.each(PEEK.widths.map(width => [width] as const))('the phone story strip (quest-peek still) at %i px shows heads, feet and lights', width => {
    // Director 225aea8a: checked on the 1600x600 still at the strip's real box and 50% 85%, not on a crop of the frame.
    const box = peekBox(width);
    const win = coverWindow(box.w, box.h, PEEK.anchor, PEEK.still);
    const inside = (x: number, y: number, what: string) => {
      const sx = x - PEEK.offset.x, sy = y - PEEK.offset.y;
      expect(sx, `${what} x`).toBeGreaterThanOrEqual(win.x); expect(sx, `${what} x`).toBeLessThanOrEqual(win.x + win.w);
      expect(sy, `${what} y`).toBeGreaterThanOrEqual(win.y); expect(sy, `${what} y`).toBeLessThanOrEqual(win.y + win.h);
    };
    for (const figure of cast) {
      const [fx, fy] = at(new THREE.Vector3(figure.at.x, 0, figure.at.y));
      const [hx, hy] = at(new THREE.Vector3(figure.at.x, figure.height, figure.at.y));
      inside(hx, hy - 6, 'head top'); inside(fx, fy + 8, 'feet');
    }
    layout.lights.forEach((light, i) => { const [x, y] = at(light); inside(x, y, `light ${i + 1}`); });
  });

  it.each(BANNER_BOXES.map(box => [box.name, box] as const))('the live camera crop puts Kit\'s feet on the painted spot in the %s box', (_name, box) => {
    // moduleWallpaper castOnly: Art's 1800x700 frame, setViewOffset to the cover window of the canvas (box + overscan).
    const cw = box.w + 2 * BANNER_OVERSCAN, ch = box.h + 2 * BANNER_OVERSCAN;
    const crop = coverWindow(cw, ch, box.phone ? BANNER_ANCHOR_PHONE : BANNER_ANCHOR);
    const aspect = W / H, tall = THREE.MathUtils.degToRad(30) / 2, wide = THREE.MathUtils.degToRad(56) / 2;
    const camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.max(tall, Math.atan(Math.tan(wide) / aspect))), aspect, .1, 80);
    camera.setViewOffset(W, H, crop.x, crop.y, crop.w, crop.h);
    camera.position.copy(CAMERAS[key].eye); camera.lookAt(CAMERAS[key].target); camera.updateMatrixWorld(true); camera.updateProjectionMatrix();
    const feet = new THREE.Vector3(layout.kit.at.x, 0, layout.kit.at.y).project(camera);
    const live = [(feet.x + 1) / 2 * cw, (1 - feet.y) / 2 * ch];
    // The painted layer: the same canvas point, cover-fitted into the same element with the same object-position.
    const [px, py] = at(new THREE.Vector3(layout.kit.at.x, 0, layout.kit.at.y));
    const painted = [(px - crop.x) * crop.scale, (py - crop.y) * crop.scale];
    expect(Math.abs(live[0]! - painted[0]!)).toBeLessThanOrEqual(1);
    expect(Math.abs(live[1]! - painted[1]!)).toBeLessThanOrEqual(1);
  });

  it('M1 v3: Kit three-quarter up the track (45 deg) and the guardian turned toward him (Director f21670f1)', () => {
    if (key !== 'ck-m1') return;
    expect(THREE.MathUtils.radToDeg(layout.kit.yaw)).toBeCloseTo(45, 5);
    expect(THREE.MathUtils.radToDeg(layout.guest.yaw)).toBeCloseTo(-35.8, 5);
    expect(at(new THREE.Vector3(layout.guest2!.at.x, 0, layout.guest2!.at.y))).toEqual([881, 540]);
    // Director a7589cce: no Talk light on Kit's face (head top to chin, +/-80 px), and the last one inside the cave
    // mouth (Art ck-m1-v2 beat2-under glow box x 1178-1541, y 268-516).
    const [, headY] = at(new THREE.Vector3(layout.kit.at.x, layout.kit.height, layout.kit.at.y));
    const [kitX, feetY] = at(new THREE.Vector3(layout.kit.at.x, 0, layout.kit.at.y));
    const chin = headY + .45 * (feetY - headY);
    for (const light of layout.lights) {
      const [x, y] = at(light);
      expect(Math.abs(x - kitX) > 80 || y < headY || y > chin, `light (${x},${y}) on Kit's face`).toBe(true);
    }
    const [cx, cy] = at(layout.lights[2]!);
    expect(cx).toBeGreaterThanOrEqual(1178); expect(cx).toBeLessThanOrEqual(1541);
    expect(cy).toBeGreaterThanOrEqual(268); expect(cy).toBeLessThanOrEqual(516);
    const xs = layout.lights.map(light => at(light)[0]);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
  });

  it('matches the pixel points handed to Art (within 3 px)', () => {
    const handed = key === 'ck-m1'
      ? { kit: [976, 582], guest: [1280, 488], lights: [[1084, 510], [1239, 464], [1481, 410]] }
      : { kit: [1077, 571], guest: [1330, 555], lights: [[887, 316], [958, 252], [1007, 208]] };
    const near = (a: readonly number[], b: readonly number[]) => expect(Math.max(Math.abs(a[0]! - b[0]!), Math.abs(a[1]! - b[1]!))).toBeLessThanOrEqual(3);
    near(at(new THREE.Vector3(layout.kit.at.x, 0, layout.kit.at.y)), handed.kit);
    near(at(new THREE.Vector3(layout.guest.at.x, 0, layout.guest.at.y)), handed.guest);
    layout.lights.forEach((light, i) => near(at(light), handed.lights[i]!));
  });
});

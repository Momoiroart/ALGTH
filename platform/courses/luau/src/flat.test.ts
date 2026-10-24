// Graphics Lite's flat world (the Owner, 24 Oct 11:36: Lite A with 2D art that replicates the 3D, with animation).
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WorldFlat } from './components/WorldFlat';
import { boxFaces, builderAt, builderDown, builderX, cube, partLook, project, shade, upgradeBoxes, VIEW_BOX, walkSeconds } from './lib/flat';
import { GATE_STOP_X, FAR_X, HOME_X, type Verdict } from './lib/effects';
import type { SceneState } from './types';

const solid = { Transparency: 0, CanCollide: true, Color: '#87aa76' };
const scene = (over: Partial<SceneState> = {}): SceneState => ({ Platform: solid, Platform2: solid, Gate: { ...solid, Color: '#5e2036' }, ...over });
const pass: Verdict = { kind: 'pass', checks: [true], error: false, run: 1 };
const cosmetics = { shirt: '#663bc4', pants: '#2f5b9c', hat: null, props: [] };
const draw = (props: Partial<Parameters<typeof WorldFlat>[0]> = {}) => renderToStaticMarkup(createElement(WorldFlat, { state: scene(), selected: 'Platform', onSelect: () => {}, lang: 'en', cosmetics, ...props }));

describe('the flat world copies the 3D camera and boxes', () => {
  it('looks from the 3D home camera at the origin: the centre of the page, things above it higher', () => {
    const [x, y, depth] = project([0, 0, 0]);
    expect(Math.abs(x)).toBeLessThan(1e-9);
    expect(Math.abs(y)).toBeLessThan(1e-9);
    expect(depth).toBeCloseTo(Math.hypot(19, 20, 26));
    expect(project([0, 3, 0])[1]).toBeLessThan(0);
    // The far island sits to the right of home, as on the 3D screen.
    expect(project([9, 0, 0])[0]).toBeGreaterThan(project([-9, 0, 0])[0]);
  });
  it('draws the three sides the camera sees, the top in full light and the sides shaded', () => {
    const faces = boxFaces(cube(2, 2, 2, '#87aa76', 0, 0, 0));
    expect(faces.map(face => face.fill)).toEqual(['#87aa76', shade('#87aa76', .86), shade('#87aa76', .74)]);
    expect(shade('#ffffff', .5)).toBe('#808080');
  });
  it('fits every piece that can appear, upgrades included, so the drawing never jumps', () => {
    const [, , w, h] = VIEW_BOX.split(' ').map(Number);
    expect(w).toBeGreaterThan(h!);
    expect(upgradeBoxes(['garden', 'pond', 'lookout']).length).toBe(3 + 16 + 2 + 4 + 4 + 2);
    expect(upgradeBoxes([])).toEqual([]);
  });
});

describe('the parts show the run as the 3D does', () => {
  it('Color fills, Transparency fades, CanCollide picks the rim and never the opacity', () => {
    expect(partLook({ Transparency: .25, CanCollide: false, Color: '#ff0000' })).toEqual({ color: '#ff0000', opacity: .75, rim: 'ghost' });
    expect(partLook({ Transparency: 1, CanCollide: true, Color: '#00ff00' })).toEqual({ color: '#00ff00', opacity: 0, rim: 'solid' });
    const html = draw({ state: scene({ Platform2: { Transparency: 1, CanCollide: false, Color: '#ff0000' } }) });
    expect(html).toContain('data-part="Platform2"><g class="flat-fill" style="opacity:0">');
    expect(html).toMatch(/data-part="Platform2">.*?data-rim="ghost"/);
    expect(html).toMatch(/data-part="Gate">.*?data-rim="solid"/);
    expect(html).toContain('style="fill:#ff0000"');
  });
  it('every part can be clicked to select it, and the ring sits on the selected part or the replay step', () => {
    expect(draw().match(/class="flat-hit"/g)).toHaveLength(3);
    expect(draw({ selected: 'Gate' })).toContain('class="flat-ring"');
    const step = draw({ focus: { object: 'Platform2', step: 2 } });
    expect(step).toContain('class="flat-ring flat-pulse"');
    expect(step).toContain('data-part="Platform2" data-beat=""');
  });
  it('names the scene for screen readers in both languages and shows the Lite note', () => {
    expect(draw()).toContain('aria-label="Bridge scene. Select objects using Explorer below."');
    expect(draw({ lang: 'th' })).toContain('aria-label="ฉากสะพาน เลือกวัตถุได้จาก Explorer ด้านล่าง"');
    expect(draw({ lang: 'th' })).toContain('โหมดกราฟิกเบาแสดงโลกเป็นภาพวาด 2 มิติ');
  });
});

describe('the builder', () => {
  it('stands home, crosses after a pass over a solid bridge, stops before a solid gate, and follows a runner', () => {
    expect(builderX(scene(), null)).toBe(HOME_X);
    expect(builderX(scene(), pass)).toBe(GATE_STOP_X);
    expect(builderX(scene({ Gate: { ...solid, CanCollide: false } }), pass)).toBe(FAR_X);
    expect(builderX(scene({ Platform: { ...solid, CanCollide: false } }), pass)).toBe(HOME_X);
    expect(builderX(scene(), { ...pass, kind: 'fail' })).toBe(HOME_X);
    expect(builderX(scene(), null, { x: 2 })).toBe(2);
    // The runtime reports x after every run: an x still at home is no move, so a pass still crosses (Relief 13:01).
    const unmoved = { health: 100, x: HOME_X, coins: 0, saved: 0 };
    expect(builderX(scene(), pass, unmoved)).toBe(GATE_STOP_X);
    expect(builderX(scene({ Gate: { ...solid, CanCollide: false } }), pass, unmoved)).toBe(FAR_X);
    expect(builderX(scene(), { ...pass, kind: 'fail' }, unmoved)).toBe(HOME_X);
    expect(builderDown({ health: 0 })).toBe(true);
    expect(builderDown({})).toBe(false);
  });
  it('walks at the 3D pace and grows nearer the camera', () => {
    expect(walkSeconds(HOME_X, FAR_X)).toBe(3);
    expect(builderAt(FAR_X).scale).toBeGreaterThan(builderAt(HOME_X).scale);
    const html = draw({ verdict: pass, state: scene({ Gate: { ...solid, CanCollide: false } }) });
    expect(html).toContain(`translate(${builderAt(FAR_X).x}px, ${builderAt(FAR_X).y}px)`);
    expect(html).toContain('--walk-ease:linear');
    // The same walk with the metrics the runtime reports after a pass that did not move the root.
    const reported = draw({ verdict: pass, state: scene({ Gate: { ...solid, CanCollide: false } }), metrics: { health: 100, x: HOME_X, coins: 0, saved: 0 } });
    expect(reported).toContain(`translate(${builderAt(FAR_X).x}px, ${builderAt(FAR_X).y}px)`);
    expect(reported).toContain('--walk-ease:linear');
    expect(draw({ metrics: { health: 0 } })).toContain('class="flat-health" data-down=""');
  });
  it('wears the learner\'s colours, the hard hat or a reward hat, and draws earned upgrades and props', () => {
    const html = draw({ cosmetics: { shirt: '#123456', pants: '#654321', hat: null, props: [] } });
    expect(html).toContain('fill="#123456"');
    expect(html).toContain('fill="#654321"');
    expect(html).toContain('fill="#f3c94b"');
    expect(draw({ cosmetics: { ...cosmetics, hat: { style: 'party', color: '#ff00aa' } } })).toContain('fill="#ffe27a"');
    const plain = draw().match(/<polygon/g)!.length;
    expect(draw({ upgrades: ['pond'] }).match(/<polygon/g)!.length).toBeGreaterThan(plain);
    expect(draw({ cosmetics: { ...cosmetics, props: [{ shape: 'orb', color: '#abcdef' }] } })).toContain('fill="#abcdef"');
  });
});

describe('its motion and cost', () => {
  const css = readFileSync(new URL('./playground.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const flat = css.slice(css.indexOf("/* Graphics Lite's world"));
  it('moves only outside reduced motion, and outranks the app\'s calm rule that Lite sets', () => {
    const motion = flat.slice(flat.indexOf('@media (prefers-reduced-motion:no-preference){'));
    const rules = motion.slice(0, motion.indexOf('\n}\n')).split('\n').slice(1);
    expect(rules.length).toBeGreaterThan(8);
    for (const rule of rules) { expect(rule).toMatch(/^html:not\(\[data-reduced\]\) \.world-flat /); expect(rule).toContain('!important'); }
    expect(flat).not.toMatch(/animation:[^;}]*infinite/);
  });
  it('keeps Lite\'s cheap drawing: no filters, shadows, canvas or frame loop', () => {
    expect(flat).not.toMatch(/filter|box-shadow|drop-shadow/);
    const source = readFileSync(new URL('./components/WorldFlat.tsx', import.meta.url), 'utf8') + readFileSync(new URL('./lib/flat.ts', import.meta.url), 'utf8');
    expect(source).not.toMatch(/requestAnimationFrame|setInterval|<canvas|<filter/);
  });
});

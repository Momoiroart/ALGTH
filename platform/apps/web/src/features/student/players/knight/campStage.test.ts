import { describe, expect, it } from 'vitest';
import { hasWebGL2 } from '../../stage-kit/StageView';
import { CAMP_PILOT_THEME, CAMP_THEME, campCells, campGroundSources, campPlateSources, campTheme } from './campStage';
import { readBoard, startState } from './rules';
import { knightTasks } from './tasks';

const board = (id: string) => readBoard(knightTasks.find(task => task.id === id)!);

describe('camp stage plates (no-WebGL stills from the same scene)', () => {
  it('offers exact-state Tripo plates only for the two checkpoint stages', () => {
    const plate = campPlateSources;
    expect(plate('ck-t6', startState(board('ck-t6')))).toEqual({ small: '/ck8-kit/stage-plates/camp-390-s6-1-fog.webp', wide: '/ck8-kit/stage-plates/camp-1440-s6-1-fog.webp' });
    expect(plate('ck-t12', { ...startState(board('ck-t12')), at: { x: 6, y: 2 }, lit: ['6,2', '4,1'] })).toEqual({ small: '/ck8-kit/stage-plates/camp-390-s12-4-lit.webp', wide: '/ck8-kit/stage-plates/camp-1440-s12-4-lit.webp' });
    expect(plate('ck-t12', { ...startState(board('ck-t12')), lit: ['4,1'] })).toBeUndefined();
    expect(plate('ck-t6', { ...startState(board('ck-t6')), at: { x: 1, y: 0 } })).toBeUndefined();
    expect(plate('ck-t7', startState(board('ck-t7')))).toBeUndefined();
  });

  it('offers terrain-only ground plates so every no-WebGL beat keeps the diorama (no flat-board fallback)', () => {
    expect(campGroundSources('ck-t6')).toEqual({ small: '/ck8-kit/stage-plates/camp-390-s6-ground.webp', wide: '/ck8-kit/stage-plates/camp-1440-s6-ground.webp' });
    expect(campGroundSources('ck-t12')).toEqual({ small: '/ck8-kit/stage-plates/camp-390-s12-ground.webp', wide: '/ck8-kit/stage-plates/camp-1440-s12-ground.webp' });
    expect(campGroundSources('ck-t7')).toBeUndefined();
  });

  it('keeps the flat board when the page cannot make a real WebGL2 context', () => {
    // No canvas context outside a browser: the plate path is chosen, never a failed renderer.
    expect(hasWebGL2()).toBe(false);
  });

  it('fogs the hidden path until its lantern is lit and hazes the flag until the path reaches it', () => {
    const stage = board('ck-t6');
    const start = startState(stage);
    const cells = campCells(stage, start);
    expect(cells[0]![4]).toMatchObject({ tile: true, sunk: true, fog: true });
    expect(cells[0]![6]).toMatchObject({ tile: true, flag: true, haze: true });
    const lit = { ...start, lit: ['3,2'] };
    expect(campCells(stage, lit)[0]![4]).toMatchObject({ tile: true, sunk: false });
  });

  it('scales the camp ground horizontally for wide boards while preserving clearing height Y=1', () => {
    const ground = CAMP_THEME.props.find(prop => prop.name === 'ck-camp-ground')!;
    const s6 = ground.place({ cols: 7, rows: 3 });
    const s12 = ground.place({ cols: 9, rows: 5 });
    expect(Array.isArray(s6.scale)).toBe(true);
    expect(Array.isArray(s12.scale)).toBe(true);
    const [, y6, z6] = s6.scale as readonly [number, number, number];
    const [, y12, z12] = s12.scale as readonly [number, number, number];
    expect(y6).toBe(1);
    expect(y12).toBe(1);
    // Native local Z span is 14 (becomes world X after -90deg turn); must exceed 1440px Stage 12 frustum (~16 units).
    expect(14 * z6).toBeGreaterThan(16);
    expect(14 * z12).toBeGreaterThan(18.5);
  });
});

describe('camp stage 12 pilot theme (Owner image-2 direction)', () => {
  it('applies only to stage 12; the other camp stages keep the accepted 04bdaeac theme', () => {
    expect(campTheme('ck-t12')).toBe(CAMP_PILOT_THEME);
    for (const id of ['ck-t6', 'ck-t7', 'ck-t9', 'ck-t11']) expect(campTheme(id)).toBe(CAMP_THEME);
    expect(CAMP_THEME.look).not.toHaveProperty('frame');
    expect(CAMP_THEME.look).not.toHaveProperty('kitSize');
    expect(CAMP_THEME.look.exposure).toBe(1.2);
  });

  it('keeps the same models, lantern light and ground, and moves only the back palm off the start row', () => {
    expect(CAMP_PILOT_THEME.kit).toEqual(CAMP_THEME.kit);
    expect(CAMP_PILOT_THEME.lantern).toEqual(CAMP_THEME.lantern);
    expect(CAMP_PILOT_THEME.props.map(prop => prop.name)).toEqual(CAMP_THEME.props.map(prop => prop.name));
    const board = { cols: 9, rows: 5 };
    expect(CAMP_PILOT_THEME.props[0]!.place(board)).toEqual(CAMP_THEME.props[0]!.place(board));
    const palm = CAMP_PILOT_THEME.props[2]!.place(board);
    // The start tile spans x -4.5..-3.5 and z -2.5..-1.5: the palm now stands left of it, not behind it.
    expect(palm.x).toBeLessThan(-4.5);
    expect(palm.z).toBeGreaterThan(-2.5);
    expect(palm.y).toBe(-.7);
  });

  it('walks with real steps on stage 12 only: ~3 strides per tile at a pace a child can follow', () => {
    const { walk, kitSize } = CAMP_PILOT_THEME.look;
    const stepsPerTile = 2 / (walk!.stride * kitSize!);
    expect(stepsPerTile).toBeGreaterThan(2.5);
    expect(stepsPerTile).toBeLessThan(3.5);
    expect(stepsPerTile / walk!.tileSeconds).toBeLessThanOrEqual(7);
    expect(CAMP_THEME.look).not.toHaveProperty('walk');
  });

  it('keeps Kit beside the lantern inside its tile, and in front of the flag pole on the win', () => {
    const [lx, lz] = CAMP_PILOT_THEME.look.kitAtLantern!;
    expect(Math.abs(lx)).toBeGreaterThan(.22);
    expect(Math.max(Math.abs(lx), Math.abs(lz))).toBeLessThan(.5);
    expect(CAMP_PILOT_THEME.look.kitAtFlag![1]).toBeGreaterThan(0);
  });

  it('stands the tiles on a plinth that reaches the clearing and frames the board tighter than the default', () => {
    const look = CAMP_PILOT_THEME.look;
    expect(-.2 - look.plinth!.height).toBeLessThanOrEqual(-.7);
    expect(look.frame!.wide.side).toBeLessThan(2.2);
    expect(look.frame!.wide.rowPad).toBeLessThan(2.38);
    expect(look.kitSize).toBeGreaterThan(1.32);
    expect(look.wonFog).toBeLessThan(1);
  });
});

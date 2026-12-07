import { describe, expect, it } from 'vitest';
import { hasWebGL2 } from '../../stage-kit/StageView';
import { CAMP_THEME, campCells, campGroundSources, campPlateSources } from './campStage';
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

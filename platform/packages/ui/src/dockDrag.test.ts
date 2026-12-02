import { describe, expect, it } from 'vitest';
import { DRAG_THRESHOLD_PX, insideBox, isDrag, overTarget } from './dockDrag';

describe('dock drag helpers', () => {
  it('a press becomes a drag only once it moves the threshold (about 8 px) from where it started', () => {
    expect(DRAG_THRESHOLD_PX).toBe(8);
    expect(isDrag({ x: 10, y: 10 }, { x: 10, y: 10 })).toBe(false);
    expect(isDrag({ x: 10, y: 10 }, { x: 17, y: 10 })).toBe(false);
    expect(isDrag({ x: 10, y: 10 }, { x: 15, y: 15 })).toBe(false); // 7.07 px on the diagonal
    expect(isDrag({ x: 10, y: 10 }, { x: 18, y: 10 })).toBe(true);
    expect(isDrag({ x: 10, y: 10 }, { x: 10, y: 2 })).toBe(true);
    expect(isDrag({ x: 0, y: 0 }, { x: 3, y: 4 }, 5)).toBe(true);
  });
  it('hit-tests a point against a box, edges included, with optional slop', () => {
    const box = { left: 100, top: 50, right: 300, bottom: 120 };
    expect(insideBox({ x: 100, y: 50 }, box)).toBe(true);
    expect(insideBox({ x: 300, y: 120 }, box)).toBe(true);
    expect(insideBox({ x: 200, y: 80 }, box)).toBe(true);
    expect(insideBox({ x: 99, y: 80 }, box)).toBe(false);
    expect(insideBox({ x: 200, y: 121 }, box)).toBe(false);
    expect(insideBox({ x: 92, y: 80 }, box, 8)).toBe(true);
    expect(insideBox({ x: 91, y: 80 }, box, 8)).toBe(false);
  });
  it('never counts an empty or missing box as a hit (a hidden strip measures 0 x 0)', () => {
    expect(insideBox({ x: 0, y: 0 }, { left: 0, top: 0, right: 0, bottom: 0 })).toBe(false);
    expect(insideBox({ x: 0, y: 0 }, null)).toBe(false);
    expect(overTarget({ x: 0, y: 0 }, null)).toBe(false);
  });
  it('reads the drop target from its measured rectangle', () => {
    const target = { getBoundingClientRect: () => ({ left: 0, top: 0, right: 400, bottom: 100, width: 400, height: 100 }) } as unknown as Element;
    expect(overTarget({ x: 200, y: 50 }, target)).toBe(true);
    expect(overTarget({ x: 200, y: 300 }, target)).toBe(false);
  });
});

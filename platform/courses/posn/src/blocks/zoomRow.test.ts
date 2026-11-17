// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { ZOOM_ROW, zoomRow } from './engine.tsx';

// Relief 14 Nov P1 re-gate #3: in the lesson flow the zoom buttons stand in one row at the editor's bottom edge, left of
// the bin, so they never reach the first lines, where a program's longest line ends.
describe('zoomRow: the editor zoom buttons in one bottom row', () => {
  const view = { viewLeft: 104, viewTop: 0, viewWidth: 410, viewHeight: 260 };
  it('ends 16 px left of the bin, its bottom on the bin bottom, out / in / back-to-start left to right', () => {
    const row = zoomRow({ ...view, bin: { top: 160, bottom: 220, left: 450 }, reset: true });
    expect(row.offsets).toEqual([0, 34, 77]);
    expect(row.width).toBe(109);
    expect(row.left + row.width).toBe(450 - ZOOM_ROW.gap);
    expect(row.top + ZOOM_ROW.size).toBe(220);
  });
  it('sits in the bottom-right corner, 20 px in, when there is no bin; two buttons when the editor cannot move', () => {
    const row = zoomRow({ ...view, bin: null, reset: false });
    expect(row.offsets).toEqual([0, 34]);
    expect(row.left + row.width).toBe(104 + 410 - 20);
    expect(row.top).toBe(260 - 20 - 32);
  });
  it('stays in the bottom third of a short (260 px) editor, under a program that starts 16 px from the top', () => {
    const row = zoomRow({ ...view, bin: { top: 160, bottom: 220, left: 450 }, reset: true });
    expect(row.top).toBeGreaterThan(260 * 2 / 3 - ZOOM_ROW.size);
  });
});

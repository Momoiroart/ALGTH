import { describe, expect, it, vi } from 'vitest';
import { importEn } from './copy.en';
import { exampleValue, groupText, loadProblemGroups, rowsText } from './reviewModel';
import type { ImportApi, ImportBatch } from './types';

const batch = { id: 'b', columnMap: { note: 0 } } as unknown as ImportBatch;

describe('import review groups', () => {
  it('words a group in plain English and keeps examples short', () => {
    expect(rowsText(1, importEn)).toBe('1 row');
    expect(rowsText(1200, importEn)).toBe('1,200 rows');
    expect(groupText('student_3_orphan_details', importEn)).toBe('status or comments have no pupil name (Pupil 3)');
    expect(exampleValue('note', { note: 0 }, ['  a\n b  '])).toBe('a b');
    expect(exampleValue('note', { note: 0 }, ['x'.repeat(80)])).toBe(`${'x'.repeat(59)}…`);
    expect(exampleValue('note', { note: null }, ['x'])).toBeNull();
  });

  it('counts each problem on the server once the rows needing review pass 1,000', async () => {
    const listRows = vi.fn(async (_id: string, { filter, problemCode, cursor }: { filter: string; problemCode?: string; cursor?: string }) => {
      if (filter === 'parsed') return { items: [], nextCursor: null, totalCount: 7 };
      if (problemCode) return problemCode === 'note_too_long' || problemCode === 'teacher_missing'
        ? { items: [{ record: problemCode === 'note_too_long' ? 9 : 4, disposition: 'pending', problems: [problemCode], revision: 1 }], nextCursor: null, totalCount: problemCode === 'note_too_long' ? 900 : 1500 }
        : { items: [], nextCursor: null, totalCount: 0 };
      const start = Number(cursor ?? 1);
      // Every scanned row has only a missing teacher, so a full scan would miss the long notes further down.
      return { items: Array.from({ length: 100 }, (_, i) => ({ record: start + i + 1, disposition: 'pending', problems: ['teacher_missing'], revision: 1 })), nextCursor: String(start + 100), totalCount: 2400 };
    });
    const readRow = vi.fn(async () => ({ rawCells: ['A very long synthetic note'] }));
    const summary = await loadProblemGroups({ listRows, readRow } as unknown as ImportApi, batch);
    expect(summary.ready).toBe(7);
    expect(summary.problems).toBe(2400);
    expect(summary.groups).toEqual([
      { code: 'teacher_missing', count: 1500, first: 4, example: null },
      { code: 'note_too_long', count: 900, first: 9, example: 'A very long synthetic note' },
    ]);
    expect(readRow).toHaveBeenCalledTimes(1);
  });
});

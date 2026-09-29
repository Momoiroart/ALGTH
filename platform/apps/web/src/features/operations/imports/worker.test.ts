import { afterEach, expect, test, vi } from 'vitest';
import { TEACHING_FEEDBACK_51_MAPPING } from '../../../../../../scripts/import/normalize';

type WorkerScope = { onmessage: ((event: MessageEvent) => void) | null; postMessage: ReturnType<typeof vi.fn> };
async function worker() {
  vi.resetModules();
  const scope: WorkerScope = { onmessage: null, postMessage: vi.fn() };
  vi.stubGlobal('self', scope);
  await import('./worker');
  return {
    prepare(text: string, options = {}) {
      scope.onmessage!({ data: { kind: 'prepare', bytes: new TextEncoder().encode(text).buffer, ...options } } as MessageEvent);
      return scope.postMessage.mock.calls.at(-1)![0];
    },
    next() {
      scope.onmessage!({ data: { kind: 'next' } } as MessageEvent);
      return scope.postMessage.mock.calls.at(-1)![0];
    },
  };
}
afterEach(() => vi.unstubAllGlobals());

test('CSV syntax errors preserve logical record and column across the worker boundary without private text', async () => {
  const parser = await worker();
  const result = parser.prepare('name,note\r\n"Synthetic learner","first\r\nsecond"\r\nnext,"PRIVATE unclosed');
  expect(result).toEqual({ ok: false, code: 'invalid_csv', record: 3, column: 2 });
  expect(JSON.stringify(result)).not.toContain('PRIVATE');
});

test('unexpected CSV characters preserve exact source field and valid quoted content still parses', async () => {
  const parser = await worker();
  expect(parser.prepare('name,note,extra\nSynthetic,plain,"PRIVATE"tail')).toEqual({ ok: false, code: 'invalid_csv', record: 2, column: 3 });
  expect(parser.prepare('name,note\nSynthetic,"a, b\n""quoted"""')).toEqual({ ok: true, result: { headers: ['name', 'note'], rowCount: 1 } });
});

test('non-CSV failures do not invent source positions', async () => {
  const parser = await worker();
  expect(parser.prepare('name,note\nSynthetic,\0')).toEqual({ ok: false, code: 'invalid_file' });
});

test('an unresolvable mapping is a settings error, not a CSV syntax problem at record 1', async () => {
  const parser = await worker();
  const historyRange = { from: '2021-10-14', to: '2026-09-25' };
  const narrow = 'name,note\nSynthetic,plain';
  const wide = [Array.from({ length: 51 }, (_, index) => `Column ${index}`), Array<string>(51).fill('synthetic')].map(row => row.join(',')).join('\n');
  // Empty (a stale locked resume), out-of-range and reused mappings.
  for (const [text, mapping] of [[narrow, {}], [narrow, TEACHING_FEEDBACK_51_MAPPING], [wide, { ...TEACHING_FEEDBACK_51_MAPPING, teacher: 4 }]] as const)
    expect(parser.prepare(text, { mapping, historyRange })).toEqual({ ok: false, code: 'invalid_request' });
  expect(parser.prepare('name,note\nSynthetic,"PRIVATE', { mapping: {}, historyRange })).toEqual({ ok: false, code: 'invalid_csv', record: 2, column: 2 });
  expect(parser.prepare(narrow, { mapping: {}, historyRange: { from: '2026-09-25', to: '2021-10-14' } })).toEqual({ ok: false, code: 'history_range_invalid' });
});

test('a multi-megabyte source cell returns row_too_large through the worker boundary', async () => {
  const parser = await worker();
  const headers = Array.from({ length: 51 }, (_, index) => `Column ${index}`);
  const cells = Array<string>(51).fill('');
  Object.assign(cells, { 4: '25/9/2026', 5: 'Synthetic teacher', 6: 'SYNTHETIC', 7: 'Group',
    8: '25/9, 13:30', 9: 'Synthetic course', 10: '1/1', 11: 'M1L1', 12: 'x'.repeat(9_000_000), 38: '1:30' });
  const csvRecord = (row: string[]) => row.map(cell => `"${cell.replaceAll('"', '""')}"`).join(',');
  expect(parser.prepare(`${csvRecord(headers)}\n${csvRecord(cells)}`, {
    mapping: TEACHING_FEEDBACK_51_MAPPING, historyRange: { from: '2021-10-14', to: '2026-09-25' },
  })).toEqual({ ok: false, code: 'row_too_large' });
}, 20_000); // Parses 9 MB of actual CSV before rejecting the oversized row.

test('worker pages fit the jsonb text budget and retain every source record once', async () => {
  const parser = await worker();
  const headers = Array.from({ length: 128 }, (_, index) => `Column ${index}`);
  const cells = Array<string>(128).fill('ก🙂\\"'.repeat(3));
  Object.assign(cells, { 4: '25/9/2026, 18:38:28', 5: 'Synthetic teacher', 6: 'SYNTHETIC', 7: 'Group',
    8: '25/9, 13:30', 9: 'Synthetic course', 10: '8/8', 11: 'M1L1', 37: 'Thai', 38: '1:30' });
  const csvRecord = (row: string[]) => row.map(cell => `"${cell.replaceAll('"', '""')}"`).join(',');
  const text = [csvRecord(headers), ...Array.from({ length: 300 }, () => csvRecord(cells))].join('\r\n');
  expect(parser.prepare(text, { mapping: TEACHING_FEEDBACK_51_MAPPING,
    historyRange: { from: '2021-10-14', to: '2026-09-25' } })).toMatchObject({ ok: true, result: { rowCount: 300 } });
  const records: number[] = [];
  let pages = 0;
  for (;;) {
    const reply = parser.next();
    expect(reply.ok).toBe(true);
    const rows = reply.result.rows;
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThanOrEqual(100);
    // PostgreSQL prints a space after object colons and separators, but never
    // changes punctuation inside JSON string values. This independent formatter
    // is sufficient for this fixture's small integer/scalar data.
    const jsonbText = JSON.stringify(rows).replace(/("(?:\\.|[^"\\])*")|[:,]/g, (token, string) => string ?? `${token} `);
    expect(new TextEncoder().encode(jsonbText).byteLength).toBeLessThanOrEqual(480 * 1024);
    expect(rows[0].raw_cells).toEqual(cells);
    records.push(...rows.map((row: { record_no: number }) => row.record_no));
    pages++;
    if (reply.result.done) break;
    expect(pages).toBeLessThan(301);
  }
  expect(pages).toBeGreaterThan(3);
  expect(records).toEqual(Array.from({ length: 300 }, (_, index) => index + 2));
  expect(parser.next()).toEqual({ ok: true, result: { rows: [], done: true } });
});

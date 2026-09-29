import { describe, expect, it } from 'vitest';
import { jsonbTextBytes, rowUploadPages, sourceChunkBase64, uploadKeyForHash } from './clientModel';
import type { TeachingFeedbackRow } from '../../../../../../scripts/import/normalize';

const row = (record: number, cell = 'synthetic'): TeachingFeedbackRow => ({ record, rawCells: [cell], value: null, problems: ['csv_column_count'] });
describe('bounded private history uploads', () => {
  it('reports a very large source cell as row_too_large without overflowing the scanner stack', () => {
    const cell = 'x'.repeat(9_000_000);
    expect(jsonbTextBytes([cell])).toBe(cell.length + 4);
    expect(() => rowUploadPages([row(2, cell)])).toThrow('row_too_large');
  });
  it('counts structural separators without mistaking quoted punctuation, Unicode or exponents', () => {
    const value = { sample: 'ก,:"\\', numeric: [1e21, 1e-7, -1.5e-7, true, null] };
    const postgresText = '{"sample": "ก,:\\"\\\\", "numeric": [1000000000000000000000, 0.0000001, -0.00000015, true, null]}';
    expect(jsonbTextBytes(value)).toBe(new TextEncoder().encode(postgresText).length);
    expect(jsonbTextBytes([])).toBe(2);
    expect(jsonbTextBytes({})).toBe(2);
  });
  it('has stable UUID-shaped source identity and rejects malformed fingerprints', () => {
    const hash = '0123456789abcdef'.repeat(4);
    expect(uploadKeyForHash(hash)).toBe(uploadKeyForHash(hash));
    expect(uploadKeyForHash(hash)).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-a[a-f0-9]{3}-[a-f0-9]{12}$/);
    expect(() => uploadKeyForHash('wrong')).toThrow('invalid_file');
  });
  it('preserves exact source bytes including BOM, CRLF and non-ASCII data', () => {
    const bytes = new TextEncoder().encode('\uFEFFhead,second\r\n"ก,ข",synthetic\r\n');
    expect(Uint8Array.from(atob(sourceChunkBase64(bytes)), c => c.charCodeAt(0))).toEqual(bytes);
    expect(() => sourceChunkBase64(new Uint8Array(256 * 1024 + 1))).toThrow('file_limits');
  });
  it('bounds both row count and UTF-8 payload size without changing the source', () => {
    const source = Array.from({ length: 205 }, (_, i) => row(i + 2, 'ก'.repeat(1000)));
    const pages = rowUploadPages(source);
    expect(pages.flat().map(r => r.record_no)).toEqual(source.map(r => r.record));
    for (const page of pages) {
      expect(page.length).toBeLessThanOrEqual(100);
      expect(new TextEncoder().encode(JSON.stringify(page)).length).toBeLessThan(512 * 1024);
    }
    expect(source[0].rawCells[0]).toBe('ก'.repeat(1000));
  });
  it('fails before any upload for an oversized record instead of truncating it', () => {
    expect(() => rowUploadPages([row(2, 'ก'.repeat(200_000))])).toThrow('row_too_large');
  });
  it('bounds PostgreSQL jsonb whitespace for dense 128-column pages', () => {
    const source = Array.from({ length: 100 }, (_, i) => ({
      ...row(i + 2), rawCells: Array.from({ length: 128 }, () => 'x'.repeat(34)),
    }));
    // All keys/cells here contain no punctuation. PostgreSQL emits a space
    // after every structural comma/colon, unlike compact JSON.stringify.
    const postgresBytes = (page: unknown) => new TextEncoder().encode(
      JSON.stringify(page).replace(/([,:])/g, '$1 '),
    ).length;
    const pages = rowUploadPages(source);
    expect(pages.flat()).toHaveLength(source.length);
    expect(pages.every(page => postgresBytes(page) <= 480 * 1024)).toBe(true);
  });
});

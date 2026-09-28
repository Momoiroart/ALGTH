import { describe, expect, it } from 'vitest';
import { rowUploadPages, sourceChunkBase64, uploadKeyForHash } from './clientModel';
import type { TeachingFeedbackRow } from '../../../../../../scripts/import/normalize';

const row = (record: number, cell = 'synthetic'): TeachingFeedbackRow => ({ record, rawCells: [cell], value: null, problems: ['csv_column_count'] });
describe('bounded private history uploads', () => {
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
});

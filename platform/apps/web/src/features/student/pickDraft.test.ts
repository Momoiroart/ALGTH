import { describe, expect, it } from 'vitest';
import { DRAFT_BYTES, pickDraft } from './LessonPage';

// E1: the newer of this device's copy and the server's row wins. Synthetic values only.
const row = (updated_at?: string | null) => ({ draft_code: 'server', content_version: 'v1', updated_at });
const copy = (savedAt: number | undefined, code = 'local', version = 'v1') => ({ code, version, savedAt });
const at = Date.parse('2026-10-17T02:00:00Z');

describe('pickDraft', () => {
  it('a stale local copy loses to a newer server row', () => {
    expect(pickDraft(copy(at - 1000), row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('server');
  });
  it('a local copy saved after the server row wins', () => {
    expect(pickDraft(copy(at + 1000), row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('local');
  });
  it('E1 review: the server draft still the base this device saw confirmed: the copy wins, though a time save made the row newer', () => {
    const based = (base: string) => ({ ...copy(at), base });
    expect(pickDraft(based('server'), row('2026-10-17T02:00:30Z'), 'v1', 'starter')).toBe('local');
    expect(pickDraft(based('server'), row(null), 'v1', 'starter')).toBe('local');
    // Another device wrote the draft since (server !== base) and the row is newer: the server's.
    expect(pickDraft(based('older'), row('2026-10-17T02:00:30Z'), 'v1', 'starter')).toBe('server');
    // ...and an older row than the copy still loses to the copy, by the time.
    expect(pickDraft({ ...copy(at + 1000), base: 'older' }, row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('local');
    // A base never rescues a copy of another version or over the column size.
    expect(pickDraft({ ...copy(at, 'local', 'v0'), base: 'server' }, row('2026-10-17T02:00:30Z'), 'v1', 'starter')).toBe('server');
  });
  it('a row without updated_at keeps the server draft', () => {
    expect(pickDraft(copy(at), row(undefined), 'v1', 'starter')).toBe('server');
    expect(pickDraft(copy(at), row(null), 'v1', 'starter')).toBe('server');
  });
  it('a copy from before E1 (no savedAt), of another version or over the column size loses; no row: the copy', () => {
    expect(pickDraft(copy(undefined), row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('server');
    expect(pickDraft(copy(at + 1000, 'local', 'v0'), row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('server');
    expect(pickDraft(copy(at + 1000, 'ก'.repeat(DRAFT_BYTES / 3 + 1)), row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('server');
    expect(pickDraft(copy(at + 1000, 'x'.repeat(30000)), row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('x'.repeat(30000));
    expect(pickDraft(copy(at), null, 'v1', 'starter')).toBe('local');
    expect(pickDraft(null, null, 'v1', 'starter')).toBe('starter');
  });
});

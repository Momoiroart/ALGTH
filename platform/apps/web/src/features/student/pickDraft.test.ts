import { describe, expect, it } from 'vitest';
import { DRAFT_BYTES, pickDraft } from './LessonPage';

// E1, P1 (the Owner 17 Oct 08:43): when in doubt the server's draft wins. Synthetic values only.
const row = (updated_at?: string | null, draft_code = 'server') => ({ draft_code, content_version: 'v1', updated_at });
const copy = (savedAt: number | undefined, code = 'local', version = 'v1') => ({ code, version, savedAt });
const at = Date.parse('2026-10-17T02:00:00Z');

describe('pickDraft', () => {
  it('a stale local copy loses to a newer server row', () => {
    expect(pickDraft(copy(at - 1000), row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('server');
  });
  it('P1: a copy without base (an older build) never beats a server draft, however new its savedAt', () => {
    expect(pickDraft(copy(at + 1000), row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('server');
    expect(pickDraft(copy(at), row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('server');
  });
  it('P1: a legacy v1 player copy loses to the newer server v2 draft at fix', () => {
    const v1 = JSON.stringify({ v: 1, answers: { predict: { answer: 'b', correct: true, points: 0 } } });
    const v2 = JSON.stringify({ v: 2, at: 'fix', answers: { predict: { answer: 'b', correct: true, awarded: 0 } }, seen: [], code: {}, wrong: {}, last: {} });
    expect(pickDraft(copy(at + 60_000, v1), row('2026-10-17T02:00:00Z', v2), 'v1', '')).toBe(v2);
    // A v2 device copy without base, also saved later: the server's.
    const device = JSON.stringify({ v: 2, at: 'boxes', answers: {}, seen: [], code: {}, wrong: {}, last: {} });
    expect(pickDraft(copy(at + 60_000, device), row('2026-10-17T02:00:00Z', v2), 'v1', '')).toBe(v2);
  });
  it('E1 review: the server draft still the base this device saw confirmed: the copy wins, though a time save made the row newer', () => {
    const based = (base: string) => ({ ...copy(at), base });
    expect(pickDraft(based('server'), row('2026-10-17T02:00:30Z'), 'v1', 'starter')).toBe('local');
    expect(pickDraft(based('server'), row(null), 'v1', 'starter')).toBe('local');
    // Another device wrote the draft since (server !== base) and the row is newer: the server's.
    expect(pickDraft(based('older'), row('2026-10-17T02:00:30Z'), 'v1', 'starter')).toBe('server');
    expect(pickDraft(based('older'), row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('server');
    // ...and an older row than the copy still loses to the copy, by the time.
    expect(pickDraft({ ...copy(at + 1000), base: 'older' }, row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('local');
    // A base never rescues a copy of another version or over the column size.
    expect(pickDraft({ ...copy(at, 'local', 'v0'), base: 'server' }, row('2026-10-17T02:00:30Z'), 'v1', 'starter')).toBe('server');
  });
  it('a row without updated_at keeps the server draft', () => {
    expect(pickDraft(copy(at), row(undefined), 'v1', 'starter')).toBe('server');
    expect(pickDraft(copy(at), row(null), 'v1', 'starter')).toBe('server');
  });
  it('P1: no server draft (no row, an empty or other-version draft) and a copy: the copy restores it, unless it is another version', () => {
    expect(pickDraft(copy(at), null, 'v1', 'starter')).toBe('local');
    expect(pickDraft(copy(at - 1000), row('2026-10-17T02:00:00Z', ''), 'v1', 'starter')).toBe('local');
    expect(pickDraft(copy(at), { ...row('2026-10-17T02:00:00Z'), content_version: 'v0' }, 'v1', 'starter')).toBe('local');
    expect(pickDraft(copy(at, 'local', 'v0'), null, 'v1', 'starter')).toBe('starter');
    expect(pickDraft(copy(at, 'local', 'v0'), row('2026-10-17T02:00:00Z', ''), 'v1', 'starter')).toBe('starter');
  });
  it('a copy from before E1 (no savedAt), of another version or over the column size loses; no row: the copy', () => {
    expect(pickDraft(copy(undefined), row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('server');
    expect(pickDraft(copy(at + 1000, 'local', 'v0'), row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('server');
    expect(pickDraft({ ...copy(at + 1000, 'ก'.repeat(DRAFT_BYTES / 3 + 1)), base: 'server' }, row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('server');
    expect(pickDraft({ ...copy(at + 1000, 'x'.repeat(30000)), base: 'server' }, row('2026-10-17T02:00:00Z'), 'v1', 'starter')).toBe('x'.repeat(30000));
    expect(pickDraft(null, null, 'v1', 'starter')).toBe('starter');
    expect(pickDraft(null, row('2026-10-17T02:00:00Z', ''), 'v1', 'starter')).toBe('starter');
  });
});

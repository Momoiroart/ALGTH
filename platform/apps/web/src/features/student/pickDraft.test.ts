import { readFileSync } from 'node:fs';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { DRAFT_BYTES, confirmedCopy, pickDraft } from './LessonPage';
import { CATALOGUE_HIDDEN_KNIGHT_SLUGS, isArchivedKnightLesson } from './courseMapModel';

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

describe('confirmedCopy (G1 review P3: a quick return never loses its device copy)', () => {
  const stored = { code: 'mine', version: 'v1', savedAt: at, base: 'old' };
  it('while the visit is open, a copy holding just the confirmed draft goes; a newer one keeps its edits on the new base', () => {
    expect(confirmedCopy(stored, 'mine', true)).toBeNull();
    expect(confirmedCopy(stored, 'other', true)).toEqual({ ...stored, base: 'other' });
    expect(confirmedCopy(null, 'mine', true)).toBeNull();
  });
  it('after leaving, a late confirm keeps the copy (the next visit may have written it) and only moves its base', () => {
    expect(confirmedCopy(stored, 'mine', false)).toEqual({ ...stored, base: 'mine' });
    // that copy opens the same draft as the server's on the next visit
    expect(pickDraft({ ...stored, base: 'mine' }, row('2026-10-17T02:00:30Z', 'mine'), 'v1', 'starter')).toBe('mine');
  });
});

describe('the lesson query is never served from the cache (P1, gcTime 0)', () => {
  it('LessonPage asks for gcTime 0 on the lesson query and enforces fresh-read/archive gating', () => {
    const source = readFileSync(new URL('./LessonPage.tsx', import.meta.url), 'utf8');
    expect(source).toMatch(/useQuery\(\{\s*queryKey:\s*\['lesson',auth\.session\?\.user\.id,lessonId\],\s*gcTime:\s*0,/);
    // Non-archived lessons always wait for this visit's own read before opening SavedLesson (a late save can refill the cache).
    // Archived Module 3 lessons disable the player query and render the archived notice before SavedLesson.
    expect(source).toContain('const archived = !!query.data && isArchivedKnightLesson(query.data.slug);');
    expect(source).toContain('enabled: known && !archived');
    expect(source).toContain('if (query.isPending || (!query.isFetchedAfterMount && !archived) || (known && !archived && player.isPending))');
    const archivedAt = source.indexOf('if (archived && query.data) return <section className="lesson-archived"');
    const savedAt = source.indexOf('return <SavedLesson ');
    expect(archivedAt).toBeGreaterThan(-1);
    expect(savedAt).toBeGreaterThan(archivedAt);
    const [archivedSlug] = [...CATALOGUE_HIDDEN_KNIGHT_SLUGS];
    expect(archivedSlug).toBeTruthy();
    expect(isArchivedKnightLesson(archivedSlug!)).toBe(true);
    expect(isArchivedKnightLesson('ck-l1')).toBe(false);
  });
  it('with gcTime 0 the second visit has nothing cached to open with (the default cache would open the first visit row)', async () => {
    const twoVisits = async (gcTime?: number) => {
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      let reads = 0; const opened: unknown[] = [];
      for (let k = 0; k < 2; k++) {
        const observer = new QueryObserver(client, { queryKey: ['lesson', 'u', 'l'], ...(gcTime === undefined ? {} : { gcTime }), queryFn: async () => ({ draft: ++reads }) });
        opened.push(observer.getCurrentResult().data);
        const leave = observer.subscribe(() => undefined);
        await vi.waitFor(() => expect(observer.getCurrentResult().isSuccess).toBe(true));
        leave();
        await new Promise(resolve => setTimeout(resolve, 5)); // gcTime 0: removed once the visit leaves
      }
      return { opened, reads };
    };
    expect(await twoVisits(0)).toEqual({ opened: [undefined, undefined], reads: 2 });
    expect((await twoVisits()).opened).toEqual([undefined, { draft: 1 }]);
  });
});

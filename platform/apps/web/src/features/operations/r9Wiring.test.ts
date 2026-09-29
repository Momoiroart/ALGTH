import { describe, expect, it } from 'vitest';
import { opsEn } from '../../i18n/ops.en';
import { classSaveError, loadOpsData, type Row } from './useOps';

// Claude 04:25 R9 P3 #8: the admin reads and the class-save message, checked as plain functions.
type Page = { data: Row[] | null; error: { code?: string } | null };
/** A PostgREST stand-in: ranges and limits as PostgREST applies them, and never more than 1000 rows (max_rows). */
function backend(tables: Record<string, Row[]>, errors: Record<string, { code: string }> = {}) {
  const requests: string[] = [];
  const client = {
    from(table: string) {
      let from = 0, to = Number.POSITIVE_INFINITY, limit = Number.POSITIVE_INFINITY;
      const query = {
        select: () => query, order: () => query,
        range: (first: number, last: number) => { from = first; to = last; return query; },
        limit: (count: number) => { limit = count; return query; },
        then<T>(resolve: (page: Page) => T, reject?: (error: unknown) => T) {
          requests.push(table);
          const page: Page = errors[table] ? { data: null, error: errors[table] }
            : { data: (tables[table] ?? []).slice(from, Math.min(to + 1, from + 1000, from + limit)), error: null };
          return Promise.resolve(page).then(resolve, reject);
        },
      };
      return query;
    },
    rpc: async () => ({ data: { classes: [], profiles: [], class_members: [] }, error: null }),
  };
  return { client: client as unknown as Parameters<typeof loadOpsData>[0], requests };
}
const refs = Array.from({ length: 1500 }, (_, i) => ({ person_id: `p${i}`, source_ref: `new:${i.toString(16).padStart(16, '0')}` }));

describe('loadOpsData (Claude 04:25 R9 P3 #8)', () => {
  it("reads every pupil ref past PostgREST's 1000-row cap, and the school's switches, for an admin", async () => {
    const data = await loadOpsData(backend({ person_refs: refs, ops_settings: [{ org_id: 'o1', pay_locks_enabled: false }] }).client, ['admin']);
    expect(data.person_refs).toHaveLength(1500);
    expect(data.ops_settings).toEqual([{ org_id: 'o1', pay_locks_enabled: false }]);
  });
  it('gives [] for a backend without the tables, and null for any other failed switches read (fail closed)', async () => {
    for (const code of ['42P01', 'PGRST205']) expect((await loadOpsData(backend({}, { ops_settings: { code } }).client, ['admin'])).ops_settings).toEqual([]);
    expect((await loadOpsData(backend({}, { ops_settings: { code: '42501' } }).client, ['admin'])).ops_settings).toBeNull();
    expect((await loadOpsData(backend({}, { person_refs: { code: '42P01' } }).client, ['admin'])).person_refs).toEqual([]);
  });
  it('reads neither for a teacher', async () => {
    const { client, requests } = backend({ person_refs: refs });
    const data = await loadOpsData(client, ['teacher']);
    expect([data.person_refs, data.ops_settings]).toEqual([undefined, undefined]);
    expect(requests.filter((table) => table === 'person_refs' || table === 'ops_settings')).toEqual([]);
  });
});

describe('classSaveError (Claude 02:18 R9 P3 #7)', () => {
  it('says to remove the courses first only when a class with courses is switched to learn.algonova.id', () => {
    const refused = { code: '23503' };
    expect(classSaveError(refused, opsEn, { toAlgonova: true, hasCourses: true })).toBe(opsEn.errors.removeCourses);
    expect(classSaveError(refused, opsEn, { toAlgonova: false, hasCourses: true })).toBe(opsEn.errors.unavailable);
    expect(classSaveError(refused, opsEn, { toAlgonova: true, hasCourses: false })).toBe(opsEn.errors.unavailable);
    expect(classSaveError({ code: '23505' }, opsEn, { toAlgonova: true, hasCourses: true })).toBe(opsEn.errors.duplicate);
  });
});

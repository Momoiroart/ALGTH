import { describe, expect, it } from 'vitest';
import { opsEn } from '../../i18n/ops.en';
import { classSaveError, friendlyError, loadOpsData, runAction, type Row } from './useOps';
import { freezeRunOptions } from './classFacts';
import { loadCalendarMetadata } from './calendarData';

// Claude 04:25 R9 P3 #8: the admin reads and the class-save message, checked as plain functions.
type Page = { data: Row[] | null; error: { code?: string } | null };
/** A PostgREST stand-in: ranges and limits as PostgREST applies them, and never more than 1000 rows (max_rows). */
function backend(tables: Record<string, Row[]>, errors: Record<string, { code: string }> = {}) {
  const requests: string[] = [];
  const client = {
    from(table: string) {
      let from = 0, to = Number.POSITIVE_INFINITY, limit = Number.POSITIVE_INFINITY;
      const query = {
        select: () => query, order: () => query, eq: () => query, in: () => query,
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

describe('loadCalendarMetadata (Claude 30 Sep 05:07 P3: the cutover minimum never applied)', () => {
  it("reads the school's switches for an admin, null when that read fails, and not at all for a teacher", async () => {
    const settings = [{ org_id: 'o1', cutover_at: '2026-10-05T17:00:00Z', pay_locks_enabled: false }];
    const client = (errors = {}) => backend({ ops_settings: settings }, errors).client as unknown as Parameters<typeof loadCalendarMetadata>[0];
    expect((await loadCalendarMetadata(client(), ['admin'])).ops_settings).toEqual(settings);
    expect((await loadCalendarMetadata(client({ ops_settings: { code: '42501' } }), ['admin'])).ops_settings).toBeNull();
    const { client: teacherClient, requests } = backend({ ops_settings: settings });
    expect((await loadCalendarMetadata(teacherClient as unknown as Parameters<typeof loadCalendarMetadata>[0], ['teacher'])).ops_settings).toBeUndefined();
    expect(requests).not.toContain('ops_settings');
  });
});

describe('runAction with a failure message chosen by the error (Claude 30 Sep 07:10 web P3)', () => {
  it('uses the chosen text, or friendlyError when the choice is undefined', async () => {
    const shown: string[] = [];
    const ui = { setBusy: () => undefined, setMessage: (text: string) => { if (text) shown.push(text); }, refetch: () => undefined, copy: opsEn };
    const pick = (error: unknown) => (error as { code?: string }).code === 'edge_failed' ? opsEn.pauseFailed : undefined;
    await runAction(async () => { throw { code: 'edge_failed' }; }, ui, opsEn.saved, { failureMessage: pick });
    await runAction(async () => ({ error: { code: 'admin_target' } }), ui, opsEn.saved, { failureMessage: pick });
    expect(shown).toEqual([opsEn.pauseFailed, opsEn.errors.adminTarget]);
  });
});

describe('runAction (Claude 30 Sep 05:07 P3: a failed pause is not "nothing was saved")', () => {
  const ui = () => {
    const log: string[] = [];
    return { log, setBusy: (busy: boolean) => { log.push(`busy ${busy}`); }, setMessage: (text: string) => { log.push(`message ${text}`); },
      refetch: async () => { log.push('reload'); }, copy: opsEn };
  };
  it('shows its own text and reloads after a failed pause; other failures keep the friendly text and no reload', async () => {
    const pause = ui();
    expect(await runAction(async () => { throw { code: 'edge_failed' }; }, pause, opsEn.saved, { failureMessage: opsEn.pauseFailed, reloadOnFailure: true })).toBe(false);
    expect(pause.log).toEqual(['busy true', 'message ', `message ${opsEn.pauseFailed}`, 'reload', 'busy false']);
    const other = ui();
    expect(await runAction(async () => ({ error: { code: '23505' } }), other, opsEn.saved)).toBe(false);
    expect(other.log).toEqual(['busy true', 'message ', `message ${opsEn.errors.duplicate}`, 'busy false']);
    const quiet = ui();
    await runAction(async () => ({ error: { code: '23505' } }), quiet, opsEn.saved, { showFailureMessage: false });
    expect(quiet.log).toEqual(['busy true', 'message ', 'busy false']);
    const done = ui();
    expect(await runAction(async () => ({ error: null }), done, 'Synthetic saved')).toBe(true);
    expect(done.log).toEqual(['busy true', 'message ', 'message Synthetic saved', 'reload', 'busy false']);
  });
});

describe('freezeRunOptions: the options ClassesTab gives every pause and resume (Claude 09:04 P3 #10)', () => {
  const ui = () => {
    const log: string[] = [];
    return { log, setBusy: () => undefined, setMessage: (text: string) => { if (text) log.push(text); }, refetch: async () => { log.push('reload'); }, copy: opsEn };
  };
  it("says it may have half happened only when unsure, words a definite refusal, and reloads after any failure", async () => {
    for (const [frozen, unsure] of [[true, opsEn.pauseFailed], [false, opsEn.resumeFailed]] as const) {
      const run = ui();
      expect(await runAction(async () => { throw { code: 'edge_failed' }; }, run, opsEn.saved, freezeRunOptions(opsEn, frozen))).toBe(false);
      expect(await runAction(async () => ({ error: { code: 'operation_failed' } }), run, opsEn.saved, freezeRunOptions(opsEn, frozen))).toBe(false);
      expect(await runAction(async () => ({ error: { code: 'admin_target' } }), run, opsEn.saved, freezeRunOptions(opsEn, frozen))).toBe(false);
      expect(run.log).toEqual([unsure, 'reload', unsure, 'reload', friendlyError({ code: 'admin_target' }, opsEn), 'reload']);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { opsEn } from '../../i18n/ops.en';
import { classSaveError, friendlyError, loadOpsData, runAction, type Row } from './useOps';
import { freezeRunOptions } from './classFacts';
import { loadCalendarMetadata } from './calendarData';

// Claude 04:25 R9 P3 #8: the admin reads and the class-save message, checked as plain functions.
type Page = { data: Row[] | null; error: { code?: string } | null };
type Read = { table: string; selection: string; orders: { column: string; ascending: boolean }[];
  equalities: [string, unknown][]; memberships: [string, readonly unknown[]][]; filter?: string; limit: number };
// Only the quoted eq/gt and and(...) grammar emitted by the cursor reader is accepted.
function splitConditions(value: string): string[] {
  const parts: string[] = [];
  let start = 0, depth = 0, quoted = false, escaped = false;
  for (let i = 0; i < value.length; i++) {
    const char = value[i];
    if (escaped) { escaped = false; continue; }
    if (quoted && char === '\\') { escaped = true; continue; }
    if (char === '"') { quoted = !quoted; continue; }
    if (quoted) continue;
    if (char === '(') depth++;
    if (char === ')') depth--;
    if (char === ',' && depth === 0) { parts.push(value.slice(start, i)); start = i + 1; }
    if (depth < 0) throw new Error('Invalid mock cursor filter');
  }
  if (quoted || escaped || depth !== 0) throw new Error('Invalid mock cursor filter');
  return [...parts, value.slice(start)];
}
function conditionMatches(row: Row, condition: string): boolean {
  if (condition.startsWith('and(') && condition.endsWith(')')) {
    return splitConditions(condition.slice(4, -1)).every(part => conditionMatches(row, part));
  }
  const atom = /^([a-z_]+)\.(eq|gt)\.("(?:[^"\\]|\\.)*")$/.exec(condition);
  if (!atom) throw new Error(`Unsupported mock cursor condition: ${condition}`);
  const [, column, operator, encoded] = atom, value = JSON.parse(encoded) as string;
  return operator === 'eq' ? row[column] === value : row[column] > value;
}
/** Applies filters, ordering, projection and a 1000-row backend cap; intentionally has no offset API. */
function backend(tables: Record<string, Row[]>, errors: Record<string, { code: string }> = {}) {
  const requests: string[] = [];
  const reads: Read[] = [];
  const client = {
    from(table: string) {
      const read: Read = { table, selection: '*', orders: [], equalities: [], memberships: [], limit: Number.POSITIVE_INFINITY };
      const query = {
        select: (columns = '*') => { read.selection = columns; return query; },
        order: (column: string, options?: { ascending?: boolean }) => { read.orders.push({ column, ascending: options?.ascending !== false }); return query; },
        eq: (column: string, value: unknown) => { read.equalities.push([column, value]); return query; },
        in: (column: string, values: readonly unknown[]) => { read.memberships.push([column, values]); return query; },
        or: (filter: string) => { read.filter = filter; return query; },
        limit: (count: number) => { read.limit = count; return query; },
        then<T>(resolve: (page: Page) => T, reject?: (error: unknown) => T) {
          requests.push(table);
          reads.push(read);
          const rows = (tables[table] ?? []).filter(row => read.equalities.every(([key, value]) => row[key] === value)
            && read.memberships.every(([key, values]) => values.includes(row[key]))
            && (!read.filter || splitConditions(read.filter).some(part => conditionMatches(row, part))));
          rows.sort((left, right) => {
            for (const { column, ascending } of read.orders) {
              const comparison = left[column] < right[column] ? -1 : left[column] > right[column] ? 1 : 0;
              if (comparison) return ascending ? comparison : -comparison;
            }
            return 0;
          });
          const selected = rows.slice(0, Math.min(1000, read.limit)).map(row => read.selection === '*' ? row
            : Object.fromEntries(read.selection.split(',').map(key => [key, row[key]])));
          const page: Page = errors[table] ? { data: null, error: errors[table] }
            : { data: selected, error: null };
          return Promise.resolve(page).then(resolve, reject);
        },
      };
      return query;
    },
    rpc: async () => ({ data: { classes: [], profiles: [], class_members: [] }, error: null }),
  };
  return { client: client as unknown as Parameters<typeof loadOpsData>[0], requests, reads };
}
const uuid = (number: number) => `00000000-0000-4000-8000-${number.toString(16).padStart(12, '0')}`;
const refs = Array.from({ length: 1500 }, (_, i) => ({ org_id: uuid(1), person_id: uuid(i + 2), source_ref: `new:${i.toString(16).padStart(16, '0')}` }));

describe('loadOpsData (Claude 04:25 R9 P3 #8)', () => {
  it('reads all locked periods for admins using their compound key, and fails closed on a failed read', async () => {
    const periods = Array.from({ length: 502 }, (_, i) => ({ org_id: uuid(i + 1), start_date: '2026-10-01', end_date: '2026-10-15', locked_at: '2026-10-16T00:00:00Z' }));
    const { client, reads } = backend({ pay_periods: [...periods].reverse() });
    expect((await loadOpsData(client, ['admin'])).pay_periods).toEqual(periods);
    expect(reads.filter(read => read.table === 'pay_periods')).toHaveLength(3);
    await expect(loadOpsData(backend({}, { pay_periods: { code: '42501' } }).client, ['admin'])).rejects.toThrow('load');
  });
  it("reads every pupil ref past PostgREST's 1000-row cap, and the school's switches, for an admin", async () => {
    const { client, reads } = backend({ person_refs: [...refs].reverse(), ops_settings: [{ org_id: uuid(1), pay_locks_enabled: false }] });
    const data = await loadOpsData(client, ['admin']);
    expect(data.person_refs).toEqual(refs);
    expect(data.ops_settings).toEqual([{ org_id: uuid(1), pay_locks_enabled: false }]);
    const pages = reads.filter(read => read.table === 'person_refs');
    expect(pages).toHaveLength(4); // Three exact pages, followed by the empty completion page.
    expect(pages.every(read => read.limit === 500)).toBe(true);
    expect(pages.slice(1).every(read => read.filter?.includes('source_ref.gt.'))).toBe(true);
  });
  it('continues declared compound keys through org-id ties beyond the first page', async () => {
    // These isolate each declared primary-key tuple; they are not relational database fixtures.
    const compound = Array.from({ length: 502 }, (_, i) => ({ org_id: uuid(i + 1), user_id: uuid(1000), role: 'teacher',
      class_id: uuid(2000), course_id: uuid(3000), student_id: uuid(4000), lesson_id: uuid(5000) }));
    const names = ['user_roles', 'class_courses', 'class_members', 'class_lesson_access'] as const;
    const { client, reads } = backend(Object.fromEntries(names.map(name => [name, [...compound].reverse()])));
    const data = await loadOpsData(client, ['admin']);
    for (const name of names) {
      expect(data[name]).toEqual(compound);
      const pages = reads.filter(read => read.table === name);
      expect(pages).toHaveLength(3);
      expect(pages[0].orders.at(-1)).toEqual({ column: 'org_id', ascending: true });
      expect(pages[1].filter).toContain(`org_id.gt."${uuid(500)}"`);
    }
  });
  it('keeps the audit read bounded to the latest 200 with its existing id tie-break', async () => {
    const audit = Array.from({ length: 250 }, (_, i) => ({ id: i + 1, created_at: i < 125 ? '2026-10-01T00:00:00Z' : '2026-10-02T00:00:00Z' }));
    const { client, reads } = backend({ audit_log: [...audit].reverse() });
    expect((await loadOpsData(client, ['admin'])).audit_log).toEqual([...audit.slice(125), ...audit.slice(0, 75)]);
    expect(reads.filter(read => read.table === 'audit_log')).toEqual([{ table: 'audit_log', selection: '*',
      orders: [{ column: 'created_at', ascending: false }, { column: 'id', ascending: true }], equalities: [], memberships: [], limit: 200 }]);
  });
  it('gives [] for a backend without the tables, and null for any other failed switches read (fail closed)', async () => {
    for (const code of ['42P01', 'PGRST205']) expect((await loadOpsData(backend({}, { ops_settings: { code } }).client, ['admin'])).ops_settings).toEqual([]);
    expect((await loadOpsData(backend({}, { ops_settings: { code: '42501' } }).client, ['admin'])).ops_settings).toBeNull();
    for (const code of ['42P01', 'PGRST205']) expect((await loadOpsData(backend({}, { person_refs: { code } }).client, ['admin'])).person_refs).toEqual([]);
    await expect(loadOpsData(backend({}, { person_refs: { code: '42501' } }).client, ['admin'])).rejects.toThrow('load');
    await expect(loadOpsData(backend({}, { classes: { code: '42501' } }).client, ['admin'])).rejects.toThrow();
  });
  it('reads neither for a teacher', async () => {
    const { client, requests } = backend({ person_refs: refs });
    const data = await loadOpsData(client, ['teacher']);
    expect([data.person_refs, data.ops_settings, data.pay_periods]).toEqual([undefined, undefined, undefined]);
    expect(requests.filter((table) => ['person_refs', 'ops_settings', 'pay_periods'].includes(table))).toEqual([]);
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
  it('filters teacher roles and reads only selected teacher profiles in batches of at most 100', async () => {
    const teachers = Array.from({ length: 205 }, (_, i) => ({ user_id: uuid(i + 2), org_id: uuid(1), role: 'teacher' }));
    const learner = { user_id: uuid(999), org_id: uuid(1), role: 'student' };
    const profiles = [...teachers, learner].map(row => ({ id: row.user_id, display_name: `Person ${row.user_id}`, status: 'active', private_field: 'omit' }));
    const { client, reads } = backend({ user_roles: [learner, ...teachers].reverse(), profiles: [...profiles].reverse() });
    const data = await loadCalendarMetadata(client, ['teacher']);
    expect(data.user_roles).toEqual(teachers);
    expect(data.profiles).toEqual(profiles.slice(0, 205).map(({ id, display_name, status }) => ({ id, display_name, status })));
    const roleReads = reads.filter(read => read.table === 'user_roles');
    expect(roleReads).toHaveLength(2);
    expect(roleReads.every(read => JSON.stringify(read.equalities) === JSON.stringify([['role', 'teacher']]))).toBe(true);
    const profileReads = reads.filter(read => read.table === 'profiles');
    expect(profileReads).toHaveLength(6); // Each batch includes its empty completion page.
    expect(profileReads.map(read => read.memberships[0][1].length)).toEqual([100, 100, 100, 100, 5, 5]);
    expect(profileReads.every(read => read.selection === 'id,display_name,status' && read.memberships[0][0] === 'id')).toBe(true);
    expect(profileReads.flatMap(read => read.memberships[0][1])).not.toContain(learner.user_id);
    expect(reads.some(read => read.table === 'student_profiles')).toBe(false);
  });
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

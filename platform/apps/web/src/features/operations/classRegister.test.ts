import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { classLife, EMPTY_REGISTER_FILTER, loadClassRecord, loadClassRegister, registerRows, type ClassRegisterData } from './classRegister';
import { classPage, NO_BRANCH, NO_TEACHER } from './classBrowserModel';
import { bangkokToday } from './domain';
import type { Row } from './useOps';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const empty: ClassRegisterData = { classes: [], profiles: [], rooms: [], courses: [], class_courses: [], class_members: [], pay_rates: [] };
const clientWith = (fetch: typeof globalThis.fetch) => createClient('https://synthetic.example.test', 'synthetic-test-key', {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch },
});
const reply = (rows: unknown, status = 200) => new Response(JSON.stringify(rows), { status, headers: { 'Content-Type': 'application/json' } });

describe('class register lifecycle and directory', () => {
  it.each([
    [{ status: 'active', starts_on: '2026-10-08' }, 'planned'],
    [{ status: 'active', starts_on: '2026-10-07' }, 'active'],
    [{ status: 'active', ends_on: '2026-10-07' }, 'active'],
    [{ status: 'active', ends_on: '2026-10-06' }, 'ended'],
    [{ status: 'active', starts_on: null }, 'active'],
    [{ status: 'paused', starts_on: '2027-01-01' }, 'paused'],
    [{ status: 'archived', starts_on: '2027-01-01' }, 'discontinued'],
    [{ status: 'archived', declined_at: '2026-10-06' }, 'declined'],
    [{ status: 'active', needs_admin_review: true, starts_on: '2027-01-01' }, 'planned'],
  ])('classifies %j without changing persisted status', (row, expected) => {
    const before = JSON.stringify(row);
    expect(classLife(row, '2026-10-07')).toBe(expected);
    expect(JSON.stringify(row)).toBe(before);
  });
  it('uses the Bangkok date at midnight', () => {
    expect(bangkokToday(new Date('2026-10-06T17:00:00Z'))).toBe('2026-10-07');
  });
  it('searches Thai/English, teacher and course within branch/lifecycle and caps rendered pages', () => {
    const data: ClassRegisterData = { ...empty, classes: Array.from({ length: 130 }, (_, i) => ({ id: id(i + 1), code: `Class ${i + 1}`, name: 'ทดลอง Python', branch: 'Samyan', status: 'active', teacher_id: id(800) })), profiles: [{ id: id(800), display_name: 'Teacher One' }],
      operational_courses: [{ id: id(900), org_id: id(950), name: 'Python Pro', kind: 'custom', status: 'active', revision: 1, restrict_teachers: false }],
      class_operational_courses: [{ class_id: id(1), course_id: id(900) }],
    };
    const rows = registerRows(data, { ...EMPTY_REGISTER_FILTER, query: 'ทดลอง Teacher', branch: 'Samyan' }, '2026-10-07', 'en');
    expect(rows).toHaveLength(130);
    expect(rows.slice(0, 3).map(row => row.code)).toEqual(['Class 1', 'Class 2', 'Class 3']);
    expect(classPage(rows, 1).rows).toHaveLength(25);
    expect(classPage(rows, 99)).toMatchObject({ page: 6, pages: 6 });
    expect(registerRows(data, { ...EMPTY_REGISTER_FILTER, query: 'python pro', course: `ops:${id(900)}` }, '2026-10-07', 'th').map(row => row.id)).toEqual([id(1)]);
    expect(registerRows(data, { ...EMPTY_REGISTER_FILTER, life: 'planned' }, '2026-10-07', 'en')).toEqual([]);
  });
  it('keeps missing branch/teacher metadata discoverable and scopes operational course IDs', () => {
    const data = { ...empty, classes: [{ id: id(1), name: 'A' }, { id: id(2), name: 'B', branch: 'Online', teacher_id: id(8) }], class_courses: [{ class_id: id(1), course_id: id(9) }], class_operational_courses: [{ class_id: id(2), course_id: id(9) }] };
    expect(registerRows(data, { ...EMPTY_REGISTER_FILTER, branch: NO_BRANCH, teacher: NO_TEACHER }, '2026-10-07', 'en').map(row => row.id)).toEqual([id(1)]);
    expect(registerRows(data, { ...EMPTY_REGISTER_FILTER, course: `ops:${id(9)}` }, '2026-10-07', 'en').map(row => row.id)).toEqual([id(2)]);
  });
});

describe('class register reads (synthetic SDK transport, no database)', () => {
  it('reads all class states and only staff names; never loads school-wide meetings, reports or learning', async () => {
    const calls: URL[] = [];
    const client = clientWith(async input => {
      const url = new URL(String(input)); calls.push(url);
      const table = url.pathname.split('/').at(-1)!;
      const rows: Record<string, Row[]> = { classes: [{ id: id(1), teacher_id: id(2), status: 'archived' }], user_roles: [{ org_id: id(9), user_id: id(3), role: 'admin' }], profiles: [{ id: id(2), display_name: 'Old teacher' }, { id: id(3), display_name: 'Admin' }] };
      return reply(url.searchParams.has('or') ? [] : rows[table] ?? []);
    });
    const result = await loadClassRegister(client, id(9));
    expect(result.classes[0].status).toBe('archived');
    expect(result.profiles).toHaveLength(2);
    const profile = calls.find(url => url.pathname.endsWith('/profiles'))!;
    expect(profile.searchParams.get('id')).toContain(id(2));
    expect(profile.searchParams.get('id')).toContain(id(3));
    expect(profile.searchParams.get('select')).toBe('id,display_name');
    expect(calls.find(url => url.pathname.endsWith('/classes'))!.searchParams.has('status')).toBe(false);
    expect(calls.some(url => /sessions|teaching_logs|lesson_progress|audit_log|payouts/.test(url.pathname))).toBe(false);
    // Rates only, for the course chip: this school's, without who confirmed them.
    const rates = calls.find(url => url.pathname.endsWith('/pay_rates'))!;
    expect(rates.searchParams.get('org_id')).toBe(`eq.${id(9)}`);
    expect(rates.searchParams.get('select')).not.toContain('confirmed_by');
  });
  it('loads history across years and past API caps, with bounded session/report audit batches and no global audit limit', async () => {
    const calls: URL[] = [];
    const sessions = Array.from({ length: 205 }, (_, i) => ({ id: id(i + 1), class_id: id(800), starts_at: `${2020 + i % 6}-01-01T03:00:00Z`, status: i % 2 ? 'scheduled' : 'cancelled' }));
    const reports = sessions.map((session, i) => ({ id: id(1000 + i), session_id: session.id, status: 'approved' }));
    const events = [{ id: 1, entity: 'classes', entity_id: id(800), created_at: '2020-01-01T00:00:00Z' }, ...sessions.map((session, i) => ({ id: i + 2, entity: 'sessions', entity_id: session.id, created_at: '2021-01-01T00:00:00Z' }))];
    const asked: string[][] = [];
    const client = clientWith(async (input, init) => {
      const url = new URL(String(input));
      // Reasons come only from the staff function (Relief T), in batches of at most 100 cancelled meetings.
      if (url.pathname.endsWith('/rpc/session_cancel_reasons')) {
        const ids = JSON.parse(String(init?.body)).p_ids as string[]; asked.push(ids);
        return reply(ids.map(id => ({ id, cancel_reason: `Reason ${id.slice(-3)}` })));
      }
      calls.push(url);
      const p = url.searchParams, table = url.pathname.split('/').at(-1);
      let rows: Row[] = table === 'sessions' ? sessions : table === 'teaching_logs' ? reports : events;
      if (p.has('entity')) rows = rows.filter(row => `eq.${row.entity}` === p.get('entity'));
      for (const column of ['session_id', 'entity_id']) if (p.has(column)) {
        const ids = p.get(column)!.slice(4, -1).split(',');
        expect(ids.length).toBeLessThanOrEqual(100);
        rows = rows.filter(row => ids.includes(row[column]));
      }
      const cursor = p.get('or')?.match(/id\.gt\."([^"]+)"/)?.[1];
      if (cursor) rows = rows.filter(row => typeof row.id === 'number' ? row.id > Number(cursor) : row.id > cursor);
      // Deliberately lower than the client's 500-row page size.
      return reply(rows.slice(0, 31));
    });
    const record = await loadClassRecord(client, id(9), id(800));
    expect(record.sessions).toHaveLength(205); expect(record.reports).toHaveLength(205); expect(record.events).toHaveLength(206);
    expect(record.sessions.some(row => row.starts_at.startsWith('2020'))).toBe(true);
    expect(record.sessions.some(row => row.status === 'cancelled')).toBe(true);
    expect(calls.find(url => url.pathname.endsWith('/sessions'))!.searchParams.get('select')).not.toContain('cancel_reason');
    expect(asked.every(ids => ids.length <= 100)).toBe(true);
    expect(asked.flat().sort()).toEqual(sessions.filter(row => row.status === 'cancelled').map(row => row.id).sort());
    expect(record.sessions.filter(row => row.cancel_reason).length).toBe(103);
    expect(record.sessions.find(row => row.id === id(1))!.cancel_reason).toBe('Reason 001');
    expect(record.sessions.find(row => row.id === id(2))!.cancel_reason).toBeUndefined();
    for (const url of calls) {
      expect(url.searchParams.get('org_id')).toBe(`eq.${id(9)}`);
      expect(url.searchParams.has('starts_at')).toBe(false);
      if (url.pathname.endsWith('/sessions')) expect(url.searchParams.get('class_id')).toBe(`eq.${id(800)}`);
      if (url.pathname.endsWith('/teaching_logs')) expect(url.searchParams.has('session_id')).toBe(true);
      if (url.pathname.endsWith('/audit_log')) expect(url.searchParams.has('entity_id')).toBe(true);
    }
  });
  it('does not read all reports when there are no class meetings', async () => {
    const tables: string[] = [];
    await loadClassRecord(clientWith(async input => { tables.push(new URL(String(input)).pathname); return reply([]); }), id(9), id(1));
    expect(tables.filter(table => table.endsWith('/teaching_logs'))).toHaveLength(0);
  });
  it('rejects a partial history when a later page fails instead of returning a misleading empty or partial record', async () => {
    const client = clientWith(async input => {
      const url = new URL(String(input));
      return url.searchParams.has('or') ? reply({ code: '57014', message: 'Private server detail' }, 500) : reply([{ id: id(1), class_id: id(800) }]);
    });
    await expect(loadClassRecord(client, id(9), id(800))).rejects.toThrow('load');
  });
});

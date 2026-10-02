import { createClient } from '@supabase/supabase-js';
import { expect, it } from 'vitest';
import { readAllRows, uuidKeys, type CursorColumn } from './pagedRead';

type Row = Record<string, unknown>;
type Page = { data: Row[] | null; error: unknown };
type Request = { order: [string, boolean][]; filter?: string; limit: number };
const numeric: CursorColumn[] = [{ column: 'id', kind: 'number' }];
const uuid = (n: number) => `00000000-0000-0000-0000-${n.toString(16).padStart(12, '0')}`;
function backend(read: (request: Request, index: number) => Page | Promise<Page>) {
  const requests: Request[] = [];
  const makeQuery = () => {
    const request: Request = { order: [], limit: Infinity };
    const then: PromiseLike<Page>['then'] = (resolve, reject) => {
      const index = requests.push(request) - 1;
      return Promise.resolve().then(() => read(request, index)).then(resolve, reject);
    };
    const query = {
      order: (column: string, options: { ascending: boolean }) => { request.order.push([column, options.ascending]); return query; },
      or: (filter: string) => { request.filter = filter; return query; },
      limit: (limit: number) => { request.limit = limit; return query; },
      then,
    };
    return query;
  };
  return { makeQuery, requests };
}
function numericPage(rows: { id: number }[], request: Request, cap = Infinity): Page {
  const cursor = request.filter ? Number(/^id\.gt\."(-?\d+)"$/.exec(request.filter)?.[1]) : -Infinity;
  expect(Number.isNaN(cursor)).toBe(false);
  expect(request.order).toEqual([['id', true]]);
  return { data: rows.filter(row => row.id > cursor).slice(0, Math.min(cap, request.limit)), error: null };
}

it.each([0, 1000, 1201])('reads %i stable rows through an empty terminal page', async length => {
  const rows = Array.from({ length }, (_, id) => ({ id }));
  const api = backend(request => numericPage(rows, request));
  expect(await readAllRows(api.makeQuery, numeric)).toEqual(rows);
  expect(api.requests).toHaveLength(Math.ceil(length / 500) + 1);
  expect(api.requests.every(request => request.limit === 500)).toBe(true);
});

it('continues when the server caps each page below the requested size', async () => {
  const rows = Array.from({ length: 6 }, (_, id) => ({ id }));
  const api = backend(request => numericPage(rows, request, 2));
  expect(await readAllRows(api.makeQuery, numeric)).toEqual(rows);
  expect(api.requests).toHaveLength(4);
});

// Original offset reproduction: deleting id 1 skipped id 3; inserting id 0 repeated id 2 (2 failures).
it.each(['delete', 'insert'] as const)('preserves original rows after a %s before the cursor', async change => {
  const original = Array.from({ length: 6 }, (_, i) => ({ id: i + 1 }));
  const live = [...original];
  const api = backend((request, index) => {
    const page = numericPage(live, request);
    if (index === 0) {
      if (change === 'delete') live.shift();
      else live.unshift({ id: 0 });
    }
    return page;
  });
  expect(await readAllRows(api.makeQuery, numeric, 2)).toEqual(original);
  expect(api.requests.map(request => request.filter)).toEqual([undefined, 'id.gt."2"', 'id.gt."4"', 'id.gt."6"']);
});

it('uses every compound key, including organization ties, in the next-page predicate', async () => {
  const rows = [1, 2, 3].map(n => ({ user_id: uuid(1), role: 'teacher', org_id: uuid(n) }));
  const keys: CursorColumn[] = [...uuidKeys('user_id'), { column: 'role', kind: 'text' }, ...uuidKeys('org_id')];
  const api = backend((request, index) => {
    expect(request.order).toEqual([['user_id', true], ['role', true], ['org_id', true]]);
    return { data: rows.slice(index, index + 1), error: null };
  });
  expect(await readAllRows(api.makeQuery, keys, 1)).toEqual(rows);
  expect(api.requests[1].filter).toBe(`user_id.gt."${uuid(1)}",and(user_id.eq."${uuid(1)}",role.gt."teacher"),and(user_id.eq."${uuid(1)}",role.eq."teacher",org_id.gt."${uuid(1)}")`);
});

it('compares timestamps by instant with microsecond precision and UUID ties', async () => {
  const rows = [
    { starts_at: '2026-10-01T07:00:00.000001+07:00', id: uuid(1) },
    { starts_at: '2026-10-01T00:00:00.000001Z', id: uuid(2) },
    { starts_at: '2026-10-01T00:00:00.000002Z', id: uuid(1) },
  ];
  const api = backend((_, index) => ({ data: rows.slice(index, index + 1), error: null }));
  expect(await readAllRows(api.makeQuery, [{ column: 'starts_at', kind: 'timestamp' }, ...uuidKeys('id')], 1)).toEqual(rows);
  expect(api.requests[1].filter).toContain('starts_at.gt."2026-10-01T07:00:00.000001+07:00"');
});

it('leaves differing text values in database collation order', async () => {
  const rows = [{ source_ref: 'z', id: uuid(1) }, { source_ref: 'ä', id: uuid(1) }, { source_ref: 'a', id: uuid(1) }];
  const api = backend((_, index) => ({ data: index === 0 ? rows : [], error: null }));
  expect(await readAllRows(api.makeQuery, [{ column: 'source_ref', kind: 'text' }, ...uuidKeys('id')])).toEqual(rows);
});

it('escapes cursor text as one literal through the actual SDK URL encoder (mock fetch only)', async () => {
  const value = 'new:"quoted",and(id.gt.0):a.b(c)\\tail';
  const escaped = 'new:\\"quoted\\",and(id.gt.0):a.b(c)\\\\tail';
  const urls: URL[] = [];
  const row = { source_ref: value, person_id: uuid(1), org_id: uuid(2) };
  const client = createClient('https://synthetic.example.test', 'synthetic-publishable-key', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: async input => {
      urls.push(new URL(String(input)));
      return new Response(JSON.stringify(urls.length === 1 ? [row] : []), { status: 200, headers: { 'Content-Type': 'application/json' } });
    } },
  });
  expect(await readAllRows(() => client.from('person_refs').select('*'), [
    { column: 'source_ref', kind: 'text' }, ...uuidKeys('person_id', 'org_id'),
  ])).toEqual([row]);
  expect(urls).toHaveLength(2);
  expect(urls[1].searchParams.get('or')).toBe(`(source_ref.gt."${escaped}",and(source_ref.eq."${escaped}",person_id.gt."${uuid(1)}"),and(source_ref.eq."${escaped}",person_id.eq."${uuid(1)}",org_id.gt."${uuid(2)}"))`);
  expect([...urls[1].searchParams.keys()].sort()).toEqual(['limit', 'or', 'order', 'select']);
  expect(urls[1].searchParams.get('order')).toBe('source_ref.asc,person_id.asc,org_id.asc');
});

it.each(['error', 'throw'] as const)('rejects a later %s without returning partial rows', async failure => {
  const api = backend((_, index) => {
    if (!index) return { data: [{ id: 1 }], error: null };
    if (failure === 'throw') throw new Error('network');
    return { data: null, error: 'denied' };
  });
  await expect(readAllRows(api.makeQuery, numeric)).rejects.toThrow(failure === 'throw' ? 'network' : 'load');
});

it.each([
  { pages: [[{ id: 1 }, { id: 1 }]] }, // Within one page.
  { pages: [[{ id: 1 }], [{ id: 1 }]] }, // Repeated cursor / ignored server predicate.
  { pages: [[{ id: 1 }, { id: 3 }], [{ id: 2 }]] }, // Nonadvancing later page.
  { pages: [[{ id: 2 }, { id: 1 }]] }, // Unsorted first page.
])('rejects duplicate or nonadvancing numeric pages %#', async ({ pages }) => {
  const api = backend((_, index) => ({ data: pages[index] ?? [], error: null }));
  await expect(readAllRows(api.makeQuery, numeric)).rejects.toThrow('load');
});

it('rejects a previously seen text tuple even after different collation keys', async () => {
  const rows = [{ source_ref: 'a', id: uuid(1) }, { source_ref: 'z', id: uuid(2) }, { source_ref: 'a', id: uuid(1) }];
  const api = backend((_, index) => ({ data: rows.slice(index, index + 1), error: null }));
  await expect(readAllRows(api.makeQuery, [{ column: 'source_ref', kind: 'text' }, ...uuidKeys('id')])).rejects.toThrow('load');
});

it.each([
  ['uuid', 'invalid'], ['uuid', null], ['uuid', undefined], ['uuid', 123],
  ['number', '1'], ['number', NaN], ['number', Infinity], ['number', 1.5],
  ['timestamp', '2026-02-30T00:00:00Z'], ['timestamp', '2026-10-01'],
  ['timestamp', '2026-10-01T00:00:00.1234567Z'], ['text', 'a\0b'],
] as const)('rejects malformed %s key %#', async (kind, id) => {
  const api = backend(() => ({ data: [{ id }], error: null }));
  await expect(readAllRows(api.makeQuery, [{ column: 'id', kind }])).rejects.toThrow('load');
});

it.each([
  { rows: [{ starts_at: '2026-10-01T00:00:00.000002Z', id: uuid(1) }, { starts_at: '2026-10-01T00:00:00.000001Z', id: uuid(2) }] },
  { rows: [{ starts_at: '2026-10-01T07:00:00+07:00', id: uuid(1) }, { starts_at: '2026-10-01T00:00:00Z', id: uuid(1) }] },
])('rejects reversed or equivalent timestamp tuples %#', async ({ rows }) => {
  const api = backend((_, index) => ({ data: index === 0 ? rows : [], error: null }));
  await expect(readAllRows(api.makeQuery, [{ column: 'starts_at', kind: 'timestamp' }, ...uuidKeys('id')])).rejects.toThrow('load');
});

it.each([null, {}, [null], [{ id: 1 }, { id: 2 }]].map(data => ({ data })))('rejects malformed or oversized pages %#', async ({ data }) => {
  const api = backend(() => ({ data: data as Row[] | null, error: null }));
  await expect(readAllRows(api.makeQuery, numeric, 1)).rejects.toThrow('load');
});

it.each([0, -1, 1.5, Infinity])('rejects invalid page size %s before requesting data', async size => {
  const api = backend(() => ({ data: [], error: null }));
  await expect(readAllRows(api.makeQuery, numeric, size)).rejects.toThrow('load');
  expect(api.requests).toEqual([]);
});

it.each(([[], [{ column: 'id),or(x', kind: 'uuid' }], [...uuidKeys('id', 'id')]] as CursorColumn[][]).map(keys => ({ keys })))(
  'rejects invalid cursor declarations %# before requesting data', async ({ keys }) => {
    const api = backend(() => ({ data: [], error: null }));
    await expect(readAllRows(api.makeQuery, keys)).rejects.toThrow('load');
    expect(api.requests).toEqual([]);
  },
);

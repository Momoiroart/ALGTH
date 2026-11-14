import { createClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { getSupabaseClient } from '../../lib/backend-client';
import { calendarMonthRange, useCalendarData } from './calendarData';

const queryState = vi.hoisted(() => ({ metadata: undefined as any, meetings: undefined as any, fetching: false }));
const queries = vi.hoisted(() => [] as { queryKey: unknown[]; queryFn: () => Promise<{ sessions: Record<string, string>[] }> }[]);
vi.mock('@tanstack/react-query', () => ({ useQuery: (options: typeof queries[number]) => {
  queries.push(options);
  return { data: options.queryKey[0] === 'calendar-metadata' ? queryState.metadata : queryState.meetings, isPending: false, isFetching: queryState.fetching, isError: false, refetch: vi.fn() };
} }));
vi.mock('react', async importOriginal => ({ ...await importOriginal<typeof import('react')>(), useMemo: (read: () => unknown) => read() }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: vi.fn() }));
const identity = vi.hoisted(() => ({ user: 'synthetic-user', org: 'synthetic-org', roles: ['admin'] }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: identity.user } }, profile: { org_id: identity.org }, roles: identity.roles }) }));
const route = vi.hoisted(() => ({ pathname: '/admin/calendar' }));
vi.mock('react-router', () => ({ useLocation: () => route }));

const uuid = (number: number) => `00000000-0000-4000-8000-${number.toString(16).padStart(12, '0')}`;
describe('calendar query period', () => {
  it('bounds a leap month using Bangkok midnight rather than browser timezone', () => {
    expect(calendarMonthRange('2028-02')).toEqual({from:'2028-01-31T17:00:00.000Z',to:'2028-02-29T17:00:00.000Z'});
  });
  it('keeps the year transition exact', () => {
    expect(calendarMonthRange('2026-12')).toEqual({from:'2026-11-30T17:00:00.000Z',to:'2026-12-31T17:00:00.000Z'});
  });
  it('refuses malformed periods before querying', () => {
    for (const month of ['','2026-13','2026-00','Sep 2026']) expect(()=>calendarMonthRange(month)).toThrow();
  });
});

describe('calendar RPC paging', () => {
  it('uses one complete week window for meetings and teacher context across two months', async () => {
    const requested: { path: string; body: unknown }[] = [];
    const client = createClient('https://synthetic.example.test', 'synthetic-publishable-key', {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: async (input, init) => {
        const path = new URL(String(input)).pathname;
        requested.push({ path, body: JSON.parse(String(init?.body)) });
        return new Response(path.endsWith('get_teaching_calendar_context') ? '{"classes":[]}' : '[]',
          { headers: { 'Content-Type': 'application/json' } });
      } },
    });
    vi.mocked(getSupabaseClient).mockResolvedValue(client);
    identity.roles = ['teacher'];
    try {
      queries.length = 0;
      const result = useCalendarData('2026-10', '2026-10-01');
      expect(result.coverage.from).toBe('2026-09-26T17:00:00.000Z');
      expect(result.coverage.to).toBe('2026-10-03T17:00:00.000Z');
      await queries.find(q => q.queryKey[0] === 'calendar')!.queryFn();
      expect(requested).toEqual(['get_calendar_sessions', 'get_teaching_calendar_context'].map(name => ({
        path: `/rest/v1/rpc/${name}`, body: { p_from: '2026-09-26T17:00:00.000Z', p_to: '2026-10-03T17:00:00.000Z' },
      })));
    } finally { identity.roles = ['admin']; }
  });
  it('reuses a same-week cache key but separates other weeks, months and accounts', () => {
    const cacheKey = (month: string, day?: string) => {
      queries.length = 0;
      useCalendarData(month, day);
      return queries.find(q => q.queryKey[0] === 'calendar')!.queryKey;
    };
    const first = cacheKey('2026-10', '2026-10-01');
    expect(cacheKey('2026-09', '2026-09-30')).toEqual(first);
    expect(cacheKey('2026-10', '2026-10-04')).not.toEqual(first);
    expect(cacheKey('2026-10')).not.toEqual(first);
    identity.user = 'another-synthetic-user';
    try { expect(cacheKey('2026-10', '2026-10-01')).not.toEqual(first); }
    finally { identity.user = 'synthetic-user'; }
    identity.org = 'another-synthetic-org';
    try { expect(cacheKey('2026-10', '2026-10-01')).not.toEqual(first); }
    finally { identity.org = 'synthetic-org'; }
  });
  it.each(['unseen-earlier', 'seen-later'] as const)('reads each meeting once when a meeting moves %s between pages', async change => {
    const meetings: Record<string, string>[] = [1, 2, 3].map(number => ({ id: uuid(number), teacher_id: uuid(10), starts_at: `2026-10-${number}0T00:00:00Z` }));
    const requests: URL[] = [];
    const client = createClient('https://synthetic.example.test', 'synthetic-publishable-key', {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: async (input, init) => {
        const url = new URL(String(input));
        if (!url.pathname.endsWith('/rpc/get_calendar_sessions')) {
          expect(url.pathname).toBe('/rest/v1/profiles');
          return new Response('[]', { headers: { 'Content-Type': 'application/json' } });
        }
        requests.push(url);
        expect(JSON.parse(String(init?.body))).toEqual({ p_from: '2026-09-30T17:00:00.000Z', p_to: '2026-10-31T17:00:00.000Z' });
        const columns = url.searchParams.get('order')!.split(',').map(order => order.split('.')[0]);
        const compare = (left: Record<string, string>, right: Record<string, string>) => {
          for (const column of columns) {
            if (left[column] !== right[column]) return left[column] < right[column] ? -1 : 1;
          }
          return 0;
        };
        const cursor = Object.fromEntries([...url.searchParams.get('or')?.matchAll(/([a-z_]+)\.gt\."([^"]+)"/g) ?? []].map(match => [match[1], match[2]]));
        // A one-row API cap forces the real query through every continuation and the terminal empty page.
        const page = meetings.filter(row => !url.searchParams.has('or') || compare(row, cursor) > 0).sort(compare).slice(0, 1).map(row => ({ ...row }));
        if (requests.length === 1) {
          if (change === 'unseen-earlier') meetings[1].starts_at = '2026-10-05T00:00:00Z';
          else meetings[0].starts_at = '2026-10-25T00:00:00Z';
        }
        return new Response(JSON.stringify(page), { headers: { 'Content-Type': 'application/json' } });
      } },
    });
    vi.mocked(getSupabaseClient).mockResolvedValue(client);
    queries.length = 0;
    useCalendarData('2026-10');
    const data = await queries.find(query => query.queryKey[0] === 'calendar')!.queryFn();
    expect(data.sessions.map(row => row.id)).toEqual([uuid(1), uuid(2), uuid(3)]);
    expect(requests).toHaveLength(4);
    expect(requests.every(url => url.searchParams.get('order') === 'id.asc')).toBe(true);
    expect(requests.map(url => url.searchParams.get('or'))).toEqual([null, ...[1, 2, 3].map(number => `(id.gt."${uuid(number)}")`)]);
  });
});


it('requires completed query coverage matching the requested window before claiming current data', () => {
  queryState.metadata={classes:[],profiles:[],sessions:[]};
  queryState.meetings={classes:[],profiles:[],sessions:[],coverage:calendarMonthRange('2026-10')};
  try {
    expect(useCalendarData('2026-10').dataCurrent).toBe(true);
    expect(useCalendarData('2026-11').dataCurrent).toBe(false);
    queryState.fetching=true;
    expect(useCalendarData('2026-10').dataCurrent).toBe(false);
    queryState.fetching=false;
    queryState.meetings=undefined;
    expect(useCalendarData('2026-10').dataCurrent).toBe(false);
  } finally { queryState.metadata=undefined; queryState.meetings=undefined; queryState.fetching=false; }
});

// Owner 14b: an admin who teaches sees only their own teaching rows on the Teaching calendar, from a separate cache.
it('keeps Office and Teaching calendars apart and scopes Teaching for an admin who teaches', () => {
  const keys = (path: string) => { route.pathname = path; queries.length = 0; useCalendarData('2026-10'); return queries.map(q => q.queryKey); };
  identity.roles = ['admin', 'teacher'];
  queryState.metadata = { classes: [{ id: 'mine', teacher_id: 'synthetic-user' }, { id: 'theirs', teacher_id: 'other' }], profiles: [], user_roles: [], sessions: [] };
  queryState.meetings = { classes: [], profiles: [], coverage: calendarMonthRange('2026-10'),
    sessions: [{ id: 's-mine', class_id: 'mine', teacher_id: 'synthetic-user' }, { id: 's-theirs', class_id: 'theirs', teacher_id: 'other' }] };
  try {
    const office = keys('/admin/calendar'), teaching = keys('/teach/calendar');
    expect(office).not.toEqual(teaching);
    route.pathname = '/teach/calendar';
    const scoped = useCalendarData('2026-10').data!;
    expect(scoped.classes.map(row => row.id)).toEqual(['mine']);
    expect(scoped.sessions.map(row => row.id)).toEqual(['s-mine']);
    route.pathname = '/admin/calendar';
    expect(useCalendarData('2026-10').data!.sessions).toHaveLength(2);
  } finally {
    identity.roles = ['admin']; route.pathname = '/admin/calendar';
    queryState.metadata = undefined; queryState.meetings = undefined;
  }
});

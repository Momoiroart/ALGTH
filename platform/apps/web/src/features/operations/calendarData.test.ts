import { createClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { getSupabaseClient } from '../../lib/backend-client';
import { calendarMonthRange, useCalendarData } from './calendarData';

const queries = vi.hoisted(() => [] as { queryKey: unknown[]; queryFn: () => Promise<{ sessions: Record<string, string>[] }> }[]);
vi.mock('@tanstack/react-query', () => ({ useQuery: (options: typeof queries[number]) => {
  queries.push(options);
  return { data: undefined, isPending: false, isError: false, refetch: vi.fn() };
} }));
vi.mock('react', async importOriginal => ({ ...await importOriginal<typeof import('react')>(), useMemo: (read: () => unknown) => read() }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: vi.fn() }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'synthetic-user' } }, profile: { org_id: 'synthetic-org' }, roles: ['admin'] }) }));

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

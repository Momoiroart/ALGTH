import { createClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { loadOpsData } from './useOps';

const uuid = (number: number) => `00000000-0000-4000-8000-${number.toString(16).padStart(12, '0')}`;
const ref = { source_ref: 'new:synthetic', person_id: uuid(1), org_id: uuid(2) };
type Reply = { data: unknown; code?: string } | Error;
function backend(replies: Reply[]) {
  let reads = 0;
  const client = createClient('https://synthetic.example.test', 'synthetic-publishable-key', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: async input => {
      const url = new URL(String(input));
      const last = replies.at(-1);
      const reply = url.pathname.endsWith('/person_refs') ? replies[reads++] ?? (last instanceof Error ? last : { data: [] }) : { data: [] };
      if (reply instanceof Error) throw reply;
      return new Response(JSON.stringify(reply.code ? { code: reply.code, message: 'Synthetic read failed' } : reply.data), {
        status: reply.code ? 400 : 200, headers: { 'Content-Type': 'application/json' },
      });
    } },
  });
  return { client, reads: () => reads };
}

describe('admin person references', () => {
  it.each(['42P01', 'PGRST205'])('keeps older backends compatible when the initial read reports missing table %s', async code => {
    const api = backend([{ data: null, code }]);
    expect((await loadOpsData(api.client, ['admin'])).person_refs).toEqual([]);
    expect(api.reads()).toBe(1);
  });

  it.each(['42501', '23514', 'PGRST100'])('propagates a backend refusal %s instead of replacing references with an empty list', async code => {
    await expect(loadOpsData(backend([{ data: null, code }]).client, ['admin'])).rejects.toThrow('load');
  });

  it.each(['42P01', 'PGRST205', '42501'])('fails if a later page reports %s after references were already read', async code => {
    const api = backend([{ data: [ref] }, { data: null, code }]);
    await expect(loadOpsData(api.client, ['admin'])).rejects.toThrow('load');
    expect(api.reads()).toBe(2);
  });

  it('propagates a network failure', async () => {
    // Keep every SDK retry offline; advance its backoff without slowing the isolated unit run.
    vi.useFakeTimers();
    try {
      const failure = expect(loadOpsData(backend([new Error('Synthetic network failure')]).client, ['admin'])).rejects.toThrow('load');
      await vi.runAllTimersAsync();
      await failure;
    } finally {
      vi.useRealTimers();
    }
  });

  it('skips the audit log read for non-admins and keeps it for admins', async () => {
    const paths = async (roles: string[]) => {
      const seen: string[] = [];
      const client = createClient('https://synthetic.example.test', 'synthetic-publishable-key', {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { fetch: async input => {
          seen.push(new URL(String(input)).pathname);
          return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
        } },
      });
      const data = await loadOpsData(client, roles);
      return { audit: seen.some(p => p.endsWith('/audit_log')), rows: data.audit_log };
    };
    expect(await paths(['teacher'])).toEqual({ audit: false, rows: [] });
    expect((await paths(['admin'])).audit).toBe(true);
  });

  it.each([
    { name: 'duplicate tuple in one page', pages: [[ref, ref]] },
    { name: 'repeated continuation', pages: [[ref], [ref]] },
    { name: 'nonadvancing continuation', pages: [[{ ...ref, person_id: uuid(3) }], [ref]] },
    { name: 'invalid cursor UUID', pages: [[{ ...ref, person_id: 'invalid' }]] },
    { name: 'null data', pages: [null] },
    { name: 'non-array data', pages: [{}] },
  ])('propagates $name instead of returning an empty reference list', async ({ pages }) => {
    await expect(loadOpsData(backend(pages.map(data => ({ data }))).client, ['admin'])).rejects.toThrow('load');
  });
});

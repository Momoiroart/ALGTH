import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { classDetailsArgs, classDetailsDraft, classInfoLine, createClassOnce, loadClassDetails, loadClassMeetings, loadRoundMeeting, validClassDates, validClassDetails } from './classDetails';
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const headers = { 'Content-Type': 'application/json' };
const clientWith = (fetch: typeof globalThis.fetch) => createClient('https://synthetic.example.test', 'synthetic-key', {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch },
});
const response = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers });
const payload = { id: uuid(1), org_id: uuid(2), name: 'Synthetic class', teacher_id: null };

describe('name-only class creation receipts', () => {
  it('sends a null teacher and keeps the caller-provided identity', async () => {
    const posted: unknown[] = [];
    const result = await createClassOnce(clientWith(async (_url, init) => {
      if (init?.method === 'POST') { posted.push(JSON.parse(String(init.body))); return new Response(null, { status: 201 }); }
      return response([]);
    }), payload);
    expect(result).toEqual({ error: null, uncertain: false }); expect(posted).toEqual([payload]);
  });
  it('finds an already committed class after a lost reply without another insert', async () => {
    let inserts = 0;
    const client = clientWith(async (_url, init) => {
      if (init?.method === 'POST') { inserts++; throw new Error('synthetic lost response'); }
      return response(inserts ? [{ id: payload.id }] : []);
    });
    expect(await createClassOnce(client, payload)).toEqual({ error: null, uncertain: false });
    expect(await createClassOnce(client, payload)).toEqual({ error: null, uncertain: false }); expect(inserts).toBe(1);
  });
  it('leaves an offline result uncertain and never falls through to a new insert', async () => {
    let inserts = 0;
    const result = await createClassOnce(clientWith(async (_url, init) => { if (init?.method === 'POST') inserts++; return response({ code: '', message: 'synthetic offline' }, 400); }), payload);
    expect(result.uncertain).toBe(true); expect(inserts).toBe(0);
  });
  it('distinguishes a code conflict from a receipt for this attempt', async () => {
    const result = await createClassOnce(clientWith(async (_url, init) => init?.method === 'POST' ? response({ code: '23505' }, 409) : response([])), payload);
    expect(result.uncertain).toBe(false); expect(result.error).toMatchObject({ code: '23505' });
  });
});

describe('optional class facts', () => {
  it.each([['', '', true], ['2026-10-04', '', true], ['', '2026-10-04', true], ['2026-10-04', '2026-10-03', false], ['2026-02-29', '', false], ['2028-02-29', '2028-03-01', true]])('validates %s to %s', (start, end, expected) => expect(validClassDates(start, end)).toBe(expected));
  it('clears optional values without fabricating a room, round or colour', () => {
    const draft = classDetailsDraft(); expect(validClassDetails(draft)).toBe(true);
    expect(classDetailsArgs(uuid(1), draft)).toEqual({ p_class: uuid(1), p_revision: 0, p_room: null, p_round: null, p_colour: null });
    expect(validClassDetails({ ...draft, round: '0' })).toBe(false);
    expect(validClassDetails({ ...draft, round: '10000' })).toBe(false);
    expect(validClassDetails({ ...draft, colour: 'red' })).toBe(false);
    expect(classDetailsArgs(uuid(1), { ...draft, round: '7', colour: '#AABBCC' })).toMatchObject({ p_round: 7, p_colour: '#aabbcc' });
  });
  it('constructs the summary only from approved non-contact facts', () => {
    expect(classInfoLine({ code: 'sy1', name: 'Synthetic', branch: 'Samyan', phone: 'excluded', line_url: 'excluded' }, 'Python', '', 'A')).toBe('sy1 · Synthetic · Python · Samyan · A');
  });
  it.each(['42P01', 'PGRST205'])('recognizes an older schema (%s) without claiming details loaded', async code => {
    expect(await loadClassDetails(clientWith(async () => response({ code }, 404)), uuid(1))).toEqual({ available: false, details: null });
  });
  it('fails closed on denied or failed detail reads', async () => {
    await expect(loadClassDetails(clientWith(async () => response({ code: '42501' }, 403)), uuid(1))).rejects.toThrow();
  });
  it('keyset-pages the whole round beyond the first API page and scopes teacher views', async () => {
    const calls: URL[] = [];
    const client = clientWith(async (input, init) => {
      const url = new URL(String(input)); calls.push(url);
      expect(JSON.parse(String(init?.body))).toEqual({ p_class: uuid(1), p_round: 2 });
      return response(url.searchParams.has('or') ? [] : [{ id: uuid(3), starts_at: '2026-10-04T00:00:00Z' }]);
    });
    expect(await loadClassMeetings(client, uuid(1), 2, uuid(9))).toHaveLength(1);
    expect(calls).toHaveLength(2);
    for (const url of calls) {
      expect(url.pathname).toBe('/rest/v1/rpc/class_round_meetings');
      expect(url.searchParams.get('teacher_id')).toBe(`eq.${uuid(9)}`); expect(url.searchParams.get('order')).toBe('id.asc');
    }
  });
  it('makes no history request without an explicit round', async () => {
    let calls = 0;
    expect(await loadClassMeetings(clientWith(async () => { calls++; return response([]); }), uuid(1), null)).toEqual([]);
    expect(calls).toBe(0);
  });
  it('fetches only one selected meeting label without trusting its stored ordinal', async () => {
    let calls = 0;
    const result = await loadRoundMeeting(clientWith(async (input, init) => {
      calls++; const url = new URL(String(input));
      expect(url.pathname).toBe('/rest/v1/rpc/class_round_meetings');
      expect(url.searchParams.get('id')).toBe(`eq.${uuid(3)}`);
      expect(JSON.parse(String(init?.body))).toEqual({ p_class: uuid(1), p_round: 2 });
      return response([{ id: uuid(3), round_meeting_number: 4 }]);
    }), uuid(1), 2, uuid(3));
    expect(result.round_meeting_number).toBe(4); expect(calls).toBe(1);
  });
  it.each([response([], 200), response({ code: '42501' }, 403)])('fails closed for a missing or denied label', async result => {
    await expect(loadRoundMeeting(clientWith(async () => result), uuid(1), 2, uuid(3))).rejects.toThrow();
  });
  it('rejects a failed later page instead of showing a partial round', async () => {
    await expect(loadClassMeetings(clientWith(async input => new URL(String(input)).searchParams.has('or')
      ? response({ code: '42501' }, 403) : response([{ id: uuid(3), starts_at: '2026-10-04T00:00:00Z' }])
    ), uuid(1), 2)).rejects.toThrow();
  });
});

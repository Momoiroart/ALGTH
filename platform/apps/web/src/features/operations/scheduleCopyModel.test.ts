import { createClient } from '@supabase/supabase-js';
import { expect, it } from 'vitest';
import { loadScheduleCopy, loadSessionChangeNotice, scheduleError } from './scheduleCopyModel';
const snapshot = 'a'.repeat(64);
const preview = { text: 'demo1 · Round 2\n1. Mon 05/10/2026 10:00–11:30 · Samyan / SY1', snapshot,
  checked_at: '2026-10-05T03:00:00Z', count: 1, released: false, changed: false };
const response = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
const db = (fetch: typeof globalThis.fetch) => createClient('https://synthetic.example.test', 'synthetic-key', { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch } });
it('uses only the gated RPC, with an explicit round, locale, action and expected snapshot', async () => {
  const client = db(async (input, init) => {
    expect(new URL(String(input)).pathname).toBe('/rest/v1/rpc/class_schedule_copy');
    expect(JSON.parse(String(init?.body))).toEqual({ p_class: 'class', p_round: 2, p_locale: 'en', p_action: 'copy', p_expected: snapshot });
    return response({ ...preview, released: true, excluded: 'synthetic-canary' });
  });
  expect(await loadScheduleCopy(client, 'class', 2, 'en', 'copy', snapshot)).toEqual({ ...preview, released: true });
});
it.each(['disabled', 'denied', 'labels', 'large', 'empty'])('maps the server refusal %s without raw error text', async key => {
  const client = db(async () => response({ message: `schedule_export_${key}`, details: 'synthetic-private-canary' }, 400));
  try { await loadScheduleCopy(client, 'class', 2, 'en', 'preview'); throw new Error('unreachable'); }
  catch (error) { expect(scheduleError(error)).toBe(key); }
});
it('never maps arbitrary server or transport text into UI', () => {
  expect(scheduleError({ message: 'synthetic private canary' })).toBe('failed'); expect(scheduleError(null)).toBe('failed');
  expect(scheduleError({ code: '42501', message: 'private' })).toBe('denied');
});
it.each([{ count: 501 }, { count: 0 }, { text: '' }, { snapshot: 'bad' }, { checked_at: 'invalid' }, { released: true }, { changed: true }, { text: 'a'.repeat(150001) }])('rejects incomplete or impossible preview response %j', async change => {
  await expect(loadScheduleCopy(db(async () => response({ ...preview, ...change })), 'class', 2, 'en', 'preview')).rejects.toThrow('schedule_export_failed');
});
it.each([{ released: false, changed: false }, { released: true, changed: true }, { released: true, changed: false, snapshot: 'b'.repeat(64) }])('rejects unaudited or unseen release response %j', async change => {
  await expect(loadScheduleCopy(db(async () => response({ ...preview, ...change })), 'class', 2, 'en', 'copy', snapshot)).rejects.toThrow('schedule_export_failed');
});
it('accepts a changed preview only as unreleased', async () => {
  const changed = { ...preview, snapshot: 'b'.repeat(64), changed: true };
  expect(await loadScheduleCopy(db(async () => response(changed)), 'class', 2, 'th', 'select', snapshot)).toEqual(changed);
});

it('uses only the session_change_notice RPC with session, locale, action and expected snapshot', async () => {
  const noticePreview = { text: 'demo1 · Round 2\nMeeting 1 moved\nFrom: Sun 15/11/2026 10:00–11:30 · Samyan / SY1\nTo: Mon 16/11/2026 10:00–11:30 · Samyan / SY1', snapshot,
    checked_at: '2026-10-05T03:00:00Z', count: 1, released: false, changed: false };
  const client = db(async (input, init) => {
    expect(new URL(String(input)).pathname).toBe('/rest/v1/rpc/session_change_notice');
    expect(JSON.parse(String(init?.body))).toEqual({ p_session: 'session-123', p_locale: 'en', p_action: 'copy', p_expected: snapshot });
    return response({ ...noticePreview, released: true });
  });
  expect(await loadSessionChangeNotice(client, 'session-123', 'en', 'copy', snapshot)).toEqual({ ...noticePreview, released: true });
});

it.each(['disabled', 'denied', 'labels', 'empty'])('maps notice server refusal %s without raw error text', async key => {
  const client = db(async () => response({ message: `schedule_export_${key}`, details: 'synthetic-private-canary' }, 400));
  try { await loadSessionChangeNotice(client, 'session-123', 'en', 'preview'); throw new Error('unreachable'); }
  catch (error) { expect(scheduleError(error)).toBe(key); }
});


import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { readBookingClassTeacher, saveBookingClassTeacher } from './bookingClassTeacherModel';
const response = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
const clientWith = (fetch: typeof globalThis.fetch) => createClient('https://synthetic.example.test', 'synthetic-key', {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch },
});
describe('booking class teacher guarded write', () => {
  it('only assigns a still-unassigned class within the same org, without touching sessions', async () => {
    let calls = 0;
    const db = clientWith(async (input, init) => {
      calls++; const url = new URL(String(input));
      expect(url.pathname).toBe('/rest/v1/classes'); expect(init?.method).toBe('PATCH');
      expect(Object.fromEntries(url.searchParams)).toEqual({ org_id: 'eq.org', id: 'eq.class', teacher_id: 'is.null', select: 'id,teacher_id' });
      expect(JSON.parse(String(init?.body))).toEqual({ teacher_id: 'teacher' });
      return response([{ id: 'class', teacher_id: 'teacher' }]);
    });
    expect(await saveBookingClassTeacher(db, 'org', 'class', 'teacher')).toEqual({ teacherId: 'teacher', saved: true });
    expect(calls).toBe(1);
  });
  it.each(['22023', '42501', '55P03', '40001', '40P01', '23503', '23514', '55000'])('preserves definite refusal %s without retry or recovery read', async code => {
    let calls = 0; const db = clientWith(async () => { calls++; return response({ code, message: 'Synthetic refusal' }, 400); });
    await expect(saveBookingClassTeacher(db, 'org', 'class', 'teacher')).rejects.toMatchObject({ code }); expect(calls).toBe(1);
  });
  it.each(['teacher', 'another', null])('recovers a lost reply by reading the current assignment (%s)', async current => {
    const methods: string[] = []; const db = clientWith(async (input, init) => {
      methods.push(init?.method ?? 'GET');
      if (init?.method === 'PATCH') throw new Error('synthetic lost reply');
      expect(new URL(String(input)).searchParams.get('teacher_id')).toBeNull();
      return response({ id: 'class', teacher_id: current });
    });
    expect(await saveBookingClassTeacher(db, 'org', 'class', 'teacher')).toEqual({ teacherId: current, saved: current === 'teacher' });
    expect(methods).toEqual(['PATCH', 'GET']);
  });
  it('does not overwrite a concurrent class teacher', async () => {
    const methods: string[] = []; const db = clientWith(async (_input, init) => { methods.push(init?.method ?? 'GET');
      return response(init?.method === 'PATCH' ? [] : { id: 'class', teacher_id: 'other' }); });
    expect(await saveBookingClassTeacher(db, 'org', 'class', 'teacher')).toEqual({ teacherId: 'other', saved: false });
    expect(methods).toEqual(['PATCH', 'GET']);
  });
  it.each([{}, { id: 'wrong', teacher_id: 'teacher' }, { id: 'class' }, { id: 'class', teacher_id: 1 }])('refuses malformed recovery data', async value => {
    await expect(readBookingClassTeacher(clientWith(async () => response(value)), 'org', 'class', 'teacher')).rejects.toEqual({ code: 'assignment_unknown' });
  });
  it('keeps failed recovery uncertain and permits only a separate read retry', async () => {
    let calls = 0; const db = clientWith(async () => { calls++; throw new Error('synthetic offline'); });
    await expect(saveBookingClassTeacher(db, 'org', 'class', 'teacher')).rejects.toEqual({ code: 'assignment_unknown' });
    expect(calls).toBe(2);
    await expect(readBookingClassTeacher(db, 'org', 'class', 'teacher')).rejects.toEqual({ code: 'assignment_unknown' }); expect(calls).toBe(3);
  });
});

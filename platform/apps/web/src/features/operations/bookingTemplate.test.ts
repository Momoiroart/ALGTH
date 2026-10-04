import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { loadLatestPayTemplate } from './coursePayDefaults';
const clientWith = (fetch: typeof globalThis.fetch) => createClient('https://synthetic.example.test', 'synthetic-key', {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch },
});
const response = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
describe('month-independent pay template read', () => {
  it('requests only the latest scheduled weekly non-extra for the selected class', async () => {
    const row = { id: 'synthetic-weekly', pay_kind: 'CUD', course_levels: [] };
    const result = await loadLatestPayTemplate(clientWith(async input => {
      const url = new URL(String(input));
      expect(url.pathname).toBe('/rest/v1/sessions');
      expect(Object.fromEntries(url.searchParams)).toEqual({ select: 'id,pay_kind,course_levels', class_id: 'eq.synthetic-class',
        kind: 'eq.weekly', status: 'eq.scheduled', unscheduled: 'eq.false', order: 'starts_at.desc,id.desc', limit: '1' });
      return response([row]);
    }), 'synthetic-class');
    expect(result).toEqual(row);
  });
  it('distinguishes an empty eligible history from a denied read', async () => {
    expect(await loadLatestPayTemplate(clientWith(async () => response([])), 'synthetic-class')).toBeNull();
    await expect(loadLatestPayTemplate(clientWith(async () => response({ code: '42501' }, 403)), 'synthetic-class')).rejects.toThrow();
  });
});

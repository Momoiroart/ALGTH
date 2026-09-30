import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { selectProfile } from './AuthProvider';

// Relief's 08:05 review, P2 #2: a web build that reaches a database without migration 20260930050000 (the demo stack
// before W4, or a web deploy before the migration push) must still sign everyone in. Synthetic values only.
const profile = { id: 'synthetic-user', org_id: 'synthetic-org', display_name: 'Test Teacher 1', locale: 'en', status: 'active' };

/** A fake client whose profile select answers by the columns it names; `withFlag` is the answer when the flag is named. */
function profileClient(withFlag: { data: unknown; error: unknown }, withoutFlag: { data: unknown; error: unknown } = { data: profile, error: null }) {
  const selects: string[] = [];
  const client = {
    from: vi.fn((table: string) => ({
      select: (columns: string) => {
        selects.push(`${table}:${columns}`);
        return { eq: () => ({ maybeSingle: async () => columns.includes('must_change_password') ? withFlag : withoutFlag }) };
      },
    })),
  } as unknown as SupabaseClient;
  return { client, selects };
}

describe('the profile select before and after migration 20260930050000', () => {
  it('reads the flag when the column exists, with one select', async () => {
    const fake = profileClient({ data: { ...profile, must_change_password: true }, error: null });
    await expect(selectProfile(fake.client, 'synthetic-user')).resolves.toEqual({ data: { ...profile, must_change_password: true }, error: null });
    expect(fake.selects).toEqual(['profiles:id,org_id,display_name,locale,status,must_change_password']);
  });
  for (const code of ['42703', 'PGRST204']) {
    it(`reads the profile again without the column on ${code}, and nobody is flagged`, async () => {
      const fake = profileClient({ data: null, error: { code, message: 'column profiles.must_change_password does not exist' } });
      await expect(selectProfile(fake.client, 'synthetic-user')).resolves.toEqual({ data: { ...profile, must_change_password: false }, error: null });
      expect(fake.selects).toEqual(['profiles:id,org_id,display_name,locale,status,must_change_password', 'profiles:id,org_id,display_name,locale,status']);
    });
  }
  it('keeps "no profile" (RLS hides a paused account) as it is after the second select', async () => {
    const fake = profileClient({ data: null, error: { code: '42703', message: 'synthetic' } }, { data: null, error: null });
    await expect(selectProfile(fake.client, 'synthetic-user')).resolves.toEqual({ data: null, error: null });
  });
  it('returns any other error as it is, with no second select, so the page still shows its connection error', async () => {
    const other = { code: '08006', message: 'synthetic' };
    let fake = profileClient({ data: null, error: other });
    await expect(selectProfile(fake.client, 'synthetic-user')).resolves.toEqual({ data: null, error: other });
    expect(fake.selects).toHaveLength(1);
    // A failed second select is an error too.
    const second = { code: '500', message: 'synthetic' };
    fake = profileClient({ data: null, error: { code: '42703', message: 'synthetic' } }, { data: null, error: second });
    await expect(selectProfile(fake.client, 'synthetic-user')).resolves.toEqual({ data: null, error: second });
  });
});

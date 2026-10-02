import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { heldWhileSaving, orderedRoles, selectProfile, signInFailure, signOutOutcome, type Role } from './AuthProvider';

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
    await expect(selectProfile(fake.client, 'synthetic-user')).resolves.toEqual({ data: { ...profile, must_change_password: true }, error: null, flagColumn: true });
    expect(fake.selects).toEqual(['profiles:id,org_id,display_name,locale,status,must_change_password']);
  });
  for (const code of ['42703', 'PGRST204']) {
    it(`reads the profile again without the column on ${code}, nobody is flagged, and no password change is offered`, async () => {
      // Review of 31f699e: change-own-password needs the same migration, so every Save there would only say "not
      // confirmed" (flagColumn false: the top-bar link is hidden and the page returns to the staff space).
      const fake = profileClient({ data: null, error: { code, message: 'column profiles.must_change_password does not exist' } });
      await expect(selectProfile(fake.client, 'synthetic-user')).resolves.toEqual({ data: { ...profile, must_change_password: false }, error: null, flagColumn: false });
      expect(fake.selects).toEqual(['profiles:id,org_id,display_name,locale,status,must_change_password', 'profiles:id,org_id,display_name,locale,status']);
    });
  }
  it('keeps "no profile" (RLS hides a paused account) as it is after the second select', async () => {
    const fake = profileClient({ data: null, error: { code: '42703', message: 'synthetic' } }, { data: null, error: null });
    await expect(selectProfile(fake.client, 'synthetic-user')).resolves.toEqual({ data: null, error: null, flagColumn: false });
  });
  it('returns any other error as it is, with no second select, so the page still shows its connection error', async () => {
    const other = { code: '08006', message: 'synthetic' };
    let fake = profileClient({ data: null, error: other });
    await expect(selectProfile(fake.client, 'synthetic-user')).resolves.toEqual({ data: null, error: other, flagColumn: true });
    expect(fake.selects).toHaveLength(1);
    // A failed second select is an error too.
    const second = { code: '500', message: 'synthetic' };
    fake = profileClient({ data: null, error: { code: '42703', message: 'synthetic' } }, { data: null, error: second });
    await expect(selectProfile(fake.client, 'synthetic-user')).resolves.toEqual({ data: null, error: second, flagColumn: false });
  });
});

describe('links while a staff password change is on its way (review of 31f699e)', () => {
  it('are aria-disabled and a press does nothing; nothing is added while not saving', () => {
    expect(heldWhileSaving(false)).toEqual({});
    expect(heldWhileSaving(undefined)).toEqual({});
    const held = heldWhileSaving(true);
    expect(held['aria-disabled']).toBe(true);
    const event = { preventDefault: vi.fn() };
    held.onClick?.(event);
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
  });
});

describe('the order of a person\'s roles: the first is the home after sign-in (Relief 2 Oct 01:00 P3 #3)', () => {
  it('is admin, teacher, parent, student whatever order user_roles returns, without duplicates', () => {
    expect(orderedRoles(['teacher', 'admin'])).toEqual(['admin', 'teacher']);
    expect(orderedRoles(['admin', 'teacher'])).toEqual(['admin', 'teacher']);
    expect(orderedRoles(['student', 'parent', 'teacher', 'admin', 'teacher'] as Role[])).toEqual(['admin', 'teacher', 'parent', 'student']);
    expect(orderedRoles(['student'])).toEqual(['student']);
    expect(orderedRoles([])).toEqual([]);
  });
});

describe('what a Sign out did (Relief 2 Oct 01:00 P3 #2)', () => {
  it('a request that went through signs out; a failed one signs out with the offline notice unless this device still holds the session', () => {
    expect(signOutOutcome(false, false)).toBe('signedOut');
    expect(signOutOutcome(false, true), 'success is success').toBe('signedOut');
    expect(signOutOutcome(true, false), 'auth-js already cleared this device').toBe('signedOutOffline');
    expect(signOutOutcome(true, true), 'nothing changed here: try again').toBe('retry');
  });
});

describe('why a sign-in failed (Relief 2 Oct 03:38: a network failure read as a wrong password)', () => {
  it('too many tries is busy; the server’s other 4xx answers are about the account or password', () => {
    expect(signInFailure(429)).toBe('busy');
    for (const status of [400, 401, 403, 404, 422, 499]) expect(signInFailure(status), String(status)).toBe('invalid');
  });
  it('no answer (auth-js status 0), a 5xx or no status is the connection or the server, never the person’s typing', () => {
    for (const status of [0, 500, 502, 503, 504, 599, 399, undefined]) expect(signInFailure(status), String(status)).toBe('network');
  });
});

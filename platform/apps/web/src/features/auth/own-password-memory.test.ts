import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  OWN_PASSWORD_MEMORY_MS, forgetOwnPasswordMemory, forgetReloadMarker, readReloadMarker, readUnconfirmed, rememberUnconfirmed,
} from './own-password-memory';

// C4 (K20), review of 31f699e: the unconfirmed form (both passwords) lives in memory for at most 55 minutes and goes at
// sign-out or with another person's session; after a reload only a marker (ID, time, mode) is left. Synthetic values.
const form = { current: 'SYNTHCARD234', password: 'garden-river-lamp' };
const mine = { userId: 'synthetic-teacher-a', form };

function fakeStorage() {
  const items = new Map<string, string>();
  return { items, sessionStorage: { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => { items.set(key, value); }, removeItem: (key: string) => { items.delete(key); } } };
}

describe('the staff page memory of an unconfirmed change', () => {
  let storage: ReturnType<typeof fakeStorage>;
  beforeEach(() => { storage = fakeStorage(); vi.stubGlobal('window', { sessionStorage: storage.sessionStorage }); });
  afterEach(() => { rememberUnconfirmed(null, false); vi.unstubAllGlobals(); });

  it('keeps the form in memory only, and a marker with the ID, the time and the mode (never a password)', () => {
    rememberUnconfirmed(mine, true, 1000);
    expect(readUnconfirmed(1000)).toEqual(mine);
    expect(readReloadMarker(1000)).toEqual({ userId: mine.userId, forced: true });
    const stored = [...storage.items.values()].join(' ');
    expect(stored).not.toContain(form.current);
    expect(stored).not.toContain(form.password);
    rememberUnconfirmed(mine, false, 1000);
    expect(readReloadMarker(1000)).toEqual({ userId: mine.userId, forced: false });
  });
  it('drops both after 55 minutes, before the server closes a lost change after its hour (Relief\'s 09:18 P2 (a))', () => {
    rememberUnconfirmed(mine, true, 1000);
    expect(readUnconfirmed(1000 + OWN_PASSWORD_MEMORY_MS - 1)).toEqual(mine);
    expect(readReloadMarker(1000 + OWN_PASSWORD_MEMORY_MS - 1)?.userId).toBe(mine.userId);
    expect(readReloadMarker(1000 + OWN_PASSWORD_MEMORY_MS)).toBeNull();
    expect(readUnconfirmed(1000 + OWN_PASSWORD_MEMORY_MS)).toBeNull();
    expect(readUnconfirmed(1000), 'an expired form is gone, not only hidden').toBeNull();
    expect(OWN_PASSWORD_MEMORY_MS).toBe(55 * 60_000);
    expect(OWN_PASSWORD_MEMORY_MS, 'under the server\'s hour, with room for a Save\'s own steps (5 x 20 s)').toBeLessThanOrEqual(3600_000 - 5 * 20_000);
  });
  it('forgets both at sign-out and when another person signs in; keeps them for the same person (a reload, a new sign-in)', () => {
    const now = Date.now();
    rememberUnconfirmed(mine, true, now);
    forgetOwnPasswordMemory(mine.userId);
    expect(readUnconfirmed(now)).toEqual(mine);
    expect(readReloadMarker(now)?.userId).toBe(mine.userId);
    forgetOwnPasswordMemory('synthetic-teacher-b');
    expect([readUnconfirmed(now), readReloadMarker(now)]).toEqual([null, null]);
    rememberUnconfirmed(mine, true, now);
    forgetOwnPasswordMemory(null);
    expect([readUnconfirmed(now), readReloadMarker(now)]).toEqual([null, null]);
  });
  it('a known outcome forgets both; the marker can go alone (a reload that showed its success)', () => {
    rememberUnconfirmed(mine, true, 1000);
    forgetReloadMarker();
    expect([readUnconfirmed(1000), readReloadMarker(1000)]).toEqual([mine, null]);
    rememberUnconfirmed(null, true, 1000);
    expect(readUnconfirmed(1000)).toBeNull();
    expect(storage.items.size).toBe(0);
  });
  it('reads a malformed or foreign marker as none', () => {
    for (const value of ['not json', '{"userId":42,"at":1000}', '{"userId":"","at":1000}', '{"userId":"u","at":"1000"}', 'null']) {
      storage.items.set('c4.staffPasswordUnconfirmed', value);
      expect(readReloadMarker(1000), value).toBeNull();
    }
  });
  it('works in memory when storage is missing or throws', () => {
    vi.stubGlobal('window', { get sessionStorage(): Storage { throw new Error('blocked'); } });
    rememberUnconfirmed(mine, true, 1000);
    expect(readUnconfirmed(1000)).toEqual(mine);
    expect(readReloadMarker(1000)).toBeNull();
    forgetOwnPasswordMemory(null);
    expect(readUnconfirmed(1000)).toBeNull();
  });
});

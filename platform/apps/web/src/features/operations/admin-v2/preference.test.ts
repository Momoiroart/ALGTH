import { describe, expect, it } from 'vitest';
import { readPreference, writePreference } from './preference';

describe('admin workspace opt-in', () => {
  it('defaults off and isolates each account on the same browser', () => {
    const values = new Map<string, string>();
    const store = { getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); } };
    expect(readPreference(store, 'admin-a')).toBe(false);
    writePreference(store, 'admin-a', true);
    expect(readPreference(store, 'admin-a')).toBe(true);
    expect(readPreference(store, 'admin-b')).toBe(false);
    expect(readPreference(store)).toBe(false);
    writePreference(store, 'admin-a', false);
    expect(readPreference(store, 'admin-a')).toBe(false);
  });
  it('fails closed for invalid values and blocked browser storage', () => {
    expect(readPreference({ getItem: () => 'true' }, 'admin-a')).toBe(false);
    expect(readPreference({ getItem: () => { throw Error('blocked'); } }, 'admin-a')).toBe(false);
    expect(() => writePreference({ setItem: () => { throw Error('blocked'); } }, 'admin-a', false)).not.toThrow();
  });
});

import { describe, expect, it } from 'vitest';
import { preferenceKey, readPreference, writePreference } from './preference';

describe('admin workspace choice (Y3: new look by default)', () => {
  it('defaults on and isolates each account on the same browser', () => {
    const values = new Map<string, string>();
    const store = { getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); } };
    expect(readPreference(store, 'admin-a')).toBe(true);
    writePreference(store, 'admin-a', false);
    expect(readPreference(store, 'admin-a')).toBe(false);
    expect(readPreference(store, 'admin-b')).toBe(true);
    expect(readPreference(store)).toBe(false);
    writePreference(store, 'admin-a', true);
    expect(readPreference(store, 'admin-a')).toBe(true);
  });
  it('resets every earlier v2 choice once', () => {
    const values = new Map([['algorithmics:admin-workspace:v2:admin-a', 'off']]);
    expect(readPreference({ getItem: key => values.get(key) ?? null }, 'admin-a')).toBe(true);
    expect(preferenceKey('admin-a')).toBe('algorithmics:admin-workspace:v3:admin-a');
  });
  it('only an explicit off keeps the old look; blocked storage shows the new look', () => {
    expect(readPreference({ getItem: () => 'true' }, 'admin-a')).toBe(true);
    expect(readPreference({ getItem: () => 'off' }, 'admin-a')).toBe(false);
    expect(readPreference({ getItem: () => { throw Error('blocked'); } }, 'admin-a')).toBe(true);
    expect(() => writePreference({ setItem: () => { throw Error('blocked'); } }, 'admin-a', false)).not.toThrow();
  });
});

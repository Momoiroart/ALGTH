import { afterEach, expect, it, vi } from 'vitest';
import { pageLook } from './pageLook';

afterEach(() => vi.unstubAllGlobals());

function browser(saved: string | null = null) {
  const state = new Map<string, string>(saved === null ? [] : [['look', saved]]);
  const location = { search: '' };
  vi.stubGlobal('location', location);
  vi.stubGlobal('sessionStorage', { getItem: (key: string) => state.get(key) ?? null, setItem: (key: string, value: string) => state.set(key, value) });
  return location;
}

it('uses cel for fresh, invalid and server-side preferences', () => {
  vi.stubGlobal('location', undefined);
  expect(pageLook()).toBe('cel');
  browser(); expect(pageLook()).toBe('cel');
  browser('unknown').search = '?look=unknown'; expect(pageLook()).toBe('cel');
});

it('retains explicit comparisons across navigation and lets the query override them', () => {
  const location = browser('classic');
  expect(pageLook()).toBe('classic');
  location.search = '?look=cel'; expect(pageLook()).toBe('cel');
  location.search = ''; expect(pageLook()).toBe('cel');
  location.search = '?look=classic'; expect(pageLook()).toBe('classic');
  location.search = ''; expect(pageLook()).toBe('classic');
});

it('works when browser storage is blocked', () => {
  const location = browser();
  vi.stubGlobal('sessionStorage', { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } });
  expect(pageLook()).toBe('cel');
  location.search = '?look=classic'; expect(pageLook()).toBe('classic');
  location.search = '?look=cel'; expect(pageLook()).toBe('cel');
});

import { afterEach, describe, expect, it, vi } from 'vitest';

type Env = { stored?: Record<string, string>; reduce?: boolean; blocked?: boolean };
function setup({ stored = {}, reduce = false, blocked = false }: Env = {}) {
  const store = new Map(Object.entries(stored));
  const fail = () => { throw new Error('Synthetic storage blocked'); };
  const listeners: Record<string, (() => void)[]> = {};
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => blocked ? fail() : store.get(key) ?? null,
    setItem: (key: string, value: string) => blocked ? fail() : void store.set(key, value),
    removeItem: (key: string) => blocked ? fail() : void store.delete(key),
  });
  vi.stubGlobal('window', {
    matchMedia: () => ({ matches: reduce, addEventListener: () => {}, removeEventListener: () => {} }),
    addEventListener: (type: string, fn: () => void) => { (listeners[type] ??= []).push(fn); },
    removeEventListener: () => {},
    setTimeout: (fn: () => void) => { fn(); return 0; },
  });
  // A real browser has computed styles (course-sdk's isCalm treats a page without them as calm).
  vi.stubGlobal('getComputedStyle', () => ({}));
  const dataset: Record<string, string> = {};
  vi.stubGlobal('document', { documentElement: { dataset }, addEventListener: (type: string, fn: () => void) => { (listeners[`document:${type}`] ??= []).push(fn); } });
  return { store, dataset, listeners };
}
async function load() { vi.resetModules(); return import('./devicePrefs'); }
afterEach(() => vi.unstubAllGlobals());

describe('device preferences', () => {
  it('starts with sound on, lite off and full motion', async () => {
    const env = setup();
    const prefs = await load();
    // Student v2 P0 adds the new-look fields; their defaults leave the old look exactly as it was.
    expect(prefs.getDevicePrefs()).toEqual({ sound: true, typingSound: true, lite: false, reducedMotion: false, look: false, motion: true, readAloud: false, graphics: 'auto', autoLite: false, osReducedMotion: false });
    expect(env.dataset).toEqual({ motion: 'full' });
  });

  it('remembers a choice on this device and marks lite mode as calm', async () => {
    const env = setup();
    const prefs = await load();
    prefs.setDevicePref('sound', false);
    prefs.setDevicePref('typingSound', false);
    prefs.setDevicePref('lite', true);
    expect([...env.store]).toEqual([['algth.sound', '0'], ['algth.typingSound', '0'], ['algth.lite', '1']]);
    expect(env.dataset).toEqual({ motion: 'calm', lite: '' });
    const again = await load();
    expect(again.getDevicePrefs()).toMatchObject({ sound: false, typingSound: false, lite: true });
  });

  it('is calm when the device asks for reduced motion, with lite mode off', async () => {
    const env = setup({ reduce: true });
    const prefs = await load();
    expect(prefs.calm()).toBe(true);
    expect(env.dataset).toEqual({ motion: 'calm', reduced: '' });
  });

  it('marks reduced motion apart from Lite, so Lite alone can keep the flat Luau world moving (24 Oct 11:36)', async () => {
    const env = setup({ stored: { 'algth.lite': '1' } });
    await load();
    expect(env.dataset).toEqual({ motion: 'calm', lite: '' });
    setup({ reduce: true, stored: { 'algth.lite': '1' } });
    const again = await load();
    expect(again.getDevicePrefs().reducedMotion).toBe(true);
    expect(document.documentElement.dataset).toEqual({ motion: 'calm', lite: '', reduced: '' });
  });

  it('keeps defaults and in-page choices when storage is blocked', async () => {
    const env = setup({ blocked: true });
    const prefs = await load();
    expect(prefs.getDevicePrefs()).toMatchObject({ sound: true, lite: false });
    prefs.setDevicePref('lite', true);
    expect(prefs.getDevicePrefs().lite).toBe(true);
    expect(env.dataset.motion).toBe('calm');
  });
});

describe('the new look (Student v2 P0)', () => {
  it('is off by default and marks the page only when turned on, on this device', async () => {
    const env = setup();
    const prefs = await load();
    prefs.setDevicePref('look', true);
    expect(env.dataset).toEqual({ motion: 'full', look: 'v2' });
    expect(env.store.get('algth.look')).toBe('1');
    prefs.setDevicePref('look', false);
    expect(env.dataset).toEqual({ motion: 'full' });
  });

  it('old look: Motion off and Auto change nothing, and the Lite switch applies at once', async () => {
    const env = setup({ stored: { 'algth.motion': '0' } });
    const prefs = await load();
    expect(prefs.calm()).toBe(false);
    prefs.screenChange(true);
    expect(prefs.getDevicePrefs().lite).toBe(false);
    prefs.setDevicePref('lite', true);
    expect(env.dataset).toEqual({ motion: 'calm', lite: '' });
  });

  it('new look: Motion off is calm, and reduced motion keeps it calm whatever Motion says', async () => {
    const env = setup({ stored: { 'algth.look': '1', 'algth.motion': '0' } });
    const prefs = await load();
    expect(prefs.getDevicePrefs()).toMatchObject({ reducedMotion: true, osReducedMotion: false, lite: false });
    expect(env.dataset).toMatchObject({ motion: 'calm', reduced: '' });
    prefs.setDevicePref('motion', true);
    expect(env.dataset.motion).toBe('full');
    expect(env.dataset.reduced).toBeUndefined();
    setup({ reduce: true, stored: { 'algth.look': '1' } });
    expect((await load()).calm()).toBe(true);
  });

  it('new look: a Graphics choice waits for the next screen change; Auto turns Lite only after a slow measure', async () => {
    const env = setup({ stored: { 'algth.look': '1' } });
    const prefs = await load();
    prefs.setGraphics('lite');
    expect(env.store.get('algth.lite')).toBe('1');
    expect(prefs.getDevicePrefs()).toMatchObject({ graphics: 'lite', lite: false });
    prefs.screenChange(false);
    expect(env.dataset.lite).toBe('');
    prefs.setGraphics('auto');
    expect(env.store.has('algth.lite')).toBe(false);
    prefs.screenChange(false);
    expect(prefs.getDevicePrefs().lite).toBe(false);
    prefs.screenChange(true);
    expect(prefs.getDevicePrefs()).toMatchObject({ lite: true, autoLite: true });
    // Full overrides Auto's measure.
    prefs.setGraphics('full');
    prefs.screenChange(true);
    expect(prefs.getDevicePrefs().lite).toBe(false);
  });

  it("reads today's stored Lite values as Lite and Full", async () => {
    setup({ stored: { 'algth.lite': '1' } });
    expect((await load()).getDevicePrefs()).toMatchObject({ graphics: 'lite', lite: true });
    setup({ stored: { 'algth.lite': '0' } });
    expect((await load()).getDevicePrefs()).toMatchObject({ graphics: 'full', lite: false });
  });
});

describe('motion and sound', () => {
  it('never loads GSAP on a calm device', async () => {
    setup({ stored: { 'algth.lite': '1' } });
    vi.resetModules();
    const { loadMotion } = await import('./motion');
    expect(await loadMotion()).toBeNull();
  });

  it('loads GSAP when motion is allowed', async () => {
    setup();
    vi.resetModules();
    const { loadMotion } = await import('./motion');
    expect(typeof (await loadMotion())?.to).toBe('function');
  });

});

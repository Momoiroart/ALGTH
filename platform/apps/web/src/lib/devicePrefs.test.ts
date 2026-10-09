import { afterEach, describe, expect, it, vi } from 'vitest';

type Env = { stored?: Record<string, string>; reduce?: boolean; blocked?: boolean };
function setup({ stored = {}, reduce = false, blocked = false }: Env = {}) {
  const store = new Map(Object.entries(stored));
  const fail = () => { throw new Error('Synthetic storage blocked'); };
  const listeners: Record<string, (() => void)[]> = {};
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => blocked ? fail() : store.get(key) ?? null,
    setItem: (key: string, value: string) => blocked ? fail() : void store.set(key, value),
  });
  vi.stubGlobal('window', {
    matchMedia: () => ({ matches: reduce, addEventListener: () => {}, removeEventListener: () => {} }),
    addEventListener: (type: string, fn: () => void) => { (listeners[type] ??= []).push(fn); },
    removeEventListener: () => {},
  });
  const dataset: Record<string, string> = {};
  vi.stubGlobal('document', { documentElement: { dataset } });
  return { store, dataset, listeners };
}
async function load() { vi.resetModules(); return import('./devicePrefs'); }
afterEach(() => vi.unstubAllGlobals());

describe('device preferences', () => {
  it('starts with sound on, lite off and full motion', async () => {
    const env = setup();
    const prefs = await load();
    expect(prefs.getDevicePrefs()).toEqual({ sound: true, lite: false, reducedMotion: false });
    expect(env.dataset).toEqual({ motion: 'full' });
  });

  it('remembers a choice on this device and marks lite mode as calm', async () => {
    const env = setup();
    const prefs = await load();
    prefs.setDevicePref('sound', false);
    prefs.setDevicePref('lite', true);
    expect([...env.store]).toEqual([['algth.sound', '0'], ['algth.lite', '1']]);
    expect(env.dataset).toEqual({ motion: 'calm', lite: '' });
    const again = await load();
    expect(again.getDevicePrefs()).toMatchObject({ sound: false, lite: true });
  });

  it('is calm when the device asks for reduced motion, with lite mode off', async () => {
    const env = setup({ reduce: true });
    const prefs = await load();
    expect(prefs.calm()).toBe(true);
    expect(env.dataset).toEqual({ motion: 'calm' });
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

  it('stays silent before the first tap or key and when muted, then plays', async () => {
    const env = setup();
    const tones: number[] = [];
    const param = { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} };
    class FakeContext {
      state = 'running'; currentTime = 0; destination = {};
      createOscillator() { const o = { type: '', frequency: { set value(v: number) { tones.push(v); } }, connect: (n: unknown) => n, start() {}, stop() {} }; return o; }
      createGain() { return { gain: param, connect: (n: unknown) => n }; }
    }
    (globalThis.window as unknown as Record<string, unknown>).AudioContext = FakeContext;
    vi.resetModules();
    const prefs = await import('./devicePrefs');
    const { playCue } = await import('./sound');
    expect(playCue('right')).toBe(false);
    env.listeners.pointerdown.forEach(fn => fn());
    prefs.setDevicePref('sound', false);
    expect(playCue('right')).toBe(false);
    prefs.setDevicePref('sound', true);
    expect(playCue('point')).toBe(true);
    expect(tones).toEqual([523, 659, 784]);
  });
});

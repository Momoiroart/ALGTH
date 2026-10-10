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

  it('plays a course cue, and a soft tap for a click on a learner page unless that click sent its own cue', async () => {
    const env = setup();
    const tones: number[] = [];
    const param = { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} };
    class FakeContext {
      state = 'running'; currentTime = 0; destination = {};
      createOscillator() { return { type: '', frequency: { set value(v: number) { tones.push(v); } }, connect: (n: unknown) => n, start() {}, stop() {} }; }
      createGain() { return { gain: param, connect: (n: unknown) => n }; }
    }
    (globalThis.window as unknown as Record<string, unknown>).AudioContext = FakeContext;
    class FakeElement { constructor(private learner: boolean) {} closest(selector: string) { return selector.includes('lesson-page') ? (this.learner ? this : null) : this; } matches() { return false; } }
    vi.stubGlobal('Element', FakeElement);
    vi.resetModules();
    await import('./sound');
    env.listeners.pointerdown.forEach(fn => fn());
    (env.listeners['algth:cue'] as unknown as ((e: unknown) => void)[]).forEach(fn => fn({ detail: 'win' }));
    expect(tones).toEqual([523, 659, 784, 1047, 1319]);
    // The same click: its cue just played, so no tap.
    const click = (learner: boolean) => (env.listeners['document:click'] as unknown as ((e: unknown) => void)[]).forEach(fn => fn({ target: new FakeElement(learner) }));
    click(true);
    expect(tones).toHaveLength(5);
    vi.useFakeTimers(); vi.setSystemTime(Date.now() + 1000);
    click(true);
    expect(tones.slice(5)).toEqual([440]);
    // A teacher's or admin's page stays quiet.
    click(false);
    expect(tones).toHaveLength(6);
    vi.useRealTimers();
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { CuePlayer } from './sound';
import { brightCues, soundRecipes } from './soundRecipes';

class Param {
  value = 0;
  calls: [string, number, number][] = [];
  setValueAtTime(value: number, at: number) { this.value = value; this.calls.push(['set', value, at]); }
  exponentialRampToValueAtTime(value: number, at: number) { this.calls.push(['ramp', value, at]); }
}
class Node {
  targets: unknown[] = []; disconnected = false;
  connect<T>(to: T): T { this.targets.push(to); return to; }
  disconnect() { this.disconnected = true; }
}
class Source extends Node {
  starts: number[] = []; stops: (number | undefined)[] = []; onended: (() => void) | null = null;
  buffer?: { length: number }; type = ''; frequency = new Param();
  start(at = 0) { this.starts.push(at); }
  stop(at?: number) { this.stops.push(at); }
  end() { this.onended?.(); }
}
class Context {
  state = 'running'; currentTime = 3; sampleRate = 1000; destination = new Node();
  oscillators: Source[] = []; buffers: Source[] = []; gains: (Node & { gain: Param })[] = [];
  filters: (Node & { type: string; frequency: Param; Q: Param })[] = [];
  compressors: (Node & { threshold: Param; ratio: Param; attack: Param; release: Param })[] = [];
  resume = vi.fn(async () => { this.state = 'running'; });
  createOscillator() { const n = new Source(); this.oscillators.push(n); return n; }
  createBufferSource() { const n = new Source(); this.buffers.push(n); return n; }
  createBuffer(_channels: number, length: number) { return { length, getChannelData: () => new Float32Array(length) }; }
  createGain() { const n = Object.assign(new Node(), { gain: new Param() }); this.gains.push(n); return n; }
  createBiquadFilter() { const n = Object.assign(new Node(), { type: '', frequency: new Param(), Q: new Param() }); this.filters.push(n); return n; }
  createDynamicsCompressor() { const n = Object.assign(new Node(), { threshold: new Param(), ratio: new Param(), attack: new Param(), release: new Param() }); this.compressors.push(n); return n; }
}
function engine() {
  vi.useFakeTimers();
  const ctx = new Context(), gates = { sound: true, typingSound: true, hidden: false };
  let now = 0; const create = vi.fn(() => ctx as unknown as AudioContext);
  const player = new CuePlayer(create, () => gates, () => now);
  return { ctx, gates, player, create, advance: (ms: number) => { now += ms; vi.advanceTimersByTime(ms); } };
}
const pitches = (ctx: Context) => ctx.oscillators.map(n => n.frequency.calls[0]?.[1] ?? n.frequency.value);
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.resetModules(); });

describe('bounded Web Audio engine', () => {
  it('is silent and creates no context until input unlocks it; resumes and starts a silent Safari buffer inside unlock', () => {
    const { player, create, ctx } = engine(); ctx.state = 'suspended';
    expect(player.play('fits')).toBe(false); expect(create).not.toHaveBeenCalled();
    player.unlock();
    expect(create).toHaveBeenCalledTimes(1); expect(ctx.resume).toHaveBeenCalledTimes(1);
    expect(ctx.buffers[0].buffer?.length).toBe(1); expect(ctx.buffers[0].starts).toEqual([0]);
    player.unlock(); expect(create).toHaveBeenCalledTimes(1); expect(ctx.buffers).toHaveLength(1);
  });
  it('honours mute, visibility, and typing mute independently; other sounds stay on', () => {
    const { player, gates, ctx, advance } = engine(); player.unlock();
    gates.sound = false; expect(player.play('fits')).toBe(false);
    gates.sound = true; gates.hidden = true; expect(player.play('pass')).toBe(false);
    gates.hidden = false; gates.typingSound = false;
    expect(player.play('type')).toBe(false); expect(player.play('focus')).toBe(false);
    expect(player.play('tap')).toBe(true); advance(40); expect(pitches(ctx)).toEqual([1100]);
  });
  it('coalesces actions for 40 ms, and feedback in that window cancels them', () => {
    const { player, ctx, advance } = engine(); player.unlock();
    player.play('tap'); advance(39); expect(ctx.oscillators).toHaveLength(0);
    player.play('look', 'box-a'); advance(100);
    expect(pitches(ctx)).toEqual([392, 330]);
    expect(player.play('select')).toBe(true); advance(40);
    expect(pitches(ctx).slice(2)).toEqual([520, 1040]);
  });
  it('limits typing to once per 45 ms and repeats the identical recipe for every input', () => {
    const { player, ctx, advance } = engine(); player.unlock();
    player.play('type'); advance(40); expect(player.play('type')).toBe(false);
    advance(5); expect(player.play('type')).toBe(true); advance(40);
    expect(pitches(ctx)).toEqual([1760, 1760]);
    expect(ctx.oscillators.map(n => n.frequency.calls)).toEqual([
      [['set', 1760, 3], ['ramp', 1500, 3.014]], [['set', 1760, 3], ['ramp', 1500, 3.014]],
    ]);
  });
  it('deduplicates the same feedback on the same box for 250 ms, keeping different boxes and feedback distinct', () => {
    const { player, advance } = engine(); player.unlock();
    expect(player.play('saved', 'a')).toBe(true); advance(249);
    expect(player.play('saved', 'a')).toBe(false);
    expect(player.play('saved', 'b')).toBe(true); expect(player.play('look', 'a')).toBe(true);
    advance(1); expect(player.play('saved', 'a')).toBe(true);
  });
  it('rechecks the gates when queued actions arrive, and stop cancels scheduled and playing sources', () => {
    const { player, ctx, gates, advance } = engine(); player.unlock();
    player.play('tap'); gates.hidden = true; advance(40); expect(ctx.oscillators).toHaveLength(0);
    gates.hidden = false; player.play('fits'); player.play('tap'); player.stop(); advance(100);
    expect(pitches(ctx)).not.toContain(1100);
    expect(ctx.oscillators.every(n => n.stops.at(-1) === undefined)).toBe(true);
    [...ctx.oscillators, ...ctx.buffers.slice(1)].forEach(n => n.end());
    expect(ctx.gains.slice(1).every(n => n.disconnected)).toBe(true);
    expect(ctx.filters.every(n => n.disconnected)).toBe(true);
  });
  it('uses the specified master/compressor, four-ms envelopes, filters and 2f partials', () => {
    const { player, ctx } = engine(); player.unlock(); player.play('fits');
    expect(ctx.gains[0].gain.value).toBe(.9);
    const c = ctx.compressors[0]; expect([c.threshold.value, c.ratio.value, c.attack.value, c.release.value]).toEqual([-18, 8, .003, .12]);
    expect(ctx.gains[1].gain.calls[1]).toEqual(['ramp', .025, 3.004]);
    expect(pitches(ctx)).toEqual([784, 1568, 988, 1976]);
    expect(ctx.filters[0].type).toBe('bandpass');
  });
  it.each(['seed', 'clack'] as const)('pairs %s texture with the same bright fits notes at +30 ms', texture => {
    const { player, ctx } = engine(); player.unlock(); player.play('fits', 'cell', texture);
    expect(pitches(ctx)).toContain(784); expect(pitches(ctx)).toContain(988);
    const note = ctx.oscillators.find(n => n.frequency.calls[0]?.[1] === 784)!;
    expect(note.starts).toEqual([3.03]);
    if (texture === 'seed') expect(pitches(ctx)[0]).toBe(1400);
    else expect(ctx.filters[0].frequency.calls[0][1]).toBe(1800);
  });
  it('degrades silently when audio is unavailable or blocked', () => {
    const player = new CuePlayer(() => { throw Error('Synthetic unavailable audio'); }, () => ({ sound: true, typingSound: true, hidden: false }));
    expect(() => player.unlock()).not.toThrow(); expect(player.play('look')).toBe(false);
  });
});

describe('sound vocabulary', () => {
  it('keeps unchecked/pattern feedback neutral and look/fail descending', () => {
    expect([...brightCues]).toEqual(['fits', 'right', 'row', 'slimeRound', 'whistle', 'pass', 'point', 'win', 'levelUp']);
    expect(soundRecipes.saved.map(v => v.frequency)).toEqual([620]);
    expect(soundRecipes.pattern.map(v => v.frequency)).toEqual([620, 620]);
    expect(soundRecipes.look.map(v => v.frequency)).toEqual([392, 330]);
    expect(soundRecipes.fail.map(v => v.frequency)).toEqual([330, 294, 262]);
    expect(soundRecipes.fail.every(v => v.filter?.type === 'lowpass')).toBe(true);
    for (const name of ['seed', 'clack', 'saved', 'pattern', 'tap'] as const) expect(brightCues.has(name)).toBe(false);
  });
});

// A small selector/event double tests the delegation policy, not browser layout or real audio output.
class ElementDouble {
  constructor(public tag = 'button', public attrs: Record<string, string> = {}, public learner = true) {}
  get id() { return this.attrs.id ?? ''; }
  get value(): never { throw Error('Sound must never read the input value'); }
  getAttribute(name: string) { return this.attrs[name] ?? null; }
  contains(n: unknown) { return n === this; }
  matches(selectors: string): boolean {
    return selectors.split(',').some(s => {
      s = s.trim();
      if (s === ':disabled') return 'disabled' in this.attrs;
      if (s.startsWith('.')) return (this.attrs.class ?? '').split(' ').includes(s.slice(1));
      if (s.startsWith('[')) { const m = s.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/); return !!m && (m[2] === undefined ? m[1] in this.attrs : this.attrs[m[1]] === m[2]); }
      if (s.startsWith('input')) {
        if (this.tag !== 'input') return false;
        const forbidden = [...s.matchAll(/:not\(\[type="([^"]+)"\]\)/g)].map(m => m[1]);
        if (forbidden.includes(this.attrs.type)) return false;
        const type = s.replace(/:not\([^)]*\)/g, '').match(/\[type="([^"]+)"\]/)?.[1];
        return !type || type === this.attrs.type;
      }
      if (s.startsWith('a[')) return this.tag === 'a' && 'href' in this.attrs && (!s.includes('^=') || this.attrs.href.startsWith('/learn'));
      return s === this.tag;
    });
  }
  closest(selector: string): ElementDouble | null {
    if (selector.includes('lesson-page')) return this.learner ? this : null;
    return this.matches(selector) ? this : null;
  }
}
async function delegation() {
  vi.useFakeTimers(); vi.resetModules();
  const ctx = new Context(); let scope = true;
  const handlers: { target: string; type: string; capture: boolean; fn: (e: unknown) => void }[] = [];
  const listen = (target: string) => (type: string, fn: (e: unknown) => void, capture = false) => handlers.push({ target, type, fn, capture });
  vi.stubGlobal('Element', ElementDouble);
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
  vi.stubGlobal('window', {
    AudioContext: function () { return ctx; }, addEventListener: listen('window'),
    matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
  });
  const doc = { hidden: false, activeElement: null, documentElement: { dataset: {} }, querySelector: () => scope ? {} : null, addEventListener: listen('document') };
  vi.stubGlobal('document', doc);
  const sound = await import('./sound'); const prefs = await import('./devicePrefs');
  const send = (type: string, target: ElementDouble, react = () => {}, extra: Record<string, unknown> = {}) => {
    const event = { target, isTrusted: true, ...extra };
    handlers.filter(h => h.type === type && h.capture).forEach(h => h.fn(event)); react();
    handlers.filter(h => h.type === type && !h.capture).forEach(h => h.fn(event));
  };
  const click = (target: ElementDouble, react = () => {}) => { send('pointerdown', target); send('click', target, react); vi.advanceTimersByTime(40); };
  return { ctx, sound, prefs, doc, send, click, scope: (on: boolean) => { scope = on; } };
}
describe('learner action coverage', () => {
  it('explicit opt-in unlock still requires both learner scope and a trusted gesture', async () => {
    const { ctx, scope, sound } = await delegation();
    scope(false); sound.unlockCues({ isTrusted: true }); expect(ctx.buffers).toHaveLength(0);
    scope(true); sound.unlockCues({ isTrusted: false }); expect(ctx.buffers).toHaveLength(0);
    sound.unlockCues({ isTrusted: true }); expect(ctx.buffers).toHaveLength(1);
    expect(sound.playCue('step')).toBe(true); scope(false); expect(sound.playCue('step')).toBe(false);
    vi.advanceTimersByTime(40); expect(ctx.oscillators).toHaveLength(0);
  });
  it('covers ordinary buttons, links, summaries, switches, tabs and keyboard stone moves', async () => {
    const { ctx, click, send } = await delegation();
    for (const target of [new ElementDouble(), new ElementDouble('a', { href: '/other' }), new ElementDouble('summary'), new ElementDouble('button', { role: 'switch' })]) click(target);
    expect(pitches(ctx)).toEqual([1100, 1100, 1100, 1100]);
    click(new ElementDouble('a', { href: '/learn/lesson/demo', 'data-cue': 'select' })); expect(pitches(ctx).slice(-2)).toEqual([520, 1040]);
    click(new ElementDouble('button', { role: 'tab' })); expect(pitches(ctx).at(-1)).toBe(1320);
    send('keydown', new ElementDouble('button', { role: 'tab' }), undefined, { key: 'ArrowRight' }); vi.advanceTimersByTime(40);
    expect(pitches(ctx).at(-1)).toBe(1320);
    send('keydown', new ElementDouble('button', { class: 'scene-stone' }), undefined, { key: 'ArrowRight' }); vi.advanceTimersByTime(40);
    expect(pitches(ctx).at(-1)).toBe(1100);
  });
  it('does not double-play a click whose React handler sends explicit feedback', async () => {
    const { ctx, click, sound } = await delegation(); click(new ElementDouble(), () => { sound.playCue('look'); });
    expect(pitches(ctx)).toEqual([392, 330]);
  });
  it('uses tap for ordinary learner navigation and select only for marked lesson/home/map choices', async () => {
    const { ctx, click } = await delegation();
    for (const href of ['/learn', '/learn/courses', '/learn/world', '/learn/me']) click(new ElementDouble('a', { href }));
    expect(pitches(ctx)).toEqual([1100, 1100, 1100, 1100]);
    click(new ElementDouble('a', { href: '/learn/courses?unit=python', 'data-cue': 'select' }));
    expect(pitches(ctx).slice(-2)).toEqual([520, 1040]);
  });
  it('unlocks during trusted touch click capture before explicit React feedback, even if pointerdown could not resume audio', async () => {
    const { ctx, send, sound } = await delegation();
    ctx.state = 'suspended'; let touchClick = false;
    ctx.resume = vi.fn(async () => { if (touchClick) ctx.state = 'running'; });
    const target = new ElementDouble('button', { 'data-choice': 'yes' });
    send('pointerdown', target); expect(ctx.state).toBe('suspended');
    touchClick = true;
    send('click', target, () => { expect(ctx.state).toBe('running'); sound.playCue('look'); });
    vi.advanceTimersByTime(40);
    expect(ctx.resume).toHaveBeenCalledTimes(2);
    expect(pitches(ctx)).toEqual([392, 330]);
  });
  it('keeps the press cue when React disables the submitting button or replaces a learner link', async () => {
    const { ctx, click } = await delegation();
    const button = new ElementDouble('button', { 'data-cue': 'lock' });
    click(button, () => { button.attrs.disabled = ''; });
    expect(ctx.buffers).toHaveLength(2); // one silent unlock, one lock texture
    const link = new ElementDouble('a', { href: '/learn/lesson/demo', 'data-cue': 'select' });
    click(link, () => { link.learner = false; });
    expect(pitches(ctx)).toEqual([520, 1040]);
  });
  it('covers login top-bar controls while the login choice is Student', async () => {
    const { ctx, click } = await delegation();
    click(new ElementDouble('button', { class: 'app-topbar' }, false));
    expect(pitches(ctx)).toEqual([1100]);
  });
  it('makes disabled, readonly, inert and data-cue=none controls quiet', async () => {
    const { ctx, click } = await delegation();
    const blocked: Record<string, string>[] = [{ disabled: '' }, { 'aria-disabled': 'true' }, { readonly: '' }, { inert: '' }, { 'data-cue': 'none' }];
    for (const attrs of blocked) click(new ElementDouble('button', attrs));
    expect(ctx.oscillators).toHaveLength(0);
  });
  it('covers text/password typing without inspecting values; select/range and pointer focus have their own cues', async () => {
    const { ctx, send, prefs } = await delegation();
    const password = new ElementDouble('input', { type: 'password' });
    send('pointerdown', password); send('focusin', password); vi.advanceTimersByTime(40); expect(pitches(ctx)).toEqual([1570]);
    send('input', password); vi.advanceTimersByTime(40); expect(pitches(ctx).at(-1)).toBe(1760);
    prefs.setDevicePref('typingSound', false); send('input', password); vi.advanceTimersByTime(40); expect(ctx.oscillators).toHaveLength(2);
    send('change', new ElementDouble('select')); vi.advanceTimersByTime(40); expect(pitches(ctx).slice(-2)).toEqual([520, 1040]);
    send('input', new ElementDouble('input', { type: 'range' })); vi.advanceTimersByTime(40); expect(pitches(ctx).slice(-2)).toEqual([520, 1040]);
    expect(prefs.getDevicePrefs().reducedMotion).toBe(true); // calm motion does not suppress audio
  });
  it('leaves adult/staff/family scopes silent, including late replies and queued learner clicks after navigation', async () => {
    const { ctx, scope, click, sound, send } = await delegation();
    scope(false); click(new ElementDouble('button', {}, false)); expect(ctx.buffers).toHaveLength(0);
    expect(sound.playCue('win')).toBe(false);
    scope(true); send('pointerdown', new ElementDouble()); send('click', new ElementDouble()); scope(false); vi.advanceTimersByTime(40);
    expect(ctx.oscillators).toHaveLength(0);
  });
  it('requires trusted input to unlock, and mute/hidden stop active and queued sound', async () => {
    const { ctx, send, sound, prefs, doc } = await delegation();
    send('pointerdown', new ElementDouble(), undefined, { isTrusted: false });
    send('click', new ElementDouble(), undefined, { isTrusted: false });
    expect(sound.playCue('fits')).toBe(false); expect(ctx.buffers).toHaveLength(0);
    send('keydown', new ElementDouble(), undefined, { key: 'Enter' }); expect(sound.playCue('fits')).toBe(true);
    prefs.setDevicePref('sound', false); expect(ctx.oscillators.every(n => n.stops.at(-1) === undefined)).toBe(true);
    prefs.setDevicePref('sound', true); sound.playCue('look'); doc.hidden = true; send('visibilitychange', new ElementDouble());
    expect(ctx.oscillators.every(n => n.stops.at(-1) === undefined)).toBe(true);
  });
});

describe('the motion plan cues (§4.4): made in code, short and soft', () => {
  it('dock, sail, enter, stamp, levelUp, place and isle each have a recipe under 900 ms, no louder than a right value', () => {
    for (const name of ['dock', 'sail', 'enter', 'stamp', 'levelUp', 'place', 'isle'] as const) {
      const voices = soundRecipes[name];
      expect(voices.length, name).toBeGreaterThan(0);
      expect(Math.max(...voices.map(v => (v.at ?? 0) + v.duration)), name).toBeLessThanOrEqual(900);
      expect(Math.max(...voices.map(v => v.gain)), name).toBeLessThanOrEqual(Math.max(...soundRecipes.fits.map(v => v.gain)));
    }
    expect(brightCues.has('levelUp')).toBe(true);
    expect(brightCues.has('stamp')).toBe(false);
  });
});

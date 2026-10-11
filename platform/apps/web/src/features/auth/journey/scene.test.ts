import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as Three from 'three';
import { JourneyQuality, JourneyRail } from './rail';
import { mountJourney, type JourneyScene } from './scene';

// Use real scene graph/math/geometry with a renderer double: no browser or GPU claims.
const rendered = vi.hoisted(() => ({ ratios: [] as number[], disposals: 0, contexts: 0, scene: null as unknown, camera: null as unknown }));
vi.mock('three', async importOriginal => {
  const real = await importOriginal<typeof Three>();
  return { ...real, WebGLRenderer: class {
    outputColorSpace = ''; info = { render: { triangles: 0, calls: 0 } };
    setClearColor() {} setSize() {}
    setPixelRatio(n: number) { rendered.ratios.push(n); }
    render(scene: Three.Scene, camera: Three.Camera) { scene.updateMatrixWorld(); camera.updateMatrixWorld(); rendered.scene = scene; rendered.camera = camera; }
    dispose() { rendered.disposals++; } forceContextLoss() { rendered.contexts++; }
  } };
});

describe('journey scene scheduling and disposal with a renderer double', () => {
  let callbacks: Map<number, FrameRequestCallback>, sequence: number, canvas: { dataset: Record<string, string>; remove: ReturnType<typeof vi.fn> };
  let media: { matches: boolean; addEventListener: ReturnType<typeof vi.fn>; removeEventListener: ReturnType<typeof vi.fn> }[];
  let mounted: JourneyScene[];
  beforeEach(() => {
    vi.useFakeTimers(); callbacks = new Map(); sequence = 0; mounted = []; media = [];
    Object.assign(rendered, { ratios: [], disposals: 0, contexts: 0, scene: null, camera: null });
    canvas = { dataset: {}, remove: vi.fn() };
    const node = { ...canvas, getContext: () => ({}), setAttribute: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal('document', { hidden: false, createElement: () => node, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal('window', { addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal('navigator', { hardwareConcurrency: 12, deviceMemory: 8 }); vi.stubGlobal('devicePixelRatio', 2);
    vi.stubGlobal('matchMedia', () => { const m = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }; media.push(m); return m; });
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { const id = ++sequence; callbacks.set(id, f); return id; });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => callbacks.delete(id));
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
  });
  afterEach(() => { mounted.forEach(s => s.dispose()); vi.useRealTimers(); vi.unstubAllGlobals(); });
  const frame = (time: number) => { const pending = [...callbacks.values()]; callbacks.clear(); pending.forEach(f => f(time)); };
  const mount = (quality = new JourneyQuality()) => {
    const host = { dataset: {}, clientWidth: 1200, clientHeight: 800, getBoundingClientRect: () => ({ width: 1200, height: 800 }), appendChild: vi.fn(), removeAttribute: vi.fn() };
    const rail = new JourneyRail(), ready = vi.fn();
    const scene = mountJourney(host as unknown as HTMLElement, rail, { read: () => ({ calm: false, paused: false, sheet: false, focus: null, held: false }), station: vi.fn(), layout: vi.fn(), failed: vi.fn(), ready }, quality);
    mounted.push(scene); return { scene, rail, ready, quality };
  };
  it('keeps the measured Low ceiling and skips the probe after disposing and remounting', () => {
    const first = mount(); for (let f = 1; f <= 60; f++) frame(f * 16.67);
    expect(first.ready).toHaveBeenCalledOnce(); expect(first.quality.tier).toBe('high');
    first.quality.limit('low'); first.scene.dispose();
    const second = mount(first.quality); frame(1100);
    expect(second.ready).toHaveBeenCalledOnce(); expect(canvas.dataset.tier).toBe('low');
    expect(rendered.ratios.at(-1)).toBe(1); expect(first.quality.probeFrames).toBe(60);
    expect(rendered.disposals).toBe(1); expect(rendered.contexts).toBe(1);
  });
  it('ignores idle wake gaps, samples continuous camera travel, and updates DPR without a host resize', () => {
    const quality = new JourneyQuality(); quality.limit('high'); quality.probeFrames = 60;
    const record = vi.spyOn(quality, 'recordBusy'), p = mount(quality); frame(100);
    vi.advanceTimersByTime(50); frame(150); expect(record).not.toHaveBeenCalled();
    p.rail.go(5); p.scene.wake(); frame(200); frame(216.67); expect(record).toHaveBeenCalledOnce();
    expect(record.mock.calls[0]![0]).toBeCloseTo(16.67);
    vi.stubGlobal('devicePixelRatio', 0.8);
    const resolution = media[1]!; (resolution.addEventListener.mock.calls[0]![1] as () => void)();
    expect(rendered.ratios.at(-1)).toBe(0.8); expect(resolution.removeEventListener).toHaveBeenCalledOnce();
    p.scene.dispose(); expect(callbacks.size).toBe(0); expect(vi.getTimerCount()).toBe(0); expect(canvas.remove).toHaveBeenCalledOnce();
  });
  it('gives the turning moon gate asymmetric marks instead of an indistinguishable torus', () => {
    mount(); frame(100);
    const gate = (rendered.scene as Three.Scene).getObjectByName('moon-gate')!;
    expect(gate.children).toHaveLength(3);
    expect(new Set(gate.children.map(child => child.position.x)).size).toBe(3);
    expect(gate.children[0]!.scale.y).toBeGreaterThan(gate.children[1]!.scale.y);
  });
});

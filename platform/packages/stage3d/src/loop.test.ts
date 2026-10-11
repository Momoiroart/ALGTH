// The shared loop's probe can wait for a finished scene, and a page that measured Lite stays Lite (Relief 14:37 P1, P2 4).
import { afterEach, describe, expect, it, vi } from 'vitest';
import type * as THREE from 'three';
import { createRenderLoop } from './loop.ts';
import { StageQuality, antialiasFor, liteCeiling, pageQuality } from './quality.ts';

const fakeCanvas = () => ({ clientWidth: 100, clientHeight: 100, dataset: {} as Record<string, string>, addEventListener() {}, removeEventListener() {} }) as unknown as HTMLCanvasElement;
const fakeRenderer = () => ({ setPixelRatio() {}, setSize() {}, info: { render: { triangles: 0, calls: 0 } }, forceContextLoss() {}, dispose() {} }) as unknown as THREE.WebGLRenderer;

describe('the shared render loop', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('a deferred probe measures nothing until probe(); then it runs its frames', () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => { frames.push(run); return frames.length; });
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const quality = new StageQuality();
    const loop = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => undefined, quality, deferProbe: true });
    loop.wake();
    expect(frames, 'no busy frames while the models load').toHaveLength(0);
    loop.probe();
    expect(frames.length, 'probing asks for frames').toBe(1);
    loop.dispose();
  });
  it('a deferred probe takes a ceiling another view measured meanwhile; a Lite one hands back at once', () => {
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const quality = new StageQuality();
    let lost = 0;
    const loop = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => undefined, quality, deferProbe: true, onLost: () => { lost++; } });
    quality.limit('lite');
    loop.probe();
    expect(loop.tier).toBe('lite');
    expect(lost).toBe(1);
    loop.dispose();
  });
  it('says when its tier drops after the view was built, so the view can drop its extras', () => {
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const quality = new StageQuality();
    const seen: string[] = [];
    const loop = createRenderLoop({ canvas: fakeCanvas(), renderer: fakeRenderer(), draw: () => undefined, quality, deferProbe: true, onTier: tier => { seen.push(tier); } });
    expect(loop.tier).toBe('medium');
    quality.limit('low');
    loop.probe();
    expect(seen).toEqual(['low']);
    loop.dispose();
  });
  it('liteCeiling and antialiasFor read the page ceiling', () => {
    const before = pageQuality.tier;
    try {
      pageQuality.tier = null; expect(liteCeiling()).toBe(false); expect(antialiasFor()).toBe(true);
      pageQuality.tier = 'high'; expect(antialiasFor()).toBe(true);
      pageQuality.tier = 'medium'; expect(antialiasFor()).toBe(false);
      pageQuality.tier = 'lite'; expect(liteCeiling()).toBe(true);
    } finally { pageQuality.tier = before; }
  });
});

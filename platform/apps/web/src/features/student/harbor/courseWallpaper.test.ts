// @vitest-environment jsdom
// Director r5: the Mars (A Basecamp) and HKICO (exam island) Lobby wallpapers follow the Coding Knight recipe: one
// eye-level camera, at least four layers, particles, a slow idle sway, pointer parallax, Talk lights, 30 fps idle, the
// Tripo hero models with a stand-in when one is missing, and a still scene without particles.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import type { RenderLoopOptions } from '@algorithmics/stage3d';
import { COURSE_WALLPAPER_MODELS, mountCourseWallpaper } from './courseWallpaper';
import type { BannerState } from './bannerScene';

const mocks = vi.hoisted(() => ({
  options: null as RenderLoopOptions | null, render: vi.fn(), idle: vi.fn(), wake: vi.fn(), probe: vi.fn(), loopDispose: vi.fn(), noWebGL: false, tier: 'medium',
}));
vi.mock('three', async original => {
  const real = await original<typeof THREE>();
  return { ...real, WebGLRenderer: class {
    constructor() { if (mocks.noWebGL) throw new Error('no WebGL'); }
    shadowMap = { enabled: false, type: 0 }; toneMapping = 0; toneMappingExposure = 1;
    info = { render: { triangles: 0, calls: 0 } };
    setPixelRatio() {} setSize() {}
    render(...args: unknown[]) { mocks.render(...args); }
    dispose() {} forceContextLoss() {}
  } };
});
vi.mock('@algorithmics/stage3d', () => ({
  WALLPAPER_FRAME_MS: 1000 / 30,
  antialiasFor: () => false,
  createRenderLoop: (options: RenderLoopOptions) => {
    mocks.options = options;
    return { get tier() { return mocks.tier; }, idle: mocks.idle, animate: vi.fn(), wake: mocks.wake, probe: mocks.probe, dispose: mocks.loopDispose };
  },
}));
vi.mock('three/addons/libs/meshopt_decoder.module.js', () => ({ MeshoptDecoder: {} }));
vi.mock('three/addons/loaders/GLTFLoader.js', async () => {
  const T = await import('three');
  return { GLTFLoader: class {
    setMeshoptDecoder() { return this; }
    async parseAsync(bytes: ArrayBuffer) {
      const url = new TextDecoder().decode(bytes);
      const mesh = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial());
      mesh.name = `tripo:${url.split('/').pop()}`;
      return { scene: new T.Group().add(mesh), animations: [] };
    }
  } };
});

let host: HTMLElement;
let states: BannerState[];
const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
const drawn = () => { mocks.options!.draw(); return mocks.render.mock.lastCall![0] as THREE.Scene; };
const idleTick = () => mocks.idle.mock.lastCall![0] as (dt: number) => void;

beforeEach(() => {
  vi.clearAllMocks(); mocks.options = null; mocks.noWebGL = false; mocks.tier = 'medium'; states = [];
  host = document.createElement('div'); document.body.appendChild(host);
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(new TextEncoder().encode(url))));
});
afterEach(() => { host.remove(); vi.unstubAllGlobals(); });

it.each(['mars', 'hkico'] as const)('%s: a layered wallpaper (far, mid, hero, fore, light) with sky, ridges, particles, rays', async key => {
  const paper = mountCourseWallpaper(host, key, { still: false }, { onState: s => { states.push(s); } });
  await settle();
  const scene = drawn();
  for (const layer of ['far', 'mid', 'hero', 'fore', 'light']) expect(scene.getObjectByName(`wallpaper-layer-${layer}`), layer).toBeTruthy();
  expect(scene.getObjectByName('wallpaper-sky')).toBeTruthy();
  expect(scene.getObjectByName('wallpaper-ridge-2')).toBeTruthy();
  expect(scene.getObjectByName('wallpaper-ray-1')).toBeTruthy();
  expect(scene.getObjectByName('wallpaper-fore-1')).toBeTruthy();
  expect(scene.getObjectByName('wallpaper-dust')?.visible).toBe(true);
  expect(host.dataset.wallpaper).toBe(key);
  // The living wallpaper idles at 30 fps on display frames.
  expect(mocks.options!.idleFrameMs).toBeCloseTo(1000 / 30);
  paper.dispose();
});

it('Mars uses the Tripo Rover and dome; HKICO the exam hall', async () => {
  mountCourseWallpaper(host, 'mars', { still: false }, { onState: () => {} });
  await settle();
  const mars = drawn();
  expect(mars.getObjectByName('tripo:mars-rover.glb')).toBeTruthy();
  expect(mars.getObjectByName('tripo:mars-dome.glb')).toBeTruthy();
  expect(Object.keys(COURSE_WALLPAPER_MODELS.hkico)).toEqual(['home']);
});

it('a missing hero model draws its stand-in; the banner still becomes ready', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('missing', { status: 404 })));
  mountCourseWallpaper(host, 'mars', { still: false }, { onState: s => { states.push(s); } });
  await settle();
  const scene = drawn();
  expect(scene.getObjectByName('wallpaper-hero')).toBeTruthy();
  mocks.options!.onReady!();
  expect(states.at(-1)).toBe('ready');
});

it('idle: the clouds drift and the view sways on its own; the pointer leans it', async () => {
  mountCourseWallpaper(host, 'hkico', { still: false }, { onState: () => {} });
  await settle();
  const scene = drawn();
  const cloud = scene.getObjectByName('wallpaper-cloud-1')!;
  const before = cloud.position.clone();
  const tick = idleTick();
  for (let i = 0; i < 60; i++) tick(1 / 30);
  expect(cloud.position.distanceTo(before)).toBeGreaterThan(.1);
  const swayed = Number(host.dataset.lean!.split(',')[0]);
  expect(Math.abs(swayed)).toBeGreaterThan(.05);
  window.dispatchEvent(Object.assign(new Event('pointermove'), { clientX: 0, clientY: window.innerHeight / 2, pointerType: 'mouse' }));
  for (let i = 0; i < 90; i++) tick(1 / 30);
  expect(Number(host.dataset.lean!.split(',')[0])).toBeLessThan(swayed);
});

it('Talk lights the status lights one by one (3 steps)', async () => {
  const paper = mountCourseWallpaper(host, 'mars', { still: false }, { onState: () => {} });
  await settle();
  const scene = drawn();
  const light = (n: number) => scene.getObjectByName(`wallpaper-light-${n}`) as THREE.PointLight;
  const tick = idleTick();
  tick(1);
  const dim = light(1).intensity;
  paper.talk(1);
  tick(.5);
  expect(light(1).intensity).toBeGreaterThan(dim + 1);
  expect(light(3).intensity).toBeLessThan(1);
  paper.talk(9);
  tick(.5);
  expect(host.dataset.talk).toBe('3');
  expect(light(3).intensity).toBeGreaterThan(2);
});

it('still (reduced motion): no particles and no idle tick', async () => {
  mountCourseWallpaper(host, 'hkico', { still: true }, { onState: () => {} });
  await settle();
  expect(drawn().getObjectByName('wallpaper-dust')?.visible).toBe(false);
  expect(mocks.idle).not.toHaveBeenCalled();
});

it('a Lite measurement keeps the scene (draws less); a real context loss falls back', async () => {
  mountCourseWallpaper(host, 'mars', { still: false }, { onState: s => { states.push(s); } });
  await settle();
  mocks.options!.onReady!();
  mocks.tier = 'lite';
  mocks.options!.onLost!('probe');
  expect(states.at(-1)).toBe('ready');
  expect(host.dataset.tier).toBe('lite');
  mocks.options!.canvas.dispatchEvent(new Event('webglcontextlost'));
  mocks.options!.onLost!('context');
  expect(states.at(-1)).toBe('fallback');
});
it('slow (under 30 fps) shows the still picture', async () => {
  mountCourseWallpaper(host, 'hkico', { still: false }, { onState: s => { states.push(s); } });
  await settle();
  mocks.options!.onReady!();
  mocks.options!.onLost!('slow');
  expect(states.at(-1)).toBe('fallback');
  expect(host.dataset.slow).toBe('true');
});

it('no WebGL falls back at once', () => {
  mocks.noWebGL = true;
  mountCourseWallpaper(host, 'mars', { still: false }, { onState: s => { states.push(s); } });
  expect(states.at(-1)).toBe('fallback');
});

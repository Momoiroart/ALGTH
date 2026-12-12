// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { URL as FileURL } from 'node:url';
import { shiftAt, SidePanels } from './SidePanels.tsx';

const css = readFileSync(new FileURL('./art.css',import.meta.url),'utf8');
const room = readFileSync(new FileURL('./room.css',import.meta.url),'utf8');
let host: HTMLElement, root:Root, matches:boolean;
const events = new EventTarget();
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('innerWidth',1440);
  vi.stubGlobal('innerHeight',900);
  vi.stubGlobal('requestAnimationFrame', (paint: FrameRequestCallback) => { paint(0); return 0; });
  vi.stubGlobal('matchMedia', (query:string) => ({
    get matches(){return matches && query.includes('prefers-reduced-motion: no-preference') && query.includes('min-width: 900px') && window.innerWidth>=900;},
    addEventListener:events.addEventListener.bind(events), removeEventListener:events.removeEventListener.bind(events),
  }));
  matches=true;
  host=document.createElement('div');
  document.body.append(host);
  root=createRoot(host);
});
afterEach(() => {
  act(()=>root.unmount());
  document.documentElement.removeAttribute('data-lite');
  document.documentElement.removeAttribute('data-motion');
  document.documentElement.removeAttribute('data-reduced');
  host.remove();
  vi.unstubAllGlobals();
});

const mount = () => act(async () => root.render(<SidePanels/>));
const images = () => [...host.querySelectorAll<HTMLImageElement>('.hk-depth img')];
const expectStatic = () => {
  expect(host.querySelector('.hk-trial, [data-trial-event]')).toBeNull();
  expect(images()).toHaveLength(0);
  expect(host.querySelector('.hk-still img')?.getAttribute('src')).toContain('hkico-exam-still.webp');
  expect(host.querySelector('.hk-still source[media="(max-width: 899px)"]')?.getAttribute('srcset'))
    .toContain('hkico-exam-mobile.webp');
};

it('loads one continuous valley in depth order and starts motion only after the last plane loads', async () => {
  await mount();
  expect(host.querySelector('.hk-scenery')?.getAttribute('aria-hidden')).toBe('true');
  expect(host.querySelector('.hk-still')).toBeNull();
  expect(images().map(i => i.closest<HTMLElement>('[data-layer]')?.dataset.layer)).toEqual(['back','mid','front']);
  for (const image of images().reverse()) {
    expect(image.src).toContain('hkico-exam-' + image.closest<HTMLElement>('[data-layer]')?.dataset.layer + '.webp');
    expect(image.alt).toBe('');
    expect(host.querySelector('[data-ready]')).toBeNull();
    act(() => { image.dispatchEvent(new Event('load')); });
  }
  const depth = host.querySelector<HTMLElement>('.hk-depth[data-ready]')!;
  expect(depth).toBeTruthy();
  expect(depth.querySelectorAll('[data-layer=mid] .hk-seal')).toHaveLength(2);
  expect(depth.querySelectorAll('.hk-trial-edge')).toHaveLength(2);
  for (const selector of ['.hk-wisp','.hk-embers','.hk-spirit','.hk-lotus']) {
    expect(depth.querySelectorAll(selector)).toHaveLength(2);
  }
  expect(depth.querySelector('.hk-trial')?.getAttribute('aria-hidden')).toBe('true');
  const move = (type: string, buttons = 0) => window.dispatchEvent(Object.assign(
    new MouseEvent('pointermove', { clientX:1440, clientY:450, buttons }), { pointerType:type }));
  move('touch');
  move('mouse',1);
  expect(depth.style.getPropertyValue('--hk-pan-x')).toBe('');
  move('mouse');
  expect(depth.style.getPropertyValue('--hk-pan-x')).toBe('1');
  expect(depth.style.getPropertyValue('--hk-pan-y')).toBe('0');
  window.dispatchEvent(new Event('blur'));
  expect(depth.style.getPropertyValue('--hk-pan-x')).toBe('0');
});

it('bounds cursor plus ambient drift within the shared full-bleed crop', () => {
  expect(shiftAt(720,450,1440,900)).toEqual({x:0,y:0});
  expect(css).toContain('inset: -24px');
  expect(css).toContain('width: calc(100% + 48px)');
  expect(css).toContain('height: calc(100% + 48px)');
  expect(css).toContain('overflow: clip');
  expect(css).not.toContain('510px');
  expect(css).toContain('[data-layer=mid] { --hk-depth-limit: 8px; --hk-drift: 1px;');
  expect(css).toContain('[data-layer=front] { --hk-depth-limit: 16px; --hk-drift: 2px;');
  expect(css).toContain('[data-ready] [data-layer]:not([data-layer=back])');
  expect(css).toContain('animation: hk-lake-drift');
  expect(css).toContain('translate: var(--hk-drift)');
  expect(css).toContain('transform: translate(calc(var(--hk-pan-x,0) * var(--hk-depth-limit))');
  for (const x of [-1000,0,720,1440,1900]) for (const y of [-300,0,450,900,2400]) {
    const offset = shiftAt(x,y,1440,900);
    for (const [limit,drift] of [[8,1],[16,2]]) for (const sign of [-1,1]) {
      const travel = Math.hypot(offset.x*limit + sign*drift, offset.y*limit);
      expect(travel).toBeLessThanOrEqual(limit + drift + 1e-10);
      expect(24 - travel).toBeGreaterThanOrEqual(6 - 1e-10);
    }
  }
});

it('switches to one still for reduced motion, Lite, calm and load failures',async () => {
  matches=false;
  await mount();
  expectStatic();
  matches=true;
  act(() => { events.dispatchEvent(new Event('change')); });
  expect(images()).toHaveLength(3);
  act(() => { images().forEach(img => img.dispatchEvent(new Event('load'))); });
  const pending = vi.fn(() => 17);
  const cancel = vi.fn();
  vi.stubGlobal('requestAnimationFrame',pending);
  vi.stubGlobal('cancelAnimationFrame',cancel);
  window.dispatchEvent(new MouseEvent('pointermove'));
  matches=false;
  act(() => { events.dispatchEvent(new Event('change')); });
  expect(cancel).toHaveBeenCalledWith(17);
  expectStatic();
  window.dispatchEvent(new MouseEvent('pointermove'));
  expect(pending).toHaveBeenCalledTimes(1);
  matches=true;
  for (const attr of ['data-lite','data-motion','data-reduced']) {
    await act(async () => { document.documentElement.setAttribute(attr,attr==='data-motion'?'calm':''); });
    act(() => { events.dispatchEvent(new Event('change')); });
    expectStatic();
    await act(async () => { document.documentElement.removeAttribute(attr); });
    expect(images()).toHaveLength(3);
  }
  act(() => { images()[1].dispatchEvent(new Event('error')); });
  expectStatic();
});

it('does not request moving planes when the room opens in Lite', async () => {
  document.documentElement.setAttribute('data-lite','');
  await mount();
  expectStatic();
  expect(host.querySelectorAll('img')).toHaveLength(1);
  expect(host.querySelector('img')?.alt).toBe('');
  expect(host.querySelector('.hk-scenery')?.getAttribute('aria-hidden')).toBe('true');
});

it.each([320,390,899,900,1020,1440])('uses the panorama breakpoint at %i',async width => {
  vi.stubGlobal('innerWidth',width);
  await mount();
  if (width < 900) expectStatic();
  else expect(images()).toHaveLength(3);
  expect(room).toContain('max-width: 956px');
  expect(css).toContain('object-fit: cover');
  expect(css).toContain('pointer-events: none');
});

it('rests offscreen and disconnects the visibility observer with the moving frame',async () => {
  let visibility!: (entries: { isIntersecting: boolean }[]) => void;
  const disconnect = vi.fn();
  vi.stubGlobal('IntersectionObserver', class {
    constructor(listener: typeof visibility) { visibility = listener; }
    observe() {}
    disconnect = disconnect;
  });
  await mount();
  act(() => { images().forEach(img => img.dispatchEvent(new Event('load'))); });
  const depth = host.querySelector<HTMLElement>('.hk-depth')!;
  visibility([{isIntersecting:false}]);
  expect(depth.hasAttribute('data-rest')).toBe(true);
  window.dispatchEvent(new MouseEvent('pointermove',{clientX:1440}));
  expect(depth.style.getPropertyValue('--hk-pan-x')).toBe('0');
  visibility([{isIntersecting:true}]);
  expect(depth.hasAttribute('data-rest')).toBe(false);
  matches=false;
  act(() => { events.dispatchEvent(new Event('change')); });
  expectStatic();
  expect(disconnect).toHaveBeenCalledOnce();
});

it('keeps the animated rails away from both edges of the paper', () => {
  const fx = readFileSync(new FileURL('./trial.css',import.meta.url),'utf8');
  expect(fx).toContain('width: clamp(20px, calc(50% - 490px), 360px)');
  expect(fx).toContain('overflow: clip');
  expect(fx).toContain('pointer-events: none');
  expect(fx).toContain('(prefers-reduced-motion: no-preference)');
  expect(fx).toContain('animation-play-state: paused');
  expect(css).toContain('z-index: -1');
  for (const width of [900, 956, 1020, 1080, 1280, 1440, 1920, 2560]) {
    const rail = Math.min(360,Math.max(20,width/2-490));
    const sheet = Math.min(956,width-64);
    expect((width-sheet)/2-rail).toBeGreaterThanOrEqual(12);
  }
});

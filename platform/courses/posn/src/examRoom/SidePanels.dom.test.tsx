// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { URL as FileURL } from 'node:url';
import { panelAssets, panelWidth, shiftAt, SidePanels } from './SidePanels.tsx';

const urls = (layers = ['back','mid','front']) => Object.fromEntries(
  ['left','right'].flatMap(side => layers.map(depth => {
    const path = './hkico-exam-' + side + '-' + depth + '.webp';
    return [path,path];
  })));
const pair = panelAssets(urls());
let host: HTMLElement, root:Root, matches:boolean;
const events = new EventTarget();
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('innerWidth',1440);
  vi.stubGlobal('innerHeight',900);
  vi.stubGlobal('requestAnimationFrame', (paint: FrameRequestCallback) => { paint(0); return 0; });
  vi.stubGlobal('matchMedia', (query:string) => ({
    get matches(){return matches && query.includes('prefers-reduced-motion: no-preference') && window.innerWidth>=1021;},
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
  host.remove();
  vi.unstubAllGlobals();
});

it('requires both shores with back + front, accepts an optional middle',()=>{
  expect(panelAssets({})).toEqual([]);
  const partial=urls();
  delete partial['./hkico-exam-right-front.webp'];
  expect(panelAssets(partial)).toEqual([]);
  expect(panelAssets(urls(['back','front'])).map(p=>p.layers.length)).toEqual([2,2]);
  expect(pair.map(p=>p.layers.length)).toEqual([3,3]);
});

it('uses all six shipped WebPs in depth order without a fixture override',async()=>{
  await act(async()=>root.render(<SidePanels/>));
  const layers = [...host.querySelectorAll<HTMLImageElement>('[data-shore] img')];
  expect(layers).toHaveLength(6);
  for (const [i, image] of layers.entries()) {
    const side = i < 3 ? 'left' : 'right';
    const depth = ['back','mid','front'][i % 3];
    expect(image.closest('[data-shore]')?.getAttribute('data-shore')).toBe(side);
    expect(image.dataset.layer).toBe(depth);
    expect(image.getAttribute('src')).toContain(`hkico-exam-${side}-${depth}.webp`);
    expect(image.alt).toBe('');
    expect(host.querySelector('[data-ready]')).toBeNull();
    act(()=>{ image.dispatchEvent(new Event('load')); });
  }
  expect(host.querySelector('.hk-depth[data-ready]')).not.toBeNull();
  await act(async()=>{ document.documentElement.setAttribute('data-lite',''); });
  expect(host.querySelector('.hk-depth')).toBeNull();
  expect(host.querySelector('.hk-scenery')).not.toBeNull();
});

it('clamps movement to a radial 4/8 CSS px, with the base fixed',()=>{
  expect(shiftAt(720,450,1440,900)).toEqual({x:0,y:0});
  for (const x of [-1000,0,720,1440,1900]) for (const y of [-300,0,450,900,2400]) {
    const offset=shiftAt(x,y,1440,900);
    for(const limit of [4,8]) expect(Math.hypot(offset.x*limit,offset.y*limit)).toBeLessThanOrEqual(limit+1e-10);
  }
  const css=readFileSync(new FileURL('./art.css',import.meta.url),'utf8');
  expect(css).toContain('[data-layer=mid] { --hk-depth-limit: 4px;');
  expect(css).toContain('[data-layer=front] { --hk-depth-limit: 8px;');
  expect(css).toContain(':not([data-layer=back])');
});

it('clips motion outside the paper at every desktop width; mobile keeps the bridge',()=>{
  const css=readFileSync(new FileURL('./art.css',import.meta.url),'utf8');
  const room=readFileSync(new FileURL('./room.css',import.meta.url),'utf8');
  expect(css).toContain('overflow: hidden; contain: paint; pointer-events: none');
  expect(css).toContain('width: max(0px,calc(50% - 510px))');
  expect(css).toContain('hkico-exam-mobile.webp');
  expect(room).toContain('max-width: 956px');
  expect(panelWidth(1440)).toBe(210);
  for(let w=1021;w<=4096;w++) {
    expect((w-956)/2-panelWidth(w)).toBe(32);
    expect(w-panelWidth(w)-(w+956)/2).toBe(32);
  }
  for(const width of [320,390,899,1020]) expect(panelWidth(width)).toBe(0);
});

it('enables only on load, freezes on reduced motion and Lite, then restores safely',async()=>{
  await act(async()=>root.render(<SidePanels pair={pair}/>));
  expect(host.querySelectorAll('[data-layer]')).toHaveLength(6);
  expect(host.querySelector('[data-ready]')).toBeNull();
  act(()=>{host.querySelectorAll('img').forEach(img=>img.dispatchEvent(new Event('load')));});
  const layer = host.querySelector<HTMLElement>('[data-ready]')!;
  expect(layer).toBeTruthy();
  window.dispatchEvent(new MouseEvent('pointermove',{clientX:1440,clientY:450}));
  expect(layer.style.getPropertyValue('--hk-pan-x')).toBe('1');
  matches=false;
  act(()=>{events.dispatchEvent(new Event('change'));});
  expect(host.querySelector('.hk-depth')).toBeNull();
  matches=true;
  await act(async()=>{document.documentElement.setAttribute('data-lite','');events.dispatchEvent(new Event('change'));});
  expect(host.querySelector('.hk-depth')).toBeNull();
  await act(async()=>{document.documentElement.removeAttribute('data-lite');});
  expect(host.querySelectorAll('img')).toHaveLength(6);
  act(()=>{host.querySelector('img')!.dispatchEvent(new Event('error'));});
  expect(host.querySelector('.hk-depth')).toBeNull();
  expect(host.querySelector('.hk-scenery')).toBeTruthy();
});

it.each([320,390,899,1020])('mounts no moving layer at %i',async width=>{
  vi.stubGlobal('innerWidth',width);
  await act(async()=>root.render(<SidePanels pair={pair}/>));
  expect(host.querySelector('img')).toBeNull();
  expect(host.querySelector('.hk-scenery')?.getAttribute('aria-hidden')).toBe('true');
});

// @vitest-environment jsdom
import { createElement } from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TaskTrail } from './grid';

describe('TaskTrail horizontal start and focus', () => {
  const originals = new Map<string, PropertyDescriptor | undefined>();
  afterEach(() => {
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
      else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
    }
    originals.clear();
    document.body.replaceChildren();
  });

  it('shows the localized scroll hint only when the trail overflows', async () => {
    originals.set('clientWidth', Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth'));
    originals.set('scrollWidth', Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth'));
    Object.defineProperties(HTMLElement.prototype, { clientWidth:{configurable:true,get:()=>200}, scrollWidth:{configurable:true,get:()=>500} });
    const mount=document.createElement('div');document.body.appendChild(mount);const root=createRoot(mount);
    await act(async()=>root.render(createElement(TaskTrail,{stops:[{id:'1',label:'1',state:'now'}],label:'Tasks',overflowHint:'Swipe for more',onPick:vi.fn(),stateName:s=>s.state})));
    expect(mount.querySelector('.kit-trail-overflow-hint')?.textContent).toBe('Swipe for more');
    await act(async()=>root.unmount());
    Object.defineProperty(HTMLElement.prototype,'scrollWidth',{configurable:true,get:()=>100});
    const root2=createRoot(mount);
    await act(async()=>root2.render(createElement(TaskTrail,{stops:[{id:'1',label:'1',state:'now'}],label:'Tasks',overflowHint:'Swipe for more',onPick:vi.fn(),stateName:s=>s.state})));
    expect(mount.querySelector('.kit-trail-overflow-hint')).toBeNull();
    await act(async()=>root2.unmount());
  });
  it('provides operable previous and next controls that advance the visible trail window', async () => {
    originals.set('clientWidth', Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth'));
    originals.set('scrollWidth', Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth'));
    Object.defineProperties(HTMLElement.prototype, { clientWidth:{configurable:true,get:()=>200}, scrollWidth:{configurable:true,get:()=>500} });
    let left = 0;
    originals.set('scrollLeft', Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollLeft'));
    Object.defineProperty(HTMLElement.prototype,'scrollLeft',{configurable:true,get(){return left},set(value:number){left=value}});
    for (const name of ['scrollBy','scrollTo']) originals.set(name,Object.getOwnPropertyDescriptor(HTMLElement.prototype,name));
    HTMLElement.prototype.scrollBy=function(optionsOrX?:ScrollToOptions|number,_y?:number){left=typeof optionsOrX==='number'?optionsOrX:(optionsOrX?.left??left)};
    HTMLElement.prototype.scrollTo=function(optionsOrX?:ScrollToOptions|number,_y?:number){left=typeof optionsOrX==='number'?optionsOrX:(optionsOrX?.left??left)};
    const mount=document.createElement('div');document.body.appendChild(mount);const root=createRoot(mount);
    const stops=Array.from({length:12},(_,i)=>({id:String(i),label:String(i+1),state:i===0?'now' as const:'ahead' as const}));
    await act(async()=>root.render(createElement(TaskTrail,{stops,label:'Tasks',overflowHint:'Swipe for more',previousLabel:'Previous stages',nextLabel:'Next stages',onPick:vi.fn(),stateName:s=>s.state})));
    expect((mount.querySelector<HTMLButtonElement>('[aria-label="Next stages"]')!).disabled).toBe(false);
    expect((mount.querySelector<HTMLButtonElement>('[aria-label="Previous stages"]')!).disabled).toBe(true);
    await act(async()=>mount.querySelector<HTMLButtonElement>('[aria-label="Next stages"]')!.click());
    expect(left).toBeGreaterThan(0);
    await act(async()=>mount.querySelector<HTMLButtonElement>('[aria-label="Next stages"]')!.click());
    expect((mount.querySelector<HTMLButtonElement>('[aria-label="Previous stages"]')!).disabled).toBe(false);
    expect((mount.querySelector<HTMLButtonElement>('[aria-label="Next stages"]')!).disabled).toBe(true);
    await act(async()=>root.unmount());
  });
  it('keeps stop one flush left and centers later selected stops', async () => {
    for (const name of ['clientWidth', 'scrollWidth', 'offsetWidth', 'offsetLeft']) originals.set(name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name));
    Object.defineProperties(HTMLElement.prototype, {
      clientWidth: { configurable: true, get: () => 200 },
      scrollWidth: { configurable: true, get: () => 500 },
      offsetWidth: { configurable: true, get: () => 48 },
      offsetLeft: { configurable: true, get() { return this.getAttribute('aria-current') === 'step' ? 300 : 0; } },
    });
    const mount = document.createElement('div'); document.body.appendChild(mount);
    const root = createRoot(mount);
    const stops = (now: number) => Array.from({ length: 8 }, (_, i) => ({ id: String(i), label: String(i + 1), state: i === now ? 'now' as const : i < now ? 'done' as const : 'ahead' as const }));
    await act(async () => { root.render(createElement(TaskTrail, { stops: stops(0), label: 'Tasks', onPick: vi.fn(), stateName: s => s.state })); });
    const nav = mount.querySelector('nav')!;
    expect(nav.scrollLeft).toBe(0);
    await act(async () => { root.render(createElement(TaskTrail, { stops: stops(4), label: 'Tasks', onPick: vi.fn(), stateName: s => s.state })); });
    expect(nav.scrollLeft).toBe(224);
    await act(async () => root.unmount());
  });
});

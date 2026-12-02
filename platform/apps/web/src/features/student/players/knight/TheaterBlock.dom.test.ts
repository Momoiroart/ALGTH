// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TheaterBlock } from './TheaterBlock';
let root: Root, host: HTMLDivElement, target: HTMLDivElement;
let pick: ReturnType<typeof vi.fn<(command: string, category?: string) => void>>;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div'); target = document.createElement('div');
  document.body.append(host, target); root = createRoot(host); pick = vi.fn();
  vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({ left:100, top:100, right:200, bottom:160, width:100, height:60 } as DOMRect);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); target.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
async function mount() { await act(async () => root.render(createElement(TheaterBlock, { command:'right', category:'movement', label:'Right', disabled:false, onPick:pick, getTargets:() => [target] }))); return host.querySelector('button')!; }
async function pointer(node: HTMLElement, type: string, x=10, y=10) {
  const e = new MouseEvent(type, { bubbles:true, cancelable:true, clientX:x, clientY:y, button:0 });
  Object.defineProperties(e, { pointerId:{value:7}, pointerType:{value:'touch'}, isPrimary:{value:true} });
  await act(async () => { node.dispatchEvent(e); });
}
async function click(node: HTMLElement, detail=1) { await act(async () => { node.dispatchEvent(new MouseEvent('click', { bubbles:true, detail })); }); }
it('drops once and suppresses the trailing pointer click', async () => {
  const button = await mount(); await pointer(button,'pointerdown'); await pointer(button,'pointermove',120,120);
  expect(document.querySelector('.theater-drag-layer')).not.toBeNull();
  await pointer(button,'pointerup',120,120); await click(button);
  expect(pick).toHaveBeenCalledExactlyOnceWith('right', undefined);
  expect(document.querySelector('.theater-drag-layer')).toBeNull();
});
it('outside drop and pointer cancellation queue nothing', async () => {
  const button = await mount(); await pointer(button,'pointerdown'); await pointer(button,'pointermove',250,250); await pointer(button,'pointerup',250,250); await click(button);
  expect(pick).not.toHaveBeenCalled();
  await pointer(button,'pointerdown'); await pointer(button,'pointermove',120,120); await pointer(button,'pointercancel'); await click(button);
  expect(pick).not.toHaveBeenCalled();
});
it('keeps tap and keyboard activation available', async () => {
  const button = await mount(); await click(button); await click(button,0); expect(pick).toHaveBeenCalledTimes(2);
});
it('passes a tray category instead of changing legacy response identifiers', async () => {
  target.dataset.dropCategory='looks'; const button=await mount();
  await pointer(button,'pointerdown'); await pointer(button,'pointermove',120,120); await pointer(button,'pointerup',120,120);
  expect(pick).toHaveBeenCalledExactlyOnceWith('right','looks');
});

// @vitest-environment jsdom
// MoveDock drag-and-drop (Pointer Events, one path for mouse, pen and touch): a press that moves past the threshold
// becomes a drag, cancels any hold, shows a floating tile and drops onto the lesson's target. A plain tap and the
// hold-to-repeat keep working and never queue twice.
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MoveDock, ProgramStrip } from './grid';

const keys = { right: { name: 'Right', icon: createElement('svg', { 'data-icon': 'right' }) }, up: { name: 'Up', icon: 'U' } };
let root: Root | undefined; let host: HTMLDivElement; let target: HTMLDivElement;
const pointer = (type: string, x: number, y: number, extra: PointerEventInit = {}) =>
  new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: x, clientY: y, ...extra });
const key = () => host.querySelector<HTMLButtonElement>('.kit-move-key[data-key=right]')!;
const fire = async (el: Element, event: Event) => { await act(async () => { el.dispatchEvent(event); }); };
const click = async (el: HTMLElement) => fire(el, new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div'); document.body.append(host);
  target = document.createElement('div'); document.body.append(target);
  target.getBoundingClientRect = () => ({ left: 0, top: 0, right: 400, bottom: 100, width: 400, height: 100, x: 0, y: 0, toJSON: () => ({}) });
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root?.unmount()); root = undefined;
  document.body.replaceChildren(); vi.unstubAllGlobals();
});

const render = async (props: Record<string, unknown>) => act(async () => { root!.render(createElement(MoveDock, { keys, onTap: vi.fn(), ...props } as never)); });

describe('MoveDock drag to a drop target', () => {
  it('marks the dock as draggable only when the lesson gives a drop target', async () => {
    await render({});
    expect(host.querySelector('.kit-move-dock')!.hasAttribute('data-drag')).toBe(false);
    await render({ drop: { target: () => target, onDrop: vi.fn() } });
    expect(host.querySelector('.kit-move-dock')!.hasAttribute('data-drag')).toBe(true);
  });
  it('a tap (small wobble under the threshold) taps once and drops nothing', async () => {
    const onTap = vi.fn(), onDrop = vi.fn();
    await render({ onTap, drop: { target: () => target, onDrop } });
    await fire(key(), pointer('pointerdown', 200, 500));
    await fire(key(), pointer('pointermove', 205, 503));
    await fire(key(), pointer('pointerup', 205, 503));
    await click(key());
    expect(onTap).toHaveBeenCalledTimes(1); expect(onTap).toHaveBeenCalledWith('right');
    expect(onDrop).not.toHaveBeenCalled();
    expect(document.querySelector('.kit-move-drag')).toBeNull();
  });
  it('a drag onto the target drops once, shows a floating tile while dragging and swallows the trailing click', async () => {
    const onTap = vi.fn(), onDrop = vi.fn(), onDragChange = vi.fn();
    await render({ onTap, drop: { target: () => target, onDrop, onDragChange } });
    await fire(key(), pointer('pointerdown', 200, 500));
    await fire(key(), pointer('pointermove', 200, 300));
    const tile = document.querySelector<HTMLElement>('.kit-move-drag');
    expect(tile).not.toBeNull();
    expect(tile!.getAttribute('aria-hidden')).toBe('true');
    expect(tile!.querySelector('[data-icon=right]')).not.toBeNull();
    expect(tile!.style.getPropertyValue('--drag-x')).toBe('200px');
    expect(tile!.hasAttribute('data-over')).toBe(false);
    expect(onDragChange).toHaveBeenLastCalledWith({ key: 'right', over: false });
    await fire(key(), pointer('pointermove', 200, 50));
    expect(document.querySelector('.kit-move-drag')!.hasAttribute('data-over')).toBe(true);
    expect(onDragChange).toHaveBeenLastCalledWith({ key: 'right', over: true });
    await fire(key(), pointer('pointerup', 200, 50));
    await click(key());
    expect(onDrop).toHaveBeenCalledTimes(1); expect(onDrop).toHaveBeenCalledWith('right');
    expect(onTap).not.toHaveBeenCalled();
    expect(onDragChange).toHaveBeenLastCalledWith(null);
    expect(document.querySelector('.kit-move-drag')).toBeNull();
    // The next real tap is not swallowed.
    await fire(key(), pointer('pointerdown', 200, 500));
    await fire(key(), pointer('pointerup', 200, 500));
    await click(key());
    expect(onTap).toHaveBeenCalledTimes(1);
  });
  it('a drag dropped anywhere else (or cancelled) changes nothing', async () => {
    const onTap = vi.fn(), onDrop = vi.fn();
    await render({ onTap, drop: { target: () => target, onDrop } });
    await fire(key(), pointer('pointerdown', 200, 500));
    await fire(key(), pointer('pointermove', 200, 300));
    await fire(key(), pointer('pointerup', 200, 300));
    await click(key());
    await fire(key(), pointer('pointerdown', 200, 500));
    await fire(key(), pointer('pointermove', 200, 50));
    await fire(key(), pointer('pointercancel', 200, 50));
    await click(key());
    expect(onDrop).not.toHaveBeenCalled(); expect(onTap).not.toHaveBeenCalled();
    expect(document.querySelector('.kit-move-drag')).toBeNull();
  });
  it('Escape cancels a drag in progress', async () => {
    const onDrop = vi.fn();
    await render({ drop: { target: () => target, onDrop } });
    await fire(key(), pointer('pointerdown', 200, 500));
    await fire(key(), pointer('pointermove', 200, 50));
    await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    expect(document.querySelector('.kit-move-drag')).toBeNull();
    await fire(key(), pointer('pointerup', 200, 50));
    expect(onDrop).not.toHaveBeenCalled();
  });
  it('turning a hold into a drag cancels the hold (no commit) and the drop still lands once', async () => {
    const onHoldStart = vi.fn(), onHoldEnd = vi.fn(), onHoldCancel = vi.fn(), onDrop = vi.fn(), onTap = vi.fn();
    await render({ onTap, onHoldStart, onHoldEnd, onHoldCancel, holdCommitted: () => false, drop: { target: () => target, onDrop } });
    await fire(key(), pointer('pointerdown', 200, 500));
    expect(onHoldStart).toHaveBeenCalledWith('right');
    await fire(key(), pointer('pointermove', 200, 50));
    expect(onHoldCancel).toHaveBeenCalledTimes(1);
    await fire(key(), pointer('pointerup', 200, 50));
    await fire(key(), pointer('pointerleave', 200, 50));
    await click(key());
    expect(onHoldEnd).not.toHaveBeenCalled();
    expect(onDrop).toHaveBeenCalledTimes(1); expect(onTap).not.toHaveBeenCalled();
  });
  it('a hold without a drag ends once even when pointerup and pointerleave both fire', async () => {
    const onHoldEnd = vi.fn();
    await render({ onHoldStart: vi.fn(), onHoldEnd, holdCommitted: () => true, drop: { target: () => target, onDrop: vi.fn() } });
    await fire(key(), pointer('pointerdown', 200, 500));
    await fire(key(), pointer('pointerup', 200, 500));
    await fire(key(), pointer('pointerleave', 200, 500));
    expect(onHoldEnd).toHaveBeenCalledTimes(1);
  });
  it('a keyboard press (click with no pointer) still taps right after a drag', async () => {
    const onTap = vi.fn();
    await render({ onTap, drop: { target: () => target, onDrop: vi.fn() } });
    await fire(key(), pointer('pointerdown', 200, 500));
    await fire(key(), pointer('pointermove', 200, 300));
    await fire(key(), pointer('pointerup', 200, 300));
    await fire(key(), new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }));
    expect(onTap).toHaveBeenCalledTimes(1);
  });
});

describe('ProgramStrip drop indicator', () => {
  it('shows the drop state as a data attribute and says the announcement in a polite live region', async () => {
    const strip = (drop?: 'ready' | 'over', announce?: string) => act(async () => { root!.render(createElement(ProgramStrip, { steps: [], label: 'Program', playLabel: 'Play', clearLabel: 'Clear', onPlay: vi.fn(), onClear: vi.fn(), onRemove: vi.fn(), drop, announce })); });
    await strip();
    expect(host.querySelector('.kit-program')!.hasAttribute('data-drop')).toBe(false);
    const live = host.querySelector('.kit-program-live')!;
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(live.textContent).toBe('');
    await strip('ready');
    expect(host.querySelector('.kit-program')!.getAttribute('data-drop')).toBe('ready');
    await strip('over', 'Right, 1 queued');
    expect(host.querySelector('.kit-program')!.getAttribute('data-drop')).toBe('over');
    expect(host.querySelector('.kit-program-live')!.textContent).toBe('Right, 1 queued');
  });
});

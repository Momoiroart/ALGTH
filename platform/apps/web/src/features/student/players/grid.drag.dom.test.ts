// @vitest-environment jsdom
// Drag a move key from the dock into the program (PlanPlayer, ck-l4..l8) or onto the board (GridPlayer, ck-l1..l3).
// A tap queues 1, a hold queues N once, a drag to the strip queues once, a drag anywhere else queues nothing.
import { playQueue } from './knight/playQueue.test-helper';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WIN_BEAT_MS, player } from './grid';
import { HOLD_TICK_MS } from './knight/gameFeel';

let root: Root | undefined; let host: HTMLDivElement;
const realRect = Element.prototype.getBoundingClientRect;
const rect = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom, width: right - left, height: bottom - top, x: left, y: top, toJSON: () => ({}) });

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // The strip sits at the top of the scene, the board below it, the dock far below.
  Element.prototype.getBoundingClientRect = function (this: Element) {
    if (this.classList.contains('kit-program')) return rect(0, 0, 400, 100) as DOMRect;
    if (this.matches('.kit-program-strip li')) {
      const i = Array.from(this.parentElement!.children).indexOf(this);
      return rect(20 + i * 100, 20, 100 + i * 100, 80) as DOMRect;
    }
    if (this.classList.contains('kit-gamezone-scene')) return rect(0, 0, 400, 400) as DOMRect;
    // Lesson 1's program ribbon (stage kit) sits under the scene, above the dock.
    if (this.matches('.ck-source button')) return rect(170,670,230,730) as DOMRect;
    if (this.matches('.ck-track, .stage-ribbon')) return rect(0, 420, 400, 480) as DOMRect;
    return rect(0, 0, 0, 0) as DOMRect;
  };
  host = document.createElement('div'); document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root?.unmount()); root = undefined;
  Element.prototype.getBoundingClientRect = realRect;
  document.body.replaceChildren(); vi.unstubAllGlobals(); vi.useRealTimers();
});

const mount = async (slug: string, locale = 'en') => {
  const onProgress = vi.fn();
  await act(async () => root!.render(createElement(player.Player, { slug, locale, initialCode: JSON.stringify({ version: 1, complete: [], queue: [] }), note: '', onNoteChange: vi.fn(), onProgress, onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() } as never)));
  return onProgress;
};
const key = (name = 'right') => host.querySelector<HTMLButtonElement>(`.kit-move-key[data-key=${name}], .ck-source [data-key=${name}]`)!;
const pointer = (type: string, x: number, y: number) => new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 3, pointerType: 'mouse', isPrimary: true, button: 0, clientX: x, clientY: y });
const fire = async (el: Element, event: Event) => { await act(async () => { el.dispatchEvent(event); }); };
const click = (el: HTMLElement) => fire(el, new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
const tapKey = async (el: HTMLElement) => { await fire(el, pointer('pointerdown', 200, 700)); await fire(el, pointer('pointerup', 200, 700)); await click(el); };
const dragKey = async (el: HTMLElement, x: number, y: number) => {
  await fire(el, pointer('pointerdown', 200, 700));
  await fire(el, pointer('pointermove', 200, 600));
  await fire(el, pointer('pointermove', x, y));
  await fire(el, pointer('pointerup', x, y));
  await click(el);
};
const queueOf = (onProgress: ReturnType<typeof vi.fn>) => onProgress.mock.lastCall ? JSON.parse(onProgress.mock.lastCall[0].code).queue : [];
const steps = () => host.querySelectorAll('.kit-program-strip li:not([data-step=empty])').length;
const live = () => host.querySelector('.kit-program-live')!.textContent;
/** Longer than the player's clear-then-say gap. */
const ANNOUNCE_GAP = 200;

describe.each(['ck-l6'])('PlanPlayer %s drag and drop', (slug) => {
  it('a tap queues 1', async () => {
    const onProgress = await mount(slug);
    await tapKey(key());
    expect(queueOf(onProgress)).toEqual(['right']); expect(steps()).toBe(1);
  });
  it('a drag onto the program strip queues once, with the drop indicator while over it', async () => {
    const onProgress = await mount(slug);
    const el = key();
    await fire(el, pointer('pointerdown', 200, 700));
    await fire(el, pointer('pointermove', 200, 600));
    expect(host.querySelector('.kit-program')!.getAttribute('data-drop')).toBe('ready');
    await fire(el, pointer('pointermove', 200, 50));
    expect(host.querySelector('.kit-program')!.getAttribute('data-drop')).toBe('over');
    await fire(el, pointer('pointerup', 200, 50));
    await click(el);
    expect(host.querySelector('.kit-program')!.hasAttribute('data-drop')).toBe(false);
    expect(onProgress).toHaveBeenCalledTimes(1);
    expect(queueOf(onProgress)).toEqual(['right']); expect(steps()).toBe(1);
    await act(async () => { vi.advanceTimersByTime(ANNOUNCE_GAP); });
    expect(live()).toBe('Right added. 1 in plan.');
  });
  it('an identical drop after Clear is announced again', async () => {
    await mount(slug);
    await dragKey(key(), 200, 50);
    await act(async () => { vi.advanceTimersByTime(ANNOUNCE_GAP); });
    expect(live()).toBe('Right added. 1 in plan.');
    await click(host.querySelector<HTMLButtonElement>('.kit-program-controls .kit-program-clear')!);
    expect(steps()).toBe(0);
    await dragKey(key(), 200, 50);
    // The live text is emptied first, so the same words are a fresh change a screen reader reads again.
    expect(live()).toBe('');
    await act(async () => { vi.advanceTimersByTime(ANNOUNCE_GAP); });
    expect(live()).toBe('Right added. 1 in plan.');
  });
  it('a drag dropped anywhere else queues nothing', async () => {
    const onProgress = await mount(slug);
    await dragKey(key(), 200, 300);
    expect(onProgress).not.toHaveBeenCalled(); expect(steps()).toBe(0);
    expect(document.querySelector('.kit-move-drag')).toBeNull();
  });
});

describe('Court icon plan', () => {
  it('shows an insertion marker, saves one block per drop and allows delete then repeat', async () => {
    const save = await mount('ck-l4');
    const el = key();
    await fire(el, pointer('pointerdown', 200, 700));
    await fire(el, pointer('pointermove', 200, 450));
    expect(host.querySelector('.ck-track')!.hasAttribute('data-drop')).toBe(true);
    await fire(el, pointer('pointerup', 200, 450));
    await click(el);
    expect(save).toHaveBeenCalledTimes(1);
    expect(queueOf(save)).toEqual(['right']);
    expect(host.querySelector('.ck-track')!.hasAttribute('data-drop')).toBe(false);
    const live = () => host.querySelector('.ck-tally[aria-live]')!.textContent;
    expect(live()).toContain('1');
    await click(host.querySelector('.ck-bin')!);
    expect(live()).toContain('0');
    await dragKey(key(), 200, 450);
    expect(live()).toContain('1');
    await tapKey(key('push'));
    await dragKey(key(), 200, 300);
    expect(queueOf(save)).toEqual(['right','push']);
    expect(host.querySelector('.ck-ghost')).toBeNull();
  });
});

describe('PlanPlayer ck-l6 hold and repeat with drag', () => {
  it.each(['en', 'th'] as const)('announces the total after first, middle and last drops (%s)', async locale => {
    const onProgress = await mount('ck-l6', locale);
    await tapKey(key()); await tapKey(key());
    for (const [x, position, expected] of [[24, 0, ['left', 'right', 'right']], [95, 1, ['right', 'left', 'right']], [350, 2, ['right', 'right', 'left']]] as const) {
      await dragKey(key('left'), x, 50);
      await act(async () => { vi.advanceTimersByTime(ANNOUNCE_GAP); });
      expect(live()).toMatch(locale === 'en' ? /3 in plan\.$/ : /แผนมี 3 คำสั่ง$/);
      expect(queueOf(onProgress)).toEqual(expected);
      const card = host.querySelectorAll('.kit-program-strip li')[position];
      await click(card.querySelector<HTMLButtonElement>(':scope > button:last-child')!);
    }
    expect(onProgress).toHaveBeenCalledTimes(8);
  });
  it('inserts a dropped command before the block at the pointer, once', async () => {
    const onProgress = await mount('ck-l6');
    await tapKey(key());
    await dragKey(key('left'), 24, 50);
    expect(queueOf(onProgress)).toEqual(['left', 'right']);
    expect(onProgress).toHaveBeenCalledTimes(2);
  });
  it('moves a repeated block earlier with its button, preserves focus, and reloads that order', async () => {
    const onProgress = await mount('ck-l6');
    await tapKey(key());
    await click(host.querySelector<HTMLButtonElement>('[aria-label="More repeats for the next action"]')!);
    await tapKey(key('left'));
    const block = host.querySelectorAll('.kit-program-strip li')[1];
    const earlier = block.querySelector<HTMLButtonElement>('[aria-label="Move block 2 earlier"]');
    expect(earlier).not.toBeNull();
    earlier!.focus();
    await click(earlier!);
    expect(queueOf(onProgress)).toEqual([{ tap: 'left', times: 2 }, 'right']);
    expect(host.querySelectorAll('.kit-program-strip li')[0]).toBe(block);
    expect(document.activeElement).toBe(earlier);
    expect(block.querySelector('output')?.textContent).toBe('2');
    expect(host.querySelector('.ck-repeat-edits')).toBeNull();
    const initialCode = onProgress.mock.lastCall![0].code;
    await act(async () => root!.render(createElement(player.Player, { key: 'reload', slug: 'ck-l6', locale: 'en', initialCode, onProgress } as never)));
    expect([...host.querySelectorAll('.kit-program-strip li')].map(li => li.querySelector('output')?.textContent)).toEqual(['2', '1']);
  });
  it.each(['mouse', 'touch'])('reorders on a %s drop but never on cancellation', async pointerType => {
    const onProgress = await mount('ck-l6');
    await tapKey(key()); await tapKey(key('left'));
    const handle = host.querySelectorAll('[data-program-drag]')[0];
    expect(handle).toBeDefined();
    const drag = (type: string, x: number) => new PointerEvent(type, { bubbles: true, pointerId: 9, pointerType, isPrimary: true, button: 0, clientX: x, clientY: 50 });
    await fire(handle, drag('pointerdown', 40)); await fire(handle, drag('pointermove', 180));
    await fire(handle, drag('pointercancel', 180));
    expect(onProgress).toHaveBeenCalledTimes(2);
    await fire(handle, drag('pointerdown', 40)); await fire(handle, drag('pointermove', 180));
    await fire(handle, drag('pointerup', 180));
    expect(queueOf(onProgress)).toEqual(['left', 'right']);
    expect(onProgress).toHaveBeenCalledTimes(3);
  });
  it.each(['mouse', 'touch'])('scrolls a held %s reorder to an offscreen slot and stops on release or cancel', async pointerType => {
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => setTimeout(() => callback(performance.now()), 16));
    vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
    const onProgress = await mount('ck-l6');
    await tapKey(key()); await tapKey(key('left'));
    const list = host.querySelector<HTMLOListElement>('.kit-program-strip')!;
    list.getBoundingClientRect = () => rect(20, 20, 160, 80) as DOMRect;
    Object.defineProperties(list, { clientWidth: { value: 140 }, scrollWidth: { value: 240 } });
    for (const [i, card] of Array.from(list.children).entries()) {
      card.getBoundingClientRect = () => rect(20 + i * 120 - list.scrollLeft, 20, 140 + i * 120 - list.scrollLeft, 80) as DOMRect;
    }
    const drag = (type: string, x: number) => new PointerEvent(type, { bubbles: true, pointerId: 9, pointerType, isPrimary: true, button: 0, clientX: x, clientY: 50 });
    const hold = () => act(async () => { vi.advanceTimersByTime(500); });
    const first = list.querySelector('[data-program-drag]')!;
    await fire(first, drag('pointerdown', 48)); await fire(first, drag('pointermove', 156));
    await hold();
    expect(list.scrollLeft).toBeGreaterThan(44);
    expect(list.lastElementChild?.getAttribute('data-insert')).toBe('after');
    expect(onProgress).toHaveBeenCalledTimes(2);
    await fire(first, drag('pointerup', 156));
    expect(queueOf(onProgress)).toEqual(['left', 'right']);
    expect(onProgress).toHaveBeenCalledTimes(3);
    const rightEdge = list.scrollLeft;
    await hold(); expect(list.scrollLeft).toBe(rightEdge);
    const last = list.lastElementChild!.querySelector('[data-program-drag]')!;
    await fire(last, drag('pointerdown', 48)); await fire(last, drag('pointermove', 24));
    await act(async () => { vi.advanceTimersByTime(48); });
    expect(list.scrollLeft).toBeLessThan(rightEdge);
    await fire(last, drag('pointercancel', 24));
    const cancelledAt = list.scrollLeft;
    await hold(); expect(list.scrollLeft).toBe(cancelledAt);
    expect(list.querySelector('[data-insert]')).toBeNull();
    expect(onProgress).toHaveBeenCalledTimes(3);
    await fire(last, drag('pointerdown', 78)); await fire(last, drag('pointermove', 24));
    await hold();
    expect(list.firstElementChild?.getAttribute('data-insert')).toBe('before');
    await fire(last, drag('pointerup', 24));
    expect(queueOf(onProgress)).toEqual(['right', 'left']);
    expect(onProgress).toHaveBeenCalledTimes(4);
  });
  it('cancels a reorder on Escape even when focus is outside the strip', async () => {
    const onProgress = await mount('ck-l6');
    await tapKey(key()); await tapKey(key('left'));
    key().focus();
    const handle = host.querySelector('[data-program-drag]')!;
    await fire(handle, pointer('pointerdown', 40, 50));
    await fire(handle, pointer('pointermove', 180, 50));
    await fire(key(), new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await fire(handle, pointer('pointerup', 180, 50));
    expect(queueOf(onProgress)).toEqual(['right', 'left']);
    expect(onProgress).toHaveBeenCalledTimes(2);
  });
  it('cancels a held touch without saving a repeat', async () => {
    const onProgress = await mount('ck-l6');
    const touch = (type: string) => new PointerEvent(type, { bubbles: true, pointerId: 8, pointerType: 'touch', isPrimary: true });
    await fire(key(), touch('pointerdown'));
    await act(async () => { vi.advanceTimersByTime(HOLD_TICK_MS * 3); });
    expect(host.querySelector('.ck-ghost')).not.toBeNull();
    await fire(key(), touch('pointercancel'));
    expect(host.querySelector('.ck-ghost')).toBeNull();
    expect(onProgress).not.toHaveBeenCalled();
  });
  it('a hold queues N once', async () => {
    const onProgress = await mount('ck-l6');
    const el = key();
    await fire(el, pointer('pointerdown', 200, 700));
    await act(async () => { vi.advanceTimersByTime(HOLD_TICK_MS * 3); });
    expect(host.querySelector('.ck-ghost[data-ghost=end]')?.textContent).toBe('×4');
    await fire(el, pointer('pointerup', 200, 700));
    await fire(el, pointer('pointerleave', 200, 700));
    await click(el);
    expect(onProgress).toHaveBeenCalledTimes(1);
    expect(queueOf(onProgress)).toEqual([{ tap: 'right', times: 4 }]); expect(steps()).toBe(1);
  });
  it('a hold that turns into a drag drops the ghost preview and queues once with the chosen repeat count', async () => {
    const onProgress = await mount('ck-l6');
    await act(async () => { host.querySelector<HTMLButtonElement>('button[aria-label="More repeats for the next action"]')!.click(); });
    expect(host.querySelector('.ck-repeat-count output')!.textContent).toBe('2');
    const el = key();
    await fire(el, pointer('pointerdown', 200, 700));
    await act(async () => { vi.advanceTimersByTime(HOLD_TICK_MS * 2); });
    expect(host.querySelector('.ck-ghost')).not.toBeNull();
    await fire(el, pointer('pointermove', 200, 600));
    expect(host.querySelector('.ck-ghost')).toBeNull();
    await act(async () => { vi.advanceTimersByTime(HOLD_TICK_MS * 3); });
    expect(host.querySelector('.ck-ghost')).toBeNull();
    await fire(el, pointer('pointermove', 200, 50));
    await fire(el, pointer('pointerup', 200, 50));
    await click(el);
    expect(onProgress).toHaveBeenCalledTimes(1);
    expect(queueOf(onProgress)).toEqual([{ tap: 'right', times: 2 }]);
  });
  it('a drop with repeat 4 announces the ×4', async () => {
    const onProgress = await mount('ck-l6');
    const more = host.querySelector<HTMLButtonElement>('button[aria-label="More repeats for the next action"]')!;
    for (let i = 0; i < 3; i++) await act(async () => { more.click(); });
    expect(host.querySelector('.ck-repeat-count output')!.textContent).toBe('4');
    await dragKey(key(), 200, 50);
    expect(queueOf(onProgress)).toEqual([{ tap: 'right', times: 4 }]);
    await act(async () => { vi.advanceTimersByTime(ANNOUNCE_GAP); });
    expect(live()).toBe('Right ×4 added. 1 in plan.');
  });
});

describe('GridPlayer ck-l1 editable queue', () => {
  const blocks = () => [...host.querySelectorAll('.ck-track button')].map(b => b.getAttribute('data-key'));
  it('queues once for a tap or a drop, cancels an outside drop and stops repeating on release', async () => {
    const save = await mount('ck-l1');
    await tapKey(key());
    await dragKey(key(), 200, 900);
    expect(blocks()).toEqual(['right']);
    await dragKey(key(), 200, 450);
    expect(blocks()).toHaveLength(2);
    await fire(key(), pointer('pointerdown', 200, 700));
    await act(async () => { vi.advanceTimersByTime(299); });
    expect(blocks()).toHaveLength(2);
    await act(async () => { vi.advanceTimersByTime(181); });
    expect(blocks()).toHaveLength(4);
    await fire(key(), pointer('pointerup', 200, 700));
    await click(key());
    await act(async () => { vi.advanceTimersByTime(500); });
    expect(blocks()).toHaveLength(4);
    expect(save).not.toHaveBeenCalled();
  });
  it('runs only on Play and clears the plan on Replay', async () => {
    await mount('ck-l1');
    for (let i = 0; i < 6; i++) await tapKey(key());
    expect(blocks()).toHaveLength(6);
    expect(host.querySelector('.ck-after')).toBeNull();
    await playQueue(host);
    await act(async () => { vi.advanceTimersByTime(WIN_BEAT_MS); });
    await act(async () => host.querySelector<HTMLButtonElement>('.ck-after-actions button:last-child')!.click());
    expect(blocks()).toEqual([]);
  });
});

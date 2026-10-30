import { document as page, find, removeDom, resetDom, settle } from '../scratch-dom.test-helper.ts';
import { act, createElement, useRef, useState, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { boxScrolls, useScrollStop } from './scrollStop.ts';
import { ChoiceCard } from './ChoiceCard.tsx';
import { pyCopy } from '../pysteps/copy.ts';

// axe scrollable-region-focusable (28 Oct): a capped box is a tab stop only while its content is bigger than it shows.
const size = (scrollWidth: number, clientWidth: number, scrollHeight: number, clientHeight: number) => ({ scrollWidth, clientWidth, scrollHeight, clientHeight });

describe('boxScrolls', () => {
  it('is false when the content fits or is within 2px tolerance, true when it outgrows by >= 2px', () => {
    expect(boxScrolls(size(100, 100, 50, 50))).toBe(false);
    expect(boxScrolls(size(80, 100, 40, 50))).toBe(false);
    expect(boxScrolls(size(100, 100, 51, 50))).toBe(false); // 1px: within tolerance
    expect(boxScrolls(size(100, 100, 52, 50))).toBe(true);  // 2px: scrolls
    expect(boxScrolls(size(101, 100, 50, 50))).toBe(false); // 1px: within tolerance
    expect(boxScrolls(size(102, 100, 50, 50))).toBe(true);  // 2px: scrolls
  });

  it('ignores a folded tray (.py-verdict 1px clipped box with overflow:hidden)', () => {
    const folded = {
      scrollWidth: 200, clientWidth: 1, scrollHeight: 1, clientHeight: 1,
      style: { overflow: 'hidden' },
    };
    expect(boxScrolls(folded)).toBe(false);
  });
});

// The hook on the course's fake DOM: no layout, so each test sets the box's sizes and fires the ResizeObserver itself.
let root: Root | null = null;
let observers: { fire: () => void; nodes: unknown[]; off: boolean }[] = [];
beforeEach(() => {
  observers = [];
  vi.stubGlobal('ResizeObserver', class {
    readonly me = { fire: () => {}, nodes: [] as unknown[], off: false };
    constructor(fire: () => void) { this.me.fire = fire; observers.push(this.me); }
    observe(node: unknown) { this.me.nodes.push(node); }
    disconnect() { this.me.off = true; }
  });
});
afterEach(async () => { await act(async () => root?.unmount()); root = null; resetDom(); vi.unstubAllGlobals(); });
afterAll(removeDom);

function RefBox({ content }: { content: string }) {
  const box = useRef<HTMLDivElement>(null); const scrolls = useScrollStop(box, content);
  return createElement('div', { ref: box, id: 'box', tabIndex: scrolls ? 0 : undefined }, content);
}
/** The other way in: the element itself, kept in state by a callback ref (VerdictTray's verdict box). */
function SlotBox({ content }: { content: string }) {
  const [el, setEl] = useState<HTMLDivElement | null>(null); const scrolls = useScrollStop(el, content);
  return createElement('div', { ref: setEl, id: 'box', tabIndex: scrolls ? 0 : undefined }, content);
}
const mount = async (box: (props: { content: string }) => ReactElement, content: string) => {
  root ??= createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(box, { content })); await settle(); });
};
const el = () => find(node => node.getAttribute('id') === 'box')!;
const resize = async (sizes: ReturnType<typeof size>) => {
  Object.assign(el(), sizes);
  await act(async () => { for (const each of observers.filter(one => !one.off)) each.fire(); await settle(); });
};

describe('useScrollStop', () => {
  for (const [name, box] of [['a ref', RefBox], ['an element kept in state', SlotBox]] as const) {
    it(`(${name}) adds the tab stop when the content outgrows the box and drops it when it fits again`, async () => {
      await mount(box, 'short');
      expect(el().getAttribute('tabindex')).toBeNull();
      const live = observers.filter(one => !one.off);
      expect(live).toHaveLength(1);
      expect(live[0]!.nodes).toEqual([el()]);
      await resize(size(100, 100, 300, 100));
      expect(el().getAttribute('tabindex')).toBe('0');
      await resize(size(100, 100, 100, 100));
      expect(el().getAttribute('tabindex')).toBeNull();
      await resize(size(400, 100, 100, 100)); // a long code line: it scrolls sideways
      expect(el().getAttribute('tabindex')).toBe('0');
    });
  }

  it('does not give a folded tray (overflow: hidden, 1px box) a tab stop', async () => {
    await mount(SlotBox, 'a long verdict reason text');
    el().style.overflow = 'hidden';
    await resize(size(300, 1, 1, 1));
    expect(el().getAttribute('tabindex')).toBeNull();
  });

  it('watches each child once, so a body opening inside the box measures it again', async () => {
    await mount(RefBox, 'short');
    const child = page.createElement('p');
    Object.defineProperty(el(), 'children', { value: [child], configurable: true });
    await resize(size(100, 100, 100, 100));
    await resize(size(100, 100, 100, 100));
    expect(observers.find(one => !one.off)!.nodes.filter(node => node === child)).toHaveLength(1);
  });

  it('measures again when its content changes, and stops watching when the box goes', async () => {
    await mount(RefBox, 'short');
    Object.assign(el(), size(100, 100, 300, 100));
    await mount(RefBox, 'a much longer reason');
    expect(el().getAttribute('tabindex')).toBe('0');
    await act(async () => root?.unmount()); root = null;
    expect(observers.every(one => one.off)).toBe(true);
  });

  it('an option\'s scrolling code is a tab stop with no name of its own, so the radio is still named by the code (Relief 29 Oct 17:03)', async () => {
    const ask = { kind: 'choice' as const, mode: 'program' as const, options: ['a', 'b'].map(id => ({ id, code: `print("${id} is a long line")\n`, note: { en: id, th: id } })) };
    root ??= createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    await act(async () => { root!.render(createElement(ChoiceCard, { id: 'x', ask, picked: new Set<string>(), onPick: () => {}, notes: new Set<string>(), locale: 'en', t: pyCopy.en, disabled: false })); await settle(); });
    type Node = { nodeName: string; childNodes: Node[]; parentNode: Node | null; textContent: string; getAttribute?: (name: string) => string | null };
    const under = (node: Node): Node[] => node.childNodes.flatMap(child => [child, ...under(child)]);
    const codes = under(page.body as unknown as Node).filter(node => node.nodeName === 'CODE') as unknown as ReturnType<typeof el>[];
    expect(codes).toHaveLength(2);
    for (const code of codes) Object.assign(code, size(600, 300, 40, 40));
    await act(async () => { for (const each of observers.filter(one => !one.off)) each.fire(); await settle(); });
    for (const [k, code] of codes.entries()) {
      expect(code.getAttribute('tabindex')).toBe('0');
      expect([code.getAttribute('role'), code.getAttribute('aria-label')]).toEqual([null, null]);
      let label = code.parentNode as unknown as Node | null; while (label && label.nodeName !== 'LABEL') label = label.parentNode;
      expect(label!.textContent).toContain(`print("${'ab'[k]} is a long line")`);
      expect(under(label!).some(node => node.nodeName === 'INPUT')).toBe(true);
      // nothing in the label names itself (that name would stand in for its text in the radio's name)
      expect(under(label!).filter(node => node.getAttribute?.('aria-label'))).toEqual([]);
    }
  });

  it('without ResizeObserver it still measures once per content', async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    await mount(RefBox, 'short');
    expect(el().getAttribute('tabindex')).toBeNull();
    Object.assign(el(), size(100, 100, 300, 100));
    await mount(RefBox, 'longer');
    expect(el().getAttribute('tabindex')).toBe('0');
  });
});

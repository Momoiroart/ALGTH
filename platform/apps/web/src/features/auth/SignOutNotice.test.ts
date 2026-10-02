import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SIGN_OUT_NOTICE_DELAY_MS, SignOutNotice } from './LoginPage';

// Relief's 2 Oct 01:39 P3 #4, 02:46 P3 #1 and 12:15 P3 #1: the offline sign-out notice's spoken region is put on the
// page EMPTY and filled after mount, so a screen reader announces it (a region inserted already filled may not be read),
// while its visible copy shows at once. The web tests run in Node without a DOM library, so this file brings just enough
// DOM for React to mount the notice's two paragraphs, and records what each inserted node held at the moment it was
// inserted. Synthetic values only.
const HTML = 'http://www.w3.org/1999/xhtml';
class FakeNode {
  childNodes: FakeNode[] = [];
  parentNode: FakeNode | null = null;
  nodeValue: string | null = null;
  attributes: Record<string, string> = {};
  className = '';
  readonly namespaceURI = HTML;
  /** The text of each child at the moment it was inserted. */
  inserted: string[] = [];
  constructor(readonly nodeType: number, readonly nodeName: string, readonly ownerDocument: FakeDocument | null) {}
  get tagName() { return this.nodeName; }
  get firstChild() { return this.childNodes[0] ?? null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] ?? null; }
  get nextSibling() { const siblings = this.parentNode?.childNodes; return siblings ? siblings[siblings.indexOf(this) + 1] ?? null : null; }
  appendChild(child: FakeNode) { return this.insertBefore(child, null); }
  insertBefore(child: FakeNode, before: FakeNode | null) {
    child.parentNode?.removeChild(child);
    const at = before ? this.childNodes.indexOf(before) : -1;
    if (at < 0) this.childNodes.push(child); else this.childNodes.splice(at, 0, child);
    child.parentNode = this;
    this.inserted.push(child.textContent);
    return child;
  }
  removeChild(child: FakeNode) { this.childNodes.splice(this.childNodes.indexOf(child), 1); child.parentNode = null; return child; }
  setAttribute(name: string, value: unknown) { this.attributes[name] = String(value); }
  removeAttribute(name: string) { delete this.attributes[name]; }
  getAttribute(name: string) { return this.attributes[name] ?? null; }
  addEventListener() {}
  removeEventListener() {}
  get textContent(): string { return this.nodeType === 3 ? this.nodeValue ?? '' : this.childNodes.map(child => child.textContent).join(''); }
  set textContent(text: string) {
    for (const child of [...this.childNodes]) this.removeChild(child);
    if (text) { const node = new FakeNode(3, '#text', this.ownerDocument); node.nodeValue = String(text); this.childNodes.push(node); node.parentNode = this; }
  }
}
class FakeDocument extends FakeNode {
  constructor() { super(9, '#document', null); }
  createElement(tag: string) { return new FakeNode(1, tag.toUpperCase(), this); }
  createElementNS(_ns: string, tag: string) { return this.createElement(tag); }
  createTextNode(text: string) { const node = new FakeNode(3, '#text', this); node.nodeValue = text; return node; }
}

let root: Root | undefined;
let container: FakeNode;
const A = 'Signed out on this device. (synthetic)';
const B = 'ออกจากระบบบนเครื่องนี้แล้ว (synthetic)';
async function render(notice: 'offline' | null, text = A) {
  await act(async () => { root!.render(createElement(SignOutNotice, { notice, text })); });
}
/** What the eye sees (aria-hidden) and what a screen reader hears (the visually hidden status region). */
const visible = () => container.childNodes.find(node => (node.attributes.class ?? node.className) === 'auth-notice');
const spoken = () => container.childNodes.find(node => node.attributes.role === 'status')!;
/** Lets time pass (Relief's 03:38 P3 #2: the spoken part is filled a frame plus about 200 ms after mount). */
async function wait(ms: number) { await act(async () => { vi.advanceTimersByTime(ms); }); }

describe('the offline sign-out notice (Relief 01:39 P3 #4, 02:46 P3 #1, 12:15 P3 #1-2)', () => {
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {} });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    container = new FakeDocument().createElement('div');
    root = createRoot(container as unknown as HTMLElement);
  });
  afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('shows the visible copy at once (aria-hidden), while the spoken region is put on the page empty and filled after the delay', async () => {
    await render('offline');
    expect(visible()?.textContent, 'seen at once, so the form never jumps later').toBe(A);
    expect(visible()?.attributes['aria-hidden']).toBe('true');
    const region = spoken();
    expect(region.nodeName).toBe('P');
    expect(region.attributes.class ?? region.className, 'React 19 sets class as an attribute').toBe('auth-sr-only');
    expect(region.textContent, 'still empty just after mount').toBe('');
    await wait(SIGN_OUT_NOTICE_DELAY_MS - 1);
    expect(region.textContent).toBe('');
    await wait(1);
    expect(region.textContent, 'filled after mount, so it is announced').toBe(A);
    expect(container.inserted, 'the copy came with its words; the region came empty').toEqual([A, '']);
  });

  it('without the notice nothing is shown, and the spoken region stays empty, even after twice the delay', async () => {
    await render(null);
    expect(visible()).toBeUndefined();
    expect(spoken().textContent).toBe('');
    await wait(2 * SIGN_OUT_NOTICE_DELAY_MS);
    expect(spoken().textContent).toBe('');
    expect(container.inserted).toEqual(['']);
  });

  it('a new text (a language switch) replaces both at once once the region speaks; before that, the region waits for the new one', async () => {
    await render('offline', A);
    await wait(SIGN_OUT_NOTICE_DELAY_MS);
    expect(spoken().textContent).toBe(A);
    await render('offline', B);
    expect(visible()?.textContent).toBe(B);
    expect(spoken().textContent, 'at once: the region already speaks').toBe(B);
    await render(null);
    await render('offline', A);
    await wait(SIGN_OUT_NOTICE_DELAY_MS - 50);
    await render('offline', B);
    expect(visible()?.textContent).toBe(B);
    await wait(SIGN_OUT_NOTICE_DELAY_MS - 1);
    expect(spoken().textContent, 'never the old text').toBe('');
    await wait(1);
    expect(spoken().textContent).toBe(B);
  });

  it('the notice ending empties both at once, and nothing fills later', async () => {
    await render('offline');
    await wait(SIGN_OUT_NOTICE_DELAY_MS);
    await render(null);
    expect(visible()).toBeUndefined();
    expect(spoken().textContent, 'emptied at once').toBe('');
    await wait(2 * SIGN_OUT_NOTICE_DELAY_MS);
    expect(spoken().textContent).toBe('');
    expect(container.inserted.filter(text => text === ''), 'the same spoken region throughout, inserted once').toHaveLength(1);
  });

  it('a notice that ends before the delay never fills the region', async () => {
    await render('offline');
    await wait(SIGN_OUT_NOTICE_DELAY_MS - 50);
    await render(null);
    await wait(2 * SIGN_OUT_NOTICE_DELAY_MS);
    expect(spoken().textContent).toBe('');
  });

  it('the delay is at least 200 ms: a frame plus about 200 ms, so assistive technology meets the region empty first (Relief 03:38 P3 #2)', () => {
    expect(SIGN_OUT_NOTICE_DELAY_MS).toBeGreaterThanOrEqual(200);
  });
});

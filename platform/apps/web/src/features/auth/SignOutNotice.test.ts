import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SIGN_OUT_NOTICE_DELAY_MS, SignOutNotice } from './LoginPage';

// Relief's 2 Oct 01:39 P3 #4 and 02:46 P3 #1: the offline sign-out notice's live region is put on the page EMPTY and
// filled after mount, so a screen reader announces it (a region inserted already filled may not be read). The web tests
// run in Node without a DOM library, so this file brings just enough DOM for React to mount one paragraph, and records
// what each inserted node held at the moment it was inserted. Synthetic values only.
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
async function render(notice: 'offline' | null, text = 'Signed out on this device. (synthetic)') {
  await act(async () => { root!.render(createElement(SignOutNotice, { notice, text })); });
  return container.firstChild!;
}
/** Lets the notice's delay pass (Relief's 03:38 P3 #2: filled a frame plus about 200 ms after mount). */
async function wait(ms: number) { await act(async () => { vi.advanceTimersByTime(ms); }); }

describe('the offline sign-out notice region (Relief 01:39 P3 #4, 02:46 P3 #1)', () => {
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {} });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    container = new FakeDocument().createElement('div');
    root = createRoot(container as unknown as HTMLElement);
  });
  afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('is inserted empty, stays empty for the delay, then is filled, so it is announced', async () => {
    const region = await render('offline');
    expect(region.textContent, 'still empty just before the delay ends').toBe('');
    await wait(SIGN_OUT_NOTICE_DELAY_MS - 1);
    expect(region.textContent).toBe('');
    await wait(1);
    expect(region.nodeName).toBe('P');
    expect(region.attributes.role).toBe('status');
    expect(region.attributes.class ?? region.className, 'React 19 sets class as an attribute').toBe('auth-notice');
    expect(container.inserted, 'empty at the moment it was put on the page').toEqual(['']);
    expect(region.textContent, 'filled after mount').toBe('Signed out on this device. (synthetic)');
  });

  it('stays empty without the notice, and empties again when the notice ends', async () => {
    let region = await render(null);
    expect(region.attributes.role).toBe('status');
    expect(region.textContent).toBe('');
    region = await render('offline');
    await wait(SIGN_OUT_NOTICE_DELAY_MS);
    expect(region.textContent).toBe('Signed out on this device. (synthetic)');
    region = await render(null);
    expect(region.textContent, 'emptied at once').toBe('');
    expect(container.inserted, 'the same region throughout, inserted once').toEqual(['']);
  });

  it('a notice that ends before the delay never fills the region', async () => {
    const region = await render('offline');
    await wait(SIGN_OUT_NOTICE_DELAY_MS - 50);
    await render(null);
    await wait(100);
    expect(region.textContent).toBe('');
  });
});

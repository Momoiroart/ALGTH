// A small fake DOM for the scratch paper's player tests (scratch-paper.test.ts; Claude's fix round 1, 3 Oct): only what
// React DOM needs to mount the player, plus focus and getElementById. It is not a browser: no events are dispatched
// (tests call React's handlers), no layout, no CSS. Not a test file itself (vitest runs *.test.ts only). It sets the
// window when it loads, so import it before react-dom/client, which looks for one when it starts.
// The POSN course keeps its own (the apps/web harness, payDialogTestDom, is another team's lane).

// Elements that take focus without a tabindex.
const FOCUSABLE = ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY'];

class FakeNode {
  parentNode: FakeNode | null = null;
  childNodes: FakeNode[] = [];
  nodeValue: string | null = null;
  constructor(readonly nodeType: number, readonly nodeName: string, readonly ownerDocument: FakeDocument | null) {}
  get page(): FakeDocument { return this.ownerDocument ?? (this as unknown as FakeDocument); }
  get firstChild(): FakeNode | null { return this.childNodes[0] ?? null; }
  get lastChild(): FakeNode | null { return this.childNodes[this.childNodes.length - 1] ?? null; }
  get nextSibling(): FakeNode | null { const siblings = this.parentNode?.childNodes; return siblings ? siblings[siblings.indexOf(this) + 1] ?? null : null; }
  get parentElement(): FakeNode | null { return this.parentNode?.nodeType === 1 ? this.parentNode : null; }
  getRootNode(): FakeNode { let root: FakeNode = this; while (root.parentNode) root = root.parentNode; return root; }
  get isConnected(): boolean { return this.getRootNode().nodeType === 9; }
  contains(other: FakeNode | null) { for (let at = other; at; at = at.parentNode) if (at === this) return true; return false; }
  appendChild(child: FakeNode) { return this.insertBefore(child, null); }
  insertBefore(child: FakeNode, before: FakeNode | null) {
    child.parentNode?.removeChild(child);
    const at = before ? this.childNodes.indexOf(before) : -1;
    if (at < 0) this.childNodes.push(child); else this.childNodes.splice(at, 0, child);
    child.parentNode = this;
    return child;
  }
  removeChild(child: FakeNode) {
    this.childNodes.splice(this.childNodes.indexOf(child), 1);
    child.parentNode = null;
    // As in a browser: focus falls back to the body when the focused element leaves the page.
    if (child.contains(this.page.activeElement)) this.page.activeElement = this.page.body;
    return child;
  }
  get textContent(): string {
    return this.nodeType === 1 || this.nodeType === 9 ? this.childNodes.map(child => child.textContent).join('') : this.nodeValue ?? '';
  }
  set textContent(text: string) {
    for (const child of [...this.childNodes]) this.removeChild(child);
    if (text) this.appendChild(this.page.createTextNode(String(text)));
  }
  // React DOM listens on the root; these tests call its handlers directly, so nothing is ever dispatched.
  addEventListener() {}
  removeEventListener() {}
}

class FakeElement extends FakeNode {
  readonly attributes = new Map<string, string>();
  readonly style: Record<string, unknown> = { setProperty() {}, removeProperty() {} };
  namespaceURI = 'http://www.w3.org/1999/xhtml';
  value = '';
  // Structural children only; this does not implement layout or browser measurement.
  get children(): FakeElement[] { return this.childNodes.filter((child): child is FakeElement => child instanceof FakeElement); }
  // An input's caret (the scratch paper puts it after a paste; fix round 2).
  selectionStart: number | null = null;
  selectionEnd: number | null = null;
  constructor(readonly tagName: string, ownerDocument: FakeDocument) { super(1, tagName, ownerDocument); }
  setSelectionRange(start: number, end: number) { this.selectionStart = start; this.selectionEnd = end; }
  getAttribute(name: string) { return this.attributes.get(name) ?? null; }
  hasAttribute(name: string) { return this.attributes.has(name); }
  setAttribute(name: string, value: string) { this.attributes.set(name, String(value)); }
  removeAttribute(name: string) { this.attributes.delete(name); }
  focus() {
    const takesFocus = this.hasAttribute('tabindex') || (FOCUSABLE.includes(this.tagName) && !this.hasAttribute('disabled'));
    if (takesFocus && this.isConnected) this.page.activeElement = this;
  }
  blur() { if (this.page.activeElement === this) this.page.activeElement = this.page.body; }
  // The confirm <dialog> (Practise again). A browser's close() queues a close event that React hands to onClose; with
  // no events here, the helper calls onClose itself.
  get open() { return this.hasAttribute('open'); }
  showModal() { this.setAttribute('open', ''); }
  close() { if (!this.open) return; this.removeAttribute('open'); queueMicrotask(() => reactProps(this).onClose?.()); }
  // What the player asks of the page around it (scrolling a box into view, its sticky strip): nothing to measure here.
  querySelector() { return null; }
  querySelectorAll() { return []; }
  closest() { return null; }
  scrollIntoView() {}
  getBoundingClientRect() { return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }; }
}

class FakeDocument extends FakeNode {
  activeElement: FakeElement | null = null;
  defaultView: unknown = null;
  readonly documentElement: FakeElement;
  readonly body: FakeElement;
  constructor() {
    super(9, '#document', null);
    this.documentElement = this.appendChild(new FakeElement('HTML', this)) as FakeElement;
    this.documentElement.appendChild(new FakeElement('HEAD', this));
    this.body = this.documentElement.appendChild(new FakeElement('BODY', this)) as FakeElement;
    this.activeElement = this.body;
  }
  createElement(tag: string) { return new FakeElement(tag.toUpperCase(), this); }
  createElementNS(namespace: string, tag: string) { const element = new FakeElement(tag, this); element.namespaceURI = namespace; return element; }
  createTextNode(text: string) { const node = new FakeNode(3, '#text', this); node.nodeValue = text; return node; }
  createComment(text: string) { const node = new FakeNode(8, '#comment', this); node.nodeValue = text; return node; }
  getElementById(id: string) { return find(element => element.getAttribute('id') === id); }
}

export const document = new FakeDocument();
const window = {
  document, HTMLIFrameElement: class {}, event: undefined as unknown, innerHeight: 800,
  location: { href: 'http://localhost/', origin: 'http://localhost', protocol: 'http:' },
  addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; },
};
document.defaultView = window;
// The code view measures on the next frame.
const GLOBALS = {
  window, document, IS_REACT_ACT_ENVIRONMENT: true,
  requestAnimationFrame: (callback: () => void) => setTimeout(callback, 0), cancelAnimationFrame: (frame: ReturnType<typeof setTimeout>) => clearTimeout(frame),
};
Object.assign(globalThis, GLOBALS);

export type PageElement = FakeElement;
const elementsIn = (root: FakeNode): FakeElement[] => root.childNodes.flatMap(child => (child instanceof FakeElement ? [child, ...elementsIn(child)] : []));
/** The first element in the page that passes `test`, in document order. */
export function find(test: (element: FakeElement) => boolean): FakeElement | null { return elementsIn(document.body).find(test) ?? null; }
/** The props React gave an element: its handlers (onChange, onKeyDown …) and controlled value. */
export function reactProps(element: FakeElement | null): Record<string, any> {
  if (!element) throw new Error('Missing fake element');
  const key = Object.keys(element).find(name => name.startsWith('__reactProps$'));
  if (!key) throw new Error('Element has no React props');
  return (element as unknown as Record<string, Record<string, any>>)[key]!;
}
/** Lets React's effects and scheduled work run. */
export const settle = async () => { for (let i = 0; i < 4; i++) await new Promise(resolve => setTimeout(resolve, 0)); };
export function resetDom() {
  for (const child of [...document.body.childNodes]) document.body.removeChild(child);
  document.activeElement = document.body;
}
export function removeDom() { for (const key of Object.keys(GLOBALS)) Reflect.deleteProperty(globalThis, key); }

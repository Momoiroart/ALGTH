// Isolated React DOM harness, adapted from ClassesTabRetry.test.ts. It models native close
// events and focus loss on unmount; it is not browser, focus-trap or visual acceptance.
export const dom = (() => {
  type FakeEvent = {
    type: string; bubbles: boolean; button: number; timeStamp: number; defaultPrevented: boolean;
    target: FakeNode | null; currentTarget: FakeNode | null; preventDefault(): void; stopPropagation(): void;
  };
  type Listener = { type: string; fn: (event: FakeEvent) => void; capture: boolean };
  const captureOf = (options?: boolean | { capture?: boolean }) => typeof options === 'boolean' ? options : !!options?.capture;
  // Elements that take focus without a tabindex (a closed <details> is not modelled).
  const FOCUSABLE = ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY'];

  class FakeNode {
    parentNode: FakeNode | null = null;
    childNodes: FakeNode[] = [];
    nodeValue: string | null = null;
    listeners: Listener[] = [];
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
      return this.nodeType === 1 || this.nodeType === 9 ? this.childNodes.map((child) => child.textContent).join('') : this.nodeValue ?? '';
    }
    set textContent(text: string) {
      for (const child of [...this.childNodes]) this.removeChild(child);
      if (text) this.appendChild(this.page.createTextNode(String(text)));
    }
    addEventListener(type: string, fn: (event: FakeEvent) => void, options?: boolean | { capture?: boolean }) {
      this.listeners.push({ type, fn, capture: captureOf(options) });
    }
    removeEventListener(type: string, fn: (event: FakeEvent) => void, options?: boolean | { capture?: boolean }) {
      this.listeners = this.listeners.filter((listener) => listener.type !== type || listener.fn !== fn || listener.capture !== captureOf(options));
    }
    dispatchEvent(event: FakeEvent) {
      let stopped = false;
      event.target = this;
      event.stopPropagation = () => { stopped = true; };
      const path: FakeNode[] = [];
      for (let at: FakeNode | null = this; at; at = at.parentNode) path.push(at);
      const phase = (nodes: FakeNode[], capture: boolean) => {
        for (const node of nodes) {
          if (stopped) return;
          event.currentTarget = node;
          for (const listener of node.listeners.filter((item) => item.type === event.type && item.capture === capture)) listener.fn.call(node, event);
        }
      };
      phase([...path].reverse(), true);
      phase(event.bubbles ? path : [this], false);
      return !event.defaultPrevented;
    }
  }

  class FakeElement extends FakeNode {
    readonly attributes = new Map<string, string>();
    readonly style: Record<string, unknown> = { setProperty() {}, removeProperty() {} };
    namespaceURI = 'http://www.w3.org/1999/xhtml';
    value = '';
    checked = false;
    showCalls = 0;
    closeCalls = 0;
    get open() { return this.hasAttribute('open'); }
    showModal() { this.showCalls++; this.setAttribute('open', ''); }
    close() {
      if (!this.open) return;
      this.closeCalls++;
      this.removeAttribute('open');
      // Native close queues an event. Unmounting alone does not synthesize one.
      queueMicrotask(() => this.dispatchEvent(event('close', false)));
    }
    escape() { const cancelled = !this.dispatchEvent(event('cancel', false)); if (!cancelled) this.close(); }

    constructor(readonly tagName: string, ownerDocument: FakeDocument) { super(1, tagName, ownerDocument); }
    // Native selects expose their option descendants; the class browser now renders
    // filters even for an empty org. React needs this collection during mounting.
    get options(): FakeElement[] {
      return this.childNodes.flatMap(child => child instanceof FakeElement
        ? child.tagName === 'OPTION' ? [child] : child.options : []);
    }
    getAttribute(name: string) { return this.attributes.get(name) ?? null; }
    // Small native surface used when catalog dialogs restore their trigger.
    get dataset() { return Object.fromEntries([...this.attributes].filter(([key]) => key.startsWith('data-'))
      .map(([key, value]) => [key.slice(5).replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()), value])); }
    querySelectorAll(selector: string): FakeElement[] {
      if (!/^[a-z]+$/i.test(selector)) throw new Error(`Unsupported synthetic selector: ${selector}`);
      return this.childNodes.flatMap(child => child instanceof FakeElement
        ? [...(child.tagName === selector.toUpperCase() ? [child] : []), ...child.querySelectorAll(selector)] : []);
    }
    hasAttribute(name: string) { return this.attributes.has(name); }
    setAttribute(name: string, value: string) {
      this.attributes.set(name, String(value));
      // As in a browser: a focused control that becomes disabled loses focus to the body.
      if (name === 'disabled' && this.page.activeElement === this) this.page.activeElement = this.page.body;
    }
    removeAttribute(name: string) { this.attributes.delete(name); }
    focus() {
      const takesFocus = (this.tagName === 'A' && this.hasAttribute('href')) || this.hasAttribute('tabindex') || (FOCUSABLE.includes(this.tagName) && !this.hasAttribute('disabled'));
      if (takesFocus && this.isConnected) this.page.activeElement = this;
    }
    blur() { if (this.page.activeElement === this) this.page.activeElement = this.page.body; }
    scrollIntoView() {}
  }

  class FakeDocument extends FakeNode {
    activeElement: FakeElement | null = null;
    defaultView: unknown = null;
    readonly documentElement: FakeElement;
    readonly head: FakeElement;
    readonly body: FakeElement;
    constructor() {
      super(9, '#document', null);
      this.documentElement = this.appendChild(new FakeElement('HTML', this)) as FakeElement;
      this.head = this.documentElement.appendChild(new FakeElement('HEAD', this)) as FakeElement;
      this.body = this.documentElement.appendChild(new FakeElement('BODY', this)) as FakeElement;
      this.activeElement = this.body;
    }
    getElementById(id: string) {
      const walk = (node: FakeNode): FakeElement[] => node.childNodes.flatMap(child => child instanceof FakeElement ? [child, ...walk(child)] : []);
      return walk(this.body).find(e => e.getAttribute('id') === id) ?? null;
    }
    createElement(tag: string) { return new FakeElement(tag.toUpperCase(), this); }
    createElementNS(namespace: string, tag: string) { const element = new FakeElement(tag, this); element.namespaceURI = namespace; return element; }
    createTextNode(text: string) { const node = new FakeNode(3, '#text', this); node.nodeValue = text; return node; }
    createComment(text: string) { const node = new FakeNode(8, '#comment', this); node.nodeValue = text; return node; }
  }

  const document = new FakeDocument();
  const window = {
    document, HTMLIFrameElement: class {}, event: undefined as unknown,
    location: { href: 'http://localhost/', origin: 'http://localhost', protocol: 'http:' },
    addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; },
  };
  document.defaultView = window;
  // Set before React DOM and the query library load: both look for a window when they start.
  Object.assign(globalThis, { window, document, IS_REACT_ACT_ENVIRONMENT: true });
  const click = (): FakeEvent => ({
    type: 'click', bubbles: true, button: 0, timeStamp: Date.now(), defaultPrevented: false, target: null, currentTarget: null,
    preventDefault() { this.defaultPrevented = true; }, stopPropagation() {},
  });
  function event(type: string, bubbles = true): FakeEvent { return { ...click(), type, bubbles }; }
  Object.assign(globalThis, {
    requestAnimationFrame: (callback: () => void) => setTimeout(callback, 0),
    cancelAnimationFrame: (id: ReturnType<typeof setTimeout>) => clearTimeout(id),
  });
  return { document, click, event, FakeNode, FakeElement };

})();

export type PageElement = InstanceType<typeof dom.FakeElement>;
export const elementsIn = (root: InstanceType<typeof dom.FakeNode>): PageElement[] =>
  root.childNodes.flatMap(child => child instanceof dom.FakeElement ? [child, ...elementsIn(child)] : []);
export const find = (test: (element: PageElement) => boolean) => elementsIn(dom.document.body).find(test) ?? null;
export function reactProps(element: PageElement | null): Record<string, any> {
  if (!element) throw new Error('Missing synthetic element');
  const key = Object.keys(element).find(name => name.startsWith('__reactProps$'));
  if (!key) throw new Error('Element has no React props');
  return (element as unknown as Record<string, Record<string, any>>)[key]!;
}
export const settle = async () => { for (let i = 0; i < 4; i++) await new Promise(resolve => setTimeout(resolve, 0)); };
export function resetDom() {
  for (const child of [...dom.document.body.childNodes]) dom.document.body.removeChild(child);
  dom.document.activeElement = dom.document.body;
}
export function removeDom() {
  for (const key of ['window', 'document', 'IS_REACT_ACT_ENVIRONMENT', 'requestAnimationFrame', 'cancelAnimationFrame']) Reflect.deleteProperty(globalThis, key);
}

// Just enough DOM for React to mount a few elements in the web tests, which run in Node without a DOM library. Each node
// records what every child held at the moment it was inserted, so a test can tell whether a live region was put on the
// page empty or already filled. Used by SignOutNotice.test.ts and LoadFailed.test.ts.
const HTML = 'http://www.w3.org/1999/xhtml';
export class FakeNode {
  childNodes: FakeNode[] = [];
  parentNode: FakeNode | null = null;
  nodeValue: string | null = null;
  attributes: Record<string, string> = {};
  className = '';
  /** Inline styles; custom properties (the kit loader's --kit-orbital-size) arrive through setProperty. */
  style: Record<string, unknown> = { setProperty(this: Record<string, unknown>, name: string, value: string) { this[name] = value; }, removeProperty(this: Record<string, unknown>, name: string) { delete this[name]; } };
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
  /** Takes the document's focus, as a browser does (React itself reads focus from the global document, not this one). */
  focus() { if (this.ownerDocument) this.ownerDocument.activeElement = this; }
  select() {}
  get textContent(): string { return this.nodeType === 3 ? this.nodeValue ?? '' : this.childNodes.map(child => child.textContent).join(''); }
  set textContent(text: string) {
    for (const child of [...this.childNodes]) this.removeChild(child);
    if (text) { const node = new FakeNode(3, '#text', this.ownerDocument); node.nodeValue = String(text); this.childNodes.push(node); node.parentNode = this; }
  }
}
export class FakeDocument extends FakeNode {
  /** The focused node; a test sets it to `body` to stand for a focus that fell to the page. */
  activeElement: FakeNode | null = null;
  readonly body: FakeNode;
  constructor() { super(9, '#document', null); this.body = new FakeNode(1, 'BODY', this); }
  createElement(tag: string) { return new FakeNode(1, tag.toUpperCase(), this); }
  createElementNS(_ns: string, tag: string) { return this.createElement(tag); }
  createTextNode(text: string) { const node = new FakeNode(3, '#text', this); node.nodeValue = text; return node; }
}
/** The props React last rendered on a node (React keeps them on the node), to call a handler such as onClick. */
export function reactProps(node: FakeNode): Record<string, unknown> {
  const key = Object.keys(node).find(name => name.startsWith('__reactProps$'));
  if (!key) throw new Error('React has not rendered props on this node');
  return (node as unknown as Record<string, Record<string, unknown>>)[key]!;
}

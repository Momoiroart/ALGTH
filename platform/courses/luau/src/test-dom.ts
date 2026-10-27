// The real player, mounted in a few fake DOM nodes (no DOM library) by adapt.test.ts and frame-run.test.ts; a button is
// pressed by calling the onClick React gave it.
export class Node {
  childNodes: Node[] = []; parentNode: Node | null = null; nodeValue: string | null = null;
  attributes: Record<string, string> = {}; style = { setProperty() {}, removeProperty() {} } as Record<string, unknown>;
  readonly namespaceURI = 'http://www.w3.org/1999/xhtml';
  constructor(readonly nodeType: number, readonly nodeName: string, readonly ownerDocument: Doc | null) {}
  get tagName() { return this.nodeName; }
  get firstChild() { return this.childNodes[0] ?? null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] ?? null; }
  get nextSibling() { const siblings = this.parentNode?.childNodes; return siblings ? siblings[siblings.indexOf(this) + 1] ?? null : null; }
  appendChild(child: Node) { return this.insertBefore(child, null); }
  insertBefore(child: Node, before: Node | null) {
    child.parentNode?.removeChild(child);
    const at = before ? this.childNodes.indexOf(before) : -1;
    if (at < 0) this.childNodes.push(child); else this.childNodes.splice(at, 0, child);
    child.parentNode = this; return child;
  }
  removeChild(child: Node) { this.childNodes.splice(this.childNodes.indexOf(child), 1); child.parentNode = null; return child; }
  setAttribute(name: string, value: unknown) { this.attributes[name] = String(value); }
  removeAttribute(name: string) { delete this.attributes[name]; }
  getAttribute(name: string) { return this.attributes[name] ?? null; }
  addEventListener() {} removeEventListener() {} blur() {}
  /** Takes the page's focus, as a browser does: the component reads it from the global (stubbed) document. */
  focus() { const page = (globalThis as { document?: { activeElement?: unknown } }).document; if (page) page.activeElement = this; }
  querySelector() { return null; }
  get textContent(): string { return this.nodeType === 3 ? this.nodeValue ?? '' : this.childNodes.map(child => child.textContent).join(''); }
  set textContent(text: string) {
    for (const child of [...this.childNodes]) this.removeChild(child);
    if (text) { const node = new Node(3, '#text', this.ownerDocument); node.nodeValue = String(text); this.appendChild(node); }
  }
  /** Every node under this one, depth first. */
  all(): Node[] { return this.childNodes.flatMap(child => [child, ...child.all()]); }
}
export class Doc extends Node {
  constructor() { super(9, '#document', null); }
  createElement(tag: string) { return new Node(1, tag.toUpperCase(), this); }
  createElementNS(_ns: string, tag: string) { return this.createElement(tag); }
  createTextNode(text: string) { const node = new Node(3, '#text', this); node.nodeValue = text; return node; }
}
export const reactProps = (node: Node) => {
  const key = Object.keys(node).find(name => name.startsWith('__reactProps$'));
  if (!key) throw new Error('React has not rendered props on this node');
  return (node as unknown as Record<string, Record<string, (...args: unknown[]) => unknown>>)[key]!;
};

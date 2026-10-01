import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { opsEn } from '../../i18n/ops.en';
import { ClassesTab } from './ClassesTab';
import type { OpsData } from './useOps';

// Claude 30 Sep 12:03 P3 #9 and #10: the pending list's Retry as ClassesTab wires it, run in a page. The web tests run in
// Node without a DOM library, so this file brings just enough of a DOM for React to mount the class screen, press a
// button and move focus as a browser does: focus falls back to the body when the focused control becomes disabled or
// leaves the page, and focus() works only on an element that can take it. Synthetic data only.
const dom = vi.hoisted(() => {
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
    constructor(readonly tagName: string, ownerDocument: FakeDocument) { super(1, tagName, ownerDocument); }
    // Native selects expose their option descendants; the class browser now renders
    // filters even for an empty org. React needs this collection during mounting.
    get options(): FakeElement[] {
      return this.childNodes.flatMap(child => child instanceof FakeElement
        ? child.tagName === 'OPTION' ? [child] : child.options : []);
    }
    getAttribute(name: string) { return this.attributes.get(name) ?? null; }
    hasAttribute(name: string) { return this.attributes.has(name); }
    setAttribute(name: string, value: string) {
      this.attributes.set(name, String(value));
      // As in a browser: a focused control that becomes disabled loses focus to the body.
      if (name === 'disabled' && this.page.activeElement === this) this.page.activeElement = this.page.body;
    }
    removeAttribute(name: string) { this.attributes.delete(name); }
    focus() {
      const takesFocus = this.hasAttribute('tabindex') || (FOCUSABLE.includes(this.tagName) && !this.hasAttribute('disabled'));
      if (takesFocus && this.isConnected) this.page.activeElement = this;
    }
    blur() { if (this.page.activeElement === this) this.page.activeElement = this.page.body; }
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
  return { document, click, FakeNode, FakeElement };
});

// Each read of the pending list waits until the test answers it.
const backend = vi.hoisted(() => ({ reads: [] as Array<(answer: { data: unknown; error: unknown }) => void> }));
vi.mock('../../lib/backend-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/backend-client')>()),
  getSupabaseClient: async () => ({ rpc: () => new Promise((resolve) => { backend.reads.push(resolve); }) }),
}));
vi.mock('../auth/AuthProvider', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../auth/AuthProvider')>()),
  useAuth: () => ({
    session: { user: { id: 'me' } }, locale: 'en', roles: ['admin', 'teacher'],
    profile: { id: 'me', org_id: 'synthetic-org', display_name: 'Synthetic Admin', locale: 'en', status: 'active' },
  }),
}));

type PageElement = InstanceType<typeof dom.FakeElement>;
const data: OpsData = {
  classes: [], class_members: [], student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [], class_courses: [],
  class_lesson_access: [], lesson_progress: [], rooms: [], sessions: [], teaching_logs: [], attendance: [], pay_rates: [], payouts: [], audit_log: [],
  profiles: [{ id: 'me', display_name: 'Synthetic Admin', status: 'active' }, { id: 't2', display_name: 'Synthetic Active', status: 'active' }],
  user_roles: [{ user_id: 'me', role: 'admin' }, { user_id: 'me', role: 'teacher' }, { user_id: 't2', role: 'teacher' }],
};
const LIST = [{ user_id: 't2', display_name: 'Synthetic Active' }];

const elementsIn = (root: InstanceType<typeof dom.FakeNode>): PageElement[] =>
  root.childNodes.flatMap((child) => child instanceof dom.FakeElement ? [child, ...elementsIn(child)] : []);
const find = (test: (element: PageElement) => boolean) => elementsIn(dom.document.body).find(test) ?? null;
const page = {
  retryBlock: () => find((element) => element.getAttribute('role') === 'alert' && (element.getAttribute('class') ?? '').split(' ').includes('ops-staff-pending')),
  retryButton: () => { const block = page.retryBlock(); return block ? elementsIn(block).find((element) => element.tagName === 'BUTTON') ?? null : null; },
  heading: () => find((element) => element.tagName === 'H3' && (element.getAttribute('id') ?? '').endsWith('-pending')),
  loading: () => find((element) => element.getAttribute('role') === 'status' && element.textContent === opsEn.pendingLoading),
  staffSummary: () => find((element) => element.tagName === 'SUMMARY' && element.textContent === opsEn.staffAccounts),
};
/** Where focus is, in words, so a failure reads 'pending heading' rather than a dump of the page. */
function focused() {
  const active = dom.document.activeElement;
  const named: Array<[string, PageElement | null]> = [['body', dom.document.body], ['Retry block', page.retryBlock()], ['Retry button', page.retryButton()],
    ['pending heading', page.heading()], ['Teacher accounts summary', page.staffSummary()]];
  return named.find(([, element]) => element !== null && element === active)?.[0] ?? (active ? `<${active.tagName.toLowerCase()}>` : 'nothing');
}
const shown = (element: PageElement | null) => element !== null;

let root: Root | null = null;
let client: QueryClient | null = null;
// Lets the query library's scheduled notices and React's work run inside the current act().
const settle = async () => { for (let turn = 0; turn < 10; turn++) await new Promise((resolve) => setTimeout(resolve, 0)); };
async function mount() {
  client = new QueryClient();
  const container = dom.document.body.appendChild(dom.document.createElement('div'));
  root = createRoot(container as unknown as HTMLElement);
  await act(async () => {
    root!.render(createElement(QueryClientProvider, { client: client! }, createElement(MemoryRouter, { initialEntries: ['/admin/classes'] },
      createElement(ClassesTab, { data, admin: true, run: async () => true }))));
    await settle();
  });
}
/** Answers the oldest waiting read of the pending list: the list, or a refusal. */
async function answer(loaded: boolean) {
  const read = backend.reads.shift();
  if (!read) throw new Error('no read of the pending list is waiting');
  await act(async () => {
    read(loaded ? { data: LIST, error: null } : { data: null, error: { code: '42501', message: 'synthetic refusal' } });
    await settle();
  });
}
/** A later read of the list that is not a Retry, as after New card or a new teacher account. */
async function readAgain() {
  await act(async () => { void client!.refetchQueries({ queryKey: ['staff-password-pending', 'synthetic-org'] }); await settle(); });
}
/** Presses a button as a keyboard user does: focus on it, then its click. */
async function press(button: PageElement | null) {
  if (!button) throw new Error('no button to press');
  await act(async () => { button.focus(); button.dispatchEvent(dom.click()); await settle(); });
}
async function focusOn(element: PageElement | null) {
  if (!element) throw new Error('nothing to focus');
  await act(async () => { element.focus(); });
}
/** The list loaded once, and a later read failed: the Retry block shows and the list's rows are kept. */
async function listThenFailure() {
  await mount();
  await answer(true);
  await readAgain();
  await answer(false);
  expect(shown(page.retryBlock())).toBe(true);
}

afterEach(async () => {
  await act(async () => { root?.unmount(); });
  client?.clear();
  root = null;
  client = null;
  backend.reads.length = 0;
  for (const child of [...dom.document.body.childNodes]) dom.document.body.removeChild(child);
  dom.document.activeElement = dom.document.body;
});
afterAll(() => { for (const key of ['window', 'document', 'IS_REACT_ACT_ENVIRONMENT']) Reflect.deleteProperty(globalThis, key); });

describe("the pending list's Retry in the class screen (ClassesTab; Claude 12:03 P3 #9, #10)", { timeout: 30_000 }, () => {
  it('while its read runs: the button disabled, its block busy and the loading text shown; then focus back on the block, or on the heading', async () => {
    await listThenFailure();
    expect(page.retryButton()!.hasAttribute('disabled')).toBe(false);
    expect(shown(page.loading())).toBe(false);
    await press(page.retryButton());
    expect(backend.reads).toHaveLength(1);
    expect(page.retryButton()!.hasAttribute('disabled')).toBe(true);
    expect(page.retryBlock()!.getAttribute('aria-busy')).toBe('true');
    expect(shown(page.loading())).toBe(true);
    // The pressed button, now disabled, let focus go to the body.
    expect(focused()).toBe('body');
    await answer(false);
    expect(page.retryButton()!.hasAttribute('disabled')).toBe(false);
    expect(page.retryBlock()!.hasAttribute('aria-busy')).toBe(false);
    expect(shown(page.loading())).toBe(false);
    expect(focused()).toBe('Retry block');
    await press(page.retryButton());
    await answer(true);
    expect(shown(page.retryBlock())).toBe(false);
    expect(shown(page.loading())).toBe(false);
    expect(focused()).toBe('pending heading');
  });
  it('a list that never loaded: the check shows while Retry reads, then focus lands on the new Retry block, or on the heading', async () => {
    await mount();
    await answer(false);
    await press(page.retryButton());
    expect(shown(page.retryBlock())).toBe(false);
    expect(shown(page.loading())).toBe(true);
    await answer(false);
    expect(focused()).toBe('Retry block');
    await press(page.retryButton());
    await answer(true);
    expect(focused()).toBe('pending heading');
  });
  it('a slow Retry leaves focus where it went while the list was read, such as a new card, whether the read loads or fails (#9)', async () => {
    await listThenFailure();
    await press(page.retryButton());
    await focusOn(page.staffSummary());
    await answer(false);
    expect(shown(page.retryBlock())).toBe(true);
    expect(focused()).toBe('Teacher accounts summary');
    await press(page.retryButton());
    await focusOn(page.staffSummary());
    await answer(true);
    expect(shown(page.heading())).toBe(true);
    expect(focused()).toBe('Teacher accounts summary');
  });
  it('focus moved onto the Retry block while the list is read still counts as the Retry: the heading takes it when the list loads (wiring pin)', async () => {
    await listThenFailure();
    await press(page.retryButton());
    await focusOn(page.retryBlock());
    await answer(true);
    expect(focused()).toBe('pending heading');
  });
  it('a failed Retry leaves nothing waiting: a later read that loads the list does not pull focus to its heading', async () => {
    await listThenFailure();
    await press(page.retryButton());
    await answer(false);
    await focusOn(page.staffSummary());
    await readAgain();
    await answer(true);
    expect(shown(page.heading())).toBe(true);
    expect(focused()).toBe('Teacher accounts summary');
  });
});

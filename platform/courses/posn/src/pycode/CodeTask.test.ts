import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RunResult } from './runtime/client.ts';
import type { PyCheckResult } from './types.ts';

// CP-B: a code step (the body of the B2 coding player, moved into CodeTask) on the demo program (fix mode). The editor is a
// plain textarea here (CodeMirror needs a browser) and runPython is mocked; the real editor is rendered statically at the end.
const runs: [string, string][] = [];
const checks: [string, string[]][] = [];
let runReply: (code: string, input: string) => RunResult = (_code, input) => ({ kind: 'ok', out: `${input.split('\n').join('')}\n`, error: null, line: null, timedOut: false, truncated: false });
vi.mock('./runtime/client.ts', () => ({
  runPython: async (code: string, input: string) => { runs.push([code, input]); return runReply(code, input); },
  runPythonCases: async (code: string, inputs: string[]) => { checks.push([code, inputs]); return inputs.map(input => runReply(code, input)); },
}));
vi.mock('./PythonEditor.tsx', async () => {
  const react = await import('react');
  return { PythonEditor: react.forwardRef((props: { value: string; onChange: (value: string) => void }, _ref) => react.createElement('textarea', { className: 'fake-editor', value: props.value, onChange: (event: { target: { value: string } }) => props.onChange(event.target.value) })) };
});

const { CodeTask } = await import('./CodeTask.tsx');
const { pyCodeDemo } = await import('./demo.ts');
const { pyCopy } = await import('../pysteps/copy.ts');
type Props = Parameters<typeof CodeTask>[0];
const t = pyCopy.en; const th = pyCopy.th;
const ask: Props['ask'] = { kind: 'code', mode: 'fix', starter: pyCodeDemo.starter, visibleCases: [{ id: 'case-1', input: ['2', '3'] }] };
const base = (extra: Partial<Props> = {}): Props => ({
  id: 'py-demo-fix-sum', stepId: 'fix-sum', ask, locale: 'en', t, learner: '', code: ask.starter, onCode: () => {}, wrong: 0, passed: false, canShow: true,
  hint: pyCodeDemo.hints[0], onChecked: () => {}, ...extra,
});
const page = (extra: Partial<Props> = {}) => renderToStaticMarkup(createElement(CodeTask, base(extra)));

describe('a code step, static', () => {
  it('in English: the editor holds the starter, Run and Check, the fix-mode wording and the example input', () => {
    const html = page();
    expect(html).toContain('a = input()\nb = input()\nprint(a + b)');
    expect(html).toContain(`>${t.runCode}</button>`);
    expect(html).toContain(`>${t.check}</button>`);
    expect(html).toContain(t.fixTask);
    expect(html).toContain('<kbd translate="no" lang="en">2</kbd>');
  });
  it('in Thai; write mode says write; a passed step has no Check', () => {
    const html = page({ locale: 'th', t: th, ask: { ...ask, mode: 'write' }, passed: true });
    expect(html).toContain(`>${th.runCode}</button>`);
    expect(html).not.toContain(`>${th.check}</button>`);
    expect(html).toContain(th.writeTask);
  });
  it('the demo program carries no expected outputs', () => {
    expect(JSON.stringify(pyCodeDemo.visibleCases)).not.toContain('expected');
  });
});

// The fake DOM of PyStepsPlayer.test.ts: React mounts into plain objects and a control is used through its React props.
class Node {
  childNodes: Node[] = []; parentNode: Node | null = null; nodeValue: string | null = null;
  attributes: Record<string, string> = {}; style = { setProperty() {}, removeProperty() {} } as Record<string, unknown>;
  open = false; scrollLeft = 0; clientLeft = 0; offsetHeight = 0; readonly namespaceURI = 'http://www.w3.org/1999/xhtml';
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
  addEventListener() {} removeEventListener() {} focus() {} blur() {} scrollIntoView() {}
  querySelector() { return null; } closest() { return null; }
  getBoundingClientRect() { return { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 }; }
  get textContent(): string { return this.nodeType === 3 ? this.nodeValue ?? '' : this.childNodes.map(child => child.textContent).join(''); }
  set textContent(text: string) {
    for (const child of [...this.childNodes]) this.removeChild(child);
    if (text) { const node = new Node(3, '#text', this.ownerDocument); node.nodeValue = String(text); this.appendChild(node); }
  }
  all(): Node[] { return this.childNodes.flatMap(child => [child, ...child.all()]); }
}
class Doc extends Node {
  constructor() { super(9, '#document', null); }
  createElement(tag: string) { return new Node(1, tag.toUpperCase(), this); }
  createElementNS(_ns: string, tag: string) { return this.createElement(tag); }
  createTextNode(text: string) { const node = new Node(3, '#text', this); node.nodeValue = text; return node; }
}
const reactProps = (node: Node) => {
  const key = Object.keys(node).find(name => name.startsWith('__reactProps$'));
  if (!key) throw new Error('React has not rendered props on this node');
  return (node as unknown as Record<string, Record<string, (...args: unknown[]) => unknown>>)[key]!;
};

let root: Root | undefined; let dom: Node;
beforeEach(() => {
  runs.length = 0; checks.length = 0;
  runReply = (_code, input) => ({ kind: 'ok', out: `${input.split('\n').join('')}\n`, error: null, line: null, timedOut: false, truncated: false });
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('document', { activeElement: null, body: null, getElementById: () => null });
  vi.stubGlobal('window', { event: undefined, innerHeight: 800, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {} });
  vi.stubGlobal('requestAnimationFrame', () => 0); vi.stubGlobal('cancelAnimationFrame', () => {});
  dom = new Doc().createElement('div');
  root = createRoot(dom as unknown as HTMLElement);
});
afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.unstubAllGlobals(); });

// The player's part, as PyStepsPlayer does it: the program and the wrong Checks live in the draft, a right Check passes the step.
function Host(props: Partial<Props> & { initialCode?: string }) {
  const [code, setCode] = useState(props.initialCode ?? ask.starter); const [wrong, setWrong] = useState(0); const [passed, setPassed] = useState(false);
  return createElement(CodeTask, base({ ...props, code, onCode: setCode, wrong, passed,
    onChecked: async (result: PyCheckResult) => { await props.onChecked?.(result); if (result.correct) setPassed(true); else setWrong(n => n + 1); } }));
}
const mount = async (props: Partial<Props> & { initialCode?: string } = {}) => { await act(async () => { root!.render(createElement(Host, props)); }); };
const button = (text: string) => {
  const found = dom.all().find(node => node.nodeName === 'BUTTON' && node.textContent === text);
  if (!found) throw new Error(`no button "${text}"`);
  return found;
};
const press = async (node: Node) => { await act(async () => { await reactProps(node).onClick?.(); }); };
const type = async (value: string) => { const box = dom.all().find(node => node.nodeName === 'TEXTAREA')!; await act(async () => { reactProps(box).onChange?.({ target: { value } }); }); };
const text = () => dom.textContent;

describe('a code step, used', () => {
  it('fix mode runs the starter on open with the first example\'s input and shows the wrong output first', async () => {
    await mount();
    expect(runs).toEqual([[pyCodeDemo.starter, '2\n3']]);
    expect(text()).toContain(t.wrongFirst);
    expect(text()).toContain('23');
  });
  it('a Python error names its line; a run past 2 seconds says so in words for children', async () => {
    await mount({ initialCode: 'x = 1' });
    expect(runs).toEqual([]);
    runReply = () => ({ kind: 'error', out: '', error: "NameError: name 'y' is not defined", line: 2, timedOut: false, truncated: false });
    await press(button(t.runCode));
    expect(text()).toContain('Python stopped with an error on line 2');
    runReply = () => ({ kind: 'timeout', out: '', error: null, line: null, timedOut: true, truncated: false });
    await press(button(t.runCode));
    expect(text()).toContain(t.timeout);
  });
  it('without the server calls, Check says it is unavailable', async () => {
    await mount();
    await press(button(t.check));
    expect(text()).toContain(t.checkUnavailable);
  });
  it('Check runs every case of this step, the server judges; 2 wrong: the nudge and hint 1; 3 wrong: Show me how (<step>:how); then a right Check', async () => {
    const sent: { code: string; outputs: readonly { id: string; out: string }[] }[] = [];
    const wrong = { correct: false, awarded: 0, cases: [{ id: 'case-1', passed: false, visible: true, rescue: { line: 1 } }, { id: 'case-2', passed: true, visible: false }] };
    const replies: PyCheckResult[] = [wrong, wrong, wrong, { correct: true, awarded: 4, cases: [{ id: 'case-1', passed: true, visible: true }, { id: 'case-2', passed: true, visible: false }] }];
    const checked: PyCheckResult[] = []; const shown: number[] = [];
    await mount({
      onCaseInputs: async step => { expect(step).toBe('fix-sum'); return [{ id: 'case-1', input: ['2', '3'] }, { id: 'case-2', input: ['10', '5'] }]; },
      onCheckCases: async (step, code, outputs) => { expect(step).toBe('fix-sum'); sent.push({ code, outputs }); return replies.shift()!; },
      onRevealStep: async step => { expect(step).toBe('fix-sum:how'); return { awarded: 2, answer: ['a = int(input())', 'b = int(input())', 'print(a + b)'] }; },
      onChecked: result => { checked.push(result); }, onShown: awarded => { shown.push(awarded); },
    });
    await press(button(t.check));
    expect(sent[0]!.outputs).toEqual([{ id: 'case-1', out: '23\n', error: null, timedOut: false }, { id: 'case-2', out: '105\n', error: null, timedOut: false }]);
    // One Check = one runPythonCases call (one fresh worker) with every case's input.
    expect(checks.at(-1)![1]).toEqual(['2\n3', '10\n5']);
    expect(text()).toContain('1 of 2 tests are right');
    expect(text()).toContain('Example 1: not right yet · line 1 of the screen is the first one that is different');
    expect(text()).toContain('Hidden test 1: right');
    expect(text()).not.toContain(t.nudgeTitle);
    await press(button(t.check));
    expect(text()).toContain(t.nudgeTitle);
    expect(text()).toContain(pyCodeDemo.hints[0].en);
    expect(() => button(t.showMe)).toThrow();
    await press(button(t.check));
    await press(button(t.showMe));
    expect(text()).toContain(t.modelTitle);
    expect(text()).toContain('a = int(input())');
    expect(shown).toEqual([2]);
    await type('a = int(input())\nb = int(input())\nprint(a + b)');
    await press(button(t.check));
    expect(sent.at(-1)!.code).toBe('a = int(input())\nb = int(input())\nprint(a + b)');
    expect(text()).toContain(t.allRightPlain);
    expect(checked.map(each => each.correct)).toEqual([false, false, false, true]);
    expect(() => button(t.check)).toThrow();
  });
  it('the challenge never offers Show me how; a partial model is titled as a plan', async () => {
    const wrong = { correct: false, awarded: 0, cases: [{ id: 'case-1', passed: false, visible: true }] };
    await mount({ canShow: false, onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }], onCheckCases: async () => wrong, onRevealStep: async () => ({ awarded: 0, answer: [] }) });
    for (let k = 0; k < 3; k++) await press(button(t.check));
    expect(() => button(t.showMe)).toThrow();
    await act(async () => { root!.render(createElement(Host, { ask: { ...ask, showHow: 'partial' }, onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }], onCheckCases: async () => wrong, onRevealStep: async () => ({ awarded: 2, answer: ['# plan'] }) })); });
    for (let k = 0; k < 3; k++) await press(button(t.check));
    await press(button(t.showMe));
    expect(text()).toContain(t.modelPlanTitle);
  });
  it('Python that cannot start is not a try: nothing goes to the server', async () => {
    const onCheckCases = vi.fn();
    await mount({ initialCode: 'print(5)', onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }], onCheckCases });
    runReply = () => ({ kind: 'unavailable', out: '', error: 'Python could not load.', line: null, timedOut: false, truncated: false });
    await press(button(t.check));
    expect(onCheckCases).not.toHaveBeenCalled();
    expect(text()).toContain(t.pyUnavailable);
  });
});

describe('the real editor', () => {
  it('renders its helpers with Thai labels (CodeMirror itself mounts in the browser)', async () => {
    await act(async () => { root?.unmount(); }); root = undefined;
    vi.unstubAllGlobals(); // CodeMirror reads the real document (none in node) when it loads
    const { PythonEditor } = await vi.importActual<typeof import('./PythonEditor.tsx')>('./PythonEditor.tsx');
    const html = renderToStaticMarkup(createElement(PythonEditor, { value: 'print(1)', onChange: () => {}, onRun: () => {}, locale: 'th' }));
    expect(html).toContain('class="python-editor"');
    expect(html).toContain('aria-label="ปุ่มช่วยเขียนโค้ด"');
    expect(html).toContain('aria-label="ย่อหน้า"');
  });
});

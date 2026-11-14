import { readFileSync } from 'node:fs';
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RunResult } from './runtime/client.ts';
import type { PyCheckResult } from './types.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';

// CP-B: a code step (the body of the B2 coding player, moved into CodeTask) on the demo program (fix mode). The editor is a
// plain textarea here (CodeMirror needs a browser) and runPython is mocked; the real editor is rendered statically at the end.
const runs: [string, string][] = [];
const checks: [string, string[]][] = [];
const editorFocus = vi.hoisted(() => ({ count: 0 }));
let runReply: (code: string, input: string) => RunResult =(_code, input) => ({ kind: 'ok', out: `${input.split('\n').join('')}\n`, error: null, line: null, timedOut: false, truncated: false });
vi.mock('./runtime/client.ts', () => ({
  runPython: async (code: string, input: string) => { runs.push([code, input]); return runReply(code, input); },
  runPythonCases: async (code: string, inputs: string[]) => { checks.push([code, inputs]); return inputs.map(input => runReply(code, input)); },
}));
vi.mock('./PythonEditor.tsx', async () => {
  const react = await import('react');
  return { PythonEditor: react.forwardRef((props: { value: string; onChange: (value: string) => void }, ref) => {
    (globalThis as { editorProps?: unknown }).editorProps = props;
    react.useImperativeHandle(ref, () => ({ focus: () => { editorFocus.count++; }, focusLine: () => {} }));
    return react.createElement('textarea', { className: 'fake-editor', value: props.value, onChange: (event: { target: { value: string } }) => props.onChange(event.target.value) });
  }) };
});

const { CodeTask } = await import('./CodeTask.tsx');
const { pyCodeDemo } = await import('./demo.ts');
const { pyCopy } = await import('../pysteps/copy.ts');
const { CALM_STEP_MS, LineRunner, STEP_MS } = await import('../components/LineRunner.tsx');
const { fill } = await import('../trace-core.ts');
const { evidence } = await import('./evidence.ts');
type Props = Parameters<typeof CodeTask>[0];
const t = pyCopy.en; const th = pyCopy.th;
const skeleton = 'a = ___(input())  # check: what kind of value does input() give?\nb = ___(input())\nprint(a + b)\n';
const ask: Props['ask'] = { kind: 'code', mode: 'fix', starter: pyCodeDemo.starter, visibleCases: [{ id: 'case-1', input: ['2', '3'], expected: ['5'] }], skeleton };
/** The same step without expected lines (the server's rescue words are the fallback). */
const bare: Props['ask'] = { ...ask, visibleCases: [{ id: 'case-1', input: ['2', '3'] }] };
const base = (extra: Partial<Props> = {}): Props => ({
  id: 'py-demo-fix-sum', stepId: 'fix-sum', ask, locale: 'en', t, learner: '', code: ask.starter, onCode: () => {}, wrong: 0, passed: false, canShow: true,
  hint: pyCodeDemo.hints[0], onChecked: () => {}, ...extra,
});
const page = (extra: Partial<Props> = {}) => renderToStaticMarkup(createElement(CodeTask, base(extra)));

describe('round 2: the goal line and Run first (Owner call 3)', () => {
  it('the goal line over the editor says what goes in, what should show and that nothing ran yet; Run is the filled button', () => {
    const html = page();
    const goal = html.indexOf('class="pc-goal"');
    expect(goal).toBeGreaterThan(0);
    expect(goal).toBeLessThan(html.indexOf('class="pc-editor"'));
    expect(html).toContain(t.goalWant);
    expect(html).toContain(t.goalNotRun);
    expect(html).toContain(`class="trace-btn primary">${t.runCode}</button>`);
    expect(html).toContain(`class="trace-btn">${t.check}</button>`);
  });
});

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
  const [code, setCode] = useState(props.initialCode ?? ask.starter); const [wrong, setWrong] = useState(0); const [passed, setPassed] = useState(!!props.passed);
  return createElement(CodeTask, base({ ...props, code, onCode: setCode, wrong, passed,
    onChecked: async (result: PyCheckResult) => { await props.onChecked?.(result); if (result.correct) setPassed(true); else setWrong(n => n + 1); } }));
}
const mount = async (props: Partial<Props> & { initialCode?: string } = {}) => { await act(async () => { root!.render(createElement(Host, props)); }); };
// A button's name as a screen reader hears it: words inside aria-hidden are skipped (Play / Pause keep both words in the
// button so it keeps one width, and hide the one not in use).
const shown = (node: Node): string => (node.nodeType === 3 ? node.nodeValue ?? '' : String(node.attributes['aria-hidden']) === 'true' ? '' : node.childNodes.map(shown).join(''));
const button = (text: string) => {
  const found = dom.all().find(node => node.nodeName === 'BUTTON' && shown(node) === text);
  if (!found) throw new Error(`no button "${text}"`);
  return found;
};
const press = async (node: Node) => { await act(async () => { await reactProps(node).onClick?.(); }); };
const type = async (value: string) => { const box = dom.all().find(node => node.nodeName === 'TEXTAREA')!; await act(async () => { reactProps(box).onChange?.({ target: { value } }); }); };
const text = () => dom.textContent;
/** H1: what the page last handed the editor (the debugger's step, the error line). */
const editor = () => (globalThis as { editorProps?: { debug?: { line: number | null; notes: ReadonlyMap<number, string> } | null; errorLine?: number | null } }).editorProps!;
const byId = (id: string) => dom.all().find(each => each.attributes.id === id);
const tabOf = (box: string, key: string) => byId(`py-demo-fix-sum-${box}-tab-${key}`)!;
const panelOf = (box: string, key: string) => byId(`py-demo-fix-sum-${box}-tool-${key}`)!;

describe('a code step, used', () => {
  it('fix mode runs the starter on open with the first example\'s input and shows the wrong output first', async () => {
    await mount();
    expect(runs).toEqual([[pyCodeDemo.starter, '2\n3']]);
    expect(text()).toContain(t.wrongFirst);
    expect(text()).toContain('23');
  });
  it('Relief 12:58 P2 2 + 18:14 P2: while the 3D scene loads (holdAutoRun) Python already runs the starter, but its result and replay wait; then once', async () => {
    const saved: unknown[] = [];
    await mount({ holdAutoRun: true, onRun: summary => { saved.push(summary); } });
    expect(runs).toEqual([[pyCodeDemo.starter, '2\n3']]);
    expect(saved).toEqual([]); expect(text()).not.toContain(t.wrongFirst);
    await mount({ holdAutoRun: false, onRun: summary => { saved.push(summary); } });
    expect(saved).toHaveLength(1); expect(text()).toContain(t.wrongFirst);
    await mount({ holdAutoRun: false });
    expect(runs).toHaveLength(1); expect(saved).toHaveLength(1);
  });
  it('E1 review: the starter\'s Run is saved with starter, and a restored starter Run keeps its "wrong first" heading', async () => {
    const saved: unknown[] = [];
    await mount({ onRun: summary => { saved.push(summary); } });
    expect(saved).toEqual([{ kind: 'ok', out: '23\n', error: null, line: null, starter: true }]);
    await act(async () => { root!.unmount(); }); root = createRoot(dom as unknown as HTMLElement);
    await mount({ initialCode: 'x = 1', last: { kind: 'ok', out: '23\n', error: null, line: null, starter: true } });
    expect(runs).toHaveLength(1);
    expect(text()).toContain(t.wrongFirst);
    await act(async () => { root!.unmount(); }); root = createRoot(dom as unknown as HTMLElement);
    await mount({ initialCode: 'x = 1', last: { kind: 'ok', out: '23\n', error: null, line: null } });
    expect(text()).not.toContain(t.wrongFirst);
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
  it('Check runs every case of this step, the server judges; 2 wrong: the nudge; 3 wrong: Show me how (<step>:how); then a right Check', async () => {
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
    // The Owner 27 Oct 21:15 (the card 5 panel on Python): Not yet on the line, the first failing example's sentence in Wun's
    // bubble (said once), then each test and what to do.
    expect(text()).toContain(`${t.notYet}Line 1 should be 5, but your program printed 23.`);
    expect(text()).toContain('Example 1: not right yet');
    expect(text()).not.toContain('Example 1: not right yet · ');
    expect(text()).toContain('Hidden test 1: right');
    expect(text()).toContain(t.pyFix);
    expect(text()).not.toContain(t.nudgeTitle);
    await press(button(t.check));
    expect(text()).toContain(t.nudgeTitle);
    expect(() => button(t.showMe)).toThrow();
    await press(button(t.check));
    await press(button(t.showMe));
    expect(text()).toContain(t.modelTitle);
    expect(text()).toContain('a = int(input())');
    expect(shown).toEqual([2]);
    await type('a = int(input())\nb = int(input())\nprint(a + b)');
    await press(button(t.check));
    expect(sent.at(-1)!.code).toBe('a = int(input())\nb = int(input())\nprint(a + b)');
    expect(text()).toContain(`${t.rightPlain}${t.pyRight}`);
    expect(text()).toContain(`${t.pyMore} · +4 practice points`);
    expect(checked.map(each => each.correct)).toEqual([false, false, false, true]);
    expect(() => button(t.check)).toThrow();
  });
  it('Relief 11:25 P2: a step\'s pass note shows under a right Check only', async () => {
    const replies: PyCheckResult[] = [{ correct: false, awarded: 0, cases: [{ id: 'case-1', passed: false, visible: true }] }, { correct: true, awarded: 5, cases: [{ id: 'case-1', passed: true, visible: true }] }];
    await mount({ passNote: { en: 'Now try it with recursion.', th: 'ลองแบบเรียกตัวเอง' },
      onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }], onCheckCases: async () => replies.shift()! });
    await press(button(t.check));
    expect(text()).not.toContain('Now try it with recursion.');
    await press(button(t.check));
    expect(text()).toContain('Now try it with recursion.');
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
  it('Owner 21 Oct: the retractable verdict tray on a code step folds to a chip and reopens on a new check', async () => {
    const wrong = { correct: false, awarded: 0, cases: [{ id: 'case-1', passed: false, visible: true }] };
    const right = { correct: true, awarded: 4, cases: [{ id: 'case-1', passed: true, visible: true }] };
    let reply = wrong;
    await mount({ onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }], onCheckCases: async () => reply });
    await press(button(t.check));
    const tray = dom.all().find(node => (node.getAttribute?.('class') ?? '').includes('py-tray'))!;
    expect(tray.getAttribute('data-verdict')).toBe('look');
    const toggle = () => dom.all().find(node => (node.getAttribute?.('class') ?? '').includes('py-tray-toggle'))!;
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(tray.getAttribute('data-folded')).toBeNull();
    // fold the tray
    await press(toggle());
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(tray.getAttribute('data-folded')).toBe('true');
    // new check reopens the tray
    reply = right;
    await press(button(t.check));
    expect(tray.getAttribute('data-verdict')).toBe('right');
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(tray.getAttribute('data-folded')).toBeNull();
  });
  it('card 6 M3b: a Python Not yet ends with Try again (into the editor) and the next free hint; a right Check drops them', async () => {
    const wrong = { correct: false, awarded: 0, cases: [{ id: 'case-1', passed: false, visible: true }] };
    const right = { correct: true, awarded: 4, cases: [{ id: 'case-1', passed: true, visible: true }] };
    let reply = wrong; editorFocus.count = 0;
    const action = (label: string) => dom.all().find(node => node.nodeName === 'BUTTON' && node.parentNode?.attributes.class === 'py-actions pc-actions' && node.textContent === label);
    const open = () => dom.all().find(node => node.attributes.role === 'tab' && node.attributes.id?.includes('-rail-') && node.attributes['aria-selected'] === 'true')?.attributes.id;
    await mount({ onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }], onCheckCases: async () => reply });
    expect(action(t.tryAgain)).toBeUndefined();
    await press(button(t.check));
    expect(action(t.tryAgain)!.attributes.class).toBe('trace-btn primary');
    expect(button(t.check).attributes.class).toBe('trace-btn');
    // Relief 27 Oct 13:16: a wrong Check with no Run first leaves Try again the one filled button, Run too.
    expect(button(t.runCode).attributes.class).toBe('trace-btn');
    expect(dom.all().filter(node => node.nodeName === 'BUTTON' && node.attributes.class === 'trace-btn primary')).toHaveLength(1);
    await press(action(t.tryAgain)!);
    expect(editorFocus.count).toBe(1);
    // A wrong Check opens Compare. Hint 1 was the tab open by default before it, so it counts as read (Relief 27 Oct 13:16):
    // the footer offers Hint 2; once that is open there is no next hint.
    expect(open()).toBe('py-demo-fix-sum-rail-tab-compare');
    expect(action(t.tabHint1)).toBeUndefined();
    await press(action(t.tabHint2)!);
    expect(tabOf('rail', 'hint2').attributes['aria-selected']).toBe('true');
    expect(action(t.tabHint2)).toBeUndefined();
    // Relief 27 Oct 12:42: a Run after it ends Not yet's footer, so Check is the one filled button again.
    await press(button(t.runCode));
    expect(action(t.tryAgain)).toBeUndefined();
    expect(button(t.check).attributes.class).toBe('trace-btn primary');
    expect(button(t.runCode).attributes.class).toBe('trace-btn');
    reply = right;
    await press(button(t.check));
    expect(action(t.tryAgain)).toBeUndefined();
  });
  it('axe heading-order (28 Oct): under the player\'s step heading (h2) no heading jumps a level, through the run, the evidence, the stuck verdict and the model', async () => {
    const levels = () => [2, ...dom.all().filter(node => /^H[1-6]$/.test(node.nodeName)).map(node => Number(node.nodeName[1]))];
    const jumps = () => levels().flatMap((level, k, all) => (k && level > all[k - 1]! + 1 ? [`h${all[k - 1]} then h${level}`] : []));
    const wrong = { correct: false, awarded: 0, cases: [{ id: 'case-1', passed: false, visible: true }, { id: 'case-2', passed: true, visible: false }] };
    await mount({
      onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }, { id: 'case-2', input: ['10', '5'] }],
      onCheckCases: async () => wrong,
      onRevealStep: async () => ({ awarded: 2, answer: ['a = int(input())', 'b = int(input())', 'print(a + b)'] }),
    });
    expect(text()).toContain(t.wrongFirst);
    expect(jumps()).toEqual([]);
    await press(button(t.check)); await press(button(t.check));
    expect(text()).toContain(t.casesTitle); expect(text()).toContain(t.nudgeTitle);
    expect(jumps()).toEqual([]);
    await press(button(t.check)); await press(button(t.showMe));
    expect(text()).toContain(t.modelTitle);
    expect(levels()).toEqual(expect.arrayContaining([3, 4]));
    expect(jumps()).toEqual([]);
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

// D1: Run replays the child's own program (LineRunner autoPlay).
describe('the Run replay (LineRunner autoPlay)', () => {
  const steps: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { coins: "'12'" }, out: '' }, { line: 3, vars: { coins: "'12'", gift: '8' }, out: '' }];
  const code = 'coins = input()\ngift = int(input())\ntotal = coins + gift';
  const error = { line: 3, text: 'Python stopped with an error on line 3: Text and a number cannot be added together.', detail: 'Traceback (most recent call last):\n  File "my_program.py", line 3\nTypeError: x' };
  const reduce = (matches: boolean) => vi.stubGlobal('window', { event: undefined, innerHeight: 800, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {}, matchMedia: () => ({ matches, addEventListener() {}, removeEventListener() {} }) });
  const show = async () => { await act(async () => { root!.render(createElement(LineRunner, { code, steps, input: ['12', '8'], t, autoPlay: true, error })); }); };
  const node = (name: string) => dom.all().find(each => each.nodeName === name)!;
  // The replay's own line (round 2 moved the action row under the Screen, so it is no longer the first status).
  const status = () => dom.all().find(each => each.attributes.role === 'status' && each.attributes.class === 'py-runner-now')!;
  const key = async (name: string, extra: object = {}) => { await act(async () => { reactProps(node('SECTION')).onKeyDown?.({ key: name, preventDefault() {}, ...extra }); }); };
  const announced = () => dom.all().find(each => each.attributes.class === 'py-sr')!.textContent;
  const output = () => dom.all().find(each => each.nodeName === 'PRE' && each.parentNode?.attributes.class === 'py-output')!.textContent;
  const crashLine = () => dom.all().filter(each => each.nodeName === 'LI' && each.attributes['data-error']).map(each => each.textContent);

  it('the Owner 20 Oct P1: each replay step (Run, Next, Back) goes to the player for its cast; a crash marks the last step; gone on unmount', async () => {
    reduce(true);
    const got: ({ at: number; error: boolean; n: number } | null)[] = [];
    await mount({ initialCode: 'x = 1', onReplayStep: replay => got.push(replay && { at: replay.at, error: replay.error, n: replay.steps.length }) });
    runReply = () => ({ kind: 'error', out: '', error: 'TypeError: x', line: 3, timedOut: false, truncated: false, steps });
    await press(button(t.runCode));
    expect(got.at(-1)).toEqual({ at: 0, error: true, n: 3 });
    await press(button(t.forward)); expect(got.at(-1)?.at).toBe(1);
    await press(button(t.forward)); expect(got.at(-1)?.at).toBe(2);
    await press(button(t.back)); expect(got.at(-1)?.at).toBe(1);
    await act(async () => { root!.unmount(); }); root = createRoot(dom as unknown as HTMLElement);
    expect(got.at(-1)).toBeNull();
  });
  it('Relief 06:28 P2 3: a Run that stopped before any traced line (a SyntaxError) still gives the cast one error step on its line', async () => {
    reduce(true);
    const got: ({ at: number; error: boolean; line: number } | null)[] = [];
    await mount({ initialCode: 'print(1', onReplayStep: replay => got.push(replay && { at: replay.at, error: replay.error, line: replay.steps[0]!.line }) });
    runReply = () => ({ kind: 'error', out: '', error: "SyntaxError: '(' was never closed", line: 1, timedOut: false, truncated: false });
    await press(button(t.runCode));
    expect(got.at(-1)).toEqual({ at: 0, error: true, line: 1 });
  });
  it('Relief 06:28 P2 5: Lite / Motion off (data-motion=calm) still plays by itself, at the calm pace; the device setting starts still', async () => {
    reduce(false);
    vi.stubGlobal('document', { activeElement: null, body: null, getElementById: () => null, documentElement: { dataset: { motion: 'calm' } } });
    vi.useFakeTimers();
    await show();
    expect(status().textContent).toBe('Line 1 runs next');
    await act(async () => { vi.advanceTimersByTime(STEP_MS + 50); });
    expect(status().textContent).toBe('Line 1 runs next');
    await act(async () => { vi.advanceTimersByTime(CALM_STEP_MS - STEP_MS); });
    expect(status().textContent).toBe('Line 2 runs next');
  });

  it('prefers-reduced-motion: no auto-play, it starts at step 1; the arrow keys step and the crash shows on the last step', async () => {
    reduce(true);
    vi.useFakeTimers();
    await show();
    expect(status().textContent).toBe('Line 1 runs next');
    expect(() => button(t.play)).not.toThrow();
    // H1 review: Back at step 1 stays focusable (aria-disabled, not disabled) and does nothing
    expect([button(t.back).attributes['aria-disabled'], button(t.back).attributes.disabled]).toEqual(['true', undefined]);
    await press(button(t.back));
    expect(status().textContent).toBe('Line 1 runs next');
    await act(async () => { vi.advanceTimersByTime(STEP_MS * 3); });
    expect(status().textContent).toBe('Line 1 runs next');
    await key('ArrowRight');
    expect(status().textContent).toBe('Line 2 runs next');
    await key('ArrowLeft'); await key('ArrowLeft');
    expect(status().textContent).toBe('Line 1 runs next');
    // the screen shows the crash only on the last step (the run log beside it lists the whole run, its last row the error)
    expect(dom.all().some(each => each.attributes.class === 'py-run-error')).toBe(false);
    await key('ArrowRight'); await key('ArrowRight'); await key('ArrowRight');
    expect(status().textContent).toBe('Stopped on line 3');
    expect(crashLine()).toEqual(['total = coins + gift']);
    expect(text()).toContain(error.text);
    // E3: Python's error message is open (no fold) under the plain words, with its own heading
    expect(dom.all().some(each => each.nodeName === 'DETAILS')).toBe(false);
    const head = node('H4');
    expect(head.textContent).toBe(t.pyDetail);
    const detail = dom.all().find(each => each.attributes.class === 'py-error-detail')!;
    expect(detail.textContent).toContain('TypeError: x');
    expect(detail.attributes['aria-labelledby']).toBe(head.attributes.id);
    expect(detail.attributes.tabindex).toBe('0');
    // the end is announced once, politely: the screen and the error
    expect(dom.all().find(each => each.attributes.class === 'py-sr')!.textContent).toBe(`${t.output}: ${t.noOutput} ${error.text}`);
  });

  it('arrow keys with Alt, Ctrl, Meta or Shift are left to the browser', async () => {
    reduce(true);
    await show();
    for (const extra of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) await key('ArrowRight', extra);
    expect(status().textContent).toBe('Line 1 runs next');
    await key('ArrowRight');
    expect(status().textContent).toBe('Line 2 runs next');
    expect(th.stoppedAt).toBe('หยุดที่บรรทัด {n}');
  });

  it('a crash on line 1 (one step) still announces the error; the crash step shows the whole screen, prompt included', async () => {
    reduce(false);
    const crash = { line: 1, text: 'Python stopped with an error on line 1', out: 'Name: ' };
    await act(async () => { root!.render(createElement(LineRunner, { code: "name = input('Name: ')", steps: [{ line: 1, vars: {}, out: '' }], t, autoPlay: true, error: crash })); });
    expect(status().textContent).toBe('Stopped on line 1');
    expect(output()).toBe('Name: ');
    expect(announced()).toBe(`${t.output}: Name:  ${crash.text}`);
    expect(() => button(t.play)).toThrow(); // one step: nothing to play
  });

  it('startAtEnd (a step-cap replay) opens on the last step and does not play 1000 steps by itself', async () => {
    reduce(false);
    vi.useFakeTimers();
    await act(async () => { root!.render(createElement(LineRunner, { code, steps, input: ['12', '8'], t, autoPlay: true, error, startAtEnd: true })); });
    expect(status().textContent).toBe('Stopped on line 3');
    expect(button(t.play)).toBeTruthy();
    await act(async () => { vi.advanceTimersByTime(STEP_MS * 3); });
    expect(status().textContent).toBe('Stopped on line 3');
    expect(announced()).toContain(error.text);
    await press(button(t.back));
    expect(status().textContent).toBe('Line 2 runs next');
    expect(output()).toBe(t.noOutput);
  });

  it('plays by itself every 700 ms with the status silent while playing; Pause stops; Back and Next still work', async () => {
    reduce(false);
    vi.useFakeTimers();
    await show();
    expect(button(t.pause)).toBeTruthy();
    expect(status().attributes['aria-live']).toBe('off');
    await act(async () => { vi.advanceTimersByTime(STEP_MS); });
    expect(status().textContent).toBe('Line 2 runs next');
    await press(button(t.pause));
    expect(status().attributes['aria-live']).toBe('polite');
    await act(async () => { vi.advanceTimersByTime(STEP_MS * 3); });
    expect(status().textContent).toBe('Line 2 runs next');
    await press(button(t.back));
    expect(status().textContent).toBe('Line 1 runs next');
    await press(button(t.play));
    await act(async () => { vi.advanceTimersByTime(STEP_MS); });
    await act(async () => { vi.advanceTimersByTime(STEP_MS); });
    expect(status().textContent).toBe('Stopped on line 3');
    expect(button(t.play)).toBeTruthy(); // stopped at the end
    expect(crashLine()).toEqual(['total = coins + gift']);
  });

  it('H1: the editor is the replay (no second copy of the program): the line that runs next and each line\'s values at its end, cleared by an edit', async () => {
    reduce(true);
    await mount({ initialCode: 'x = 1' });
    runReply = () => ({ kind: 'error', out: '', error: 'Traceback (most recent call last):\n  File "my_program.py", line 3, in <module>\n    total = coins + gift\nTypeError: can only concatenate str (not "int") to str', line: 3, timedOut: false, truncated: false, steps });
    await press(button(t.runCode));
    expect(dom.all().some(each => ['py-runner', 'py-output', 'pc-run'].includes(each.attributes.class ?? ''))).toBe(false);
    expect(editor().debug).toEqual({ line: 1, notes: new Map() });
    expect(editor().errorLine).toBeNull();
    // H1 review: Back at the first step is aria-disabled (still focusable) and does nothing
    expect([button(t.back).attributes['aria-disabled'], button(t.back).attributes.disabled]).toEqual(['true', undefined]);
    expect(button(t.forward).attributes['aria-disabled']).toBeUndefined();
    await press(button(t.back));
    expect(editor().debug?.line).toBe(1);
    await press(button(t.forward));
    expect(editor().debug).toEqual({ line: 2, notes: new Map([[1, "coins = '12'"]]) });
    await press(button(t.forward));
    // the last step: the crash line marked as the error and its note the error's type
    expect(editor().debug).toEqual({ line: 3, notes: new Map([[1, "coins = '12'"], [2, 'gift = 8'], [3, 'TypeError']]) });
    expect(editor().errorLine).toBe(3);
    // Next at the last step: aria-disabled, focusable, does nothing (focus does not drop to the page)
    expect([button(t.forward).attributes['aria-disabled'], button(t.forward).attributes.disabled]).toEqual(['true', undefined]);
    await press(button(t.forward));
    expect(editor().debug?.line).toBe(3);
    expect(text()).toContain(fill(t.errorAt, { n: 3 }));
    expect(text()).toContain(t.why.textNumber);
    await type('x = 2');
    expect(editor().debug).toBeNull();
    expect(dom.all().some(each => each.attributes.class === 'pc-replay')).toBe(false);
  });

  it('H1: the console tabs (Screen, Error, Steps): one tab stop, the arrow keys skip a disabled tab; Steps rows move the replay; the verdict under the console takes focus', async () => {
    reduce(true);
    runReply = () => ({ kind: 'ok', out: '', error: null, line: null, timedOut: false, truncated: false, steps });
    const wrong = { correct: false, awarded: 0, cases: [{ id: 'case-1', passed: false, visible: true }] };
    await mount({ initialCode: code, onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }], onCheckCases: async () => wrong });
    const screen = tabOf('con', 'screen'), error = tabOf('con', 'error'), stepsTab = tabOf('con', 'steps');
    expect(byId('py-demo-fix-sum-con-tab-screen')!.parentNode!.attributes.role).toBe('tablist');
    expect([screen, error, stepsTab].map(each => each.attributes.tabindex)).toEqual(['0', '-1', '-1']);
    // before a Run: only Screen opens (no error, no steps)
    expect([error.attributes['aria-disabled'], stepsTab.attributes['aria-disabled']]).toEqual(['true', 'true']);
    await press(button(t.runCode));
    expect(tabOf('con', 'error').attributes['aria-disabled']).toBe('true');
    expect(tabOf('con', 'steps').attributes['aria-disabled']).toBeUndefined();
    let prevented = false;
    await act(async () => { reactProps(tabOf('con', 'screen')).onKeyDown?.({ key: 'ArrowRight', preventDefault() { prevented = true; } }); });
    expect(prevented).toBe(true);
    expect(tabOf('con', 'steps').attributes['aria-selected']).toBe('true');
    expect(panelOf('con', 'steps').attributes.hidden).toBeUndefined();
    expect(panelOf('con', 'screen').attributes.hidden).toBe('');
    // the disabled Error tab does not open on a click either
    await press(tabOf('con', 'error'));
    expect(tabOf('con', 'steps').attributes['aria-selected']).toBe('true');
    const rows = panelOf('con', 'steps').all().filter(each => each.nodeName === 'BUTTON');
    expect(rows).toHaveLength(2); // the end step has no row
    await press(rows[1]!);
    expect(status().textContent).toBe('Line 2 runs next');
    expect(editor().debug?.line).toBe(2);
    // ArrowRight on the replay controls steps it (HKICO R2: no longer the whole action row); one a tab list used is not stepped again
    await act(async () => { reactProps(dom.all().find(each => each.attributes.class === 'pc-replay')!).onKeyDown?.({ key: 'ArrowRight', preventDefault() {} }); });
    expect(status().textContent).toBe('Line 3 runs next');
    await act(async () => { reactProps(dom.all().find(each => (each.attributes.class ?? '').startsWith('pc-console'))!).onKeyDown?.({ key: 'ArrowLeft', defaultPrevented: true, preventDefault() {} }); });
    expect(status().textContent).toBe('Line 3 runs next');
    const at = (name: string) => dom.all().findIndex(each => (each.attributes.class ?? '').split(' ').includes(name));
    const focused: Node[] = []; const was = Node.prototype.focus;
    Node.prototype.focus = function (this: Node) { focused.push(this); };
    try { await press(button(t.check)); } finally { Node.prototype.focus = was; }
    const verdict = dom.all().find(each => each.attributes.class === 'py-verdict')!;
    expect(focused.at(-1)).toBe(verdict);
    expect(verdict.parentNode!.attributes.class).toBe('py-tray');
    expect(verdict.parentNode!.parentNode!.attributes.class).toBe('pc-task-body');
    // Relief 18:11 P2: console, then actions, then verdict tray (prevents actions jumping when tray folds).
    expect(at('pc-console')).toBeLessThan(at('pc-actions'));
    expect(at('pc-actions')).toBeLessThan(at('py-verdict'));
  });

  it("a code step passes the run's whole screen to the crash step and opens the Error tab; a stepCap Run opens on its last step", async () => {
    reduce(false);
    await mount({ initialCode: "name = input('Name: ')" });
    runReply = () => ({ kind: 'error', out: 'Name: ', error: 'Traceback (most recent call last):\n  File "my_program.py", line 1, in <module>\nEOFError: EOF when reading a line', line: 1, timedOut: false, truncated: false, steps: [{ line: 1, vars: {}, out: '' }] });
    await press(button(t.runCode));
    expect(panelOf('con', 'screen').all().find(each => each.nodeName === 'PRE')!.textContent).toBe('Name: ');
    // H1: a crash opens the Error tab by itself (here at once: one step is the end)
    expect(tabOf('con', 'error').attributes['aria-selected']).toBe('true');
    expect(panelOf('con', 'error').textContent).toContain(t.why.eof);
    expect(panelOf('con', 'error').textContent).toContain('EOFError: EOF when reading a line');
    await type('n = 0');
    // the edit cleared the Run: the Error tab cannot stay open
    expect(tabOf('con', 'screen').attributes['aria-selected']).toBe('true');
    runReply = () => ({ kind: 'stepCap', out: '', error: 'Traceback (most recent call last):\nRuntimeError: STEP_CAP', line: 3, timedOut: false, truncated: false, steps });
    await press(button(t.runCode));
    expect(status().textContent).toBe('Stopped on line 3');
    expect(text()).toContain(t.why.stepCap);
    // E3 review: the step cap's RuntimeError is ours: no Python message box, and the log's last row is the plain sentence
    expect(dom.all().some(each => each.attributes.class === 'py-error-detail')).toBe(false);
    expect(text()).not.toContain('STEP_CAP');
  });

  it('H1: under prefers-reduced-motion a crash Run opens the Error tab at once (the replay does not play to the end)', async () => {
    reduce(true);
    await mount({ initialCode: 'x = 1' });
    runReply = () => ({ kind: 'error', out: '', error: 'TypeError: x', line: 3, timedOut: false, truncated: false, steps });
    await press(button(t.runCode));
    expect(status().textContent).toBe('Line 1 runs next');
    expect(tabOf('con', 'error').attributes['aria-selected']).toBe('true');
    // once per Run: the child can go back to Screen while stepping
    await press(tabOf('con', 'screen'));
    await press(button(t.forward));
    expect(tabOf('con', 'screen').attributes['aria-selected']).toBe('true');
  });

  it('H1 review: a playing crash Run paused within its first step does not open the Error tab early; it opens at the crash', async () => {
    reduce(false);
    vi.useFakeTimers();
    await mount({ initialCode: 'x = 1' });
    runReply = () => ({ kind: 'error', out: '', error: 'TypeError: x', line: 3, timedOut: false, truncated: false, steps });
    await press(button(t.runCode));
    await press(button(t.pause));
    expect(status().textContent).toBe('Line 1 runs next');
    expect(tabOf('con', 'screen').attributes['aria-selected']).toBe('true');
    await press(button(t.play));
    await act(async () => { vi.advanceTimersByTime(STEP_MS); });
    expect(tabOf('con', 'screen').attributes['aria-selected']).toBe('true');
    await act(async () => { vi.advanceTimersByTime(STEP_MS); });
    expect(status().textContent).toBe('Stopped on line 3');
    expect(tabOf('con', 'error').attributes['aria-selected']).toBe('true');
    vi.useRealTimers();
  });

  it('H1 review: the comparison sentence keeps its place hidden mid-replay and shows (and is spoken) at the end', async () => {
    reduce(false);
    vi.useFakeTimers();
    await mount({ initialCode: 'x = 1' });
    const played: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { x: '7' }, out: '' }, { line: 3, vars: { x: '7' }, out: '7\n' }];
    runReply = () => ({ kind: 'ok', out: '7\n', error: null, line: null, timedOut: false, truncated: false, steps: played });
    await press(button(t.runCode));
    const line = () => byId('py-demo-fix-sum-ev-line')!;
    const say = () => byId('py-demo-fix-sum-ev-say')!.textContent;
    expect(line().attributes['data-wait']).toBe('true');
    expect(say()).toBe('');
    await act(async () => { vi.advanceTimersByTime(STEP_MS); });
    expect(line().attributes['data-wait']).toBe('true');
    await act(async () => { vi.advanceTimersByTime(STEP_MS); });
    expect(line().attributes['data-wait']).toBeUndefined();
    expect(say()).toBe(line().textContent);
    expect(say()).toContain('7');
    // stepping back hides it again (the Screen tab no longer shows the whole run)
    await press(button(t.back));
    expect(line().attributes['data-wait']).toBe('true');
    vi.useRealTimers();
  });

  it('E3 review: a cut replay says so once (the log\'s last row), not again under the runner', async () => {
    reduce(true);
    await mount({ initialCode: 'n = 1' });
    runReply = () => ({ kind: 'ok', out: '', error: null, line: null, timedOut: false, truncated: false, traceCut: true, steps });
    await press(button(t.runCode));
    expect(text().split(t.traceCut)).toHaveLength(2);
    expect(dom.all().find(each => each.nodeName === 'LI' && each.attributes['data-kind'] === 'note')!.textContent).toContain(t.traceCut);
  });

  it('without steps (a SyntaxError) the error shows its child words with Python\'s message open under them, line breaks kept', async () => {
    await mount({ initialCode: 'print("hi"' });
    runReply = () => ({ kind: 'error', out: '', error: '  File "my_program.py", line 1\n    print("hi"\n         ^\nSyntaxError: \'(\' was never closed', line: 1, timedOut: false, truncated: false });
    await press(button(t.runCode));
    expect(text()).toContain(t.why.syntax);
    const detail = dom.all().find(each => each.attributes.class === 'py-error-detail')!;
    expect(detail.nodeName).toBe('PRE');
    expect(detail.textContent.split('\n')).toHaveLength(4);
    const box = dom.all().find(each => each.attributes.class === 'py-run-error')!;
    expect(box.all().some(each => each.nodeName === 'DETAILS')).toBe(false);
    const head = box.all().find(each => each.nodeName === 'H3')!; // under the console's step heading (h2)
    expect(head.textContent).toBe(t.pyDetail);
    expect(head.attributes.id).toBe('py-demo-fix-sum-pydetail');
    expect(detail.attributes['aria-labelledby']).toBe('py-demo-fix-sum-pydetail');
    // H1 review: no dead tab stop: the console panel (focusable) scrolls, not the traceback
    expect(detail.attributes.tabindex).toBeUndefined();
    expect(panelOf('con', 'error').attributes.tabindex).toBe('0');
    expect(th.pyDetail).toBe('ข้อความแจ้งข้อผิดพลาดจาก Python');
  });

  it('E3: the run log beside the replay: one button per line, the current step marked; a click or Enter jumps the replay', async () => {
    reduce(true);
    await show();
    // E3 review (axe listitem): a plain list named by its heading, not a log region
    const log = dom.all().find(each => each.nodeName === 'OL' && each.parentNode?.attributes.class === 'py-log')!;
    expect(log.attributes.role).toBeUndefined();
    expect(log.attributes['aria-live']).toBeUndefined();
    const heading = dom.all().find(each => each.nodeName === 'H3' && each.attributes.id === log.attributes['aria-labelledby'])!;
    expect(heading.textContent).toBe(t.logTitle);
    const rows = () => log.all().filter(each => each.nodeName === 'BUTTON');
    expect(rows().map(each => each.textContent)).toEqual([
      'Line 1coins = input()coins = \'12\'', 'Line 2gift = int(input())gift = 8', 'Line 3total = coins + giftTypeError: x',
    ]);
    const current = () => rows().findIndex(each => each.attributes['aria-current'] === 'step');
    const tabbable = () => rows().filter(each => each.attributes.tabindex === '0').length;
    expect(current()).toBe(0);
    expect(tabbable()).toBe(1); // one tab stop: the current row
    // a click (Enter or Space on a button) moves the replay to that row's step
    await press(rows()[2]!);
    expect(status().textContent).toBe('Stopped on line 3');
    expect(current()).toBe(2);
    expect(rows()[2]!.attributes.tabindex).toBe('0');
    await press(rows()[1]!);
    expect(status().textContent).toBe('Line 2 runs next');
    // the runner's own Next moves the mark too
    await press(button(t.forward));
    expect(current()).toBe(2);
    // ArrowUp/Down belong to the log (the runner's ArrowLeft/Right are not triggered)
    let stopped = false;
    await act(async () => { reactProps(rows()[2]!).onKeyDown?.({ key: 'ArrowUp', preventDefault() {}, stopPropagation() { stopped = true; } }); });
    expect(stopped).toBe(true);
    expect(status().textContent).toBe('Stopped on line 3');
  });

  it('E3: a learn runner (no frames, no error) gets the log too; the last step (the end) has no row of its own', async () => {
    reduce(true);
    const learn: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { a: '5' }, out: '' }, { line: 0, vars: { a: '5' }, out: '5\n' }];
    await act(async () => { root!.render(createElement(LineRunner, { code: 'a = 5\nprint(a)', steps: learn, t: th })); });
    const rows = dom.all().filter(each => each.nodeName === 'BUTTON' && each.parentNode?.parentNode?.parentNode?.attributes.class === 'py-log');
    expect(rows.map(each => each.textContent)).toEqual(['บรรทัด 1a = 5a = 5', 'บรรทัด 2print(a)จอขึ้น 5']);
    await press(button(th.forward)); await press(button(th.forward));
    // E3 review: at the end of a run that finished, the last row is marked
    expect(rows.map(each => each.attributes['aria-current'])).toEqual([undefined, 'step']);
    expect(rows[1]!.attributes.tabindex).toBe('0');
  });

  it('E3 review: the log\'s rows are memoised: a step re-renders only the two rows whose mark changes', async () => {
    reduce(true);
    // each row reads t.logLine once per render, nothing else does
    let reads = 0;
    const counted = new Proxy(t, { get: (target, key, receiver) => { if (key === 'logLine') reads += 1; return Reflect.get(target, key, receiver) as unknown; } });
    const many: PyRunnerStep[] = Array.from({ length: 8 }, (_, i) => ({ line: 1, vars: { i: String(i) }, out: '' }));
    await act(async () => { root!.render(createElement(LineRunner, { code: 'i += 1', steps: many, t: counted })); });
    expect(reads).toBe(7);
    reads = 0;
    await press(button(t.forward));
    expect(reads).toBe(2);
    reads = 0;
    await press(button(t.forward)); await press(button(t.forward));
    expect(reads).toBe(4);
  });

  it('one wrong line on the screen says "1 line", more say "N lines"', async () => {
    const reply = (lines: number) => ({ correct: false, awarded: 0, cases: [{ id: 'case-1', passed: false, visible: true, rescue: { lines } }] });
    let lines = 1;
    await mount({ ask: bare, onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }], onCheckCases: async () => reply(lines) });
    await press(button(t.check));
    expect(text()).toContain('the screen should show 1 line');
    expect(text()).not.toContain('1 lines');
    lines = 3;
    await press(button(t.check));
    expect(text()).toContain('the screen should show 3 lines');
  });
});

// D2: the evidence after Run (what should show next to what the program shows) and the free hints.
describe('the evidence after Run (D2)', () => {
  const ev = (want: string[], out: string, end: Parameters<typeof evidence>[2] = null, copy = t) => evidence(want, out, end, copy);
  it('says what differs on the first different line, in English and Thai, compared the way the server judges', () => {
    expect(ev(['20', '15'], '20\n15\n')).toMatchObject({ first: null, sentence: "Your screen matches the example. Press 'Check' to try the hidden tests." });
    expect(ev(['20', '15'], '20\r\n15\n\n').first).toBeNull(); // CRLF and final newlines do not count
    expect(ev(['20', '15'], '128\n15\n')).toMatchObject({ first: 1, sentence: 'Line 1 should be 20, but your program printed 128.' });
    expect(ev(['12', '14'], '12\n')).toMatchObject({ first: 2, sentence: 'Line 2 should be 14, but your program printed nothing there.' });
    expect(ev(['20', '15'], '', { crash: true, line: 3 })).toMatchObject({ first: 1, sentence: 'Your program stopped at code line 3 before printing line 1.' });
    expect(ev(['20', '15'], '20\n', { crash: true, line: null }).sentence).toBe('Your program stopped with an error before printing line 2.');
    expect(ev(['20', '15'], '20\n15\n', { crash: true, line: 4 }).sentence).toBe(t.ev.matchCrash);
    expect(ev(['3'], '3\n2\n')).toMatchObject({ first: 2, sentence: 'The screen should stop after line 1, but your program also printed line 2: 2.' });
    expect(ev(['3'], '', { timeout: true }).sentence).toBe(t.timeout);
    // spaces count (the server keeps them), so they show as · ; an empty line is said in words
    expect(ev(['1 1'], '1 1 \n').sentence).toBe('Line 1 should be 1 1, but your program printed 1 1·.');
    expect(ev(['a', '', 'b'], 'a\nx\nb').sentence).toBe('Line 2 should be (an empty line), but your program printed x.');
    expect(ev(['12', '14'], '12\n', null, th).sentence).toBe('บรรทัดที่ 2 ควรขึ้น 14 แต่โปรแกรมไม่ได้แสดงอะไรในบรรทัดนั้น');
    expect(ev(['20', '15'], '128\n15\n', null, th).sentence).toBe('บรรทัดที่ 1 ควรขึ้น 20 แต่โปรแกรมแสดง 128');
    expect(ev(['20', '15'], '', { crash: true, line: 3 }, th).sentence).toBe('โปรแกรมหยุดที่บรรทัด 3 ของโค้ด ก่อนจะแสดงบรรทัดที่ 1 บนจอ');
    expect(ev(['5'], '5', null, th).sentence).toBe(fill(th.ev.match, { b: th.check }));
  });
  it('names the Check button as it reads on the screen, and says the tests passed once the step is done (Relief 14 Nov P1 #1)', () => {
    expect(evidence(['5'], '5', null, t, { button: 'Check my code' }).sentence).toBe("Your screen matches the example. Press 'Check my code' to try the hidden tests.");
    expect(evidence(['5'], '5', null, th, { button: 'ตรวจโค้ด' }).sentence).toBe("จอขึ้นตรงกับตัวอย่างแล้ว กด 'ตรวจโค้ด' เพื่อลองกับชุดที่ซ่อนไว้");
    expect(evidence(['5'], '5', null, t, { done: true }).sentence).toBe(t.ev.matchDone);
    expect(evidence(['5'], '5', null, th, { done: true }).sentence).not.toMatch(/[A-Za-z]/);
    for (const copy of [t, th]) expect(copy.flow.checkDone).not.toMatch(copy === th ? /[A-Za-z]/ : /Press/);
    // A mismatch still says what differs, done or not.
    expect(evidence(['5'], '6', null, t, { done: true }).first).toBe(1);
  });
  it('a Run shows both columns; the first different line says so in words and points at the sentence', async () => {
    await mount();
    expect(text()).toContain(t.ev.want);
    expect(text()).toContain(t.ev.got);
    expect(text()).toContain('Line 1 should be 5, but your program printed 23.');
    const marked = dom.all().filter(each => each.nodeName === 'LI' && each.attributes['data-diff']);
    expect(marked).toHaveLength(2); // the same line in both columns
    for (const each of marked) {
      expect(each.textContent).toContain(t.differs);
      // The panel's own copy of the sentence: a block lesson's line may say the Check's ribbon instead (Relief 27 Oct 18:44 #6).
      expect(each.attributes['aria-describedby']).toBe('py-demo-fix-sum-ev-why');
    }
    expect(dom.all().find(each => each.attributes.id === 'py-demo-fix-sum-ev-why')!.textContent).toBe('Line 1 should be 5, but your program printed 23.');
    expect(dom.all().find(each => each.attributes.id === 'py-demo-fix-sum-ev-line')!.textContent).toBe('Line 1 should be 5, but your program printed 23.');
    runReply = () => ({ kind: 'ok', out: '5\n', error: null, line: null, timedOut: false, truncated: false });
    await press(button(t.runCode));
    expect(text()).toContain(fill(t.ev.match, { b: t.check }));
    expect(dom.all().some(each => each.attributes['data-diff'])).toBe(false);
  });
  it('only the sentence is a live region, not the columns; any edit clears an ok or timeout Run and its panel (D2 review)', async () => {
    await mount();
    const live = dom.all().filter(each => each.attributes['aria-live'] && each.textContent.includes(t.ev.want));
    expect(live).toEqual([]);
    const line = dom.all().find(each => each.attributes.id === 'py-demo-fix-sum-ev-line')!;
    expect(line.attributes.role).toBeUndefined();
    const say = dom.all().find(each => each.attributes.id === 'py-demo-fix-sum-ev-say')!;
    expect([say.attributes.role, say.attributes['aria-live'], say.textContent]).toEqual(['status', 'polite', line.textContent]);
    await type('a = 1');
    expect(text()).not.toContain(t.ev.want);
    expect(text()).not.toContain(t.wrongFirst);
    runReply = () => ({ kind: 'timeout', out: '', error: null, line: null, timedOut: true, truncated: false });
    await press(button(t.runCode));
    expect(text()).toContain(t.timeout);
    await type('a = 2');
    expect(text()).not.toContain(t.timeout);
  });
  it('a crash names the code line; a timeout says so once; a step without expected lines has no panel', async () => {
    await mount({ initialCode: 'x = 1' });
    runReply = () => ({ kind: 'error', out: '', error: "NameError: name 'y' is not defined", line: 2, timedOut: false, truncated: false });
    await press(button(t.runCode));
    expect(text()).toContain('Your program stopped at code line 2 before printing line 1.');
    runReply = () => ({ kind: 'timeout', out: '', error: null, line: null, timedOut: true, truncated: false });
    await press(button(t.runCode));
    // the visible sentence, its spoken copy in the status and the hidden copy the marked line points at (Relief 27 Oct 18:44 #6)
    expect(text().split(t.timeout)).toHaveLength(4);
    await act(async () => { root!.render(createElement(Host, { ask: bare, initialCode: 'x = 1' })); });
    await press(button(t.runCode));
    expect(text()).not.toContain(t.ev.want);
  });
  it('Thai: the panel headings and the sentence', () => {
    expect([th.ev.want, th.ev.got]).toEqual(['สิ่งที่ควรขึ้นบนจอ', 'สิ่งที่โปรแกรมแสดงบนจอ']);
    expect(Object.keys(th.ev).sort()).toEqual(Object.keys(t.ev).sort());
  });
});

describe('the hints of a code step (D2): free and there from the start', () => {
  it('at 0 wrong Checks: Hint 1 (the idea and maths) and Hint 2 (the skeleton) are tabs, Show me how is not there; from 3 it is in Hint 2', () => {
    const html = page();
    expect(html).toContain(`<span class="trace-tool-label">${t.tabHint1}</span>`);
    expect(html).toContain(`<span class="trace-tool-label">${t.tabHint2}</span>`);
    expect(html).toContain(`<span class="trace-tool-label">${t.tabCompare}</span>`);
    expect(html).toContain(pyCodeDemo.hints[0].en);
    expect(html).toContain('a = ___(input())');
    expect(html).toContain(t.hintsFree);
    expect(html).not.toContain(`>${t.showMe}</button>`);
    expect(page({ wrong: 2 })).not.toContain(`>${t.showMe}</button>`);
    const three = page({ wrong: 3, onRevealStep: async () => ({ awarded: 0, answer: [] }) });
    const hint2 = three.indexOf('id="py-demo-fix-sum-rail-tool-hint2"');
    expect(three.indexOf(`>${t.showMe}</button>`)).toBeGreaterThan(hint2);
    // H1 review: Show me how comes before the skeleton, so it is in view at 1280x720
    expect(three.indexOf(`>${t.showMe}</button>`)).toBeLessThan(three.indexOf('a = ___(input())', hint2));
  });
  it('in Thai', () => {
    const html = page({ locale: 'th', t: th });
    expect(html).toContain(`<span class="trace-tool-label">${th.tabHint1}</span>`);
    expect(html).toContain(th.skeletonHow);
    // P3: a Thai plan shows in Thai, the English one in English
    const thaiAsk = { ...ask, skeletonTh: 'a = ___(input())  # ตรวจดู: input() ให้ค่าแบบไหน\nb = ___(input())\nprint(a + b)\n' };
    expect(page({ locale: 'th', t: th, ask: thaiAsk })).toContain('# ตรวจดู: input() ให้ค่าแบบไหน');
    expect(page({ locale: 'th', t: th, ask: thaiAsk })).not.toContain('# check:');
    expect(page({ ask: thaiAsk })).not.toContain('ตรวจดู');
    const words = [th.console, th.tabScreen, th.tabError, th.tabSteps, th.tabTask, th.tabHint1, th.tabHint2, th.tabCompare, th.railTabs, th.hintsFree, th.compareWait, th.boxesWait].join(' ');
    expect(words).not.toMatch(/คุณ|หนู|เธอ|ผม|ฉัน|เรา/);
  });
});

describe('F1 + H1: the side rail on a wide screen and the game slot', () => {
  const classes = () => dom.all().filter(node => node.nodeType === 1).map(node => node.getAttribute('class') ?? '');
  const at = (name: string) => classes().findIndex(each => each.split(' ').includes(name));
  function Railed({ wide }: { wide: boolean }) {
    const [slot, setSlot] = useState<HTMLElement | null>(null); const [game, setGame] = useState<HTMLElement | null>(null); const [bar, setBar] = useState<HTMLElement | null>(null);
    return createElement('div', null,
      createElement('div', { className: 'bar-slot', ref: setBar }),
      createElement('div', { className: 'game-slot', ref: setGame }),
      createElement('aside', { className: 'rail-slot', ref: setSlot }),
      createElement(CodeTask, base({ wrong: 3, onRevealStep: async () => ({ awarded: 0, answer: [] }), rail: wide ? slot : null, game, bar, task: wide ? createElement('p', { className: 'task-text' }, 'the task') : undefined })));
  }
  const inside = (slot: string, name: string) => dom.all().find(node => node.getAttribute?.('class') === slot)!.all().some(node => (node.getAttribute?.('class') ?? '').split(' ').includes(name));
  it('wide: the tabs (Task first and open, the hints, Compare) and Show me how go into the rail, before the editor in the page; the boxes into the game slot, Run, Check and the verdict into the bar over it', async () => {
    await act(async () => { root!.render(createElement(Railed, { wide: true })); });
    expect(inside('rail-slot', 'pc-tabs')).toBe(true);
    expect(inside('rail-slot', 'task-text')).toBe(true);
    expect(dom.all().find(node => node.getAttribute?.('class') === 'rail-slot')!.textContent).toContain(t.showMe);
    expect(byId('py-demo-fix-sum-rail-tab-task')!.attributes['aria-selected']).toBe('true');
    expect(inside('game-slot', 'pc-game')).toBe(true);
    expect(inside('bar-slot', 'pc-actions')).toBe(true);
    expect(inside('bar-slot', 'py-tray')).toBe(true);
    expect(inside('game-slot', 'pc-actions')).toBe(false);
    expect(at('bar-slot')).toBeLessThan(at('game-slot'));
    expect(at('rail-slot')).toBeLessThan(at('fake-editor'));
    // the fix/write sentence moves into the Task tab too (one home)
    expect(inside('rail-slot', 'pc-task')).toBe(true);
    const actions = dom.all().find(node => node.getAttribute?.('class') === 'py-actions pc-actions')!;
    expect(actions.textContent).not.toContain(t.showMe);
  });
  it('H1 P3: wide, the intro card (taskTop) opens the Task tab panel above the task line, after the tab strip in the page', async () => {
    function WithIntro() {
      const [slot, setSlot] = useState<HTMLElement | null>(null);
      return createElement('div', null, createElement('aside', { className: 'rail-slot', ref: setSlot }),
        createElement(CodeTask, base({ rail: slot, task: 'the task', taskTop: createElement('section', { className: 'py-intro' }, 'intro card') })));
    }
    await act(async () => { root!.render(createElement(WithIntro)); });
    const nodes = dom.all().filter(node => node.nodeType === 1);
    // the rail slot comes first in the page, so its tab strip is the first tablist
    const tablist = nodes.findIndex(node => node.attributes.role === 'tablist');
    expect(inside('rail-slot', 'trace-tools-bar')).toBe(true);
    const intro = nodes.findIndex(node => node.getAttribute('class') === 'py-intro');
    expect(tablist).toBeGreaterThanOrEqual(0);
    expect(intro).toBeGreaterThan(tablist);
    expect(panelOf('rail', 'task').all().some(node => node.getAttribute?.('class') === 'py-intro')).toBe(true);
    expect(intro).toBeLessThan(nodes.findIndex(node => node.getAttribute('class') === 'pc-task'));
  });
  it('narrow: no Task tab; the tabs stay last in the task, after the editor, the console and the verdict', async () => {
    await act(async () => { root!.render(createElement(Railed, { wide: false })); });
    expect(dom.all().find(node => node.getAttribute?.('class') === 'rail-slot')!.childNodes).toHaveLength(0);
    expect(byId('py-demo-fix-sum-rail-tab-task')).toBeUndefined();
    expect(at('fake-editor')).toBeLessThan(at('pc-console'));
    expect(at('py-verdict')).toBeLessThan(at('pc-tabs'));
    expect(at('pc-show')).toBeGreaterThan(at('pc-tabs'));
  });
  it('a wrong Check opens Compare when a visible example is wrong and a Run is shown; the 3rd opens the tab with Show me how', async () => {
    const wrong = { correct: false, awarded: 0, cases: [{ id: 'case-1', passed: false, visible: true }] };
    await mount({ onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }], onCheckCases: async () => ({ ...wrong }), onRevealStep: async () => ({ awarded: 0, answer: [] }) });
    const open = () => dom.all().filter(each => each.attributes.role === 'tab' && each.attributes['aria-selected'] === 'true' && (each.attributes.id ?? '').includes('-rail-')).map(each => each.attributes.id);
    expect(open()).toEqual(['py-demo-fix-sum-rail-tab-hint1']);
    await press(button(t.check));
    expect(open()).toEqual(['py-demo-fix-sum-rail-tab-compare']);
    expect(panelOf('rail', 'compare').textContent).toContain(t.ev.want);
    await press(button(t.check));
    // the 3rd wrong Check opens Hint 2 by itself but focus stays on the verdict (not on Show me how)
    const focused: Node[] = []; const was = Node.prototype.focus;
    Node.prototype.focus = function (this: Node) { focused.push(this); };
    try { await press(button(t.check)); } finally { Node.prototype.focus = was; }
    expect(focused.map(each => each.attributes.class)).toEqual(['py-verdict']);
    expect(open()).toEqual(['py-demo-fix-sum-rail-tab-hint2']);
    expect(panelOf('rail', 'hint2').textContent).toContain(t.showMe);
  });
  it('F1 review P2: the console keeps a placeholder before Run and after an edit clears the Run (no jump)', async () => {
    const wait = () => dom.all().find(node => node.getAttribute?.('class') === 'pc-run-wait trace-help');
    const html = page({ ask: { ...ask, mode: 'write' } });
    expect(html).toContain(`<p class="pc-run-wait trace-help">${t.runWait}</p>`);
    expect(html).toContain(t.boxesWait);
    expect(page({ locale: 'th', t: th, ask: { ...ask, mode: 'write' } })).toContain(th.runWait);
    expect(th.runWait).not.toMatch(/คุณ|หนู|เธอ|ผม|ฉัน/);
    await mount();
    expect(text()).toContain(t.wrongFirst);
    expect(wait()).toBeUndefined();
    await type('a = int(input())\nb = int(input())\nprint(a + b)\n');
    expect(wait()?.textContent).toBe(t.runWait);
    // the child's program is kept (it lives in the player's draft)
    expect((dom.all().find(node => node.nodeName === 'TEXTAREA') as unknown as { value: string }).value).toBe('a = int(input())\nb = int(input())\nprint(a + b)\n');
  });
  it('F1 review P2: crossing 1024 keeps the open tab and focus on it; the program is kept', async () => {
    let setWide: (wide: boolean) => void = () => {};
    function Switch() {
      const [slot, setSlot] = useState<HTMLElement | null>(null); const [wide, set] = useState(true); setWide = set;
      const [code, setCode] = useState('print("mine")\n');
      return createElement('div', null, createElement('aside', { className: 'rail-slot', ref: setSlot }),
        createElement(CodeTask, base({ ask: { ...ask, mode: 'write' }, code, onCode: setCode, rail: wide ? slot : null, task: wide ? 'the task' : undefined })));
    }
    const focused: Node[] = []; const was = Node.prototype.focus;
    Node.prototype.focus = function (this: Node) { focused.push(this); };
    (document as unknown as { getElementById: (id: string) => Node | undefined }).getElementById = byId;
    try {
      await act(async () => { root!.render(createElement(Switch)); });
      const hint = () => tabOf('rail', 'hint2');
      const inRail = () => dom.all().find(node => node.getAttribute?.('class') === 'rail-slot')!.all().includes(hint());
      expect(inRail()).toBe(true);
      await press(hint());
      for (const wide of [false, true]) {
        (document as unknown as { activeElement: Node | null }).activeElement = hint();
        const before = hint(); focused.length = 0;
        await act(async () => { setWide(wide); });
        expect(inRail()).toBe(wide);
        expect(hint()).not.toBe(before);
        expect(hint().attributes['aria-selected']).toBe('true');
        expect(focused).toEqual([hint()]);
      }
      // focus elsewhere is not moved
      (document as unknown as { activeElement: Node | null }).activeElement = null; focused.length = 0;
      await act(async () => { setWide(false); });
      expect(focused).toEqual([]);
      expect((dom.all().find(node => node.nodeName === 'TEXTAREA') as unknown as { value: string }).value).toBe('print("mine")\n');
    } finally { Node.prototype.focus = was; }
  });
  it('a server render (no rail, no game slot) shows the boxes first and the tabs after the editor', () => {
    const html = page({ wrong: 3, onRevealStep: async () => ({ awarded: 0, answer: [] }) });
    expect(html.indexOf('class="pc-game py-boxes"')).toBeLessThan(html.indexOf('class="pc-editor"'));
    expect(html.indexOf('class="pc-tabs trace-tools"')).toBeGreaterThan(html.indexOf('class="pc-editor"'));
    expect(html.indexOf(`>${t.showMe}</button>`)).toBeGreaterThan(html.indexOf('class="pc-tabs trace-tools"'));
    expect(html).not.toContain('class="py-runner"'); // no copy of the program besides the editor
  });
});

describe('M3: an engine\'s free workspace sits in the action row (the block lessons\' Try it freely)', () => {
  it('shows the engine\'s Sandbox after Run and Check with the step\'s program; a Python step has none', async () => {
    const { PythonEditor: Editor } = await import('./PythonEditor.tsx');
    const given: unknown[] = [];
    const Sandbox = (props: { code: string; locale: string }) => { given.push(props); return createElement('button', { className: 'free' }, 'free'); };
    const html = page({ engine: { Editor, run: async () => runReply('', ''), runCases: async () => [], Sandbox } });
    expect(page()).not.toContain('class="free"');
    expect(given).toEqual([{ code: ask.starter, locale: 'en' }]);
    expect(html.indexOf('class="free"')).toBeGreaterThan(html.indexOf(`>${t.check}</button>`));
    expect(html.indexOf('class="free"')).toBeLessThan(html.indexOf('</div>', html.indexOf('class="py-actions pc-actions pc-run-row"')));
  });
});

// HKICO R2: a block step keeps Run, Check, Try it freely and the verdict under its blocks, has no console, and replays under the stage.
describe('HKICO R2: the block step\'s run row, replay and panes', () => {
  const engine = async () => {
    const { PythonEditor: Editor } = await import('./PythonEditor.tsx');
    return { Editor, run: async (code: string, input: string) => runReply(code, input), runCases: async (code: string, inputs: readonly string[]) => inputs.map(input => runReply(code, input)) };
  };
  const steps: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { a: '1' }, out: '' }];
  const calm = () => vi.stubGlobal('window', { event: undefined, innerHeight: 800, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {}, matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) });
  const at = (name: string) => dom.all().findIndex(each => (each.attributes.class ?? '').split(' ').includes(name));
  const now = () => dom.all().find(each => each.attributes.role === 'status' && each.attributes.class === 'py-runner-now')!.textContent;

  it('no console; the run row follows the editor and the tray follows the run row; Python keeps its console and plain action row', async () => {
    const html = page({ engine: await engine() });
    expect(html).not.toContain('pc-console');
    const editorAt = html.indexOf('class="pc-editor"'), row = html.indexOf('class="py-actions pc-actions pc-run-row"'), tray = html.indexOf('class="py-tray"');
    expect(editorAt).toBeGreaterThan(0);
    expect(row).toBeGreaterThan(editorAt);
    expect(tray).toBeGreaterThan(row);
    const python = page();
    expect(python).toContain('class="pc-console');
    expect(python).not.toContain('pc-run-row');
  });
  it('card 6 M3b: a block step\'s wrong Check keeps its fixed row (no Python Not yet footer)', async () => {
    await mount({ engine: await engine(), onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }], onCheckCases: async () => ({ correct: false, awarded: 0, cases: [{ id: 'case-1', passed: false, visible: true }] }) });
    await press(button(t.check));
    expect(dom.all().some(node => node.nodeName === 'BUTTON' && node.textContent === t.tryAgain)).toBe(false);
  });
  it('Relief C0 gate 23:32: a right Check on a Scratch-look stage with no Run of this program plays it (the sprite walks to the goal); a wrong one, or a Run on screen, does not', async () => {
    calm();
    runReply = () => ({ kind: 'ok', out: '', error: null, line: null, timedOut: false, truncated: false, steps });
    let played = 0; let shown: unknown = 'unset';
    const stageEngine = async () => ({ ...await engine(), run: async (code: string, input: string) => { played++; return runReply(code, input); },
      Stage: (props: { run: unknown }) => { shown = props.run; return null; }, stageSays: () => '' });
    const checked = (correct: boolean) => ({ onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }],
      onCheckCases: async () => ({ correct, awarded: correct ? 1 : 0, cases: [{ id: 'case-1', passed: correct, visible: true }] }) });
    await mount({ initialCode: 'a = 1', ...checked(true), engine: await stageEngine() });
    expect(shown).toBeNull();
    await press(button(t.check));
    expect(played).toBe(1);
    expect(shown).not.toBeNull();
    for (const [correct, runFirst, plays] of [[false, false, 0], [true, true, 1]] as const) {
      await act(async () => { root!.unmount(); }); root = createRoot(dom as unknown as HTMLElement);
      played = 0;
      await mount({ initialCode: 'a = 1', ...checked(correct), engine: await stageEngine() });
      if (runFirst) await press(button(t.runCode));
      await press(button(t.check));
      expect(played).toBe(plays);
    }
  });
  it('Relief C0 re-gate 00:29: a Run saved on an earlier visit was never played here, so a right Check plays it; a passed step opens on the last frame (the goal)', async () => {
    calm();
    runReply = () => ({ kind: 'ok', out: '', error: null, line: null, timedOut: false, truncated: false, steps });
    let played = 0; let shown: { run: unknown; at: number } = { run: 'unset', at: -1 };
    const stageEngine = async () => ({ ...await engine(), run: async (code: string, input: string) => { played++; return runReply(code, input); },
      Stage: (props: { run: unknown; at: number }) => { shown = props; return null; }, stageSays: () => '' });
    const last = { kind: 'ok' as const, out: '', error: null, line: null };
    const right = { onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }], onCheckCases: async () => ({ correct: true, awarded: 1, cases: [{ id: 'case-1', passed: true, visible: true }] }) };
    await mount({ initialCode: 'a = 1', last, ...right, engine: await stageEngine() });
    expect(played).toBe(0);
    await press(button(t.check));
    expect(played).toBe(1);
    await act(async () => { root!.unmount(); }); root = createRoot(dom as unknown as HTMLElement);
    played = 0; let saved = 0;
    // the open-time play is not a Run: nothing is saved for the step
    await mount({ initialCode: 'a = 1', last, passed: true, onRun: () => { saved++; }, engine: await stageEngine() });
    expect(played).toBe(1);
    expect(saved).toBe(0);
    expect((shown.run as { steps: unknown[] }).steps).toBe(steps);
    expect(shown.at).toBe(steps.length - 1);
  });
  it('after a Run the replay sits under the stage, before the blocks; its arrow keys step it and the run row takes none; Python\'s replay stays in its action row', async () => {
    calm();
    runReply = () => ({ kind: 'ok', out: '', error: null, line: null, timedOut: false, truncated: false, steps });
    await mount({ initialCode: 'a = 1', engine: await engine() });
    await press(button(t.runCode));
    expect(at('pc-replay')).toBeGreaterThan(-1);
    expect(at('pc-replay')).toBeLessThan(at('pc-editor'));
    expect(reactProps(dom.all()[at('pc-run-row')]!).onKeyDown).toBeUndefined();
    expect(now()).toBe('Line 1 runs next');
    await act(async () => { reactProps(dom.all()[at('pc-replay')]!).onKeyDown?.({ key: 'ArrowRight', preventDefault() {} }); });
    expect(now()).toBe('Line 2 runs next');
    await act(async () => { root!.unmount(); }); root = createRoot(dom as unknown as HTMLElement);
    await mount({ initialCode: 'a = 1' });
    await press(button(t.runCode));
    expect(dom.all()[at('pc-replay')]!.parentNode!.attributes.class).toBe('py-actions pc-actions');
    await act(async () => { reactProps(dom.all()[at('pc-replay')]!).onKeyDown?.({ key: 'ArrowRight', preventDefault() {} }); });
    expect(now()).toBe('Line 2 runs next');
  });
  it('a block program that stops with an error still says so in the line under the stage (no console)', async () => {
    calm();
    runReply = () => ({ kind: 'error', out: '', error: 'TypeError: x', line: 2, timedOut: false, truncated: false, steps });
    await mount({ initialCode: 'a = 1', engine: await engine() });
    await press(button(t.runCode));
    expect(at('pc-console')).toBe(-1);
    expect(dom.all()[at('pc-ev-line')]?.textContent).toBeTruthy();
  });
  it('R2.1 (Relief 03:59 P2 4) + R3: with reduced motion a block Run shows and says its sentence at once, as the stage\'s last line (before the replay); Python\'s waits for the end', async () => {
    calm();
    runReply = () => ({ kind: 'error', out: '', error: 'TypeError: x', line: 2, timedOut: false, truncated: false, steps });
    const line = () => dom.all()[at('pc-ev-line')]!;
    const said = () => dom.all().find(each => each.attributes.id === 'py-demo-fix-sum-ev-say')!.textContent;
    await mount({ initialCode: 'a = 1', engine: await engine() });
    await press(button(t.runCode));
    expect(line().attributes['data-wait']).toBeUndefined();
    expect(said()).toBe(line().textContent);
    // In document order the game's own parts come between it and the replay that follows it.
    expect(at('pc-ev-line')).toBeGreaterThan(at('pc-game'));
    expect(at('pc-ev-line')).toBeLessThan(at('pc-replay'));
    expect(at('pc-ev-line')).toBeLessThan(at('pc-editor'));
    await act(async () => { root!.unmount(); }); root = createRoot(dom as unknown as HTMLElement);
    await mount({ initialCode: 'a = 1' });
    await press(button(t.runCode));
    expect(line().attributes['data-wait']).toBe('true');
    expect(said()).toBe('');
    expect(at('pc-ev-line')).toBeGreaterThan(at('pc-console'));
  });
  it('FIX-V (Relief 1 Nov 02:44 item 4): with reduced motion a desert stage\'s Run and a right Check\'s walk have the boxes and the replay at the end the stage shows; Back and Next move both; the starter\'s run on open stays at x 0; no endFirst, or motion on, keeps step 1', async () => {
    calm();
    vi.stubGlobal('document', { activeElement: null, body: null, getElementById: () => null, documentElement: { dataset: {}, hasAttribute: () => false } });
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const pong = (x: string) => ({ 'x position': x, 'y position': '0', direction: '90' });
    const walk: PyRunnerStep[] = [{ line: 1, vars: pong('0'), out: '' }, { line: 2, vars: pong('100'), out: '' }, { line: 3, vars: pong('70'), out: '' }];
    runReply = () => ({ kind: 'ok', out: '', error: null, line: null, timedOut: false, truncated: false, steps: walk });
    let stageAt = -1; const asked: string[] = [];
    const desert = (lesson: string) => { asked.push(lesson); return true; };
    const stageEngine = async (endFirst?: (lesson: string) => boolean) => ({ ...await engine(), ...(endFirst ? { endFirst } : {}),
      Stage: (props: { at: number }) => { stageAt = props.at; return null; }, stageSays: () => '' });
    const checked = (correct: boolean) => ({ onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }],
      onCheckCases: async () => ({ correct, awarded: correct ? 1 : 0, cases: [{ id: 'case-1', passed: correct, visible: true }] }) });
    const x = () => dom.all().find(each => each.nodeName === 'LI' && each.childNodes[0]?.textContent === 'x position')?.childNodes[1]?.textContent;
    const again = async () => { await act(async () => { root!.unmount(); }); root = createRoot(dom as unknown as HTMLElement); };
    await mount({ ...checked(false), engine: await stageEngine(desert) });
    expect([x(), stageAt]).toEqual(['0', 0]);
    await press(button(t.runCode));
    expect([x(), stageAt]).toEqual(['70', 2]);
    expect(asked).toContain('demo');
    await press(button(t.back));
    expect([x(), stageAt]).toEqual(['100', 1]);
    // the end is taken once a Run: its wrong Check keeps the step the child chose
    await press(button(t.check));
    expect([x(), stageAt]).toEqual(['100', 1]);
    await press(button(t.forward));
    expect([x(), stageAt]).toEqual(['70', 2]);
    await again();
    await mount({ initialCode: 'a = 1', ...checked(true), engine: await stageEngine(desert) });
    await press(button(t.check));
    expect([x(), stageAt]).toEqual(['70', 2]);
    for (const [endFirst, reduce] of [[undefined, true], [desert, false]] as const) {
      await again();
      if (!reduce) vi.stubGlobal('window', { event: undefined, innerHeight: 800, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {}, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });
      await mount({ initialCode: 'a = 1', engine: await stageEngine(endFirst) });
      await press(button(t.runCode));
      expect([x(), stageAt]).toEqual(['0', 0]);
    }
  });
  it('each narrow pane keeps its own parts, and the side tray stays over every pane', () => {
    const css = readFileSync(new URL('../pysteps.css', import.meta.url), 'utf8');
    const keep = (pane: string) => css.match(new RegExp(`\\.py-player\\[data-kind=code\\]\\[data-pane=${pane}\\] \\.pc-task-body>([^{]+)\\{display:none\\}`))?.[1];
    expect(keep('task')).toBe(':not(.pc-task):not(.pc-tabs):not(.py-sr):not(.py-tray)');
    expect(keep('code')).toBe(':not(.pc-goal):not(.pc-editor):not(.pc-run-row):not(.py-sr):not(.py-tray)');
    expect(keep('stage')).toBe(':not(.pc-ev-line):not(.py-sr):not(.py-tray)');
  });
  it('R3: the stage sizes, Wun\'s strip, the scrolling tools panel and the spoken lines\' box are block-only rules', () => {
    const css = readFileSync(new URL('../pysteps.css', import.meta.url), 'utf8');
    const start = css.indexOf('/* HKICO R3'); const end = css.indexOf('@media (max-width:479px){.py-bar', start);
    expect(start).toBeGreaterThan(0); expect(end).toBeGreaterThan(start);
    const r3 = css.slice(start, end);
    for (const rule of [
      '.py-player[data-kind=code][data-blocks]{--stage-h:345px}',
      '.py-player[data-kind=code][data-blocks=scratch]{--stage-h:420px}',
      '.py-player[data-kind=code][data-blocks]{--stage-h:308px}',
      '.py-player[data-kind=code][data-blocks=scratch]{--stage-h:336px}',
      // R3.1 (Relief R3 P2-1 to P2-3): the strip is a row of the game, under the art; the replay's row is kept before a Run.
      '.py-player[data-kind=code][data-blocks] .pc-game-slot:not(:empty){display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:minmax(0,1fr) minmax(44px,auto);',
      '.py-player[data-kind=code][data-blocks=blockly] .pc-game{grid-template-rows:minmax(40px,auto) auto}',
      '.py-player[data-kind=code][data-blocks=blockly] .pc-game>.pc-ev-line{grid-row:1}',
      '.py-player[data-kind=code][data-blocks=scratch] .pc-game{height:var(--stage-h);grid-template-rows:minmax(0,1fr) minmax(40px,auto) auto}',
      '.py-player[data-kind=code][data-blocks=scratch] .pc-game>.pc-ev-line{grid-row:2}',
      '.py-player[data-kind=code][data-blocks=blockly]{grid-template-rows:auto auto minmax(0,1fr) auto clamp(12.25rem,100dvh - 37rem,14rem)}',
      '.py-player[data-kind=code][data-blocks=scratch]{grid-template-rows:auto auto 0 minmax(0,1fr) clamp(12.25rem,100dvh - 37rem,14rem)}',
      // R3.2 (Relief R3.1 P2-1, P2-2): under 720 px tall the stage column is wider and the tools card gives way.
      '@media (min-width:1024px) and (max-height:719px){',
      // R3.3 (Relief R3.2 P3 test gap): the wider stage column and the slot's -8px there.
      '.py-player[data-kind=code][data-blocks],.py-player[data-kind=code][data-blocks=scratch]{grid-template-columns:minmax(0,1fr) clamp(340px,46vw,574px);row-gap:8px}',
      '.py-player[data-kind=code][data-blocks] .pc-game-slot{margin-top:-8px}',
      '.py-player[data-kind=code][data-blocks=blockly]{grid-template-rows:auto auto minmax(0,1fr) auto clamp(8rem,100dvh - 33rem,12rem)}',
      '.py-player[data-kind=code][data-blocks=scratch]{grid-template-rows:auto auto 0 minmax(0,1fr) clamp(8rem,100dvh - 33rem,12rem)}',
      // R3.3 (Relief R3.2 P2-B, P2-A, P2-C): Scratch's boxes beside the sprite, the sentence's and the runner line's rows kept;
      // the tray's foot on the panes; a folded verdict's focus on its tab.
      '.py-player[data-kind=code][data-blocks=scratch] .pc-game-slot:not(:empty){grid-template-rows:minmax(0,1fr) minmax(54px,auto)}',
      '.py-player[data-kind=code][data-blocks=scratch] .pc-game-slot>.pc-game{grid-template-columns:minmax(0,1fr) fit-content(50%);grid-template-rows:auto minmax(0,1fr) minmax(4.625rem,auto)}',
      // R3.4 (Relief R3.3 P3): two lines of the sentence are kept, short screens and wide ones too.
      '.py-player[data-kind=code][data-blocks=scratch] .pc-game-slot>.pc-game{grid-template-rows:auto minmax(0,1fr) minmax(4.125rem,auto)}',
      '.py-player[data-kind=code][data-blocks=scratch] .pc-game-slot>.pc-game{grid-template-rows:auto minmax(0,1fr) minmax(5.125rem,auto)}',
      '.py-player[data-kind=code][data-blocks=scratch] .pc-game>.sprite-stage{grid-row:1/3;grid-column:1}',
      '.py-player[data-kind=code][data-blocks=scratch] .pc-game ul{flex-direction:column;flex-wrap:nowrap;gap:6px}',
      '.py-player[data-kind=code][data-pane] .py-tray[data-side]:not([data-folded])>.py-verdict{max-height:calc(var(--tray-foot,100dvh) - var(--tray-top) - 16px)}',
      // R3.5 (Relief R3.4 P2-1): the folded tab's focus ring on every step of a block lesson; wide and short, its own rule.
      '.py-player[data-kind][data-blocks] .py-tray[data-side][data-folded]:has(>.py-verdict:focus-visible) .py-tray-toggle{outline:3px solid var(--color-primary);outline-offset:2px}',
      '.py-player[data-kind=code][data-blocks=scratch] .pc-game-slot>.pc-game{grid-template-rows:auto minmax(0,1fr) minmax(4.75rem,auto)}',
      // R3.2 (P3): Blockly's Thai runner row is kept before a Run; the Screen pane's slot does not clip the replay's focus.
      '.py-player[data-kind=code][data-blocks=blockly]:lang(th) .pc-game-slot:not(:empty){grid-template-rows:minmax(0,1fr) minmax(44px,auto) minmax(27px,auto)}',
      '.py-player[data-kind=code][data-blocks][data-pane=stage] .pc-game-slot{flex-shrink:0;overflow:visible}',
      '.py-player[data-kind=code][data-pane] .py-tray[data-side][data-folded] .py-tray-toggle{min-height:44px;',
      '.py-player[data-kind=code][data-pane] .py-step{position:relative}',
      // Under 1024 the game keeps its height and Blockly's Wun gives way to it; Blockly's Thai line goes under its replay.
      '.py-player[data-kind=code][data-blocks] .pc-game-slot>.pc-game{min-height:auto}',
      '.py-player[data-kind=code][data-blocks=blockly][data-pane=stage] .py-scene{flex:0 1 auto;min-height:120px}',
      '.py-player[data-kind=code][data-blocks=blockly]:lang(th) .pc-game-slot .py-runner-now{grid-row:3;',
      '.py-player[data-kind=code][data-blocks] .pc-tabs .trace-tool-panel:not([hidden]){min-height:0;overflow-y:auto;',
      '.py-player[data-kind=code][data-blocks] .pc-tabs .trace-tool-panel:focus-visible{outline-offset:-3px}',
    ]) expect(r3).toContain(rule);
    // Nothing is drawn over the art any more, and the :empty rule (display:none) still wins for an empty slot.
    expect(r3).not.toMatch(/position:absolute;inset-inline|flat-cast\{padding-bottom/);
    expect(r3).not.toMatch(/\.pc-game-slot\{[^}]*display:(?!none)/);
    // Python lessons keep their look: every R3 rule, in a @media block or not, is a player rule that names a block lesson or
    // a pane (set on block lessons only); R3.2 (Relief R3.1 P3): an unscoped rule fails too. The count keeps the check from
    // passing on an empty slice.
    const selectors = r3.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}@]+(?=\{)/g)!.filter(each => !/^\s*media\b/.test(each));
    expect(selectors.length).toBeGreaterThan(40);
    expect(selectors.some(each => each.trim().startsWith('.py-player[data-kind=code][data-blocks] .pc-game li'))).toBe(true); // inside @media
    for (const each of selectors) for (const one of each.split(',')) expect(one.trim()).toMatch(/^\.py-player\[[^ ]*\[data-(blocks|pane)/);
  });
  it('A2 (the 30 Oct lesson plan): the side panel floats over the stage column; no rule docks it or shrinks the page', () => {
    const css = readFileSync(new URL('../pysteps.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(css.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/data-dock/);
    expect(css).toContain('.py-player[data-kind]:not([data-done]) .py-tray[data-place=side]{top:calc(var(--tray-top) + 12px);right:calc(var(--tray-right,0px) + 12px);bottom:calc(100dvh - var(--tray-foot,calc(100dvh - 12px)));width:var(--tray-w)}');
    // the fold: a 48 px round grip on the card's left edge; folded, a 48 px tab
    expect(css).toMatch(/\.py-tray\[data-place=side\]:not\(\[data-folded\]\) \.py-tray-toggle\{left:-24px;right:auto;top:16px;z-index:1;width:48px;height:48px;min-height:48px;[^}]*border-radius:50%/);
    expect(css).toContain('.py-tray[data-place=side][data-folded]{bottom:auto;width:48px}');
    expect(css).toMatch(/\.py-tray\[data-plain\]\[data-place=side\]:not\(\[data-folded\]\)\{[^}]*border:2px solid var\(--tray-tone\);border-radius:16px;/);
    // The Owner 30 Oct 20:23/20:27: Next is on top in the bar (solid) and in the open panel (outlined), so the bar's Next stays
    expect(css).not.toContain('.py-bar:has(.py-tray-next)');
    expect(css).toContain('.py-player[data-kind]:not([data-done]) .py-tray[data-place=sheet]:not([data-folded])>.py-tray-next{grid-row:3;');
  });
  it('HKICO stage item 1 (the Owner 28 Oct #1): from 1440 Scratch\'s stage column grows with the height, after the older rules', () => {
    const css = readFileSync(new URL('../pysteps.css', import.meta.url), 'utf8');
    const block = css.slice(css.indexOf('@media (min-width:1440px){'));
    const wide = block.slice(0, block.indexOf('\n}') + 2);
    expect(wide).toContain('.py-player[data-kind=code][data-blocks=scratch]{--st-col:clamp(574px,min(50vw,calc((100dvh - 22rem) * 4 / 3)),1280px);grid-template-columns:minmax(0,1fr) var(--st-col)}');
    // Later than the R3 columns, so it wins at the same weight; 1280 and 1366 keep their sizes.
    const at = css.indexOf('@media (min-width:1440px){');
    expect(at).toBeGreaterThan(css.lastIndexOf('grid-template-columns:minmax(0,1fr) clamp(340px'));
  });
  it('R3.2 (Relief R3.1 P1-1): off the Screen pane the game slot is hidden by a rule that outranks its grid', () => {
    const css = readFileSync(new URL('../pysteps.css', import.meta.url), 'utf8');
    const grid = '.py-player[data-kind=code][data-blocks] .pc-game-slot:not(:empty){display:grid';
    const hide = '.py-player[data-kind=code][data-blocks][data-pane]:not([data-pane=stage]) .pc-game-slot{display:none}';
    expect(css).toContain(grid); expect(css).toContain(hide);
    // Classes and attributes (with :not's argument) of each: the hide has one more, so it wins wherever it is in the file.
    const weight = (selector: string) => (selector.match(/\.[\w-]+|\[[^\]]+\]|:not\(|:empty/g) ?? []).filter(each => each !== ':not(').length;
    expect(weight(hide.slice(0, hide.indexOf('{')))).toBe(weight(grid.slice(0, grid.indexOf('{'))) + 1);
  });
  it('R3.4 (Relief R3.3 P1-1, P3): Scratch\'s columns outrank the shared game rule, and each R3.3 rule is in its own @media block', () => {
    const css = readFileSync(new URL('../pysteps.css', import.meta.url), 'utf8');
    const weight = (selector: string) => (selector.match(/\.[\w-]+|\[[^\]]+\]|:not\(|:empty/g) ?? []).filter(each => each !== ':not(').length;
    const shared = '.py-player[data-kind=code][data-blocks] .pc-game-slot>.pc-game{grid-row:1;grid-column:1/-1;align-self:stretch;min-height:0;grid-template-columns:auto minmax(0,1fr)';
    const columns = '.py-player[data-kind=code][data-blocks=scratch] .pc-game-slot>.pc-game{grid-template-columns:minmax(0,1fr) fit-content(50%)';
    expect(css.indexOf(columns)).toBeGreaterThan(css.indexOf(shared)); expect(css.indexOf(shared)).toBeGreaterThan(0);
    expect(weight(columns.slice(0, columns.indexOf('{')))).toBe(weight(shared.slice(0, shared.indexOf('{')))); // equal: the later one wins
    // The innermost @media block a rule sits in (null: none).
    const media = (rule: string) => {
      const at = css.indexOf(rule); expect(at).toBeGreaterThan(0);
      for (let start = css.lastIndexOf('@media', at); start >= 0; start = css.lastIndexOf('@media', start - 1)) {
        const open = css.indexOf('{', start); let depth = 0;
        for (let each = open; each < at; each++) depth += css[each] === '{' ? 1 : css[each] === '}' ? -1 : 0;
        if (depth > 0) return css.slice(start + 7, open).trim();
      }
      return null;
    };
    expect(media(columns)).toBe('(min-width:1024px)');
    expect(media('.py-player[data-kind=code][data-blocks=scratch] .pc-game li{grid-auto-flow:column}')).toBe('(min-width:1024px)');
    expect(media('minmax(0,1fr) minmax(5.125rem,auto)}')).toBe('(min-width:2200px)');
    for (const rule of ['minmax(0,1fr) minmax(4.125rem,auto)}', '.py-player[data-kind=code][data-blocks=scratch] .pc-game>h3{position:absolute;', '.py-player[data-kind=code][data-blocks=scratch] .pc-game li>span{line-height:1.25}'])
      expect(media(rule)).toBe('(min-width:1024px) and (max-height:800px)');
    expect(media('{grid-template-columns:minmax(0,1fr) clamp(340px,46vw,574px);row-gap:8px}')).toBe('(min-width:1024px) and (max-height:719px)');
    expect(media('.py-tray[data-side][data-folded]:has(>.py-verdict:focus-visible) .py-tray-toggle{outline:3px')).toBeNull();
    expect(media('.py-tray[data-side]:not([data-folded])>.py-verdict{max-height:calc(var(--tray-foot,100dvh)')).toBeNull();
    // R3.5 (Relief R3.4 P2-1, P3-1, P3-3): the ring is not for code steps only; wide and short has its own row, after both
    // rules it would otherwise lose to (equal weight: the later one wins).
    expect(css).not.toContain('.py-player[data-kind=code][data-blocks] .py-tray[data-side][data-folded]:has(');
    const wideShort = 'minmax(0,1fr) minmax(4.75rem,auto)}';
    expect(media(wideShort)).toBe('(min-width:2200px) and (max-height:800px)');
    expect(css.indexOf(wideShort)).toBeGreaterThan(css.indexOf('minmax(0,1fr) minmax(4.125rem,auto)}'));
    expect(css.indexOf('minmax(0,1fr) minmax(4.125rem,auto)}')).toBeGreaterThan(css.indexOf('minmax(0,1fr) minmax(5.125rem,auto)}'));
  });
});

const { TRAY_ANCHOR, VerdictTray, stageColumn } = await import('../components/VerdictTray.tsx');
describe('A2: the stage column under the floating panel', () => {
  const host = { getBoundingClientRect: () => ({ left: 0, top: 0, right: 1366, bottom: 768 }) } as unknown as Element;
  // Set and put back by hand: the file's own globals (vi.stubGlobal) stay as they are.
  const was = Object.getOwnPropertyDescriptor(globalThis, 'getComputedStyle');
  const set = (fn: unknown) => Object.defineProperty(globalThis, 'getComputedStyle', { configurable: true, writable: true, value: fn });
  const look = (style: Record<string, string>) => set(() => style);
  afterEach(() => { if (was) Object.defineProperty(globalThis, 'getComputedStyle', was); else delete (globalThis as { getComputedStyle?: unknown }).getComputedStyle; });
  it('is the last grid track, after the padding, the earlier tracks and the gaps', () => {
    look({ gridTemplateColumns: '760px 546px', columnGap: '24px', paddingLeft: '18px', borderLeftWidth: '0px' });
    expect(stageColumn(host)).toEqual({ left: 802, right: 1348, width: 546 });
  });
  it('is none on one column or without computed styles, so the panel keeps the screen\'s edge', () => {
    look({ gridTemplateColumns: '1330px', columnGap: '0px' });
    expect(stageColumn(host)).toBeNull();
    look({ gridTemplateColumns: 'none', columnGap: 'normal' });
    expect(stageColumn(host)).toBeNull();
    set(() => { throw new Error('no layout'); });
    expect(stageColumn(host)).toBeNull();
  });
});
describe('HKICO R2: the side tray hangs under a block lesson\'s nav, pane tabs or replay', () => {
  type Seen = { bottom: number; width?: number };
  let shown: Record<string, Seen[]> = {}; let tall = 0; let asked: string[] = []; let watched: unknown[] = []; let resize = () => {};
  const proto = Node.prototype as unknown as Record<string, unknown>;
  let marks: Record<string, string> = {};
  const host = {
    getBoundingClientRect: () => ({ top: 40, bottom: 80 }),
    setAttribute: (name: string, value: string) => { marks[name] = value; }, removeAttribute: (name: string) => { delete marks[name]; },
    querySelectorAll: (selector: string) => (shown[selector] ?? []).map(each => ({ getBoundingClientRect: () => ({ top: each.bottom - 40, bottom: each.bottom, left: 0, right: 2000, width: each.width ?? 100, height: 40 }) })),
    getAttribute: (name: string) => name === 'data-blocks' ? blocksLook : null,
  };
  let blocksLook: string | null = null;
  beforeEach(() => {
    asked = []; watched = []; marks = {};
    proto.closest = (selector: string) => { asked.push(selector); return host; };
    proto.hasAttribute = function (this: Node, name: string) { return name in this.attributes; };
    Object.defineProperty(Node.prototype, 'scrollHeight', { configurable: true, get: () => tall });
    Object.defineProperty(Node.prototype, 'clientHeight', { configurable: true, get: () => 0 });
    vi.stubGlobal('ResizeObserver', class { constructor(callback: () => void) { resize = callback; } observe(node: unknown) { watched.push(node); } disconnect() {} });
  });
  afterEach(() => { proto.closest = () => null; delete proto.hasAttribute; delete proto.scrollHeight; delete proto.clientHeight; blocksLook = null; });
  const tray = async (anchor?: string) => {
    await act(async () => { root!.render(createElement(VerdictTray, { id: 'tray', tone: 'look', verdictKey: 1, label: 'Not yet', tab: 'Not yet', hide: 'Hide', show: 'Show', anchor })); });
    return () => (reactProps(dom.all().find(each => each.attributes.class === 'py-tray')!).style as unknown as Record<string, string> | undefined)?.['--tray-top'];
  };

  // Card 5: under 1024 the tray is a sheet standing on the foot; --tray-top is how high it may grow (8px under the lowest
  // anchor, or 8px under the task nav when folded to its strip or made bigger).
  it('a short panel may grow to 8px under the lowest anchor on screen (a hidden one does not count)', async () => {
    shown = { '.py-tasknav': [{ bottom: 80 }], [TRAY_ANCHOR]: [{ bottom: 80 }, { bottom: 140 }, { bottom: 600, width: 0 }] }; tall = 100;
    const top = await tray(TRAY_ANCHOR);
    expect(asked).toEqual(['.py-player']);
    expect(top()).toBe('148px');
    const box = dom.all().find(each => each.attributes.class === 'py-tray')!;
    expect(box.attributes['data-place']).toBe('sheet');
    expect(box.attributes['data-dock']).toBeUndefined();
    expect(marks).toEqual({}); // the player gives no side room to a sheet
  });
  it('a tall panel leaves room for its head and 120px of content, never over the task nav; it is placed again on a resize', async () => {
    shown = { '.py-tasknav': [{ bottom: 80 }], [TRAY_ANCHOR]: [{ bottom: 600 }], '.pc-game-slot': [{ bottom: 500 }] }; tall = 200;
    const top = await tray(TRAY_ANCHOR);
    expect(top()).toBe('608px'); // 800 - 608 - 60px head leaves 132px for content
    // the player, the panel, the tray and (R2.1) the game slot; and the panel again (scrollStop.ts: does it scroll, a tab stop?)
    expect(watched).toHaveLength(5);
    tall = 750; await act(async () => { resize(); });
    expect(top()).toBe('608px'); // the rest scrolls inside the panel
    shown = { '.py-tasknav': [{ bottom: 80 }], [TRAY_ANCHOR]: [{ bottom: 300 }] }; tall = 100; await act(async () => { resize(); });
    expect(top()).toBe('308px');
  });
  it('R3.2 (Relief R3.1 P2-3): with no room for 120px under the lowest anchor the verdict is the tab under it; opened, it may rise', async () => {
    shown = { '.py-tasknav': [{ bottom: 80 }], '.py-panes': [{ bottom: 130 }], [TRAY_ANCHOR]: [{ bottom: 703 }] }; tall = 200;
    const top = await tray(TRAY_ANCHOR);
    const box = () => dom.all().find(each => each.attributes.class === 'py-tray')!;
    expect(box().attributes['data-folded']).toBe('true');
    expect(top()).toBe('88px'); // the one-line strip on the foot, under the replay, not a panel over it
    await press(dom.all().find(each => (each.attributes.class ?? '').includes('py-tray-toggle'))!);
    expect(box().attributes['data-folded']).toBeUndefined();
    expect(top()).toBe('620px'); // the child opened it: 800 - 60px head - 120px content
    // A low task nav: never over it.
    shown = { '.py-tasknav': [{ bottom: 700 }], '.py-panes': [{ bottom: 750 }], [TRAY_ANCHOR]: [{ bottom: 703 }] }; await act(async () => { resize(); });
    expect(top()).toBe('708px');
    // Room again (another pane): it stays open, as the child left it.
    shown = { '.py-tasknav': [{ bottom: 80 }], '.py-panes': [{ bottom: 130 }], [TRAY_ANCHOR]: [{ bottom: 300 }] }; tall = 100; await act(async () => { resize(); });
    expect(box().attributes['data-folded']).toBeUndefined();
    expect(top()).toBe('308px');
  });
  it('stage round 3: 172px below the small stage is not enough for the head and 120px of content', async () => {
    shown = { '.py-tasknav': [{ bottom: 80 }], '.py-panes': [{ bottom: 150 }], [TRAY_ANCHOR]: [{ bottom: 150 }], '.pc-mini': [{ bottom: 597 }], '.pc-run-row': [{ bottom: 809 }] }; tall = 400;
    const top = await tray(TRAY_ANCHOR);
    const box = () => dom.all().find(each => each.attributes.class === 'py-tray')!;
    expect(box().attributes['data-folded']).toBe('true');
    await press(dom.all().find(each => (each.attributes.class ?? '').includes('py-tray-toggle'))!);
    expect(box().attributes['data-folded']).toBeUndefined();
    expect(top()).toBe('589px'); // Run starts at 769: 60px head + 120px scrollable panel
  });
  it('R3.3 (Relief R3.2 P2-A): on the panes the Run row under the anchors is the foot; the open sheet stands on it', async () => {
    const foot = () => (reactProps(dom.all().find(each => each.attributes.class === 'py-tray')!).style as unknown as Record<string, string>)['--tray-foot'];
    // A short phone's Blocks pane: Run's row starts at 523 (bottom 563); the panes end at 150.
    shown = { '.py-tasknav': [{ bottom: 80 }], '.py-panes': [{ bottom: 150 }], [TRAY_ANCHOR]: [{ bottom: 150 }], '.pc-run-row': [{ bottom: 563 }] }; tall = 400;
    const top = await tray(TRAY_ANCHOR);
    expect(top()).toBe('158px');
    expect(foot()).toBe('523px'); // pysteps.css: the sheet's bottom is the foot and its max-height foot - top
    // A Run row above the lowest anchor (not under it) or off the screen is no foot.
    shown = { ...shown, '.pc-run-row': [{ bottom: 120 }] }; await act(async () => { resize(); });
    expect(foot()).toBe('800px');
    // Under the replay with less than 152px to the Run row: the strip on the Run row.
    shown = { '.py-tasknav': [{ bottom: 80 }], '.py-panes': [{ bottom: 150 }], [TRAY_ANCHOR]: [{ bottom: 400 }], '.pc-run-row': [{ bottom: 563 }] }; tall = 200;
    await act(async () => { resize(); });
    expect(dom.all().find(each => each.attributes.class === 'py-tray')!.attributes['data-folded']).toBe('true');
    expect(top()).toBe('88px');
    expect(foot()).toBe('523px');
  });
  it('Card 5 + A2: from 1024 (a PC) each verdict opens on the right from the player\'s top, no foot; the page never shrinks', async () => {
    (window as { innerWidth?: number }).innerWidth = 1024; // R3.5 (Relief R3.4 P3-3): the boundary, a PC
    try {
      shown = { '.py-tasknav': [{ bottom: 80 }], [TRAY_ANCHOR]: [{ bottom: 703 }], '.pc-run-row': [{ bottom: 760 }] }; tall = 200;
      await act(async () => { root!.render(createElement(VerdictTray, { id: 'tray', tone: 'look', verdictKey: 1, label: 'Not yet', tab: 'Not yet', hide: 'Hide', show: 'Show', anchor: TRAY_ANCHOR, words: { bigger: 'Bigger', smaller: 'Smaller' } })); });
      const box = () => dom.all().find(each => each.attributes.class === 'py-tray')!;
      const style = () => reactProps(box()).style as unknown as Record<string, string>;
      expect(box().attributes['data-folded']).toBeUndefined();
      expect(style()['--tray-top']).toBe('40px'); // the player's top
      expect(style()['--tray-foot']).toBeUndefined();
      expect([box().attributes['data-place'], box().attributes['data-dock']]).toEqual(['side', undefined]);
      expect(marks).toEqual({}); // A2: no room is made, it floats over the stage
      expect(style()['--tray-right']).toBeUndefined(); // no grid measured: the screen's right edge
      expect(dom.all().some(each => (each.attributes.class ?? '').includes('py-tray-grow'))).toBe(false);
      // py-tray-move removed; always docks right; toggle folds it
      expect(dom.all().filter(each => each.nodeName === 'BUTTON').map(each => each.attributes.class)).toEqual(['trace-btn py-tray-toggle']);
      expect(dom.all().some(each => (each.attributes.class ?? '').includes('py-tray-move'))).toBe(false);
      await press(dom.all().find(each => (each.attributes.class ?? '').includes('py-tray-toggle'))!);
      expect(marks).toEqual({}); // folded to its tab, still no room made
      expect(box().attributes['data-folded']).toBe('true');
    } finally { /* clean */ }
  });
  it('the Owner 31 Oct 14:30: in REWORK, on a phone and a PC, the panel is a drawer from under the top bar and the header to the foot', async () => {
    const heads = [{ bottom: 56, height: 56 }, { bottom: 120, height: 64 }, { bottom: 300, height: 0 }];
    vi.stubGlobal('document', { activeElement: null, body: null, getElementById: () => null,
      documentElement: { getAttribute: (name: string) => name === 'data-lesson-layout' ? 'rework' : null },
      querySelectorAll: (selector: string) => selector === '.app-topbar, .py-header' ? heads.map(each => ({ getBoundingClientRect: () => ({ top: each.bottom - each.height, left: 0, right: 390, width: 390, ...each }) })) : [] });
    (window as { innerWidth?: number }).innerWidth = 390;
    // A phone: the action row is the foot, so the drawer stands on it; the hidden header does not count.
    shown = { '.py-tasknav': [{ bottom: 200 }], [TRAY_ANCHOR]: [{ bottom: 703 }], '.py-bar': [{ bottom: 800 }] }; tall = 400;
    await act(async () => { root!.render(createElement(VerdictTray, { id: 'tray', tone: 'look', verdictKey: 1, label: 'Not yet', tab: 'Not yet', hide: 'Hide', show: 'Show', anchor: TRAY_ANCHOR, words: { bigger: 'Bigger', smaller: 'Smaller' } })); });
    const box = () => dom.all().find(each => each.attributes.class === 'py-tray')!;
    const style = () => reactProps(box()).style as unknown as Record<string, string>;
    expect([box().attributes['data-place'], box().attributes['data-drawer'], box().attributes['data-folded']]).toEqual(['side', 'true', undefined]);
    expect([style()['--tray-top'], style()['--tray-foot'], style()['--tray-right'], style()['--tray-w']]).toEqual(['120px', '760px', undefined, undefined]);
    expect(dom.all().filter(each => each.nodeName === 'BUTTON').map(each => each.attributes.class)).toEqual(['trace-btn py-tray-toggle']); // no Bigger
    // The grip pulls it back to the tab and the tab opens it again; it stays the drawer.
    await press(dom.all().find(each => (each.attributes.class ?? '').includes('py-tray-toggle'))!);
    expect([box().attributes['data-folded'], box().attributes['data-drawer']]).toEqual(['true', 'true']);
    await press(dom.all().find(each => (each.attributes.class ?? '').includes('py-tray-toggle'))!);
    expect(box().attributes['data-folded']).toBeUndefined();
    // A PC: a row in the screen's upper half leaves more room under it, so the drawer starts on the row's foot (Relief 16:16 M1).
    (window as { innerWidth?: number }).innerWidth = 1366;
    shown = { ...shown, '.py-bar': [{ bottom: 300 }] }; await act(async () => { resize(); });
    expect([box().attributes['data-place'], box().attributes['data-drawer'], style()['--tray-top'], style()['--tray-foot']]).toEqual(['side', 'true', '300px', undefined]);
    expect(marks).toEqual({}); // the page never moves for it
  });
  it('Relief 31 Oct 16:16 M1: in REWORK the open drawer never covers the action row, high or low, measured again as the page scrolls', async () => {
    const heads = [{ bottom: 120, height: 64 }];
    vi.stubGlobal('document', { activeElement: null, body: null, getElementById: () => null,
      documentElement: { getAttribute: (name: string) => name === 'data-lesson-layout' ? 'rework' : null },
      querySelectorAll: (selector: string) => selector === '.app-topbar, .py-header' ? heads.map(each => ({ getBoundingClientRect: () => ({ top: each.bottom - each.height, left: 0, right: 390, width: 390, ...each }) })) : [] });
    const sized = (width: number, height: number) => Object.assign(window as { innerWidth?: number; innerHeight?: number }, { innerWidth: width, innerHeight: height });
    // A phone (390x844) after "Not yet": the row (Try again) at y 238-278, in the top half. Above it is 118px, under it 566px,
    // so the drawer starts on the row's foot and runs to the screen's foot.
    sized(390, 844);
    shown = { [TRAY_ANCHOR]: [{ bottom: 703 }], '.py-bar': [{ bottom: 278 }] }; tall = 400;
    await act(async () => { root!.render(createElement(VerdictTray, { id: 'tray', tone: 'look', verdictKey: 1, label: 'Not yet', tab: 'Not yet', hide: 'Hide', show: 'Show', anchor: TRAY_ANCHOR, words: { bigger: 'Bigger', smaller: 'Smaller' } })); });
    const box = () => dom.all().find(each => each.attributes.class === 'py-tray')!;
    const place = () => { const style = reactProps(box()).style as unknown as Record<string, string>; return [style['--tray-top'], style['--tray-foot']]; };
    expect([box().attributes['data-drawer'], box().attributes['data-folded']]).toEqual(['true', undefined]);
    expect(place()).toEqual(['278px', undefined]);
    // Still in the top half at y 358-398 (Relief's second spot): under it is still the longer run.
    shown = { ...shown, '.py-bar': [{ bottom: 398 }] }; await act(async () => { resize(); });
    expect(place()).toEqual(['398px', undefined]);
    // Scrolled on, the row stands low (y 485-525): the drawer stops on its top again.
    shown = { ...shown, '.py-bar': [{ bottom: 525 }] }; await act(async () => { resize(); });
    expect(place()).toEqual(['120px', '485px']);
    // Scrolled back so the row slips under the header (y 100-140): the drawer starts under the row's foot, not over it.
    shown = { ...shown, '.py-bar': [{ bottom: 140 }] }; await act(async () => { resize(); });
    expect(place()).toEqual(['140px', undefined]);
    // A row under the screen's foot does not count.
    shown = { ...shown, '.py-bar': [{ bottom: 900 }] }; await act(async () => { resize(); });
    expect(place()).toEqual(['120px', undefined]);
    // A tablet (768x1024) at the page's end, the row at y 300-340: the drawer starts under it; folded, the tab follows.
    sized(768, 1024);
    shown = { ...shown, '.py-bar': [{ bottom: 340 }] }; await act(async () => { resize(); });
    expect(place()).toEqual(['340px', undefined]);
    await press(dom.all().find(each => (each.attributes.class ?? '').includes('py-tray-toggle'))!);
    expect([box().attributes['data-folded'], box().attributes['data-drawer']]).toEqual(['true', 'true']);
    expect(place()).toEqual(['340px', undefined]);
    expect(marks).toEqual({}); // the page never moves for it
  });
  it('Stage FIX round 2 (Relief 28 Oct 01:00 #2) + A2: from 1024 the side panel stops 8px over the tab bar and Run under it', async () => {
    (window as { innerWidth?: number }).innerWidth = 1280; blocksLook = 'scratch';
    proto.getBoundingClientRect = () => ({ top: 40, bottom: 600, left: 900, right: 1280 });
    try {
      shown = { '.py-tasknav': [{ bottom: 80 }], '.py-top, .pc-run-row': [{ bottom: 712 }, { bottom: 650, width: 0 }] }; tall = 200;
      await act(async () => { root!.render(createElement(VerdictTray, { id: 'tray', tone: 'look', verdictKey: 1, label: 'Not yet', tab: 'Not yet', hide: 'Hide', show: 'Show', anchor: TRAY_ANCHOR })); });
      const style = () => reactProps(dom.all().find(each => each.attributes.class === 'py-tray')!).style as unknown as Record<string, string>;
      expect(style()['--tray-top']).toBe('40px');
      expect(style()['--tray-foot']).toBe('664px'); // the tab bar's top (672), less 8; the hidden row does not count
      expect(marks).toEqual({}); // and the stage keeps its size: no room is made
      blocksLook = 'blockly'; await act(async () => { resize(); });
      expect(style()['--tray-foot']).toBe('664px'); // A2: every lesson's panel stops there, the HKICO Blockly one too
      // Relief 31 Oct 01:44 should-fix 1: a nearer row leaving less than 240px gives way to the next one that leaves 240px…
      shown = { ...shown, '.py-top, .pc-run-row': [{ bottom: 200 }, { bottom: 712 }] }; await act(async () => { resize(); });
      expect(style()['--tray-foot']).toBe('664px');
      // …and with none that leaves 240px the card still stops over the lowest, so a row under it is never covered.
      shown = { ...shown, '.py-top, .pc-run-row': [{ bottom: 200 }, { bottom: 300 }] }; await act(async () => { resize(); });
      expect(style()['--tray-foot']).toBe('252px');
    } finally { delete proto.getBoundingClientRect; }
  });
  it('Card 5: under 1024 Bigger lets the sheet grow to the task nav for this verdict only', async () => {
    (window as { innerWidth?: number }).innerWidth = 1023;
    shown = { '.py-tasknav': [{ bottom: 80 }], '.py-panes': [{ bottom: 150 }], [TRAY_ANCHOR]: [{ bottom: 300 }] }; tall = 200;
    const render = (verdictKey: number) => act(async () => { root!.render(createElement(VerdictTray, { id: 'tray', tone: 'look', verdictKey, label: 'Not yet', tab: 'Not yet', hide: 'Hide', show: 'Show', anchor: TRAY_ANCHOR, words: { bigger: 'Bigger', smaller: 'Smaller' } })); });
    await render(1);
    const box = () => dom.all().find(each => each.attributes.class === 'py-tray')!;
    const top = () => (reactProps(box()).style as unknown as Record<string, string>)['--tray-top'];
    const grow = () => dom.all().find(each => (each.attributes.class ?? '').includes('py-tray-grow'))!;
    expect(top()).toBe('308px');
    expect(dom.all().filter(each => each.nodeName === 'BUTTON').map(each => each.attributes.class)).toEqual(['trace-btn py-tray-toggle', 'trace-btn py-tray-grow']);
    expect(grow().textContent).toContain('Bigger');
    await press(grow());
    expect(box().attributes['data-big']).toBe('true');
    expect(top()).toBe('88px');
    expect(grow().textContent).toContain('Smaller');
    // Relief card 5 M-1: Hide after Bigger folds to the strip on the Run row, not a full-height empty sheet.
    const toggle = () => dom.all().find(each => (each.attributes.class ?? '').includes('py-tray-toggle'))!;
    const foot = () => (reactProps(box()).style as unknown as Record<string, string>)['--tray-foot'];
    const runRow = foot();
    await press(toggle());
    expect(box().attributes['data-folded']).toBe('true');
    expect(box().attributes['data-big']).toBeUndefined();
    expect(foot()).toBe(runRow);
    await press(toggle()); // opened again, it keeps this verdict's Bigger
    expect(box().attributes['data-big']).toBe('true');
    await render(2); // a new verdict arrives at half
    expect(box().attributes['data-big']).toBeUndefined();
    expect(top()).toBe('308px');
  });
  it('M3b FIX: Python opens after the inline verdict leaves the bar, but an explicit Hide stays folded', async () => {
    (window as { innerWidth?: number }).innerWidth = 390;
    shown = { '.py-bar': [{ bottom: 740 }] }; tall = 300;
    const top = await tray(TRAY_ANCHOR);
    const box = () => dom.all().find(each => each.attributes.class === 'py-tray')!;
    expect(box().attributes['data-folded']).toBe('true');
    // The fixed sheet no longer contributes to the bar's height. Run and Check now end at 444.
    shown = { '.py-bar': [{ bottom: 444 }] };
    await act(async () => { resize(); });
    expect(box().attributes['data-folded']).toBeUndefined();
    expect(top()).toBe('452px');
    await press(dom.all().find(each => (each.attributes.class ?? '').includes('py-tray-toggle'))!);
    await act(async () => { resize(); });
    expect(box().attributes['data-folded']).toBe('true');
    await act(async () => { root!.render(createElement(VerdictTray, { id: 'tray', tone: 'right', verdictKey: 2, label: 'Right!', tab: 'Right!', hide: 'Hide', show: 'Show', anchor: TRAY_ANCHOR })); });
    expect(box().attributes['data-folded']).toBeUndefined();
  });
  it('R3.4 (Relief R3.3 P3): a block step with no panes under 1024 (predict, choice) still gets the tab on arrival', async () => {
    (window as { innerWidth?: number }).innerWidth = 1023; // R3.5 (Relief R3.4 P3-3): one under the boundary
    shown = { '.py-tasknav': [{ bottom: 80 }], [TRAY_ANCHOR]: [{ bottom: 703 }] }; tall = 200;
    const top = await tray(TRAY_ANCHOR);
    const folded = () => dom.all().find(each => each.attributes.class === 'py-tray')!.attributes['data-folded'];
    expect(folded()).toBe('true');
    expect(top()).toBe('88px');
    // R3.5 (Relief R3.4 P3-2): the child scrolls, so there is room under the anchor: the tab stays a tab.
    shown = { '.py-tasknav': [{ bottom: 80 }], [TRAY_ANCHOR]: [{ bottom: 300 }] }; await act(async () => { resize(); });
    expect(folded()).toBe('true');
    expect(top()).toBe('88px');
    // Opened by the child, it stays open; a new verdict with room arrives open.
    await press(dom.all().find(each => (each.attributes.class ?? '').includes('py-tray-toggle'))!);
    expect(folded()).toBeUndefined();
    expect(top()).toBe('308px');
    await act(async () => { root!.render(createElement(VerdictTray, { id: 'tray', tone: 'right', verdictKey: 2, label: 'Right!', tab: 'Right!', hide: 'Hide', show: 'Show', anchor: TRAY_ANCHOR })); });
    expect(folded()).toBeUndefined();
  });
  it('the Owner 26 Oct 17:38 ("sometime misplace"): a second verdict with the same tone is placed again at once, with no scroll', async () => {
    (window as { innerWidth?: number }).innerWidth = 1023;
    shown = { '.py-tasknav': [{ bottom: 80 }], [TRAY_ANCHOR]: [{ bottom: 703 }] }; tall = 100;
    const top = await tray(TRAY_ANCHOR);
    const folded = () => dom.all().find(each => each.attributes.class === 'py-tray')!.attributes['data-folded'];
    expect(folded()).toBe('true'); expect(top()).toBe('88px'); // the first verdict's latched strip
    // The page moves with no scroll or resize event (the game slot settles), then a second "not yet" arrives.
    shown = { '.py-tasknav': [{ bottom: 80 }], [TRAY_ANCHOR]: [{ bottom: 300 }] };
    await act(async () => { root!.render(createElement(VerdictTray, { id: 'tray', tone: 'look', verdictKey: 2, label: 'Not yet', tab: 'Not yet', hide: 'Hide', show: 'Show', anchor: TRAY_ANCHOR })); });
    expect(folded()).toBeUndefined(); // room now: the new verdict opens, not the old latched tab
    expect(top()).toBe('308px'); // and may grow to 8px under the anchor, not only to the first verdict's strip
  });
  it('R3.4 (Relief R3.3 P2-1): a pane switch places it again, so the Run row the new pane shows is the foot', async () => {
    const kept = globalThis.MutationObserver; const seen: { fire: () => void; node: unknown; options: MutationObserverInit }[] = [];
    vi.stubGlobal('MutationObserver', class { constructor(readonly fire: () => void) {} observe(node: unknown, options: MutationObserverInit) { seen.push({ fire: this.fire, node, options }); } disconnect() {} });
    try {
      const foot = () => (reactProps(dom.all().find(each => each.attributes.class === 'py-tray')!).style as unknown as Record<string, string>)['--tray-foot'];
      // Check on the Screen pane: no Run row on screen, so the foot is the screen's.
      shown = { '.py-tasknav': [{ bottom: 80 }], '.py-panes': [{ bottom: 150 }], [TRAY_ANCHOR]: [{ bottom: 150 }] }; tall = 400;
      await tray(TRAY_ANCHOR);
      expect(foot()).toBe('800px');
      const pane = seen.filter(each => each.node === host);
      expect(pane.map(each => each.options)).toEqual([{ attributes: true, attributeFilter: ['data-pane'] }]);
      // Task, then Blocks: the host keeps its size (no resize), but the Run row is back.
      shown = { ...shown, '.pc-run-row': [{ bottom: 815 - 30 }] }; await act(async () => { pane[0].fire(); });
      expect(foot()).toBe('745px');
    } finally { vi.stubGlobal('MutationObserver', kept); }
  });
  it('R3.2 (Relief R3.1 P2-4): the runner line is an anchor', () => {
    expect(TRAY_ANCHOR.split(', ')).toEqual(['.py-tasknav', '.py-panes', '.pc-replay', '.pc-ev-line', '.py-runner-now']);
  });
  it('Python (no anchor) keeps the tray 16px under its bar', async () => {
    shown = {}; tall = 750;
    const top = await tray();
    expect(asked).toEqual(['.py-bar']);
    expect(top()).toBe('96px');
    expect(watched).toHaveLength(2); // the bar; and the verdict box (scrollStop.ts: does it scroll, a tab stop?)
  });
});

// R2.1 (Relief 03:59 P2 2, P3 7): the real block step in a player with a task nav and a game slot. The page is measured by
// class (each class in `bottoms` is on screen, 40px tall, with that bottom); a ResizeObserver fires only when a test says so.
describe('HKICO R2.1: a block step\'s side tray is placed again as its stage changes', () => {
  const proto = Node.prototype as unknown as Record<string, unknown>;
  const kept = { closest: proto.closest, rect: proto.getBoundingClientRect };
  const names = (node: Node) => (node.attributes?.class ?? '').split(' ');
  let bottoms: Record<string, number> = {}; let observers: { fire: () => void; nodes: Node[] }[] = []; let scrolls: (() => void)[] = []; let slot: Node;
  let mutations: { fire: () => void; node: Node; options: MutationObserverInit }[] = [];
  beforeEach(() => {
    bottoms = { 'py-tasknav': 80 }; observers = []; scrolls = [];
    const doc = dom.ownerDocument!; const player = doc.createElement('div'); player.setAttribute('class', 'py-player');
    player.appendChild(doc.createElement('nav')).setAttribute('class', 'py-tasknav');
    player.appendChild(doc.createElement('div')).setAttribute('class', 'py-panes');
    slot =player.appendChild(doc.createElement('div')); slot.setAttribute('class', 'pc-game-slot');
    player.appendChild(dom);
    proto.closest = function (this: Node, selector: string) { for (let at: Node | null = this; at; at = at.parentNode) if (names(at).includes(selector.slice(1))) return at; return null; };
    proto.querySelectorAll = function (this: Node, selector: string) { const wanted = selector.split(',').map(each => each.trim().slice(1)); return this.all().filter(each => wanted.some(name => names(each).includes(name))); };
    proto.getBoundingClientRect = function (this: Node) { const bottom = bottoms[names(this).find(each => each in bottoms) ?? ''] ?? 0; return { top: bottom - 40, bottom, left: 0, right: 100, width: bottom ? 100 : 0, height: bottom ? 40 : 0 }; };
    proto.hasAttribute = function (this: Node, name: string) { return name in this.attributes; };
    Object.defineProperty(Node.prototype, 'scrollHeight', { configurable: true, get: () => 100 });
    Object.defineProperty(Node.prototype, 'clientHeight', { configurable: true, get: () => 0 });
    vi.stubGlobal('ResizeObserver', class { nodes: Node[] = []; constructor(readonly fire: () => void) { observers.push(this); } observe(node: Node) { this.nodes.push(node); } disconnect() {} });
    mutations = [];
    vi.stubGlobal('MutationObserver', class { constructor(readonly fire: () => void) {} observe(node: Node, options: MutationObserverInit) { mutations.push({ fire: this.fire, node, options }); } disconnect() {} });
    vi.stubGlobal('window', { event: undefined, innerHeight: 800, HTMLIFrameElement: class {}, removeEventListener: () => {},
      addEventListener: (name: string, listener: () => void) => { if (name === 'scroll') scrolls.push(listener); }, matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) });
  });
  afterEach(() => { proto.closest = kept.closest; proto.getBoundingClientRect = kept.rect; delete proto.querySelectorAll; delete proto.hasAttribute; delete proto.scrollHeight; delete proto.clientHeight; });
  const steps: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { a: '1' }, out: '' }];
  const tray = () => dom.all().find(each => each.attributes.class === 'py-tray')!;
  const top = () => (reactProps(tray()).style as unknown as Record<string, string> | undefined)?.['--tray-top'];
  const resized = async (node: Node) => { await act(async () => { observers.filter(each => each.nodes.includes(node)).forEach(each => each.fire()); }); };

  it('Run adds the replay and its sentence in the game slot; a pane that hides them, a fold and a scroll place it again', async () => {
    const { PythonEditor: Editor } = await import('./PythonEditor.tsx');
    runReply = () => ({ kind: 'ok', out: '', error: null, line: null, timedOut: false, truncated: false, steps });
    await mount({ initialCode: 'a = 1', game: slot as unknown as HTMLElement, engine: { Editor, run: async (code: string, input: string) => runReply(code, input), runCases: async (code: string, inputs: readonly string[]) => inputs.map(input => runReply(code, input)) },
      onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }], onCheckCases: async () => ({ correct: false, awarded: 0, cases: [{ id: 'case-1', passed: false, visible: true }] }) });
    await press(button(t.check));
    await press(button(t.runCode));
    expect(slot.all().some(each => names(each).includes('pc-replay'))).toBe(true);
    expect(slot.all().some(each => names(each).includes('pc-ev-line'))).toBe(true);
    expect(top()).toBe('88px'); // nothing measured in the slot yet: 8px under the nav
    // R3.1 (Relief R3 P2-4): the replay and the sentence take rows the slot kept, so the slot's size does not change; their
    // nodes arriving place the tray under the sentence, with no resize.
    expect(mutations.map(each => [each.node, each.options])).toEqual([[slot, { childList: true, subtree: true }], [slot.parentNode, { attributes: true, attributeFilter: ['data-pane'] }]]);
    bottoms = { ...bottoms, 'pc-replay': 400, 'pc-ev-line': 440 }; await act(async () => { mutations.forEach(each => each.fire()); });
    expect(top()).toBe('448px');
    // R3.2 (Relief R3.1 P2-4): the runner line under the replay (Blockly in Thai at 1024) is cleared too.
    bottoms = { ...bottoms, 'py-runner-now': 480 }; await act(async () => { mutations.forEach(each => each.fire()); });
    expect(top()).toBe('488px');
    // The blocks pane hides the stage (zero size): back under the nav.
    bottoms = { 'py-tasknav': 80 }; await resized(slot);
    expect(top()).toBe('88px');
    // R3.2 (Relief R3.1 P2-3): a sentence low on the screen (a phone's Screen pane) leaves no room for 120px of panel, so the
    // verdict is the strip on the foot; opened by the child, the 100px panel rises with the 60px sheet head above it.
    bottoms = { ...bottoms, 'py-panes': 120, 'pc-ev-line': 760 }; await resized(slot);
    expect(tray().attributes['data-folded']).toBe('true');
    expect(top()).toBe('88px');
    await press(dom.all().find(each => names(each).includes('py-tray-toggle'))!);
    expect(tray().attributes['data-folded']).toBeUndefined();
    expect(top()).toBe('640px'); // 800 - 60 - 100
    await press(dom.all().find(each => names(each).includes('py-tray-toggle'))!);
    expect(tray().attributes['data-folded']).toBe('true');
    await resized(tray());
    expect(top()).toBe('88px');
    // A scroll moves the sentence up; the strip the child folded stays a strip.
    bottoms = { ...bottoms, 'pc-ev-line': 300 }; await act(async () => { scrolls.forEach(each => each()); });
    expect(tray().attributes['data-folded']).toBe('true');
    expect(top()).toBe('88px');
  });
});

describe('card 6 M2: a new verdict reacts again', () => {
  it('a second right answer with the same tone remounts the mark and the friend; a re-render of the same verdict does not', async () => {
    const show = (verdictKey: number) => act(async () => { root!.render(createElement(VerdictTray, { id: 'tray', tone: 'right', verdictKey, label: 'Right!', tab: 'Right!', hide: 'Hide', show: 'Show', friend: createElement('i'), react: 'large' })); });
    const parts = () => dom.all().filter(each => /py-verdict-(mark|friend)/.test(each.attributes.class ?? ''));
    await show(1);
    const first = parts();
    expect(first).toHaveLength(2);
    expect(dom.all().find(each => each.attributes.class === 'py-tray')!.attributes['data-react']).toBe('large');
    await show(1);
    expect(parts()).toEqual(first);
    await show(2);
    expect(parts()).toHaveLength(2);
    expect(parts().some(each => first.includes(each))).toBe(false);
  });
});

// Stage mock v2 fix (Relief 27 Oct 18:44 #1, #2, #3, #5): the Scratch tabs' card over the blocks, on a wide screen.
describe('stage mock v2: the tabs\' card over the blocks', () => {
  const said: unknown[][] = [];
  const over = async (extra: Partial<Props> = {}) => {
    const { PythonEditor: Editor } = await import('./PythonEditor.tsx');
    const engine = { Editor, run: async (code: string, input: string) => runReply(code, input), runCases: async (code: string, inputs: readonly string[]) => inputs.map(input => runReply(code, input)),
      stageSays: (...args: unknown[]) => { said.push(args); return 'ribbon'; } };
    function Over() {
      const [slot, setSlot] = useState<HTMLElement | null>(null);
      return createElement('div', null, createElement('aside', { className: 'rail-slot', ref: setSlot }), createElement(Host, { engine, rail: slot, task: slot ? 'the task' : undefined, ...extra }));
    }
    said.length = 0;
    await act(async () => { root!.render(createElement(Over)); });
  };
  const sheet = () => dom.all().find(each => each.attributes.class === 'pc-sheet')!;
  const inert = () => (globalThis as { editorProps?: { inert?: boolean } }).editorProps!.inert;
  const wrongCheck = { onCaseInputs: async () => [{ id: 'case-1', input: ['2', '3'] }], onCheckCases: async () => ({ correct: false, awarded: 0, cases: [{ id: 'case-1', passed: false, visible: true }] }) };
  it('A5: starts with the Task card shut and the blocks taking input; its tab opens it (blocks inert), again shuts it', async () => {
    await over();
    expect(tabOf('rail', 'task').attributes['aria-selected']).toBe('false');
    expect(sheet().attributes['data-shut']).toBe('true');
    expect(inert()).toBe(false);
    await press(tabOf('rail', 'task'));
    expect(tabOf('rail', 'task').attributes['aria-selected']).toBe('true');
    expect(sheet().attributes['data-shut']).toBeUndefined();
    expect(inert()).toBe(true);
    await press(tabOf('rail', 'task'));
    expect(sheet().attributes['data-shut']).toBe('true');
    expect(inert()).toBe(false);
  });
  it('A5: the goal card over the blocks: the chip, Look here ringing the stage, the goal, Done when; Read the whole task opens the card', async () => {
    const stage = dom.ownerDocument!.createElement('div');
    await over({ chip: 'Fix it', goal: 'Make the sum right.', game: stage as unknown as HTMLElement });
    const card = dom.all().find(each => each.attributes.class === 'pc-goal-card')!;
    expect(card.attributes['aria-label']).toBe(t.goalCard);
    expect(card.textContent).toContain('Fix it');
    expect(card.textContent).toContain('Make the sum right.');
    expect(card.textContent).toContain(t.doneWhen);
    const look = card.all().find(each => each.attributes.class === 'pc-look')!;
    expect(look.textContent).toBe(`${t.lookHere}: ${t.lookStage}`);
    await act(async () => { reactProps(look).onFocus?.(); });
    expect(stage.attributes['data-look-ring']).toBe('');
    await act(async () => { reactProps(look).onBlur?.(); });
    expect(stage.attributes['data-look-ring']).toBeUndefined();
    await act(async () => { reactProps(look).onPointerEnter?.(); });
    expect(stage.attributes['data-look-ring']).toBe('');
    await act(async () => { reactProps(look).onPointerLeave?.(); });
    expect(stage.attributes['data-look-ring']).toBeUndefined();
    await press(button(t.taskMore));
    expect(sheet().attributes['data-shut']).toBeUndefined();
    expect(tabOf('rail', 'task').attributes['aria-selected']).toBe('true');
  });
  it('B1: a step\'s task card takes the goal card\'s place, rings the stage and folds to the goal after Run', async () => {
    const stage = dom.ownerDocument!.createElement('div');
    const card = { chip: { en: 'Fix · sums', th: 'แก้บั๊ก · ผลบวก' }, look: 'say' as const, goal: { en: 'Make the sum right.', th: 'ทำให้ผลบวกถูก' },
      steps: [{ en: 'Press [Run].', th: 'กด [รัน]' }, { en: 'Fix one number.', th: 'แก้ตัวเลข 1 ตัว' }], why: { en: 'Sums add up.', th: 'ผลบวกต้องถูก' } };
    await over({ card, game: stage as unknown as HTMLElement });
    expect(dom.all().some(each => each.attributes.class === 'pc-goal-card')).toBe(false);
    const box = () => dom.all().find(each => each.attributes.class === 'py-task-card')!;
    expect(box().attributes['aria-label']).toBe(t.goalCard);
    expect(box().textContent).toContain('Fix · sums');
    expect(box().textContent).toContain('Make the sum right.');
    expect(box().textContent).toContain('Fix one number.');
    expect(box().all().find(each => each.attributes.class === 'py-key')!.textContent).toBe('Run');
    const look = box().all().find(each => each.attributes.class === 'pc-look')!;
    expect(look.textContent).toBe(`${t.lookHere}: ${t.lookAt.say}`);
    await act(async () => { reactProps(look).onFocus?.(); });
    expect(stage.attributes['data-look-ring']).toBe('');
    await act(async () => { reactProps(look).onBlur?.(); });
    expect(stage.attributes['data-look-ring']).toBeUndefined();
    await press(button(t.runCode));
    expect(box().attributes['data-folded']).toBe('true');
    expect(box().textContent).not.toContain('Fix one number.');
    expect(box().textContent).toContain(t.doneWhen);
    await press(button(t.cardSteps));
    expect(box().textContent).toContain('Fix one number.');
  });
  it('A5: no goal card without the sheet over the blocks; the goal falls back to the mode\'s task line', async () => {
    await mount();
    expect(dom.all().some(each => each.attributes.class === 'pc-goal-card')).toBe(false);
    await over();
    expect(dom.all().find(each => each.attributes.class === 'pc-goal-card-goal')!.textContent).toBe(t.fixTask);
  });
  it('#2: Esc on the open tab shuts the card and goes no further; Esc with it shut does nothing', async () => {
    await over();
    await press(tabOf('rail', 'task'));
    const tabs = dom.all().find(each => (each.attributes.class ?? '').startsWith('pc-tabs'))!;
    const esc = vi.fn();
    await act(async () => { reactProps(tabs).onKeyDown?.({ key: 'Escape', preventDefault: esc }); });
    expect(esc).toHaveBeenCalledTimes(1);
    expect(sheet().attributes['data-shut']).toBe('true');
    await act(async () => { reactProps(tabs).onKeyDown?.({ key: 'Escape', preventDefault: esc }); });
    expect(esc).toHaveBeenCalledTimes(1);
  });
  it('#1 + #5: a wrong Check opens the shut card on Compare, and the ribbon is told what the first failed test printed and wants', async () => {
    await over(wrongCheck);
    expect(sheet().attributes['data-shut']).toBe('true');
    await press(button(t.check));
    expect(sheet().attributes['data-shut']).toBeUndefined();
    expect(tabOf('rail', 'compare').attributes['aria-selected']).toBe('true');
    expect(inert()).toBe(true);
    expect(said.at(-1)).toEqual(['notyet', 'demo', 'fix-sum', 'en', { got: '23\n', want: ['5'] }]);
  });
});

// P1 (the Owner's 13 Nov GO): on the lesson flow screen Run and Check say a verb and its object, and the one filled
// button is marked as the screen's main action for the dock and for the gate's measurement.
describe('P1: the code task under the lesson flow dock', () => {
  const flow = { run: 'Run my code', check: 'Check my code' };
  it('marks exactly one main action, the filled Run, with the flow labels', () => {
    const html = page({ flow });
    expect(html.match(/data-main-action/g)).toHaveLength(1);
    expect(html).toContain('class="trace-btn primary" data-main-action="">Run my code</button>');
    expect(html).toContain('class="trace-btn">Check my code</button>');
  });
  it('leaves the markup as it was without the flow prop', () => { expect(page()).not.toContain('data-main-action'); });
});

import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LearningEvidence } from '@algorithmics/course-sdk';
import { AdaptCard } from './components/AdaptCard.tsx';
import { playgroundCopy } from './copy.ts';
import { adaptNewlyDone, adaptNote, adaptOpen, adaptPassed, adaptScroll } from './lib/adapt.ts';
import { REPLAY_STEP_MS } from './lib/replay.ts';
import { LessonPlayground, type LessonPlaygroundProps } from './LessonPlayground.tsx';
import { lessons } from './lessons.ts';
import type { Lesson, RunResult, SceneState } from './types.ts';

// Lesson idea 7, "Try a change" (Owner 5 Oct 06:07): the lesson's own adapt challenge after a pass. The real engine proves
// every challenge in tests/runtime.test.mjs; here: when the card shows, what a run does to it, and what it never calls.
// The player mounts for real in a few fake DOM nodes (no DOM library). The code runner, the editor (CodeMirror) and the
// world (three.js) are stand-ins: the runner returns the scene a test sets, and the lesson's own checks judge it as usual.
const fake = vi.hoisted(() => ({ result: null as unknown, running: null as null | Promise<unknown>, editor: null as null | { onChange: (value: string) => void } }));
vi.mock('./runtime/client', () => ({ runCode: () => ({ promise: fake.running ?? Promise.resolve(fake.result), stop: () => {} }) }));
vi.mock('./components/CodeEditor', () => ({ CodeEditor: (props: { onChange: (value: string) => void }) => { fake.editor = props; return null; } }));
vi.mock('./components/World', () => ({ World: () => null }));

const t = playgroundCopy.en; const th = playgroundCopy.th;
const byId = (id: string) => lessons.find(lesson => lesson.id === id)!;
const withAdapt = lessons.filter(lesson => lesson.adapt);
/** A finished run whose scene is the lesson's own with these changes (no changes listed, so no replay). */
const ran = (lesson: Lesson, change: Partial<Record<keyof SceneState, object>>, ok = true): RunResult => {
  const scene = structuredClone(lesson.initial);
  for (const [id, part] of Object.entries(change)) Object.assign(scene[id as keyof SceneState], part);
  return { ok, scene, changes: [], output: [], error: ok ? null : 'synthetic error', concepts: { variable: true, function: true } };
};

describe('the model: when the card shows and when a run meets the challenge', () => {
  const lesson = byId('find-the-platform');
  it('shows only for a lesson with a challenge, and only once it is passed', () => {
    expect(withAdapt.map(item => item.id)).toEqual(['find-the-platform', 'use-a-variable', 'make-it-solid', 'call-a-function', 'build-the-route']);
    expect([adaptOpen(lesson, false), adaptOpen(lesson, true)]).toEqual([false, true]);
    for (const other of lessons.filter(item => !item.adapt)) expect(adaptOpen(other, true), other.id).toBe(false);
  });
  it('uses the lesson’s check as written; a run with an error, a check that throws, or no challenge never meets it', () => {
    expect(adaptPassed(lesson.adapt, ran(lesson, { Platform: { Transparency: 1 } }))).toBe(true);
    expect(adaptPassed(lesson.adapt, ran(lesson, { Platform: { Transparency: 0 } }))).toBe(false);
    expect(adaptPassed(lesson.adapt, ran(lesson, { Platform: { Transparency: 1 } }, false))).toBe(false);
    expect(adaptPassed({ check: () => { throw new Error('synthetic'); } }, ran(lesson, {}))).toBe(false);
    expect(adaptPassed(undefined, ran(lesson, { Platform: { Transparency: 1 } }))).toBe(false);
  });
  it('is newly done only on the first run that meets it after the card showed and the code was edited on this visit', () => {
    const meets = ran(lesson, { Platform: { Transparency: 1 } }); const misses = ran(lesson, {});
    expect(adaptNewlyDone(true, true, false, lesson.adapt, meets)).toBe(true);
    expect(adaptNewlyDone(false, true, false, lesson.adapt, meets), 'before the card').toBe(false);
    expect(adaptNewlyDone(true, false, false, lesson.adapt, meets), 'not edited on this visit (a restored draft)').toBe(false);
    expect(adaptNewlyDone(true, true, true, lesson.adapt, meets), 'already done').toBe(false);
    expect(adaptNewlyDone(true, true, false, lesson.adapt, misses)).toBe(false);
  });
  it('the announcement, in English and Thai', () => {
    expect(adaptNote('en', 'You flipped the value!')).toBe('Try a change: done. You flipped the value!');
    expect(adaptNote('th', 'สลับค่าได้แล้ว!')).toBe('ลองเปลี่ยนโค้ดดู: เสร็จแล้ว สลับค่าได้แล้ว!');
  });
  it('the Mission checks line for a run that meets the challenge, in English and Thai (no pronoun, no "Done")', () => {
    expect([t.adaptChecks, th.adaptChecks]).toEqual(['“Try a change” goal met. The lesson stays finished.', 'ทำโจทย์ “ลองเปลี่ยนโค้ดดู” ได้แล้ว บทเรียนยังผ่านอยู่']);
  });
  it('a name holding a replacement pattern is kept as typed', () => {
    expect(adaptNote('th', 'Ploy$& สลับค่าได้แล้ว!')).toBe('ลองเปลี่ยนโค้ดดู: เสร็จแล้ว Ploy$& สลับค่าได้แล้ว!');
    expect(adaptNote('en', "A$'B$`C$$D")).toBe("Try a change: done. A$'B$`C$$D");
  });
  it('the guide pane scrolls a card below its fold into view, and only then', () => {
    const pane = { top: 100, bottom: 700 };
    expect(adaptScroll({ top: 650, bottom: 900 }, pane), 'below the fold: its bottom comes in').toBe(212);
    expect(adaptScroll({ top: 900, bottom: 1700 }, pane), 'taller than the pane: its top comes in first').toBe(788);
    expect(adaptScroll({ top: 300, bottom: 600 }, pane), 'already in view').toBe(0);
    expect(adaptScroll({ top: 40, bottom: 400 }, pane), 'scrolled past: never pulled back').toBe(0);
    expect(adaptScroll({ top: 40, bottom: 900 }, pane), 'scrolled past, its end below the fold: not moved either').toBe(0);
    expect(adaptScroll({ top: 0, bottom: 0 }, { top: 0, bottom: 0 }), 'the pane is not shown (phone and tablet tabs)').toBe(0);
    expect(adaptScroll({ top: 50, bottom: 400 }, { top: 0, bottom: 0 }), 'a pane with no height never scrolls').toBe(0);
  });
});

describe('the card’s markup, in English and Thai', () => {
  const card = (lesson: Lesson, locale: 'en' | 'th', extra: { hintOpen?: boolean; done?: boolean; learner?: string } = {}) =>
    renderToStaticMarkup(createElement(AdaptCard, { adapt: lesson.adapt!, lessonId: lesson.id, locale, learner: extra.learner ?? '', hintOpen: !!extra.hintOpen, onToggleHint: () => {}, done: !!extra.done }));
  const lesson = byId('find-the-platform');
  it('the goal, the note that the code stays, and the hint closed behind a button', () => {
    expect(card(lesson, 'en')).toBe('<section class="luau-adapt" aria-labelledby="adapt-find-the-platform"><h2 id="adapt-find-the-platform">Try a change</h2>'
      + '<p>Now change it: make the same Platform INVISIBLE instead (Transparency = 1). Press &#x27;Run code&#x27;. You&#x27;re done when this card shows ✓ Done. You&#x27;ll learn: one number decides if a part shows or hides.</p>'
      + '<p class="luau-adapt-keep">Start from the code in the editor and change it to reach the goal. The lesson stays finished, whatever you try.</p>'
      + '<button type="button" aria-expanded="false" aria-controls="adapt-hint-find-the-platform">Show the hint</button>'
      + '<p id="adapt-hint-find-the-platform" hidden="">Keep the path the same. Change the number you assign from 0 to 1.</p></section>');
  });
  it('the hint opens inline, and the button says it closes it', () => {
    const html = card(lesson, 'en', { hintOpen: true });
    expect(html).toContain('<button type="button" aria-expanded="true" aria-controls="adapt-hint-find-the-platform">Hide the hint</button><p id="adapt-hint-find-the-platform">Keep the path');
  });
  it('done: a tick (hidden from screen readers) and the word, then the lesson’s success line through the {learner} renderer', () => {
    expect(card(lesson, 'en', { done: true })).toContain('<p class="luau-adapt-done"><span aria-hidden="true">✓</span><span><b>Done</b> You flipped the value! Same object, different result.</span></p>');
    expect(card(lesson, 'th', { done: true, learner: 'น้องมิว' })).toContain('<span><b>เสร็จแล้ว</b> <span class="learner-name" translate="no">น้องมิว</span> สลับค่าได้แล้ว! วัตถุเดิมแต่ผลต่างออกไป</span>');
    expect(card(lesson, 'th', { done: true })).toContain('<span><b>เสร็จแล้ว</b> สลับค่าได้แล้ว! วัตถุเดิมแต่ผลต่างออกไป</span>');
    expect(card(lesson, 'en')).not.toContain('luau-adapt-done');
  });
  it('Thai: heading, goal, note and the hint button', () => {
    const html = card(lesson, 'th');
    expect(html).toContain('<h2 id="adapt-find-the-platform">ลองเปลี่ยนโค้ดดู</h2><p>ลองเปลี่ยนดู: ทำให้ Platform ตัวเดิม “มองไม่เห็น” แทน (Transparency = 1) กด &#x27;รันโค้ด&#x27; เสร็จเมื่อการ์ดนี้ขึ้น ✓ เสร็จแล้ว สิ่งที่จะได้เรียนรู้: ตัวเลขตัวเดียวกำหนดว่าชิ้นส่วนจะเห็นหรือหายไป</p>');
    expect(html).toContain('<p class="luau-adapt-keep">เริ่มจากโค้ดในตัวแก้ไข แล้วลองแก้ให้ได้ตามเป้าหมาย บทเรียนนี้ยังผ่านอยู่เหมือนเดิม ไม่ว่าจะลองแก้อย่างไร</p>');
    // build-the-route's challenge needs three changed lines, so the note never says "one thing" (หนึ่งจุด).
    expect([t.adaptKeep, th.adaptKeep].join(' ')).not.toMatch(/one thing|หนึ่งจุด/);
    expect(html).toContain('aria-expanded="false" aria-controls="adapt-hint-find-the-platform">ดูคำใบ้</button>');
    expect(card(lesson, 'th', { hintOpen: true })).toContain('>ซ่อนคำใบ้</button><p id="adapt-hint-find-the-platform">ใช้เส้นทางเดิม เปลี่ยนแค่ตัวเลขที่กำหนดจาก 0 เป็น 1</p>');
  });
  it('every challenge renders in both languages with no slot left and the name only in Thai', () => {
    for (const item of withAdapt) for (const locale of ['en', 'th'] as const) {
      const html = card(item, locale, { done: true, hintOpen: true, learner: 'Mew' });
      expect(html, `${item.id} ${locale}`).not.toContain('{learner}');
      if (locale === 'en') expect(html, item.id).not.toContain('Mew');
    }
  });
});

describe('in the player: never before a pass', () => {
  const page = (lesson: Lesson, extra: Partial<LessonPlaygroundProps> = {}) => renderToStaticMarkup(createElement(LessonPlayground, { lesson, locale: 'en', ...extra }));
  it('a lesson not yet passed shows no card; one passed before this visit shows it at once, closed and not done', () => {
    for (const lesson of withAdapt) for (const locale of ['en', 'th'] as const) {
      expect(page(lesson, { locale, initialHints: lesson.hints.length, initialAnswerRevealed: true, initialAttempts: 3 }), lesson.id).not.toContain('class="luau-adapt"');
      const html = page(lesson, { locale, initialCompleted: true, initialAttempts: 1 });
      expect(html, lesson.id).toContain(`<section class="luau-adapt" aria-labelledby="adapt-${lesson.id}">`);
      expect(html).toContain('aria-expanded="false"');
      expect(html).not.toContain('luau-adapt-done');
    }
    for (const lesson of lessons.filter(item => !item.adapt)) expect(page(lesson, { initialCompleted: true }), lesson.id).not.toContain('class="luau-adapt"');
  });
  it('the card is in the guide pane, after the recap and before the notebook; the hidden status sits beside the replay’s', () => {
    const html = page(byId('make-it-solid'), { initialCompleted: true, onNoteChange: () => {} });
    const guide = html.slice(html.indexOf('<aside class="luau-guide-pane"'), html.indexOf('</aside>'));
    expect(guide.indexOf('luau-adapt"')).toBeGreaterThan(guide.indexOf('</fieldset>'));
    expect(guide.indexOf('luau-adapt"')).toBeLessThan(guide.indexOf('luau-notebook'));
    expect(html).toContain('</aside></div><p class="luau-replay-status" role="status"></p><p class="luau-adapt-status" role="status"></p><button class="luau-mobile-run"');
  });
});

// The real player, mounted in a few fake DOM nodes; a button is pressed by calling the onClick React gave it.
class Node {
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
  addEventListener() {} removeEventListener() {} focus() {} blur() {}
  querySelector() { return null; }
  get textContent(): string { return this.nodeType === 3 ? this.nodeValue ?? '' : this.childNodes.map(child => child.textContent).join(''); }
  set textContent(text: string) {
    for (const child of [...this.childNodes]) this.removeChild(child);
    if (text) { const node = new Node(3, '#text', this.ownerDocument); node.nodeValue = String(text); this.appendChild(node); }
  }
  /** Every node under this one, depth first. */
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

let root: Root | undefined; let view: Node;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('document', { activeElement: null, body: null, getElementById: () => null });
  vi.stubGlobal('window', { event: undefined, innerHeight: 800, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {}, confirm: () => { throw new Error('nothing here asks to confirm'); } });
  vi.stubGlobal('requestAnimationFrame', () => 0); vi.stubGlobal('cancelAnimationFrame', () => {});
  view = new Doc().createElement('div'); root = createRoot(view as unknown as HTMLElement); fake.result = null; fake.running = null; fake.editor = null;
});
afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.unstubAllGlobals(); });

type Calls = { runs: LearningEvidence<RunResult>[]; completes: LearningEvidence<RunResult>[]; hints: unknown[]; predictions: unknown[] };
async function open(lesson: Lesson, extra: Partial<LessonPlaygroundProps> = {}) {
  const calls: Calls = { runs: [], completes: [], hints: [], predictions: [] };
  await act(async () => {
    root!.render(createElement(LessonPlayground, {
      lesson, locale: 'en', initialCode: '-- synthetic code', learnerName: 'Mew',
      onRun: evidence => { calls.runs.push(evidence); }, onComplete: evidence => { calls.completes.push(evidence); },
      onHint: value => { calls.hints.push(value); }, onPredict: value => { calls.predictions.push(value); }, ...extra,
    }));
  });
  return calls;
}
const find = (test: (node: Node) => boolean) => view.all().find(test);
const press = async (node: Node) => { await act(async () => { await reactProps(node).onClick?.(); }); };
const run = async (result: RunResult) => { fake.result = result; await press(find(node => node.nodeName === 'BUTTON' && [t.run, th.run].includes(node.textContent as typeof t.run))!); };
const edit = async (code: string) => { await act(async () => { fake.editor!.onChange(code); }); };
const cardShown = () => !!find(node => node.nodeName === 'H2' && node.textContent === t.adapt);
const doneLine = () => find(node => node.nodeName === 'B' && node.textContent === t.adaptDone)?.parentNode?.textContent;
const status = () => find(node => node.nodeName === 'P' && node.attributes.class === 'luau-adapt-status')!;
const hintButton = () => find(node => node.nodeName === 'BUTTON' && node.attributes['aria-controls'] === 'adapt-hint-find-the-platform')!;
const hint = () => find(node => node.attributes.id === 'adapt-hint-find-the-platform')!;
/** The Mission checks status line in the world pane, and whether the "Keep this idea" recap shows. */
const checksLine = () => find(node => node.nodeName === 'SECTION' && node.attributes['aria-label'] === t.checks)?.all().find(node => node.nodeName === 'P' && node.attributes.role === 'status')?.textContent;
const recapShown = () => !!find(node => node.nodeName === 'H2' && node.textContent === t.recap);
const saveErrorShown = () => !!find(node => node.nodeName === 'P' && node.attributes.role === 'alert' && node.textContent === t.saveError);
const savingShown = () => !!find(node => node.nodeName === 'P' && node.attributes.role === 'status' && node.textContent === t.saving);
/** Run, leaving its save in flight (an onComplete that has not answered yet): the press is not awaited. */
const startRun = async (result: RunResult) => {
  fake.result = result;
  await act(async () => { void reactProps(find(node => node.nodeName === 'BUTTON' && [t.run, th.run].includes(node.textContent as typeof t.run))!).onClick?.(); });
};

describe('in the player: a run after the card, and what it never calls', () => {
  const lesson = byId('find-the-platform');
  const success = 'You flipped the value! Same object, different result.';
  it('meets the challenge only after a pass; says Done once and keeps it; records each run as before and never completes for it', async () => {
    const calls = await open(lesson);
    expect(status().attributes.role).toBe('status');
    // Transparency 1 meets the challenge, but the lesson is not passed yet: no card, nothing done.
    await run(ran(lesson, { Platform: { Transparency: 1 } }));
    expect([cardShown(), doneLine(), status().textContent, checksLine(), recapShown()]).toEqual([false, undefined, '', t.failed, false]);
    // The lesson's own pass shows the card, closed and not done.
    await run(ran(lesson, { Platform: { Transparency: 0 } }));
    expect([cardShown(), doneLine(), hintButton().attributes['aria-expanded'], 'hidden' in hint().attributes]).toEqual([true, undefined, 'false', true]);
    expect([checksLine(), recapShown()]).toEqual([t.passed, true]);
    expect(calls.completes).toHaveLength(1);
    // The hint opens inline and closes again; it is not a lesson hint.
    await press(hintButton());
    expect([hintButton().attributes['aria-expanded'], hintButton().textContent, 'hidden' in hint().attributes]).toEqual(['true', t.adaptHintHide, false]);
    await press(hintButton());
    expect([hintButton().attributes['aria-expanded'], 'hidden' in hint().attributes]).toEqual(['false', true]);
    await press(hintButton());
    // A run that misses it says nothing new: the lesson's checks say what they always say.
    await run(ran(lesson, { Platform: { Transparency: .5 } }));
    expect([cardShown(), doneLine(), status().textContent, checksLine(), recapShown()]).toEqual([true, undefined, '', t.failed, false]);
    // The run that meets it (after an edit on this visit): Done with the success line, announced in the one hidden status.
    await edit('-- synthetic change');
    await run(ran(lesson, { Platform: { Transparency: 1 } }));
    expect(doneLine()).toBe(`${t.adaptDone} ${success}`);
    expect(status().textContent).toBe(`Try a change: done. ${success}`);
    // Mission checks do not say "try one small change" for it: the goal was met and the lesson stays finished; the recap
    // stays; the tick still reports the lesson's own check, which this run does not meet.
    expect([checksLine(), recapShown()]).toEqual([t.adaptChecks, true]);
    expect(find(node => node.nodeName === 'LI')!.textContent).toBe('Make Platform fully visible');
    const said = status().childNodes[0];
    // It stays through an edit and later runs, and the status is never written again (no second announcement).
    await edit('-- synthetic edit');
    await run(ran(lesson, { Platform: { Transparency: 1 } }));
    await run(ran(lesson, { Platform: { Transparency: .5 } }));
    expect([cardShown(), doneLine(), status().childNodes.length, status().childNodes[0]]).toEqual([true, `${t.adaptDone} ${success}`, 1, said]);
    // Every run went to onRun with the lesson's own checks; only the lesson's own passes went to onComplete.
    expect(calls.runs.map(evidence => [evidence.attempts, evidence.passed, evidence.checks.map(check => check.passed)])).toEqual([
      [1, false, [false]], [2, true, [true]], [3, false, [false]], [4, false, [false]], [5, false, [false]], [6, false, [false]],
    ]);
    expect(calls.completes.map(evidence => evidence.attempts)).toEqual([2]);
    expect([calls.hints, calls.predictions]).toEqual([[], []]);
    // The lesson's own pass again: onComplete as before (complete_lesson answers a repeat with 0 XP); Done stays.
    await run(ran(lesson, { Platform: { Transparency: 0 } }));
    expect(calls.completes.map(evidence => evidence.attempts)).toEqual([2, 7]);
    expect(doneLine()).toBe(`${t.adaptDone} ${success}`);
  });
  it('passed before this visit: the card shows at once; the first run that meets it after an edit is done, with no onComplete', async () => {
    const calls = await open(lesson, { initialCompleted: true, initialAttempts: 4, locale: 'th' });
    expect(find(node => node.nodeName === 'H2' && node.textContent === th.adapt)).toBeDefined();
    await edit('-- synthetic change');
    await run(ran(lesson, { Platform: { Transparency: 1 } }));
    expect(status().textContent).toBe('ลองเปลี่ยนโค้ดดู: เสร็จแล้ว Mew สลับค่าได้แล้ว! วัตถุเดิมแต่ผลต่างออกไป');
    expect(find(node => node.nodeName === 'B' && node.textContent === th.adaptDone)).toBeDefined();
    expect(calls.runs.map(evidence => [evidence.attempts, evidence.passed])).toEqual([[5, false]]);
    expect(calls.completes).toEqual([]);
  });
  // Relief's 12:23 P3 6: a reload restores the draft, which may already meet the challenge. One unchanged Run stays quiet
  // (no Done, no announcement, and the Mission checks line says only what the lesson's checks say). The first edit opens it
  // again.
  // The recap ("Keep this idea") follows the same gate as the checks line (Relief's 15:15 P3 3): it showed while that
  // line said "try one small change".
  it('after a reload, a restored draft that meets it stays quiet until the code is edited on this visit', async () => {
    const calls = await open(lesson, { initialCompleted: true, initialAttempts: 3 });
    await run(ran(lesson, { Platform: { Transparency: 1 } }));
    await run(ran(lesson, { Platform: { Transparency: 1 } }));
    expect([doneLine(), status().textContent, checksLine(), recapShown()]).toEqual([undefined, '', t.failed, false]);
    await edit('-- synthetic change');
    await edit('-- synthetic code');
    await run(ran(lesson, { Platform: { Transparency: 1 } }));
    expect([checksLine(), recapShown()]).toEqual([t.adaptChecks, true]);
    expect([doneLine(), status().textContent]).toEqual([`${t.adaptDone} You flipped the value! Same object, different result.`, 'Try a change: done. You flipped the value! Same object, different result.']);
    expect(calls.runs.map(evidence => evidence.attempts)).toEqual([4, 5, 6]);
  });
  it('a run with an error never meets it, whatever its scene', async () => {
    await open(lesson, { initialCompleted: true });
    await edit('-- synthetic change');
    await run(ran(lesson, { Platform: { Transparency: 1 } }, false));
    expect([doneLine(), status().textContent]).toEqual([undefined, '']);
  });
  it('the pass that first shows the card does not also count as the challenge (call-a-function meets both at once)', async () => {
    const both = byId('call-a-function');
    const solid = { Transparency: 0, CanCollide: true };
    const calls = await open(both);
    // Edited on the way to the pass: that edit is before the card, so it does not count (the 12:23 re-review).
    await edit('-- synthetic draft');
    await run(ran(both, { Platform: solid, Platform2: solid, Gate: solid }));
    expect([find(node => node.nodeName === 'H2' && node.textContent === t.adapt) !== undefined, doneLine(), calls.completes.length]).toEqual([true, undefined, 1]);
    // Run again out of habit, nothing changed since the card showed: no Done, nothing announced.
    await run(ran(both, { Platform: solid, Platform2: solid, Gate: solid }));
    expect([doneLine(), status().textContent, checksLine()]).toEqual([undefined, '', t.passed]);
    // Edit, then run again with the card shown: done. It also passes the lesson's own checks, so it goes to onRun and onComplete as any
    // pass does (complete_lesson answers a repeat with 0 XP; the page then shows its quiet card: deferred to the Owner).
    await edit('-- synthetic change');
    await run(ran(both, { Platform: solid, Platform2: solid, Gate: solid }));
    expect(doneLine()).toBe(`${t.adaptDone} One function, three parts! That is the power of reusing code.`);
    expect([calls.completes.length, checksLine()]).toEqual([3, t.passed]);
    expect(calls.runs.map(evidence => [evidence.attempts, evidence.passed])).toEqual([[1, true], [2, true], [3, true]]);
  });
  it('a pass whose save fails keeps the card closed (its copy says the lesson stays finished); the saved retry opens it', async () => {
    let fail = true;
    const calls = await open(lesson, { onComplete: evidence => { calls.completes.push(evidence); if (fail) return Promise.reject(new Error('synthetic offline')); } });
    await run(ran(lesson, { Platform: { Transparency: 0 } }));
    expect([saveErrorShown(), cardShown(), calls.completes.length]).toEqual([true, false, 1]);
    // A challenge-looking run now is just a failed run: no card, no Done, nothing announced.
    await run(ran(lesson, { Platform: { Transparency: 1 } }));
    expect([cardShown(), doneLine(), status().textContent, checksLine()]).toEqual([false, undefined, '', t.failed]);
    fail = false;
    await run(ran(lesson, { Platform: { Transparency: 0 } }));
    expect([saveErrorShown(), cardShown(), calls.completes.length]).toEqual([false, true, 2]);
  });
  it('a pass whose run record fails never reaches onComplete and keeps the card closed', async () => {
    const calls = await open(lesson, { onRun: () => Promise.reject(new Error('synthetic offline')) });
    await run(ran(lesson, { Platform: { Transparency: 0 } }));
    expect([saveErrorShown(), cardShown(), calls.completes.length]).toEqual([true, false, 0]);
  });
  // Relief's 15:15 P3 4: the saved pass that opens the card cleared an edit typed while it was saving, so the run of that
  // edit was not Done.
  it('an edit typed while the pass is saving counts: the next run that meets the challenge is done', async () => {
    let saved: () => void = () => {};
    await open(lesson, { onComplete: () => new Promise<void>(resolve => { saved = resolve; }) });
    await startRun(ran(lesson, { Platform: { Transparency: 0 } }));
    expect(savingShown(), 'the pass is saving').toBe(true);
    await edit('-- synthetic change');
    await act(async () => { saved(); });
    expect([savingShown(), cardShown()]).toEqual([false, true]);
    await run(ran(lesson, { Platform: { Transparency: 1 } }));
    expect([doneLine(), checksLine(), recapShown()]).toEqual([`${t.adaptDone} ${success}`, t.adaptChecks, true]);
  });
  it('with no edit while it saves, the pass still clears the edits made on the way to it', async () => {
    let saved: () => void = () => {};
    await open(lesson, { onComplete: () => new Promise<void>(resolve => { saved = resolve; }) });
    await edit('-- synthetic draft');
    await startRun(ran(lesson, { Platform: { Transparency: 0 } }));
    await act(async () => { saved(); });
    await run(ran(lesson, { Platform: { Transparency: 1 } }));
    expect([doneLine(), checksLine(), recapShown()]).toEqual([undefined, t.failed, false]);
  });
});

// Relief's 15:15 P3 2: "Watch it build" with a run that has changes (ran() lists none, so no other test plays one). The
// Mission checks line was unmounted during the replay and came back already filled, so a screen reader could skip it.
describe('in the player: a run with a replay', () => {
  const lesson = byId('find-the-platform');
  const changes: RunResult['changes'] = [
    { object: 'Platform', property: 'Transparency', value: .5, line: 4 },
    { object: 'Platform', property: 'Transparency', value: 0, line: 5 },
  ];
  const line = () => find(node => node.nodeName === 'SECTION' && node.attributes['aria-label'] === t.checks)?.all().find(node => node.nodeName === 'P' && node.attributes.role === 'status');
  const caption = () => find(node => node.attributes.class === 'luau-replay');
  const tick = () => find(node => node.nodeName === 'LI')!.textContent;
  it('the line is there and empty before a run and through every step, and the same line says the verdict at the end', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      await open(lesson);
      const before = line();
      expect(before?.textContent).toBe('');
      await run({ ...ran(lesson, { Platform: { Transparency: 0 } }), changes });
      expect([!!caption(), line(), line()?.textContent, tick()]).toEqual([true, before, '', 'Make Platform fully visible']);
      await act(async () => { vi.advanceTimersByTime(REPLAY_STEP_MS); });
      expect([!!caption(), line(), line()?.textContent]).toEqual([true, before, '']);
      await act(async () => { vi.advanceTimersByTime(REPLAY_STEP_MS); });
      expect([!!caption(), line(), line()?.textContent, tick()]).toEqual([false, before, t.passed, '✓ Make Platform fully visible']);
    } finally { vi.useRealTimers(); }
  });
  it('Skip ends it at once, and the same line says the verdict', async () => {
    await open(lesson);
    const before = line();
    await run({ ...ran(lesson, { Platform: { Transparency: .5 } }), changes });
    expect(line()?.textContent).toBe('');
    await press(find(node => node.nodeName === 'BUTTON' && node.attributes['aria-label'] === t.skipLabel)!);
    expect([!!caption(), line(), line()?.textContent]).toEqual([false, before, t.failed]);
  });
});

// Relief's 12:23 item 3: "Show one answer" after a pass, as POSN's player does it (answer-after-pass.test.ts there).
describe('in the player: "Show one answer" after a pass is never recorded', () => {
  const lesson = byId('find-the-platform'); const all = lesson.hints.length;
  const answerButton = () => find(node => node.nodeName === 'BUTTON' && node.textContent === t.answer)!;
  const solutionShown = () => !!find(node => node.nodeName === 'PRE' && node.textContent === lesson.solution);
  const asked: string[] = [];
  const confirmYes = () => { asked.length = 0; (window as unknown as { confirm: (text: string) => boolean }).confirm = text => { asked.push(text); return true; }; };
  it('passed before this visit: opens at once (no confirm), calls no use_lesson_hint, and later runs say not shown', async () => {
    const calls = await open(lesson, { initialCompleted: true, initialHints: all, initialAttempts: 2 });
    await press(answerButton()); // window.confirm throws here: nothing may ask
    expect([solutionShown(), calls.hints]).toEqual([true, []]);
    await run(ran(lesson, { Platform: { Transparency: 0 } }));
    expect(calls.runs.map(evidence => evidence.answerRevealed)).toEqual([false]);
  });
  it('passed on this visit (saved): the same, so the pass made on one’s own stays mastered', async () => {
    const calls = await open(lesson, { initialHints: all });
    await run(ran(lesson, { Platform: { Transparency: 0 } }));
    expect(calls.completes.map(evidence => evidence.answerRevealed)).toEqual([false]);
    await press(answerButton());
    expect([solutionShown(), calls.hints]).toEqual([true, []]);
    await run(ran(lesson, { Platform: { Transparency: 0 } }));
    expect(calls.runs.map(evidence => evidence.answerRevealed)).toEqual([false, false]);
  });
  it('before a pass: confirmed, then recorded (index 3), and every later run and pass says it was shown', async () => {
    confirmYes();
    const calls = await open(lesson, { initialHints: all });
    await press(answerButton());
    expect([asked, solutionShown(), calls.hints]).toEqual([[t.confirmAnswer], true, [{ count: all, answerRevealed: true }]]);
    await run(ran(lesson, { Platform: { Transparency: 0 } }));
    expect([calls.runs.map(evidence => evidence.answerRevealed), calls.completes.map(evidence => evidence.answerRevealed)]).toEqual([[true], [true]]);
  });
  it('a pass whose save failed is not a pass yet: the answer is confirmed and recorded, as the server has no pass either', async () => {
    confirmYes();
    const calls = await open(lesson, { initialHints: all, onComplete: () => Promise.reject(new Error('synthetic offline')) });
    await run(ran(lesson, { Platform: { Transparency: 0 } }));
    await press(answerButton());
    expect([asked.length, calls.hints]).toEqual([1, [{ count: all, answerRevealed: true }]]);
  });
  // Relief's 15:15 P3 1: pressed while the pass was still saving, it asked with the before-a-pass cost and was recorded
  // (index 3), which the server then ignores. It now waits, then opens at once, unrecorded.
  it('waits while a run is saving: disabled, and a press asks nothing; once the pass is saved it opens at once', async () => {
    let saved: () => void = () => {};
    const calls = await open(lesson, { initialHints: all, onComplete: () => new Promise<void>(resolve => { saved = resolve; }) });
    await startRun(ran(lesson, { Platform: { Transparency: 0 } }));
    expect('disabled' in answerButton().attributes).toBe(true);
    await press(answerButton()); // window.confirm throws here: nothing may ask
    expect([solutionShown(), calls.hints]).toEqual([false, []]);
    await act(async () => { saved(); });
    expect('disabled' in answerButton().attributes).toBe(false);
    await press(answerButton());
    expect([solutionShown(), calls.hints]).toEqual([true, []]);
  });
  // Review of the 15:15 fixes: while the run itself was still going (Stop showing, before its save), a confirmed press was
  // recorded ahead of the pass, but that pass's evidence still said not shown, so the page celebrated a mastery the server
  // did not give. It waits then too.
  it('waits while a run is running: disabled, and a press asks nothing; the pass then says not shown', async () => {
    let finish: (value: unknown) => void = () => {};
    fake.running = new Promise(resolve => { finish = resolve; });
    const calls = await open(lesson, { initialHints: all });
    await startRun(ran(lesson, { Platform: { Transparency: 0 } }));
    expect(find(node => node.nodeName === 'BUTTON' && node.textContent === t.stop), 'the run is still going').toBeDefined();
    expect('disabled' in answerButton().attributes).toBe(true);
    await press(answerButton()); // window.confirm throws here: nothing may ask
    expect([solutionShown(), calls.hints]).toEqual([false, []]);
    fake.running = null;
    await act(async () => { finish(ran(lesson, { Platform: { Transparency: 0 } })); });
    expect([calls.hints, calls.completes.map(evidence => evidence.answerRevealed)]).toEqual([[], [false]]);
  });
  it('an answer shown before an earlier pass stays recorded on every later run', async () => {
    const calls = await open(lesson, { initialCompleted: true, initialHints: all, initialAnswerRevealed: true });
    expect(solutionShown()).toBe(true);
    await run(ran(lesson, { Platform: { Transparency: 0 } }));
    expect(calls.runs.map(evidence => evidence.answerRevealed)).toEqual([true]);
  });
  for (const hints of [0, all - 1]) {
    it(`after a pass the hint lock stays: with ${hints} of ${all} hints the button is disabled`, async () => {
      await open(lesson, { initialCompleted: true, initialHints: hints });
      expect('disabled' in answerButton().attributes).toBe(true);
    });
  }
  it('after a pass with every hint, the button is enabled', async () => {
    await open(lesson, { initialCompleted: true, initialHints: all });
    expect('disabled' in answerButton().attributes).toBe(false);
  });
});

describe('the wiring (by source)', () => {
  const playground = readFileSync(new URL('./LessonPlayground.tsx', import.meta.url), 'utf8');
  const player = readFileSync(new URL('../../../apps/web/src/features/student/players/luau.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./playground.css', import.meta.url), 'utf8');
  it('onComplete only for the lesson’s own pass (unchanged); the card opens only once that pass is saved', () => {
    expect(playground).toContain('if(adaptNewlyDone(adaptShown,edited,adaptDone,lesson.adapt,outcome.result)){setAdaptDone(true);setAdaptStatus(adaptNote(locale,fillLearner(lesson.adapt!.success[locale],learner)));setAdaptReveal(value=>value+1);}let stored=true;setSaving(true);try{await onRun?.(evidence);if(outcome.passed)await onComplete?.(evidence);}catch{stored=false;if(mounted.current&&ticket===generation.current)setError(t.saveError);}finally{if(mounted.current)setSaving(false);}if(stored&&outcome.passed&&mounted.current&&!passed){setPassed(true);if(ticket===generation.current)setEdited(false);if(lesson.adapt)setAdaptReveal(value=>value+1);}');
    // edited: set by every edit (change), cleared only where the saved pass opens the card, and only with no edit since
    // that run (Relief's 15:15 P3 4).
    expect(playground.match(/setEdited\(/g)).toHaveLength(2);
    expect(playground.match(/onComplete\?\./g)).toHaveLength(1);
    expect(playground.match(/setPassed\(/g)).toHaveLength(1);
    expect(playground.match(/setAdaptDone\(/g)).toHaveLength(1);
    expect(playground.match(/setAdaptStatus\(/g)).toHaveLength(1);
    expect(playground).toContain('<p role="status">{checked&&(checked.passed?t.passed:adaptMet&&edited?t.adaptChecks:t.failed)}</p>');
    expect(playground).toContain('{(execution?.passed||adaptMet&&edited)&&<section className="luau-practice">');
  });
  it('the guide pane, and only it, scrolls the card into view when it opens on this visit or turns Done', () => {
    expect(playground).toContain("useEffect(()=>{if(!adaptReveal)return;const card=document.getElementById(`adapt-${lesson.id}`)?.parentElement;const pane=card?.closest<HTMLElement>('.luau-guide-pane');if(!card||!pane)return;const by=adaptScroll(card.getBoundingClientRect(),pane.getBoundingClientRect());if(by)pane.scrollBy({top:by,behavior:prefersReducedMotion()?'auto':'smooth'});},[adaptReveal,lesson.id]);");
    expect(playground.match(/setAdaptReveal\(/g)).toHaveLength(2);
    expect(playground).not.toMatch(/scrollIntoView|window\.scroll/);
    expect(playground).toContain("const [passed,setPassed] = useState(!!props.initialCompleted); const adaptShown = adaptOpen(lesson,passed);");
    expect(playground).toContain('{adaptShown&&<AdaptCard adapt={lesson.adapt!} lessonId={lesson.id} locale={locale} learner={learner} hintOpen={adaptHint} onToggleHint={()=>setAdaptHint(open=>!open)} done={adaptDone}/>}');
  });
  it('every record of the shown answer reads shownBeforePass, never the open worked answer (revealed) itself', () => {
    // The hint button cannot be pressed after a reveal (every hint is used by then), so its value is pinned here.
    expect(playground.match(/answerRevealed:shownBeforePass/g)).toHaveLength(2);
    expect(playground).not.toMatch(/answerRevealed:revealed/);
  });
  it('the app hands the player initialCompleted (lesson_progress.status completed)', () => {
    expect(player).toContain('upgrades={upgrades} initialCompleted={_completed} cosmetics=');
  });
  it('the card adds no row to the one-screen layout: it is in the guide pane’s flow; the status is visually hidden', () => {
    expect(css).toContain('.luau-guide-pane .luau-adapt{padding:12px;border:1px solid var(--line,#dce0ea);border-left:4px solid var(--color-primary,#663bc4);border-radius:12px}');
    expect(css).toContain('.luau-adapt-status{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}');
    expect(css).not.toMatch(/\.luau-adapt[^{]*:focus/);
  });
  it('the Mission checks line, kept mounted, takes no room while it is empty (Relief’s 15:15 P3 2)', () => {
    expect(css).toContain('.luau-world-pane>section[aria-label] p:empty{margin:0}');
  });
});

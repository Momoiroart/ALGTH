import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { traceCopy } from './copy.ts';
import { posn2560q1 as lesson } from './lessons/theory2560.ts';
import { TracePlayground, type TracePlaygroundProps } from './TracePlayground.tsx';
import { emptyWorksheet, fill, serializeWorksheet } from './trace-core.ts';

// Relief's P2 on idea 5 (the practice scorecard): "Show one answer" opened AFTER a pass must not be recorded, or a
// lesson passed on one's own (mastered, full practice points) turns into one passed after the answer (half points).
// Shown before a pass it is still confirmed and recorded, as before. The tests run in Node without a DOM library, so
// the real player mounts into the few fake nodes below and a button is pressed by calling the onClick React gave it.
// The answer typed is synthetic (and wrong: a hand-in after a pass is a practice run, recorded all the same).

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
  // The lesson kit's zone scroll (ZonePanel "More below", G2 item 1) reads these two on mount.
  hasAttribute(name: string) { return name in this.attributes; }
  get children() { return this.childNodes.filter(child => child.nodeType === 1); }
  addEventListener() {} removeEventListener() {} focus() {} blur() {} scrollIntoView() {}
  showModal() { this.open = true; } close() { this.open = false; }
  querySelector() { return null; } closest() { return null; }
  getBoundingClientRect() { return { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 }; }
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
/** The props React last rendered on a node, to call a handler such as onClick. */
const reactProps = (node: Node) => {
  const key = Object.keys(node).find(name => name.startsWith('__reactProps$'));
  if (!key) throw new Error('React has not rendered props on this node');
  return (node as unknown as Record<string, Record<string, (...args: unknown[]) => unknown>>)[key]!;
};

const t = traceCopy.en; const trace = await lesson.trace();
let root: Root | undefined; let page: Node;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('document', { activeElement: null, body: null, getElementById: () => null });
  vi.stubGlobal('window', { event: undefined, innerHeight: 800, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {} });
  vi.stubGlobal('requestAnimationFrame', () => 0); vi.stubGlobal('cancelAnimationFrame', () => {});
  page = new Doc().createElement('div');
  root = createRoot(page as unknown as HTMLElement);
});
afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.unstubAllGlobals(); });

async function open(extra: Partial<TracePlaygroundProps>) {
  const calls = { hints: [] as { count: number; answerRevealed: boolean }[], runs: [] as boolean[] };
  const initialCode = serializeWorksheet({ ...emptyWorksheet(lesson.table), answer: '7' });
  await act(async () => {
    root!.render(createElement(TracePlayground, {
      lesson, locale: 'en', trace, initialCode, initialHints: 2, initialAttempts: 1,
      onHint: value => { calls.hints.push(value); }, onRun: evidence => { calls.runs.push(evidence.answerRevealed); }, ...extra,
    }));
  });
  return calls;
}
const button = (text: string) => {
  const found = page.all().find(node => node.nodeName === 'BUTTON' && node.textContent === text);
  if (!found) throw new Error(`no button "${text}"`);
  return found;
};
const press = async (node: Node) => { await act(async () => { await reactProps(node).onClick?.(); }); };
const dialog = () => page.all().find(node => node.nodeName === 'DIALOG');
const worked = () => page.all().some(node => node.nodeName === 'H4' && node.textContent === t.workedTitle);

describe('"Show one answer" after a pass (Relief P2, idea 5)', () => {
  it('opens the worked answer at once, records nothing, and a later hand-in says the answer was not shown first', async () => {
    const calls = await open({ initialCompleted: true });
    await press(button(t.showAnswer));
    expect(dialog(), 'no confirm: no bonus or practice point is left to lose').toBeUndefined();
    expect(worked()).toBe(true);
    expect(calls.hints, 'no use_lesson_hint(…, 3), so a mastered lesson stays mastered').toEqual([]);
    await press(button(t.handIn));
    expect(calls.runs).toEqual([false]);
  });
  it('before a pass it is confirmed, then recorded, and the hand-in says the answer was shown', async () => {
    const calls = await open({});
    await press(button(t.showAnswer));
    expect(dialog()?.textContent).toContain(t.confirmAnswer);
    expect(worked()).toBe(false);
    expect(calls.hints).toEqual([]);
    await press(button(t.confirmYes));
    await act(async () => { reactProps(dialog()!).onClose?.(); });
    expect(worked()).toBe(true);
    expect(calls.hints).toEqual([{ count: 2, answerRevealed: true }]);
    await press(button(t.handIn));
    expect(calls.runs).toEqual([true]);
  });
  it('the confirm says what showing it before a pass costs: the no-hint bonus and half the practice points', () => {
    expect(traceCopy.en.confirmAnswer).toBe('Open the worked answer? You still write and hand in your own answer, but the no-hint bonus is gone for this lesson and passing it now earns half its practice points.');
    expect(traceCopy.th.confirmAnswer).toBe('เปิดตัวอย่างคำตอบหรือไม่? ยังต้องเขียนและส่งคำตอบเอง แต่จะไม่ได้โบนัสการไม่ใช้คำใบ้ในบทเรียนนี้ และข้อนี้เมื่อทำผ่านจะได้คะแนนฝึกครึ่งหนึ่ง');
  });
  // Relief's 12:23 item 4: the no-confirm path after a pass must not bypass the hint lock.
  for (const initialHints of [0, 1]) {
    it(`after a pass with ${initialHints} hint${initialHints === 1 ? '' : 's'}, it stays locked: no answer, no confirm, nothing recorded`, async () => {
      const calls = await open({ initialCompleted: true, initialHints });
      const locked = button(t.showAnswer);
      expect(locked.attributes['aria-disabled']).toBe('true');
      expect(locked.attributes['aria-describedby']).toBe(`${lesson.id}-answer-locked`);
      expect(page.all().some(node => node.attributes.id === `${lesson.id}-answer-locked` && node.textContent === t.showAnswerLocked)).toBe(true);
      await press(locked);
      expect([dialog(), worked(), calls.hints]).toEqual([undefined, false, []]);
    });
  }
  // The 12:23 re-review: the no-confirm path waits for the server's pass, as in the Luau player. A pass whose save failed
  // (offline) is no pass to the server yet: an answer opened then is confirmed and recorded, so the next hand-in that
  // saves says so and the lesson is not starred as passed on one's own.
  const right = serializeWorksheet({ ...emptyWorksheet(lesson.table), answer: trace.stdout });
  it('after a pass on this visit whose save failed, it is still confirmed and recorded', async () => {
    const calls = await open({ initialCode: right, onComplete: () => Promise.reject(new Error('offline')) });
    await press(button(t.handIn));
    expect(calls.runs, 'the hand-in passed').toHaveLength(1);
    await press(button(t.showAnswer));
    expect(dialog()?.textContent).toContain(t.confirmAnswer);
    await press(button(t.confirmYes));
    await act(async () => { reactProps(dialog()!).onClose?.(); });
    expect(calls.hints).toEqual([{ count: 2, answerRevealed: true }]);
    await press(button(t.handIn));
    expect(calls.runs).toEqual([false, true]);
  });
  it('after a pass saved on this visit, it opens at once and is not recorded', async () => {
    const passes: boolean[] = [];
    const calls = await open({ initialCode: right, onComplete: evidence => { passes.push(evidence.passed); } });
    await press(button(t.handIn));
    expect(passes, 'complete_lesson was asked once, for a pass').toEqual([true]);
    await press(button(t.showAnswer));
    expect([dialog(), worked(), calls.hints]).toEqual([undefined, true, []]);
  });
  // Relief's 15:15 P3 1: pressed while the pass was still saving, it asked with the before-a-pass cost and was recorded
  // (index 3), which the server then ignores, so the cached map could say the answer was shown. It now waits, as
  // Practise again does, and once the pass is saved it opens at once, unrecorded.
  it('waits while a hand-in is saving, then opens at once and is not recorded', async () => {
    let answer: (value: { cleanRetry: boolean }) => void = () => {};
    const calls = await open({ initialCode: right, onComplete: () => new Promise(resolve => { answer = resolve; }) });
    await act(async () => { void reactProps(button(t.handIn)).onClick?.(); });
    const waiting = button(t.showAnswer);
    expect(waiting.attributes['aria-disabled']).toBe('true');
    expect(waiting.attributes['aria-describedby']).toBe(`${lesson.id}-hand-in`);
    expect(page.all().find(node => node.attributes.id === `${lesson.id}-hand-in`)?.textContent).toBe(t.handingIn);
    await press(waiting);
    expect([dialog(), worked(), calls.hints]).toEqual([undefined, false, []]);
    await act(async () => { answer({ cleanRetry: false }); });
    const ready = button(t.showAnswer);
    expect([ready.attributes['aria-disabled'], ready.attributes['aria-describedby']]).toEqual([undefined, undefined]);
    await press(ready);
    expect([dialog(), worked(), calls.hints]).toEqual([undefined, true, []]);
  });
  it('with a hint still to use it stays locked while saving, and says why as before', async () => {
    let answer: () => void = () => {};
    await open({ initialCode: right, initialHints: 1, onComplete: () => new Promise<void>(resolve => { answer = resolve; }) });
    await act(async () => { void reactProps(button(t.handIn)).onClick?.(); });
    expect(button(t.showAnswer).attributes['aria-describedby']).toBe(`${lesson.id}-answer-locked`);
    await act(async () => { answer(); });
  });
  it('an answer shown before an earlier pass stays recorded on every later hand-in', async () => {
    const calls = await open({ initialCompleted: true, initialAnswerRevealed: true });
    expect(worked()).toBe(true);
    await press(button(t.handIn));
    expect(calls.runs).toEqual([true]);
  });
});

// The clean retry (the Owner, 5 Oct 14:24): after "Practise again", a pass without "Show one answer" in that retry gives
// the full practice points back (complete_lesson's cleanRetry; no second XP). The app opens the retry on the server
// (onRetry → start_lesson_retry, LessonPage). Synthetic answers; the right one is the compiled run's own output.
describe('a clean retry (the Owner, 5 Oct 14:24)', () => {
  const right = trace.stdout;
  const confirm = async (yes: string) => {
    await press(button(yes));
    await act(async () => { reactProps(dialog()!).onClose?.(); });
  };
  const practise = async () => {
    await press(button(t.practiseAgain));
    expect(dialog()?.textContent).toContain(t.confirmPractise);
    await confirm(t.confirmPractiseYes);
  };
  const type = async (value: string) => {
    const box = page.all().find(node => node.attributes.id === `${lesson.id}-answer`)!;
    await act(async () => { reactProps(box).onChange?.({ target: { value } }); });
  };
  const line = () => page.all().find(node => node.attributes.class === 'trace-clean-retry');
  /** A lesson passed before this visit with the answer shown first (half its practice points). */
  async function retry(extra: Partial<TracePlaygroundProps> = {}) {
    const retries: number[] = []; const passes: boolean[] = [];
    const calls = await open({ initialCompleted: true, initialAnswerRevealed: true, onRetry: () => { retries.push(1); },
      onComplete: evidence => { passes.push(evidence.answerRevealed); return Promise.resolve({ cleanRetry: !evidence.answerRevealed }); }, ...extra });
    return { calls, retries, passes };
  }
  it('Practise again opens a retry once and closes the worked answer, so showing it is a choice again', async () => {
    const { calls, retries } = await retry();
    expect(worked()).toBe(true);
    await practise();
    expect(retries).toEqual([1]);
    expect(worked()).toBe(false);
    expect(calls.hints).toEqual([]);
  });
  it('in the retry, Show one answer is confirmed with the retry’s cost, then recorded, and the next pass says it was shown', async () => {
    const { calls, passes } = await retry();
    await practise();
    await press(button(t.showAnswer));
    expect(dialog()?.textContent).toContain(t.confirmAnswerRetry);
    expect([worked(), calls.hints]).toEqual([false, []]);
    await confirm(t.confirmYes);
    expect(worked()).toBe(true);
    expect(calls.hints).toEqual([{ count: 2, answerRevealed: true }]);
    await type(right); await press(button(t.handIn));
    expect([calls.runs, passes]).toEqual([[true], [true]]);
    expect(line()?.textContent ?? '', 'not clean: no line').toBe('');
  });
  it('“Not now” in the retry records nothing and opens nothing', async () => {
    const { calls } = await retry();
    await practise();
    await press(button(t.showAnswer));
    await press(button(t.confirmNo));
    await act(async () => { reactProps(dialog()!).onClose?.(); });
    expect([worked(), calls.hints]).toEqual([false, []]);
  });
  it('a pass of the retry with nothing shown says the answer was not shown, and the clean pass says the full points are back', async () => {
    const { calls, passes } = await retry();
    await practise();
    await type('synthetic wrong'); await press(button(t.handIn));
    expect(line(), 'a status line, empty until a clean pass').toBeDefined();
    expect([line()!.attributes.role, line()!.textContent]).toEqual(['status', '']);
    await type(right); await press(button(t.handIn));
    expect([calls.runs, passes]).toEqual([[false, false], [false]]);
    expect(line()?.textContent).toBe(t.cleanRetry);
    // The points are back: nothing is at stake any more, so the answer now opens at once and is not recorded.
    await press(button(t.showAnswer));
    expect([dialog(), worked(), calls.hints]).toEqual([undefined, true, []]);
    // The next Practise again opens no retry and clears the line; a later pass does not say it again.
    await practise();
    expect(line()).toBeUndefined();
    await type(right); await press(button(t.handIn));
    expect([calls.runs, line()?.textContent]).toEqual([[false, false, false], '']);
  });
  it('the line waits for the server: a pass it does not call clean shows none', async () => {
    const { passes } = await retry({ onComplete: evidence => { passes.push(evidence.answerRevealed); return Promise.resolve({ cleanRetry: false }); } });
    await practise(); await type(right); await press(button(t.handIn));
    expect(passes).toEqual([false]);
    expect(line()?.textContent).toBe('');
  });
  it('a hint revealed in the retry reports the retry, not the answer shown before the first pass', async () => {
    const { calls } = await retry({ initialHints: 1 });
    await practise();
    await press(button(fill(t.revealHint, { n: 2 })));
    expect(calls.hints).toEqual([{ count: 2, answerRevealed: false }]);
  });
  it('another Practise again after a reveal opens a fresh retry: nothing shown in it yet', async () => {
    const { calls, retries, passes } = await retry();
    await practise();
    await press(button(t.showAnswer)); await confirm(t.confirmYes);
    await practise();
    expect(retries).toEqual([1, 1]);
    expect(worked()).toBe(false);
    await type(right); await press(button(t.handIn));
    expect([calls.runs, passes, line()?.textContent]).toEqual([[false], [false], t.cleanRetry]);
  });
  // The review's P3 6: a clean reply that lands after Practise again (a slow save) brings the points back, but its line
  // does not appear under a later result.
  it('a clean reply after the next Practise again gives the points back without the line under a later result', async () => {
    let answer: (value: { cleanRetry: boolean }) => void = () => {};
    const { calls, retries } = await retry({ onComplete: () => new Promise(resolve => { answer = resolve; }) });
    await practise(); await type(right);
    // Practise again now waits while a hand-in saves (the 16:10 P3 3, below), so its confirm is opened first; the modal
    // keeps Hand in out of reach in a browser, and the fake nodes here do not, so the hand-in still lands under it.
    await press(button(t.practiseAgain));
    await act(async () => { void reactProps(button(t.handIn)).onClick?.(); });
    await confirm(t.confirmPractiseYes);
    expect(retries, 'still at half points when pressed: a second retry').toEqual([1, 1]);
    await act(async () => { answer({ cleanRetry: true }); });
    await type('synthetic wrong'); await press(button(t.handIn));
    expect(calls.runs).toEqual([false, false]);
    expect(line()?.textContent).toBe('');
    // The points are back all the same: the answer opens at once and is not recorded.
    await press(button(t.showAnswer));
    expect([dialog(), worked(), calls.hints]).toEqual([undefined, true, []]);
  });
  // The review's P3 5: a reload or a new visit during a retry the server still has open with nothing shown in it.
  describe('a retry carried on from the server (initialRetry)', () => {
    it('starts in the retry: the worked answer closed, Show one answer confirmed with the retry’s cost, then recorded', async () => {
      const { calls } = await retry({ initialRetry: true });
      expect(worked()).toBe(false);
      await press(button(t.showAnswer));
      expect(dialog()?.textContent).toContain(t.confirmAnswerRetry);
      await confirm(t.confirmYes);
      expect([worked(), calls.hints]).toEqual([true, [{ count: 2, answerRevealed: true }]]);
    });
    it('a pass with nothing shown says so, and the clean pass shows the line', async () => {
      const { calls, retries, passes } = await retry({ initialRetry: true });
      await type(right); await press(button(t.handIn));
      expect([calls.runs, passes, retries]).toEqual([[false], [false], []]);
      expect(line()?.textContent).toBe(t.cleanRetry);
    });
    // Shown before the pass: the answer opens at load and every hand-in says so, as before.
    for (const [name, extra, shown] of [
      ['already back to full points', { initialCleanRetry: true }, true],
      ['passed on its own', { initialAnswerRevealed: false }, false],
      ['not passed yet', { initialCompleted: false }, true],
    ] as const) {
      it(`is ignored for a lesson ${name}`, async () => {
        const { calls } = await retry({ initialRetry: true, ...extra });
        expect(worked()).toBe(shown);
        await type('synthetic wrong'); await press(button(t.handIn));
        expect([calls.runs, line()]).toEqual([[shown], undefined]);
      });
    }
  });
  it('the empty line takes back the result’s grid gap and stays displayed for the live region', () => {
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toContain('.trace-scratch,.trace-answer,.trace-result,.trace-hints{display:grid;gap:8px;min-width:0}');
    expect(css).toContain('.trace-clean-retry:empty{margin:0 0 -8px}');
    expect(css).not.toMatch(/\.trace-clean-retry[^{]*\{[^}]*display:none/);
  });
  for (const [name, extra] of [
    ['passed on its own (mastered)', { initialAnswerRevealed: false }],
    ['already back to full points (clean_retry_at)', { initialCleanRetry: true }],
    ['without an app that opens retries', { onRetry: undefined }],
  ] as const) {
    it(`a lesson ${name}: Practise again opens no retry, and the answer opens at once, unrecorded, as before`, async () => {
      const { calls, retries } = await retry(extra);
      const open = worked();
      await practise();
      expect([retries, worked()]).toEqual([[], open]);
      if (!open) {
        await press(button(t.showAnswer));
        expect([dialog(), worked()]).toEqual([undefined, true]);
      }
      expect(calls.hints).toEqual([]);
      expect(line()).toBeUndefined();
    });
  }
  it('a pass saved on this visit after the answer was shown first: Practise again then opens a retry', async () => {
    const retries: number[] = [];
    const calls = await open({ initialCode: serializeWorksheet({ ...emptyWorksheet(lesson.table), answer: right }), onRetry: () => { retries.push(1); }, onComplete: () => Promise.resolve({ cleanRetry: false }) });
    await press(button(t.showAnswer)); await confirm(t.confirmYes);
    await press(button(t.handIn));
    expect(calls.runs).toEqual([true]);
    await practise();
    expect([retries, worked()]).toEqual([[1], false]);
  });
  // The 16:10 review's P3 3: Practise again pressed while the pass was still saving opened no retry (no saved pass yet),
  // so the next pass without the answer was not clean and nothing said why. It now waits, as Hand in does, and once the
  // pass is saved it opens the retry.
  it('Practise again waits while the pass is saving, then opens the retry', async () => {
    const retries: number[] = []; let answer: (value: { cleanRetry: boolean }) => void = () => {};
    await open({ initialCode: serializeWorksheet({ ...emptyWorksheet(lesson.table), answer: right }), onRetry: () => { retries.push(1); }, onComplete: () => new Promise(resolve => { answer = resolve; }) });
    await press(button(t.showAnswer)); await confirm(t.confirmYes);
    await act(async () => { void reactProps(button(t.handIn)).onClick?.(); });
    const waiting = button(t.practiseAgain);
    expect(waiting.attributes['aria-disabled']).toBe('true');
    // Why it waits, with no new words: it points at Hand in, which reads "Handing in…" (the 16:10 fix 1 review's P3).
    expect(waiting.attributes['aria-describedby']).toBe(`${lesson.id}-hand-in`);
    expect(page.all().find(node => node.attributes.id === `${lesson.id}-hand-in`)?.textContent).toBe(t.handingIn);
    await press(waiting);
    expect([!!dialog(), retries]).toEqual([false, []]);
    await act(async () => { answer({ cleanRetry: false }); });
    expect(button(t.practiseAgain).attributes['aria-disabled']).toBeUndefined();
    expect(button(t.practiseAgain).attributes['aria-describedby']).toBeUndefined();
    await practise();
    expect([retries, worked()]).toEqual([[1], false]);
  });
  // The 16:10 fix 1 review's P3: on a backend without 20261005140000 the app answers that no retry opened (onRetry false).
  // The player stayed in the retry, and Show one answer promised full points a pass could never give back.
  for (const opened of [true, false]) {
    it(`a retry the app ${opened ? 'opened stays' : 'could not open is left: the answer opens again, at once and unrecorded'}`, async () => {
      let answer: (value: boolean) => void = () => {};
      const { calls, passes } = await retry({ onRetry: () => new Promise<boolean>(resolve => { answer = resolve; }) });
      await practise();
      expect(worked(), 'in the retry until the app answers').toBe(false);
      await act(async () => { answer(opened); });
      expect(worked()).toBe(!opened);
      // Left, a pass is the lesson's as before (the answer shown first, no retry line); kept, it is the retry's.
      await type(right); await press(button(t.handIn));
      expect([calls.hints, calls.runs, passes, line()?.textContent]).toEqual(opened ? [[], [false], [false], t.cleanRetry] : [[], [true], [true], undefined]);
    });
  }
  it('a pass whose save failed opens no retry (the server has no pass to retry)', async () => {
    const retries: number[] = [];
    await open({ initialCode: serializeWorksheet({ ...emptyWorksheet(lesson.table), answer: right }), onRetry: () => { retries.push(1); }, onComplete: () => Promise.reject(new Error('offline')) });
    await press(button(t.showAnswer)); await confirm(t.confirmYes);
    await press(button(t.handIn));
    await practise();
    expect(retries).toEqual([]);
  });
  it('the retry’s words, EN and TH (pronoun-free Thai)', () => {
    expect(traceCopy.en.confirmAnswerRetry).toBe('Open the worked answer? Then this lesson stays at half its practice points. Practise again and pass without the answer to get the full points back.');
    expect(traceCopy.th.confirmAnswerRetry).toBe('เปิดตัวอย่างคำตอบหรือไม่? ถ้าเปิด ข้อนี้จะยังได้คะแนนฝึกครึ่งหนึ่ง ฝึกอีกครั้งและทำผ่านโดยไม่เปิดคำตอบ จึงจะได้คะแนนฝึกเต็มคืน');
    expect(traceCopy.en.cleanRetry).toBe('Full practice points are back');
    expect(traceCopy.th.cleanRetry).toBe('คะแนนฝึกเต็มกลับมาแล้ว');
    for (const text of [traceCopy.th.confirmAnswerRetry, traceCopy.th.cleanRetry]) expect(text).not.toMatch(/คุณ|หนู|เธอ|นักเรียน/);
  });
});

// M6 (§9) with Relief's M6a minors: "Review before the test" keeps only Remember and the trap, says so in a status
// region that was there (empty) before the press, and a second press brings every card back.
describe('Review before the test (M6)', () => {
  const kinds = () => (page.all().find(node => node.attributes.class === 'review-cards')?.all() ?? [])
    .flatMap(node => (/^review-card\b/.test(node.attributes.class ?? '') ? [node.attributes['data-kind']] : []));
  const status = () => page.all().find(node => node.attributes.id === `${lesson.id}-before-test`);
  it('hides Rule and example, Your code explained, the word chips and Try at home, then shows them again (card 8 order)', async () => {
    await open({ initialCompleted: true });
    const all = ['remember', 'rule', 'code', 'trap', 'terms', 'home'];
    expect(kinds()).toEqual(all);
    expect([button(t.beforeTest).attributes['aria-pressed'], status()?.attributes.role, status()?.textContent]).toEqual(['false', 'status', '']);
    await press(button(t.beforeTest));
    expect(kinds()).toEqual(['remember', 'trap']);
    expect([button(t.beforeTest).attributes['aria-pressed'], status()?.textContent]).toEqual(['true', t.beforeTestOn]);
    await press(button(t.beforeTest));
    expect([kinds(), status()?.textContent]).toEqual([all, '']);
  });
});

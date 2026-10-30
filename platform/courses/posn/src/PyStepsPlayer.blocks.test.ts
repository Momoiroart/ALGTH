// HKICO R1: a block lesson moves by question. The question nav (Previous, the count, why Next waits, Next or Finish), its
// lock rows, the round-1 guard on every way forward, the neutral shown answer and no editor intro on block code steps.
// The fake DOM must load before React DOM (scratch-dom.test-helper.ts); the block editor is a stub (blocks/engine.test.ts).
import { document as page, find, reactProps, removeDom, resetDom, settle, type PageElement } from './scratch-dom.test-helper.ts';
import { act, createElement } from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import type { CodeTaskProps } from './pycode/CodeTask.tsx';

vi.mock('./blocks/engine.tsx', async () => {
  const react = await import('react');
  const stub = (props: CodeTaskProps) => react.createElement('div', { className: 'stub-task' },
    react.createElement('p', null, `task ${props.stepId}`),
    react.createElement('button', { type: 'button', onClick: () => props.onChecked({ correct: true, awarded: 3, cases: [] }) }, 'right'));
  return { BlocklyCodeTask: stub, ScratchCodeTask: stub };
});
vi.mock('./components/scenes/islandGate.ts', async importOriginal => ({ ...(await importOriginal<object>()), island3d: () => false }));
vi.mock('./components/scenes/SlimeScene.tsx', async importOriginal => {
  const react = await import('react');
  return { ...(await importOriginal<object>()), Meadow3DView: () => react.createElement('i') };
});

const { PyStepsPlayer, pyFit, pyBelow } = await import('./PyStepsPlayer.tsx');
const { pyCopy } = await import('./pysteps/copy.ts');
const { pyCodeIntros } = await import('./pycode/intros.ts');
const { posnPy1L1 } = await import('./pysteps/posn-py1-l1.ts');
type Props = Parameters<typeof PyStepsPlayer>[0];
type Lesson = Props['lesson'];
type Step = Lesson['steps'][number];
const t = pyCopy.en;
const prompt = (id: string) => ({ en: `prompt ${id}`, th: `prompt ${id}` });
const choice = (id: string, phase: Step['phase']): Step => ({ id, phase, points: 1, prompt: prompt(id), ask: { kind: 'choice', mode: 'output', options: ['alpha', 'beta'].map(option => ({ id: option, text: { en: option, th: option }, note: { en: 'n', th: 'n' } })) } });
// No `intro`: a block code step must not fall back to the editor's AT-7/AT-8 card (N1).
const code = (id: string, phase: Step['phase'], mode: 'fix' | 'write'): Step => ({ id, phase, points: 4, prompt: prompt(id), ask: { kind: 'code', mode, starter: `starter ${id}`, visibleCases: [{ id: 'case-1', input: ['1'] }], skeleton: `plan ${id} ___` } });
const lesson: Lesson = {
  ...posnPy1L1, id: 'blocks-nav-test', language: 'blockly',
  steps: [choice('guess', 'predict'), choice('learn1', 'learn'), code('fix-sum', 'fix', 'fix'), code('write-sum', 'write', 'write'), choice('final', 'challenge')],
};
const yes = { answer: 'alpha', correct: true, awarded: 0 };
const draft = (ids: string[], extra: object = {}) => JSON.stringify({ v: 1, answers: Object.fromEntries(ids.map(id => [id, yes])), ...extra });

describe('the question nav, rendered', () => {
  it('is on block lessons only; Python has no Back button (A4: going back is a done dot on the map)', () => {
    const blocks = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: draft(['guess']) }));
    expect(blocks).toContain('class="py-tasknav"');
    // A4: a locked Next is not shown; the line says why it waits.
    expect(blocks).not.toContain('data-testid="hkico-next-task"');
    expect(blocks).toContain(`class="py-tasknav-why">${t.nextLocked}</p>`);
    const open = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: JSON.stringify({ v: 1, answers: { guess: yes, learn1: yes }, at: 'learn1' }) }));
    expect(open).toContain('data-testid="hkico-next-task"');
    const python = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: { ...lesson, language: 'python' }, locale: 'en', initialCode: draft(['guess']) }));
    expect(python).not.toContain('py-tasknav');
    expect(python).not.toContain(`>${t.stepBack}</button>`);
    expect(python).toContain(`<button type="button" class="py-map-dot" data-done="true" aria-label="Question 1 of ${lesson.steps.length}, done"></button>`);
  });
  it('N1: a block Fix or Write step opens with no editor intro card; a Python one still has it', () => {
    const titles = pyCodeIntros.filter(each => each.id === 'AT-7' || each.id === 'AT-8').map(each => each.title.en);
    for (const at of [['guess', 'learn1'], ['guess', 'learn1', 'fix-sum']]) {
      const blocks = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: draft(at) }));
      for (const title of titles) expect(blocks).not.toContain(title);
    }
    const python = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: { ...lesson, language: 'python' }, locale: 'en', initialCode: draft(['guess', 'learn1']) }));
    expect(titles.some(title => python.includes(title))).toBe(true);
  });
  it('a shown answer is neutral in both languages: no Right, the answer tab, Wun\'s reading line', () => {
    const shown = JSON.stringify({ v: 1, answers: { guess: yes, learn1: { ...yes, awarded: 1, shown: true } }, at: 'learn1' });
    for (const locale of ['en', 'th'] as const) {
      const copy = pyCopy[locale];
      const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale, initialCode: shown }));
      expect(html).toContain('data-verdict="shown"');
      expect(html).not.toContain(copy.rightPlain);
      expect(html).toContain(copy.shownLine);
      expect(html).toContain(copy.sayShown.replace("'", '&#x27;'));
      expect(html).toContain(copy.nextShown);
      expect(html).not.toContain('class="py-shown"');
    }
    // R2.1 (Relief 04:06 N2, N5): a block code step keeps its "Answer shown" line after Show me how and a reload.
    const code = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: JSON.stringify({ v: 1, answers: { guess: yes, learn1: yes, 'fix-sum': { ...yes, awarded: 1, shown: true } }, at: 'fix-sum' }) }));
    expect(code).toContain('data-phase="fix"');
    expect(code).toContain(`class="py-shown">${t.shownLine}`);
  });
  it('R1.1: the count shows once (in the nav), a locked Next is not shown (A4), an open one has a chevron, no Previous', () => {
    // Shown text only: A4's map dot for this question carries the same words in its aria-label.
    const count = (html: string) => html.split(`>${fill(t.task, 2)}<`).length - 1;
    const fill = (line: string, n: number) => line.replace('{n}', String(n)).replace('{total}', String(lesson.steps.length));
    const nav = (html: string) => html.slice(html.indexOf('<nav class="py-tasknav"'), html.indexOf('</nav>', html.indexOf('<nav class="py-tasknav"')));
    const locked = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: draft(['guess']) }));
    expect(count(locked)).toBe(1);
    expect(locked).not.toContain('class="py-count"');
    // A4: no Previous (going back is a done dot on the map) and no locked Next; the why line stays.
    expect(nav(locked)).not.toContain('lucide-chevron-left');
    expect(nav(locked)).not.toContain(t.prevTask);
    expect(nav(locked)).not.toContain('hkico-next-task');
    expect(nav(locked)).not.toContain('lucide-lock');
    expect(nav(locked)).not.toContain('aria-disabled');
    expect(nav(locked)).toContain(t.nextLocked);
    expect(nav(locked)).not.toContain('lucide-chevron-right');
    expect(locked).toContain(`<button type="button" class="py-map-dot" data-done="true" aria-label="${fill(t.mapDotDone, 1)}"></button>`);
    // Predict keeps its no-points note with no count beside it; Python keeps the heading count.
    const predict = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: JSON.stringify({ v: 1, answers: {} }) }));
    expect(predict).toContain(`<p class="py-count">${t.noPoints}</p>`);
    const python = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: { ...lesson, language: 'python' }, locale: 'en', initialCode: draft(['guess']) }));
    expect(python).toContain(`<p class="py-count">${fill(t.task, 2)}</p>`);
    // Looking back with the next question reached: Next is open, with the chevron and no lock.
    const open = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: JSON.stringify({ v: 1, answers: { guess: yes, learn1: yes }, at: 'learn1' }) }));
    expect(open).toContain('<nav class="py-tasknav"');
    expect(nav(open)).not.toContain('lucide-lock');
    expect(nav(open)).toContain('lucide-chevron-right');
  });
  it('A1 CSS: every button reads as a button (2px edge, 48px), one solid main kind, the tabs a segmented switch', () => {
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(css).toMatch(/\n\.trace-btn\{[^}]*min-height:max\(48px,var\(--target-size\)\);[^}]*border:2px solid var\(--color-primary\);[^}]*background:var\(--color-surface\);/);
    expect(css).toMatch(/\n\.trace-btn:is\(\[data-primary\],\.primary\)\{background:var\(--color-primary\);/);
    expect(css).toMatch(/\.trace-tools-bar \.trace-tool\[aria-selected=true\]\{background:var\(--color-surface\);border-color:var\(--color-primary\);/);
    const steps = readFileSync(new URL('./pysteps.css', import.meta.url), 'utf8');
    expect(steps).toMatch(/\.py-step-hint summary\{[^}]*min-height:48px;[^}]*box-shadow:inset 0 0 0 2px var\(--color-primary\)/);
  });
  it('R1.1 CSS: a 58px nav (80px on the phone), a dashed full-strength locked Next, an icon-only Previous on the phone, no empty action row, the map line for a screen reader only', () => {
    const css = readFileSync(new URL('./pysteps.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(css).toMatch(/\n\.py-tasknav\{display:grid;[^}]*grid-template-areas:"prev count why next";[^}]*min-height:58px;/);
    expect(css).toMatch(/\.py-player \.py-tasknav>\.trace-btn\[aria-disabled=true\]\{opacity:1;[^}]*border:2px dashed var\(--color-primary\);box-shadow:none\}/);
    expect(css).toContain('.py-bar-step>.py-actions:empty{display:none}');
    expect(css).toMatch(/\.py-player\[data-blocks\] \.py-map-line\{position:absolute;width:1px;height:1px;[^}]*clip-path:inset\(50%\)/);
    const phone = css.slice(css.indexOf('@media (max-width:599px){\n  .py-tasknav{'));
    expect(phone).toMatch(/^@media \(max-width:599px\)\{\n {2}\.py-tasknav\{[^}]*grid-template-areas:"prev count next" "why why why";[^}]*min-height:80px;/);
    expect(phone).toMatch(/\.py-tasknav-prev\{width:var\(--target-size\);padding:0\}/);
    expect(phone).toMatch(/\.py-tasknav-prev>span\{position:absolute;width:1px;height:1px;[^}]*clip-path:inset\(50%\)/);
  });
  it('R2.1 CSS: the player fits the window under its top; the bar row beats the new look; a tray-only row has no padding; a 44ch reason on a PC', () => {
    const css = readFileSync(new URL('./pysteps.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const fit = 'height:max(20rem,var(--py-fit,calc(100dvh - 16px)))';
    const pc = css.slice(css.lastIndexOf('@media (min-width:1024px)', css.indexOf('.py-player[data-kind=code][data-blocks]{height:')));
    expect(pc.slice(0, pc.indexOf('\n}'))).toContain(`.py-player[data-kind=code][data-blocks]{${fit};`);
    expect(css).toMatch(new RegExp(`\\.py-player\\[data-kind=code\\]\\[data-pane\\]\\{[^}]*${fit.replace(/[()]/g, '\\$&')}\\}`));
    // Relief 04:06 N1: the block bar row's padding must outrank html[data-look=v2] … .py-bar .py-actions{padding:0}.
    const look = readFileSync(new URL('../../../apps/web/src/features/student/v2/newLook.css', import.meta.url), 'utf8');
    const theirs = 'html[data-look=v2] .lesson-page .py-bar .py-actions'; const ours = '.py-player[data-blocks] .py-bar .py-bar-step>.py-actions';
    expect(look).toMatch(/html\[data-look=v2\] \.lesson-page \.py-bar \.py-actions \{[^}]*padding: 0;/);
    expect(css).toContain(`${ours}{padding:6px 12px 0}`);
    const weight = (selector: string) => [(selector.match(/\.[\w-]+|\[[^\]]*\]/g) ?? []).length, (selector.match(/(^|[\s>+~])[a-z][\w-]*/gi) ?? []).length];
    expect(weight(ours)).toEqual([5, 0]); expect(weight(theirs)).toEqual([4, 1]);
    // Relief 04:06 N4 and N6.
    expect(css).toContain(`${ours}:not(:has(>:not(.py-tray))){padding:0}`);
    expect(css).toContain('@media (min-width:1024px){.py-tasknav-why{max-width:44ch}}');
  });
  it('O14 review 1 CSS: a picked marked card keeps the picked fill (the marked fill only when not picked), with the dash and a ring; theme tokens only', () => {
    const css = readFileSync(new URL('./pysteps.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(css).toContain('.py-choice li[data-picked]{border-color:var(--color-primary,#7652c8);background:var(--color-primary-soft)}');
    expect(css).toContain('.py-choice li[data-marked]:not([data-judged]){border-style:dashed;color:var(--color-ink)}');
    expect(css).toMatch(/\.py-choice li\[data-marked\]:not\(\[data-judged\]\):not\(\[data-picked\]\)\{[^}]*background:/);
    expect(css).toContain('.py-choice li[data-marked][data-picked]:not([data-judged]){box-shadow:0 0 0 2px var(--color-primary)}');
    // No other marked rule sets a fill or a border colour that would beat the picked one.
    const markedRules = css.match(/[^}\n]*data-marked[^{]*\{[^}]*\}/g) ?? [];
    expect(markedRules.filter(rule => /background|border(-color)?:/.test(rule) && !rule.includes(':not([data-picked])'))).toEqual([]);
    const marks = css.slice(css.indexOf('.py-choice li[data-marked]'), css.indexOf('.py-live:empty'));
    expect(marks).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });
  it('R2.1 pyFit: the window under the player\'s top, less the gap below', () => {
    expect(pyFit(900, 303, 12)).toBe(585);
    expect(pyFit(900, 359.4, 12)).toBe(529);
  });
  it('Stage FIX round 2 (Relief 28 Oct 01:00, scrollY 17) pyBelow: margins, the parents\' foot padding and what flows below, never a side column or a fixed layer', () => {
    type Box = { parentElement: Box | null; nextElementSibling: Box | null; style: Record<string, string>; rect: { top: number; bottom: number; height: number }; getBoundingClientRect: () => Box['rect'] };
    const box = (style: Record<string, string>, top: number, height: number): Box => { const made: Box = { parentElement: null, nextElementSibling: null, style, rect: { top, bottom: top + height, height }, getBoundingClientRect: () => made.rect }; return made; };
    const root = box({}, 0, 1000); const page = box({ paddingBottom: '16px', borderBottomWidth: '1px' }, 0, 1000); const player = box({ marginBottom: '4px' }, 100, 700);
    const side = box({}, 100, 300); const foot = box({}, 801, 12); const toast = box({ position: 'fixed' }, 900, 60); const gone = box({ display: 'none' }, 820, 40);
    page.parentElement = root; player.parentElement = page; player.nextElementSibling = side; side.nextElementSibling = foot; foot.nextElementSibling = toast; toast.nextElementSibling = gone;
    const kept = (globalThis as { getComputedStyle?: unknown }).getComputedStyle; (globalThis as { getComputedStyle?: unknown }).getComputedStyle = (node: Box) => node.style;
    try { expect(pyBelow(player as unknown as Element)).toBe(4 + 12 + 16 + 1); } finally { (globalThis as { getComputedStyle?: unknown }).getComputedStyle = kept; }
  });
});

describe('the question nav, used', () => {
  let root: Root | null = null;
  afterEach(async () => { await act(async () => root?.unmount()); root = null; resetDom(); });
  afterAll(() => removeDom());
  const mount = async (extra: Partial<Props>) => {
    root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    await act(async () => { root!.render(createElement(PyStepsPlayer, { lesson, locale: 'en', ...extra })); await settle(); });
    await act(async () => { await settle(); });
  };
  const text = () => page.body.textContent;
  const button = (label: string) => find(element => element.tagName === 'BUTTON' && element.textContent === label);
  const click = async (label: string) => {
    const found = button(label);
    if (!found) throw new Error(`no button "${label}"`);
    await act(async () => { await reactProps(found).onClick?.({ preventDefault() {} }); await settle(); });
  };
  const pick = async (option: string) => {
    const box = find(element => element.tagName === 'INPUT' && !!element.parentNode?.textContent?.includes(option));
    await act(async () => { reactProps(box).onChange?.(); await settle(); });
  };
  const next = () => find(element => element.getAttribute('data-testid') === 'hkico-next-task');
  // A4: a locked Next is not shown, so the why line is found on its own; an open Next is still described by it.
  const why = () => {
    const line = find(element => element.getAttribute('class') === 'py-tasknav-why');
    const shown = next();
    if (shown) expect(shown.getAttribute('aria-describedby') ?? null).toBe(line?.getAttribute('id') ?? null);
    return line?.textContent;
  };
  // A4: going back one question is a tap on the previous question's dot on the lesson map (the Previous buttons are gone).
  const backDot = () => {
    const now = find(element => element.getAttribute('class') === 'py-map-dot' && element.hasAttribute('data-now'));
    const [, n, total] = now?.getAttribute('aria-label')?.match(/(\d+)\D+(\d+)/) ?? [];
    if (!n || !total) return null;
    const names = [t.mapDot, t.mapDotDone].map(line => line.replace('{n}', String(Number(n) - 1)).replace('{total}', total));
    return find(element => element.tagName === 'BUTTON' && element.getAttribute('class') === 'py-map-dot' && names.includes(element.getAttribute('aria-label') ?? ''));
  };
  const back = async () => {
    const dot = backDot();
    if (!dot) throw new Error('no dot for the previous question');
    await act(async () => { await reactProps(dot).onClick?.({ preventDefault() {} }); await settle(); });
  };
  const question = (n: number) => fill(t.task, n);
  const fill = (line: string, n: number) => line.replace('{n}', String(n)).replace('{total}', String(lesson.steps.length));
  // The bar's buttons in document (Tab) order.
  const barButtons = () => {
    const bar = find(element => element.getAttribute('class') === 'py-bar-step');
    const walk = (node: PageElement): string[] => node.childNodes.flatMap(child => 'tagName' in child ? [...((child as PageElement).tagName === 'BUTTON' ? [(child as PageElement).textContent] : []), ...walk(child as PageElement)] : []);
    return bar ? walk(bar) : [];
  };

  it('Next waits on the question with its reason, opens once it is right, and moves on', async () => {
    const saves: string[] = []; const replies = [{ correct: false, awarded: 0, tries: 1 }, { correct: true, awarded: 1, tries: 2 }];
    await mount({ initialCode: draft(['guess']), onProgress: value => { saves.push(value.code); }, onCheckStep: async () => replies.shift()! });
    expect(text()).toContain(question(2));
    // Guard 2 (A4): a locked Next is not there at all, so nothing moves; the line says why.
    expect(next()).toBeNull();
    expect(why()).toBe(t.nextLocked);
    await pick('alpha'); await click(t.check);
    expect(why()).toBe(t.nextLocked);
    // After a wrong pick: Try again in the bar, and no Previous or Next (Next waits).
    const wrongOrder = barButtons();
    expect(wrongOrder).toContain(t.tryAgain);
    expect(wrongOrder).not.toContain(t.prevTask);
    expect(wrongOrder).not.toContain(t.nextTask);
    await click(t.tryAgain); await pick('alpha'); await click(t.check);
    expect(next()?.hasAttribute('aria-disabled')).toBe(false);
    expect(why()).toBe(t.nextOpen);
    expect(button(t.next)).toBeNull();
    await click(t.nextTask);
    expect(text()).toContain(question(3));
    expect(text()).toContain('task fix-sum');
    expect(JSON.parse(saves.at(-1)!).at).toBe('fix-sum');
  });
  it('step 1 has no way back; the previous dot works while Next is locked, and Next comes back as far as the furthest question', async () => {
    await mount({ initialCode: JSON.stringify({ v: 1, answers: {} }) });
    expect(button(t.prevTask)).toBeNull();
    expect(backDot()).toBeNull();
    await act(async () => root?.unmount()); root = null; resetDom();
    await mount({ initialCode: draft(['guess', 'learn1']) });
    expect(next()).toBeNull();
    expect(button(t.prevTask)).toBeNull();
    await back();
    expect(text()).toContain(question(2));
    // Looking back: Answer again then Next, no Previous, and Next open with no reason line.
    const pastOrder = barButtons();
    expect(pastOrder).not.toContain(t.prevTask);
    expect(pastOrder.indexOf(t.answerAgain)).toBeGreaterThanOrEqual(0);
    expect(pastOrder.indexOf(t.answerAgain)).toBeLessThan(pastOrder.indexOf(t.nextTask));
    expect(next()?.hasAttribute('aria-disabled')).toBe(false);
    expect(why()).toBeUndefined();
    await click(t.nextTask);
    expect(text()).toContain('task fix-sum');
    expect(next()).toBeNull();
  });
  it('round 1 guard: a draft with Write right but Fix not stays on Fix (Go to Write lands on Fix)', async () => {
    await mount({ initialCode: draft(['guess', 'learn1', 'write-sum']) });
    expect(text()).toContain('task fix-sum');
    await click(t.goTo.replace('{step}', t.phase.write));
    expect(text()).toContain('task fix-sum');
    expect(text()).not.toContain('task write-sum');
  });
  it('the last round is exempt: Go to Write opens Write, its Next walks every step, and the toggle comes back', async () => {
    const all = Object.fromEntries(lesson.steps.map(each => [each.id, yes]));
    await mount({ initialCode: JSON.stringify({ v: 1, answers: { guess: yes, learn1: yes }, at: 'fix-sum', prev: { finishedAt: 1, answers: all, code: {} } }) });
    await click(t.goTo.replace('{step}', t.phase.write));
    expect(text()).toContain('task write-sum');
    await act(async () => root?.unmount()); root = null; resetDom();
    await mount({ initialCode: JSON.stringify({ v: 1, answers: { guess: yes, learn1: yes }, at: 'fix-sum', prev: { finishedAt: 1, answers: all, code: {} } }) });
    await click(t.seePrev);
    expect(text()).toContain(question(3));
    await click(t.nextTask); expect(text()).toContain(question(4));
    await click(t.nextTask); expect(text()).toContain(question(5));
    expect(next()).toBeNull();
    await click(t.seePrev);
    expect(text()).toContain(question(3));
  });
  it('the challenge: saving, a failed save with its retry, then Finish opens the Done card', async () => {
    let fail = true;
    await mount({ initialCode: draft(['guess', 'learn1', 'fix-sum', 'write-sum']), onCheckStep: async () => ({ correct: true, awarded: 2, tries: 1 }),
      onComplete: async () => { if (fail) throw new Error('offline'); return { cleanRetry: false }; } });
    expect(text()).toContain(question(5));
    expect(next()).toBeNull();
    expect(why()).toBe(t.nextLocked);
    await pick('alpha'); await click(t.check);
    expect(why()).toBe(t.saveError);
    expect(next()).toBeNull();
    fail = false; await click(t.retrySave);
    expect(why()).toBe(t.finishOpen);
    expect(next()?.textContent).toBe(t.finishTask);
    // Tab order on a right challenge: the tray first, Finish last.
    expect(barButtons().at(-1)).toBe(t.finishTask);
    await click(t.finishTask);
    expect(find(element => element.getAttribute('data-done') === 'true')).not.toBeNull();
    expect(next()).toBeNull();
  });
  it('HKICO stage item 3 (the Owner 28 Oct #3): a right pick has Next in the green panel, and the last question Finish, as the bar', async () => {
    const trayNext = () => find(element => element.tagName === 'BUTTON' && (element.getAttribute('class') ?? '').split(' ').includes('py-tray-next'));
    // No layout in the fake DOM: a 1280px PC, and the tray finds its player (the side panel is from 1024).
    const proto = Object.getPrototypeOf(page.body) as { closest: (selector: string) => unknown; getAttribute(name: string): string | null }; const closest = proto.closest;
    const win = window as unknown as { innerWidth?: number };
    proto.closest = function (this: typeof proto, selector: string) {
      return selector === '.py-player' && this.getAttribute('class') === 'py-tray'
        ? { getBoundingClientRect: () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }), getAttribute: () => null, setAttribute: () => {}, removeAttribute: () => {}, querySelectorAll: () => [] } : null;
    };
    win.innerWidth = 1280;
    try {
    await mount({ initialCode: draft(['guess']), onCheckStep: async () => ({ correct: true, awarded: 1, tries: 1 }) });
    expect(trayNext()).toBeNull(); // nothing to move on to before a right answer
    await pick('alpha'); await click(t.check);
    expect(trayNext()?.textContent).toBe(t.trayNext);
    await act(async () => { await reactProps(trayNext()!).onClick?.({ preventDefault() {} }); await settle(); });
    expect(text()).toContain(question(3)); // the panel's Next is the bar's Next: no closing first
    await act(async () => root?.unmount()); root = null; resetDom();
    await mount({ initialCode: draft(['guess', 'learn1', 'fix-sum', 'write-sum']), onCheckStep: async () => ({ correct: true, awarded: 2, tries: 1 }), onComplete: async () => ({ cleanRetry: false }) });
    await pick('alpha'); await click(t.check);
    expect(trayNext()?.textContent).toBe(t.finishTask);
    expect(next()?.textContent).toBe(t.finishTask);
    } finally { proto.closest = closest; delete win.innerWidth; }
  });
  const tray = () => find(element => element.getAttribute('class') === 'py-tray')?.getAttribute('data-verdict');
  it('R1.1 step 1: the nav is there with its count and why Next waits (no locked Next, A4), and no Previous', async () => {
    await mount({ initialCode: JSON.stringify({ v: 1, answers: {} }) });
    expect(find(element => element.getAttribute('class') === 'py-tasknav')).not.toBeNull();
    expect(find(element => element.getAttribute('class') === 'py-tasknav-count')?.textContent).toBe(question(1));
    expect(next()).toBeNull();
    expect(why()).toBe(t.nextLocked);
    expect(button(t.prevTask)).toBeNull();
  });
  it('R1.1 P2 1: Answer again on a shown question clears the shown tray, so a new verdict is Not yet, then Right', async () => {
    const replies = [{ correct: false, awarded: 0, tries: 1 }, { correct: true, awarded: 0, tries: 2 }];
    await mount({ initialCode: JSON.stringify({ v: 1, answers: { guess: yes, learn1: { ...yes, awarded: 1, shown: true } } }), onCheckStep: async () => replies.shift()! });
    await back();
    expect(tray()).toBe('shown');
    await click(t.answerAgain);
    await pick('beta'); await click(t.check);
    expect(tray()).toBe('look');
    await click(t.tryAgain); await pick('alpha'); await click(t.check);
    expect(tray()).toBe('right');
  });
  it('O14 Show me how: three wrong tries, then the answer is marked, not picked; Next waits for the child to pick it and Check', async () => {
    const checks: string[] = []; let code = '';
    await mount({ initialCode: draft(['guess']), onRevealStep: async () => ({ awarded: 1, answer: ['alpha'] }), onProgress: value => { code = value.code; },
      onCheckStep: async (_step, answer) => { checks.push(answer); return { correct: answer === 'alpha', awarded: 0, tries: checks.length }; } });
    for (let round = 0; round < 3; round++) { if (round) await click(t.tryAgain); await pick('beta'); await click(t.check); }
    expect(next()).toBeNull();
    await click(t.showMe);
    // Marked with words, nothing picked, no verdict; Show me how is gone and Next waits with the line why.
    const marked = find(element => element.tagName === 'LI' && element.getAttribute('data-marked') === 'true');
    expect(marked?.textContent).toContain(t.shownTab); expect(marked?.textContent).toContain('alpha');
    const described = find(element => element.tagName === 'INPUT' && !!element.getAttribute('aria-describedby'));
    expect(find(element => element.getAttribute('id') === described?.getAttribute('aria-describedby'))?.textContent).toBe(t.shownTab);
    expect(find(element => element.tagName === 'INPUT' && reactProps(element).checked === true)).toBeNull();
    expect(tray()).toBeFalsy(); expect(button(t.showMe)).toBeNull();
    expect(find(element => element.getAttribute('class') === 'py-shown')?.textContent).toBe(`${t.pickMarked} · ${t.shownPoints.replace('{n}', '1')}`);
    expect(why()).toBe(t.pickMarked);
    expect(next()).toBeNull();
    // A reload keeps the step waiting: the mark, the line, no verdict, Next locked.
    const reload = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson, locale: 'en', initialCode: code }));
    expect(reload).toContain('data-marked="true"'); expect(reload).toContain(t.pickMarked); expect(reload).not.toContain('data-verdict=');
    // A wrong pick after the mark is Not yet, and Next still waits.
    await pick('beta'); await click(t.check);
    expect(tray()).toBe('look'); expect(next()).toBeNull(); expect(why()).toBe(t.pickMarked);
    // The marked answer, picked and checked: the neutral shown tray, Next opens, and the half points are not paid again.
    await click(t.tryAgain); await pick('alpha'); await click(t.check);
    expect(checks).toEqual(['beta', 'beta', 'beta', 'beta', 'alpha']);
    expect(tray()).toBe('shown');
    expect(find(element => element.getAttribute('class') === 'py-shown')).toBeNull();
    expect(why()).toBe(t.nextShown);
    expect(next()?.hasAttribute('aria-disabled')).toBe(false);
    expect(JSON.parse(code).answers.learn1).toMatchObject({ answer: 'alpha', correct: true, awarded: 1, shown: true });
  });
  it('R1.1 the challenge lock: a right challenge whose save did not finish waits on its save, then Finish opens', async () => {
    await mount({ initialCode: draft(lesson.steps.map(each => each.id), { at: 'final' }), onComplete: async () => ({ cleanRetry: false }) });
    expect(next()).toBeNull();
    expect(why()).toBe(t.savePending);
    await click(t.retrySave);
    expect(why()).toBe(t.finishOpen);
    expect(next()?.hasAttribute('aria-disabled')).toBe(false);
    expect(next()?.textContent).toBe(t.finishTask);
  });
  it('R1.1 the saving row: while the challenge saves, Next waits and says so', async () => {
    let done = (): void => undefined;
    await mount({ initialCode: draft(['guess', 'learn1', 'fix-sum', 'write-sum']), onCheckStep: async () => ({ correct: true, awarded: 2, tries: 1 }),
      onComplete: () => new Promise(resolve => { done = () => resolve({ cleanRetry: false }); }) });
    await pick('alpha');
    const check = button(t.check)!;
    await act(async () => { void reactProps(check).onClick?.({ preventDefault() {} }); await settle(); });
    expect(why()).toBe(t.saving);
    expect(next()).toBeNull();
    await act(async () => { done(); await settle(); });
    expect(why()).toBe(t.finishOpen);
    expect(next()?.textContent).toBe(t.finishTask);
  });
  // Every Tab stop under .py-bar, then under .py-step, in document order: no disabled control (a disabled fieldset's too),
  // nothing hidden or aria-hidden, and one stop per radio group.
  const tabStops = () => {
    const stops: string[] = [];
    const off = (each: PageElement) => !!reactProps(each).disabled || each.hasAttribute('disabled');
    const walk = (node: PageElement) => {
      for (const child of node.childNodes) {
        if (!('tagName' in child)) continue;
        const each = child as PageElement;
        if (each.hasAttribute('hidden') || each.getAttribute('aria-hidden') === 'true' || (each.tagName === 'FIELDSET' && off(each))) continue;
        const tab = each.getAttribute('tabindex');
        const focusable = tab !== null ? Number(tab) >= 0 : ['BUTTON', 'INPUT', 'SUMMARY', 'TEXTAREA', 'A'].includes(each.tagName);
        const name = each.tagName === 'INPUT' ? `${reactProps(each).type ?? 'input'}:${reactProps(each).name}` : each.getAttribute('aria-label') || each.textContent.trim();
        if (focusable && !off(each) && !(name.startsWith('radio:') && stops.includes('radio'))) stops.push(name.startsWith('radio:') ? 'radio' : name);
        walk(each);
      }
    };
    for (const name of ['py-bar', 'py-step']) { const area = find(element => (element.getAttribute('class') ?? '').split(' ').includes(name)); if (area) walk(area); }
    return stops;
  };
  it('R1.1 Tab order (rev 8, A4): the tray, the action row, an open Next, then the question; a solved or past card has no stops', async () => {
    await mount({ initialCode: draft(['guess']), onCheckStep: async () => ({ correct: false, awarded: 0, tries: 1 }) });
    await pick('beta'); await click(t.check);
    expect(tabStops()).toEqual([t.trayHide, t.tryAgain, 'radio']);
    await act(async () => root?.unmount()); root = null; resetDom();
    await mount({ initialCode: draft(['guess', 'learn1', 'fix-sum', 'write-sum']), onCheckStep: async () => ({ correct: true, awarded: 2, tries: 1 }), onComplete: async () => ({ cleanRetry: false }) });
    await pick('alpha'); await click(t.check);
    expect(tabStops()).toEqual([t.trayHide, t.finishTask, t.needHint, t.hint1, t.hint2]);
    await act(async () => root?.unmount()); root = null; resetDom();
    await mount({ initialCode: draft(['guess', 'learn1']) });
    await back();
    const past = tabStops();
    expect(past.slice(0, 3)).toEqual([t.trayHide, t.answerAgain, t.nextTask]);
    expect(past).not.toContain('radio');
  });
  it('R2 narrow: a code Check opens the stage pane, on the current question and on one looked back at', async () => {
    const pane = () => find(element => !!element.getAttribute('data-pane'))?.getAttribute('data-pane');
    await mount({ initialCode: draft(['guess', 'learn1']) });
    expect(text()).toContain('task fix-sum');
    await click(t.paneBlocks);
    expect(pane()).toBe('code');
    await click('right');
    expect(pane()).toBe('stage');
    await act(async () => root?.unmount()); root = null; resetDom();
    await mount({ initialCode: draft(['guess', 'learn1', 'fix-sum']) });
    await back();
    expect(text()).toContain('task fix-sum');
    await click(t.paneBlocks);
    expect(pane()).toBe('code');
    await click('right');
    expect(pane()).toBe('stage');
  });
  const pane = () => find(element => !!element.getAttribute('data-pane'))?.getAttribute('data-pane');
  const player = () => find(element => element.hasAttribute('data-blocks'))!;
  it('R2.1 (Relief 03:59 P3 6): a right challenge Check while Fix or Write is still open turns to the stage too', async () => {
    const steps = [...lesson.steps.slice(0, 4), code('final', 'challenge', 'write')];
    const all = Object.fromEntries(steps.map(each => [each.id, yes]));
    await mount({ lesson: { ...lesson, steps }, initialCode: JSON.stringify({ v: 1, answers: { guess: yes, learn1: yes }, at: 'final', prev: { finishedAt: 1, answers: all, code: {} } }) });
    expect(text()).toContain('task final');
    await click(t.paneBlocks);
    expect(pane()).toBe('code');
    await click('right');
    expect(pane()).toBe('stage');
  });
  it('R2.1 (Relief 03:59 P2 3): a Check that turns to the stage moves focus to the pressed Screen tab; focus elsewhere stays', async () => {
    await mount({ initialCode: draft(['guess', 'learn1']) });
    // The fake page cannot match selectors: the player answers the one it asks.
    player().querySelector = ((selector: string) => selector === '.py-panes [aria-pressed=true]'
      ? find(element => element.tagName === 'BUTTON' && element.getAttribute('aria-pressed') === 'true' && (element.parentNode as PageElement | null)?.getAttribute('class')?.includes('py-panes') === true) : null) as never;
    await click(t.paneBlocks);
    page.activeElement = button('right');
    await click('right');
    expect(pane()).toBe('stage');
    expect(page.activeElement?.textContent).toBe(t.tabScreen);
    await click(t.paneBlocks);
    page.activeElement = page.body;
    await click('right');
    expect(pane()).toBe('stage');
    expect(page.activeElement).toBe(page.body);
  });
  it('R2.1 (Relief 03:59 P2 1): a block lesson sets --py-fit from its top, again on a resize, and clears it on leaving', async () => {
    const seen: { fire: () => void; nodes: unknown[] }[] = []; const set: Record<string, string | null> = {};
    vi.stubGlobal('ResizeObserver', class { nodes: unknown[] = []; constructor(readonly fire: () => void) { seen.push(this); } observe(node: unknown) { this.nodes.push(node); } disconnect() {} });
    const view = window as unknown as { innerHeight: number; scrollY?: number }; const kept = view.innerHeight;
    try {
      await mount({ initialCode: draft(['guess', 'learn1']) });
      const box = player();
      Object.assign(box.style, { setProperty: (name: string, value: string) => { set[name] = value; }, removeProperty: (name: string) => { set[name] = null; } });
      box.getBoundingClientRect = () => ({ top: 303, bottom: 900, left: 0, right: 390, width: 390, height: 597 });
      view.innerHeight = 900; view.scrollY = 0;
      await act(async () => { seen.filter(each => each.nodes.includes(box)).forEach(each => each.fire()); });
      expect(set['--py-fit']).toBe('585px');
      await act(async () => root?.unmount()); root = null;
      expect(set['--py-fit']).toBeNull();
    } finally { view.innerHeight = kept; delete view.scrollY; vi.unstubAllGlobals(); }
  });
  it('A3 (30 Oct lesson plan): a Python lesson sets --py-fit too, so its steps fit the screen from 1024', async () => {
    const seen: { fire: () => void; nodes: unknown[] }[] = []; const set: Record<string, string | null> = {};
    vi.stubGlobal('ResizeObserver', class { nodes: unknown[] = []; constructor(readonly fire: () => void) { seen.push(this); } observe(node: unknown) { this.nodes.push(node); } disconnect() {} });
    const view = window as unknown as { innerHeight: number; scrollY?: number }; const kept = view.innerHeight;
    try {
      await mount({ lesson: { ...lesson, language: 'python', steps: [choice('guess', 'predict'), choice('learn1', 'learn')] } });
      const box = find(element => /\bpy-player\b/.test(element.getAttribute('class') ?? ''))!;
      expect(box.getAttribute('data-blocks')).toBeNull();
      Object.assign(box.style, { setProperty: (name: string, value: string) => { set[name] = value; }, removeProperty: (name: string) => { set[name] = null; } });
      box.getBoundingClientRect = () => ({ top: 303, bottom: 900, left: 0, right: 390, width: 390, height: 597 });
      view.innerHeight = 900; view.scrollY = 0;
      await act(async () => { seen.filter(each => each.nodes.includes(box)).forEach(each => each.fire()); });
      expect(set['--py-fit']).toBe('585px');
      await act(async () => root?.unmount()); root = null;
      expect(set['--py-fit']).toBeNull();
    } finally { view.innerHeight = kept; delete view.scrollY; vi.unstubAllGlobals(); }
  });
  it('A3 CSS: from 1024 a choice or Python step fits the screen, each side scrolls inside itself, the stage fills its side', () => {
    const css = readFileSync(new URL('./pysteps.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const fit = 'height:max(20rem,var(--py-fit,calc(100dvh - 16px)))';
    const a3 = css.slice(css.indexOf('/* A3 ('));
    const block = a3.slice(a3.indexOf('@media (min-width:1024px){'), a3.indexOf('\n}'));
    expect(block).toContain(`.py-player.trace-player:not([data-kind=code]):not([data-done]){${fit};grid-template-rows:auto auto minmax(0,1fr)}`);
    expect(block).toMatch(/:not\(\[data-done\]\) \.py-step\{[^}]*min-height:0;overflow-y:auto;overscroll-behavior:contain\}/);
    expect(block).toMatch(/:not\(\[data-done\]\) \.py-scene\{grid-row:3;position:relative;top:auto;align-self:stretch;height:auto;min-height:0\}/);
    expect(block).toContain(`.py-player.trace-player[data-kind=code]:not([data-blocks]){${fit};grid-template-rows:auto auto auto auto minmax(0,1fr)}`);
    expect(block).toMatch(/\[data-kind=code\]:not\(\[data-blocks\]\) \.py-task\{grid-row:3\/span 3;[^}]*overflow-y:auto/);
    expect(block).toMatch(/\[data-kind=code\]:not\(\[data-blocks\]\) \.py-top\{position:static;[^}]*max-height:none;min-height:0\}/);
    // the paper steps' own rows (pysteps-paper.css, loaded later) are outranked, not edited
    expect(readFileSync(new URL('./pysteps-paper.css', import.meta.url), 'utf8')).toContain('.py-player[data-paper][data-program]{grid-template-rows:auto auto auto 1fr}');
  });
  it('R2.1 (Relief 04:06 N3): Python keeps "Answer shown" on a shown question after Answer again', async () => {
    const steps = [choice('guess', 'predict'), choice('learn1', 'learn'), choice('learn2', 'learn')];
    await mount({ lesson: { ...lesson, language: 'python', steps }, initialCode: JSON.stringify({ v: 1, answers: { guess: yes, learn1: { ...yes, awarded: 1, shown: true } } }) });
    await back();
    expect(tray()).toBe('shown'); // O14: Python's checked shown answer uses the neutral shown tray too
    await click(t.answerAgain);
    expect(find(element => element.getAttribute('class') === 'py-shown')).not.toBeNull();
  });
  const pyShown = (learn1: object, extra: object = {}) => ({ lesson: { ...lesson, language: 'python' as const, steps: [choice('guess', 'predict'), choice('learn1', 'learn'), choice('learn2', 'learn')] },
    initialCode: JSON.stringify({ v: 1, at: 'learn2', answers: { guess: yes, learn1 }, ...extra }) });
  const trayText = () => find(element => element.getAttribute('class') === 'py-tray')?.textContent ?? '';
  const half = t.shownPoints.replace('{n}', '1');
  it('O14 review 3: Python Answer again on a shown question, then a right Check, shows no half points again', async () => {
    await mount({ ...pyShown({ ...yes, awarded: 1, shown: true }), onCheckStep: async () => ({ correct: true, awarded: 0, tries: 1 }) });
    await back();
    expect(tray()).toBe('shown'); expect(trayText()).toContain(half);
    await click(t.answerAgain); await pick('alpha'); await click(t.check);
    expect(tray()).toBe('shown'); expect(trayText()).toContain(t.shownLine); expect(trayText()).not.toContain(half);
  });
  it('O14 review 4: See my last round shows the last round\'s half points on its shown question, not this round\'s', async () => {
    await mount(pyShown({ ...yes, awarded: 0 }, { prev: { finishedAt: 1, answers: { guess: yes, learn1: { ...yes, awarded: 1, shown: true }, learn2: yes }, code: {} } }));
    await click(t.seePrev); await back();
    expect(tray()).toBe('shown'); expect(trayText()).toContain(half);
  });
});

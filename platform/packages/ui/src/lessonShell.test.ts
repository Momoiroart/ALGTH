import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { IslandBadge, keepsRoom, LessonStepper, LessonTopBar, LessonWorkspace, SaveState, SideTray, stepWindow, ZonePanel } from './lessonShell';
import type { LessonStep } from './lessonShell';

const css = readFileSync(new URL('./lesson-shell.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const source = readFileSync(new URL('./lessonShell.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const words = { done: 'done', now: 'you are here', next: 'not yet' };
const steps: LessonStep[] = [
  { id: 'read', label: 'Read the code', state: 'done' },
  { id: 'trace', label: 'Trace it', state: 'now' },
  { id: 'guess', label: 'Guess', state: 'next' },
  { id: 'check', label: 'Check', state: 'next' },
];

describe('LessonTopBar', () => {
  const html = renderToStaticMarkup(createElement(LessonTopBar, { label: 'Lesson', start: 'Back', steps: 'Steps', end: 'Saved' }));
  it('is a named group with start, steps and end in reading order', () => {
    expect(html).toBe('<div class="kit-topbar" role="group" aria-label="Lesson"><div class="kit-topbar-in"><div class="kit-topbar-start">Back</div><div class="kit-topbar-steps">Steps</div><div class="kit-topbar-end">Saved</div></div></div>');
  });
});

describe('IslandBadge', () => {
  it('names its island for the colour and hides the picture from a screen reader', () => {
    const html = renderToStaticMarkup(createElement(IslandBadge, { island: 'desert', icon: createElement('svg'), children: 'HKICO 2024 · Oasis Camp' }));
    expect(html).toBe('<span class="kit-island-badge" data-island="desert"><span class="kit-island-badge-icon" aria-hidden="true"><svg></svg></span><span class="kit-island-badge-label">HKICO 2024 · Oasis Camp</span></span>');
  });
});

describe('LessonStepper', () => {
  const html = renderToStaticMarkup(createElement(LessonStepper, { label: 'Steps in this lesson', steps, stateWords: words, counter: 'Step 2 of 4' }));
  it('is a named nav with an ordered list, one item per step', () => {
    expect(html.startsWith('<nav class="kit-stepper" aria-label="Steps in this lesson"')).toBe(true);
    expect(html.match(/<li class="kit-step"/g)).toHaveLength(4);
  });
  it('marks exactly one step as the current one, in words as well as colour', () => {
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).toContain('<li class="kit-step" data-state="now" style="--i:1"><span class="kit-step-node" aria-current="step"><span class="kit-step-dot" aria-hidden="true">2</span><span class="kit-step-label">Trace it</span><span class="kit-sr">you are here</span></span></li>');
  });
  it('shows a tick, not a number, on a done step', () => {
    const done = html.slice(html.indexOf('data-state="done"'), html.indexOf('Read the code'));
    expect(done).toContain('<svg'); expect(done).not.toMatch(/>1</);
  });
  it('has one counter line, and the bar fills half way through the current step', () => {
    expect(html.match(/kit-stepper-count/g)).toHaveLength(1);
    expect(html).toContain('<p class="kit-stepper-count">Step 2 of 4</p>');
    expect(html).toContain('--kit-progress:0.375');
  });
  it('puts a star and its word on a marked step only, the word in the tree for screen readers', () => {
    const marked = renderToStaticMarkup(createElement(LessonStepper, { label: 'Steps', steps: steps.map((s, i) => i === steps.length - 1 ? { ...s, mark: 'Hardest' } : s), stateWords: words, counter: 'Step 2 of 4' }));
    expect(marked.match(/data-star="true"/g)).toHaveLength(1);
    expect(marked).toContain('<span class="kit-step-mark-word">Hardest</span>');
    expect(html).not.toContain('kit-step-mark');
  });
  it('lets only done steps open again, as real buttons', () => {
    const live = renderToStaticMarkup(createElement(LessonStepper, { label: 'Steps', steps, stateWords: words, counter: 'Step 2 of 4', onSelect: () => undefined }));
    expect(live.match(/<button type="button" class="kit-step-node">/g)).toHaveLength(1);
  });
  it('also opens a step the learner already reached (open), but never the current one', () => {
    const reached = steps.map(step => ({ ...step, open: true }));
    const live = renderToStaticMarkup(createElement(LessonStepper, { label: 'Steps', steps: reached, stateWords: words, counter: 'Step 2 of 4', onSelect: () => undefined }));
    expect(live.match(/<button type="button" class="kit-step-node">/g)).toHaveLength(3);
    expect(live).toContain('<span class="kit-step-node" aria-current="step">');
  });
  it('fills the bar by done steps when no step is current', () => {
    const allDone = steps.map(step => ({ ...step, state: 'done' as const }));
    expect(renderToStaticMarkup(createElement(LessonStepper, { label: 'Steps', steps: allDone, stateWords: words, counter: 'Done' }))).toContain('--kit-progress:1.000');
  });
  it('up to 9 steps draws every one at first and only folds after it measures the top bar (D1)', () => {
    const nine = Array.from({ length: 9 }, (_, i): LessonStep => ({ id: `q${i}`, label: `Q${i + 1}`, state: i < 4 ? 'done' : i === 4 ? 'now' : 'next' }));
    const short = renderToStaticMarkup(createElement(LessonStepper, { label: 'Questions', steps: nine, stateWords: words, counter: 'Question 5 of 9' }));
    expect(short.match(/<li class="kit-step"/g)).toHaveLength(9);
    expect(short).not.toContain('data-window');
  });
  it('a long test (more than 9) never draws every dot, however wide the bar: it starts at the 7-place window (2560, 19 Nov)', () => {
    const many = Array.from({ length: 20 }, (_, i): LessonStep => ({ id: `q${i}`, label: `Q${i + 1}`, state: i < 11 ? 'done' : i === 11 ? 'now' : 'next' }));
    const long = renderToStaticMarkup(createElement(LessonStepper, { label: 'Questions', steps: many, stateWords: words, counter: 'Question 12 of 20' }));
    expect(long.match(/<li class="kit-step(?: kit-step-gap)?"/g)).toHaveLength(7);
    expect(long).toContain('data-window="part"');
    // The window around question 12: 1 … 11 12 13 … 20.
    expect(long.match(/<li class="kit-step kit-step-gap"/g)).toHaveLength(2);
    expect(long).toContain('aria-current="step"');
  });
});

describe('stepWindow (which steps a narrow top bar still shows)', () => {
  it('keeps every step when they all fit', () => {
    expect(stepWindow(4, 1, 7)).toEqual([0, 1, 2, 3]);
    expect(stepWindow(7, 3, 7)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
  it('keeps the first, the last and the current step, with a gap mark between', () => {
    expect(stepWindow(20, 11, 7)).toEqual([0, 'gap', 10, 11, 12, 'gap', 19]);
    expect(stepWindow(20, 11, 5)).toEqual([0, 'gap', 11, 'gap', 19]);
  });
  it('never puts a gap where only one step would hide, at either end', () => {
    expect(stepWindow(20, 0, 7)).toEqual([0, 1, 2, 3, 4, 'gap', 19]);
    expect(stepWindow(20, 19, 7)).toEqual([0, 'gap', 15, 16, 17, 18, 19]);
    expect(stepWindow(16, 2, 7)).toEqual([0, 1, 2, 3, 4, 'gap', 15]);
  });
  it('always shows the same number of places, so the bar does not jump as the learner moves', () => {
    for (let now = 0; now < 20; now++) {
      expect(stepWindow(20, now, 7)).toHaveLength(7);
      expect(stepWindow(20, now, 7)).toContain(now);
      expect(stepWindow(20, now, 5)).toHaveLength(5);
      expect(stepWindow(20, now, 5)).toContain(now);
    }
  });
});

describe('SaveState', () => {
  it('is a status line that a screen reader reads when it changes, with one hidden ring-and-tick mark', () => {
    expect(renderToStaticMarkup(createElement(SaveState, { status: 'saved', children: 'Saved' }))).toBe('<p class="kit-save" data-status="saved" role="status"><span class="kit-save-mark" aria-hidden="true"><svg viewBox="0 0 20 20" width="20" height="20" focusable="false"><circle class="kit-save-ring" cx="10" cy="10" r="8"></circle><path class="kit-save-tick" d="M6 10.5l2.75 2.75L14 8"></path></svg></span><span>Saved</span></p>');
  });
  it('spins an arc while saving, draws the tick once saved, and shows no tick when saving failed', () => {
    expect(css).toMatch(/\.kit-save\[data-status=saving\] \.kit-save-ring \{[^}]*animation: kit-save-spin/);
    expect(css).toMatch(/\.kit-save\[data-status=saved\] \.kit-save-tick \{[^}]*animation: kit-save-tick/);
    expect(css).toContain('.kit-save[data-status=saving] .kit-save-tick, .kit-save[data-status=error] .kit-save-tick { opacity: 0; }');
  });
});

describe('LessonWorkspace and ZonePanel', () => {
  const zone = (id: string, title: string) => createElement(ZonePanel, { id, title, meta: 'Live', footer: 'Run', children: `${title} body` });
  const html = renderToStaticMarkup(createElement(LessonWorkspace, { label: 'Lesson workspace', trace: zone('trace', 'Trace'), task: zone('task', 'Your task'), stage: zone('stage', 'Stage'), wideTrace: true }));
  it('keeps the phone reading order: trace, task, stage', () => {
    expect(html.indexOf('data-zone="trace"')).toBeLessThan(html.indexOf('data-zone="task"'));
    expect(html.indexOf('data-zone="task"')).toBeLessThan(html.indexOf('data-zone="stage"'));
  });
  it('is a named group and can widen the trace zone for block lessons', () => {
    expect(html.startsWith('<div class="kit-workspace" role="group" aria-label="Lesson workspace" data-wide-trace="">')).toBe(true);
    expect(renderToStaticMarkup(createElement(LessonWorkspace, { label: 'x', trace: 'a', task: 'b', stage: 'c' }))).not.toContain('data-wide-trace');
  });
  it('drops the trace zone on a step with no program, so task and stage share the room', () => {
    const none = renderToStaticMarkup(createElement(LessonWorkspace, { label: 'x', trace: null, task: 'b', stage: 'c', wideTrace: true }));
    expect(none).toContain('data-no-trace=""'); expect(none).not.toContain('data-zone="trace"'); expect(none).not.toContain('data-wide-trace');
    expect(css).toContain('.kit-workspace[data-no-trace] { grid-template-areas: "task" "stage"; }');
  });
  it('names each zone by its heading and keeps the zone buttons at its foot', () => {
    expect(html).toContain('<section class="kit-zone" aria-labelledby="task-title"><header class="kit-zone-head"><h2 class="kit-zone-title" id="task-title">Your task</h2><span class="kit-zone-meta">Live</span></header><div class="kit-zone-body">Your task body</div><div class="kit-zone-foot">Run</div></section>');
  });
});

describe('SideTray', () => {
  it('takes no space while closed', () => {
    expect(renderToStaticMarkup(createElement(SideTray, { title: 'Well done!', open: false }))).toBe('');
  });
  it('opens as a named aside with its action last', () => {
    const html = renderToStaticMarkup(createElement(SideTray, { title: 'Well done!', open: true, action: 'Next lesson' }, 'You finished.'));
    expect(html).toBe('<aside class="kit-tray" aria-label="Well done!"><p class="kit-tray-title">Well done!</p><div class="kit-tray-body">You finished.</div><div class="kit-tray-action">Next lesson</div></aside>');
  });
});

describe('the lesson shell sheet', () => {
  const rule = (selector: string) => { const at = css.indexOf(`\n${selector} {`); if (at < 0) throw new Error(`no rule ${selector}`); return css.slice(at, css.indexOf('}', at)); };
  it('uses tokens only: no raw colour and no gradient', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i); expect(css).not.toMatch(/rgba?\(|hsla?\(|gradient\(/);
  });
  it('keeps the top bar 56 px, and its inside and the zones fill the screen (Owner 14 Nov: "it not expanded as my screen")', () => {
    expect(rule('.kit-topbar')).toContain('height: 56px');
    expect(rule('.kit-topbar-in')).not.toContain('max-width'); expect(rule('.kit-workspace')).not.toContain('max-width');
    expect(rule('.kit-topbar-in')).toContain('padding: 0 16px'); expect(rule('.kit-workspace')).toContain('padding: 16px');
  });
  it('keeps the stage canvas in the 240-340 px band at every size (Relief 14 Nov P1 #3)', () => {
    const stage = readFileSync(new URL('./stage.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const base = stage.slice(stage.indexOf('\n.kit-stage-canvas {'), stage.indexOf('}', stage.indexOf('\n.kit-stage-canvas {')));
    expect(base).toContain('min-height: 240px; max-height: 340px');
    // No later rule lifts the cap or lowers the floor (the old desktop rule had flex: 1 and min-height 300, the posn sheet 200).
    expect(stage).not.toMatch(/\.kit-stage-canvas \{[^}]*(flex: 1;|max-height: none|min-height: (?!240px))/);
    const flow = readFileSync(new URL('../../../courses/posn/src/pysteps/lessonFlow.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(flow).not.toMatch(/kit-stage-canvas \{[^}]*(min|max)-height/);
  });
  it('keeps the 375 dock, goal strip and block editor compact and signposted (Relief 14 Nov P1 #9)', () => {
    // The dock status shares the main button's row instead of taking a row of its own (EN dock was 147 px).
    expect(css).toContain('.kit-zone-foot > .lf-dock .lf-dock-status { order: 1; flex: 1 1 0; min-width: 112px; text-wrap: balance; }');
    expect(css).not.toContain('flex: 1 1 160px');
    // Each goal part stands as its name over its box, so Enter, Should show and Got share one row.
    const flow = readFileSync(new URL('../../../courses/posn/src/pysteps/lessonFlow.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(flow).toMatch(/@media \(max-width: 640px\) \{\s*\.py-player\[data-flow\]\[data-flow\]\[data-flow\] \.lesson-flow \.pc-goal \{[^}]*\}\s*\.py-player\[data-flow\]\[data-flow\]\[data-flow\] \.lesson-flow \.pc-goal > span \{ display: flex; flex-direction: column;/);
    // Blocks past the editor's right edge fade the edge and show an arrow chip that takes no tap; tokens only.
    const blocks = readFileSync(new URL('../../../courses/posn/src/blocks/blocks.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(blocks).toMatch(/\.block-editor\[data-more-end\]::after\{[^}]*pointer-events:none\}/);
    expect(blocks).toMatch(/\.block-editor\[data-more-end\]>\.block-editor-more\{[^}]*width:32px;height:32px;[^}]*pointer-events:none\}/);
    const more = blocks.slice(blocks.indexOf('.block-editor[data-more-end]::after'), blocks.indexOf('}', blocks.indexOf('.block-editor[data-more-end]>.block-editor-more')));
    expect(more).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    const engine = readFileSync(new URL('../../../courses/posn/src/blocks/engine.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(engine).toContain("box.parentElement?.toggleAttribute('data-more-end', more)");
    expect(engine).toMatch(/<span className="block-editor-more" aria-hidden="true"><ChevronRight size=\{20\} strokeWidth=\{2\.25\}\/><\/span>/);
  });
  it('lets the 375 dock status keep its 2 lines beside a quiet worded button (P1 self-score 14 Nov, Guess EN)', () => {
    const phone = css.slice(css.indexOf('.kit-zone-foot > .lf-dock .lf-dock-status { order: 1;'));
    expect(phone.slice(0, phone.indexOf('\n}'))).toContain('.kit-zone-foot > .lf-dock:has(.lf-dock-status:not(:empty)) .lf-dock-side .lf-btn:not(:has(.lf-btn-icon)) { flex: 0 1 auto; }');
  });
  it('keeps whatever sits in a zone inside its scroll (the body is their containing block)', () => {
    expect(rule('.kit-zone-body')).toMatch(/position: relative;[^}]*overflow: auto/);
  });
  it('makes every step a 48 px learner target', () => {
    expect(rule('.kit-step-node')).toContain('min-width: 48px; min-height: 48px');
  });
  it('sets no text under 16 px and no line height under 1.5', () => {
    for (const [, size] of css.matchAll(/font-size:\s*(\d+)px/g)) expect(Number(size)).toBeGreaterThanOrEqual(16);
    for (const [, size] of css.matchAll(/font-size:\s*var\((--[\w-]+)\)/g)) expect(['--type-body', '--type-h2']).toContain(size);
    for (const [, height] of css.matchAll(/line-height:\s*([\d.]+)\s*;/g)) expect(Number(height)).toBeGreaterThanOrEqual(1.5);
  });
  it('draws the focus ring on a step that can be opened', () => {
    expect(rule('.kit-step-node:focus-visible')).toContain('outline: 3px solid var(--color-primary); outline-offset: var(--focus-offset)');
    expect(css).not.toMatch(/outline:\s*(none|0)/);
  });
  it('stands the zones side by side from 1280 px and in one column below 1024 px', () => {
    expect(css).toMatch(/@media \(min-width: 1280px\) \{\s*\.kit-workspace \{[^}]*grid-template-areas: "trace task stage"/);
    expect(rule('.kit-workspace')).toContain('grid-template-areas: "trace" "task" "stage"');
  });
  it('sizes each side-by-side zone to its content, up to the screen, so no zone stands empty (Relief 14 Nov P1 #5)', () => {
    const wide = css.slice(css.indexOf('@media (min-width: 1280px) {\n  .kit-workspace {') + 1);
    expect(wide).toMatch(/^[^@]*\.kit-workspace \{[^}]*align-items: start;/);
    expect(wide).toMatch(/^[^@]*\.kit-workspace-zone \{ max-height: 100%; \}/);
    expect(wide).toMatch(/^[^@]*\.kit-workspace-zone > \.kit-zone \{ flex: 0 1 auto; \}/);
    expect(css).not.toContain('.kit-workspace-zone > .kit-zone { flex: 1; }');
  });
  it('pins the action bar inside the lowest 120 px wherever the page scrolls (below 1280 px)', () => {
    expect(css).toMatch(/@media \(max-width: 1279px\) \{[^@]*\.kit-workspace-zone\[data-zone=task\] \.kit-zone-foot \{ position: fixed;[^}]*bottom: 0;[^}]*max-height: 120px/);
  });
  it('keeps exactly the action bar\'s measured height free under the last zone (Relief 14 Nov P1 #8 foot gap)', () => {
    expect(source).toContain(".kit-workspace-zone[data-zone=task] .kit-zone-foot");
    expect(source).toMatch(/setProperty\('--kit-dock-h', `\$\{Math\.ceil\(foot\.getBoundingClientRect\(\)\.height\)\}px`\)/);
    expect(source).toContain('new ResizeObserver(measure)'); expect(source).toContain("removeProperty('--kit-dock-h')");
    expect(css).toContain('.kit-workspace { padding-bottom: calc(var(--kit-dock-h, var(--kit-dock-room, 112px)) + 16px); }');
    expect(css).toContain('.kit-workspace { padding: 8px 8px calc(var(--kit-dock-h, var(--kit-dock-room, 112px)) + 8px); gap: 12px; }');
  });
  it('leaves Next lesson out of the bar below 1024 px, so no lock stands there without its word; the result tray carries it (Relief 14 Nov P1 #8)', () => {
    expect(css).toMatch(/@media \(max-width: 1023px\) \{\s*\.kit-topbar \.kit-next \{ display: none; \}/);
    // ... and the save ring keeps its size: the end of the bar never shrinks under its content there.
    expect(css).toMatch(/@media \(max-width: 1023px\) \{[^@]*\.kit-topbar-end \{ min-width: max-content; \}\s*\.kit-topbar-end > \* \{ flex: none; \}/);
    // No rule hides only the Next lesson word and keeps its lock.
    expect(css).not.toMatch(/\.kit-next[^{]*\.lf-btn-label/);
  });
  it('stops every moving part, by device and by app setting', () => {
    const calm = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    for (const part of ['.kit-step[data-state=now] .kit-step-dot', '.kit-step[data-state=now] .kit-step-dot::after', '.kit-step[data-state=now] .kit-step-node', '.kit-save-ring', '.kit-save-tick', '.kit-tray', '.kit-tray-action > *']) {
      expect(calm).toContain(part);
      expect(css).toContain(`:root[data-motion=calm] ${part}`);
    }
    expect(css).toMatch(/:root\[data-motion=calm\] \.kit-stepper-bar > span,\s*:root\[data-motion=calm\] \.kit-save-ring \{ transition: none; \}/);
  });
  it('changes colours over 150 ms in a straight line and fades the tray in when calm', () => {
    expect(css).toContain(':root[data-motion=calm] .kit-step + .kit-step::before { transition: background-color var(--duration-quick) linear');
    expect(css).toContain(':root[data-motion=calm] .kit-tray { animation: kit-calm-fade var(--duration-quick) linear both; }');
  });
  it('uses the 420 ms elastic stepper easing, a 1.12 pill stretch and a 60 ms stagger', () => {
    expect(rule('.kit-step[data-state=now] .kit-step-dot')).toContain('420ms cubic-bezier(.34, 1.56, .64, 1)');
    expect(rule('.kit-step[data-state=now] .kit-step-node')).toContain('kit-step-pill 420ms cubic-bezier(.34, 1.56, .64, 1)');
    expect(css).toContain('@keyframes kit-step-pill { from { transform: scaleX(1.12); }');
    expect(rule('.kit-step + .kit-step::before')).toContain('calc(var(--i, 0) * 60ms)');
  });
  it('shows names from 1024 px, numbers only from 768 to 1023 px, and the counter below 768 px', () => {
    expect(css).toMatch(/@media \(min-width: 768px\) and \(max-width: 1023px\) \{ \.kit-step-label \{ position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset\(50%\);/);
    expect(css).not.toMatch(/\.kit-step-label \{ display: none/);
  });
  it('shows the lesson bar\'s steps as numbered dots, the current one with its name, the star on the hardest dot', () => {
    expect(css).toMatch(/\.kit-topbar-steps \.kit-step:not\(\[data-state=now\]\) \.kit-step-label,\s*\.kit-topbar-steps \.kit-step-mark-word \{ position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset\(50%\);/);
    expect(rule('.kit-topbar-steps .kit-step-mark')).toContain('position: absolute');
    expect(css).toMatch(/@media \(max-width: 767px\) \{\s*\.kit-stepper-list \{ display: none; \}\s*\.kit-stepper-count, \.kit-stepper-bar \{ display: block; \}/);
  });
  it('keeps the current step\'s name in a tight lesson bar (Relief 14 Nov P1 #7: 1366 Guess showed "1" only)', () => {
    // (0,4,0), after the narrow rules that fold every name (0,1,0) and the old 480 px rule, which is gone.
    expect(css).toContain('.kit-topbar-steps .kit-step[data-state=now] .kit-step-label { position: static; width: auto; height: auto; min-width: 0; clip-path: none; }');
    expect(css.indexOf('.kit-topbar-steps .kit-step[data-state=now] .kit-step-label {')).toBeGreaterThan(css.indexOf('@container kit-steps (max-width: 600px) { .kit-step-label'));
    expect(css).not.toMatch(/@container kit-steps \(max-width: 480px\) \{ \.kit-topbar-steps \.kit-step-label/);
    // Room for it: shorter joining lines, and the Saved word folds to its tick from 1024 to 1365 px.
    expect(css).toContain('@container kit-steps (max-width: 480px) { .kit-topbar-steps .kit-step + .kit-step::before { width: 8px; margin: 0 2px; } }');
    expect(css).toMatch(/@media \(min-width: 1024px\) and \(max-width: 1365px\) \{\s*\.kit-topbar \.kit-save > span:last-child \{ position: absolute;/);
  });
  it('never lets a long stepper draw over the rest of the top bar (Relief 18 Nov D1: 16/20-question test)', () => {
    // The middle cell clips what it cannot hold and lets its child shrink; the stepper folds to 7, then 5 places, then the counter.
    expect(css).toContain('\n.kit-topbar-steps { overflow-x: clip; overflow-clip-margin: 8px; }');
    expect(css).toContain('\n.kit-topbar-steps > * { min-width: 0; }');
    expect(css).toMatch(/@media \(min-width: 768px\) \{\s*\.kit-stepper\[data-window=part\] \.kit-stepper-count \{ display: block; position: absolute;[^}]*clip-path: inset\(50%\)/);
    expect(css).toContain('.kit-stepper[data-window=count] .kit-stepper-list { display: none; }');
    expect(css).toContain('.kit-stepper[data-window=count] .kit-stepper-count, .kit-stepper[data-window=count] .kit-stepper-bar { display: block; }');
    expect(source).toContain('const over = list.scrollWidth - room.clientWidth;');
    expect(source).toContain('if (over > 1 && deeper) setFold({ key, level: fit + 1 });');
    expect(source).toContain('className="kit-step kit-step-gap" aria-hidden="true"');
  });
  it('measures again once the web fonts are in, and never cuts the first step (Relief 19 Nov 12:17 item 7, 1440 TH)', () => {
    expect(source).toContain('const key = `${steps.length}:${now}:${width}:${fonts}`;');
    expect(source).toContain("faces.addEventListener('loadingdone', again);");
    expect(source).toContain('void faces.ready?.then(again);');
    expect(css).toContain('\n.kit-topbar-steps { justify-content: safe center; }');
  });
  it('slides the tray in over 340 ms and lights the Next lesson button once', () => {
    expect(rule('.kit-tray')).toContain('animation: kit-tray-in 340ms var(--ease-out) both');
    expect(rule('.kit-tray-action > *')).toContain('kit-tray-unlock var(--duration-celebrate) var(--ease-out) 340ms 1 both');
  });
  it('holds no copy of its own: every word is a prop', () => {
    expect(source.replace(/\/\/.*|\/\*\*[\s\S]*?\*\//g, '')).not.toMatch(/>[^<>{}\n]*[A-Za-z฀-๿]{3,}[^<>{}\n]*</);
  });
});

describe('keepsRoom (the "More below" room under a zone body)', () => {
  it('adds the room only while the body scrolls without it', () => {
    expect(keepsRoom({ scrollHeight: 500, clientHeight: 300, room: 0, bare: 300 })).toBe(true);
    expect(keepsRoom({ scrollHeight: 300, clientHeight: 300, room: 0, bare: 300 })).toBe(false);
  });
  it('keeps the room when the room itself shrank the body (P2 1366 TH: 297/323 px flicker)', () => {
    // Without room the foot body was 120 px for 150 px of content; the room (72) grows the foot to 146 px, so measured
    // against its own new height the content (222 - 72 = 150) would fit and the room would drop, every frame.
    expect(keepsRoom({ scrollHeight: 222, clientHeight: 146, room: 72, bare: 120 })).toBe(true);
  });
  it('drops the room when the content fits the bare body, or the body no longer scrolls at all', () => {
    expect(keepsRoom({ scrollHeight: 182, clientHeight: 120, room: 72, bare: 120 })).toBe(false);
    expect(keepsRoom({ scrollHeight: 400, clientHeight: 400, room: 72, bare: 120 })).toBe(false);
  });
});

// Relief C2 gate 21 Nov #3: at 768x1024 EN Back's words wrapped the dock to three rows and pushed Check my code off screen.
describe('the lesson dock on a tablet (641-1279)', () => {
  it('shows Back as its arrow only (name kept for screen readers), as on a phone and a short laptop', () => {
    const tablet = css.slice(css.indexOf('@media (min-width: 641px) and (max-width: 1279px) {'));
    const block = tablet.slice(0, tablet.indexOf('\n}'));
    expect(block).toContain('.kit-zone-foot > .lf-dock .lf-dock-side .lf-btn:has(.lf-btn-icon) { flex: none; min-width: 48px; padding-inline: 12px; }');
    expect(block).toContain('.lf-btn:has(.lf-btn-icon) .lf-btn-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%);');
  });
});

// Relief C2 gate 21 Nov #6: at 1024x768 the code zone's "More below" pill sat half under the fixed dock.
describe('the code zone on a short tablet or small laptop', () => {
  it('caps the code body at 50dvh from 641 to 1279 px wide when the screen is 820 px tall or less', () => {
    expect(css).toContain('@media (min-width: 641px) and (max-width: 1279px) and (max-height: 820px) {\n  .kit-workspace-zone[data-zone=trace] .kit-zone-body { max-height: min(50dvh, 520px); }\n}');
  });
});

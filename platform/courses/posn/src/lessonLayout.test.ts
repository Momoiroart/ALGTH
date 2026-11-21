import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_LESSON_LAYOUT, LESSON_LAYOUT_KEY, readLessonLayout } from './lessonLayout.ts';

const memory = () => { const kept = new Map<string, string>(); return { kept, getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => { kept.set(key, value); }, removeItem: (key: string) => { kept.delete(key); } }; };

describe('the lesson layout switch (the Owner 30 Oct 20:42)', () => {
  it('defaults to REWORK (the Owner 31 Oct 06:42)', () => {
    expect(DEFAULT_LESSON_LAYOUT).toBe('rework');
    expect(readLessonLayout('', memory())).toBe('rework');
    expect(readLessonLayout('', null)).toBe('rework');
  });
  it('takes ?layout= and keeps it for the tab; an empty or unknown value forgets it, ?layout=revise is the fallback', () => {
    const store = memory();
    expect(readLessonLayout('?layout=revise', store)).toBe('revise');
    expect(store.kept.get(LESSON_LAYOUT_KEY)).toBe('revise');
    expect(readLessonLayout('?lesson=2', store)).toBe('revise');
    expect(readLessonLayout('?layout=rework', store)).toBe('rework');
    expect(readLessonLayout('', store)).toBe('rework');
    readLessonLayout('?layout=revise', store);
    expect(readLessonLayout('?layout=', store)).toBe('rework');
    expect(store.kept.has(LESSON_LAYOUT_KEY)).toBe(false);
    readLessonLayout('?layout=revise', store);
    expect(readLessonLayout('?layout=other', store)).toBe('rework');
    expect(readLessonLayout('', store)).toBe('rework');
  });
  it('a blocked storage still answers', () => {
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } };
    expect(readLessonLayout('?layout=revise', blocked)).toBe('revise');
    expect(readLessonLayout('', blocked)).toBe('rework');
  });
  it('REWORK never lets a focus scroll a block lesson\'s one-screen player, so the band stays at the top (Relief 31 Oct 02:37)', () => {
    const player = readFileSync(new URL('./PyStepsPlayer.tsx', import.meta.url), 'utf8');
    expect(player).toContain("const back = () => { if (player.scrollTop && getComputedStyle(player).overflowY === 'hidden') player.scrollTop = 0; };");
    expect(player).toContain("if (!rework || !blocks || !player) return;");
    const css = readFileSync(new URL('./lesson-rework.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.py-player\[data-blocks\]:not\(\[data-done\]\):not\(#rw\)\{[^}]*overflow:hidden/);
  });
  it('REWORK\'s result is a drawer over the right side, top bar to foot, with a grip on its edge and a tab when folded (the Owner 31 Oct 14:30)', () => {
    const css = readFileSync(new URL('./lesson-rework.css', import.meta.url), 'utf8');
    const drawer = '.py-player[data-kind]:not([data-done]) .py-tray[data-drawer]';
    expect(css).toContain(`${drawer}:not([data-folded]):not(#rw):not(#rw){top:var(--tray-top);right:0;bottom:calc(100dvh - var(--tray-foot,100dvh));`);
    expect(css).toMatch(/\.py-tray\[data-drawer\]:not\(\[data-folded\]\):not\(#rw\):not\(#rw\)\{[^}]*width:var\(--rw-drawer\);[^}]*border-left:4px solid var\(--rw-tone\)/);
    expect(css).toMatch(/\.py-tray\[data-drawer\]:not\(\[data-folded\]\) \.py-tray-toggle:not\(#rw\):not\(#rw\)\{position:absolute;top:24px;right:auto;left:-48px;[^}]*width:44px;height:72px/);
    expect(css).toContain(`${drawer}[data-folded]:not(#rw):not(#rw){top:calc(var(--tray-top) + 24px);right:0;bottom:auto;width:auto}`);
    // Its word shows on the folded tab at every width (the older tab hid it under 1440).
    expect(css).toContain(`${drawer}[data-folded] .py-tray-toggle>span:not(.py-tray-sr):not(#rw):not(#rw){position:static;width:auto;height:auto;margin:0;overflow:visible;clip-path:none;`);
  });
  it('REWORK\'s drawer waits past the screen\'s edge, its grip still showing, while a Scratch stage acts, and its friend cheers after (the Owner 31 Oct 14:30)', () => {
    const css = readFileSync(new URL('./lesson-rework.css', import.meta.url), 'utf8');
    const acting = '.py-player[data-kind]:not([data-done]):has(figure.stage3d[data-acting]) .py-tray[data-drawer]';
    // translateX(100%) leaves the grip (left:-48px) on the screen; no visibility or display change, so it keeps its click.
    expect(css).toContain(`${acting}:not([data-folded]):not(#rw):not(#rw){transform:translateX(100%);animation:none}`);
    expect(css).toContain(`${acting} .py-verdict-friend:not(#rw):not(#rw){animation:none}`);
    // Blockly's toolbox (z 70 in its own sheet) is held inside the editor, under the drawer (45) and its grip.
    expect(css).toContain('.py-player[data-blocks] .block-editor-space>.injectionDiv:not(#rw){isolation:isolate}');
    const stage = readFileSync(new URL('./blocks/Stage3D.tsx', import.meta.url), 'utf8');
    expect(stage).toContain('className="sprite-stage stage3d"');
    expect(stage).toContain('data-acting=');
  });
  it('each layout sheet is scoped to its own html[data-lesson-layout] and loads after the base sheets', () => {
    for (const name of ['revise', 'rework']) {
      const css = readFileSync(new URL(`./lesson-${name}.css`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      const selectors = [...css.replace(/@media[^{]*\{/g, '').matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap(rule => rule[1]!.split(',').map(each => each.trim()).filter(Boolean));
      for (const selector of selectors) expect(selector.startsWith(`html[data-lesson-layout=${name}]`), selector).toBe(true);
    }
    const player = readFileSync(new URL('./PyStepsPlayer.tsx', import.meta.url), 'utf8');
    expect(player.indexOf("import './lesson-revise.css';")).toBeGreaterThan(player.indexOf("import './pysteps-paper.css';"));
    expect(player.indexOf("import './lesson-rework.css';")).toBeGreaterThan(player.indexOf("import './pysteps-paper.css';"));
    expect(player).toContain('data-layout={layout}');
  });
  it('REVISE gives a Thai task card\'s Done when its own line from 1024, so it never gets a 36 px column (Relief 31 Oct 02:22)', () => {
    const css = readFileSync(new URL('./lesson-revise.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const thai = [...css.matchAll(/@media \(min-width:1024px\)\{\s*([^{}]+)\{([^{}]*)\}\s*\}/g)].find(rule => rule[1]!.trim() === 'html[data-lesson-layout=revise][lang=th] .py-player[data-layout] .py-task-card');
    expect(thai?.[2]).toContain('"done done done done done" "chip . why look more"');
  });
  it('REVISE never clips the bar, so the side tray (a fixed child of the bar) is seen and its Next takes the click (Relief 31 Oct 00:14)', () => {
    const css = readFileSync(new URL('./lesson-revise.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [...css.replace(/@media[^{]*\{/g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(rule => ({ selector: rule[1]!.trim(), body: rule[2]! }));
    // Only the screen-reader hiders (inset(50%)) clip; nothing that holds the bar or the tray does.
    for (const rule of rules.filter(each => /clip-path|filter:|transform|contain:/.test(each.body))) expect(rule.body, rule.selector).toContain('clip-path:inset(50%)');
    const bar = rules.find(each => /\.py-bar$/.test(each.selector) && each.body.includes('border-image'));
    expect(bar?.body).toContain('fill 0/0/0 100vmax');
    expect(rules.some(each => each.selector.endsWith('.py-scene>.py-say') && each.body.includes('pointer-events:none'))).toBe(true);
  });
  it('REWORK motion is its own sheet: short, rw- keyframes, never on the bar or what holds it, instant when calm (Relief 31 Oct 07:02)', () => {
    const player = readFileSync(new URL('./PyStepsPlayer.tsx', import.meta.url), 'utf8');
    expect(player.indexOf("import './lesson-rework-motion.css';")).toBeGreaterThan(player.indexOf("import './lesson-rework.css';"));
    const css = readFileSync(new URL('./lesson-rework-motion.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const frames = [...css.matchAll(/@keyframes ([\w-]+)/g)].map(each => each[1]!);
    expect(frames.length).toBeGreaterThan(0);
    for (const name of frames) expect(name.startsWith('rw-'), name).toBe(true);
    const rules = [...css.replace(/@keyframes [\w-]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/@media[^{]*\{/g, '')
      .matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(rule => ({ selector: rule[1]!.trim(), body: rule[2]! }));
    for (const { selector, body } of rules) {
      expect(selector.startsWith('html[data-lesson-layout=rework]'), selector).toBe(true);
      // The side tray is a fixed child of the bar: a transform on the bar or the player would move its box.
      expect(/\.py-(?:bar|player|step)$/.test(selector), selector).toBe(false);
      for (const ms of body.matchAll(/(\d+)ms/g)) expect(Number(ms[1]), selector).toBeLessThanOrEqual(300);
      // Only the welcome toast's fade runs in every mode (calm and Lite hide it at once); every other motion is held back.
      if (!selector.includes('.py-past[data-welcome]')) expect(selector, selector).toContain(':not([data-motion=calm]):not([data-lite])');
    }
    // The moves sit in a no-preference block: a reduced-motion user gets none of them.
    expect(css.trimStart().startsWith('@media (prefers-reduced-motion:no-preference){')).toBe(true);
  });
  it('REWORK shows a block code step\'s field: the step fills its row, nothing on the way shrinks it to 0, the card runs across (Relief 31 Oct 08:36 must 1)', () => {
    const css = readFileSync(new URL('./lesson-rework.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [...css.replace(/@media[^{]*\{/g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(rule => ({ selector: rule[1]!.trim(), body: rule[2]! }));
    expect(rules.some(each => each.selector.endsWith('.py-player[data-blocks]:not([data-done]) .py-step:not(#rw)') && each.body.includes('grid-area:work;align-self:stretch'))).toBe(true);
    for (const part of ['.py-task', '.pc-task-body', '.pc-task-body>.pc-editor']) {
      const field = rules.filter(each => each.selector.endsWith(` ${part}:not(#rw)`) && /\[data-kind=code\]/.test(each.selector));
      expect(field.length, part).toBeGreaterThan(0);
      for (const rule of field) expect(rule.body, rule.selector).not.toMatch(/min-height:0(?![.\d])/);
    }
    // The heading-only step row and its padding never count the code rail (it is not drawn), so no empty row sits over the field.
    for (const rule of rules.filter(each => each.selector.includes('.py-top:') && each.selector.includes(':has(>:not(.py-heading)'))) expect(rule.selector).toContain(':not(.pc-rail)');
    const code = rules.filter(each => each.selector.endsWith('[data-kind=code]:not([data-done]):not(#rw)') && each.body.includes('grid-template-areas'));
    expect(code.length).toBeGreaterThan(0);
    for (const rule of code) expect(rule.body, rule.selector).toContain('"card card"');
    const player = readFileSync(new URL('./PyStepsPlayer.tsx', import.meta.url), 'utf8');
    expect(player).toContain('const cardIntro = cardOwn && isCode;');
    expect(player).toContain('{!railTask && !cardIntro && introAgain}');
  });
  it('REWORK gives a Python pick or typed step the card over the work and Check under it, phones a short card (Relief 31 Oct 09:04 must 4, 5)', () => {
    const css = readFileSync(new URL('./lesson-rework.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [...css.replace(/@media[^{]*\{/g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(rule => ({ selector: rule[1]!.trim(), body: rule[2]! }));
    const python = '.py-player:not([data-blocks]):not([data-kind=code]):not([data-done])';
    expect(rules.some(each => each.selector.endsWith(`${python}:not(#rw)`) && each.body.includes('"card card"') && each.body.includes('"acts scene"'))).toBe(true);
    expect(rules.some(each => each.selector.endsWith(`${python}>.py-bar:not(#rw)`) && each.body.includes('grid-area:acts'))).toBe(true);
    // The phone card: every lesson's, over each lesson's own card rules, at most 150 px.
    expect(rules.some(each => each.selector.endsWith('.py-player:not([data-done])>.lesson-card:not(#rw):not(#rw)') && each.body.includes('max-height:150px'))).toBe(true);
    const player = readFileSync(new URL('./PyStepsPlayer.tsx', import.meta.url), 'utf8');
    expect(player).toContain('const cardSplit = cardOwn || (rework && !isCode);');
    // A ringed target comes into view clear of the phone's sticky foot, never past its own top.
    const band = readFileSync(new URL('./components/LessonBand.tsx', import.meta.url), 'utf8');
    expect(band).toContain('Math.min(box.top - 16, box.bottom - (window.innerHeight - RING_FOOT_PX))');
    // Round 2 (Relief 31 Oct 09:48): the move never lifts the task card off the top of the screen.
    expect(band).toContain("const card = rootRef.current?.closest('.lesson-card')?.getBoundingClientRect();");
    expect(band).toContain('if (card && by > 0) by = Math.min(by, Math.max(0, card.top - 8));');
  });
  it('REWORK Python keeps one bar row and one hint place, and a Check never scrolls the page (Relief 31 Oct 01:58)', () => {
    const player = readFileSync(new URL('./PyStepsPlayer.tsx', import.meta.url), 'utf8');
    // The band Hint is a block lesson's alone: the Python nav has no cell for it (it fell to a 124 px second row).
    expect(player).toContain('{rework && blocks && !isCode && !past && !stuck && step.hint && !hintInPanel && <BandHint');
    expect(player).toContain('{!(rework && blocks) && !isCode && !past && !stuck && step.hint && !hintInPanel && <details className="py-step-hint">');
    // The verdict takes focus without moving the document, as CodeTask's does.
    expect(player).toContain('verdictRef.current?.focus({ preventScroll: true }); }, [verdict, first]);');
  });
  it('keeps the task words in view: the dock repeats them while they sit under "More below" (P1 self-score 14 Nov, 1440 Guess)', () => {
    const player = readFileSync(new URL('./PyStepsPlayer.tsx', import.meta.url), 'utf8');
    // The task itself is measured, not its card: at 1440 the card's label showed while the task sat under the button.
    expect(player).toContain('const task = brief.querySelector<HTMLElement>(`[id="${id}-prompt"]`) ?? brief;');
    expect(player).toContain('if (more && !more.hidden) bottom = Math.min(bottom, more.getBoundingClientRect().top);');
    expect(player).toContain('setBriefAway(bottom - top < Math.min(box.height, 96) - 2);');
    expect(player).toContain("cue?.observe(scroller!, { attributes: true, attributeFilter: ['data-more'] });");
  });
});

describe('block lessons balance their zones from 1280 (Relief 20 Nov 02:11 item 2)', () => {
  const css = readFileSync(new URL('./pysteps/lessonFlow.css', import.meta.url), 'utf8');
  const player = readFileSync(new URL('./PyStepsPlayer.tsx', import.meta.url), 'utf8');
  it('the camp board card reads under the blocks, and the 4-part task card is dropped (rule 18, 20 Nov)', () => {
    expect(player).toContain("const sideIsland = !!cardIsland && !!blocks && !!step && step.ask.kind !== 'code' && !fullTest;");
    // Owner 20 Nov (rule 18): TaskParts dropped; lesson content + hint only
    expect(player).not.toContain('<TaskParts');
    expect(css).toContain('@media (max-width:1279px){.lf-island-side{display:none}}');
    expect(css).toContain('@media (min-width:1280px){.lf-answer .hkico-island[data-side]{display:none}}');
  });
});

// Relief C2 gate 21 Nov #4: the dock's task line read 'Make the sprite say 50. Now i…' at 375/390. On a phone it is left
// out (it is a visual repeat, aria-hidden; the task card keeps the task) instead of being cut.
describe('the dock task line on a phone', () => {
  const css = readFileSync(new URL('./pysteps/lessonFlow.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  it('is hidden at 640 px and below, never clamped to a cut line there', () => {
    expect(css).toMatch(/@media \(max-width: 640px\) \{\n  \.lf-dock-status:has\(> \.lf-dock-task\) \{ display: none; \}\n\}/);
  });
});

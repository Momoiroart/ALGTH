import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_LESSON_LAYOUT, LESSON_LAYOUT_KEY, readLessonLayout } from './lessonLayout.ts';

const memory = () => { const kept = new Map<string, string>(); return { kept, getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => { kept.set(key, value); }, removeItem: (key: string) => { kept.delete(key); } }; };

describe('the lesson layout switch (the Owner 30 Oct 20:42)', () => {
  it('defaults to REVISE', () => {
    expect(DEFAULT_LESSON_LAYOUT).toBe('revise');
    expect(readLessonLayout('', memory())).toBe('revise');
    expect(readLessonLayout('', null)).toBe('revise');
  });
  it('takes ?layout= and keeps it for the tab; an empty or unknown value forgets it', () => {
    const store = memory();
    expect(readLessonLayout('?layout=rework', store)).toBe('rework');
    expect(store.kept.get(LESSON_LAYOUT_KEY)).toBe('rework');
    expect(readLessonLayout('?lesson=2', store)).toBe('rework');
    expect(readLessonLayout('?layout=revise', store)).toBe('revise');
    expect(readLessonLayout('', store)).toBe('revise');
    readLessonLayout('?layout=rework', store);
    expect(readLessonLayout('?layout=', store)).toBe('revise');
    expect(store.kept.has(LESSON_LAYOUT_KEY)).toBe(false);
    readLessonLayout('?layout=rework', store);
    expect(readLessonLayout('?layout=other', store)).toBe('revise');
    expect(readLessonLayout('', store)).toBe('revise');
  });
  it('a blocked storage still answers', () => {
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } };
    expect(readLessonLayout('?layout=rework', blocked)).toBe('rework');
    expect(readLessonLayout('', blocked)).toBe('revise');
  });
  it('REWORK never lets a focus scroll a block lesson\'s one-screen player, so the band stays at the top (Relief 31 Oct 02:37)', () => {
    const player = readFileSync(new URL('./PyStepsPlayer.tsx', import.meta.url), 'utf8');
    expect(player).toContain("const back = () => { if (player.scrollTop && getComputedStyle(player).overflowY === 'hidden') player.scrollTop = 0; };");
    expect(player).toContain("if (!rework || !blocks || !player) return;");
    const css = readFileSync(new URL('./lesson-rework.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.py-player\[data-blocks\]:not\(\[data-done\]\):not\(#rw\)\{[^}]*overflow:hidden/);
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
  it('REWORK Python keeps one bar row and one hint place, and a Check never scrolls the page (Relief 31 Oct 01:58)', () => {
    const player = readFileSync(new URL('./PyStepsPlayer.tsx', import.meta.url), 'utf8');
    // The band Hint is a block lesson's alone: the Python nav has no cell for it (it fell to a 124 px second row).
    expect(player).toContain('{rework && blocks && !isCode && !past && !stuck && step.hint && !hintInPanel && <BandHint');
    expect(player).toContain('{!(rework && blocks) && !isCode && !past && !stuck && step.hint && !hintInPanel && <details className="py-step-hint">');
    // The verdict takes focus without moving the document, as CodeTask's does.
    expect(player).toContain('verdictRef.current?.focus({ preventScroll: true }); }, [verdict, first]);');
  });
});

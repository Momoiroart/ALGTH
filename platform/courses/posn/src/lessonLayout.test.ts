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
});

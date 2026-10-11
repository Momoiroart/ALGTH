// The Luau world meets the shared 3D rules (student-side motion plan §3, Luau 1).
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { lessons } from './lessons';
import { LessonPlayground } from './LessonPlayground';
import { playgroundCopy } from './copy';

vi.mock('./components/CodeEditor', () => ({ CodeEditor: () => null }));

const source = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');

describe('the Luau world on the shared stage rules', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('draws through the shared loop: its tier ceiling and sharpness cap, no frame loop of its own', () => {
    const world = source('./components/World.tsx');
    expect(world).toContain("import { antialiasFor, createRenderLoop, pageQuality } from '@algorithmics/stage3d';");
    expect(world).toContain('antialias: antialiasFor()');
    expect(world).toContain('createRenderLoop({');
    expect(world).not.toMatch(/requestAnimationFrame|setPixelRatio|new ResizeObserver/);
    // Shadows only on High and Medium; the idle life stops under reduced motion.
    expect(world).toContain("const shadows = loop.tier === 'high' || loop.tier === 'medium';");
    expect(world).toContain('loop.idle(motion.matches ? null :');
  });
  it('three.js loads only with the world: the player imports it lazily', () => {
    const playground = source('./LessonPlayground.tsx');
    expect(playground).not.toMatch(/^import \{ World \}/m);
    expect(playground).toContain("lazy(() => import('./components/World')");
    expect(source('./components/World.tsx')).toMatch(/^import \* as THREE from 'three';/m);
    for (const file of ['./LessonPlayground.tsx', './index.ts', './lib/replay.ts', './lib/adapt.ts']) expect(source(file), file).not.toMatch(/from 'three'/);
  });
  it('a page that measured Lite earlier gets the poster too, with no three.js (Relief 14:37 P1)', async () => {
    const { pageQuality } = await import('@algorithmics/stage3d');
    const before = pageQuality.tier;
    pageQuality.tier = 'lite';
    try { expect(renderToStaticMarkup(createElement(LessonPlayground, { lesson: lessons[0]!, locale: 'en' }))).toContain('world-poster'); }
    finally { pageQuality.tier = before; }
  });
  it('Lite shows the poster card and its words in both languages, never the world', () => {
    vi.stubGlobal('document', { documentElement: { hasAttribute: (name: string) => name === 'data-lite' } });
    for (const locale of ['en', 'th'] as const) {
      const html = renderToStaticMarkup(createElement(LessonPlayground, { lesson: lessons[0]!, locale }));
      expect(html).toContain(`<div class="world-shell world-poster"><p>${playgroundCopy[locale].worldLite}</p></div>`);
      // The property list stays the source of truth.
      expect(html).toContain('class="luau-inspector"');
    }
  });
  it('a full device gets the world (its place held while it loads), no poster', () => {
    const html = renderToStaticMarkup(createElement(LessonPlayground, { lesson: lessons[0]!, locale: 'en' }));
    expect(html).not.toContain('world-poster');
    expect(html).toContain('<div class="world-shell"></div>');
  });
});

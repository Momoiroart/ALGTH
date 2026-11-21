// G2 fix round 2 (Relief 15:09): every code block zooms (plan), and the HKICO Blockly block picture had no Zoom. The block
// picture takes the kit's separate Zoom button (ZoomViewer trigger="button"), as CodeBlock and CodeView do; its words come
// from the caller (EN/TH), never an English fallback.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BlockView } from './BlockView.tsx';
import type { BlockProgram } from './run.ts';

const program = { blocks: { languageVersion: 0, blocks: [] } } as unknown as BlockProgram;

describe('G2 fix round 2: the block picture zooms with the kit button', () => {
  it('adds the kit Zoom button with the caller\'s words when asked', () => {
    const html = renderToStaticMarkup(createElement(BlockView, { program, label: 'Code', zoom: true, zoomLabels: { zoom: 'ขยายโค้ด', close: 'ปิด' } }));
    expect(html).toContain('class="kit-zoom-wrap" data-trigger="button"');
    expect(html).toMatch(/class="kit-zoom-open"[^>]*>.*ขยายโค้ด/);
    expect(html).toContain('class="block-view"');
  });
  it('stays a plain picture without zoom', () => {
    const html = renderToStaticMarkup(createElement(BlockView, { program, label: 'Code' }));
    expect(html).not.toContain('kit-zoom');
  });
  it('is asked for on both code-zone block pictures of the lesson player', () => {
    const player = readFileSync(new URL('../PyStepsPlayer.tsx', import.meta.url), 'utf8');
    const zone = player.match(/\{shownBlocks && <Suspense fallback=\{null\}><BlockView [^>]*\/>/g) ?? [];
    expect(zone).toHaveLength(2);
    for (const each of zone) expect(each).toContain('zoom zoomLabels={{ zoom: f.zoom, close: f.zoomClose }}');
  });
});

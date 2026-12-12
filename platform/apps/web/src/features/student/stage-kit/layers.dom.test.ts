// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { resolveLayers, StageLayers, stageModeFor } from './StageView';
import { environmentFor } from './environments';

const worlds = ['ck-oasis-meadow', 'ck-cave-dark', 'ck-courtyard', 'ck-guardians', 'ck-frost', 'ck-castle', 'ck-dragon-tower'];
function files(id: string) {
  const stem = environmentFor(id)!.plate.slice(0, -5);
  return Object.fromEntries(['far', 'ground', 'fg', 'glow'].map(slot => ['./env/' + stem + '-' + slot + '.webp', '/' + slot]));
}

it.each(worlds)('%s requires a complete trio, optional glow, live Full canvas and motion permission', id => {
  const sources = files(id);
  expect(resolveLayers(id, true, 'full', sources)).toEqual({ far: '/far', ground: '/ground', fg: '/fg', glow: '/glow' });
  expect(resolveLayers(id, false, 'full', sources)).toBeUndefined();
  for (const lite of [false, true]) {
    const mode = stageModeFor({ lite, reducedMotion: !lite });
    expect(resolveLayers(id, true, mode, sources)).toBeUndefined();
  }
  for (const [filename, url] of Object.entries(sources)) {
    const missing = { ...sources };
    delete missing[filename];
    const result = resolveLayers(id, true, 'full', missing);
    if (url === '/glow') expect(result?.fg).toBe('/fg');
    else expect(result).toBeUndefined();
  }
  expect(resolveLayers('ck-camp-dusk', true, 'full', sources)).toBeUndefined();
});

it('keeps the fallback through partial loading, locks ground, moves the near pair and recovers from decode errors', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const layers = resolveLayers('ck-cave-dark', true, 'full', files('ck-cave-dark'))!;
  const render = (x: number, lit = false, run = 0) => act(async () => root.render(createElement(StageLayers, {
    layers, x, y: -1, picture: { cells: [[{ tile: true, lantern: { lit } }]], run, bumpBeat: 0,
      pose: 'idle', at: { x: 0, y: 0 }, won: false, walked: [] },
  })));
  const get = (id: string) => host.querySelector<HTMLImageElement>('[data-plane=' + id + ']')!;
  const fire = (id: string, event: string) => act(async () => { get(id).dispatchEvent(new Event(event)); });
  try {
    await render(0);
    await fire('fg', 'load'); await fire('fg', 'load'); await fire('ground', 'load');
    expect(host.querySelector('[data-ready]')).toBeNull();
    await fire('far', 'load');
    expect(host.querySelector('[data-ready]')).not.toBeNull();
    await render(1);
    expect(get('far').style.transform).toContain('6px, -6px');
    expect(get('ground').style.transform).toBe('');
    expect(get('fg').parentElement?.style.transform).toContain('-12px, 12px');
    expect(get('glow').parentElement).toBe(get('fg').parentElement);
    const cancel = vi.fn();
    const animate = vi.fn(() => ({ cancel }));
    Object.assign(get('glow'), { animate });
    await render(1, true);
    await render(-1, true);
    expect(animate).toHaveBeenCalledTimes(1);
    await render(0, false, 1);
    expect(cancel).toHaveBeenCalledTimes(1);
    await fire('glow', 'error');
    expect(get('glow').hidden).toBe(true);
    expect(host.querySelector('[data-ready]')).not.toBeNull();
    await fire('ground', 'error');
    expect(host.childElementCount).toBe(0);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

it('reserves the 24px bleed and pauses the depth stack on calm pages', () => {
  const css = readFileSync(fileURLToPath(import.meta.url).replace('layers.dom.test.ts', 'stage-kit.css'), 'utf8');
  expect(css).toContain('inset: -24px; width: calc(100% + 48px); height: calc(100% + 48px)');
  expect(css).toContain('mix-blend-mode: screen');
  expect(css).toContain('prefers-reduced-motion: reduce) { .ck-depth { display: none; }');
  expect(css).toContain('html[data-lite] .ck-depth, :root[data-motion=calm] .ck-depth { display: none; }');
});

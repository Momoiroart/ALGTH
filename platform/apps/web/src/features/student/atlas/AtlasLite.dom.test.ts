// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { project } from './expansionLayout';

const css = (file: string) => readFileSync(join(__dirname, file), 'utf8');
const tokens = css('../../../../../../packages/ui/src/tokens.css');
const lantern = css('../../../lantern.css');
const atlas = css('lesson-atlas.css') + '\n' + css('expanded-atlas.css');
const style = document.createElement('style');
const map = document.createElement('section');
beforeEach(() => {
  // jsdom needs literal colors in the background shorthands.
  const palette = new Map(Array.from(tokens.matchAll(/--([\w-]+):\s*(#[\da-f]{6});/gi), m => [m[1], m[2]]));
  style.textContent = (lantern + '\n' + atlas).replace(/var\(--([\w-]+)\)/g, (ref, name) => palette.get(name) ?? ref);
  document.head.append(style);
  document.documentElement.setAttribute('data-lite', '');
});
afterEach(() => {
  document.documentElement.removeAttribute('data-lite');
  style.remove();
  map.remove();
});

it.each(['phone', 'wide'])('keeps the Atlas card and heading opaque when Lite removes images (%s)', layout => {
  map.className = 'lesson-atlas';
  map.dataset.layout = layout;
  map.innerHTML = '<header class="atlas-key"></header><section class="atlas-card"></section>';
  document.body.append(map);

  const card = getComputedStyle(map.querySelector('.atlas-card')!);
  const key = getComputedStyle(map.querySelector('.atlas-key')!);
  expect.soft(card.backgroundColor).toBe('rgb(251, 248, 243)');
  expect.soft(card.borderTop).toBe('7px solid rgb(102, 59, 196)');
  expect.soft(key.backgroundColor).toBe('rgb(27, 36, 64)');
});

it.each(['compact', 'phone', 'wide'])('keeps all expansion surfaces opaque in Lite (%s)', camera => {
  map.className = 'lesson-atlas expanded-atlas';
  map.dataset.camera = camera;
  map.innerHTML = '<header class="exp-key"></header><section class="exp-card"></section><button class="exp-pin"><span class="exp-tag"></span></button>';
  document.body.append(map);
  const color = (selector: string) => getComputedStyle(map.querySelector(selector)!).backgroundColor;
  expect(color('.exp-key')).toBe('rgb(27, 36, 64)');
  expect(color('.exp-card')).toBe('rgb(251, 248, 243)');
  expect(color('.exp-tag')).toBe('rgb(251, 248, 243)');
  map.querySelector('button')!.setAttribute('aria-pressed', 'true');
  expect(color('.exp-tag')).toBe('rgb(27, 36, 64)');
});

it.each(['mars', 'hkico'] as const)('keeps compact %s copy at least 6px above the action at 320×640', world => {
  const { mode, card, cta } = project(world, 320, 640 - 72);
  map.className = 'lesson-atlas expanded-atlas';
  map.dataset.camera = mode;
  map.innerHTML = '<section class="exp-card"><div><p class="exp-status"></p><h2></h2><p class="exp-goal"></p></div></section>';
  document.body.append(map);
  // A global p line-height takes precedence over the inherited card value.
  const sizes = new Map(Array.from(tokens.matchAll(/--(type-[\w-]+):\s*(\d+px);/g), m => [m[1], m[2]]));
  style.textContent = (css('../../../app.css') + lantern + atlas).replace(/var\(--(type-[\w-]+)\)/g, (ref, key) => sizes.get(key) ?? ref);
  const box = getComputedStyle(map.querySelector('.exp-card')!);
  let bottom = card[1] + parseFloat(box.paddingTop);
  for (const selector of ['.exp-status', 'h2', '.exp-goal']) {
    const s = getComputedStyle(map.querySelector(selector)!);
    const size = parseFloat(s.fontSize || box.fontSize);
    expect(Number(s.lineHeight)).toBeGreaterThanOrEqual(1.5);
    expect(s.whiteSpace).toBe('nowrap');
    expect(s.overflow).not.toMatch(/hidden|clip/);
    expect(parseFloat(s.marginBlock)).toBe(0);
    bottom += size * Number(s.lineHeight);
  }
  expect(cta[1] - bottom).toBeGreaterThanOrEqual(6);
  expect(cta[3]).toBeGreaterThanOrEqual(48);
  expect(cta[1] + cta[3]).toBeLessThanOrEqual(card[1] + card[3]);
});

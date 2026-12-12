// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = (file: string) => readFileSync(join(__dirname, file), 'utf8');
const tokens = css('../../../../../../packages/ui/src/tokens.css');
const lantern = css('../../../lantern.css');
const atlas = css('lesson-atlas.css');
const style = document.createElement('style');
const map = document.createElement('section');
afterEach(() => {
  document.documentElement.removeAttribute('data-lite');
  style.remove();
  map.remove();
});

it.each(['phone', 'wide'])('keeps the Atlas card and heading opaque when Lite removes images (%s)', layout => {
  // jsdom does not resolve custom properties in background shorthands. Inline the real palette values.
  const palette = new Map(Array.from(tokens.matchAll(/--([\w-]+):\s*(#[\da-f]{6});/gi), m => [m[1], m[2]]));
  style.textContent = (lantern + '\n' + atlas).replace(/var\(--([\w-]+)\)/g, (ref, name) => palette.get(name) ?? ref);
  document.head.append(style);
  document.documentElement.setAttribute('data-lite', '');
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

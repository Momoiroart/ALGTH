// Owner finding 6 (1 Dec): an HKICO learner's lobby stage showed the 256 px desert place icon stretched with
// object-fit: cover to the whole stage, so it read as a huge, blurry, cropped orange tent fragment.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { studentEn as en } from '../../../i18n/student.en';
import { ModuleIslandScene } from './ModuleIslandScene';

const lobbyCss = readFileSync(new URL('../student-lobby.css', import.meta.url), 'utf8');
const lesson = { id: 'l1', slug: 'hkico-py1-l1', moduleId: 'm1', title: 'L1', state: 'open' } as never;

it('marks a forced desert place poster as a place still', () => {
  const html = renderToStaticMarkup(createElement(ModuleIslandScene, { lessons: [lesson], art: 'place-camp.webp', title: 'Camp', t: en, posterOnly: true }));
  expect(html).toContain('data-still="place"');
});

it('floats the lobby still gently and stills it for reduced motion, calm and Lite (Owner finding 5)', () => {
  expect(lobbyCss).toMatch(/\.module-story-world\[data-still\] \.module-story-illustration > img:not\(\.module-story-backdrop\) \{[^}]*animation:\s*lobby-still-float/);
  expect(lobbyCss).toContain('@keyframes lobby-still-float');
  expect(lobbyCss).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^}]*lobby-still-float|@media \(prefers-reduced-motion: reduce\) \{\s*\.lobby-stage \.module-story-world\[data-still\]/);
  expect(lobbyCss).toMatch(/:root\[data-motion=calm\] \.lobby-stage \.module-story-world\[data-still\]/);
  expect(lobbyCss).toMatch(/html\[data-lite\] \.lobby-stage \.module-story-world\[data-still\] \.module-story-illustration > img/);
});

it('draws a place still whole, at most twice its 256 px size, never cover-cropped', () => {
  const rule = lobbyCss.match(/\.lobby-stage \.module-story-world\[data-still='place'\] \.module-story-illustration > img \{([^}]*)\}/)?.[1] ?? '';
  expect(rule).toMatch(/object-fit:\s*contain/);
  expect(rule).toMatch(/height:\s*min\(100%,\s*512px\)/);
  expect(rule).not.toMatch(/object-fit:\s*cover/);
});

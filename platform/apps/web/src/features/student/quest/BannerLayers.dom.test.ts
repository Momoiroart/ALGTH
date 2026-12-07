// @vitest-environment jsdom
// Item 2 prep (Art-Director QUEST-BANNERS MANIFEST): the Quest Picker banner takes a bottom-to-top layer stack
// (bg/mid/char/fg) rendered at 1800x700 with a 1600x600 safe crop, so a parallax offset up to 18 px never exposes an
// edge. Assets are not wired yet (drafts < 90, rejected for wiring), so this guards the DOM seam and the CSS contract.
import { readFileSync } from 'node:fs';
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import type { CourseMap, MapLesson } from '../courseMapModel';
import { BANNER_LAYER_ORDER, QuestPicker, type BannerLayers } from './QuestPicker';
import { intros } from '../intro/introMemory';

const knight = { id: 'ck', slug: 'coding-knight', title: { en: 'Coding Knight', th: 'อัศวินนักโค้ด' } };
const m1 = { id: 'm1', courseId: 'ck', title: { en: 'M1', th: 'M1' }, sortOrder: 1 };
const lesson = (id: string, slug: string, sortOrder: number, state: MapLesson['state']): MapLesson =>
  ({ id, slug, title: { en: `Quest ${id}`, th: `ภารกิจ ${id}` }, courseId: 'ck', moduleId: 'm1', sortOrder, state });
const lessons: MapLesson[] = [lesson('a', 'ck-l1', 1, 'completed'), lesson('b', 'ck-l2', 2, 'current')];
const map: CourseMap = { classes: [{ id: 'B', name: 'Class B', courseIds: ['ck'] }], elsewhere: [], courses: [knight], modules: [m1], lessons, byClass: new Map([['B', lessons]]) };
const layers: BannerLayers = { bg: '/bg.png', mid: '/mid.png', char: '/char.png', fg: '/fg.png' };

let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  for (const feature of ['quest.scroll', 'quest.talk', 'quest.course-switcher']) intros.mark('guest', feature);
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

function render(withLayers: boolean) {
  act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn/courses?course=ck&class=B'] },
    h(QuestPicker, { map, course: knight, modules: [m1], lessons, classId: 'B', locale: 'en', t: studentEn, calm: true, layers: withLayers ? layers : undefined }))));
}

describe('Quest banner layer slots (Item 2 prep)', () => {
  it('renders the four layers bottom-to-top inside the overscan box, and nothing when no art is wired', () => {
    render(false);
    expect(host.querySelector('.quest-banner-overscan')).toBeNull();
    act(() => root.unmount()); root = createRoot(host);
    render(true);
    const images = [...host.querySelectorAll<HTMLImageElement>('.quest-banner-overscan .quest-banner-layer')];
    expect(images.map(img => img.dataset.layer)).toEqual([...BANNER_LAYER_ORDER]);
    expect(images.map(img => img.getAttribute('src'))).toEqual(['/bg.png', '/mid.png', '/char.png', '/fg.png']);
    expect(host.querySelector('.quest-banner')?.getAttribute('data-layers')).toBe('true');
    // The click target stays available with layers present.
    expect(host.querySelector('.quest-banner-hit')).not.toBeNull();
  });

  it('keeps the CSS contract: overscan >= the 18 px fastest parallax, horizon at 28%, no edge ever exposed', () => {
    const css = readFileSync('src/features/student/quest/quest-picker.css', 'utf8');
    expect(css).toContain('.quest-banner[data-layers] .quest-banner-overscan');
    expect(css).toMatch(/\.quest-banner-layer \{[^}]*inset: -22px/);
    expect(css).toMatch(/\.quest-banner-layer \{[^}]*object-fit: cover/);
    expect(css).toMatch(/\.quest-banner-layer \{[^}]*object-position: 50% 28%/);
    for (const [layer, px] of [['bg', 4], ['mid', 8], ['char', 12], ['fg', 18]] as const)
      expect(css).toContain(`.quest-banner-layer[data-layer="${layer}"] { --parallax: ${px}px; }`);
    // The banner crops the bleed, and the still fallback shares the camera.
    expect(css).toMatch(/\.quest-banner \{[^}]*overflow: hidden/);
    expect(css).toContain('.quest-banner[data-layers] .quest-banner-still { object-position: 50% 28%; }');
  });
});

// @vitest-environment jsdom
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import type { CourseMap, MapLesson } from '../courseMapModel';
import { intros } from '../intro/introMemory';
import { QUEST_BANNER_LAYER_SETS, type BannerLayerSet } from './bannerLayerSets';
import { STORY_BURST_MS } from './QuestBannerLayers';
import { moduleWallpaperKey, QuestPicker } from './QuestPicker';

const mount = vi.hoisted(() => vi.fn());
vi.mock('./moduleWallpaper', () => ({ mountModuleWallpaper: mount }));

// URLs are fixtures only. No new product assets or GPU are required.
const pilot: BannerLayerSet = {
  bg: 'sky.png', mid: 'ground.png', char: 'idle.png', fg: 'leaves.png', still: 'still.png', peek: 'peek.png',
  alt: { th: 'คิตถือตะเกียง', en: 'Kit lifts a lantern' },
  motion: {
    idle: { ambient: 'glow.png' },
    hover: { char: 'look.png', fx: 'spark.png' },
    click: { char: 'point.png', fx: 'trail.png' },
  },
};
const course = { id: 'ck', slug: 'coding-knight', title: { en: 'Coding Knight' } };
const modules = [{ id: 'camp', courseId: 'ck', sortOrder: 1, title: { en: 'Camp' } }];
const lessons: MapLesson[] = [{ id: 'first', slug: 'ck-l1', title: { en: 'Camp' }, courseId: 'ck', moduleId: 'camp', sortOrder: 1, state: 'ready' }];
const map: CourseMap = { classes: [{ id: 'B', name: 'B', courseIds: ['ck'] }], elsewhere: [], courses: [course], modules, lessons, byClass: new Map([['B', lessons]]) };
const probe = vi.fn(() => true);
const q = (s: string) => host.querySelector<HTMLElement>(s)!;
const hit = () => q('.quest-motion-hit');
const state = () => q('.quest-motion').dataset.phase;
const char = () => q('[data-layer="char"] img');
const click = () => act(() => hit().click());
const tick = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
function pointer(type: string, pointerType = 'mouse') {
  act(() => { hit().dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType, clientX: 350, clientY: 25 })); });
}
function Where() { return h('output', null, useLocation().pathname + useLocation().search); }
let host: HTMLDivElement, root: Root;
let phone = false, reduced = false;
// A resize must not dispatch an unrelated reduced-motion event and resync device preferences.
const changes = new Set<() => void>();
const resizes = new Set<() => void>();
beforeEach(() => {
  vi.useFakeTimers();
  phone = reduced = false;
  mount.mockClear();
  probe.mockClear();
  for (const f of ['quest.scroll', 'quest.talk', 'quest.course-switcher']) intros.mark('guest', f);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() { return query.includes('reduce') ? reduced : phone && query.includes('max-width'); },
    addEventListener(_: string, fn: () => void) { (query.includes('max-width') ? resizes : changes).add(fn); },
    removeEventListener(_: string, fn: () => void) { changes.delete(fn); resizes.delete(fn); },
  }));
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.documentElement.removeAttribute('data-lite');
  changes.clear(); resizes.clear();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function show(calm = false, art = pilot, locale: 'th' | 'en' = 'en', slot?: keyof typeof QUEST_BANNER_LAYER_SETS) {
  const slug = slot && { 'ck-m1': 'ck-l1', 'ck-m2': 'ck-l6', 'mars-m1': 'mars-m1l2', hkico: 'hkico-scratch-set4-final' }[slot];
  const rows = slug ? lessons.map(row => ({ ...row, slug })) : lessons;
  act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn/courses?course=ck&class=B'] },
    h(QuestPicker, { map, course, modules, lessons: rows, classId: 'B', locale, t: locale === 'th' ? studentTh : studentEn,
      calm, scene: probe, bannerLayerSets: slot ? undefined : { 'ck-m1': art } }), h(Where))));
  if (slot) expect(q('.quest-banner').dataset.wallpaper).toBe(slot);
}

it('resolves all four slots without misclassifying later modules', () => {
  expect(moduleWallpaperKey('camp', ['ck-l1', 'ck-l5'])).toBe('ck-m1');
  expect(moduleWallpaperKey('frost', ['ck-l6', 'ck-l8'])).toBe('ck-m2');
  expect(moduleWallpaperKey('red', ['mars-m1l1', 'mars-m1l5'])).toBe('mars-m1');
  expect(moduleWallpaperKey('road', ['hkico-python-set7-final'])).toBe('hkico');
  expect(moduleWallpaperKey('next', ['mars-m2l1'])).toBeUndefined();
  expect(moduleWallpaperKey('mix', ['mars-m1l1', 'ck-l2'])).toBeUndefined();
  expect(moduleWallpaperKey('other', [])).toBeUndefined();
});

it('bypasses even the capability probe, keeps one pose, and clamps inert planes to unit offsets', () => {
  const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext');
  show();
  expect(state()).toBe('idle');
  expect(char().getAttribute('src')).toBe(pilot.char);
  expect(q('[data-layer="ambient"]').getAttribute('src')).toBe('glow.png');
  vi.spyOn(hit(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 100));
  pointer('pointerover');
  pointer('pointermove');
  expect(state()).toBe('hover');
  expect(char().getAttribute('src')).toBe('look.png');
  expect(q('[data-layer="hover-fx"]').dataset.depth).toBe('char');
  expect(q('.quest-motion').style.getPropertyValue('--dx')).toBe('1');
  expect(q('.quest-motion').style.getPropertyValue('--dy')).toBe('-0.5');
  click();
  expect(state()).toBe('click');
  expect(host.querySelectorAll('[data-layer="char"]')).toHaveLength(1);
  expect(char().getAttribute('src')).toBe('point.png');
  expect(q('[data-layer="click-fx"]').closest('[data-depth]')?.getAttribute('data-depth')).toBe('mid');
  expect(q('[data-layer="hover-fx"]')).toBeNull();
  tick(STORY_BURST_MS - 1);
  click();
  expect(q('.quest-banner').dataset.beat).toBe('problem');
  tick(1);
  expect(state()).toBe('hover');
  pointer('pointerout');
  expect(state()).toBe('idle');
  expect(q('.quest-motion').style.getPropertyValue('--dx')).toBe('');
  click();
  expect(q('.quest-banner').dataset.beat).toBe('result');
  expect(probe).not.toHaveBeenCalled();
  expect(mount).not.toHaveBeenCalled();
  expect(context).not.toHaveBeenCalled();
  expect(q('canvas')).toBeNull();
});

it('does not synthesize hover or parallax from touch, and tolerates a missing hover FX', () => {
  show(false, { ...pilot, motion: { ...pilot.motion!, hover: { char: 'nod.png' } } });
  pointer('pointerover', 'touch');
  pointer('pointermove', 'touch');
  expect(state()).toBe('idle');
  pointer('pointerover');
  expect(char().getAttribute('src')).toBe('nod.png');
  expect(q('[data-layer="hover-fx"]')).toBeNull();
});

it('uses the still when peek is absent, without arming the idle stack on first Lite paint', () => {
  phone = true;
  document.documentElement.setAttribute('data-lite', '');
  show(false, { ...pilot, peek: undefined });
  expect(state()).toBe('still');
  expect(q('.quest-motion img').getAttribute('src')).toBe(pilot.still);
  expect(q('.quest-plane')).toBeNull();
  expect(q('.quest-motion').style.backgroundImage).toBe('');
  expect(probe).not.toHaveBeenCalled();
});

it('keeps each slot inert on the initial reduced-motion render and on a pointer click', () => {
  reduced = true;
  show();
  click();
  expect(state()).toBe('still');
  expect(host.querySelectorAll('.quest-motion img')).toHaveLength(1);
  expect(q('.quest-motion img').getAttribute('src')).toBe(pilot.still);
  expect(q('.quest-banner').hasAttribute('data-bursting')).toBe(false);
});

it.each(['Enter', ' '])('keeps native button activation and visible focus for %j', key => {
  show(false, pilot, 'th');
  const button = hit();
  expect(button).toBeInstanceOf(HTMLButtonElement);
  expect(button.getAttribute('aria-label')).toBe(studentTh.harborTalk('คิต'));
  // Give :focus-visible the keyboard modality that a bare programmatic focus lacks.
  act(() => {
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    button.focus();
  });
  expect(button.matches(':focus-visible')).toBe(true);
  expect(state()).toBe('hover');
  // jsdom dispatches keyboard events without the browser's implicit button click. Model that default action.
  const press = (type: string, repeat = false) => button.dispatchEvent(new KeyboardEvent(type, { key, repeat, bubbles: true, cancelable: true }));
  act(() => {
    expect(press('keydown')).toBe(true);
    if (key === 'Enter') button.click();
    expect(press('keyup')).toBe(true);
    if (key === ' ') button.click();
    expect(press('keydown', true)).toBe(false);
  });
  expect(state()).toBe('click');
  tick(STORY_BURST_MS);
  expect(state()).toBe('hover');
  act(() => button.blur());
  expect(state()).toBe('idle');
});

it.each([['.quest-start', '/learn/lesson/first?class=B&course=ck&unit=camp'],
  ['.quest-map', '/learn/courses?course=ck&unit=camp&class=B&view=atlas']])('keeps %s independent', (selector, target) => {
  show();
  expect(host.querySelectorAll('.quest-banner-hit')).toHaveLength(1);
  expect(hit().contains(q(selector))).toBe(false);
  act(() => q(selector).click());
  expect(q('output').textContent).toBe(target);
  expect(q('.quest-banner').dataset.beat).toBe('place');
  expect(state()).toBe('idle');
});

describe.each(['calm','lite','reduced'])('motion suppression via %s', mode => {
  it.each([false, true])('cancels and resets a running interaction, phone=%s', async compact => {
    phone = compact;
    show();
    const toggle = async (on: boolean) => {
      if (mode === 'calm') show(on);
      if (mode === 'lite') await act(async () => { document.documentElement.toggleAttribute('data-lite', on); });
      if (mode === 'reduced') act(() => { reduced = on; changes.forEach(fn => fn()); });
    };
    pointer('pointerover');
    click();
    expect(state()).toBe('click');
    tick(STORY_BURST_MS / 2);
    await toggle(true);
    expect(state()).toBe('still');
    expect(host.querySelectorAll('.quest-motion img')).toHaveLength(1);
    expect(q('.quest-motion img').getAttribute('src')).toBe(compact ? pilot.peek : pilot.still);
    expect(q('.quest-plane')).toBeNull();
    expect(q('.quest-motion').style.getPropertyValue('--dx')).toBe('');
    pointer('pointerover');
    pointer('pointermove');
    click();
    expect(state()).toBe('still');
    await toggle(false);
    expect(state()).toBe('idle');
    click();
    expect(state()).toBe('click');
    tick(STORY_BURST_MS / 2);
    expect(state()).toBe('click'); // The cancelled timer must not end the new burst.
    tick(STORY_BURST_MS / 2);
    expect(state()).toBe('idle');
    expect(probe).not.toHaveBeenCalled();
  });
});

describe.each(['ck-m1', 'ck-m2', 'mars-m1', 'hkico'] as const)('approved %s pack', key => {
  const pack = QUEST_BANNER_LAYER_SETS[key];
  it.each(['th', 'en'] as const)('keeps the glow above the ground, the cast above the trail and one pose in %s', locale => {
    show(false, pack, locale, key);
    const layers = () => [...host.querySelectorAll<HTMLElement>('.quest-motion [data-layer]')].map(el => el.dataset.layer);
    expect(layers()).toEqual(['bg', 'mid', 'ambient', 'char', 'fg']);
    expect(char().getAttribute('src')).toBe(pack.char);
    expect(char().getAttribute('alt')).toBe(pack.alt[locale]);
    pointer('pointerover');
    expect(layers()).toEqual(['bg', 'mid', 'ambient', 'char', 'hover-fx', 'fg']);
    expect(char().getAttribute('src')).toBe(pack.motion!.hover.char);
    expect(q('[data-layer="hover-fx"] img').getAttribute('src')).toBe(pack.motion!.hover.fx);
    expect(q('[data-layer="hover-fx"]').dataset.depth).toBe('char');
    click();
    expect(layers()).toEqual(['bg', 'mid', 'ambient', 'click-fx', 'char', 'fg']);
    expect(char().getAttribute('src')).toBe(pack.motion!.click.char);
    const ground = q('[data-layer="mid"]').parentElement;
    expect(q('[data-layer="ambient"]').parentElement).toBe(ground);
    expect(q('[data-layer="click-fx"]').parentElement).toBe(ground);
    expect(q('[data-layer="click-fx"]').getAttribute('src')).toBe(pack.motion!.click.fx);
    expect(q('canvas')).toBeNull();
    expect(probe).not.toHaveBeenCalled();
    tick(STORY_BURST_MS);
    expect(state()).toBe('hover');
    expect(q('[data-layer="click-fx"]')).toBeNull();
    pointer('pointerout');
    expect(char().getAttribute('src')).toBe(pack.char);
  });
  it.each(['lite', 'reduced', 'calm'])('cancels the burst on entering %s and uses only the registered still/peek', async mode => {
    show(false, pack, 'en', key);
    click();
    expect(q('[data-layer="click-fx"]')).not.toBeNull();
    if (mode === 'lite') await act(async () => { document.documentElement.toggleAttribute('data-lite', true); });
    else if (mode === 'reduced') act(() => { reduced = true; changes.forEach(fn => fn()); });
    else show(true, pack, 'en', key);
    expect(state()).toBe('still');
    expect(q('.quest-motion img').getAttribute('src')).toBe(pack.still);
    act(() => { phone = true; resizes.forEach(fn => fn()); });
    if (mode === 'lite') expect(document.documentElement.hasAttribute('data-lite')).toBe(true);
    expect(host.querySelectorAll('.quest-motion img')).toHaveLength(1);
    expect(q('.quest-motion img').getAttribute('src')).toBe(pack.peek);
    expect(q('.quest-plane')).toBeNull();
    expect(q('[data-layer="click-fx"]')).toBeNull();
    expect(probe).not.toHaveBeenCalled();
  });
});

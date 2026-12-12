// @vitest-environment jsdom
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import type { MapLesson } from '../courseMapModel';
import { atlasFor, atlasWorlds, type AtlasWorld } from './atlasWorlds';
import { LessonAtlas } from './LessonAtlas';

function rows(world: AtlasWorld): MapLesson[] {
  return world.stops.map(({ slug }, i) => ({
    slug, id: 'row-' + slug, title: { en: slug }, moduleId: world.key, courseId: 'knight',
    sortOrder: i, state: i === 0 ? 'completed' : i === 1 ? 'ready' : 'locked',
  }));
}
let container: HTMLDivElement, root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); vi.unstubAllGlobals(); });
const el = (selector: string) => container.querySelector<HTMLElement>(selector);
const Location = () => h('output', null, useLocation().search);
function render(world: AtlasWorld, lessons: MapLesson[], locale = 'en', phone = false, calm = false, query = '') {
  vi.stubGlobal('matchMedia', (s: string) => ({ matches: phone && s.includes('max-width'), addEventListener() {}, removeEventListener() {} }));
  const t = locale === 'th' ? studentTh : studentEn;
  const path = '/learn/courses?course=knight&unit=' + world.key + '&class=B&view=atlas' + query;
  act(() => root.render(h(MemoryRouter, { initialEntries: [path] },
    h(LessonAtlas, { world, lessons, classId: 'B', locale, t, calm }), h(Location))));
  return t;
}
describe.each(atlasWorlds)('Atlas $key', world => {
  for (const lang of ['th', 'en'] as const) for (const phone of [true,false]) {
    it(`${lang} ${phone ? 'phone' : 'wide'}: preserves scope across ready, locked, and review`, () => {
      const lessons = rows(world);
      const t = render(world, lessons, lang, phone);
      expect(el('.lesson-atlas')?.dataset.layout).toBe(phone ? 'phone' : 'wide');
      expect(el('.atlas-plate')?.getAttribute('src')).toBe(phone ? world.plates.phone : world.plates.wide);
      expect(el('.atlas-key a')?.getAttribute('href')).toBe('/learn/courses?course=knight&unit=' + world.key + '&class=B');
      expect(el('.atlas-key a')?.textContent).toBe(phone ? t.atlasBackShort : t.atlasBack);
      expect(container.querySelectorAll('.atlas-pin')).toHaveLength(world.stops.length);
      expect(container.querySelectorAll('.atlas-trails g')).toHaveLength(world.stops.length - 1);
      expect(el('.atlas-trails g')?.dataset.cleared).toBe('true');
      expect(el('.atlas-start')?.textContent).toContain(t.startQuest);
      expect(el('.atlas-start')?.getAttribute('href')).toBe('/learn/lesson/' + lessons[1]!.id + '?class=B&course=knight&unit=' + world.key);
      for (const [i, stop] of world.stops.entries()) {
        const button = el('[data-stop="' + stop.slug + '"] button')!;
        act(() => { button.focus(); button.click(); });
        expect(document.activeElement).toBe(button);
        expect(button.getAttribute('aria-pressed')).toBe('true');
        expect(button.getAttribute('aria-controls')).toBe(el('.atlas-card')?.id);
        expect(container.querySelectorAll('[aria-pressed=true]')).toHaveLength(1);
        expect(el('output')?.textContent).toContain('&class=B&view=atlas&stop=' + stop.slug);
        expect(el('.atlas-card h2')?.textContent).toBe(stop.title[lang]);
        expect(el('.atlas-goal')?.textContent).toBe(stop.goal[lang]);
        if (i > 1) {
          expect(el('.atlas-start')).toBeNull();
          expect(el('.atlas-locked')?.textContent).toBe(t.notOpen);
        } else expect(el('.atlas-start')?.textContent).toBe(i === 0 ? t.actionReview : t.startQuest);
      }
    });
  }
  it('never invents missing stops or unlocks an out-of-class deep link', () => {
    const locked = rows(world).slice(2,3);
    render(world, locked, 'en', true, true, '&stop=ck-l99');
    expect(container.querySelectorAll('.atlas-pin')).toHaveLength(1);
    expect(el('.atlas-trails path')).toBeNull();
    expect(el('.atlas-start')).toBeNull();
    expect(el('.atlas-locked')).not.toBeNull();
  });
  it('marks completed and mastered for review, prioritizes current, and accepts a valid deep link', () => {
    const lessons = rows(world);
    lessons[0]!.state = 'mastered';
    lessons[2]!.state = 'current';
    const t = render(world, lessons);
    expect(el('.atlas-start')?.textContent).toBe(t.continueQuest);
    act(() => el('.atlas-pin')!.click());
    expect(el('.atlas-start')?.textContent).toBe(t.actionReview);
    expect(el('.atlas-reward')).toBeNull();
  });
  it('shows just the active art slot in Full and keeps every still in calm mode', () => {
    const custom = { ...world, stops: world.stops.map(stop => ({ ...stop, art: { ...stop.art,
      Active: ({ lesson }: { lesson: MapLesson }) => h('span', { className: 'live-test' }, lesson.slug) } })) };
    const lessons = rows(custom);
    const query = '&stop=' + lessons[0]!.slug;
    render(custom, lessons, 'en', false, false, query);
    expect(container.querySelectorAll('.live-test')).toHaveLength(1);
    expect(el('.live-test')?.textContent).toBe(lessons[0]!.slug);
    render(custom, lessons, 'en', false, true, query);
    expect(el('.live-test')).toBeNull();
    expect(container.querySelectorAll('.atlas-site img')).toHaveLength(lessons.length);
  });
});
it('accepts only a nonempty, unambiguous, one-world Coding Knight roster', () => {
  const lessons = rows(atlasWorlds[0]!);
  expect(atlasFor('coding-knight', lessons)).toBe(atlasWorlds[0]);
  expect(atlasFor('coding-knight', rows(atlasWorlds[1]!))).toBe(atlasWorlds[1]);
  expect(atlasFor('other', lessons)).toBeUndefined();
  for (const picked of [[], [...lessons, lessons[0]!], [...lessons, ...rows(atlasWorlds[1]!)], [{ ...lessons[0]!, slug: 'ck-l9' }]]) {
    expect(atlasFor('coding-knight', picked)).toBeUndefined();
  }
});

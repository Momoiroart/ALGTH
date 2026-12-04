// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../i18n/student.en';
import { studentTh } from '../../i18n/student.th';
import { StudentLobby } from './StudentLobby';
import type { CourseMap, MapLesson } from './courseMap';

const auth = vi.hoisted(() => ({ locale: 'en' as 'en' | 'th', student: null, profile: null }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('../../lib/devicePrefs', async importOriginal => ({
  ...(await importOriginal<typeof import('../../lib/devicePrefs')>()),
  useDevicePrefs: () => ({ lite: true, reducedMotion: true }),
}));
// The hero's renderer needs WebGL; the real My courses cards and links stay mounted.
vi.mock('./chart/ModuleIslandScene', () => ({ ModuleIslandScene: () => null }));

const circuitId = 'e1c80001-0000-4000-8000-000000000001';
const legacyId = 'e1900000-0000-4000-8000-000000000001';
const knight = { id: 'knight', slug: 'coding-knight', title: { en: 'Coding Knight', th: 'อัศวินโค้ดดิ้ง' } };
const other = { id: 'other', slug: 'luau', title: { en: 'Luau', th: 'ลูอาว' } };

function catalogue(circuitCourseId?: string, includeCircuitLesson = true): CourseMap {
  const legacyTitle = { en: 'Legacy next lesson', th: 'บทเรียนเดิมถัดไป' };
  const circuitTitle = { en: 'Circuit Isle', th: 'เกาะวงจร' };
  const courses = circuitCourseId === other.id ? [knight, other] : [knight];
  const modules = [{ id: legacyId, courseId: knight.id, title: legacyTitle, sortOrder: 1 }];
  const lessons: MapLesson[] = [
    { id: 'legacy-next', slug: 'ck-l1', title: legacyTitle, courseId: knight.id, moduleId: legacyId, sortOrder: 1, state: 'current' },
  ];
  if (circuitCourseId) {
    modules.push({ id: circuitId, courseId: circuitCourseId, title: circuitTitle, sortOrder: 2 });
    if (includeCircuitLesson) lessons.push({ id: 'circuit-first', slug: 'ck8-w1-s01', title: circuitTitle, courseId: circuitCourseId, moduleId: circuitId, sortOrder: 1, state: 'locked' });
  }
  return { classes: [{ id: 'class-a', name: 'Demo class', courseIds: courses.map(course => course.id) }], elsewhere: [], courses, modules, lessons, byClass: new Map([['class-a', lessons]]) };
}

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function renderKnightCard(locale: 'en' | 'th', circuitCourseId?: string, includeCircuitLesson = true) {
  auth.locale = locale;
  await act(async () => {
    root.render(<MemoryRouter><StudentLobby map={catalogue(circuitCourseId, includeCircuitLesson)} classId="class-a" t={locale === 'th' ? studentTh : studentEn} /></MemoryRouter>);
  });
  // S1 Harbor (#8735): the Knight island is chosen and its story card carries the course cover.
  const island = host.querySelector<HTMLButtonElement>('.harbor-island[data-course="coding-knight"]')!;
  expect(island.textContent).toContain(knight.title[locale]);
  expect(island.getAttribute('aria-pressed')).toBe('true');
  const card = host.querySelector<HTMLElement>('.harbor-dispatch')!;
  expect(card.querySelector('a.harbor-modules')?.getAttribute('href')).toBe('/learn/courses?course=knight&class=class-a');
  expect(card.querySelector('a.harbor-start')?.getAttribute('href')).toBe(`/learn/lesson/legacy-next?class=class-a&course=knight&unit=${legacyId}`);
  const image = card.querySelector<HTMLImageElement>('img.harbor-cover')!;
  expect(image.getAttribute('alt')).toBe('');
  return image;
}

describe.each(['en', 'th'] as const)('My courses Coding Knight cover (%s)', locale => {
  it('shows Circuit Isle art from its own catalogue even when the next lesson is legacy', async () => {
    const cover = await renderKnightCard(locale, knight.id);
    expect(cover.getAttribute('src')).toMatch(/\/ck8-world1-cover\.webp$/);
  });

  it('shows Circuit Isle art when its module is present but no stages are offered yet', async () => {
    const cover = await renderKnightCard(locale, knight.id, false);
    expect(cover.getAttribute('src')).toMatch(/\/ck8-world1-cover\.webp$/);
  });

  it('keeps the legacy cover when Circuit Isle is absent', async () => {
    const cover = await renderKnightCard(locale);
    expect(cover.getAttribute('src')).toMatch(/\/course-knight\.webp$/);
  });

  it('keeps the legacy cover when only another card has the Circuit Isle module', async () => {
    const cover = await renderKnightCard(locale, other.id);
    expect(cover.getAttribute('src')).toMatch(/\/course-knight\.webp$/);
  });
});

// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { studentEn } from '../../i18n/student.en';
import type { CourseMap, MapLesson } from './courseMapModel';
import { StudentLobby } from './StudentLobby';

vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', student: null, profile: null }) }));
vi.mock('../../lib/devicePrefs', async importOriginal => ({
  ...(await importOriginal<typeof import('../../lib/devicePrefs')>()),
  useDevicePrefs: () => ({ lite: true, reducedMotion: true }),
}));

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

// QA 9035: the story card's prop must have real transparency (the opaque waypoint disc showed a dark square), so only
// a cut-out prop is shown, and none when the chapter has no cut-out art.
// Director #10786 item 3: the Lobby's Coding Knight card is the wallpaper still in every state (its lanterns stand in the
// picture), so it carries no cut-out sticker; the picture is the camp still, never the island diorama.
it.each([
  ['posn-python', 'posn-2560-q1', null],
  ['coding-knight', 'ck-l1', null],
])('shows the actual next chapter prop on the harbour story card in Lite for %s and retains its Continue link', async (course, slug, poster) => {
  const lesson: MapLesson = { id: 'next-lesson', slug, courseId: 'course', moduleId: 'module', title: { en: 'Next chapter' }, sortOrder: 1, state: 'current' };
  const map: CourseMap = {
    classes: [{ id: 'test-class', name: 'Demo class', courseIds: ['course'] }],
    elsewhere: [],
    courses: [{ id: 'course', slug: course, title: { en: 'Demo course' } }],
    modules: [{ id: 'module', courseId: 'course', title: { en: 'Demo module' }, sortOrder: 1 }],
    lessons: [lesson],
    byClass: new Map([['test-class', [lesson]]]),
  };
  await act(async () => {
    root.render(createElement(MemoryRouter, {}, createElement(StudentLobby, { map, classId: 'test-class', t: studentEn })));
  });
  // S1 Harbor (#8735): the story card shows the next chapter's own prop beside the course cover; no live canvas in Lite.
  const prop = host.querySelector('.harbor-dispatch .harbor-prop');
  if (poster) expect(prop?.getAttribute('src')).toMatch(new RegExp(`/${poster}[^/]*\.webp$`)); else expect(prop).toBeNull();
  expect(prop?.getAttribute('src') ?? '').not.toContain('waypoint-');
  expect(host.querySelector('.harbor canvas')).toBeNull();
  expect(host.querySelector('a.harbor-start')?.getAttribute('href')).toBe('/learn/lesson/next-lesson?class=test-class&course=course&unit=module');
  if (course === 'coding-knight') {
    expect(host.querySelector('.harbor-dispatch')?.hasAttribute('data-wallpaper')).toBe(true);
    // Owner #11127: the Lobby's Coding Knight still is the Overlook (Kit on the cliff over the eight worlds).
    expect(host.querySelector('.harbor-dispatch')?.getAttribute('data-wallpaper')).toBe('ck-overlook');
    expect(host.querySelector('.harbor-dispatch .harbor-cover')?.getAttribute('src')).toMatch(/course-ck-overlook-wide[^/]*\.webp$/);
  }
});

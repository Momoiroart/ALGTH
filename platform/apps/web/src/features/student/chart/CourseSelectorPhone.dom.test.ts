// @vitest-environment jsdom
// Checkpoint 01, Director S1-COURSE-SELECTOR-A-89015: on a phone, /learn/courses draws the same real 3D harbour sea as the
// Lobby (all courses selectable, the tall zig-zag past four), keeps the story card and the class, and falls back to the
// pictures in Lite or without WebGL.
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import type { CourseMap, MapLesson } from '../courseMapModel';
import { resetWebglCheck } from '../harbor/useHarborScene';
import { CourseDestinations } from './CourseDestinations';

const prefs = vi.hoisted(() => ({ lite: false, reducedMotion: false }));
vi.mock('../../../lib/devicePrefs', async importOriginal => ({
  ...(await importOriginal<typeof import('../../../lib/devicePrefs')>()),
  useDevicePrefs: () => prefs,
}));
const scene = vi.hoisted(() => ({ mounts: [] as { courses: { id: string }[]; tall?: boolean; still: boolean }[], select: vi.fn() }));
vi.mock('../harbor/harborScene', () => ({
  mountHarbor: (host: HTMLElement, init: { courses: { id: string }[]; tall?: boolean; still: boolean }) => {
    scene.mounts.push(init); host.dataset.state = 'loading';
    return { select: scene.select, sail: () => Promise.resolve(), setPaused() {}, dispose() {} };
  },
}));

const slugs = ['hkico-python', 'coding-knight', 'posn', 'luau', 'hkico-blockly', 'hkico-scratch', 'posn-python', 'posn-trace', 'hkico-papers'];
const courses: CourseMap['courses'] = slugs.map((slug, i) => ({ id: `c${i}`, slug, title: { en: `Course ${i}` } }));
const lessons: MapLesson[] = courses.map((course, i) => ({ id: `l${i}`, courseId: course.id, moduleId: `m${i}`, slug: `${course.slug}-1`,
  title: { en: `Lesson ${i}` }, sortOrder: 1, state: i === 1 ? 'current' : 'ready' }));

let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: /max-width/.test(query), addEventListener() {}, removeEventListener() {} }));
  resetWebglCheck();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) => /webgl/.test(kind) ? {} : null) as never);
  prefs.lite = false; prefs.reducedMotion = false; scene.mounts = []; scene.select.mockClear();
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

async function show(list = courses) {
  await act(async () => root.render(h(MemoryRouter, null, h(CourseDestinations, { courses: list, modules: [], lessons, classId: 'cls', locale: 'en', t: studentEn,
    classes: [{ id: 'cls', name: 'Class A', courseIds: list.map(c => c.id) }] }))));
  await act(async () => { await Promise.resolve(); });
}
const islands = () => [...host.querySelectorAll<HTMLButtonElement>('.harbor-sea .harbor-island')];

describe('course selector on a phone', () => {
  it('draws the harbour sea in 3D with every course as an island, never the plain list', async () => {
    await show();
    expect(host.querySelector('.course-sea-list')).toBeNull();
    expect(host.querySelector('.harbor-sea .harbor-scene')).not.toBeNull();
    expect(islands()).toHaveLength(9);
    expect(scene.mounts).toHaveLength(1);
    expect(scene.mounts[0]!.courses).toHaveLength(9);
    expect(scene.mounts[0]!.tall).toBe(true);
    expect(host.querySelector('.harbor-sea')!.getAttribute('data-tall')).toBe('true');
  });

  it('choosing any island moves the story card to that course and keeps the class', async () => {
    await show();
    for (const index of [0, 8, 4]) {
      await act(async () => islands()[index]!.click());
      expect(islands()[index]!.getAttribute('aria-pressed')).toBe('true');
      expect(scene.select).toHaveBeenLastCalledWith(`c${index}`);
      expect(host.querySelector('.harbor-dispatch h2')?.textContent).toBe(`Lesson ${index}`);
      expect(host.querySelector('a.harbor-start')?.getAttribute('href')).toContain('class=cls');
      expect(host.querySelector('a.harbor-modules')?.getAttribute('href')).toBe(`/learn/courses?course=c${index}&class=cls`);
    }
  });

  it('reduced motion keeps the 3D sea, still; Lite shows the pictures with no scene', async () => {
    prefs.reducedMotion = true;
    await show();
    expect(scene.mounts.at(-1)!.still).toBe(true);
    await act(async () => root.unmount()); root = createRoot(host); scene.mounts = [];
    prefs.lite = true; prefs.reducedMotion = false;
    await show();
    expect(scene.mounts).toHaveLength(0);
    expect(host.querySelector('.harbor-sea')!.getAttribute('data-scene')).toBe('lite');
    expect(host.querySelectorAll('.harbor-island-art')).toHaveLength(9);
  });
});

it('the harbour colours are defined on the shared sea too, so the selector page (no .harbor wrapper) is not left unstyled', async () => {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const css = readFileSync(join(__dirname, '../harbor/harbor-lobby.css'), 'utf8');
  const rule = /(^|\n)([^{}\n]*)\{\s*--harbor-sea: /.exec(css)?.[2] ?? '';
  expect(rule.split(',').map(part => part.trim())).toEqual(expect.arrayContaining(['.harbor', '.harbor-atlas', '.harbor-dispatch']));
});

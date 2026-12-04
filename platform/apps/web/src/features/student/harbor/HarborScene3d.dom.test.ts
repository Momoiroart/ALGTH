// @vitest-environment jsdom
// Checkpoint 01 (Owner #10147): the Lobby's course sea is a real WebGL scene in Full (dock, boat, a GLB island per course,
// the chosen route); Lite or no WebGL keeps the approved pictures; reduced motion keeps the 3D scene still. The island
// buttons stay real DOM buttons placed at the scene's projected anchors; the canvas never owns a hit target.
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import type { CourseMap, MapLesson } from '../courseMap';
import { HarborLobby } from './HarborLobby';
import { resetWebglCheck } from './useHarborScene';

const auth = vi.hoisted(() => ({ locale: 'en' as 'en' | 'th', student: null, profile: null }));
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => auth }));

type Cb = { onState(state: string): void; onAnchors(points: { id: string; x: number; y: number; w: number }[]): void; onAsset?(url: string): void };
const scene = vi.hoisted(() => ({
  mounts: [] as { courses: { id: string; slug: string }[]; selected: string; still: boolean }[],
  cb: undefined as undefined | Cb,
  select: vi.fn(), setPaused: vi.fn(), dispose: vi.fn(),
  sail: vi.fn(() => Promise.resolve()),
}));
vi.mock('./harborScene', () => ({
  mountHarbor: (host: HTMLElement, init: { courses: { id: string; slug: string }[]; selected: string; still: boolean }, cb: Cb) => {
    scene.mounts.push(init); scene.cb = cb; host.dataset.state = 'loading';
    return { select: scene.select, sail: scene.sail, setPaused: scene.setPaused, dispose: scene.dispose };
  },
}));

const course = (id: string, slug: string, en: string) => ({ id, slug, title: { en, th: en } });
const lesson = (id: string, courseId: string, sortOrder: number, state: MapLesson['state']): MapLesson =>
  ({ id, slug: `${courseId}-${sortOrder}`, title: { en: `L ${id}`, th: `บท ${id}` }, courseId, moduleId: `m-${courseId}`, sortOrder, state });
function harbourMap(): CourseMap {
  const all = [course('hk', 'hkico-python', 'HKICO Python'), course('ck', 'coding-knight', 'Coding Knight'), course('po', 'posn', 'fastx POSN'), course('lu', 'luau', 'Luau Lab')];
  const modules = all.map(item => ({ id: `m-${item.id}`, courseId: item.id, title: { en: 'World', th: 'โลก' }, sortOrder: 1 }));
  const lessons = all.flatMap(item => item.id === 'ck'
    ? [lesson('ck1', 'ck', 1, 'completed'), lesson('ck2', 'ck', 2, 'current')]
    : [lesson(`${item.id}1`, item.id, 1, 'ready')]);
  return { classes: [{ id: 'cls', name: 'Class A', courseIds: all.map(item => item.id) }], elsewhere: [], courses: all, modules, lessons, byClass: new Map([['cls', lessons]]) };
}

let host: HTMLDivElement; let root: Root; let at = '';
function Where() { at = useLocation().pathname + useLocation().search; return null; }
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  resetWebglCheck();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) => /webgl/.test(kind) ? {} : null) as never);
  scene.mounts = []; scene.cb = undefined; scene.select.mockClear(); scene.sail.mockClear(); scene.dispose.mockClear();
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

async function show({ lite = false, still = false, calm = false } = {}) {
  await act(async () => root.render(h(MemoryRouter, { initialEntries: ['/learn'] }, h(Routes, null,
    h(Route, { path: '*', element: h('div', null, h(Where), h(HarborLobby, { map: harbourMap(), classId: 'cls', t: studentEn, calm, lite, still, sideQuests: null })) }))))) ;
  await act(async () => { await Promise.resolve(); });
}
const sea = () => host.querySelector<HTMLElement>('.harbor-sea')!;
const islands = () => [...host.querySelectorAll<HTMLButtonElement>('.harbor-island')];

describe('Harbor Lobby 3D course sea (Full)', () => {
  it('mounts one WebGL scene inside the sea with every course and the current course selected', async () => {
    await show();
    expect(sea().querySelector('.harbor-scene')).not.toBeNull();
    expect(scene.mounts).toHaveLength(1);
    expect(scene.mounts[0]!.courses.map(item => item.slug)).toEqual(['hkico-python', 'coding-knight', 'posn', 'luau']);
    expect(scene.mounts[0]!.selected).toBe('ck');
    expect(scene.mounts[0]!.still).toBe(false);
  });

  it('when the scene is ready, the sea switches to 3D and the island buttons stand at the projected anchors', async () => {
    await show();
    await act(async () => { scene.cb!.onState('ready'); scene.cb!.onAnchors([{ id: 'hk', x: 20, y: 30, w: 14 }, { id: 'ck', x: 55, y: 26, w: 16 }, { id: 'po', x: 45, y: 72, w: 15 }, { id: 'lu', x: 80, y: 66, w: 15 }]); });
    expect(sea().dataset.scene).toBe('ready');
    const hk = islands()[0]!.closest('li')!;
    expect(hk.style.getPropertyValue('--x')).toBe('20%');
    expect(hk.style.getPropertyValue('--y')).toBe('30%');
    // The tap box is the island's own projected width, so neighbours do not cover each other.
    expect(hk.style.getPropertyValue('--island-w')).toBe('14%');
    expect(islands().every(button => button.tagName === 'BUTTON' && button.hasAttribute('aria-pressed'))).toBe(true);
  });

  it('choosing an island tells the scene, and Start sails the 3D boat before opening the lesson', async () => {
    await show();
    await act(async () => { scene.cb!.onState('ready'); });
    await act(async () => islands()[0]!.click());
    expect(scene.select).toHaveBeenLastCalledWith('hk');
    await act(async () => host.querySelector<HTMLAnchorElement>('a.harbor-start')!.click());
    expect(scene.sail).toHaveBeenCalledWith('hk');
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(at).toBe('/learn/lesson/hk1?class=cls&course=hk&unit=m-hk');
  });

  it('a failed scene falls back to the approved pictures with the same buttons', async () => {
    await show();
    await act(async () => { scene.cb!.onState('fallback'); });
    expect(sea().dataset.scene).toBe('fallback');
    expect(host.querySelectorAll('.harbor-island-art').length).toBe(4);
    expect(islands()).toHaveLength(4);
  });

  it('reduced motion keeps the 3D scene, still', async () => {
    await show({ still: true, calm: true });
    expect(scene.mounts).toHaveLength(1);
    expect(scene.mounts[0]!.still).toBe(true);
  });

  it('the list view has no scene', async () => {
    await show();
    await act(async () => [...host.querySelectorAll<HTMLButtonElement>('.harbor-view-switch button')][1]!.click());
    expect(sea().querySelector('.harbor-scene')).toBeNull();
    expect(scene.dispose).toHaveBeenCalled();
  });
});

describe('Harbor Lobby Lite and no WebGL', () => {
  it('Lite never mounts a scene and shows the pictures', async () => {
    await show({ lite: true });
    expect(scene.mounts).toHaveLength(0);
    expect(sea().querySelector('.harbor-scene')).toBeNull();
    expect(sea().dataset.scene).toBe('lite');
    expect(host.querySelectorAll('.harbor-island-art').length).toBe(4);
  });

  it('a browser without WebGL never mounts a scene', async () => {
    resetWebglCheck();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    await show();
    expect(scene.mounts).toHaveLength(0);
    expect(sea().dataset.scene).toBe('fallback');
  });
});

describe('Harbor Lobby on a phone with many courses', () => {
  it('nine courses stacked: a taller zig-zag sea, told to the 3D scene; four keep the approved sea', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: /max-width/.test(query), addEventListener() {}, removeEventListener() {} }));
    const base = harbourMap();
    const extra = Array.from({ length: 5 }, (_, i) => ({ id: `x${i}`, slug: `posn-${i}`, title: { en: `Extra ${i}`, th: `Extra ${i}` } }));
    const many: CourseMap = { ...base, courses: [...base.courses, ...extra],
      modules: [...base.modules, ...extra.map(c => ({ id: `m-${c.id}`, courseId: c.id, title: { en: 'W', th: 'W' }, sortOrder: 1 }))],
      lessons: [...base.lessons, ...extra.map(c => lesson(`${c.id}1`, c.id, 1, 'ready'))] };
    await act(async () => root.render(h(MemoryRouter, null, h(HarborLobby, { map: many, classId: 'cls', t: studentEn, calm: false, sideQuests: null }))));
    await act(async () => { await Promise.resolve(); });
    expect(sea().dataset.tall).toBe('true');
    expect(sea().style.getPropertyValue('--sea-rows')).toBe('5');
    expect((scene.mounts.at(-1) as { tall?: boolean }).tall).toBe(true);
    await show();
    expect(sea().dataset.tall).toBeUndefined();
  });
});

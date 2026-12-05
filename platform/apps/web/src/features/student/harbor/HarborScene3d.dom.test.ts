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
  select: vi.fn(), setPaused: vi.fn(), dispose: vi.fn(), focus: vi.fn(),
  sail: vi.fn(() => Promise.resolve()),
}));
vi.mock('./harborScene', () => ({
  mountHarbor: (host: HTMLElement, init: { courses: { id: string; slug: string }[]; selected: string; still: boolean }, cb: Cb) => {
    scene.mounts.push(init); scene.cb = cb; host.dataset.state = 'loading';
    return { select: scene.select, sail: scene.sail, setPaused: scene.setPaused, focus: scene.focus, dispose: scene.dispose };
  },
}));

const course = (id: string, slug: string, en: string) => ({ id, slug, title: { en, th: en } });
const lesson = (id: string, courseId: string, sortOrder: number, state: MapLesson['state']): MapLesson =>
  ({ id, slug: `${courseId}-${sortOrder}`, title: { en: `L ${id}`, th: `บท ${id}` }, courseId, moduleId: `m-${courseId}`, sortOrder, state });
/** Owner #10624: the Lobby sea's three courses, plus Luau which the learner also has (never drawn here). */
function harbourMap(): CourseMap {
  const all = [course('hk', 'hkico-papers', 'HKICO papers'), course('ck', 'coding-knight', 'Coding Knight'), course('ma', 'mars', 'Mars Base'), course('lu', 'luau', 'Luau Lab')];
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
  scene.mounts = []; scene.cb = undefined; scene.select.mockClear(); scene.sail.mockClear(); scene.dispose.mockClear(); scene.focus.mockClear();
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
    expect(scene.mounts[0]!.courses.map(item => item.slug)).toEqual(['coding-knight', 'mars', 'hkico-papers']);
    expect(scene.mounts[0]!.selected).toBe('ck');
    expect(scene.mounts[0]!.still).toBe(false);
  });

  it('when the scene is ready, the sea switches to 3D and the island buttons stand at the projected anchors', async () => {
    await show();
    await act(async () => { scene.cb!.onState('ready'); scene.cb!.onAnchors([{ id: 'ck', x: 27, y: 30, w: 16 }, { id: 'ma', x: 76, y: 38, w: 15 }, { id: 'hk', x: 52, y: 76, w: 14 }]); });
    expect(sea().dataset.scene).toBe('ready');
    const hk = host.querySelector('.harbor-island[data-course="hkico-papers"]')!.closest('li')!;
    expect(hk.style.getPropertyValue('--x')).toBe('52%');
    expect(hk.style.getPropertyValue('--y')).toBe('76%');
    // The tap box is the island's own projected width, so neighbours do not cover each other.
    expect(hk.style.getPropertyValue('--island-w')).toBe('14%');
    expect(islands().every(button => button.tagName === 'BUTTON' && button.hasAttribute('aria-pressed'))).toBe(true);
  });

  it('Owner #10624: choosing an island flies the camera in; the Back button, Esc or a tap on open sea fly back out', async () => {
    await show();
    await act(async () => { scene.cb!.onState('ready'); });
    const marsButton = () => host.querySelector<HTMLButtonElement>('.harbor-island[data-course="mars"]')!;
    await act(async () => marsButton().click());
    expect(scene.focus).toHaveBeenLastCalledWith('ma');
    expect(sea().dataset.focus).toBe('mars');
    const back = host.querySelector<HTMLButtonElement>('.harbor-back')!;
    expect(back.textContent).toContain(studentEn.harborBack);
    await act(async () => back.click());
    expect(scene.focus).toHaveBeenLastCalledWith(null);
    expect(sea().dataset.focus).toBeUndefined();
    // Esc.
    await act(async () => marsButton().click());
    expect(sea().dataset.focus).toBe('mars');
    await act(async () => { dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    expect(sea().dataset.focus).toBeUndefined();
    // A tap on open sea.
    await act(async () => marsButton().click());
    await act(async () => sea().click());
    expect(sea().dataset.focus).toBeUndefined();
    // A second tap on the island it flew to also flies back out.
    await act(async () => marsButton().click());
    await act(async () => marsButton().click());
    expect(scene.focus).toHaveBeenLastCalledWith(null);
  });

  it('choosing an island tells the scene, and Start sails the 3D boat before opening the lesson', async () => {
    await show();
    await act(async () => { scene.cb!.onState('ready'); });
    await act(async () => host.querySelector<HTMLButtonElement>('.harbor-island[data-course="hkico-papers"]')!.click());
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
    expect(host.querySelectorAll('.harbor-island-art').length).toBe(3);
    expect(islands()).toHaveLength(3);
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
    expect(host.querySelectorAll('.harbor-island-art').length).toBe(3);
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
  it('nine courses on a phone still draw only the three Lobby islands on the ordinary sea (never the tall zig-zag)', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: /max-width/.test(query), addEventListener() {}, removeEventListener() {} }));
    const base = harbourMap();
    const extra = Array.from({ length: 5 }, (_, i) => ({ id: `x${i}`, slug: `posn-${i}`, title: { en: `Extra ${i}`, th: `Extra ${i}` } }));
    const many: CourseMap = { ...base, courses: [...base.courses, ...extra],
      modules: [...base.modules, ...extra.map(c => ({ id: `m-${c.id}`, courseId: c.id, title: { en: 'W', th: 'W' }, sortOrder: 1 }))],
      lessons: [...base.lessons, ...extra.map(c => lesson(`${c.id}1`, c.id, 1, 'ready'))] };
    await act(async () => root.render(h(MemoryRouter, null, h(HarborLobby, { map: many, classId: 'cls', t: studentEn, calm: false, sideQuests: null }))));
    await act(async () => { await Promise.resolve(); });
    expect(sea().dataset.tall).toBeUndefined();
    expect(islands()).toHaveLength(3);
    expect((scene.mounts.at(-1) as { tall?: boolean }).tall).toBe(false);
  });
});

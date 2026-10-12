import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { FakeDocument, FakeNode, reactProps } from '../../auth/fake-dom';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import { IslandChart, LessonPath } from './IslandChart';
import type { MapLesson, LessonState } from '../courseMapModel';

const mocks = vi.hoisted(() => ({ prefs: { lite: false, reducedMotion: false }, dispose: vi.fn(), setPaused: vi.fn(), update: vi.fn(), mount: vi.fn(), fail: false,
  bounds: { top: 100, height: 500 }, scroll: vi.fn() }));
vi.mock('../../../lib/devicePrefs', () => ({ useDevicePrefs: () => mocks.prefs }));
vi.mock('../LearnerLink', () => ({ LearnerLink: ({ to, lessonKind: _kind, ...props }: { to: string; lessonKind?: string }) => createElement('a', { ...props, href: to }) }));
vi.mock('./scene', () => ({ mountChart: (...args: unknown[]) => { mocks.mount(...args); (args[mocks.fail ? 4 : 3] as () => void)(); return { dispose: mocks.dispose, setPaused: mocks.setPaused, update: mocks.update }; } }));
const lesson = (id: string, state: LessonState): MapLesson => ({ id, state, moduleId: 'u1', slug: id, title: { en: id, th: id }, courseId: 'c1', sortOrder: 1 });
const find = (node: FakeNode, check: (n: FakeNode) => boolean): FakeNode | null => check(node) ? node : node.childNodes.reduce<FakeNode | null>((hit, child) => hit ?? find(child, check), null);
class ChartDocument extends FakeDocument {
  createElement(tag: string) {
    const node = super.createElement(tag);
    Object.assign(node, { style: { setProperty() {}, removeProperty() {} }, dataset: {}, getBoundingClientRect: () => mocks.bounds, scrollIntoView: mocks.scroll });
    // React's native select implementation reads options before attaching event handlers.
    if (tag === 'select') Object.defineProperty(node, 'options', { get: () => node.childNodes.filter(child => child.nodeName === 'OPTION') });
    if (tag === 'option') Object.defineProperty(node, 'value', { get: () => node.attributes.value ?? node.textContent });
    return node;
  }
}
let root: Root, container: FakeNode, frames: Map<number, FrameRequestCallback>, learner = 0;
let rows: MapLesson[];
beforeEach(() => {
  vi.useFakeTimers(); vi.clearAllMocks(); mocks.prefs.lite = false; mocks.prefs.reducedMotion = false; mocks.fail = false; learner++;
  mocks.bounds = { top: 100, height: 500 };
  rows = [lesson('open', 'current'), lesson('locked', 'locked')];
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('window', { event: undefined, innerHeight: 844, HTMLIFrameElement: class {} }); vi.stubGlobal('document', { hidden: false });
  frames = new Map(); let id = 0;
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => { frames.set(++id, fn); return id; });
  vi.stubGlobal('cancelAnimationFrame', (key: number) => frames.delete(key));
  container = new ChartDocument().createElement('div'); root = createRoot(container as unknown as HTMLElement);
});
afterEach(async () => { await act(async () => root.unmount()); vi.useRealTimers(); vi.unstubAllGlobals(); });
const show = (locale: 'en' | 'th' = 'en', friend: 'wun' | 'tao' = 'wun', active = 'u1') => act(async () => root.render(createElement(MemoryRouter, {}, createElement(IslandChart, {
  modules: [{ id: 'u1', courseId: 'c1', sortOrder: 1, title: { en: 'Unit one', th: 'หน่วยหนึ่ง' } }], lessons: rows,
  learner: `synthetic-${learner}`, classId: 'class B', active, locale, friend, t: locale === 'en' ? studentEn : studentTh,
}))));
const frame = () => act(async () => { const current = [...frames.values()]; frames.clear(); current.forEach(fn => fn(0)); });
describe('real controls before decorative renderer', () => {
  it('keeps unit links/class context immediately, mounts after two frames, pauses and disposes', async () => {
    await show(); expect(mocks.mount).not.toHaveBeenCalled();
    expect(find(container, n => n.nodeName === 'A' && n.textContent.includes('Unit one'))!.attributes.href).toBe('/learn/courses?unit=u1&class=class+B');
    await frame(); expect(mocks.mount).not.toHaveBeenCalled(); await frame(); expect(mocks.mount).toHaveBeenCalledTimes(1);
    const button = find(container, n => n.nodeName === 'BUTTON')!;
    await act(async () => { (reactProps(button).onClick as () => void)(); }); expect(mocks.setPaused).toHaveBeenLastCalledWith(true);
    mocks.prefs.reducedMotion = true; await show(); expect(mocks.dispose).toHaveBeenCalledTimes(1); expect(frames.size).toBe(0);
  });
  it.each(['lite', 'reducedMotion'] as const)('%s never starts a renderer and retains Thai unit controls', async key => {
    mocks.prefs[key] = true; await show('th'); expect(mocks.mount).not.toHaveBeenCalled(); expect(frames.size).toBe(0);
    expect(container.textContent).toContain('หน่วยหนึ่ง'); expect(container.textContent).toContain(studentTh.chartBoat);
  });
  it('keeps DOM controls after failure and never retries an unmounted scene', async () => {
    mocks.fail = true; await show(); await frame(); await frame();
    expect(container.textContent).toContain('Unit one'); expect(mocks.dispose).toHaveBeenCalledTimes(1);
    await act(async () => vi.advanceTimersByTime(30_000)); expect(mocks.mount).toHaveBeenCalledTimes(1);
  });
  it('does not invent an initial change; motion ends at 900 ms while the readable message remains', async () => {
    await show();
    expect(find(container, n => n.attributes.role === 'status')!.textContent).toBe('');
    rows = [lesson('open', 'completed'), lesson('locked', 'ready')]; await show();
    expect(find(container, n => n.attributes.role === 'status')!.textContent).toBe(studentEn.chartCompleted(1));
    expect(find(container, n => n.attributes['data-change'] === 'true')).not.toBeNull();
    await act(async () => vi.advanceTimersByTime(900)); expect(find(container, n => n.attributes.role === 'status')!.textContent).toBe(studentEn.chartCompleted(1));
    expect(find(container, n => n.attributes['data-change'] === 'true')).toBeNull();
    rows = [...rows]; await show(); expect(find(container, n => n.attributes.role === 'status')!.textContent).toBe('');
  });
  it('gives a locked lesson a focusable explanation action and preserves the open class link', async () => {
    await act(async () => root.render(createElement(LessonPath, { lessons: rows, classId: 'class B', locale: 'th', friend: 'wun', t: studentTh, currentId: 'open', kind: () => 'luau' })));
    const button = find(container, n => n.nodeName === 'BUTTON')!;
    expect(button.attributes.disabled).toBeUndefined(); expect(button.attributes['aria-expanded']).toBe('false');
    expect(find(container, n => n.nodeName === 'A')!.attributes.href).toBe('/learn/lesson/open?class=class%20B');
    await act(async () => { (reactProps(button).onClick as () => void)(); });
    expect(button.attributes['aria-describedby']).toBe('lesson-lock-locked');
    expect(button.attributes['aria-expanded']).toBe('true');
    expect(find(container, n => n.attributes.role === 'status')!.textContent).toBe(studentTh.notOpen);
    expect(find(container, n => n.nodeName === 'A' && n.attributes.href?.includes('locked'))).toBeNull();
    expect(find(container, n => n.attributes.class === 'trail-island')!.attributes['aria-hidden']).toBe('true');
  });
  it('offers a class-preserving overview and a native unit picker while focused', async () => {
    await show();
    const back = find(container, n => n.nodeName === 'A' && n.attributes.class === 'island-all')!;
    expect(back.textContent).toContain(studentEn.chartOverview);
    expect(back.attributes.href).toBe('/learn/courses?class=class+B');
    expect(find(container, n => n.nodeName === 'SELECT')).not.toBeNull();
    expect(find(container, n => n.attributes['data-focused'] === 'true')).not.toBeNull();
    expect(find(container, n => n.nodeName === 'A' && n.attributes.class === 'island-stop')!.attributes['aria-current']).toBe('page');
  });
  it('keeps the map actor and its visible key stable when another module suggests a different friend', async () => {
    rows = [{ ...lesson('open', 'ready'), slug: 'posn-2560-q1' }];
    await show('en', 'wun'); await frame(); await frame();
    const key = find(container, n => n.attributes.class === 'chart-key')!;
    const portrait = find(key, n => n.nodeName === 'IMG')!.attributes.src;
    await show('en', 'tao');
    expect(mocks.mount).toHaveBeenCalledTimes(1); expect(mocks.dispose).not.toHaveBeenCalled();
    expect(find(key, n => n.nodeName === 'IMG')!.attributes.src).toBe(portrait);
  });
  it('does not invent an island host for the Luau world or unknown content', async () => {
    for (const slug of ['find-the-platform', 'future-course-lesson']) {
      rows = [{ ...lesson('open', 'ready'), slug }];
      await show('en', 'wun');
      const key = find(container, n => n.attributes.class === 'chart-key')!;
      expect(find(key, n => n.nodeName === 'IMG')).toBeNull();
      expect(key.textContent).not.toContain(studentEn.chartFriend);
      const summary = find(container, n => n.attributes.class === 'island-lesson-summary')!;
      expect(summary.textContent).toContain(studentEn.courseDestinationLessons(1));
      expect(summary.textContent).toContain('open');
    }
  });
  it.each(['lite', 'reducedMotion'] as const)('reveals an offscreen selected island once in %s, without refetch scrolling or changing focus', async preference => {
    mocks.prefs[preference] = true;
    await show('en', 'wun', '');
    const link = find(container, n => n.nodeName === 'A' && n.attributes.class === 'island-stop')!;
    link.focus();
    mocks.bounds = { top: -378, height: 500 };
    await show('en', 'wun', 'u1'); await frame();
    expect(mocks.scroll).toHaveBeenCalledExactlyOnceWith({ block: 'center', behavior: 'instant' });
    expect(container.ownerDocument!.activeElement).toBe(link);
    rows = [...rows]; await show('en', 'wun', 'u1'); await frame();
    expect(mocks.scroll).toHaveBeenCalledTimes(1);
    mocks.bounds = { top: 100, height: 1080 };
    await show('en', 'wun', ''); await frame();
    expect(mocks.scroll).toHaveBeenCalledTimes(1);
    mocks.bounds = { top: 100, height: 500 };
    await show('en', 'wun', 'u1'); await frame();
    expect(mocks.scroll).toHaveBeenCalledTimes(1);
    mocks.bounds = { top: -300, height: 1080 };
    await show('en', 'wun', ''); await frame();
    expect(mocks.scroll).toHaveBeenLastCalledWith({ block: 'start', behavior: 'instant' });
    expect(mocks.scroll).toHaveBeenCalledTimes(2);
  });
});

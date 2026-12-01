import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeDocument, FakeNode, reactProps } from '../../auth/fake-dom';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import { desertSignStep } from './model';
import type { ChartAnchor } from './scene';
import type { CourseMap, MapLesson, MapModule } from '../courseMapModel';

// C10b r2 (Relief's code review of b42ddb2c): the HKICO desert signs on the live 3D map, the module map (IslandChart,
// hkico-python) and the all-courses map (CourseChart). The scene is a stand-in that reports a 360 x 570 phone map.
const mounts: { options: Record<string, unknown> }[] = [];
let anchorsFor: (ids: string[]) => ChartAnchor[] = () => [];
vi.mock('../../../lib/devicePrefs', () => ({ useDevicePrefs: () => ({ lite: false, reducedMotion: false }), calm: () => false }));
vi.mock('@algorithmics/stage3d', async original => ({ ...(await original<Record<string, unknown>>()), pageLook: () => 'cel' }));
vi.mock('./scene', () => ({
  mountChart: (host: FakeNode, _friend: string, view: { units: { id: string }[] }, ready: () => void, _failed: () => void,
    anchors: (points: ChartAnchor[]) => void, _arrive: (id: string) => void, options: Record<string, unknown>) => {
    mounts.push({ options });
    Object.assign(host, { clientWidth: 360, clientHeight: 570 });
    ready(); anchors(anchorsFor(view.units.map(unit => unit.id)));
    return { update() {}, setPaused() {}, dispose() {}, zoom() {}, turn() {}, reset() {} };
  },
}));
const { IslandChart } = await import('./IslandChart');
const { CourseChart } = await import('./CourseChart');

const find = (node: FakeNode, check: (n: FakeNode) => boolean): FakeNode[] => [...(check(node) ? [node] : []), ...node.childNodes.flatMap(child => find(child, check))];
const byClass = (node: FakeNode, name: string) => find(node, n => n.attributes.class?.split(' ').includes(name) ?? false);
class ChartDocument extends FakeDocument {
  createElement(tag: string) {
    const node = super.createElement(tag);
    // The kit map measures its signs (useShortStops); this stand-in DOM has no layout, so nothing is measured.
    const style: Record<string, unknown> = { setProperty(key: string, value: string) { style[key] = value; }, removeProperty(key: string) { delete style[key]; }, getPropertyValue: () => '' };
    Object.assign(node, { style,
      getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }), querySelectorAll: () => [], querySelector: () => null, closest: () => null });
    // The sea's stage reports the size a test asks for (stageBox); any other node keeps what is set on it.
    const own: Record<string, number> = {};
    for (const key of ['clientWidth', 'clientHeight'] as const) Object.defineProperty(node, key, { configurable: true,
      get: () => own[key] ?? (node.attributes.class === 'course-sea-stage' ? stageBox[key] : undefined), set: (value: number) => { own[key] = value; } });
    return node;
  }
}
const topOf = (node: FakeNode) => parseFloat((node as unknown as { style: { top: string } }).style.top);
let root: Root, container: FakeNode;
let stageBox = { clientWidth: 0, clientHeight: 0 };
beforeEach(() => {
  mounts.length = 0; stageBox = { clientWidth: 0, clientHeight: 0 };
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, requestAnimationFrame: () => 0, cancelAnimationFrame() {}, addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal('document', { hidden: false });
  container = new ChartDocument().createElement('div'); root = createRoot(container as unknown as HTMLElement);
});
afterEach(async () => { await act(async () => root.unmount()); vi.unstubAllGlobals(); });
const settle = () => act(async () => { for (let i = 0; i < 5; i++) await new Promise(resolve => setTimeout(resolve, 0)); });
// Close together, overlapping in x: how grouped stops (or a turned map) land on a phone.
const close = (ids: string[]) => ids.map((id, index) => ({ id, x: 44 + index * 5, y: 40 + index * 3, detailed: true, cx: 44 + index * 5, cy: 40 + index * 3, w: 14 }));

const lesson = (id: string, moduleId: string, state: MapLesson['state'], courseId = 'c-py'): MapLesson => ({ id, slug: id, moduleId, courseId, state, sortOrder: 0, title: { en: id, th: id } });
const modules: MapModule[] = [
  { id: 'm1', courseId: 'c-py', sortOrder: 1, title: { en: 'Variables', th: 'ตัวแปร' } },
  { id: 'm2', courseId: 'c-py', sortOrder: 2, title: { en: 'Choices', th: 'ทางเลือก' } },
  { id: 'm5', courseId: 'c-py', sortOrder: 5, title: { en: 'Projects', th: 'โครงงาน' } },
];
const rows = [lesson('hkico-py1-l1', 'm1', 'completed'), lesson('hkico-py2-l1', 'm2', 'current'), lesson('hkico-py2-l2', 'm2', 'locked'), lesson('hkico-py5-l1', 'm5', 'locked')];

describe('the HKICO module map signs (IslandChart, hkico-python)', () => {
  it.each(['en', 'th'] as const)('names the place, topic and lessons done, says where Pong is, and sets off without a boat in %s', async locale => {
    const t = locale === 'en' ? studentEn : studentTh;
    anchorsFor = close;
    await act(async () => root.render(createElement(MemoryRouter, {}, createElement(IslandChart, {
      modules, lessons: rows, courseSlug: 'hkico-python', learner: 'synthetic-desert', classId: 'class B', courseId: 'c-py', active: '', locale, friend: 'wun', t,
    }))));
    await settle();
    expect(mounts.at(-1)!.options.desert).toBe(true);
    const signs = byClass(container, 'desert-sign');
    expect(signs.map(sign => sign.attributes['data-sign-state'])).toEqual(['done', 'current', 'ahead']);
    expect(signs.map(sign => byClass(sign, 'desert-sign-place')[0]!.textContent)).toEqual([t.desertPlaces.camp, t.desertPlaces.tent, t.desertPlaces.yard]);
    expect(byClass(signs[1]!, 'desert-sign-count')[0]!.textContent).toBe(t.doneOf(0, 2));
    expect(signs[0]!.attributes['aria-label']).toBe(`${t.desertPlaces.camp}: ${modules[0]!.title[locale]}, ${t.doneOf(1, 1)}`);
    expect(signs[1]!.attributes['aria-label']).toBe(`${t.desertPlaces.tent}: ${modules[1]!.title[locale]}, ${t.doneOf(0, 2)}. ${t.pongHere}`);
    expect(signs.filter(sign => sign.attributes['aria-label']!.includes(t.pongHere))).toHaveLength(1);
    // A three-line sign apart on a 360 x 570 phone map (Relief: 10% was 57px, shorter than one sign).
    const tops = signs.map(topOf).sort((a, b) => a - b), step = desertSignStep(570, 360);
    for (let i = 1; i < tops.length; i++) expect(tops[i]! - tops[i - 1]!).toBeGreaterThanOrEqual(step - 1e-9);
    expect(byClass(container, 'voyage-drag-hint')[0]!.textContent).toContain(t.desertHint);
    // Pick a place, come back to the map: the marked place offers Set off, with no sailboat.
    await act(async () => { (reactProps(signs[2]!).onClick as () => void)(); });
    await act(async () => { (reactProps(byClass(container, 'module-voyage-back')[0]!).onClick as () => void)(); });
    const button = byClass(container, 'sea-map-sail')[0]!;
    expect(button.textContent).toContain(t.setOff); expect(button.textContent).not.toContain(t.setSail);
    expect(find(button, node => node.attributes['data-icon'] === 'set-off')).toHaveLength(1);
    expect(find(button, node => node.attributes['data-icon'] === 'sail')).toHaveLength(0);
  });
});

// MAP part 2 (Owner 13 Nov GO): the all-courses sea is on the kit map, so its signs are kit MapStops, not desert signs.
describe('the all-courses map signs (CourseChart on the kit map)', () => {
  const courses = [
    { id: 'c-posn', slug: 'posn', title: { en: 'POSN', th: 'สอวน.' } },
    { id: 'c-sc', slug: 'hkico-scratch', title: { en: 'HKICO Scratch', th: 'HKICO Scratch' } },
    { id: 'c-bl', slug: 'hkico-blockly', title: { en: 'HKICO Blockly', th: 'HKICO Blockly' } },
    { id: 'c-py', slug: 'hkico-python', title: { en: 'HKICO Python', th: 'HKICO Python' } },
  ] as CourseMap['courses'];
  const lessons = [lesson('p1', 'mp', 'locked', 'c-posn'), lesson('s1', 'ms', 'completed', 'c-sc'), lesson('b1', 'mb', 'current', 'c-bl'), lesson('y1', 'my', 'locked', 'c-py')];
  const show = (locale: 'en' | 'th') => act(async () => root.render(createElement(MemoryRouter, {}, createElement(CourseChart, {
    courses, modules: [], lessons, classId: 'class B', locale, t: locale === 'en' ? studentEn : studentTh,
  }))));
  it.each(['en', 'th'] as const)('signs every course by state in words, names the HKICO places, and sets off or sets sail in %s', async locale => {
    const t = locale === 'en' ? studentEn : studentTh;
    // Each island keyed by its course, so the order on the sea (the Owner's: HKICO first) does not move them.
    anchorsFor = () => [{ id: 'c-posn', x: 20, y: 20, detailed: true, cx: 20, cy: 20, w: 14 }, ...close(['c-sc', 'c-bl', 'c-py'])];
    await show(locale); await settle();
    // The 3D sea floats each island a little (scene option lift), on the sea ground of the kit frame.
    expect(mounts.at(-1)!.options.lift).toBe(true);
    expect(byClass(container, 'kit-map')[0]!.attributes['data-ground']).toBe('sea');
    const signs = byClass(container, 'kit-map-stop');
    // The Owner's order (rule 2): HKICO Python, Blockly, Scratch, then POSN.
    expect(signs.map(sign => sign.attributes['data-stop'])).toEqual(['c-py', 'c-bl', 'c-sc', 'c-posn']);
    expect(signs.map(sign => sign.attributes['data-state'])).toEqual(['locked', 'now', 'done', 'locked']);
    // A course sign names the course, not an unrelated desert-place subtitle. Count and state are each said once.
    const details = (sign: FakeNode) => byClass(sign, 'kit-map-stop-detail').map(node => node.textContent);
    expect(signs.map(sign => byClass(sign, 'kit-map-stop-place')[0]!.textContent)).toEqual([...courses].reverse().map(course => course.title[locale]));
    expect(signs.map(details)).toEqual([t.doneOf(0, 1), t.doneOf(0, 1), t.doneOf(1, 1), t.doneOf(0, 1)].map(count => [count]));
    // The sand island's front signs lean outward on their tails (left one left, right one right); the middle one and the
    // sea's own island keep the plain lean, so the stop at the back shows between them.
    const lean = (sign: FakeNode) => (sign as unknown as { style: Record<string, string> }).style['--kit-map-align'];
    expect(signs.map(lean)).toEqual(['12%', '49%', '88%', '20%']);
    // Their tails stand on their islands' outer shoulders (0.3 of the island's width out), widening the gap at the back.
    const left = (sign: FakeNode) => +parseFloat((sign as unknown as { style: Record<string, string> }).style.left).toFixed(2);
    expect(signs.map(left)).toEqual([58.2, 49, 39.8, 20]);
    // The state is said in words, not by colour alone; only the current course is "here".
    expect(byClass(signs[1]!, 'kit-sr')[0]!.textContent).toBe(t.exp.stopNow);
    expect(byClass(signs[3]!, 'kit-sr')[0]!.textContent).toContain(t.stateLocked);
    expect(signs.filter(sign => sign.attributes['aria-current'] === 'location')).toHaveLength(1);
    // Where Pong is comes circled first: an HKICO stop sets off; a circled sea island sets sail.
    expect(byClass(container, 'kit-map-go')[0]!.textContent).toContain(t.setOff);
    await act(async () => { (reactProps(signs[3]!).onClick as () => void)(); });
    expect(byClass(container, 'kit-map-go')[0]!.textContent).toContain(t.setSail);
    expect(byClass(container, 'kit-map-go')[0]!.textContent).not.toContain(t.setOff);
    // Every course card is also one direct link to its modules, class kept.
    const links = byClass(container, 'course-sea-open');
    expect(links.map(link => link.attributes.href)).toEqual(['c-py', 'c-bl', 'c-sc', 'c-posn'].map(id => `/learn/courses?course=${id}&class=class+B`));
  });
  it('leans a sign away from another course\'s islands just above it on the 3D sea (a 1366 laptop)', async () => {
    stageBox = { clientWidth: 1118, clientHeight: 405 };
    // POSN's islands stand just above HKICO Python's place at the back of the sand island, a little to the left.
    const spot = (id: string, x: number, y: number) => ({ id, x, y, detailed: true, cx: x, cy: y, w: 14 });
    anchorsFor = () => [spot('c-posn', 27, 42), spot('c-sc', 23, 70), spot('c-bl', 35, 70), spot('c-py', 29, 64)];
    await show('en'); await settle();
    const lean = (sign: FakeNode) => (sign as unknown as { style: Record<string, string> }).style['--kit-map-align'];
    // HKICO Python leans right, off POSN's islands; Scratch leans left and Blockly right, as the sand island's front signs.
    expect(byClass(container, 'kit-map-stop').map(lean)).toEqual(['12%', '12%', '88%', '27%']);
    // A sign that leans away moves its tail to its island's far shoulder (0.3 of the island's width), so it clears the
    // islands above whole (here all three sand signs have POSN's islands above them); POSN's own sign stays in the middle.
    const left = (sign: FakeNode) => parseFloat((sign as unknown as { style: Record<string, string> }).style.left);
    expect(byClass(container, 'kit-map-stop').map(left).map(x => +x.toFixed(2))).toEqual([29 + .3 * 14, 35 + .3 * 14, 23 - .3 * 14, 27].map(x => +x.toFixed(2)));
  });
  it('shows a phone a vertical course list: no 3D scene and no overlapping map pins', async () => {
    stageBox = { clientWidth: 343, clientHeight: 525 };
    anchorsFor = close;
    await show('en'); await settle();
    expect(mounts).toHaveLength(0);
    // Phase 1 (1 Dec gate, 320 and 375 px): eight pins piled up on a narrow chart, so a phone lists one course per row.
    const list = byClass(container, 'course-sea-list');
    expect(list).toHaveLength(1);
    expect(byClass(container, 'course-sea-stage')).toHaveLength(0);
    expect(byClass(container, 'kit-map-stop')).toHaveLength(0);
    expect(list[0]!.textContent).toContain(courses.find(course => course.id === 'c-py')!.title.en);
    expect(list[0]!.textContent).toContain(courses.find(course => course.id === 'c-posn')!.title.en);
    // A tablet keeps the 3D sea.
    stageBox = { clientWidth: 546, clientHeight: 540 };
    await act(async () => root.unmount()); root = createRoot(container as unknown as HTMLElement);
    await show('en'); await settle();
    expect(mounts.length).toBeGreaterThan(0);
  });
});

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
vi.mock('../../../lib/devicePrefs', () => ({ useDevicePrefs: () => ({ lite: false, reducedMotion: false }) }));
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
    Object.assign(node, { style: { setProperty() {}, removeProperty() {} } });
    return node;
  }
}
const topOf = (node: FakeNode) => parseFloat((node as unknown as { style: { top: string } }).style.top);
let root: Root, container: FakeNode;
beforeEach(() => {
  mounts.length = 0;
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, requestAnimationFrame: () => 0, cancelAnimationFrame() {} });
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

describe('the all-courses map signs (CourseChart)', () => {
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
  it.each(['en', 'th'] as const)('gives the three grouped HKICO stops desert signs a full sign apart, Pong at the current one, in %s', async locale => {
    const t = locale === 'en' ? studentEn : studentTh;
    anchorsFor = ids => [{ id: ids[0]!, x: 20, y: 20, detailed: true, cx: 20, cy: 20, w: 14 }, ...close(ids.slice(1))];
    await show(locale); await settle();
    const signs = byClass(container, 'desert-sign');
    expect(signs.map(sign => byClass(sign, 'desert-sign-place')[0]!.textContent)).toEqual([t.desertPlaces.camp, t.desertPlaces.oasis, t.desertPlaces.workshop]);
    expect(signs.map(sign => sign.attributes['data-sign-state'])).toEqual(['done', 'current', 'ahead']);
    expect(signs[1]!.attributes['aria-label']).toBe(`${t.desertPlaces.oasis}: HKICO Blockly, ${t.doneOf(0, 1)}. ${t.pongHere}`);
    expect(signs[2]!.attributes['aria-label']).not.toContain(t.pongHere);
    const tops = signs.map(topOf).sort((a, b) => a - b), step = desertSignStep(570, 360);
    for (let i = 1; i < tops.length; i++) expect((tops[i]! - tops[i - 1]!) / 100 * 570).toBeGreaterThanOrEqual(step / 100 * 570 - 1e-6);
    // A marked HKICO stop sets off without a boat; a marked sea island still sets sail.
    const back = async () => act(async () => { (reactProps(byClass(container, 'module-voyage-back')[0]!).onClick as () => void)(); });
    await act(async () => { (reactProps(signs[2]!).onClick as () => void)(); }); await back();
    let button = byClass(container, 'sea-map-sail')[0]!;
    expect(button.textContent).toContain(t.setOff); expect(find(button, node => node.attributes['data-icon'] === 'set-off')).toHaveLength(1);
    const sea = byClass(container, 'module-voyage-markers')[0]!.childNodes.find(node => !node.attributes.class?.includes('desert-sign'))!;
    await act(async () => { (reactProps(sea).onClick as () => void)(); }); await back();
    button = byClass(container, 'sea-map-sail')[0]!;
    expect(button.textContent).toContain(t.setSail); expect(find(button, node => node.attributes['data-icon'] === 'sail')).toHaveLength(1);
  });
});

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { FakeDocument, FakeNode, reactProps } from '../../auth/fake-dom';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import { IslandChart, LessonPath } from './IslandChart';
import { lessonWaypointArt, lessonWaypointKey, moduleNarrativeKey, moduleStoryArt, moduleStoryKey } from './storyArt';
import { lessonPlate } from './learningArt';

it.each([[2, 'ck-l6', 'knightFrost'], [3, 'ck-l9', 'knightWorksheets']] as const)('module %i uses its own hero and story', (number, slug, narrative) => {
  const id = `e1900000-0000-4000-8000-00000000000${number}`;
  expect(moduleStoryKey(id, [])).toBe(`module-knight-${number}`);
  expect(moduleNarrativeKey(id, [slug])).toBe(narrative);
  const art = moduleStoryArt(id, [slug]);
  expect(art).toBeTruthy();
  expect(art).not.toBe(lessonPlate('ck-l1'));
  // Verify M2 resolves to module-knight-2, M3 resolves to module-knight-3
  expect(art).toContain(`module-knight-${number}`);
});
import type { MapLesson, LessonState } from '../courseMapModel';

vi.mock('../../../lib/devicePrefs', () => ({ useDevicePrefs: () => ({ lite: false, reducedMotion: true }) }));
vi.mock('../LearnerLink', () => ({ LearnerLink: ({ to, lessonKind: _kind, ...props }: { to: string; lessonKind?: string }) => createElement('a', { ...props, href: to }) }));
const lesson = (id: string, state: LessonState): MapLesson => ({ id, state, moduleId: 'u1', slug: id, title: { en: id, th: id }, courseId: 'c1', sortOrder: 1 });
const find = (node: FakeNode, check: (n: FakeNode) => boolean): FakeNode | null => check(node) ? node : node.childNodes.reduce<FakeNode | null>((hit, child) => hit ?? find(child, check), null);
const byClass = (node: FakeNode, name: string) => find(node, n => n.attributes.class?.split(' ').includes(name) ?? false);
class ChartDocument extends FakeDocument {
  createElement(tag: string) {
    const node = super.createElement(tag);
    Object.assign(node, { style: { setProperty() {}, removeProperty() {} } });
    return node;
  }
}
let root: Root, container: FakeNode, learner = 0;
let rows: MapLesson[];
beforeEach(() => {
  learner++; rows = [lesson('open', 'ready'), lesson('locked', 'locked')];
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {} }); vi.stubGlobal('document', { hidden: false });
  container = new ChartDocument().createElement('div'); root = createRoot(container as unknown as HTMLElement);
});
afterEach(async () => { await act(async () => root.unmount()); vi.unstubAllGlobals(); });
// Where the router is: auto-arrive navigates instead of showing a link (Owner 20 Oct 21:46).
const Probe = () => { const at = useLocation(); return createElement('i', { className: 'probe', 'data-at': at.pathname + at.search }); };
const show = (locale: 'en' | 'th' = 'en') => act(async () => root.render(createElement(MemoryRouter, {}, createElement(Probe), createElement(IslandChart, {
  modules: [{ id: 'u1', courseId: 'c1', sortOrder: 1, title: { en: 'Unit one', th: 'หน่วยหนึ่ง' } }], lessons: rows,
  learner: `synthetic-${learner}`, classId: 'class B', courseId: 'c1', active: '', locale, friend: 'wun', t: locale === 'en' ? studentEn : studentTh,
}))));
const path = (locale: 'en' | 'th' = 'en') => act(async () => root.render(createElement(LessonPath, {
  lessons: rows, classId: 'class B', locale, friend: 'wun', t: locale === 'en' ? studentEn : studentTh, currentId: 'open', kind: () => 'luau',
})));

describe('illustrated destinations and the story journey', () => {
  it('keeps a readable story and lesson access when reduced motion replaces the living island', async () => {
    rows = [{ ...lesson('posn-2560-q1', 'ready'), moduleId: 'e1310000-0000-4000-8000-000000000004' }];
    await path();
    expect(byClass(container, 'module-story-world')!.attributes['data-mode']).toBe('fallback');
    expect(byClass(container, 'module-story-canvas')).toBeNull();
    expect(byClass(container, 'module-story-pause')).toBeNull();
    expect(byClass(container, 'module-story-copy')!.textContent).toContain(studentEn.moduleStories.meadow.story);
    expect(byClass(container, 'module-story-start')!.attributes.href).toContain('/learn/lesson/posn-2560-q1');
  });
  it('selects task-related original waypoints and leaves unknown content neutral', () => {
    expect(lessonWaypointKey('posn-2560-q1')).toBe('longan');
    expect(lessonWaypointKey('posn-2564-q1')).toBe('garden');
    expect(lessonWaypointKey('posn-2564-q2')).toBe('train');
    expect(lessonWaypointKey('find-the-platform')).toBe('bridge');
    expect(lessonWaypointKey('touch-gate')).toBe('gate');
    expect(lessonWaypointKey('module-tools')).toBe('tools');
    expect(lessonWaypointKey('save-score')).toBe('save');
    expect(lessonWaypointKey('future-course-lesson')).toBeUndefined();
    expect(lessonWaypointArt('ck-l6')).toContain('prop-ice-block');
    expect(lessonWaypointArt('ck-l7')).toContain('prop-gold-key');
    expect(lessonWaypointArt('ck-l8')).toContain('prop-baby-dragon');
  });
  it.each(['en', 'th'] as const)('selects an island before entering its unchanged lesson journey in %s', async locale => {
    await show(locale);
    const button = byClass(container, 'module-island-choice')!;
    expect(button.attributes['aria-pressed']).toBe('false');
    expect(button.textContent).toContain((locale === 'en' ? studentEn : studentTh).doneOf(0, 2));
    expect(byClass(container, 'module-introduction')).toBeNull();
    expect(byClass(container, 'module-enter')).toBeNull();
    await act(async () => { (reactProps(button).onClick as () => void)(); });
    expect(byClass(container, 'module-introduction')!.attributes['data-arrived']).toBe('true');
    expect(button.attributes['aria-pressed']).toBe('true');
    // Arrived: straight into the island's lesson list, no story card or Explore button between.
    expect(byClass(container, 'module-enter')).toBeNull();
    expect(byClass(container, 'probe')!.attributes['data-at']).toBe('/learn/courses?course=c1&unit=u1&class=class+B');
    const back = byClass(container, 'module-voyage-back')!;
    await act(async () => { (reactProps(back).onClick as () => void)(); });
    expect(byClass(container, 'module-introduction')).toBeNull();
  });
  it('announces observed progress changes without inventing an initial completion', async () => {
    await show(); expect(find(container, n => n.attributes.role === 'status')!.textContent).toBe('');
    rows = [lesson('open', 'completed'), lesson('locked', 'ready')]; await show();
    expect(find(container, n => n.attributes.role === 'status')!.textContent).toBe(studentEn.chartCompleted(1));
  });
  it('preserves class context in story CTA and exposes only a focusable explanation for locked lessons', async () => {
    await path('th');
    expect(byClass(container, 'module-story-start')!.attributes.href).toBe('/learn/lesson/open?class=class+B&course=c1&unit=u1');
    const button = find(container, n => n.nodeName === 'BUTTON')!;
    expect(button.attributes.disabled).toBeUndefined(); expect(button.attributes['aria-expanded']).toBe('false');
    await act(async () => { (reactProps(button).onClick as () => void)(); });
    expect(button.attributes['aria-describedby']).toBe('lesson-lock-locked');
    expect(find(container, n => n.attributes.role === 'status')!.textContent).toBe(studentTh.notOpen);
    expect(find(container, n => n.nodeName === 'A' && n.attributes.href?.includes('/locked'))).toBeNull();
  });
  it('never offers a story start action when every lesson is locked', async () => {
    rows = [lesson('locked', 'locked')]; await path();
    expect(byClass(container, 'module-story-start')).toBeNull();
    expect(byClass(container, 'module-story-waiting')!.textContent).toBe(studentEn.nextWaiting);
  });
  it('highlights the selected module next lesson even when the global current lesson is elsewhere', async () => {
    rows = [lesson('garden-next', 'ready'), lesson('garden-later', 'ready')]; await path();
    const next = find(container, n => n.attributes['aria-current'] === 'step')!;
    expect(next.attributes.href).toBe('/learn/lesson/garden-next?class=class+B&course=c1&unit=u1');
    expect(byClass(container, 'module-story-start')!.attributes.href).toBe(next.attributes.href);
    expect(byClass(container, 'module-story-start')!.attributes['data-next']).toBe('true');
  });
  it('introduces both garden companions and does not evolve when hidden curriculum is missing', async () => {
    rows = [{ ...lesson('garden', 'completed'), moduleId: 'e1310000-0000-4000-8000-000000000005', slug: 'posn-2564-q1' }];
    await path();
    expect(byClass(container, 'module-story')!.attributes['data-form']).toBe('base');
    expect(byClass(container, 'module-story')!.textContent).toContain(studentEn.moduleStories.garden.title);
    expect(byClass(container, 'companion-growth-friends')!.textContent).toContain('Tumtum');
    expect(byClass(container, 'companion-growth-friends')!.textContent).toContain('Mok');
    expect(byClass(container, 'companion-growth')!.textContent).toContain('1 of 20 lessons completed');
  });
  it('shows evolved form only on authoritative completion and returns to base after progress refresh', async () => {
    rows = [{ ...lesson('train', 'completed'), moduleId: 'e1310000-0000-4000-8000-000000000006', slug: 'posn-2564-q2' }];
    await path(); expect(byClass(container, 'module-story')!.attributes['data-form']).toBe('evolved');
    expect(byClass(container, 'companion-growth')!.textContent).toContain(studentEn.companionEvolved);
    rows = [{ ...rows[0]!, state: 'ready' }]; await path();
    expect(byClass(container, 'module-story')!.attributes['data-form']).toBe('base');
  });
  it('uses a specific Luau mission without inventing a POSN companion', async () => {
    rows = [{ ...lesson('gate', 'ready'), moduleId: 'e1000000-0000-4000-8000-000000000003', slug: 'touch-gate' }];
    await path();
    expect(byClass(container, 'module-story')!.textContent).toContain(studentEn.moduleStories.luau3.title);
    expect(byClass(container, 'companion-growth')).toBeNull();
    expect(moduleNarrativeKey(rows[0]!.moduleId, ['touch-gate'])).toBe('luau3');
    expect(moduleStoryKey(rows[0]!.moduleId, ['touch-gate'])).toBe('module-luau-3');
    expect(moduleStoryKey('unknown', ['future-lesson'])).toBeUndefined();
  });
});

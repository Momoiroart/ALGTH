// @vitest-environment jsdom
// Owner #11777 on the Quest Picker: the first time, each new feature opens with a short cutscene and a hands-on tutorial
// (shared intro, features/student/intro). One at a time: the quest scroll, then Talk, then the course cards; each
// tutorial ends only when the learner really uses the control, and is remembered.
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import type { CourseMap, MapLesson } from '../courseMapModel';
import { intros } from '../intro/introMemory';
import { QuestPicker } from './QuestPicker';

const knight = { id: 'ck', slug: 'coding-knight', title: { en: 'Coding Knight', th: 'อัศวินนักโค้ด' } };
const luau = { id: 'lu', slug: 'luau', title: { en: 'Luau', th: 'Luau' } };
const m1 = { id: 'm1', courseId: 'ck', title: { en: 'Coding Knight Island', th: 'เกาะ Coding Knight' }, sortOrder: 1 };
const lessons: MapLesson[] = [
  { id: 'a', slug: 'ck-l1', title: { en: 'Quest a', th: 'ภารกิจ a' }, courseId: 'ck', moduleId: 'm1', sortOrder: 1, state: 'ready' },
  { id: 'b', slug: 'ck-l2', title: { en: 'Quest b', th: 'ภารกิจ b' }, courseId: 'ck', moduleId: 'm1', sortOrder: 2, state: 'locked' },
];
const map: CourseMap = { classes: [{ id: 'B', name: 'Class B', courseIds: ['ck', 'lu'] }], elsewhere: [], courses: [knight, luau], modules: [m1], lessons, byClass: new Map([['B', lessons]]) };
const FEATURES = ['quest.scroll', 'quest.talk', 'quest.course-switcher'];

let host: HTMLDivElement; let root: Root;
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); FEATURES.forEach(f => intros.forget('guest', f)); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); FEATURES.forEach(f => intros.mark('guest', f)); });
const q = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector);
const skipCutscene = () => act(() => q<HTMLButtonElement>('.intro-cutscene .intro-next')!.click());

describe.each(['en', 'th'] as const)('Quest Picker first-time intros (%s)', locale => {
  it('scroll, then Talk, then the course cards; each ends when the control is really used', () => {
    const t = locale === 'th' ? studentTh : studentEn;
    act(() => root.render(h(MemoryRouter, null, h(QuestPicker, { map, course: knight, modules: [m1], lessons, classId: 'B', locale, t, calm: true }))));
    // 1. The quest scroll: its cutscene, then the coach on the quest list.
    expect(q('.intro-cutscene')?.dataset.feature).toBe('quest.scroll');
    expect(q('.intro-cutscene')?.textContent).toContain(t.introScroll[0]);
    expect(document.querySelectorAll('.intro-cutscene')).toHaveLength(1);
    skipCutscene(); skipCutscene();
    expect(q('.intro-coach')?.textContent).toContain(t.introScrollTry);
    act(() => document.querySelectorAll<HTMLButtonElement>('.quest-list-item')[1]!.click());
    expect(intros.seen('guest', 'quest.scroll')).toBe(true);
    // 2. Talk to Kit.
    expect(q('.intro-cutscene')?.dataset.feature).toBe('quest.talk');
    skipCutscene();
    expect(q('.intro-coach')?.textContent).toContain(t.introTalkTry(locale === 'th' ? 'คิต' : 'Kit'));
    act(() => q<HTMLButtonElement>('.quest-banner-hit')!.click());
    expect(intros.seen('guest', 'quest.talk')).toBe(true);
    // 3. The course cards (two courses here).
    expect(q('.intro-cutscene')?.dataset.feature).toBe('quest.course-switcher');
    skipCutscene();
    expect(q('.intro-coach')?.textContent).toContain(t.introCoursesTry);
  });
});

// QA 10 Dec: the Talk chip left the banner (1a041846); the coach must not send the learner looking for a "Talk" button.
it.each([['en', studentEn, 'Kit', 'Tap Kit in the picture.'], ['th', studentTh, 'คิต', 'แตะคิตในภาพ']] as const)('the Talk coach points at the picture (%s)', (_, t, name, line) => {
  expect(t.introTalkTry(name)).toBe(line);
  expect(t.introTalk(name).join(' ')).toContain(line.replace(/\.$/, ''));
  expect([t.introTalkTry(name), ...t.introTalk(name)].join(' ')).not.toMatch(/Talk|"คุย|คุยกับ/);
});

it('a learner who has seen them all gets no intro', () => {
  FEATURES.forEach(f => intros.mark('guest', f));
  act(() => root.render(h(MemoryRouter, null, h(QuestPicker, { map, course: knight, modules: [m1], lessons, classId: 'B', locale: 'en', t: studentEn, calm: true }))));
  expect(q('.intro-cutscene')).toBeNull();
  expect(q('.intro-coach')).toBeNull();
});

it('Esc skips the intro and remembers it', () => {
  act(() => root.render(h(MemoryRouter, null, h(QuestPicker, { map, course: knight, modules: [m1], lessons, classId: 'B', locale: 'en', t: studentEn, calm: true }))));
  act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
  expect(intros.seen('guest', 'quest.scroll')).toBe(true);
});

// @vitest-environment jsdom
// Item 4 (Owner verdict, image-2): the quest card carries three labels that must read the same in Thai and English and
// in the same order — the goal (ภารกิจของเรา), what the learner will try (สิ่งที่จะได้ลอง) and what they will meet
// (สิ่งที่จะเจอ). Wording is content, so this guards it against drift in both languages.
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import type { CourseMap, MapLesson } from '../courseMapModel';
import { QuestPicker } from './QuestPicker';
import { intros } from '../intro/introMemory';

const knight = { id: 'ck', slug: 'coding-knight', title: { en: 'Coding Knight', th: 'อัศวินนักโค้ด' } };
const m1 = { id: 'm1', courseId: 'ck', title: { en: 'M1', th: 'M1' }, sortOrder: 1 };
const lessons: MapLesson[] = [
  { id: 'a', slug: 'ck-l1', title: { en: 'Quest a', th: 'ภารกิจ a' }, courseId: 'ck', moduleId: 'm1', sortOrder: 1, state: 'completed' },
  { id: 'b', slug: 'ck-l2', title: { en: 'Quest b', th: 'ภารกิจ b' }, courseId: 'ck', moduleId: 'm1', sortOrder: 2, state: 'current' },
];
const map: CourseMap = { classes: [{ id: 'B', name: 'Class B', courseIds: ['ck'] }], elsewhere: [], courses: [knight], modules: [m1], lessons, byClass: new Map([['B', lessons]]) };

let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  for (const feature of ['quest.scroll', 'quest.talk', 'quest.course-switcher']) intros.mark('guest', feature);
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

function show(locale: 'en' | 'th') {
  const t = locale === 'th' ? studentTh : studentEn;
  act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn/courses?course=ck&class=B'] },
    h(QuestPicker, { map, course: knight, modules: [m1], lessons, classId: 'B', locale, t, calm: true }))));
  return t;
}
const q = (selector: string) => host.querySelector<HTMLElement>(selector);

describe('Quest card wording (Owner image-2 trio)', () => {
  it('keeps the exact Thai labels the Owner named', () => {
    expect(studentTh.questGoal).toBe('ภารกิจของเรา');
    expect(studentTh.questTry).toBe('สิ่งที่จะได้ลอง');
    expect(studentTh.questFindLabel).toBe('สิ่งที่จะเจอ');
  });

  it.each(['th', 'en'] as const)('shows goal, try and find labels on the card in that order (%s)', locale => {
    const t = show(locale);
    const card = q('.quest-card')!;
    const goal = card.querySelector('.quest-goal-label')!;
    const tryHeading = [...card.querySelectorAll('h3')].find(node => node.textContent === t.questTry)!;
    const findLabel = card.querySelector('.quest-prop-label')!;
    expect(goal.textContent).toBe(t.questGoal);
    expect(tryHeading).toBeTruthy();
    expect(findLabel.textContent).toBe(t.questFindLabel);
    // Document order: goal -> try -> find.
    expect(goal.compareDocumentPosition(tryHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(tryHeading.compareDocumentPosition(findLabel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('keeps the find label present for the narrow phone layout too (its full phrase is the one that hides)', () => {
    const t = show('th');
    // The narrow rule hides .quest-prop-full, never .quest-prop-label; both are in the markup so the label survives.
    expect(q('.quest-card-art .quest-prop-label')).not.toBeNull();
    expect(q('.quest-card-art .quest-prop-full')).not.toBeNull();
    expect(t.questFind(t.questProps.lantern)).toContain(t.questFindLabel);
  });
});

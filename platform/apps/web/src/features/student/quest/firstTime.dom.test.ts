// @vitest-environment jsdom
// Owner #11777: the first time a learner meets a new feature, a short cutscene (Skip, Esc, 3 s a beat; reduced motion:
// still pictures that wait for Next) and a hands-on tutorial that waits until the learner has used the control.
// Same storage contract as ALGTH-Game-Engineer's shared intro: algth.intro.v1.<learner>.<feature> = '1'.
import { act, createElement as h, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import type { CourseMap, MapLesson } from '../courseMapModel';
import { CUTSCENE_BEAT_MS, FeatureIntro, introKey, readSeen } from './firstTime';
import { QuestPicker } from './QuestPicker';

let host: HTMLDivElement; let root: Root;
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); localStorage.clear(); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });
const q = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector);
const labels = { skip: 'Skip', next: 'Next', gotIt: 'Got it', step: (n: number, total: number) => `${n} / ${total}` };

function Harness({ calm = false }: { calm?: boolean }) {
  const [used, setUsed] = useState(false);
  return h('div', null,
    h('button', { type: 'button', className: 'target', onClick: () => setUsed(true) }, 'Do it'),
    h(FeatureIntro, { learner: 'u1', featureId: 'quest.scroll', locale: 'en', calm, labels,
      cutscene: [{ caption: { en: 'One', th: 'หนึ่ง' } }, { caption: { en: 'Two', th: 'สอง' } }],
      tutorial: { target: '.target', say: { en: 'Tap it', th: 'แตะ' }, done: used } }));
}

describe('FeatureIntro', () => {
  it('plays the cutscene beat by beat, then points at the control and finishes only when it is used', () => {
    vi.useFakeTimers();
    act(() => root.render(h(Harness)));
    expect(q('.intro-cutscene')?.getAttribute('role')).toBe('dialog');
    expect(q('.intro-caption')?.textContent).toBe('One');
    act(() => { vi.advanceTimersByTime(CUTSCENE_BEAT_MS); });
    expect(q('.intro-caption')?.textContent).toBe('Two');
    act(() => { vi.advanceTimersByTime(CUTSCENE_BEAT_MS); });
    expect(q('.intro-cutscene')).toBeNull();
    expect(q('.intro-tip')?.textContent).toContain('Tap it');
    expect(q('.target')?.hasAttribute('data-intro-target')).toBe(true);
    expect(readSeen('u1', 'quest.scroll')).toBe(false);
    act(() => q<HTMLButtonElement>('.target')!.click());
    expect(q('.intro-tip')).toBeNull();
    expect(localStorage.getItem(introKey('u1', 'quest.scroll'))).toBe('1');
  });
  it('Skip and Esc leave the cutscene for the tutorial', () => {
    act(() => root.render(h(Harness)));
    act(() => q<HTMLButtonElement>('.intro-skip')!.click());
    expect(q('.intro-cutscene')).toBeNull();
    expect(q('.intro-tip')).not.toBeNull();
    act(() => root.unmount()); localStorage.clear(); root = createRoot(host);
    act(() => root.render(h(Harness)));
    act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    expect(q('.intro-cutscene')).toBeNull();
  });
  it('reduced motion keeps the cutscene as still pictures that wait for Next (never skipped)', () => {
    vi.useFakeTimers();
    act(() => root.render(h(Harness, { calm: true })));
    act(() => { vi.advanceTimersByTime(CUTSCENE_BEAT_MS * 4); });
    expect(q('.intro-caption')?.textContent).toBe('One');
    expect(q('.intro-timer')).toBeNull();
    act(() => q<HTMLButtonElement>('.intro-next')!.click());
    expect(q('.intro-caption')?.textContent).toBe('Two');
  });
  it('once seen it never shows again for that learner; another learner still sees it', () => {
    localStorage.setItem(introKey('u1', 'quest.scroll'), '1');
    act(() => root.render(h(Harness)));
    expect(q('.intro-cutscene')).toBeNull();
    expect(readSeen('u2', 'quest.scroll')).toBe(false);
  });
  it('storage that cannot be read counts as seen (never shows on every visit)', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(readSeen('u1', 'quest.scroll')).toBe(true);
  });
});

// The Quest Picker's intros, one at a time: the quest scroll, Talk, then the course cards.
const knight = { id: 'ck', slug: 'coding-knight', title: { en: 'Coding Knight', th: 'อัศวินนักโค้ด' } };
const m1 = { id: 'm1', courseId: 'ck', title: { en: 'Coding Knight Island', th: 'เกาะ Coding Knight' }, sortOrder: 1 };
const lessons: MapLesson[] = [
  { id: 'a', slug: 'ck-l1', title: { en: 'Quest a', th: 'ภารกิจ a' }, courseId: 'ck', moduleId: 'm1', sortOrder: 1, state: 'ready' },
  { id: 'b', slug: 'ck-l2', title: { en: 'Quest b', th: 'ภารกิจ b' }, courseId: 'ck', moduleId: 'm1', sortOrder: 2, state: 'locked' },
];
const map: CourseMap = { classes: [{ id: 'B', name: 'Class B', courseIds: ['ck'] }], elsewhere: [], courses: [knight], modules: [m1], lessons, byClass: new Map([['B', lessons]]) };
describe.each(['en', 'th'] as const)('Quest Picker first-time intros (%s)', locale => {
  it('scroll first, then Talk; each tutorial ends when the learner really uses the control', () => {
    const t = locale === 'th' ? studentTh : studentEn;
    act(() => root.render(h(MemoryRouter, null, h(QuestPicker, { map, course: knight, modules: [m1], lessons, classId: 'B', locale, t, calm: true, learner: 'kid-1' }))));
    expect(q('.intro-cutscene')?.dataset.feature).toBe('quest.scroll');
    expect(q('.intro-caption')?.textContent).toBe(t.introScroll[0]);
    act(() => q<HTMLButtonElement>('.intro-skip')!.click());
    expect(q('.intro-tip')?.textContent).toContain(t.introScrollTry);
    act(() => document.querySelectorAll<HTMLButtonElement>('.quest-list-item')[1]!.click());
    expect(localStorage.getItem(introKey('kid-1', 'quest.scroll'))).toBe('1');
    expect(q('.intro-cutscene')?.dataset.feature).toBe('quest.talk');
    act(() => q<HTMLButtonElement>('.intro-skip')!.click());
    act(() => q<HTMLButtonElement>('.quest-talk')!.click());
    expect(localStorage.getItem(introKey('kid-1', 'quest.talk'))).toBe('1');
    expect(q('.intro-cutscene')).toBeNull();
    expect(q('.intro-tip')).toBeNull();
  });
});

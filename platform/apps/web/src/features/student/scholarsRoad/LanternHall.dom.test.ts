// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LanternEntry, LanternResult } from './LanternHall';

const prefs = vi.hoisted(() => ({ reducedMotion: false, lite: false }));
vi.mock('../../../lib/devicePrefs', () => ({ useDevicePrefs: () => prefs }));
vi.mock('../LearnerLink', () => ({
  LearnerLink: ({ to, children }: { to: string; children: string }) => createElement('a', { href: to }, children),
}));
let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  prefs.reducedMotion = false;
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

it('opens Set 4, keeps Skip separate, and cancels the intro timer on leaving', () => {
  vi.useFakeTimers();
  const onEnter = vi.fn();
  act(() => root.render(createElement(LanternEntry, { locale: 'th', questions: 20, onEnter })));
  expect(host.textContent).toContain('20 ข้อ');
  expect(host.textContent).toContain('เปลี่ยนคำตอบได้ก่อนกดยืนยัน');
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/learn/courses?course=d1000000-0000-4000-8000-000000000031&view=atlas&stop=hkico-scratch-set4-final');
  const [start, skip] = host.querySelectorAll('button');
  act(() => start.click());
  expect(onEnter).not.toHaveBeenCalled();
  act(() => skip.click());
  expect(onEnter).toHaveBeenCalledTimes(1);
  act(() => root.render(null));
  act(() => { vi.advanceTimersByTime(3100); });
  expect(onEnter).toHaveBeenCalledTimes(1);
});

it('starts without waiting in reduced motion and takes the server question count', () => {
  const onEnter = vi.fn();
  prefs.reducedMotion = true;
  act(() => root.render(createElement(LanternEntry, { locale: 'en', questions: 13, onEnter })));
  expect(host.textContent).toContain('13 questions');
  act(() => host.querySelector('button')!.click());
  expect(onEnter).toHaveBeenCalledOnce();
});

it.each(['th','en'] as const)('shows server score zero, omits missing best and reviews only by index in %s', locale => {
  const review = vi.fn(), restart = vi.fn();
  const marks = ['wrong', 'blank', 'unmarked', ...Array.from({ length: 17 }, () => 'right' as const)] as const;
  act(() => root.render(createElement(LanternResult, { locale, score: 0, best: null, total: 19,
    marks, headingRef: null, review, restart, busy: false, problem: '' })));
  expect(host.querySelectorAll('ol button')).toHaveLength(20);
  expect(host.querySelector('.hall-scores')?.textContent).toContain('0 / 19');
  expect(host.querySelectorAll('.hall-scores strong')).toHaveLength(1);
  expect(host.querySelector('.hall-missed')?.textContent).toMatch(/1, 2$/);
  expect(host.querySelector('[data-mark=unmarked] button')?.getAttribute('aria-label')).toMatch(/Not scored|ไม่คิดคะแนน/);
  act(() => host.querySelector<HTMLButtonElement>('[data-mark=wrong] button')!.click());
  expect(review).toHaveBeenCalledWith(0);
  expect(restart).not.toHaveBeenCalled();
  act(() => host.querySelector<HTMLButtonElement>('.hall-start')!.click());
  expect(restart).toHaveBeenCalledOnce();
});

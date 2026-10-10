import { act, createElement, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeDocument } from '../auth/fake-dom';
import { studentEn } from '../../i18n/student.en';
import { playCue } from '../../lib/sound';
import { LessonCelebration, type Award } from './LessonCelebration';

vi.mock('../../lib/sound', () => ({ playCue: vi.fn() }));
describe('award sound follows the rendered award', () => {
  let root: Root; const award = (): Award => ({ completed: true, alreadyCompleted: false, xpAwarded: 60, totalXp: 60, level: 1 });
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener() {}, removeEventListener() {} });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }); vi.mocked(playCue).mockReset();
    const doc = new FakeDocument(); const make = doc.createElement.bind(doc);
    doc.createElement = tag => Object.assign(make(tag), { style: { setProperty() {}, removeProperty() {} } });
    root = createRoot(doc.createElement('div') as unknown as HTMLElement);
  });
  afterEach(async () => { await act(async () => root.unmount()); vi.useRealTimers(); vi.unstubAllGlobals(); });
  const show = (value: Award) => act(async () => root.render(createElement(StrictMode, null,
    createElement(MemoryRouter, null, createElement(LessonCelebration, { award: value, t: studentEn })))));
  const wait = (ms: number) => act(async () => { vi.advanceTimersByTime(ms); });
  it('plays point once then win at 400 ms, including React strict effects and later renders', async () => {
    const value = award(); await show(value);
    expect(playCue).toHaveBeenCalledExactlyOnceWith('point');
    await wait(399); expect(playCue).toHaveBeenCalledTimes(1);
    await wait(1); expect(vi.mocked(playCue).mock.calls.map(args => args[0])).toEqual(['point', 'win']);
    await show(value); await wait(500); expect(playCue).toHaveBeenCalledTimes(2);
  });
  it('does not cheer a repeat or a zero-point award', async () => {
    await show({ ...award(), alreadyCompleted: true }); await wait(1000);
    await show({ ...award(), xpAwarded: 0 }); await wait(1000);
    expect(playCue).not.toHaveBeenCalled();
  });
  it('cancels the delayed win when the award leaves the page', async () => {
    await show(award()); await act(async () => root.render(null)); await wait(1000);
    expect(playCue).toHaveBeenCalledExactlyOnceWith('point');
  });
});

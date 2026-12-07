// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { player } from '../grid';
import { actionCommitAt } from './actionFeel';

async function withOasis(locale: 'en' | 'th', mode: 'full' | 'calm' | 'lite', run: (scene: { host: HTMLElement; press: (...keys: string[]) => Promise<void>; progress: ReturnType<typeof vi.fn> }) => Promise<void>, initialCode = '') {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  // DevicePrefs applies calm motion for both reduced-motion and Lite in the app.
  if (mode !== 'full') document.documentElement.dataset.motion = 'calm';
  if (mode === 'lite') document.documentElement.dataset.lite = '';
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const progress = vi.fn();
  try {
    await act(async () => root.render(createElement(player.Player, { slug: 'ck-l2', locale, initialCode, note: '', onNoteChange: vi.fn(), onProgress: progress, onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() } as never)));
    const press = async (...keys: string[]) => { for (const key of keys) await act(async () => host.querySelector<HTMLButtonElement>(`.kit-move-key[data-key=${key}]`)!.click()); };
    await run({ host, press, progress });
  } finally {
    await act(async () => root.unmount()); host.remove(); vi.useRealTimers(); vi.unstubAllGlobals();
    delete document.documentElement.dataset.motion; delete document.documentElement.dataset.lite;
  }
}

it('shows stage 8 on the shared kit and keeps planting on its playable fallback', () => withOasis('en', 'full', async ({ host, press }) => {
  expect(host.querySelector('.stage-kit')?.getAttribute('data-theme-id')).toBe('ck-oasis-meadow');
  expect(host.querySelector('.stage-kit')?.getAttribute('data-stage')).toBe('off');
  await press('right', 'right', 'plant', 'right');
  expect(host.querySelectorAll('[data-grass]')).toHaveLength(0);
  await act(async () => { vi.advanceTimersByTime(actionCommitAt('plant', false)); });
  expect(host.querySelectorAll('[data-grass]')).toHaveLength(4);
  expect(host.querySelectorAll('[data-bed][data-planted]')).toHaveLength(1);
}, JSON.stringify({ v: 2, stars: Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`ck2-t${i + 1}`, 3])) })));

it.each(['full', 'calm', 'lite'] as const)('grows one palm on its own tile and greens exactly three cells in %s', mode => withOasis('en', mode, async ({ host, press, progress }) => {
  const tiles = [...host.querySelectorAll('.kit-grid-tiles > .kit-grid-tile')];
  const grass = () => tiles.flatMap((el, x) => el.hasAttribute('data-grass') ? [x] : []);
  const palms = () => host.querySelectorAll('img[src*="palm"]');
  await press('plant');
  expect(grass()).toEqual([]);
  expect(palms()).toHaveLength(0);
  await press('right', 'right', 'plant');
  if (mode === 'full') {
    await act(async () => { vi.advanceTimersByTime(actionCommitAt('plant', false) - 1); });
    expect(grass()).toEqual([]);
    await act(async () => { vi.advanceTimersByTime(1); });
  }
  expect(grass()).toEqual([1, 2, 3]);
  expect(palms()).toHaveLength(1);
  expect(palms()[0].closest('.kit-grid-tile')).toBe(tiles[2]);
  await press('plant');
  expect(palms()).toHaveLength(1);
  expect(grass()).toEqual([1, 2, 3]);
  await act(async () => host.querySelector<HTMLButtonElement>('.ck-actions button')!.click());
  await act(async () => { vi.advanceTimersByTime(1000); });
  expect(grass()).toEqual([]);
  expect(palms()).toHaveLength(0);
  expect(progress).not.toHaveBeenCalled();
}));

it.each(['plant', 'right'] as const)('keeps the contact frame after a quick %s without moving the palm to Kit’s new position', follow => withOasis('en', 'full', async ({ host, press }) => {
  await press('right', 'right', 'plant', follow);
  const grass = () => host.querySelectorAll('[data-grass]');
  expect(grass()).toHaveLength(0);
  await act(async () => { vi.advanceTimersByTime(actionCommitAt('plant', false) - 1); });
  expect(grass()).toHaveLength(0);
  await act(async () => { vi.advanceTimersByTime(1); });
  expect(grass()).toHaveLength(3);
  expect(host.querySelectorAll('img[src*="palm"]')).toHaveLength(1);
  expect(host.querySelector('.kit-grid-knight')?.getAttribute('style')).toContain(`--x: ${follow === 'right' ? 3 : 2}`);
}));

it('does not grow after restarting before contact', async () => withOasis('en', 'full', async ({ host, press }) => {
  await press('right', 'right', 'plant');
  await act(async () => host.querySelector<HTMLButtonElement>('.ck-actions button')!.click());
  await act(async () => { vi.advanceTimersByTime(actionCommitAt('plant', false) + 1000); });
  expect(host.querySelectorAll('[data-grass], img[src*="palm"]')).toHaveLength(0);
}));

it.each([
  ['en', 'Plant every bed!', 'A palm! All planted!', 'Now the purple flag!'],
  ['th', 'ปลูกทุกแปลงนะ!', 'ต้นตาลขึ้น! ครบแล้ว', 'ไปที่ธงสีม่วงเลย!'],
] as const)('replaces the Oasis planting prompt at contact after a quick walk (%s)', (locale, initial, planted, next) =>
  withOasis(locale, 'full', async ({ host, press, progress }) => {
    const prompt = () => host.querySelector('.kit-face-line')?.textContent;
    const meter = () => host.querySelector('.ck-meters li')?.textContent;
    await press('right', 'right', 'plant', 'right');
    await act(async () => { vi.advanceTimersByTime(actionCommitAt('plant', false) - 1); });
    expect(prompt()).toBe(initial);
    expect(meter()).toContain('0/1');
    await act(async () => { vi.advanceTimersByTime(1); });
    expect(prompt()).toBe(planted);
    expect(meter()).toContain('1/1');
    expect(host.querySelector('.ck-task-line')?.textContent).toBe(next);
    expect(host.querySelector('#ck-task-title')?.textContent).toBe(next);
    expect(host.querySelector('.kit-face-hint')?.textContent).toBe(next);
    await act(async () => host.querySelector<HTMLButtonElement>('.ck-actions button')!.click());
    expect(host.querySelector('.kit-face-hint')?.textContent).toBe(locale === 'th' ? 'ยืนบนแปลง กดปลูก' : 'Stand on the bed, tap Plant.');
    await press('right', 'right', 'plant', 'right');
    await act(async () => { vi.advanceTimersByTime(actionCommitAt('plant', false)); });
    await act(async () => { vi.advanceTimersByTime(500); });
    expect(prompt()).toBe(planted);
    expect(host.querySelector('.kit-grid-knight')?.getAttribute('style')).toContain('--x: 3');
    expect(progress).not.toHaveBeenCalled();
  }));

it.each([['en', /restart/i], ['th', /เริ่มใหม่/]] as const)('explains how to recover from reaching the flag unplanted (%s)', (locale, hint) => withOasis(locale, 'calm', async ({ host, press, progress }) => {
  await press('right', 'right', 'right', 'right', 'right');
  expect(host.querySelector('.ck-after')).toBeNull();
  expect(host.querySelector('.kit-face-line')?.textContent).toMatch(hint);
  expect(progress).not.toHaveBeenCalled();
}));

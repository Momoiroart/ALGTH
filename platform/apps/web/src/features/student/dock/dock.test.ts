import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { FakeDocument, FakeNode, reactProps } from '../../auth/fake-dom';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import { DockHero } from './DockHero';
import { lifePose, pointerDrift } from './life';
import { highlightLines } from './speech';

const mocks = vi.hoisted(() => ({ prefs: { lite: false, reducedMotion: false, sound: false, typingSound: false }, dispose: vi.fn(), setPaused: vi.fn(), point: vi.fn(), mount: vi.fn() }));
vi.mock('../../../lib/devicePrefs', () => ({ useDevicePrefs: () => mocks.prefs }));
vi.mock('./scene', () => ({ mountDock: (...args: unknown[]) => { mocks.mount(...args); (args[2] as () => void)(); return { dispose: mocks.dispose, setPaused: mocks.setPaused, point: mocks.point }; } }));
const find = (node: FakeNode, check: (n: FakeNode) => boolean): FakeNode | null => check(node) ? node : node.childNodes.reduce<FakeNode | null>((hit, child) => hit ?? find(child, check), null);
let root: Root, container: FakeNode, frames: Map<number, FrameRequestCallback>, events: Map<string, () => void>, doc: { hidden: boolean };
beforeEach(() => {
  vi.useFakeTimers(); vi.clearAllMocks(); mocks.prefs.lite = false; mocks.prefs.reducedMotion = false;
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {} });
  frames = new Map(); let id = 0;
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => { frames.set(++id, fn); return id; });
  vi.stubGlobal('cancelAnimationFrame', (key: number) => frames.delete(key));
  events = new Map(); doc = { hidden: false };
  vi.stubGlobal('document', { ...doc, addEventListener: (name: string, fn: () => void) => events.set(name, fn), removeEventListener: (name: string) => events.delete(name) });
  container = new FakeDocument().createElement('div'); root = createRoot(container as unknown as HTMLElement);
});
afterEach(async () => { await act(async () => root.unmount()); vi.useRealTimers(); vi.unstubAllGlobals(); });
const show = () => act(async () => root.render(createElement(DockHero, { friend: 'tumtum', t: studentEn, lines: ['One', 'Two'], children: createElement('a', { href: '/learn/courses' }, 'Learn') })));
const frame = () => act(async () => { const current = [...frames.values()]; frames.clear(); current.forEach(fn => fn(0)); });
const click = (text: string) => act(async () => { const button = find(container, node => node.nodeName === 'BUTTON' && (node.attributes['aria-label'] === text || node.textContent === text))!; (reactProps(button).onClick as () => void)(); });

describe('the dock lifecycle, without a GPU or database', () => {
  it('paints links first; loads after two frames, pauses and frees the scene on calm mode', async () => {
    await show(); expect(container.textContent).toContain('Learn'); expect(mocks.mount).not.toHaveBeenCalled();
    const speech = find(container, n => n.attributes.class === 'dock-speech')!;
    expect(speech.attributes.role).toBe('group'); expect(speech.attributes['aria-label']).toBe(studentEn.tickerLabel);
    await frame(); expect(mocks.mount).not.toHaveBeenCalled(); await frame(); expect(mocks.mount).toHaveBeenCalledTimes(1);
    await click(studentEn.dockPause); expect(mocks.setPaused).toHaveBeenLastCalledWith(true);
    mocks.prefs.lite = true; await show(); expect(mocks.dispose).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(0); expect(vi.getTimerCount()).toBe(0);
  });
  it.each(['lite', 'reducedMotion'] as const)('%s never mounts 3D, advances highlights or hides any line', async key => {
    mocks.prefs[key] = true; await show(); await act(async () => vi.advanceTimersByTime(32_000));
    expect(mocks.mount).not.toHaveBeenCalled(); expect(frames.size).toBe(0); expect(vi.getTimerCount()).toBe(0);
    expect(find(container, n => n.nodeName === 'LI' && n.textContent === 'One')!.attributes).not.toHaveProperty('hidden');
    expect(find(container, n => n.nodeName === 'LI' && n.textContent === 'Two')!.attributes).not.toHaveProperty('hidden');
  });
  it('freezes highlights when hidden and resumes with a full reading interval', async () => {
    await show(); await frame(); await frame();
    await act(async () => { (document as { hidden: boolean }).hidden = true; events.get('visibilitychange')!(); });
    expect(mocks.setPaused).toHaveBeenLastCalledWith(true); expect(vi.getTimerCount()).toBe(0);
    await act(async () => vi.advanceTimersByTime(24_000));
    await act(async () => { (document as { hidden: boolean }).hidden = false; events.get('visibilitychange')!(); });
    expect(vi.getTimerCount()).toBe(1);
    await act(async () => vi.advanceTimersByTime(8000));
    expect(find(container, n => n.nodeName === 'BUTTON' && n.textContent.includes(studentEn.dockNext))!.textContent).toContain('2/2');
  });
  it('keeps highlights paused for keyboard focus even after the pointer leaves', async () => {
    await show();
    const section = find(container, n => n.nodeName === 'SECTION')!;
    await act(async () => { (reactProps(section).onFocusCapture as () => void)(); });
    await act(async () => { (reactProps(section).onPointerLeave as () => void)(); });
    expect(vi.getTimerCount()).toBe(0);
  });
});

it('life and pointer drift are bounded, with no progress or verdict inputs', () => {
  for (let n = 0; n < 100; n++) { const pose = lifePose(n); expect(Math.abs(pose.breath)).toBeLessThanOrEqual(.012); expect(Math.abs(pose.bob)).toBeLessThanOrEqual(.045); }
  expect([pointerDrift(-20, 100), pointerDrift(50, 100), pointerDrift(200, 100), pointerDrift(1, 0)]).toEqual([-1, 0, 1, 0]);
});
it('speech is readable in EN/TH even before data, and never invents awards', () => {
  for (const t of [studentEn, studentTh]) {
    expect(highlightLines(undefined, undefined, 'en', t)).toEqual([t.tickerWelcome]);
    const lines = highlightLines(undefined, { xp: 0, badges: [], compliments: [{ en: 'A kind word', th: 'ลองได้เสมอ' }] }, 'th', t, 0);
    expect(lines).toContain('ลองได้เสมอ'); expect(lines).not.toContain(t.tickerBadge('invented'));
    expect(t.dockPause).not.toMatch(/\?\?\?/);
  }
});

it('announces only the discoveries actually received, in both languages', () => {
  expect(studentEn.newDiscoveries(0, 1)).toBe('1 newly opened place');
  expect(studentEn.newDiscoveries(2, 0)).toBe('2 new badges');
  expect(studentEn.newDiscoveries(1, 2)).toBe('1 new badge and 2 newly opened places');
  expect(studentTh.newDiscoveries(0, 1)).toBe('เปิดสถานที่ใหม่ 1 แห่ง');
  expect(studentTh.newDiscoveries(2, 0)).toBe('ได้รับตราใหม่ 2 ตรา');
  expect(studentTh.newDiscoveries(1, 2)).toBe('ได้รับตราใหม่ 1 ตรา และเปิดสถานที่ใหม่ 2 แห่ง');
  for (const t of [studentEn, studentTh]) expect(t.newDiscoveries(0, 0)).toBe('');
});

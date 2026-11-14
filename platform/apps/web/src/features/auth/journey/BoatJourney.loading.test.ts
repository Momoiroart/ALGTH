import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { FakeDocument, FakeNode, reactProps } from '../fake-dom';
import { BoatJourney } from './BoatJourney';
import { journeyEn as t } from './copy';
import type { SceneCallbacks } from './scene';

const bridge = vi.hoisted(() => ({ callbacks: null as SceneCallbacks | null, retry: vi.fn(), dispose: vi.fn(), cue: vi.fn() }));
vi.mock('./scene', () => ({ mountJourney: (_host: unknown, _rail: unknown, callbacks: SceneCallbacks) => { bridge.callbacks = callbacks; return {wake() {}, retryStop: bridge.retry, dispose: bridge.dispose}; } }));
vi.mock('../../../lib/devicePrefs', () => ({ useDevicePrefs: () => ({lite: false, reducedMotion: false, sound: true}), setDevicePref() {} }));
vi.mock('../../../lib/sound', () => ({ playCue: bridge.cue, stopCues() {}, unlockCues() {} }));
const find = (node: FakeNode, check: (n: FakeNode) => boolean): FakeNode | null => check(node) ? node : node.childNodes.reduce<FakeNode | null>((hit, child) => hit ?? find(child, check), null);

it('announces loading, waits for a ready arrival before its cue, and keeps sign-in usable after a local failure', async () => {
  const frames: FrameRequestCallback[] = [], doc = new FakeDocument(), container = doc.createElement('div');
  (globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('document', doc);
  vi.stubGlobal('window', {event: undefined, HTMLIFrameElement: class {}, requestAnimationFrame: (callback: FrameRequestCallback) => frames.push(callback), cancelAnimationFrame() {}});
  const root = createRoot(container as unknown as HTMLElement);
  const button = (text: string) => find(container, n => n.nodeName === 'BUTTON' && n.textContent === text)!;
  const click = (text: string) => act(async () => { const node = button(text); (reactProps(node).onClick as (event: unknown) => void)({currentTarget: node, isTrusted: true, stopPropagation() {}}); });
  try {
    await act(async () => root.render(createElement(BoatJourney, {locale: 'en', kind: 'student', onAdult() {}, onStudent() {}, children: createElement('input', {id: 'login-identifier'})})));
    await act(async () => { frames.shift()!(0); frames.shift()!(16); });
    expect(bridge.callbacks).not.toBeNull();
    await click(t.boardSound); bridge.cue.mockClear();
    await act(async () => { bridge.callbacks!.ready(); bridge.callbacks!.station(3); bridge.callbacks!.loading!({index: 3, status: 'loading', arrived: false}); });
    expect(bridge.cue).not.toHaveBeenCalled();
    await act(async () => bridge.callbacks!.loading!({index: 3, status: 'ready', arrived: false}));
    expect(bridge.cue).not.toHaveBeenCalled();
    await act(async () => bridge.callbacks!.loading!({index: 3, status: 'ready', arrived: true}));
    expect(bridge.cue).toHaveBeenCalledExactlyOnceWith('clack');
    await act(async () => bridge.callbacks!.loading!({index: 3, status: 'ready', arrived: true}));
    expect(bridge.cue).toHaveBeenCalledOnce();
    await act(async () => { bridge.callbacks!.station(2); bridge.callbacks!.loading!({index: 2, status: 'failed', arrived: true}); });
    expect(container.textContent).toContain(t.islandUnavailable);
    await click(t.retryIsland); expect(bridge.retry).toHaveBeenCalledOnce();
    await click(t.studentDoor);
    expect(find(container, n => n.attributes.class === 'boat-journey')!.attributes['data-panel']).toBe('login');
    expect(find(container, n => n.attributes.id === 'login-identifier')).not.toBeNull();
    expect(bridge.dispose).not.toHaveBeenCalled();
    expect(bridge.callbacks!.read()).toMatchObject({signIn: true, sheet: true, focus: null});
  } finally { await act(async () => root.unmount()); vi.unstubAllGlobals(); }
});

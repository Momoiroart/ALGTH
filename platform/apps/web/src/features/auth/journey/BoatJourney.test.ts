import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeDocument, reactProps, FakeNode } from '../fake-dom';
import { BoatJourney } from './BoatJourney';
import { journeyEn, journeyTh } from './copy';
import type { SceneCallbacks } from './scene';

const sceneMount = vi.hoisted(() => vi.fn());
vi.mock('./scene', () => ({ mountJourney: sceneMount }));
const device = vi.hoisted(() => ({ lite: false, reducedMotion: false, sound: false, typingSound: false }));
vi.mock('../../../lib/devicePrefs', () => ({ useDevicePrefs: () => device }));
const find = (node: FakeNode, check: (n: FakeNode) => boolean): FakeNode | null => check(node) ? node : node.childNodes.reduce<FakeNode | null>((hit, child) => hit ?? find(child, check), null);
describe('P1 DOM journey shell (no native browser or GPU claims)', () => {
  let root: Root, container: FakeNode;
  beforeEach(() => {
    Object.assign(device, { lite: false, reducedMotion: false });
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {} });
    container = new FakeDocument().createElement('div'); root = createRoot(container as unknown as HTMLElement);
  });
  afterEach(async () => { await act(async () => root.unmount()); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  const show = (kind: 'student' | 'adult' = 'student', onAdult = vi.fn(), onStudent = vi.fn()) => act(async () => root.render(createElement(BoatJourney, { kind, locale: 'en', onAdult, onStudent, children: createElement('input', { id: 'login-identifier' }) })));
  const button = (text: string) => find(container, n => n.nodeName === 'BUTTON' && n.textContent === text)!;
  const click = (node: FakeNode) => act(async () => (reactProps(node).onClick as (e: unknown) => void)({ currentTarget: node }));
  it('renders sign-in, a native form slot and all six real map buttons before any effects/import', () => {
    for (const [locale, t] of [['en', journeyEn], ['th', journeyTh]] as const) {
      const html = renderToStaticMarkup(createElement(BoatJourney, { locale, kind: 'student', onAdult: () => {}, onStudent: () => {}, children: createElement('form', null, createElement('input', { autoComplete: 'username' })) }));
      expect(html).toContain(t.signInAs); expect(html).toContain(t.studentDoor); expect(html).not.toContain('journey-skip'); expect(html).toContain('<form>'); expect(html).toContain('autoComplete="username"');
      for (const name of t.stations) expect(html).toContain(name);
      expect(html).not.toContain('<canvas'); expect(html).not.toContain('iframe');
    }
  });
  it('opens sign-in in one action and Escape restores its opener, without advancing the rail', async () => {
    await show(); const opener = button(journeyEn.studentDoor); await click(opener);
    const shell = () => find(container, n => n.attributes.class === 'boat-journey')!;
    expect(shell().attributes['data-panel']).toBe('login');
    await act(async () => (reactProps(shell()).onKeyDown as (e: unknown) => void)({ key: 'Escape', preventDefault: () => {} }));
    expect(shell().attributes['data-panel']).toBe('none'); expect(container.ownerDocument?.activeElement).toBe(opener); expect(shell().attributes['data-station']).toBe('0');
  });
  it('shows Mok, the one guide for both doors, in still fallback and keeps the art stable across language changes (gate S #5)', async () => {
    device.lite = true;
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    await show();
    await click(button(journeyEn.next)); await click(button(journeyEn.next));
    random.mockReturnValue(.6); await click(button(journeyEn.studentDoor));
    const art = () => find(container, n => n.attributes.class === 'journey-signin-island')!;
    expect(art().attributes['data-friend']).toBe('4');
    expect(art().textContent).toContain(journeyEn.friends[4]);
    random.mockReturnValue(.95);
    await act(async () => root.render(createElement(BoatJourney, { kind: 'adult', locale: 'th', onAdult: vi.fn(), onStudent: vi.fn(), children: createElement('input', { id: 'login-identifier' }) })));
    expect(art().attributes['data-friend']).toBe('4');
    expect(art().textContent).toContain(journeyTh.friends[4]);
    await click(button(journeyTh.back)); await show();
    await click(button(journeyEn.studentDoor));
    expect(art().attributes['data-friend']).toBe('4');
  });
  it('steps in calm mode without movement and keeps every Lite stop and sign-in usable', async () => {
    device.lite = true; await show(); await click(button(journeyEn.next));
    expect(find(container, n => n.attributes.class === 'boat-journey')!.attributes['data-station']).toBe('1');
    await click(button(journeyEn.studentDoor)); expect(find(container, n => n.attributes.class === 'boat-journey')!.attributes['data-panel']).toBe('login');
  });
  it('retains one scene across sign-in/back at all six stops, signs in beside Mok, returns to the stop, and switches to the still on context failure', async () => {
    const frames: (() => void)[] = [], dispose = vi.fn();
    Object.assign(window, {requestAnimationFrame: (fn: () => void) => frames.push(fn), cancelAnimationFrame: vi.fn()});
    let callbacks!: SceneCallbacks;
    sceneMount.mockClear();
    sceneMount.mockImplementation((_host, _rail, cb) => { callbacks = cb; return {wake: vi.fn(), dispose, retryStop: vi.fn()}; });
    await show();
    await act(async () => { frames.shift()!(); frames.shift()!(); });
    const shell = () => find(container, n => n.attributes.class === 'boat-journey')!;
    for (const [locale, t] of [['en', journeyEn], ['th', journeyTh]] as const) {
      await act(async () => root.render(createElement(BoatJourney, {kind: 'student', locale, onAdult: vi.fn(), onStudent: vi.fn(), children: createElement('input', {id: 'login-identifier'})})));
      for (let stop = 0; stop < 6; stop++) {
        await act(async () => { callbacks.station(stop); callbacks.ready(); callbacks.loading!({index: stop, status: 'ready', arrived: true}); });
        await click(button(t.studentDoor));
        expect(callbacks.read()).toMatchObject({signIn: true, sheet: true, focus: null});
        expect(shell().attributes['data-station']).toBe('4');
        await act(async () => callbacks.loading!({index: 4, status: 'ready', arrived: true}));
        expect(find(container, n => n.attributes.class === 'journey-login-place')!.textContent).toBe(`${t.signInVisit}${t.friends[4]}${t.stations[4]}`);
        expect(find(container, n => n.attributes.class === 'journey-login-visual')!.childNodes.some(n => n.attributes.class === 'journey-still-picture')).toBe(false);
        expect(find(container, n => n.attributes.id === 'login-identifier')).not.toBeNull();
        await click(button(t.back));
        expect(callbacks.read().signIn).toBe(false); expect(shell().attributes['data-station']).toBe(String(stop));
      }
      }
    expect(sceneMount).toHaveBeenCalledOnce(); expect(dispose).not.toHaveBeenCalled();
    await click(button(journeyTh.studentDoor));
    await act(async () => callbacks.failed());
    expect(shell().attributes['data-live-login']).toBeUndefined();
    expect(find(container, n => n.attributes.class === 'journey-signin-island')!.attributes['data-friend']).toBe('4');
    expect(find(container, n => n.attributes.id === 'login-identifier')).not.toBeNull();
    expect(dispose).toHaveBeenCalledOnce();
  });
  it('names Mok once in Thai and English still fallback, whichever stop the learner left', async () => {
    device.lite = true;
    for (const [locale, t] of [['en', journeyEn], ['th', journeyTh]] as const) {
      await act(async () => root.render(createElement(BoatJourney, {kind: 'student', locale, onAdult: vi.fn(), onStudent: vi.fn(), children: null})));
      const shell = () => find(container, n => n.attributes.class === 'boat-journey')!;
      for (const key of ['Home', 'End']) {
        await act(async () => (reactProps(shell()).onKeyDown as (e: unknown) => void)({key, target: shell(), preventDefault: vi.fn()}));
        if (key === 'Home') await click(button(t.studentDoor));
        const stop = key === 'Home' ? 0 : 5;
        const art = find(container, n => n.attributes.class === 'journey-signin-island')!;
        expect(find(art, n => n.nodeName === 'FIGCAPTION')!.textContent).toBe(`${t.signInVisit}${t.friends[4]}${t.stations[4]}`);
        await click(button(t.back)); expect(shell().attributes['data-station']).toBe(String(stop));
      }
    }
  });
  it('has six Lite station articles; secondary Meet controls do not change the fourth-stop target', async () => {
    device.lite = true; await show();
    const cards = find(container, n => n.attributes.class === 'journey-lite-cards')!;
    const articles = cards.childNodes.filter(n => n.nodeName === 'ARTICLE');
    expect(articles).toHaveLength(6);
    expect(articles.map(n => n.childNodes.filter(child => child.nodeName === 'BUTTON').length)).toEqual([1, 2, 2, 2, 2, 1]);
    await click(articles[3]!.childNodes[0]!);
    expect(find(container, n => n.attributes.class === 'boat-journey')!.attributes['data-station']).toBe('3');
  });
  it('passes browser zoom and sheet scrolling through, while normal wheel steps a Lite chapter', async () => {
    const listen = vi.spyOn(FakeNode.prototype, 'addEventListener'); device.lite = true; await show();
    const calls = listen.mock.calls as unknown as [string, (e: unknown) => void][];
    const wheel = calls.find(([type]) => type === 'wheel')![1], preventDefault = vi.fn();
    wheel({ ctrlKey: true, deltaY: 100, deltaMode: 0, preventDefault });
    wheel({ metaKey: true, deltaY: 100, deltaMode: 0, preventDefault });
    expect(preventDefault).not.toHaveBeenCalled();
    await act(async () => wheel({ deltaY: 100, deltaMode: 0, preventDefault }));
    const shell = () => find(container, n => n.attributes.class === 'boat-journey')!;
    expect(shell().attributes['data-station']).toBe('1'); expect(preventDefault).toHaveBeenCalledOnce();
    await click(button(journeyEn.studentDoor)); preventDefault.mockClear();
    wheel({ deltaY: 100, deltaMode: 0, preventDefault }); expect(preventDefault).not.toHaveBeenCalled();
    expect(shell().attributes['data-station']).toBe('1');
  });
  it('keyboard chapters work under reduced motion and End opens sign-in immediately', async () => {
    device.reducedMotion = true; await show();
    const shell = () => find(container, n => n.attributes.class === 'boat-journey')!;
    const press = (key: string) => act(async () => (reactProps(shell()).onKeyDown as (e: unknown) => void)({ key, target: shell(), preventDefault: vi.fn() }));
    await press('PageDown'); expect(shell().attributes['data-station']).toBe('1');
    await press('PageUp'); expect(shell().attributes['data-station']).toBe('0');
    await press('End'); expect(shell().attributes['data-panel']).toBe('login');
  });
  it('adult mode opens the same form beside Mok, the one fixed guide, live, and returns the learner to their stop', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(.6);
    const returnToStudent = vi.fn(); await show('adult', vi.fn(), returnToStudent);
    const shell = () => find(container, n => n.attributes.class === 'boat-journey')!;
    expect(find(container, n => n.attributes.class === 'journey-canvas')).not.toBeNull();
    expect(shell().attributes['data-panel']).toBe('login'); expect(shell().attributes['data-live-login']).toBe('');
    expect(shell().attributes['data-station']).toBe('4');
    expect(find(container, n => n.attributes.class === 'journey-login-place')!.textContent).toBe(`${journeyEn.signInVisit}${journeyEn.friends[4]}${journeyEn.stations[4]}`);
    expect(find(container, n => n.attributes.class === 'journey-signin-island')).toBeNull();
    await click(button(journeyEn.back)); expect(returnToStudent).toHaveBeenCalledOnce();
    await show('student'); expect(shell().attributes['data-station']).toBe('0');
  });
  it('Relief M-1: the in-form Student switch stays with Mok, and Back returns the learner to their own stop', async () => {
    const frames: (() => void)[] = []; let callbacks!: SceneCallbacks;
    Object.assign(window, {requestAnimationFrame: (fn: () => void) => frames.push(fn), cancelAnimationFrame: vi.fn()});
    sceneMount.mockClear(); sceneMount.mockImplementation((_host, _rail, cb) => { callbacks = cb; return {wake: vi.fn(), dispose: vi.fn(), retryStop: vi.fn()}; });
    vi.spyOn(Math, 'random').mockReturnValue(.6);
    await show(); await act(async () => { frames.shift()!(); frames.shift()!(); });
    await act(async () => callbacks.station(2));
    const shell = () => find(container, n => n.attributes.class === 'boat-journey')!;
    await show('adult'); expect(shell().attributes['data-station']).toBe('4');
    await show('student'); expect(shell().attributes['data-station']).toBe('4'); expect(shell().attributes['data-panel']).toBe('login');
    await show('adult'); expect(shell().attributes['data-station']).toBe('4');
    await click(button(journeyEn.back)); await show('student'); expect(shell().attributes['data-station']).toBe('2');
  });
  it('Relief minor 1: a deep link that opens the adult form with the sign-in notice keeps the rail on the friend', async () => {
    const frames: (() => void)[] = [];
    Object.assign(window, {requestAnimationFrame: (fn: () => void) => frames.push(fn), cancelAnimationFrame: vi.fn()});
    sceneMount.mockClear(); sceneMount.mockImplementation(() => ({wake: vi.fn(), dispose: vi.fn(), retryStop: vi.fn()}));
    vi.spyOn(Math, 'random').mockReturnValue(.6);
    await act(async () => root.render(createElement(BoatJourney, { kind: 'adult', showSignIn: true, locale: 'en', onAdult: vi.fn(), onStudent: vi.fn(), children: createElement('input', { id: 'login-identifier' }) })));
    await act(async () => { frames.shift()!(); frames.shift()!(); });
    expect(find(container, n => n.attributes.class === 'boat-journey')!.attributes['data-station']).toBe('4');
    expect(sceneMount.mock.calls[0][1].destination).toBe(4);
  });
  it('adult mode keeps the still plate under reduced motion and Lite', async () => {
    for (const pref of ['reducedMotion', 'lite'] as const) {
      Object.assign(device, { lite: false, reducedMotion: false, [pref]: true });
      vi.spyOn(Math, 'random').mockReturnValue(0); await show('adult');
      const shell = find(container, n => n.attributes.class === 'boat-journey')!;
      expect(shell.attributes['data-live-login']).toBeUndefined(); expect(shell.attributes['data-station']).toBe('0');
      expect(find(container, n => n.attributes.class === 'journey-signin-island')!.attributes['data-friend']).toBe('4');
      await act(async () => root.unmount()); root = createRoot(container as unknown as HTMLElement);
    }
  });
  it('captures swipes on the Board and caption, never behind a sheet or on controls', async () => {
    device.lite = true; await show();
    const shell = () => find(container, n => n.attributes.class === 'boat-journey')!;
    const swipe = async (target: FakeNode) => {
      await act(async () => {
        const props = reactProps(shell());
        (props.onPointerDown as (e: unknown) => void)({ pointerType: 'touch', pointerId: 1, clientX: 10, clientY: 180, target, currentTarget: shell() });
        (props.onPointerUp as (e: unknown) => void)({ pointerId: 1, clientX: 10, clientY: 100, target, currentTarget: shell() });
      });
    };
    await swipe(shell()); expect(shell().attributes['data-station']).toBe('1');
    const caption = find(container, n => n.attributes.class === 'journey-caption')!;
    await swipe(caption); expect(shell().attributes['data-station']).toBe('2');
    // Fake DOM has no closest(), so provide the native control exclusion explicitly.
    const control = button(journeyEn.next); Object.assign(control, { closest: () => control });
    await swipe(control); expect(shell().attributes['data-station']).toBe('2');
    await click(button(`${journeyEn.meet} ${journeyEn.friends[2]}`));
    await swipe(shell()); expect(shell().attributes['data-station']).toBe('2');
    await click(button(journeyEn.back));
    await click(button(journeyEn.studentDoor)); await swipe(shell()); expect(shell().attributes['data-station']).toBe('2');
  });
  it('sails from a caption button without also activating its click, but keeps taps and keyboard clicks', async () => {
    device.lite = true; await show(); await click(button(journeyEn.next));
    const shell = find(container, n => n.attributes.class === 'boat-journey')!;
    const meet = button(`${journeyEn.meet} ${journeyEn.friends[1]}`);
    // A native button is not a form, map, toolbar or sheet.
    Object.assign(meet, { closest: () => null });
    const down = () => (reactProps(shell).onPointerDown as (e: unknown) => void)({ pointerType: 'touch', pointerId: 1, clientX: 10, clientY: 180, target: meet, currentTarget: shell });
    await act(async () => {
      down();
      (reactProps(shell).onPointerUp as (e: unknown) => void)({ pointerId: 1, clientX: 10, clientY: 100, preventDefault: vi.fn() });
    });
    expect(shell.attributes['data-station']).toBe('2');
    const preventDefault = vi.fn(), stopPropagation = vi.fn();
    const capture = () => reactProps(shell).onClickCapture as (e: unknown) => void;
    capture()({ detail: 1, preventDefault, stopPropagation });
    expect(preventDefault).toHaveBeenCalledOnce(); expect(stopPropagation).toHaveBeenCalledOnce();
    preventDefault.mockClear();
    capture()({ detail: 0, preventDefault, stopPropagation });
    expect(preventDefault).not.toHaveBeenCalled();
    await act(async () => { down(); (reactProps(shell).onPointerUp as (e: unknown) => void)({ pointerId: 1, clientX: 10, clientY: 176 }); });
    capture()({ detail: 1, preventDefault, stopPropagation });
    expect(preventDefault).not.toHaveBeenCalled();
    expect(shell.attributes['data-station']).toBe('2');
  });
  it('keeps the live sea clear of a floating still while an island loads, retaining its notice and retry', async () => {
    const frames: (() => void)[] = [];
    Object.assign(window, { requestAnimationFrame: (fn: () => void) => { frames.push(fn); return frames.length; }, cancelAnimationFrame: vi.fn() });
    let callbacks: { ready: () => void; station: (i: number) => void; loading: (s: { index: number; status: string; arrived: boolean }) => void };
    const retryStop = vi.fn();
    sceneMount.mockImplementation((_host, _rail, cb) => { callbacks = cb; return { wake: vi.fn(), dispose: vi.fn(), retryStop }; });
    await show();
    expect(find(container, n => n.attributes.class === 'journey-still-picture')).not.toBeNull();
    await act(async () => { frames.shift()!(); frames.shift()!(); });
    await act(async () => { callbacks.ready(); callbacks.station(1); callbacks.loading({ index: 1, status: 'loading', arrived: true }); });
    expect(find(container, n => n.attributes.class === 'journey-still-picture')).toBeNull();
    expect(container.textContent).toContain(journeyEn.islandLoading.replace('{island}', journeyEn.stations[1]!));
    await act(async () => callbacks.loading({ index: 1, status: 'failed', arrived: true }));
    await click(button(journeyEn.retryIsland)); expect(retryStop).toHaveBeenCalledOnce();
  });
  it('does not intercept wheel scrolling inside a Lite panel with room to scroll', async () => {
    const listen = vi.spyOn(FakeNode.prototype, 'addEventListener'); device.lite = true; await show();
    const wheel = (listen.mock.calls as unknown as [string, (e: unknown) => void][]).find(([type]) => type === 'wheel')![1];
    const panel = find(container, n => n.attributes.class === 'journey-still')!;
    Object.assign(panel, { scrollTop: 0, scrollHeight: 900, clientHeight: 300, closest: () => panel });
    const preventDefault = vi.fn();
    await act(async () => wheel({ target: panel, deltaY: 100, deltaMode: 0, preventDefault }));
    expect(preventDefault).not.toHaveBeenCalled();
    expect(find(container, n => n.attributes.class === 'boat-journey')!.attributes['data-station']).toBe('0');
  });
  it('accepts successive touch chapters before the optional renderer mounts', async () => {
    await show();
    const shell = find(container, n => n.attributes.class === 'boat-journey')!;
    for (const chapter of [1, 2, 3]) {
      await act(async () => {
        const props = reactProps(shell);
        (props.onPointerDown as (e: unknown) => void)({ pointerType: 'touch', pointerId: 1, clientX: 10, clientY: 180, target: shell, currentTarget: shell });
        (props.onPointerUp as (e: unknown) => void)({ pointerId: 1, clientX: 10, clientY: 100, target: shell, currentTarget: shell });
      });
      expect(shell.attributes['data-station']).toBe(String(chapter));
    }
  });
  it('lets still-panel swipes travel only when the panel cannot scroll that way', async () => {
    device.reducedMotion = true; await show();
    const shell = find(container, n => n.attributes.class === 'boat-journey')!;
    const panel = find(container, n => n.attributes.class === 'journey-still')!;
    Object.assign(panel, { scrollTop: 0, scrollHeight: 900, clientHeight: 300,
      closest: (selector: string) => selector.includes('.journey-still') ? panel : null });
    const swipe = async (dy: number) => act(async () => {
      const props = reactProps(shell);
      (props.onPointerDown as (e: unknown) => void)({ pointerType: 'touch', pointerId: 1, clientX: 10, clientY: 180, target: panel, currentTarget: shell });
      (props.onPointerUp as (e: unknown) => void)({ pointerId: 1, clientX: 10, clientY: 180 + dy, target: panel, currentTarget: shell });
    });
    await swipe(-80); expect(shell.attributes['data-station']).toBe('0'); // Scroll down inside the panel.
    Object.assign(panel, { scrollTop: 600 });
    await swipe(-80); expect(shell.attributes['data-station']).toBe('1'); // At bottom, advance.
    await swipe(80); expect(shell.attributes['data-station']).toBe('1'); // Scroll up inside the panel.
    Object.assign(panel, { scrollTop: 0 });
    await swipe(80); expect(shell.attributes['data-station']).toBe('0'); // At top, go back.
  });
  it('ignores held travel keys rather than skipping through chapters', async () => {
    device.reducedMotion = true; await show();
    const shell = find(container, n => n.attributes.class === 'boat-journey')!;
    for (const key of [' ', 'ArrowDown', 'PageDown', 'End']) await act(async () => (reactProps(shell).onKeyDown as (e: unknown) => void)({ key, repeat: true, target: shell, preventDefault: vi.fn() }));
    expect(shell.attributes['data-station']).toBe('0'); expect(shell.attributes['data-panel']).toBe('none');
  });
  it('opens sign-in when requested by an offline notice, showing the existing form immediately', async () => {
    await act(async () => root.render(createElement(BoatJourney, { kind: 'student', locale: 'en', onAdult: vi.fn(), onStudent: vi.fn(), showSignIn: true, children: createElement('p', { className: 'synthetic-notice' }, 'Offline notice') })));
    expect(find(container, n => n.attributes.class === 'boat-journey')!.attributes['data-panel']).toBe('login');
    expect(find(container, n => n.attributes.class === 'journey-sheet')!.attributes.hidden).toBeUndefined();
    expect(find(container, n => n.attributes.class === 'synthetic-notice')!.textContent).toBe('Offline notice');
  });
  it('disables root pull-to-refresh only while mounted and restores the prior styles', async () => {
    const bodyStyle = { overflow: 'scroll', overscrollBehaviorY: 'contain' }, htmlStyle = { overflow: 'auto', overscrollBehaviorY: 'auto' };
    vi.stubGlobal('document', { body: { style: bodyStyle }, documentElement: { style: htmlStyle }, activeElement: null });
    await show(); expect(bodyStyle).toEqual({ overflow: 'hidden', overscrollBehaviorY: 'none' }); expect(htmlStyle).toEqual({ overflow: 'hidden', overscrollBehaviorY: 'none' });
    await act(async () => root.unmount());
    expect(bodyStyle).toEqual({ overflow: 'scroll', overscrollBehaviorY: 'contain' }); expect(htmlStyle).toEqual({ overflow: 'auto', overscrollBehaviorY: 'auto' });
  });
  it('returns focus to the Student door when a modal opener has disappeared', async () => {
    device.lite = true; await show(); await click(button(journeyEn.next));
    const previous = button(`${journeyEn.meet} ${journeyEn.friends[1]}`);
    await click(previous); Object.assign(previous, { isConnected: false });
    await click(button(journeyEn.back));
    expect(container.ownerDocument?.activeElement).toBe(button(journeyEn.studentDoor));
  });
});

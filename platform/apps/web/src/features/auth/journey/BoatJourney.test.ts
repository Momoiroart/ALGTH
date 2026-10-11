import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeDocument, reactProps, FakeNode } from '../fake-dom';
import { BoatJourney } from './BoatJourney';
import { journeyEn, journeyTh } from './copy';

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
      expect(html).toContain(t.signIn); expect(html).toContain(t.skip); expect(html).toContain('<form>'); expect(html).toContain('autoComplete="username"');
      for (const name of t.stations) expect(html).toContain(name);
      expect(html).not.toContain('<canvas'); expect(html).not.toContain('iframe');
    }
  });
  it('opens sign-in in one action and Escape restores its opener, without advancing the rail', async () => {
    await show(); const opener = button(journeyEn.signIn); await click(opener);
    const shell = () => find(container, n => n.attributes.class === 'boat-journey')!;
    expect(shell().attributes['data-panel']).toBe('login');
    await act(async () => (reactProps(shell()).onKeyDown as (e: unknown) => void)({ key: 'Escape', preventDefault: () => {} }));
    expect(shell().attributes['data-panel']).toBe('none'); expect(container.ownerDocument?.activeElement).toBe(opener); expect(shell().attributes['data-station']).toBe('0');
  });
  it('steps in calm mode without movement and keeps every Lite stop and sign-in usable', async () => {
    device.lite = true; await show(); await click(button(journeyEn.next));
    expect(find(container, n => n.attributes.class === 'boat-journey')!.attributes['data-station']).toBe('1');
    await click(button(journeyEn.skip)); expect(find(container, n => n.attributes.class === 'boat-journey')!.attributes['data-panel']).toBe('login');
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
    await click(button(journeyEn.skip)); preventDefault.mockClear();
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
  it('adult mode removes the canvas mount and opens the same form', async () => {
    const returnToStudent = vi.fn(); await show('adult', vi.fn(), returnToStudent); expect(find(container, n => n.attributes.class === 'journey-canvas')).toBeNull();
    expect(find(container, n => n.attributes.class === 'boat-journey')!.attributes['data-panel']).toBe('login');
    await click(button(journeyEn.back)); expect(returnToStudent).toHaveBeenCalledOnce();
  });
});

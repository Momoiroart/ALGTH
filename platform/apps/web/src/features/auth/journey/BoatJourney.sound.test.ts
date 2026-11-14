import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { BoatJourney } from './BoatJourney';
import { journeyEn as t } from './copy';
import { FakeDocument, FakeNode, reactProps } from '../fake-dom';
import { setDevicePref } from '../../../lib/devicePrefs';
import { playCue, stopCues } from '../../../lib/sound';

const find = (n: FakeNode, check: (n: FakeNode) => boolean): FakeNode | null => check(n) ? n : n.childNodes.reduce<FakeNode | null>((hit, c) => hit ?? find(c, check), null);
const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
const node = () => ({ connect<T>(to: T) { return to; }, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), Q: param() });

it('explicit sound opt-in unlocks the real scoped cue engine even after a saved mute; quiet/form/adult stay silent', async () => {
  vi.useFakeTimers(); const oscillators = vi.fn(node);
  const ctx = { state: 'running', currentTime: 0, sampleRate: 1000, destination: node(), createGain: node, createBiquadFilter: node,
    createOscillator: oscillators, createBufferSource: node, createBuffer: (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) }),
    createDynamicsCompressor: () => ({ ...node(), threshold: param(), ratio: param(), attack: param(), release: param() }) };
  const doc = new FakeDocument(), container = doc.createElement('div');
  Object.assign(doc, { hidden: false, documentElement: doc.createElement('html'), querySelector: () => find(container, n => 'data-learner-sound' in n.attributes) });
  vi.stubGlobal('document', doc); vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
  vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }), AudioContext: function () { return ctx; } });
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  setDevicePref('sound', false); const root = createRoot(container as unknown as HTMLElement);
  const render = (kind: 'student' | 'adult' = 'student') => act(async () => root.render(createElement(BoatJourney, { kind, locale: 'en', onAdult() {}, onStudent() {}, children: createElement('input') })));
  const click = (text: string) => act(async () => { const button = find(container, n => n.nodeName === 'BUTTON' && n.textContent === text)!;
    (reactProps(button).onClick as (e: unknown) => void)({ currentTarget: button, isTrusted: true, stopPropagation() {} }); });
  try {
    await render(); expect(playCue('step')).toBe(false); expect(oscillators).not.toHaveBeenCalled();
    await click(t.boardSound); expect(find(container, n => n.attributes.class === 'boat-journey')!.attributes).toHaveProperty('data-learner-sound');
    expect(find(container, n => n.attributes.class === 'journey-sound')!.attributes['aria-pressed']).toBe('true');
    await act(async () => vi.advanceTimersByTime(40)); expect(oscillators).toHaveBeenCalled();
    await click(t.soundOn); expect(playCue('step')).toBe(false);
    await click(t.soundOff); expect(playCue('step')).toBe(true);
    await click(t.studentDoor); expect(playCue('step')).toBe(false);
    await render('adult'); expect(playCue('step')).toBe(false);
  } finally { await act(async () => root.unmount()); stopCues(); setDevicePref('sound', true); vi.useRealTimers(); vi.unstubAllGlobals(); }
});

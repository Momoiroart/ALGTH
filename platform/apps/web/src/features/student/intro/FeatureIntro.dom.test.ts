// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FeatureIntro, CUTSCENE_MAX_MS, shotTimes } from './FeatureIntro';
import { introKey, introMemory, intros } from './introMemory';

const shots = [
  { art: 'a.webp', caption: { en: 'Night falls on the camp.', th: 'ค่ำแล้วที่แคมป์' } },
  { art: 'b.webp', caption: { en: 'Drag a step into the path.', th: 'ลากคำสั่งลงแถบ' } },
];
const title = { en: 'New: drag', th: 'ใหม่: ลาก' };
let host: HTMLDivElement; let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
  intros.forget('guest', 'ck.test-drag');
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); document.body.innerHTML = ''; vi.useRealTimers(); vi.unstubAllGlobals(); });

function Harness({ onFinish }: { onFinish: (how: string) => void }) {
  const [done, setDone] = useState(false);
  return createElement('div', null,
    createElement('button', { id: 'target', onClick: () => setDone(true) }, 'do it'),
    createElement(FeatureIntro, { featureId: 'ck.test-drag', locale: 'en', title, cutscene: shots, tutorial: { target: '#target', say: { en: 'Drag it', th: 'ลากเลย' }, done }, onFinish }));
}
const button = (name: string) => [...document.querySelectorAll('button')].find(b => b.textContent === name) as HTMLButtonElement | undefined;

describe('FeatureIntro', () => {
  it('plays the cutscene, then coaches until the learner really does it, then never again', async () => {
    const onFinish = vi.fn();
    await act(async () => root.render(createElement(Harness, { onFinish })));
    expect(document.querySelector('.intro-cutscene [role=dialog], .intro-cutscene')?.getAttribute('role')).toBe('dialog');
    expect(document.body.textContent).toContain('Night falls on the camp.');
    await act(async () => button('Next')!.click());
    expect(document.body.textContent).toContain('Drag a step into the path.');
    await act(async () => button("Let's try")!.click());
    expect(document.querySelector('.intro-cutscene')).toBeNull();
    expect(document.querySelector('.intro-coach')?.textContent).toContain('Drag it');
    await act(async () => (document.getElementById('target') as HTMLButtonElement).click());
    expect(document.querySelector('.intro-coach')).toBeNull();
    expect(onFinish).toHaveBeenCalledWith('done');
    expect(intros.seen('guest', 'ck.test-drag')).toBe(true);
    await act(async () => root.render(createElement('div')));
    await act(async () => root.render(createElement(Harness, { onFinish })));
    expect(document.querySelector('.intro-cutscene')).toBeNull();
    expect(document.querySelector('.intro-coach')).toBeNull();
  });

  it('Esc skips everything and remembers it', async () => {
    const onFinish = vi.fn();
    await act(async () => root.render(createElement(Harness, { onFinish })));
    await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    expect(document.querySelector('.intro-cutscene')).toBeNull();
    expect(onFinish).toHaveBeenCalledWith('skipped');
    expect(intros.seen('guest', 'ck.test-drag')).toBe(true);
  });

  it('moves on by itself in full motion and waits for Next when calm', async () => {
    vi.useFakeTimers();
    await act(async () => root.render(createElement(Harness, { onFinish: vi.fn() })));
    await act(async () => { vi.advanceTimersByTime(2700); });
    expect(document.body.textContent).toContain('Drag a step into the path.');
    await act(async () => root.unmount()); root = createRoot(host); intros.forget('guest', 'ck.test-drag');
    document.documentElement.setAttribute('data-lite', '');
    try {
      await act(async () => root.render(createElement(Harness, { onFinish: vi.fn() })));
      await act(async () => { vi.advanceTimersByTime(9000); });
      expect(document.body.textContent).toContain('Night falls on the camp.');
      expect(document.querySelector('.intro-cutscene')?.hasAttribute('data-calm')).toBe(true);
    } finally { document.documentElement.removeAttribute('data-lite'); }
  });
});

describe('intro memory', () => {
  it('keeps one seen bit per learner and feature, and treats unreadable storage as seen', () => {
    const data = new Map<string, string>();
    const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
    const memory = introMemory(store);
    expect(memory.seen('a', 'ck.drag-program')).toBe(false);
    memory.mark('a', 'ck.drag-program');
    expect(data.get(introKey('a', 'ck.drag-program'))).toBe('1');
    expect(memory.seen('b', 'ck.drag-program')).toBe(false);
    const broken = introMemory({ getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => {} });
    expect(broken.seen('a', 'x.y')).toBe(true);
    expect(introMemory(null).seen('a', 'x.y')).toBe(true);
  });
  it('keeps any cutscene under 8 s', () => {
    const times = shotTimes(Array.from({ length: 6 }, () => ({ art: '', caption: { en: '', th: '' }, ms: 3000 })));
    expect(times.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(CUTSCENE_MAX_MS);
  });
});

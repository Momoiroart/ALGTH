import { describe, expect, it, vi } from 'vitest';
import { holdInView } from './holdInView';

const fakeWindow = () => {
  const listeners = new Map<string, () => void>();
  let resized: () => void = () => {};
  const observer = { observe: vi.fn(), disconnect: vi.fn() };
  const win = {
    innerHeight: 800, document: { body: {} },
    ResizeObserver: function (cb: () => void) { resized = cb; return observer; },
    addEventListener: (name: string, cb: () => void) => listeners.set(name, cb),
    removeEventListener: (name: string) => listeners.delete(name),
    setTimeout: vi.fn(() => 1), clearTimeout: vi.fn(),
  };
  return { win: win as unknown as Window & typeof globalThis, listeners, observer, resize: () => resized() };
};

describe('holdInView (fix request B)', () => {
  it('brings the roster back when the page grows above it, and stops at the first user scroll', () => {
    const { win, listeners, observer, resize } = fakeWindow();
    let top = 0;
    const target = { getBoundingClientRect: () => ({ top }), scrollIntoView: vi.fn() } as unknown as HTMLElement;
    holdInView(target, 2000, win);
    resize();
    expect(target.scrollIntoView).not.toHaveBeenCalled();
    top = 600; resize();
    expect(target.scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
    listeners.get('wheel')!();
    expect(observer.disconnect).toHaveBeenCalled();
    expect(listeners.size).toBe(0);
  });
});

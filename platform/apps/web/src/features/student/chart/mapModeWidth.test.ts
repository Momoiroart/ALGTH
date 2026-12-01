// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useBox } from './useChartScene';

it('keeps outer mode width stable when a 6px 3D frame changes inner geometry', async () => {
  let inner = 504;
  let notify: (() => void) | undefined;
  const seen: { width: number; outerWidth?: number }[] = [];
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { notify = callback; }
    observe() {} disconnect() {}
  });
  function Probe() {
    const [ref, box] = useBox<HTMLDivElement>();
    seen.push(box);
    return createElement('div', { ref: (node: HTMLDivElement | null) => {
      if (node) {
        Object.defineProperty(node, 'clientWidth', { configurable: true, get: () => inner });
        Object.defineProperty(node, 'clientHeight', { configurable: true, value: 500 });
        node.getBoundingClientRect = () => ({ width: 504, height: 500, x: 0, y: 0, top: 0, left: 0, right: 504, bottom: 500, toJSON() {} });
      }
      ref.current = node;
    } });
  }
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(Probe)));
    expect(seen.at(-1)).toMatchObject({ width: 504, outerWidth: 504 });
    inner = 492;
    await act(async () => notify?.());
    expect(seen.at(-1)).toMatchObject({ width: 492, outerWidth: 504 });
  } finally {
    await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals();
  }
});

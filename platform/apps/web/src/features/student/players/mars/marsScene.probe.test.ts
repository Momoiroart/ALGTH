// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { mountMarsScene } from './marsScene';

afterEach(() => { vi.restoreAllMocks(); });

it.each(['null', 'throws', 'WebGL 1 only'])('returns to the board silently when context creation yields %s', mode => {
  const canvas = document.createElement('canvas');
  const error = vi.spyOn(console, 'error');
  const onLost = vi.fn();
  const get = vi.spyOn(canvas, 'getContext').mockImplementation(kind => {
    if (mode === 'throws') throw new Error('context creation disabled');
    if (mode === 'WebGL 1 only' && kind === 'webgl') return {} as WebGLRenderingContext;
    return null;
  });
  const view = mountMarsScene(canvas, { calm: false, onFrame: vi.fn(), onReady: vi.fn(), onLost });
  expect(view).toBeNull();
  expect(get.mock.calls[0]?.[0]).toBe('webgl2');
  expect(onLost).toHaveBeenCalledExactlyOnceWith('renderer');
  expect(error).not.toHaveBeenCalled();
});

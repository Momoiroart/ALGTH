// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { CameraSwitch } from './CameraSwitch';

it('uses V only for the game and keeps a stable name while announcing the current view', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const input = document.createElement('input');
  document.body.append(host, input);
  const root = createRoot(host);
  const onChange = vi.fn();
  const key = (target: HTMLElement, options: KeyboardEventInit = {}) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'v', bubbles: true, ...options }));
  try {
    await act(() => root.render(createElement(CameraSwitch, { thai: true, view: 'story', onChange })));
    const button = host.querySelector('button')!;
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.getAttribute('aria-label')).toContain('มุมสูง');
    key(input);
    key(host, { ctrlKey: true });
    key(host, { repeat: true });
    key(host, { isComposing: true });
    expect(onChange).not.toHaveBeenCalled();
    key(host, { code: 'KeyV', key: 'อ' });
    expect(onChange).toHaveBeenCalledExactlyOnceWith('birdseye');
    await act(() => root.render(createElement(CameraSwitch, { thai: false, view: 'birdseye', onChange })));
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.getAttribute('aria-label')).toContain("Bird's-eye");
    button.click();
    expect(onChange).toHaveBeenLastCalledWith('story');
  } finally {
    await act(() => root.unmount());
    input.remove();
    host.remove();
    vi.unstubAllGlobals();
  }
});

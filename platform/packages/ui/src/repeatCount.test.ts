// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { RepeatCountControl } from './repeatCount';

const roots: ReturnType<typeof createRoot>[] = [];
afterEach(() => { for (const root of roots.splice(0)) act(() => root.unmount()); document.body.replaceChildren(); });
function mount(value = 2, disabled = false) {
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host); roots.push(root); const onChange = vi.fn();
  act(() => root.render(createElement(RepeatCountControl, { value, disabled, onChange, label: 'Repeat Right', decreaseLabel: 'Fewer repeats', increaseLabel: 'More repeats' })));
  return { host, onChange };
}
it('names the action and count and changes count using native buttons', () => {
  const { host, onChange } = mount();
  expect(host.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Repeat Right');
  expect(host.querySelector('output')?.textContent).toBe('2');
  const buttons = host.querySelectorAll('button');
  expect(buttons[0].getAttribute('aria-label')).toBe('Fewer repeats');
  expect(buttons[1].getAttribute('aria-label')).toBe('More repeats');
  // The kit does not depend on lucide-react (the cloud build installs the UI package alone); icons come in as props.
  expect(buttons[0].querySelector('svg')?.getAttribute('data-icon')).toBe('minus');
  expect(buttons[1].querySelector('svg')?.getAttribute('data-icon')).toBe('plus');
  act(() => buttons[1].click()); expect(onChange).toHaveBeenLastCalledWith(3);
});
it('keeps boundary buttons focusable without emitting out-of-range or redundant changes', () => {
  const { host, onChange } = mount(1);
  const lower = host.querySelectorAll('button')[0];
  expect(lower.disabled).toBe(false); expect(lower.getAttribute('aria-disabled')).toBe('true');
  act(() => lower.click()); expect(onChange).not.toHaveBeenCalled();
  const upper = mount(12); expect(upper.host.querySelectorAll('button')[1].getAttribute('aria-disabled')).toBe('true');
  act(() => upper.host.querySelectorAll('button')[1].click()); expect(upper.onChange).not.toHaveBeenCalled();
  const stopped = mount(2, true); expect([...stopped.host.querySelectorAll('button')].every(b => b.disabled)).toBe(true);
});
it('handles arrow keys locally rather than bubbling into game movement', () => {
  const { host, onChange } = mount(); const outside = vi.fn(); document.body.addEventListener('keydown', outside);
  const event = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true });
  act(() => host.querySelector('button')!.dispatchEvent(event));
  expect(onChange).toHaveBeenCalledWith(3); expect(event.defaultPrevented).toBe(true); expect(outside).not.toHaveBeenCalled();
  document.body.removeEventListener('keydown', outside);
});

// @vitest-environment jsdom
import { act, createElement as h, Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { HarborNavigation } from './HarborNavigation';

it('opens the compact route list and restores trigger focus when Escape closes it', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    act(() => root.render(h(HarborNavigation, {
      label: 'Main navigation',
      currentLabel: 'Harbor',
      children: h(Fragment, null,
        h('a', { href: '/learn?class=class-a', 'aria-current': 'page' }, 'Harbor'),
        h('a', { href: '/learn/courses?class=class-a' }, 'Learn'),
      ),
    })));
    const trigger = host.querySelector('button')!;
    const links = host.querySelector('nav')!;
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe(links.id);

    act(() => trigger.click());
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(links.hasAttribute('data-open')).toBe(true);

    const first = links.querySelector('a')!;
    act(() => first.focus());
    expect(document.activeElement).toBe(first);
    act(() => { first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(links.hasAttribute('data-open')).toBe(false);
    expect(document.activeElement).toBe(trigger);
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});

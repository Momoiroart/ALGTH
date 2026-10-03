import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, useNavigate, type NavigateFunction } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeDocument } from '../auth/fake-dom';
import { ScrollToTop } from './ScrollToTop';

// Relief's 3 Oct 16:54 P3 #6: after signing in, Home opened at the sign-in page's scroll (its hero cut off, the skip link
// over the side menu). Synthetic paths only.
describe('a new page opens at its top', () => {
  let root: Root | undefined; let navigate!: NavigateFunction; const scrollTo = vi.fn();
  function Driver() { navigate = useNavigate(); return null; }
  beforeEach(async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    scrollTo.mockClear();
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {}, scrollTo });
    root = createRoot(new FakeDocument().createElement('div') as unknown as HTMLElement);
    await act(async () => { root!.render(createElement(MemoryRouter, { initialEntries: ['/login'] }, createElement(ScrollToTop), createElement(Driver))); });
  });
  afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.unstubAllGlobals(); });
  /** A link (push), a redirect (replace), or Back and Forward (a number). */
  const go = (to: string | number, replace = false) => act(async () => { await (typeof to === 'number' ? navigate(to) : navigate(to, { replace })); });

  it('a redirect or a link to a new path scrolls to the top; the first load, Back, Forward and a new hash keep their place', async () => {
    expect(scrollTo, 'the first load').not.toHaveBeenCalled();
    await go('/learn', true);
    expect(scrollTo.mock.calls, 'the sign-in page sends Home in its place').toEqual([[0, 0]]);
    await go('/learn/me');
    expect(scrollTo, 'a link').toHaveBeenCalledTimes(2);
    await go(-1);
    await go(1);
    expect(scrollTo, 'Back and Forward keep the scroll the browser restores').toHaveBeenCalledTimes(2);
    await go('/learn/me#theme');
    expect(scrollTo, 'a new hash alone keeps its place').toHaveBeenCalledTimes(2);
  });
  it('the shell renders it once, inside the router, beside ThemeSync', () => {
    const shell = readFileSync(new URL('../../PlatformApp.tsx', import.meta.url), 'utf8');
    expect(shell.split('<ScrollToTop/>').length - 1).toBe(1);
    expect(shell).toContain('<ThemeSync/><ScrollToTop/>');
  });
});

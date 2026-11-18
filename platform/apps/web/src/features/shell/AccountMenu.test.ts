import { dom, resetDom, removeDom, elementsIn, type PageElement } from '../operations/payDialogTestDom';
import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';
import { AdminWorkspaceContext } from '../operations/admin-v2/useAdminWorkspace';
import { AccountControls } from './AccountControls';

// Synthetic account only.
const auth = vi.hoisted(() => ({
  locale: 'en' as 'en' | 'th', roles: ['admin'] as string[], passwordSaving: false, passwordChangeAvailable: true,
  session: { user: { id: 'synthetic-admin' } } as { user: { id: string } } | null,
  profile: { id: 'synthetic-admin', status: 'active', must_change_password: false } as Record<string, unknown>,
}));
vi.mock('../auth/AuthProvider', async importOriginal => {
  const actual = await importOriginal<typeof import('../auth/AuthProvider')>();
  const [{ authEn: en }, { authTh: th }] = await Promise.all([import('../../i18n/auth.en'), import('../../i18n/auth.th')]);
  return { ...actual, useAuth: () => auth, useAuthCopy: () => auth.locale === 'en' ? en : th };
});

const motion = vi.hoisted(() => ({ reduced: false, fromTo: vi.fn(), revert: vi.fn() }));
vi.mock('gsap', () => ({ gsap: {
  fromTo: motion.fromTo,
  matchMedia: () => ({
    add: (_query: string, animate: () => void) => { if (!motion.reduced) animate(); },
    revert: motion.revert,
  }),
} }));
const workspace = { enabled: true, toggle: vi.fn(), setEnabled: vi.fn() };
const controls = (path = '/admin/classes') => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [path] },
  createElement(AdminWorkspaceContext.Provider, { value: workspace }, createElement(AccountControls))));
afterEach(() => { Object.assign(auth, { locale: 'en', roles: ['admin'], passwordSaving: false }); });

// Existing approved shell31f8dbee regression suite ported onto Classes5de251c0.
// This retains its current SSR/synthetic-DOM/CSS seams, not a new browser or test boundary.
describe('Shell 1-row: the phone "Account settings" button for the admin bar', () => {
  for (const [locale, copy] of [['en', authEn], ['th', authTh]] as const) it(`${locale}: wraps both account links in a closed list named by its button`, () => {
    auth.locale = locale;
    const html = controls();
    const button = html.match(/<button type="button" class="account-menu-toggle"[^>]*>/)?.[0] ?? '';
    expect(button).toContain('aria-expanded="false"');
    expect(button).toContain(`aria-label="${copy.accountMenu}"`);
    expect(button).toContain(`title="${copy.accountMenu}"`);
    expect(html).toContain(`<span>${copy.accountMenu}</span></button>`);
    const controlsId = button.match(/aria-controls="([^"]+)"/)?.[1];
    expect(controlsId).toBeTruthy();
    const list = html.match(new RegExp(`<div id="${controlsId}" class="account-menu">(.*?)</div>`))?.[1] ?? '';
    expect(list).toContain(`<span>${copy.changePassword}</span>`);
    expect(list).toContain(`<span>${copy.twoStep.link}</span>`);
    expect(html).not.toContain('data-open');
    expect(list).not.toContain('account-signout');
    expect(list).not.toContain('admin-look-switch');
  });
  it('keeps expanded laptop actions compact and clips the whole phone wordmark beside the labelled account control', () => {
    const css = readFileSync(new URL('./platform-shell.css', import.meta.url), 'utf8');
    expect(css).toContain('@media(min-width:1101px) and (max-width:1439px)');
    expect(css).toContain('.app-topbar .account-controls{flex-wrap:nowrap;font-size:14px}');
    expect(css).toContain('.app-frame .app-topbar:has(.account-menu-toggle) .brand>span:last-child{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}');
  });
  it('uses the documented control radius for role links', () => {
    const css = readFileSync(new URL('./platform-shell.css', import.meta.url), 'utf8');
    expect(css.match(/\.app-topbar \.account-menu-roles a\{[^}]+\}/)?.[0]).toContain('border-radius:var(--radius-control)');
  });
  it('is not there when only one account link shows (a teacher)', () => {
    auth.roles = ['teacher'];
    const html = controls('/teach');
    expect(html).toContain('class="account-password"');
    expect(html).not.toContain('account-menu');
  });
  it('closes on a chosen link or a new page', () => {
    const source = readFileSync(new URL('./AccountControls.tsx', import.meta.url), 'utf8');
    expect(source).toContain('useEffect(() => { setMenuOpen(false); }, [location.pathname]);');
    expect(source.match(/onClick=\{closeMenu\}/g)).toHaveLength(2);
    expect(source).toContain('<RoleSwitcher className="account-menu-roles" onPick={closeMenu}/>');
  });
  it('draws the button and list only below 640 px; from 640 px the links sit in the bar as before', () => {
    const css = readFileSync(new URL('./platform-shell.css', import.meta.url), 'utf8');
    expect(css).toContain('.account-menu-toggle{display:none}');
    expect(css).toContain('.account-menu-wrap,.account-menu{display:contents}');
    expect(css).toMatch(/@media\(max-width:639px\)\{\s*\.account-menu-wrap\{display:block;position:relative\}/);
    expect(css).not.toMatch(/[\u200B-\u200D\u2060\uFEFF]/);
    expect(css).toContain('.app-topbar .account-menu[data-open] .account-password.active{border-color:var(--color-primary);background:var(--color-primary-soft);color:var(--color-primary)}');
    expect(css).toMatch(/@media\(max-width:1100px\)\{\s*\.account-menu-wrap\[data-roles\]\{display:block;position:relative\}/);
    expect(css).toContain('.account-menu-roles{display:none}');
    expect(css).toContain('.account-menu-wrap[data-roles] .account-menu[data-open],.account-menu-wrap[data-roles] .account-menu[data-open] .account-menu-roles{display:flex}');
    expect(css).toContain('@media(max-width:389px){.app-topbar:has(.account-password) .brand b{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.app-topbar:has(.account-password) .brand{min-width:44px;justify-content:center}}');
    expect(css).toContain('@media(min-width:901px) and (max-width:1439px){.app-topbar:has(.account-password) .language-switch>span{display:none}}');
    expect(readFileSync(new URL('./admin-look.css', import.meta.url), 'utf8')).toMatch(/@media \(max-width: 1679px\) \{\s*\.account-controls \.admin-look-rest \{/);
  });
});

describe('Fix 5: the space links go into the list for an account with more than one space', () => {
  for (const [locale, copy] of [['en', authEn], ['th', authTh]] as const) it(`${locale}: an admin who also teaches gets both space links in the list, marked data-roles`, () => {
    auth.locale = locale; auth.roles = ['admin', 'teacher'];
    const html = controls();
    expect(html).toMatch(/<div class="account-menu-wrap" data-roles="true">/);
    const list = html.match(/<div id="[^"]+" class="account-menu">(.*)<\/div><\/div>/)?.[1] ?? '';
    const roles = list.match(/<nav class="account-menu-roles" aria-label="([^"]+)">(.*?)<\/nav>/);
    expect(roles?.[1]).toBe(copy.switchRole);
    expect(roles?.[2]).toContain(`>${copy.roles.admin}</a>`);
    expect(roles?.[2]).toContain(`>${copy.roles.teacher}</a>`);
    expect(html).toContain(`<nav class="auth-role-switcher" aria-label="${copy.switchRole}">`);
  });
  it('a teacher who is also a parent gets the list too (one account link)', () => {
    auth.roles = ['teacher', 'parent'];
    const html = controls('/teach');
    expect(html).toMatch(/<div class="account-menu-wrap" data-roles="true">/);
    expect(html).toContain('class="account-menu-roles"');
  });
  it('a one-space admin keeps the phone-only list, with no space links in it', () => {
    const html = controls();
    expect(html).toContain('<div class="account-menu-wrap">');
    expect(html).not.toContain('account-menu-roles');
  });
  it('while the card password still has to be replaced, no list and no space links', () => {
    auth.roles = ['admin', 'teacher'];
    auth.profile = { ...auth.profile, must_change_password: true };
    try { expect(controls()).not.toContain('account-menu'); } finally { auth.profile = { ...auth.profile, must_change_password: false }; }
  });
});

describe('Fix 1: how the open list closes (behaviour, synthetic DOM)', () => {
  let root: Root | undefined;
  async function mount(path = '/admin/classes') {
    if (!root) root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    await act(async () => { root!.render(createElement(MemoryRouter, { initialEntries: [path] },
      createElement(AdminWorkspaceContext.Provider, { value: workspace }, createElement(AccountControls)))); });
  }
  const byClass = (name: string) => elementsIn(dom.document.body).find(element => (element.getAttribute('class') ?? '').split(' ').includes(name)) ?? null;
  const toggle = () => byClass('account-menu-toggle')!;
  const list = () => byClass('account-menu')!;
  const isOpen = () => list().hasAttribute('data-open');
  const links = () => elementsIn(list()).filter(element => element.tagName === 'A');
  const fire = (target: PageElement, type: string, extra: Record<string, unknown> = {}) => act(async () => { target.dispatchEvent({ ...dom.event(type), ...extra } as never); });
  async function open() {
    await fire(toggle(), 'click');
    expect(isOpen()).toBe(true);
    toggle().focus();
  }
  afterEach(async () => { await act(async () => root?.unmount()); root = undefined; resetDom(); });
  afterAll(removeDom);

  it('Escape in the list closes it and gives the focus back to its button', async () => {
    await mount(); await open();
    const link = links()[0]!; link.focus();
    await fire(link, 'keydown', { key: 'Escape' });
    expect(isOpen()).toBe(false);
    expect(dom.document.activeElement).toBe(toggle());
  });
  it('Escape on its button closes it too', async () => {
    await mount(); await open();
    await fire(toggle(), 'keydown', { key: 'Escape' });
    expect(isOpen()).toBe(false);
  });
  it('an Escape with the focus elsewhere on the page is left alone (no close, no focus taken)', async () => {
    await mount(); await open();
    const signOut = byClass('account-signout')!; signOut.focus();
    await fire(signOut, 'keydown', { key: 'Escape' });
    expect(isOpen()).toBe(true);
    expect(dom.document.activeElement).toBe(signOut);
  });
  it('an Escape another handler already took is left alone', async () => {
    await mount(); await open();
    const link = links()[0]!; link.focus();
    await fire(link, 'keydown', { key: 'Escape', defaultPrevented: true });
    expect(isOpen()).toBe(true);
    expect(dom.document.activeElement).toBe(link);
  });
  it('other keys do nothing', async () => {
    await mount(); await open();
    await fire(toggle(), 'keydown', { key: 'Enter' });
    expect(isOpen()).toBe(true);
  });
  it('focus moving out of it (Tab past its last link) closes it; moving inside it keeps it open', async () => {
    await mount(); await open();
    const [first, second] = links();
    await fire(toggle(), 'focusout', { relatedTarget: first });
    expect(isOpen()).toBe(true);
    await fire(first!, 'focusout', { relatedTarget: second });
    expect(isOpen()).toBe(true);
    await fire(second!, 'focusout', { relatedTarget: null });
    expect(isOpen()).toBe(true);
    await fire(second!, 'focusout', { relatedTarget: byClass('account-signout') });
    expect(isOpen()).toBe(false);
  });
  it('a press outside closes it; a press inside does not', async () => {
    await mount(); await open();
    await fire(links()[0]!, 'pointerdown');
    expect(isOpen()).toBe(true);
    await fire(byClass('account-signout')!, 'pointerdown');
    expect(isOpen()).toBe(false);
  });
  function fakeMedia() {
    const queries: { media: string; listeners: Set<() => void> }[] = [];
    const page = dom.document.defaultView as { matchMedia?: unknown };
    page.matchMedia = (media: string) => {
      const query = { media, listeners: new Set<() => void>() };
      queries.push(query);
      return { media, matches: true, addEventListener: (_: string, fn: () => void) => query.listeners.add(fn), removeEventListener: (_: string, fn: () => void) => query.listeners.delete(fn) };
    };
    const live = () => queries.filter(query => query.listeners.size > 0);
    const change = () => act(async () => {
      for (const element of elementsIn(dom.document.body)) if (!('getClientRects' in element)) Object.assign(element, { getClientRects: () => [{}] });
      for (const query of live()) for (const fn of [...query.listeners]) fn();
    });
    return { live, change, restore: () => { delete page.matchMedia; } };
  }
  for (const [label, roles, media] of [['an admin who also teaches (space links, 1100 px)', ['admin', 'teacher'], '(max-width: 1100px)'], ['a one-space admin (phone-only list, 640 px)', ['admin'], '(max-width: 639px)']] as const) it(`${label}: widening past the button closes the open list`, async () => {
    const screen = fakeMedia();
    try {
      auth.roles = [...roles];
      await mount();
      expect(screen.live().map(query => query.media)).toEqual([media]);
      await open();
      expect(screen.live().map(query => query.media)).toEqual([media]);
      await screen.change();
      expect(isOpen()).toBe(false);
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
      expect(screen.live().map(query => query.media)).toEqual([media]);
      await screen.change();
      expect(isOpen()).toBe(false);
    } finally { screen.restore(); }
  });
  for (const [roles, focused, expected] of [
    [['admin'], 'toggle', 'password'],
    [['admin'], 'closed-toggle', 'password'],
    [['admin', 'teacher'], 'closed-toggle', 'password'],
    [['admin'], 'password', 'password'],
    [['admin', 'teacher'], 'role', 'role'],
    [['admin', 'teacher'], 'toggle', 'password'],
    [['admin', 'teacher'], 'outside', 'outside'],
  ] as const) it(`${roles.join('+')}: breakpoint keeps or recovers ${focused} focus without stealing it`, async () => {
    const screen = fakeMedia();
    try {
      auth.roles = [...roles]; await mount();
      if (focused !== 'closed-toggle') await open();
      const role = elementsIn(byClass('account-menu-roles') ?? list()).find(e => e.tagName === 'A');
      const password = byClass('account-password')!;
      const outside = byClass('account-signout')!;
      const target = focused === 'toggle' || focused === 'closed-toggle' ? toggle() : focused === 'role' ? role! : focused === 'outside' ? outside : password;
      const wideRole = elementsIn(byClass('auth-role-switcher')!).find(e => e.tagName === 'A')!;
      // Only disappearing controls have no layout box after the breakpoint. This is a geometry model, not CSS acceptance.
      for (const element of elementsIn(dom.document.body)) Object.assign(element, {
        getClientRects: () => element === toggle() || elementsIn(byClass('account-menu-roles') ?? list()).includes(element) && element !== password && auth.roles.length > 1 ? [] : [{}],
      });
      target.focus(); await screen.change();
      expect(isOpen()).toBe(false);
      expect(dom.document.activeElement).toBe(expected === 'outside' ? outside : expected === 'role' ? wideRole : password);
    } finally { screen.restore(); }
  });
  it('opens through GSAP and reverts its media lifecycle when closed; reduced motion stays still', async () => {
    const screen = fakeMedia();
    motion.fromTo.mockClear(); motion.revert.mockClear();
    try {
      await mount(); await open();
      expect(motion.fromTo).toHaveBeenCalledTimes(1);
      const revertsBefore = motion.revert.mock.calls.length;
      await fire(toggle(), 'click');
      expect(motion.revert.mock.calls.length).toBeGreaterThan(revertsBefore);
      motion.fromTo.mockClear(); motion.reduced = true;
      await open(); expect(motion.fromTo).not.toHaveBeenCalled();
      expect(readFileSync(new URL('./platform-shell.css', import.meta.url), 'utf8')).not.toContain('@keyframes account-menu-in');
    } finally { motion.reduced = false; screen.restore(); }
  });
  for (const path of ['/account/password', '/admin/classes']) it(`choosing an account link from ${path} returns focus before hiding it`, async () => {
    await mount(path); await open();
    Object.assign(toggle(), { getClientRects: () => [{}] });
    const password = byClass('account-password')!;
    password.focus(); await fire(password, 'click');
    expect(isOpen()).toBe(false);
    expect(dom.document.activeElement === toggle()).toBe(true);
  });
  it('a password save holds the activated account link and keeps its focus/menu', async () => {
    auth.passwordSaving = true;
    await mount('/account/password'); await open();
    Object.assign(toggle(), { getClientRects: () => [{}] });
    const password = byClass('account-password')!;
    password.focus(); await fire(password, 'click');
    expect(isOpen()).toBe(true);
    expect(dom.document.activeElement === password).toBe(true);
  });
  it('a chosen space link closes it (fix 5)', async () => {
    auth.roles = ['admin', 'teacher'];
    await mount(); await open();
    const spaceLinks = elementsIn(byClass('account-menu-roles')!).filter(element => element.tagName === 'A');
    expect(spaceLinks).toHaveLength(2);
    await fire(spaceLinks[1]!, 'click');
    expect(isOpen()).toBe(false);
  });
});

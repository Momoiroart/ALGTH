import { readFileSync } from 'node:fs';
import { dom, resetDom, removeDom, elementsIn, reactProps } from '../operations/payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';
import { AdminWorkspaceContext } from '../operations/admin-v2/useAdminWorkspace';
import { AccountControls } from './AccountControls';
import { AdminLookHint, AdminLookSwitch, useAdminLookToggle } from './AdminLookSwitch';
import { hintKey } from '../operations/admin-v2/preference';

// Synthetic account only.
const auth = vi.hoisted(() => ({
  locale: 'en' as 'en' | 'th', roles: ['admin'] as string[], passwordSaving: false, passwordSavingForced: false, passwordChangeAvailable: true,
  session: { user: { id: 'synthetic-admin' } } as { user: { id: string } } | null,
  profile: { id: 'synthetic-admin', status: 'active', must_change_password: false } as Record<string, unknown>,
}));
vi.mock('../auth/AuthProvider', async importOriginal => {
  const actual = await importOriginal<typeof import('../auth/AuthProvider')>();
  const [{ authEn: en }, { authTh: th }] = await Promise.all([import('../../i18n/auth.en'), import('../../i18n/auth.th')]);
  return { ...actual, useAuth: () => auth, useAuthCopy: () => auth.locale === 'en' ? en : th };
});

let root: Root | undefined;
const workspace = { enabled: true, toggle: vi.fn(() => { workspace.enabled = !workspace.enabled; }), setEnabled: vi.fn() };
const tree = (path: string, saving = false) => createElement(MemoryRouter, { initialEntries: [path] },
  createElement(AdminWorkspaceContext.Provider, { value: { ...workspace } }, createElement(AdminLookSwitch, { saving }), createElement(AdminLookHint)));
async function mount(path = '/admin/today', saving = false) {
  if (!root) root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async () => { root!.render(tree(path, saving)); });
}
const buttons = () => elementsIn(dom.document.body).filter(element => element.tagName === 'BUTTON');
const switchButton = () => buttons().find(element => reactProps(element).className === 'admin-look-switch') ?? null;
const statusText = () => elementsIn(dom.document.body).find(element => element.getAttribute('role') === 'status')?.childNodes.map(node => node.nodeValue ?? '').join('') ?? '';
const blockStorage = () => Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw Error('blocked'); } });

afterEach(async () => {
  await act(async () => root?.unmount()); root = undefined; resetDom();
  Object.assign(auth, { locale: 'en', roles: ['admin'], passwordSaving: false, passwordSavingForced: false });
  auth.profile = { id: 'synthetic-admin', status: 'active', must_change_password: false };
  workspace.enabled = true; workspace.toggle.mockClear();
});
afterAll(removeDom);

describe('Y3: the Old look / New look switch in the top bar', () => {
  for (const [locale, copy] of [['en', authEn], ['th', authTh]] as const) it(`${locale}: names the look it leads to, its name starting with the visible short text`, () => {
    auth.locale = locale;
    for (const enabled of [true, false]) {
      workspace.enabled = enabled;
      const label = enabled ? copy.adminLook.toOld : copy.adminLook.toNew;
      const html = renderToStaticMarkup(tree('/admin/classes'));
      expect(html).toContain(`aria-label="${label.short}${label.rest}"`);
      expect(html).toContain(`<span>${label.short}</span><span class="admin-look-rest">${label.rest}</span>`);
      expect(html).toContain(copy.adminLook.note);
    }
  });
  it('on a phone the top bar\'s right side wraps instead of spilling past the screen (Relief 14:16)', () => {
    const css = readFileSync(new URL('./platform-shell.css', import.meta.url), 'utf8');
    const phone = css.match(/@media\(max-width:639px\)\{\.app-topbar\{position:relative\}[^\n]*/)?.[0] ?? '';
    expect(phone).toContain('.app-topbar .topbar-right{flex-wrap:wrap;justify-content:flex-end;min-width:0}');
    // The account buttons stay together on their own row.
    expect(phone).toContain('.app-topbar .account-controls{flex-wrap:nowrap}');
    // The teacher bar still fits one row at 390 px.
    expect(css).toContain('@media(max-width:399px){.app-topbar:has(.account-password):not(:has(.admin-look-switch)){padding-inline:8px}}');
  });
  it('shows only for an admin on an admin page', () => {
    expect(renderToStaticMarkup(tree('/admin'))).toContain('admin-look-switch');
    for (const path of ['/teach', '/teach/classes', '/account/password', '/administer']) expect(renderToStaticMarkup(tree(path)), path).not.toContain('admin-look-switch');
    auth.roles = ['teacher'];
    expect(renderToStaticMarkup(tree('/admin/today'))).not.toContain('admin-look-switch');
  });
  it('is left out of the top bar while the card password still has to be replaced', () => {
    const controls = () => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/admin/today'] },
      createElement(AdminWorkspaceContext.Provider, { value: workspace }, createElement(AccountControls))));
    expect(controls()).toContain('admin-look-switch');
    auth.profile = { ...auth.profile, must_change_password: true };
    expect(controls()).not.toContain('admin-look-switch');
  });
  it('switches the look and says so; waits while a password change is on its way', async () => {
    blockStorage();
    await mount('/admin/today', true);
    expect(switchButton()?.getAttribute('aria-disabled')).toBe('true');
    await act(async () => { reactProps(switchButton()).onClick(); });
    expect(workspace.toggle).not.toHaveBeenCalled();
    await mount('/admin/today');
    expect(switchButton()?.hasAttribute('aria-disabled')).toBe(false);
    await act(async () => { reactProps(switchButton()).onClick(); });
    expect(workspace.toggle).toHaveBeenCalledTimes(1);
    expect(statusText()).toBe(authEn.adminLook.nowOld);
  });
  it('the status follows a language change, and the Calendar switch says it too and hands focus to the top bar', async () => {
    blockStorage();
    await mount('/admin/today');
    await act(async () => { reactProps(switchButton()).onClick(); });
    expect(statusText()).toBe(authEn.adminLook.nowOld);
    auth.locale = 'th';
    await mount('/admin/today');
    expect(statusText()).toBe(authTh.adminLook.nowOld);
    // The Calendar's own switch: the same hook, from the new look back to the old one.
    let press: ((focusTopBar?: boolean) => void) | undefined;
    const focus = vi.fn();
    Object.assign(dom.document, { querySelector: (selector: string) => selector === '.admin-look-switch' ? { focus } : null });
    const Probe = () => { press = useAdminLookToggle(false); return null; };
    workspace.enabled = false;
    await act(async () => { root!.render(createElement(MemoryRouter, { initialEntries: ['/admin/calendar'] },
      createElement(AdminWorkspaceContext.Provider, { value: { ...workspace } }, createElement(AdminLookSwitch, { saving: false }), createElement(Probe)))); });
    await act(async () => { press!(true); });
    expect(workspace.toggle).toHaveBeenCalledTimes(2);
    expect(focus).toHaveBeenCalledTimes(1);
    expect(statusText()).toBe(authTh.adminLook.nowNew);
  });
  it('Got it is kept in a working browser store, so the hint does not come back', async () => {
    const store = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', { configurable: true, value: { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => { store.set(key, value); } } });
    Object.assign(dom.document, { querySelector: () => null });
    auth.session = { user: { id: 'synthetic-admin-2' } };
    await mount('/admin/today');
    expect(dom.document.body.textContent).toContain(authEn.adminLook.hint);
    await act(async () => { reactProps(buttons().find(element => element.textContent === authEn.adminLook.gotIt) ?? null).onClick(); });
    expect(store.get(hintKey('synthetic-admin-2'))).toBe('seen');
    await act(async () => root?.unmount()); root = undefined;
    await mount('/admin/classes');
    expect(dom.document.body.textContent).not.toContain(authEn.adminLook.hint);
    auth.session = { user: { id: 'synthetic-admin' } };
  });
  it('shows the one-time hint with the new look; Got it hides it even when storage is blocked', async () => {
    blockStorage();
    Object.assign(dom.document, { querySelector: () => null });
    workspace.enabled = false;
    await mount('/admin');
    expect(dom.document.body.textContent).not.toContain(authEn.adminLook.hint);
    workspace.enabled = true;
    await mount('/admin/today');
    expect(dom.document.body.textContent).toContain(authEn.adminLook.hint);
    const gotIt = buttons().find(element => element.textContent === authEn.adminLook.gotIt) ?? null;
    await act(async () => { reactProps(gotIt).onClick(); });
    expect(dom.document.body.textContent).not.toContain(authEn.adminLook.hint);
    await mount('/admin/classes');
    expect(dom.document.body.textContent).not.toContain(authEn.adminLook.hint);
  });
});

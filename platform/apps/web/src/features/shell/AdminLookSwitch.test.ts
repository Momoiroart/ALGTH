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
import { AdminLookHint, AdminLookSwitch } from './AdminLookSwitch';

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

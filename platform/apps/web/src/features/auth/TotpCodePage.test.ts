import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import * as auth from './AuthProvider';
import * as backend from '../../lib/backend-client';
import * as totp from './totp';
import { TotpCodePage } from './TotpCodePage';
import { FakeDocument, reactProps, type FakeNode } from './fake-dom';
import { authEn } from '../../i18n/auth.en';

// Relief's O52 gate (27 Oct 01:03, fixes-1): a right code whose reload fails keeps the code page with "could not
// connect", and the next Continue only reloads (the same code may not work twice). Synthetic values only.
describe('the sign-in code page, live', () => {
  let refresh: ReturnType<typeof vi.fn<() => Promise<boolean>>>;
  let verify: MockInstance<typeof totp.verifyAdminCode>;
  let root: Root | undefined; let container: FakeNode;
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {} });
    refresh = vi.fn(async () => false);
    vi.spyOn(auth, 'useAuth').mockImplementation(() => ({ status: 'ready', codeNeeded: true, roles: ['admin'], refresh, signOut: async () => {} }) as unknown as ReturnType<typeof auth.useAuth>);
    vi.spyOn(auth, 'useAuthCopy').mockReturnValue(authEn as unknown as ReturnType<typeof auth.useAuthCopy>);
    vi.spyOn(backend, 'getSupabaseClient').mockResolvedValue({ auth: { mfa: {} } } as unknown as Awaited<ReturnType<typeof backend.getSupabaseClient>>);
    verify = vi.spyOn(totp, 'verifyAdminCode').mockResolvedValue();
    container = new FakeDocument().createElement('div');
    root = createRoot(container as unknown as HTMLElement);
  });
  afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  const all = (node: FakeNode): FakeNode[] => [node, ...node.childNodes.flatMap(all)];
  const find = (test: (node: FakeNode) => boolean) => all(container).find(test) ?? null;
  const alert = () => find(node => node.attributes.role === 'alert');
  const settle = () => new Promise(resolve => setTimeout(resolve, 0));
  /** Presses Continue: the form's own submit, as the button or Enter would. */
  const submit = () => act(async () => { (reactProps(find(node => node.nodeName === 'FORM')!).onSubmit as (event: { preventDefault: () => void }) => void)({ preventDefault: () => {} }); await settle(); });

  it('a right code, then a failed reload: the page stays with "could not connect"; the next Continue only reloads', async () => {
    await act(async () => { root!.render(createElement(MemoryRouter, { initialEntries: ['/sign-in/code'] }, createElement(TotpCodePage))); });
    const box = find(node => node.attributes.id === 'totp-code')!;
    await act(async () => { (reactProps(box).onChange as (event: { target: { value: string } }) => void)({ target: { value: '123 456' } }); await settle(); });
    // Six digits check at once.
    expect(verify).toHaveBeenCalledTimes(1);
    expect(verify.mock.calls[0]![1]).toBe('123456');
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(find(node => node.attributes.id === 'totp-title')?.textContent, 'still the code page').toBe(authEn.twoStep.codeTitle);
    expect(alert()?.textContent).toBe(authEn.twoStep.network);
    expect(box.attributes['aria-invalid']).toBe('true');
    // The next Continue reloads only; this time the reload passes and no error stays.
    refresh.mockResolvedValueOnce(true);
    await submit();
    expect(verify, 'the code is not sent again').toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(alert()).toBeNull();
  });
});

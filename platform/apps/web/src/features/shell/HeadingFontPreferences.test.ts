import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { dom, find, reactProps, removeDom, resetDom } from '../operations/payDialogTestDom';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';
import { HeadingFontPreferences } from './HeadingFontPreferences';

const state = vi.hoisted(() => ({ lang: 'en', choice: 'nunito', applied: 'nunito', status: 'ready', temporary: false, set: vi.fn(), ensureMitr: vi.fn() }));
vi.mock('../auth/AuthProvider', () => ({ useAuthCopy: () => state.lang === 'th' ? authTh : authEn }));
vi.mock('../../lib/headingFonts', () => ({ useHeadingFont: () => state, headingFonts: { set: state.set, ensureMitr: state.ensureMitr } }));
let root: Root | undefined;
const show = async () => { if (!root) { const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement); }
  await act(async () => root!.render(createElement(HeadingFontPreferences, { userId: 'synthetic-a' })));
};
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; resetDom(); state.lang = 'en'; state.choice = state.applied = 'nunito'; state.status = 'ready'; state.temporary = false; vi.clearAllMocks(); });
afterAll(removeDom);

describe('heading selector', () => {
  it.each([['en', authEn], ['th', authTh]])('labels the preview as a named group and announces readiness without claiming a save in %s', async (lang, copy) => {
    state.lang = lang as string; await show();
    expect(find(e => e.getAttribute('role') === 'status')!.textContent).toBe(copy.headingReady);
    const preview = find(e => e.getAttribute('role') === 'group' && e.getAttribute('aria-label') === copy.headingPreview);
    expect(preview?.textContent).toBe(copy.headingSample);
  });
  it.each([['en', authEn], ['th', authTh]])('has native labelled options and stores only this learner choice in %s', async (lang, copy) => {
    state.lang = lang as string; await show(); const select = find(e => e.tagName === 'SELECT')!;
    expect(dom.document.body.textContent).toContain(copy.headingNunito);
    expect(dom.document.body.textContent).toContain(copy.headingMitr);
    expect(find(e => e.tagName === 'LABEL')!.getAttribute('for')).toBe(select.getAttribute('id'));
    await act(async () => reactProps(select).onChange({ target: { value: 'mitr' } }));
    expect(state.set).toHaveBeenCalledWith('synthetic-a', 'mitr');
  });
  it('shows fallback/loading/failure and returns focus to the select before retry', async () => {
    state.choice = 'mitr'; state.status = 'loading'; await show();
    expect(dom.document.body.textContent).toContain(authEn.headingLoading);
    expect(find(e => e.getAttribute('class') === 'heading-font-preview')!.getAttribute('data-font')).toBe('nunito');
    state.status = 'error'; await show();
    expect(find(e => e.getAttribute('role') === 'alert')!.textContent).toBe(authEn.headingFailed);
    await act(async () => reactProps(find(e => e.tagName === 'BUTTON')).onClick());
    expect(state.ensureMitr).toHaveBeenCalledTimes(1);
    expect(dom.document.activeElement?.tagName).toBe('SELECT');
  });
  it('does not claim persistence when browser storage is blocked', async () => {
    state.temporary = true; await show();
    expect(dom.document.body.textContent).toContain(authEn.headingTemporary);
    expect(dom.document.body.textContent).not.toContain(authEn.headingReady);
  });
});

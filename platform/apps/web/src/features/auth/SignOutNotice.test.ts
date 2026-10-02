import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SIGN_OUT_NOTICE_DELAY_MS, SignOutNotice } from './LoginPage';
import { FakeDocument, type FakeNode } from './fake-dom';

// Relief's 2 Oct 01:39 P3 #4, 02:46 P3 #1 and 12:15 P3 #1: the offline sign-out notice's spoken region is put on the
// page EMPTY and filled after mount, so a screen reader announces it (a region inserted already filled may not be read),
// while its visible copy shows at once. The web tests run in Node without a DOM library, so React mounts the notice's
// two paragraphs into fake-dom.ts, which records what each inserted node held at the moment it was inserted. Synthetic
// values only.

let root: Root | undefined;
let container: FakeNode;
const A = 'Signed out on this device. (synthetic)';
const B = 'ออกจากระบบบนเครื่องนี้แล้ว (synthetic)';
async function render(notice: 'offline' | null, text = A) {
  await act(async () => { root!.render(createElement(SignOutNotice, { notice, text })); });
}
/** What the eye sees (aria-hidden) and what a screen reader hears (the visually hidden status region). */
const visible = () => container.childNodes.find(node => (node.attributes.class ?? node.className) === 'auth-notice');
const spoken = () => container.childNodes.find(node => node.attributes.role === 'status')!;
/** Lets time pass (Relief's 03:38 P3 #2: the spoken part is filled a frame plus about 200 ms after mount). */
async function wait(ms: number) { await act(async () => { vi.advanceTimersByTime(ms); }); }

describe('the offline sign-out notice (Relief 01:39 P3 #4, 02:46 P3 #1, 12:15 P3 #1-2)', () => {
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {} });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    container = new FakeDocument().createElement('div');
    root = createRoot(container as unknown as HTMLElement);
  });
  afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('shows the visible copy at once (aria-hidden), while the spoken region is put on the page empty and filled after the delay', async () => {
    await render('offline');
    expect(visible()?.textContent, 'seen at once, so the form never jumps later').toBe(A);
    expect(visible()?.attributes['aria-hidden']).toBe('true');
    const region = spoken();
    expect(region.nodeName).toBe('P');
    expect(region.attributes.class ?? region.className, 'React 19 sets class as an attribute').toBe('auth-sr-only');
    expect(region.textContent, 'still empty just after mount').toBe('');
    await wait(SIGN_OUT_NOTICE_DELAY_MS - 1);
    expect(region.textContent).toBe('');
    await wait(1);
    expect(region.textContent, 'filled after mount, so it is announced').toBe(A);
    expect(container.inserted, 'the copy came with its words; the region came empty').toEqual([A, '']);
  });

  it('without the notice nothing is shown, and the spoken region stays empty, even after twice the delay', async () => {
    await render(null);
    expect(visible()).toBeUndefined();
    expect(spoken().textContent).toBe('');
    await wait(2 * SIGN_OUT_NOTICE_DELAY_MS);
    expect(spoken().textContent).toBe('');
    expect(container.inserted).toEqual(['']);
  });

  it('a new text (a language switch) replaces both at once once the region speaks; before that, the region waits for the new one', async () => {
    await render('offline', A);
    await wait(SIGN_OUT_NOTICE_DELAY_MS);
    expect(spoken().textContent).toBe(A);
    await render('offline', B);
    expect(visible()?.textContent).toBe(B);
    expect(spoken().textContent, 'at once: the region already speaks').toBe(B);
    await render(null);
    await render('offline', A);
    await wait(SIGN_OUT_NOTICE_DELAY_MS - 50);
    await render('offline', B);
    expect(visible()?.textContent).toBe(B);
    await wait(SIGN_OUT_NOTICE_DELAY_MS - 1);
    expect(spoken().textContent, 'never the old text').toBe('');
    await wait(1);
    expect(spoken().textContent).toBe(B);
  });

  it('the notice ending empties both at once, and nothing fills later', async () => {
    await render('offline');
    await wait(SIGN_OUT_NOTICE_DELAY_MS);
    await render(null);
    expect(visible()).toBeUndefined();
    expect(spoken().textContent, 'emptied at once').toBe('');
    await wait(2 * SIGN_OUT_NOTICE_DELAY_MS);
    expect(spoken().textContent).toBe('');
    expect(container.inserted.filter(text => text === ''), 'the same spoken region throughout, inserted once').toHaveLength(1);
  });

  it('a notice that ends before the delay never fills the region', async () => {
    await render('offline');
    await wait(SIGN_OUT_NOTICE_DELAY_MS - 50);
    await render(null);
    await wait(2 * SIGN_OUT_NOTICE_DELAY_MS);
    expect(spoken().textContent).toBe('');
  });

  it('the delay is at least 200 ms: a frame plus about 200 ms, so assistive technology meets the region empty first (Relief 03:38 P3 #2)', () => {
    expect(SIGN_OUT_NOTICE_DELAY_MS).toBeGreaterThanOrEqual(200);
  });
});

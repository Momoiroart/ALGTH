import { describe, expect, it, vi } from 'vitest';
import type { Page } from '@playwright/test';
import { openSignIn, revealSignIn } from '../../../../../../tests/support/sign-in';

describe('shared browser-suite sign-in entry without a browser', () => {
  const mockPage = (visible: boolean) => {
    const waitFor = vi.fn(async () => {}), click = vi.fn(async () => { visible = true; });
    const identifier = { waitFor, isVisible: vi.fn(async () => visible) };
    const page = { goto: vi.fn(async () => {}), locator: vi.fn((selector: string) => selector === '#login-identifier' ? identifier : { click }) };
    return { page: page as unknown as Page, goto: page.goto, waitFor, click };
  };
  it('opens the native sheet once when the journey hides the form', async () => {
    const p = mockPage(false); await openSignIn(p.page);
    expect(p.goto).toHaveBeenCalledExactlyOnceWith('/login'); expect(p.click).toHaveBeenCalledOnce();
    expect(p.waitFor.mock.calls).toEqual([[{ state: 'attached' }], [{ state: 'visible' }]]);
    await revealSignIn(p.page); expect(p.click).toHaveBeenCalledOnce(); expect(p.goto).toHaveBeenCalledOnce();
  });
  it('leaves the legacy visible form alone and never navigates on reveal', async () => {
    const p = mockPage(true); await revealSignIn(p.page);
    expect(p.click).not.toHaveBeenCalled(); expect(p.goto).not.toHaveBeenCalled();
  });
});

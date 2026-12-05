import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dom, elementsIn, find, reactProps, removeDom, resetDom, type PageElement } from '../operations/payDialogTestDom';
import { PageTourProvider, TOUR_WAITS_FOR, TourHelp } from './PageTour';

vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en' }) }));
// This is a live React unit harness, not browser, layout or focus-trap acceptance.
const anchor = new Map<string, PageElement[]>();
const rect = { top: 100, bottom: 200, left: 12, right: 312, width: 300, height: 100 };
Object.assign(dom.FakeElement.prototype, {
  getClientRects() { return [rect]; }, getBoundingClientRect() { return rect; }, scrollIntoView() {},
  closest() { return null; }, matches() { return false; },
});
Object.defineProperty(dom.FakeElement.prototype, 'tabIndex', { get() { return this.hasAttribute('tabindex') ? Number(this.getAttribute('tabindex')) : -1; } });
Object.assign(dom.document, { querySelectorAll: (selector: string) => anchor.get(selector) ?? [], querySelector: (selector: string) => anchor.get(selector)?.[0] ?? null, getElementById: () => dom.document.body });
Object.assign(globalThis.window, { innerWidth: 390, innerHeight: 844 });
let root: Root | undefined;
let resizeTour: (() => void) | undefined;
let pageChanged: (() => void) | undefined;
const target = (selector: string, tag = 'SECTION') => {
  const element = dom.document.createElement(tag); dom.document.body.appendChild(element); anchor.set(selector, [element]); return element;
};
const guide = () => find(node => node.getAttribute('class') === 'page-tour');
const button = (text: string) => find(node => node.tagName === 'BUTTON' && node.textContent === text);
const click = (node: PageElement | null) => act(async () => { reactProps(node).onClick(); });
const show = async (learner: boolean, userId = 'a', lesson = true) => {
  const mount = dom.document.createElement('div'); dom.document.body.appendChild(mount); root = createRoot(mount as unknown as HTMLElement);
  await act(async () => root!.render(createElement(MemoryRouter, { initialEntries: [lesson ? '/learn/lesson/a' : '/admin/classes'] },
    createElement(PageTourProvider, { enabled: true, learner, userId, children: createElement(TourHelp, { lesson }) }))));
};
const wait = () => act(async () => { vi.advanceTimersByTime(201); });
beforeEach(() => {
  vi.useFakeTimers(); anchor.clear();
  vi.stubGlobal('HTMLElement', dom.FakeElement); vi.stubGlobal('Node', dom.FakeNode);
  vi.stubGlobal('getComputedStyle', () => ({ visibility: 'visible' }));
  vi.stubGlobal('ResizeObserver', class { constructor(callback: () => void) { resizeTour = callback; } observe() {} disconnect() {} });
  vi.stubGlobal('MutationObserver', class { constructor(callback: () => void) { pageChanged = callback; } observe() {} disconnect() {} });
  for (const key of ['game', 'code', 'table', 'tools', 'answer']) target(`[data-tour="${key}"]`);
  const module = target('[data-tour-module]'); module.setAttribute('data-tour-module', 'loops');
});
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; resetDom(); vi.useRealTimers(); vi.unstubAllGlobals(); });
afterAll(removeDom);

describe('rendered guided tour controls and focus', () => {
  it('? inside the lesson … menu shuts the menu as it starts the tour (Relief 20 Nov 02:24 item 5)', async () => {
    await show(false, 'menu-a');
    const help = find(node => node.getAttribute('class') === 'page-tour-help');
    const menu = { open: true };
    await act(async () => { reactProps(help).onClick({ currentTarget: { closest: (selector: string) => selector === 'details' ? menu : null } }); });
    expect(menu.open).toBe(false);
    expect(guide()).not.toBeNull();
  });
  it('skips an anchor hidden on resize without marking the whole introduction seen', async () => {
    await show(true, 'resize-a'); await wait();
    const first = anchor.get('[data-tour="game"]')![0];
    Object.assign(first, { getClientRects: () => [] });
    await act(async () => { resizeTour!(); });
    expect(guide()?.textContent).toContain('Read the spell book');
    await act(async () => root!.unmount()); root = undefined;
    await show(true, 'resize-a'); await wait(); expect(guide() !== null).toBe(true);
  });
  it.each(['pointerdown', 'focusin'])('remembers an outside %s dismissal across remount without stealing focus', async type => {
    const user = `outside-${type}`;
    await show(true, user); await wait(); expect(guide()).not.toBeNull();
    const field = target('external-dismiss', 'INPUT');
    await act(async () => { field.focus(); field.dispatchEvent(Object.assign(dom.event(type), { pointerType: 'mouse' })); });
    expect(guide()).toBeNull(); expect(dom.document.activeElement).toBe(field);
    await act(async () => root!.unmount()); root = undefined;
    await show(true, user); await wait(); expect(guide()).toBeNull();
    await click(button('?')); expect(guide()).not.toBeNull();
  });
  it.each(['touch', 'pen'])('keeps the guide open when a %s scroll begins outside it', async pointerType => {
    await show(true, `scroll-${pointerType}`); await wait();
    const page = target('scroll-page');
    await act(async () => { page.dispatchEvent(Object.assign(dom.event('pointerdown'), { pointerType })); });
    expect(guide()?.textContent).toContain('Step 1 of 5');
    expect(button('?')?.getAttribute('aria-label')).toBe('Show the page tour');
  });
  it('automatically introduces a learner, advances and goes back, then Skip returns to the first empty cell', async () => {
    const empty = target('[data-tour-first-empty]:not(:disabled):not([readonly])', 'INPUT');
    Object.defineProperty(empty, 'value', { get() { throw Error('Tour must not read an answer'); } });
    await show(true, 'auto-a'); await wait(); expect(guide()?.textContent).toContain('Step 1 of 5');
    expect(dom.document.activeElement?.textContent).toBe('Next');
    await click(button('Next')); expect(guide()?.textContent).toContain('Read the spell book');
    await click(button('Back')); expect(guide()?.textContent).toContain('Watch your steps');
    await click(button('Skip tour')); await wait(); expect(guide()).toBeNull(); expect(dom.document.activeElement).toBe(empty);
    await act(async () => root!.unmount()); root = undefined;
    await show(true, 'auto-a'); await wait(); expect(guide()).toBeNull();
    await act(async () => root!.unmount()); root = undefined;
    await show(true, 'auto-b'); await wait(); expect(guide()).not.toBeNull();
  });
  it('skips unavailable anchors, completes without submitting or clicking the source page, and can reopen', async () => {
    anchor.delete('[data-tour="tools"]'); anchor.delete('[data-tour="answer"]');
    await show(false); await wait(); expect(guide()).toBeNull();
    const help = button('?')!; await act(async () => help.focus()); await click(help);
    expect(guide()?.textContent).toContain('Step 1 of 3');
    await click(button('Next')); await click(button('Next')); expect(button('Ready to try')).not.toBeNull();
    await click(button('Ready to try')); await wait(); expect(guide()).toBeNull(); expect(dom.document.activeElement).toBe(help);
    await click(help); expect(guide()).not.toBeNull();
    expect(elementsIn(dom.document.body).some(node => node.tagName === 'FORM')).toBe(false);
  });
  it('Escape closes and returns to the originating help control when there is no empty cell', async () => {
    await show(false); const help = button('?')!; await act(async () => help.focus()); await click(help);
    const event = { ...dom.event('keydown'), key: 'Escape' };
    await act(async () => { dom.document.dispatchEvent(event); }); await wait();
    expect(event.defaultPrevented).toBe(true); expect(guide()).toBeNull(); expect(dom.document.activeElement).toBe(help);
  });
  it('lets a user move focus into the page without the guide stealing it back', async () => {
    await show(false); await click(button('?')); const field = target('external', 'INPUT');
    await act(async () => { field.focus(); field.dispatchEvent(dom.event('focusin')); });
    expect(guide()).toBeNull(); expect(dom.document.activeElement).toBe(field);
  });
  it('waits while the lesson is still loading (aria-busy frame), then introduces it once it lands', async () => {
    target(TOUR_WAITS_FOR, 'DIV');
    await show(true, 'busy-frame'); await wait(); await wait(); expect(guide()).toBeNull();
    anchor.delete(TOUR_WAITS_FOR); await act(async () => { pageChanged!(); }); await wait();
    expect(guide()?.textContent).toContain('Step 1 of 5');
  });
  // Relief REVIEW 18 Nov 17:30 (PageTour busy / scroll / touch), items 1-3.
  const below = { top: 1200, bottom: 1500, left: 12, right: 312, width: 300, height: 300 };
  it('item 1: a loading region below the screen (the desert stage under 1280 px) does not hold the introduction back', async () => {
    const stage = target(TOUR_WAITS_FOR, 'DIV'); Object.assign(stage, { getBoundingClientRect: () => below });
    await show(true, 'busy-below'); await wait();
    expect(guide()?.textContent).toContain('Step 1 of 5');
  });
  it.each(['wheel', 'touchstart'])('item 2: a %s on the page counts as reading, so the introduction does not open later', async type => {
    target(TOUR_WAITS_FOR, 'DIV');
    await show(true, `using-${type}`); await act(async () => { dom.document.dispatchEvent(dom.event(type)); });
    anchor.delete(TOUR_WAITS_FOR); await act(async () => { pageChanged!(); }); await wait();
    expect(guide()).toBeNull(); await click(button('?')); expect(guide()).not.toBeNull();
  });
  it('item 3: an introduction that opens by itself never scrolls and leaves out anchors below the screen; the ? help still brings them into view', async () => {
    const scrolled: unknown[] = [];
    Object.assign(dom.FakeElement.prototype, { scrollIntoView(this: unknown) { scrolled.push(this); } });
    try {
      const answer = anchor.get('[data-tour="answer"]')![0]; Object.assign(answer, { getBoundingClientRect: () => below });
      await show(true, 'auto-still'); await wait();
      expect(guide()?.textContent).toContain('Step 1 of 4');
      await click(button('Next')); await click(button('Next')); await click(button('Next'));
      expect(scrolled).toHaveLength(0);
      await click(button('Ready to try')); await wait(); expect(guide()).toBeNull();
      await click(button('?')); expect(guide()?.textContent).toContain('Step 1 of 5');
      expect(scrolled.length).toBeGreaterThan(0);
    } finally { Object.assign(dom.FakeElement.prototype, { scrollIntoView() {} }); }
  });
  it('item 3: with fewer than three lesson anchors on screen it waits for the ? help instead of a thin introduction', async () => {
    for (const key of ['table', 'tools', 'answer']) Object.assign(anchor.get(`[data-tour="${key}"]`)![0], { getBoundingClientRect: () => below });
    await show(true, 'thin'); await wait(); expect(guide()).toBeNull();
    await click(button('?')); expect(guide()?.textContent).toContain('Step 1 of 5');
  });
  it('does not interrupt someone already using the page while the auto-introduction waits', async () => {
    await show(true, 'already-working'); await act(async () => { dom.document.dispatchEvent(dom.event('pointerdown')); }); await wait();
    expect(guide()).toBeNull(); await click(button('?')); expect(guide()).not.toBeNull();
  });
  it('offers manual page help to an adult without automatic introduction or learner sound scope', async () => {
    target('.app-navigation, .harbor-nav-toggle, .harbor-nav-links', 'NAV'); target('#main-content h1,#main-content h2', 'H1'); target('#main-content > :not(.page-tour)');
    await show(false, 'adult', false); await wait(); expect(guide()).toBeNull(); await click(button('?'));
    expect(guide()?.textContent).toContain('Choose where to go'); expect(guide()?.hasAttribute('data-learner-sound')).toBe(false);
  });
  it('offers generic help for a course without specialised anchors, instead of a dead question mark', async () => {
    anchor.clear(); target('#main-content h1,#main-content h2', 'H1'); target('#main-content > :not(.page-tour)');
    const course = target('[data-tour-course]'); course.setAttribute('data-tour-course', 'luau');
    await show(true, 'luau-learner'); await wait(); expect(guide()?.textContent).toContain('Step 1 of 2');
    await click(button('Next')); expect(guide()?.textContent).toContain('Check, then act');
    await click(button('Ready to try')); await wait(); expect(guide()).toBeNull(); await click(button('?')); expect(guide()).not.toBeNull();
  });
});

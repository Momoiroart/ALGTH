// @vitest-environment jsdom
// apps vitest include only takes .test.ts, so this DOM test uses createElement instead of JSX.
import { act } from 'react';
import { createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScholarsRoad } from './ScholarsRoad';

const papers = [
  { slug: 'hkico-scratch-set4-final', set: 4, marked: true },
  { slug: 'hkico-scratch-set6-final', set: 6, marked: true },
  { slug: 'hkico-scratch-set7-final', set: 7, marked: true },
  { slug: 'hkico-scratch-set8-final', set: 8, marked: true },
  { slug: 'hkico-scratch-set9-final', set: 9, marked: true },
];

let host: HTMLDivElement;
let root: Root | undefined;
const mount = (props: Record<string, unknown> = {}) => {
  act(() => { root = createRoot(host); root.render(createElement(ScholarsRoad, { papers, ...props })); });
};
const query = (selector: string) => host.querySelector(selector);
const click = (element: Element | null) => act(() => { element?.dispatchEvent(new MouseEvent('click', { bubbles: true })); });

beforeEach(() => { host = document.createElement('div'); document.body.append(host); localStorage.clear(); });
afterEach(() => { act(() => root?.unmount()); host.remove(); root = undefined; });

describe('ScholarsRoad', () => {
  it('renders the five Scratch gates with the course name in both locales', () => {
    mount({ locale: 'th' });
    expect(query('[data-testid=scholars-road]')).not.toBeNull();
    expect([...host.querySelectorAll('.road-gate')].length).toBe(5);
    expect(query('.road-title')!.textContent).toBe('เส้นทางสอบหลวง');
    expect(host.querySelectorAll('[data-road=stop-special]').length).toBe(2);
    mount({ locale: 'en' });
    expect(query('.road-title')!.textContent).toBe("The Scholar's Road");
  });

  it('plays the skipable first-time tour once, then never again for that learner', () => {
    const onOpenPaper = vi.fn();
    mount({ learnerId: 'learner-1', locale: 'en', onOpenPaper });
    expect(query('[data-testid=scholars-road-tour]')).not.toBeNull();
    click(query('.road-tour-skip'));
    expect(query('[data-testid=scholars-road-tour]')).toBeNull();
    // A fresh mount (reload) remembers the seen bit and goes straight to the map.
    mount({ learnerId: 'learner-1', locale: 'en', onOpenPaper });
    expect(query('[data-testid=scholars-road-tour]')).toBeNull();
    // Steps advance with Next to the end (E4 course tour has four steps), and the seen bit is persisted.
    localStorage.clear();
    mount({ learnerId: 'learner-2', locale: 'en', onOpenPaper });
    for (let i = 0; i < 4; i++) click(query('.road-tour-next'));
    expect(query('[data-testid=scholars-road-tour]')).toBeNull();
    expect(localStorage.getItem('algth.tour.v1:learner-2:hkico-road')).toBe('1');
  });

  it('opens a paper through onOpenPaper with the gate slug only', () => {
    const onOpenPaper = vi.fn();
    mount({ locale: 'en', onOpenPaper });
    const gates = [...host.querySelectorAll<HTMLElement>('.road-gate')];
    click(gates[1]!.querySelector('.road-gate-open'));
    expect(onOpenPaper).toHaveBeenCalledWith('hkico-scratch-set6-final');
    const first = gates[0]!.querySelector('.road-gate-open');
    expect(first?.getAttribute('aria-label')).toBe('Scratch Set 4, Start, Lantern Hall');
    expect(query('[data-seal]')).toBeNull();
    expect(host.textContent).not.toMatch(/saved|passed/i);
    click(first);
    expect(onOpenPaper).toHaveBeenLastCalledWith('hkico-scratch-set4-final');
  });

  it('lets the learner choose which completed paper to review without inferring a pass', () => {
    const onOpenPaper = vi.fn();
    mount({ locale: 'th', completed: papers.map(p => p.slug), onOpenPaper });
    const review = query('[data-road=review]');
    expect(review).not.toBeNull();
    expect(review!.textContent).toContain('ทบทวน');
    expect(host.textContent).not.toContain('ผ่าน');
    click(query('[data-slug=hkico-scratch-set9-final] button'));
    expect(onOpenPaper).toHaveBeenCalledWith('hkico-scratch-set9-final');
    expect([...host.querySelectorAll('.road-gate')].every(gate => gate.getAttribute('data-state') === 'done')).toBe(true);
  });

  it('labels the not-scored state without inventing marks', () => {
    mount({ locale: 'en', papers: [{ slug: 'hkico-scratch-set8-final', set: 8, marked: false }] });
    const gate = host.querySelector('[data-slug=hkico-scratch-set8-final]');
    expect(gate!.textContent).toContain('Not scored');
    expect(host.textContent).not.toContain('Saved');
  });

  it('never awards a paused set, even when completed, and does not show a fabricated score', () => {
    const slug = 'hkico-python-set7-final';
    mount({ locale: 'th', papers: [{ slug, set: 7, marked: false }], completed: [slug] });
    expect(query('.road-gate-open')?.getAttribute('aria-label')).toMatch(/Python ชุด 7.*ทบทวน.*ประตูท่าเรือ.*ไม่คิดคะแนน/);
    expect(host.textContent).not.toMatch(/ผ่าน|บันทึก|\d+\s*\//);
    expect(query('[data-seal=paused]')).not.toBeNull();
  });

  it('moves keyboard focus and tab selection without opening a paper', () => {
    const onOpenPaper = vi.fn();
    mount({ papers: [...papers, { slug: 'hkico-python-set4-final', set: 4, marked: true }], onOpenPaper });
    act(() => { query('[role=tab]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); });
    expect(document.activeElement).toBe(query('[data-path=python]'));
    expect(query('[aria-selected=true]')?.textContent).toBe('Python');
    expect(onOpenPaper).not.toHaveBeenCalled();
  });

  it('keeps the exit control wired to onClose', () => {
    const onClose = vi.fn();
    mount({ locale: 'en', onClose });
    click(query('.road-back'));
    expect(onClose).toHaveBeenCalled();
  });
});

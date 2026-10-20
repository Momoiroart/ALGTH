import { dom, resetDom, removeDom, find } from '../payDialogTestDom';
import { act, createElement, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { AdminPeriodBoard } from './AdminPeriodBoard';
const input = { selectedDate: '2026-10-24', locale: 'en' as const,
  rooms: [{ id: 'r', name: 'SY1', branch: 'Samyan' }], profiles: [],
  classes: [{ id: 'c', name: 'DO NOT DISPLAY', class_code: 'C-001' }],
  sessions: [{ id: 's', class_id: 'c', room_id: 'r', teacher_id: null, status: 'scheduled', starts_at: '2026-10-24T09:00:00+07:00', ends_at: '2026-10-24T10:00:00+07:00' }],
};
const base: ComponentProps<typeof AdminPeriodBoard> = {
  input, view: 'week', branch: '', lens: 'rooms', onBranchChange: () => {}, onLensChange: () => {},
  onDate: () => {}, onOpenDay: () => {}, onSelect: () => {},
  coverage: { from: '2026-10-01T00:00:00+07:00', to: '2026-11-01T00:00:00+07:00' },
  catalogCourseTitles: new Map([['c', 'Python Start']]),
};
let root: Root | undefined;
afterEach(async () => { await act(async () => root?.unmount()); root = undefined; resetDom(); });
afterAll(removeDom);
describe('period board', () => {
  it('renders issue-first course, teacher and room information without raw class labels', () => {
    const html = renderToStaticMarkup(createElement(AdminPeriodBoard, base));
    expect(html).toContain('data-admin-period="week"');
    expect(html).toContain('Cover gap');
    expect(html).toContain('Python Start');
    expect(html).toContain('SY1');
    expect(html).not.toContain('DO NOT DISPLAY');
    expect(html).not.toContain('C-001');
  });
  it('preserves controls during failed loads and never presents zero as a known count', () => {
    const html = renderToStaticMarkup(createElement(AdminPeriodBoard, { ...base, unavailableText: 'Load failed', toolbar: createElement('button', {}, 'Next period') }));
    expect(html).toContain('Next period');
    expect(html).toContain('Load failed');
    expect(html).not.toContain('0 review items');
    expect(html).not.toContain('period-day-heading');
  });
  it('pads the month to its weekday and gives the phone a single issue total', () => {
    const html = renderToStaticMarkup(createElement(AdminPeriodBoard, { ...base, view: 'month' }));
    expect(html).toContain('data-admin-period="month"');
    expect(html).toContain('period-phone-total');
    expect(html).toContain('Thursday');
  });
  it('opens the selected issue in Day and emits controlled date and lens changes', async () => {
    const onOpenDay = vi.fn(), onDate = vi.fn(), onLensChange = vi.fn();
    root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    await act(async () => root!.render(createElement(AdminPeriodBoard, { ...base, onOpenDay, onDate, onLensChange })));
    await act(async () => find(el => el.tagName === 'BUTTON' && el.parentNode?.nodeName === 'LI')!.dispatchEvent(dom.click()));
    expect(onOpenDay).toHaveBeenCalledWith('2026-10-24', 'cover:s');
    await act(async () => find(el => el.getAttribute('class') === 'period-day')!.dispatchEvent(dom.click()));
    expect(onDate).toHaveBeenCalledWith('2026-10-18');
    await act(async () => find(el => el.tagName === 'BUTTON' && el.textContent === 'Teachers')!.dispatchEvent(dom.click()));
    expect(onLensChange).toHaveBeenCalledWith('teachers');
    expect(find(el => el.tagName === 'BUTTON' && el.textContent === 'Teachers')!.getAttribute('aria-pressed')).toBe('false');
  });
});

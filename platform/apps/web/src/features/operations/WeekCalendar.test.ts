import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { WeekCalendar, type WeekCalendarProps } from './WeekCalendar';
import { weekCalendarEn } from '../../i18n/week-calendar.en';
import { weekCalendarTh } from '../../i18n/week-calendar.th';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const sessions = [1, 2, 3].map(n => ({ id: uuid(n), class_id: uuid(100 + n), teacher_id: uuid(200 + n), room_id: n === 3 ? null : uuid(301),
  starts_at: `2026-10-05T10:0${n}:00+07:00`, ends_at: `2026-10-05T10:0${n + 1}:00+07:00`, status: n === 2 ? 'cancelled' : 'scheduled' }));
const fixture = (): WeekCalendarProps => ({
  sessions, classes: sessions.map((s, i) => ({ id: s.class_id, code: `DEMO-${i + 1}`, status: 'active', needs_admin_review: i === 2, branch: i === 2 ? 'Online' : 'Samyan' })),
  profiles: sessions.map(s => ({ id: s.teacher_id, display_name: `Demo teacher ${s.teacher_id.slice(-3)}` })),
  rooms: [{ id: uuid(301), name: 'SY.1', branch: 'Samyan', allow_shared: true }, { id: uuid(302), name: 'PK.1', branch: 'Pinklao' }],
  selectedDate: '2026-10-05', locale: 'en', filters: {}, onFilters: vi.fn(), onDate: vi.fn(), onOpenDay: vi.fn(), onSelect: vi.fn(),
});
let root: Root | undefined;
async function render(props: WeekCalendarProps) {
  if (!root) { const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement); }
  await act(async () => { root!.render(createElement(WeekCalendar, props)); await settle(); });
}
const buttons = (className: string) => elementsIn(dom.document.body).filter(e => e.tagName === 'BUTTON' && reactProps(e).className === className);
const click = (label: string) => act(async () => { reactProps(find(e => e.tagName === 'BUTTON' && reactProps(e)['aria-label'] === label)).onClick(); await settle(); });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; resetDom(); });
afterAll(removeDom);

describe('Week calendar actions and readable alternatives', () => {
  it.each(['en', 'th'] as const)('provides exact short markers and a readable normal-sized list in %s', async locale => {
    const props = { ...fixture(), locale }; await render(props);
    const blocks = buttons('week-block'), list = buttons('week-list-meeting');
    expect(blocks).toHaveLength(3); expect(list).toHaveLength(3);
    expect(blocks.every(button => reactProps(button).style.height === 1.5)).toBe(true);
    expect(blocks.every(button => reactProps(button).type === 'button')).toBe(true);
    expect(reactProps(blocks[2])['data-branch']).toBe('online');
    expect(reactProps(blocks[2])['aria-label']).toContain(locale === 'en' ? weekCalendarEn.review : weekCalendarTh.review);
    expect(reactProps(list[0])['aria-label']).toContain('SY.1');
    await act(async () => { reactProps(blocks[0]).onClick(); reactProps(list[0]).onClick(); await settle(); });
    expect(props.onSelect).toHaveBeenCalledTimes(2);
    expect(vi.mocked(props.onSelect).mock.calls[0][0]).toEqual(vi.mocked(props.onSelect).mock.calls[1][0]);
    expect(vi.mocked(props.onSelect).mock.calls[0][0].id).toBe(sessions[0].id);
  });
  it('navigates weeks and days and exposes a seven-day heading action', async () => {
    const props = fixture(); await render(props);
    await click(weekCalendarEn.previous); expect(props.onDate).toHaveBeenLastCalledWith('2026-09-28');
    await click(weekCalendarEn.next); expect(props.onDate).toHaveBeenLastCalledWith('2026-10-12');
    await click(weekCalendarEn.previousDay); expect(props.onDate).toHaveBeenLastCalledWith('2026-10-04');
    await click(weekCalendarEn.nextDay); expect(props.onDate).toHaveBeenLastCalledWith('2026-10-06');
    const headings = elementsIn(dom.document.body).filter(e => e.tagName === 'BUTTON' && String(reactProps(e)['aria-label']).startsWith('Open Day view:'));
    expect(headings).toHaveLength(7);
    await act(async () => { reactProps(headings[1]).onClick(); await settle(); });
    expect(props.onOpenDay).toHaveBeenCalledWith('2026-10-05');
  });
  it('clears incompatible room selection when the branch changes and keeps the Owner branch legend', async () => {
    const props = { ...fixture(), filters: { branchKey: 'branch:samyan', roomId: uuid(301) } }; await render(props);
    const selects = elementsIn(dom.document.body).filter(e => e.tagName === 'SELECT');
    expect(selects[1].textContent).toContain('SY.1'); expect(selects[1].textContent).not.toContain('PK.1');
    await act(async () => { reactProps(selects[0]).onChange({ target: { value: 'branch:pinklao' } }); await settle(); });
    expect(props.onFilters).toHaveBeenCalledWith({ branchKey: 'branch:pinklao', roomId: '' });
    for (const label of ['Samyan', 'Pinklao', 'Eakamai', 'Online']) expect(dom.document.body.textContent).toContain(label);
  });
  it('shows a non-colour conflict icon and count after another room is filtered away', async () => {
    const props = fixture();
    props.sessions = [sessions[0], { ...sessions[0], id: uuid(9), room_id: uuid(302) }];
    props.filters = { roomId: uuid(301) }; await render(props);
    expect(buttons('week-block')).toHaveLength(1);
    expect(reactProps(buttons('week-block')[0])['data-warning']).toBe(true);
    expect(dom.document.body.textContent).toContain('1 meeting with a conflict');
    expect(buttons('week-list-meeting')[0].textContent).toContain('Teacher overlap');
    expect(elementsIn(buttons('week-list-meeting')[0]).some(e => e.tagName.toLowerCase() === 'svg')).toBe(true);
    const warning = find(e => e.tagName === 'SPAN' && reactProps(e).className === 'week-warning');
    expect(elementsIn(warning!).some(e => e.tagName.toLowerCase() === 'svg')).toBe(true);
  });
  it('hides stale interactive meetings while unavailable and restores all controls after recovery', async () => {
    const props = fixture(); await render(props);
    await render({ ...props, unavailableText: 'SYNTHETIC_LOAD_ERROR' });
    expect(buttons('week-block')).toHaveLength(0); expect(buttons('week-list-meeting')).toHaveLength(0);
    expect(dom.document.body.textContent).toContain('SYNTHETIC_LOAD_ERROR');
    await click(weekCalendarEn.next); expect(props.onDate).toHaveBeenCalledWith('2026-10-12');
    await render(props); expect(buttons('week-list-meeting')).toHaveLength(3);
  });
  it('preserves a keyed list button through a harmless background update', async () => {
    const props = fixture(); await render(props);
    const original = buttons('week-list-meeting')[0]; original.focus();
    await render({ ...props, sessions: props.sessions.map(row => ({ ...row })) });
    expect(buttons('week-list-meeting')[0]).toBe(original);
    expect(dom.document.activeElement).toBe(original);
  });
  it('does not navigate on malformed input and disables unsupported week navigation', async () => {
    const props = { ...fixture(), selectedDate: '1970-01-01' }; await render(props);
    const input = find(e => e.tagName === 'INPUT');
    await act(async () => { reactProps(input).onChange({ target: { value: '2026-02-31' } }); await settle(); });
    expect(props.onDate).not.toHaveBeenCalled();
    expect(reactProps(find(e => e.tagName === 'BUTTON' && reactProps(e)['aria-label'] === weekCalendarEn.previous)).disabled).toBe(true);
  });
});

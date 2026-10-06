import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { WeekCalendar, type WeekCalendarProps } from './WeekCalendar';
import { weekCalendarEn } from '../../i18n/week-calendar.en';
import { weekCalendarTh } from '../../i18n/week-calendar.th';
import { DenseDayAgenda } from './DenseDayAgenda';
import { buildSafeDay } from './dayLanesModel';
import { readFileSync } from 'node:fs';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const sessions = [1, 2, 3].map(n => ({ id: uuid(n), class_id: uuid(100 + n), teacher_id: uuid(200 + n), room_id: n === 3 ? null : uuid(301),
  starts_at: `2026-10-05T10:0${n}:00+07:00`, ends_at: `2026-10-05T10:0${n + 1}:00+07:00`, status: n === 2 ? 'cancelled' : 'scheduled' }));
const fixture = (): WeekCalendarProps => ({
  sessions, classes: sessions.map((s, i) => ({ id: s.class_id, code: `DEMO-${i + 1}`, course_name: 'Python', status: 'active', needs_admin_review: i === 2, branch: i === 2 ? 'Online' : 'Samyan' })),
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
    expect(reactProps(list[0])['aria-label']).toContain('Python');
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
  it('keeps the day navigation node and focus through a Sat-to-Sun pending read and recovery', async () => {
    const props = { ...fixture(), selectedDate: '2026-10-10' }; await render(props);
    const next = find(e => e.tagName === 'BUTTON' && reactProps(e)['aria-label'] === weekCalendarEn.nextDay)!;
    next.focus(); await click(weekCalendarEn.nextDay);
    expect(props.onDate).toHaveBeenLastCalledWith('2026-10-11');
    await render({ ...props, selectedDate: '2026-10-11', unavailableText: 'Loading new week' });
    expect(find(e => e.tagName === 'BUTTON' && reactProps(e)['aria-label'] === weekCalendarEn.nextDay) === next).toBe(true);
    expect(dom.document.activeElement).toBe(next);
    expect(buttons('week-list-meeting')).toHaveLength(0);
    await render({ ...props, selectedDate: '2026-10-11' });
    expect(dom.document.activeElement).toBe(next);
  });
  it('shows both clash reasons and keeps the marker icon outside clipped secondary text', async () => {
    const props = fixture(); props.sessions = [
      { ...sessions[0], room_shared: false }, { ...sessions[0], id: uuid(9), room_shared: false },
    ]; await render(props);
    expect(buttons('week-list-meeting')[0].textContent).toContain(weekCalendarEn.teacherConflict);
    expect(buttons('week-list-meeting')[0].textContent).toContain(weekCalendarEn.roomConflict);
    const block = buttons('week-block')[0];
    expect(elementsIn(block).some(e => e.tagName === 'SPAN' && reactProps(e).className === 'week-block-warning' && e.parentElement === block)).toBe(true);
    expect(reactProps(block).style.height).toBe(1.5);
  });
  it('offers seven selected-day shortcuts with counts and conflict summaries', async () => {
    const props = fixture(); props.sessions = [sessions[0], { ...sessions[0], id: uuid(9) }]; await render(props);
    const strip = buttons('week-day-shortcut'); expect(strip).toHaveLength(7);
    expect(reactProps(strip[1])['aria-label']).toContain('2 meetings with conflicts');
    expect(reactProps(strip[1])['aria-pressed']).toBe(true);
    await act(async () => { reactProps(strip[6]).onClick(); await settle(); });
    expect(props.onDate).toHaveBeenCalledWith('2026-10-10');
    await render({ ...props, unavailableText: 'Loading' });
    expect(reactProps(buttons('week-day-shortcut')[1])['aria-label']).not.toContain('2 meetings');
  });
  it('uses the same explicit Online fallback in Day and Week, and honors controlled Day filters', async () => {
    const props = fixture();
    expect(buildSafeDay(props).find(e => e.session.id === sessions[2].id)?.branchKey).toBe('branch:online');
    await render(props);
    const onFilters = vi.fn();
    await act(async () => { root!.render(createElement(DenseDayAgenda, { ...props, onSelectSession: vi.fn(),
      filters: { branchKey: 'branch:samyan', roomId: uuid(301), query: 'DEMO-1' }, onFilters })); await settle(); });
    const cards = buttons('dense-day-session'); expect(cards).toHaveLength(1); expect(cards[0].textContent).toContain('DEMO-1');
    const select = find(e => e.tagName === 'SELECT');
    await act(async () => { reactProps(select).onChange({ target: { value: 'branch:online' } }); await settle(); });
    expect(onFilters).toHaveBeenCalledWith({ branchKey: 'branch:online', roomId: '', query: 'DEMO-1' });
  });
  it('uses selected-day Thai wording and distinct contrast-safe status tokens in both themes', () => {
    expect(weekCalendarTh.exportDay).toBe('ส่งออกตารางวันที่เลือก');
    expect(weekCalendarTh.earlier).toBe('เริ่มก่อนวันที่เลือก'); expect(weekCalendarTh.later).toBe('จบหลังวันที่เลือก');
    const css = readFileSync(new URL('./calendar-appearance.css', import.meta.url), 'utf8');
    const luminance = (hex: string) => hex.match(/\w\w/g)!.map(v => parseInt(v,16)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4).reduce((sum,v,i) => sum+v*[.2126,.7152,.0722][i],0);
    for (const theme of [css.match(/^\.calendar-palette \{([^}]+)/)![1], css.match(/:root\[data-theme=dark\] \.calendar-palette \{([^}]+)/)![1]]) {
      const token = (name:string) => theme.match(new RegExp(`--week-${name}:#([a-f0-9]{6})`))?.[1] ?? '';
      expect(token('active')).not.toBe(token('review'));
      for (const status of ['active','review']) {
        const a=luminance(token(status)), b=luminance(token(`${status}-bg`));
        expect((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  it('describes a role-scoped empty week as empty, not a failed filter', async () => {
    const props = fixture();
    await render({ ...props, filters: { visibleIds: new Set() } });
    expect(find(e => e.tagName === 'P' && reactProps(e).className === 'week-empty')!.textContent).toBe(weekCalendarEn.noSessions);
    await render({ ...props, filters: { teacherId: uuid(999) } });
    expect(find(e => e.tagName === 'P' && reactProps(e).className === 'week-empty')!.textContent).toBe(weekCalendarEn.noSessions);
    await render({ ...props, filters: { visibleIds: new Set([sessions[0].id]), query: 'no match' } });
    expect(find(e => e.tagName === 'P' && reactProps(e).className === 'week-empty')!.textContent).toBe(weekCalendarEn.noMatches);
  });
  it.each(['en', 'th'] as const)('keeps visible weekday abbreviations and continuation text in accessible names in %s', async locale => {
    const props = fixture(), t = locale === 'th' ? weekCalendarTh : weekCalendarEn;
    props.sessions = [{ ...sessions[0], starts_at: '2026-10-04T23:00:00+07:00', ends_at: '2026-10-05T01:00:00+07:00' }];
    await render({ ...props, locale });
    const weekday = new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', { weekday: 'short', timeZone: 'Asia/Bangkok' })
      .format(new Date('2026-10-05T12:00:00+07:00'));
    expect(reactProps(buttons('week-day-shortcut')[1])['aria-label']).toContain(weekday);
    const list = buttons('week-list-meeting')[0];
    expect(list.textContent).toContain(t.earlier);
    expect(reactProps(list)['aria-label']).toContain(t.earlier);
    await render({ ...props, locale, selectedDate: '2026-10-04' });
    expect(reactProps(buttons('week-list-meeting')[0])['aria-label']).toContain(t.later);
  });
  it('bounds the separate warning overlay within even a short or narrow event rectangle', () => {
    // Static geometry constraint only; Relief measures rendered 5-minute and
    // crowded columns. Removing either cap lets a 16px badge cover neighbors.
    const css = readFileSync(new URL('./week-calendar.css', import.meta.url), 'utf8');
    const badge = css.match(/\.week-block-warning \{([^}]+)\}/)![1];
    expect(badge).toContain('max-block-size:100%');
    expect(badge).toContain('max-inline-size:100%');
    expect(badge).toContain('box-sizing:border-box');
    expect(badge).toContain('padding:0');
    expect(badge).toContain('overflow:hidden');
  });
  it('keeps narrow-column class codes on one line while retaining the complete accessible code',async()=>{
    const props=fixture(), code='DEMO-LONG-CODE-0123456789';props.classes[0].code=code;
    await render(props);
    expect(reactProps(buttons('week-block')[0])['aria-label']).toContain(code);
    expect(reactProps(buttons('week-block')[0]).title).toContain(code);
    expect(buttons('week-list-meeting')[0].textContent).toContain(code);
    const css=readFileSync(new URL('./week-calendar.css',import.meta.url),'utf8');
    const codeStyle=css.match(/\.week-block-content > strong \{([^}]+)\}/)![1];
    expect(codeStyle).toContain('white-space:nowrap');
    expect(codeStyle).toContain('text-overflow:ellipsis');
    expect(codeStyle).toContain('overflow:hidden');
  });
});

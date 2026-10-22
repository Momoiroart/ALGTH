import { dom, resetDom, removeDom, find, reactProps } from '../payDialogTestDom';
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
  it('shares the Day header and applies density changes', async () => {
    const onComfortableChange = vi.fn();
    root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    await act(async () => root!.render(createElement(AdminPeriodBoard, { ...base, onComfortableChange })));
    expect(find(el => el.getAttribute('class') === 'school-board-header')).toBeTruthy();
    expect(find(el => el.getAttribute('class') === 'school-board-title')!.textContent).toBe('Rooms at a glance');
    await act(async () => find(el => el.tagName === 'BUTTON' && el.textContent === 'Comfortable')!.dispatchEvent(dom.click()));
    expect(onComfortableChange).toHaveBeenCalledWith(true);
    expect(find(el => el.getAttribute('data-admin-period') === 'week')!.getAttribute('data-density')).toBe('comfortable');
  });
  it('marks even one overlap urgent, keeps cancellations neutral, and leaves empty dates blank', () => {
    const sessions = [{ ...input.sessions[0], teacher_id: 't' }, { ...input.sessions[0], id: 's2', teacher_id: 't', room_id: 'r2' },
      ...Array.from({ length: 4 }, (_, index) => ({ ...input.sessions[0], id: `cancel-${index}`, status: 'cancelled' }))];
    const html = renderToStaticMarkup(createElement(AdminPeriodBoard, { ...base, input: { ...input, sessions, rooms: [...input.rooms, { id: 'r2', name: 'SY2', branch: 'Samyan' }] } }));
    expect(html).toContain('data-kind="overlap" data-level="high"');
    expect(html).toContain('data-kind="cancelled" data-level="neutral"');
    const emptyDate = html.match(/<button[^>]*class="period-day"[^>]*data-empty="true"[^>]*>[\s\S]*?<\/button>/)?.[0];
    expect(emptyDate).toBeTruthy();
    expect(emptyDate).not.toContain('period-counts');
    expect(emptyDate).not.toContain('period-records');
  });
  it('keeps approved sharing collapsed, shows all clear only with complete context and omits zero issue icons', () => {
    const sessions = [{ ...input.sessions[0], teacher_id: 't' }, { ...input.sessions[0], id: 's2', teacher_id: 't2' }];
    const props = { ...base, input: { ...input, sessions }, allSessions: sessions };
    const html = renderToStaticMarkup(createElement(AdminPeriodBoard, props));
    expect(html).toContain('All clear');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('period-issue-entry');
    expect(html).toContain('Approved 1');
    expect(html).not.toContain('data-level="zero"');
    expect(html).not.toContain('class="period-primary"');
    expect(html).not.toContain('period-phone-total');
    const partial = renderToStaticMarkup(createElement(AdminPeriodBoard, { ...props, allSessions: undefined }));
    expect(partial).not.toContain('All clear');
    expect(partial).toContain('Check complete schedule data');
    const unknown = renderToStaticMarkup(createElement(AdminPeriodBoard, { ...props, input: { ...props.input, rooms: [] } }));
    expect(unknown).not.toContain('All clear');
  });
  it('labels workload with text and icon, keeps teacher switch separate, and translates both', () => {
    const html = renderToStaticMarkup(createElement(AdminPeriodBoard, base));
    expect(html).toMatch(/class="period-workload" data-level="veryBusy"><svg[^>]*lucide-signal-high[\s\S]*?<span>Very busy<\/span>/);
    expect(html).toContain('class="period-workload" data-level="free"');
    expect(html).toContain('<span>Needs teacher switch</span> 1');
    expect(html).toContain('Busiest hour: 1 / 1 rooms in use');
    expect(html).toContain('Nothing is reassigned automatically.');
    expect(html).toContain('Workload Very busy, Needs teacher switch 1');
    const th = renderToStaticMarkup(createElement(AdminPeriodBoard, { ...base, input: { ...input, locale: 'th' } }));
    expect(th).toContain('ยุ่งมาก');
    expect(th).toContain('ต้องเปลี่ยนครู');
    const unknown = renderToStaticMarkup(createElement(AdminPeriodBoard, { ...base, coverage: undefined }));
    const days = unknown.match(/<button[^>]*class="period-day"[\s\S]*?<\/button>/g)!;
    expect(days).toHaveLength(7);
    expect(days.some(day => day.includes('period-workload') || day.includes('period-switch'))).toBe(false);
  });
  it('selects a visual date independently from the model period anchor', () => {
    const html = renderToStaticMarkup(createElement(AdminPeriodBoard, { ...base, input: { ...input, selectedDate: '2026-10-18' }, selectedDate: '2026-10-24' }));
    expect(html).toContain('Python Start');
    expect(html).toContain('Saturday, 24 October');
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

for (const view of ['week','month'] as const) {
  it(`${view}: approved disclosure is a native button, list follows it and Escape restores focus`, async () => {
    const sessions = [{...input.sessions[0],teacher_id:'t'}, {...input.sessions[0],id:'s2',teacher_id:'t2'}];
    root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    const props = {...base,view,input:{...input,sessions},allSessions:sessions};
    await act(async()=>root!.render(createElement(AdminPeriodBoard,props)));
    const toggle=find(el=>el.tagName==='BUTTON' && el.textContent==='Approved 1')!;
    expect(toggle.getAttribute('type')).toBe('button');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    // Native button activation handles Enter/Space; the isolated DOM models its click.
    await act(async()=>toggle.dispatchEvent(dom.click()));
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.nextSibling?.nodeName).toBe('OL');
    const list=toggle.nextSibling!;
    const entry=find(el=>el.tagName==='BUTTON' && list.contains(el))!;
    entry.focus();
    const disclosure=find(el=>el.getAttribute('class')==='period-approved')!;
    await act(async()=>reactProps(disclosure).onKeyDown({key:'Escape',preventDefault(){},stopPropagation(){}}));
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.nextSibling).toBeNull();
    expect(dom.document.activeElement).toBe(toggle);
    await act(async()=>toggle.dispatchEvent(dom.click()));
    await act(async()=>root!.render(createElement(AdminPeriodBoard,{...props,selectedDate:'2026-10-25'})));
    expect(find(el=>el.getAttribute('class')==='period-approved')).toBeNull();
    await act(async()=>root!.render(createElement(AdminPeriodBoard,props)));
    expect(find(el=>el.tagName==='BUTTON' && el.textContent==='Approved 1')!.getAttribute('aria-expanded')).toBe('false');
  });
  it(`${view}: stale data or loading never exposes old counts or All clear`, () => {
    const sessions = [{...input.sessions[0],teacher_id:'t'}];
    for(const state of [{dataCurrent:false},{unavailableText:'Loading selected period'}]) {
      const html=renderToStaticMarkup(createElement(AdminPeriodBoard,{...base,view,input:{...input,sessions},allSessions:sessions,...state}));
      expect(html).not.toContain('All clear');
      expect(html).not.toContain('period-day-heading');
      expect(html).not.toContain('period-action-band');
      expect(html).not.toContain('period-bottom');
    }
  });
}

describe('period board teacher weekend balance presentation', () => {
  it('renders weekend balance badge in teacher row header with accessible bilingual aria-label', () => {
    const sessions = [
      { id: 's-sat1', class_id: 'c', room_id: 'r', teacher_id: 't1', status: 'scheduled', starts_at: '2026-10-24T09:00:00+07:00', ends_at: '2026-10-24T10:00:00+07:00' },
      { id: 's-sat2', class_id: 'c', room_id: 'r', teacher_id: 't1', status: 'scheduled', starts_at: '2026-10-24T10:00:00+07:00', ends_at: '2026-10-24T11:00:00+07:00' },
      { id: 's-sat3', class_id: 'c', room_id: 'r', teacher_id: 't1', status: 'scheduled', starts_at: '2026-10-24T11:00:00+07:00', ends_at: '2026-10-24T12:00:00+07:00' },
    ];
    const props = {
      ...base,
      lens: 'teachers' as const,
      input: {
        ...input,
        profiles: [{ id: 't1', display_name: 'Kru Sam' }],
        sessions,
      },
      allSessions: sessions,
    };
    const htmlEn = renderToStaticMarkup(createElement(AdminPeriodBoard, props));
    expect(htmlEn).toContain('period-weekend-badge');
    expect(htmlEn).toContain('data-status="satHeavy"');
    expect(htmlEn).toContain('Sat heavy');
    expect(htmlEn).toContain('Weekend balance: Sat heavy (Sat: 3, Sun: 0)');

    const htmlTh = renderToStaticMarkup(createElement(AdminPeriodBoard, { ...props, input: { ...props.input, locale: 'th' } }));
    expect(htmlTh).toContain('period-weekend-badge');
    expect(htmlTh).toContain('data-status="satHeavy"');
    expect(htmlTh).toContain('เน้นเสาร์');
    expect(htmlTh).toContain('สมดุลวันหยุด: เน้นเสาร์ (ส.: 3, อา.: 0)');
  });
});


import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement, Fragment } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClassDetailsPanel } from './ClassDetailsPanel';
import { formatMeetingSpan } from './domain';
import { useOpsAction, type OpsData, type Row } from './useOps';
const mock = vi.hoisted(() => ({ details: vi.fn(), meetings: vi.fn(), label: vi.fn(), locale: 'en' as 'en' | 'th' }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({}) }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: mock.locale, roles: ['admin'], profile: { org_id: 'org' }, session: { user: { id: 'admin' } } }) }));
vi.mock('./meetingReportsModel', async original => ({ ...await original<typeof import('./meetingReportsModel')>(), loadMeetingReports: async () => [] }));
vi.mock('./classDetails', async original => ({ ...await original<typeof import('./classDetails')>(), loadClassDetails: mock.details, loadClassMeetings: mock.meetings, loadRoundMeeting: mock.label }));
const details = { org_id: 'org', class_id: 'class', default_room_id: null, current_round: 2, colour: null, revision: 1 };
const data = { profiles: [], rooms: [], sessions: [], classes: [], courses: [], class_courses: [], course_versions: [] } as unknown as OpsData;
const meeting = { id: 'meeting', class_id: 'class', round_number: 2, round_meeting_number: 99, status: 'scheduled', unscheduled: false };
let root: Root | undefined, client: QueryClient;
function Harness({ selected }: { selected?: Row }) {
  const action = useOpsAction(async () => undefined);
  return createElement(Fragment, null,
    createElement(ClassDetailsPanel, { row: { id: 'class', name: 'Synthetic' }, data, admin: true, meeting: selected }),
    createElement('button', { onClick: () => action.run(async () => ({ error: null })) }, 'Cancel synthetic earlier meeting'));
}
async function mount(selected?: Row) {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(Harness, { selected }))); await settle(); });
  for (let i = 0; i < 3; i++) await act(settle);
}
const toggle = async (open: boolean) => { await act(async () => { reactProps(find(e => e.tagName === 'DETAILS')).onToggle({ currentTarget: { open } }); await settle(); }); await act(settle); };
beforeEach(() => { mock.locale = 'en'; mock.details.mockResolvedValue({ available: true, details }); mock.meetings.mockResolvedValue([]); mock.label.mockResolvedValue({ ...meeting, round_meeting_number: 3 }); });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); vi.clearAllMocks(); resetDom(); });
afterAll(removeDom);
describe('round disclosure', () => {
  it('keeps the same round list and focused pagination mounted during background refetch', async () => {
    mock.meetings.mockResolvedValue(Array.from({length:21},(_,index)=>({...meeting,id:`meeting-${index}`,starts_at:'2026-10-05T03:00:00Z',ends_at:'2026-10-05T04:30:00Z'})));
    await mount(meeting); await toggle(true);
    const list=find(e=>e.tagName==='OL'), next=find(e=>e.tagName==='BUTTON'&&e.textContent==='Next');
    next!.focus(); let resolve!: (value:unknown[])=>void;
    mock.meetings.mockImplementation(()=>new Promise(done=>{resolve=done;}));
    await act(async()=>{void client.invalidateQueries({queryKey:['class-meetings']});await settle();});
    expect(find(e=>e.tagName==='OL')).toBe(list);
    expect(dom.document.activeElement).toBe(next);
    expect(dom.document.body.textContent).toContain('Loading');
    await act(async()=>{resolve([]);await settle();});await act(settle);
  });
  it.each(['en', 'th'] as const)('exposes the complete meeting date as text without naming the time element (%s)', async locale => {
    mock.locale = locale;
    const starts_at = '2026-11-13T22:30:00Z', ends_at = '2026-11-14T00:00:00Z';
    mock.meetings.mockResolvedValue([{ ...meeting, starts_at, ends_at }]);
    await mount(meeting); await toggle(true);
    const time = find(e => e.tagName === 'TIME');
    expect(time).not.toBeNull();
    expect(time?.getAttribute('aria-label')).toBeNull();
    const complete = find(e => e.parentElement === time && e.getAttribute('aria-hidden') !== 'true');
    expect(complete?.textContent).toBe(formatMeetingSpan(starts_at, ends_at, locale, true));
    expect(complete?.textContent).toContain(locale === 'en' ? '2026' : '2569');
    const compact = find(e => e.parentElement === time && e.getAttribute('aria-hidden') === 'true');
    expect(compact?.textContent).toBe(formatMeetingSpan(starts_at, ends_at, locale));
  });
  it('starts closed and does not fetch the meeting list before opening', async () => {
    await mount(meeting);
    expect(reactProps(find(e => e.tagName === 'DETAILS')).open).toBe(false);
    expect(mock.meetings).not.toHaveBeenCalled();
    expect(mock.label).toHaveBeenCalledOnce();
    expect(dom.document.body.textContent).toContain('Meeting3');
    expect(dom.document.body.textContent).not.toContain('99');
    await toggle(true); expect(mock.meetings).toHaveBeenCalledOnce();
    await toggle(false); expect(find(e => e.tagName === 'OL')).toBeNull();
  });
  it('never expands an unnumbered class into its entire meeting history', async () => {
    mock.details.mockResolvedValue({ available: true, details: null });
    await mount();
    expect(mock.meetings).not.toHaveBeenCalled();
    expect(find(e => e.tagName === 'DETAILS')).toBeNull();
  });
  it('uses the selected meeting round, not the class current round', async () => {
    mock.details.mockResolvedValue({ available: true, details: { ...details, current_round: 8 } });
    await mount(meeting); await toggle(true);
    expect(mock.meetings).toHaveBeenLastCalledWith({}, 'class', 2, undefined);
  });
  it('fails closed when the live label cannot be read, without a legacy-number fallback', async () => {
    mock.label.mockRejectedValue(new Error('synthetic denied'));
    await mount(meeting);
    expect(dom.document.body.textContent).not.toContain('99');
    expect(dom.document.body.textContent).toContain('Meeting number could not be loaded.');
  });
  it('refreshes the label after a successful operation without fetching the closed list', async () => {
    await mount(meeting);
    mock.label.mockResolvedValue({ ...meeting, round_meeting_number: 2 });
    await act(async () => { await reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === 'Cancel synthetic earlier meeting')).onClick(); await settle(); });
    await act(settle);
    expect(dom.document.body.textContent).toContain('Meeting2');
    expect(mock.meetings).not.toHaveBeenCalled();
  });
  it('does not use the class current round for an unnumbered older meeting', async () => {
    await mount({ ...meeting, round_number: null });
    expect(mock.label).not.toHaveBeenCalled(); expect(mock.meetings).not.toHaveBeenCalled();
    expect(find(e => e.tagName === 'DETAILS')).toBeNull();
  });
  it('shows excluded meetings without inventing a number', async () => {
    mock.label.mockResolvedValue({ ...meeting, round_meeting_number: null, status: 'cancelled' });
    await mount({ ...meeting, status: 'cancelled' });
    expect(dom.document.body.textContent).toContain('MeetingNot numbered');
    expect(dom.document.body.textContent).not.toContain('99');
  });
});

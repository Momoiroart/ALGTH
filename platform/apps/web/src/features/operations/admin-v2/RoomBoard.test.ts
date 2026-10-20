import { dom, resetDom, removeDom, find, elementsIn, reactProps } from '../payDialogTestDom';
import { act, createElement, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { RoomBoard } from './RoomBoard';
const input = { selectedDate: '2026-10-24', locale: 'en' as const,
  rooms: [{ id: 'room', name: 'SY1', branch: 'Samyan', colour: '#2563EB' }],
  profiles: [{ id: 'teacher', display_name: 'Demo Tutor' }],
  classes: [{ id: 'class', class_code: 'ALG-0001', name: 'Demo class' }],
  sessions: [{ id: 'session', room_id: 'room', teacher_id: 'teacher', class_id: 'class', status: 'scheduled',
    starts_at: '2026-10-24T10:00:00+07:00', ends_at: '2026-10-24T11:00:00+07:00' }],
};
let root: Root | undefined;
async function render(props: Partial<ComponentProps<typeof RoomBoard>> = {}) {
  if (!root) root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async () => root!.render(createElement(RoomBoard, { input, onSelect: () => {}, ...props })));
}
afterEach(async () => { await act(async () => root?.unmount()); root = undefined; resetDom(); });
afterAll(removeDom);
describe('room board presentation', () => {
  it('preserves controlled toolbar values and emits changes without changing the controlled lens', async () => {
    const onLensChange = vi.fn(), onComfortableChange = vi.fn(), onBranchChange = vi.fn();
    await render({ lens: 'teachers', comfortable: true, branch: 'branch:samyan', onLensChange, onComfortableChange, onBranchChange });
    expect(find(e => e.getAttribute('class') === 'admin-room-board')?.getAttribute('data-density')).toBe('comfortable');
    const buttons = elementsIn(dom.document.body).filter(e => e.tagName === 'BUTTON' && e.parentNode && reactProps(e.parentNode as typeof e).className?.split(' ').includes('school-board-segments'));
    expect(buttons[0].textContent).toBe('Teachers');
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    await act(async () => { reactProps(buttons[1]).onClick(); });
    expect(onLensChange).toHaveBeenCalledWith('rooms');
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    await act(async () => { reactProps(buttons[2]).onClick(); });
    expect(onComfortableChange).toHaveBeenCalledWith(false);
    const select = find(e => e.tagName === 'SELECT')!;
    await act(async () => { reactProps(select).onChange({ target: { value: '' } }); });
    expect(onBranchChange).toHaveBeenCalledWith('');
  });
  it('waits for the requested day to load, opens its stable issue, and allows dismissal', async () => {
    const conflictInput = { ...input, sessions: [...input.sessions, { ...input.sessions[0], id: 'second' }] };
    const requestedIssue = { date: input.selectedDate, issueId: 'room:second:session' };
    await render({ input: conflictInput, requestedIssue, unavailableText: 'Loading' });
    expect(find(e => e.getAttribute('class') === 'school-board-detail')).toBeNull();
    await render({ input: { ...conflictInput, selectedDate: '2026-10-23' }, requestedIssue });
    expect(find(e => e.getAttribute('class') === 'school-board-detail')).toBeNull();
    await render({ input: conflictInput, requestedIssue });
    expect(find(e => e.getAttribute('class') === 'school-board-detail')?.textContent).toContain('Room overlap');
    await act(async () => reactProps(find(e => e.tagName === 'BUTTON' && e.getAttribute('aria-label') === 'Close issue')).onClick());
    await render({ input: conflictInput, requestedIssue: { ...requestedIssue } });
    expect(find(e => e.getAttribute('class') === 'school-board-detail')).toBeNull();
  });
  it('consumes a missing issue on completed data without reopening it on a later refresh', async () => {
    const requestedIssue = { date: input.selectedDate, issueId: 'room:second:session' };
    await render({ requestedIssue });
    await render({ input: { ...input, sessions: [...input.sessions, { ...input.sessions[0], id: 'second' }] }, requestedIssue: { ...requestedIssue } });
    expect(find(e => e.getAttribute('class') === 'school-board-detail')).toBeNull();
  });
  it('keeps navigation available during a failed load without showing stale counts', () => {
    const html = renderToStaticMarkup(createElement(RoomBoard, { input, unavailableText:'Loading failed', toolbar:createElement('button', {type:'button'}, 'Choose another day'), onSelect:()=>{} }));
    expect(html).toContain('Choose another day');
    expect(html).toContain('Loading failed');
    expect(html).toContain('school-board-tools');
    expect(html).not.toContain('school-board-count');
    expect(html).not.toContain('admin-room-meeting');
  });

  it('shows catalog titles outside the legacy allowlist without accepting raw labels', () => {
    const html = renderToStaticMarkup(createElement(RoomBoard, {input, catalogCourseTitles:new Map([['class','Creative Python Explorers']]), courseForSession:() => 'Synthetic pupil private lesson', onSelect:() => {}}));
    expect(html).toContain('Creative Python Explorers');
    expect(html).not.toContain('Synthetic pupil');
  });
  it('names permitted kinds and their room without presenting them as warnings', () => {
    const sessions = [input.sessions[0], {...input.sessions[0], id:'second'}].map(s=>({...s, room_shared:true, teacher_overlap_ok:true}));
    const html = renderToStaticMarkup(createElement(RoomBoard, {input:{...input,sessions}, onSelect:()=>{}}));
    expect(html).toMatch(/aria-label="[^"]*Teacher overlap · permitted, Shared room · permitted/);
    expect(html).toContain('Shared room · permitted · SY1');
    expect(html).toContain('lucide-circle-check');
    expect(html).not.toContain('lucide-triangle-alert');
  });
  it('does not bypass safe labels through the course resolver', () => {
    const html = renderToStaticMarkup(createElement(RoomBoard, {input, courseForSession:() => 'Synthetic pupil private lesson', onSelect:() => {}}));
    expect(html).not.toContain('Synthetic pupil');
    expect(html).toContain('ALG-0001');
  });
  it('keeps hidden-filter counterparts in issue evidence and uses course titles', () => {
    const other = { ...input.sessions[0], id:'other', starts_at:'2026-10-24T10:30:00+07:00' };
    const html = renderToStaticMarkup(createElement(RoomBoard, { input, allSessions:[...input.sessions,other], courseForSession:() => 'Python', onSelect:() => {} }));
    expect(html).toContain('Room overlap');
    expect(html).toContain('Teacher overlap');
    expect(html).toContain('data-issue="true"');
    expect(html).toContain('Python');
    expect(html).toContain('aria-pressed="true"');
  });
  it('localizes branch text and names a mobile room only in its badge', () => {
    const html = renderToStaticMarkup(createElement(RoomBoard, { input: { ...input, locale: 'th' }, onSelect: () => {} }));
    expect(html).toContain('\u0e2a\u0e32\u0e21\u0e22\u0e48\u0e32\u0e19');
    expect(html).not.toContain('>Samyan<');
    const mobile = html.slice(html.indexOf('<ol class="admin-room-mobile"'));
    expect(mobile.match(/SY1/g)).toHaveLength(1);
  });
  it('names the class, teacher and time in keyboard-operable meeting buttons', () => {
    const html = renderToStaticMarkup(createElement(RoomBoard, { input, onSelect: () => {} }));
    for (const label of ['ALG-0001', 'Demo Tutor', '10:00', '11:00', 'Samyan', 'SY1']) expect(html).toContain(label);
    expect(html).toContain('type="button"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('room-colour-badge');
    expect(html).toContain('background-color:#2563EB');
    expect(html).toContain('18:00');
  });
  it('does not show stale meetings or claim an empty schedule on a failed load', () => {
    const html = renderToStaticMarkup(createElement(RoomBoard, { input, unavailableText: 'Loading failed', onSelect: () => {} }));
    expect(html).toContain('Loading failed');
    expect(html).not.toContain('ALG-0001');
    expect(html).not.toContain('No meetings match');
  });
});

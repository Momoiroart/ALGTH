import { dom, resetDom, removeDom, find, elementsIn, reactProps } from '../payDialogTestDom';
import { act, createElement, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { RoomBoard } from './RoomBoard';
import { adminBoardEn, adminBoardTh } from '../../../i18n/admin-v2';
import { readFileSync } from 'node:fs';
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
  await act(async () => root!.render(createElement(RoomBoard, { input, dataCurrent:true, onSelect: () => {}, ...props })));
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
    const branchGroup = find(e => e.getAttribute('class') === 'school-board-branch')!;
    const allBranchesBtn = elementsIn(branchGroup).find(e => e.tagName === 'BUTTON')!;
    await act(async () => { reactProps(allBranchesBtn).onClick(); });
    expect(onBranchChange).toHaveBeenCalledWith([]);
  });
  it('waits for the requested day to load, opens its stable issue, and allows dismissal', async () => {
    const conflictInput = { ...input, rooms:[...input.rooms,{...input.rooms[0],id:'other-room',name:'SY2'}], sessions: [...input.sessions, { ...input.sessions[0], id: 'second', room_id:'other-room' }] };
    const requestedIssue = { date: input.selectedDate, issueId: 'teacher:second:session' };
    await render({ input: conflictInput, requestedIssue, unavailableText: 'Loading' });
    expect(find(e => e.getAttribute('class') === 'school-board-detail')).toBeNull();
    await render({ input: { ...conflictInput, selectedDate: '2026-10-23' }, requestedIssue });
    expect(find(e => e.getAttribute('class') === 'school-board-detail')).toBeNull();
    await render({ input: conflictInput, requestedIssue });
    expect(find(e => e.getAttribute('class') === 'school-board-detail')?.textContent).toContain('Teacher overlap');
    await act(async () => reactProps(find(e => e.tagName === 'BUTTON' && e.getAttribute('aria-label') === 'Close issue')).onClick());
    await render({ input: conflictInput, requestedIssue: { ...requestedIssue } });
    expect(find(e => e.getAttribute('class') === 'school-board-detail')).toBeNull();
  });
  it('consumes a missing issue on completed data without reopening it on a later refresh', async () => {
    const requestedIssue = { date: input.selectedDate, issueId: 'teacher:second:session' };
    await render({ requestedIssue });
    await render({ input: { ...input, rooms:[...input.rooms,{...input.rooms[0],id:'other-room',name:'SY2'}], sessions: [...input.sessions, { ...input.sessions[0], id: 'second',room_id:'other-room' }] }, requestedIssue: { ...requestedIssue } });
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

  it('G9: says a day with no meetings has none, in English and Thai, with no count or meeting rows', () => {
    for (const [locale, copy] of [['en', adminBoardEn], ['th', adminBoardTh]] as const) {
      const html = renderToStaticMarkup(createElement(RoomBoard, { input: { ...input, locale, sessions: [] }, dataCurrent: true, onSelect: () => {} }));
      expect(html).toContain(`<p>${copy.noMeetings}</p>`);
      expect(html).not.toContain('admin-room-meeting');
    }
  });
  it('shows catalog titles outside the legacy allowlist without accepting raw labels', () => {
    const html = renderToStaticMarkup(createElement(RoomBoard, {input, catalogCourseTitles:new Map([['class','Creative Python Explorers']]), courseForSession:() => 'Synthetic pupil private lesson', onSelect:() => {}}));
    expect(html).toContain('Creative Python Explorers');
    expect(html).not.toContain('Synthetic pupil');
  });
  it('ticks the chosen branch chips and tells phones more than one can be picked', () => {
    const rooms = [...input.rooms, { id: 'pk', name: 'PK1', branch: 'Pinklao', colour: '#16A34A' }];
    const html = renderToStaticMarkup(createElement(RoomBoard, { input: { ...input, rooms }, branch: ['branch:samyan'], onSelect: () => {} }));
    expect(html).toContain('school-board-branch-hint');
    expect(html).toContain('Pick one or more:');
    expect(html).toMatch(/aria-pressed="true" data-branch="branch:samyan"|data-branch="branch:samyan" aria-pressed="true"/);
    expect(html.match(/lucide-check\b/g)).toHaveLength(1);
    const all = renderToStaticMarkup(createElement(RoomBoard, { input: { ...input, rooms, locale: 'th' as const }, onSelect: () => {} }));
    expect(all).toContain('เลือกได้มากกว่าหนึ่งสาขา:');
    expect(all.match(/lucide-check\b/g)).toHaveLength(1);
  });
  it('gives each phone list class the reason its board line shows, in English and Thai', () => {
    const rooms = [...input.rooms, { ...input.rooms[0], id: 'other-room', name: 'SY2' }];
    const sessions = [input.sessions[0], { ...input.sessions[0], id: 'clash', room_id: 'other-room' },
      { ...input.sessions[0], id: 'shared', teacher_id: 'cover-teacher', starts_at: '2026-10-24T10:30:00+07:00' }];
    const props = { input: { ...input, rooms, profiles: [...input.profiles, { id: 'cover-teacher', display_name: 'Demo Tutor B' }], sessions }, onSelect: () => {} };
    const html = renderToStaticMarkup(createElement(RoomBoard, props));
    const reasons = [...html.matchAll(/class="admin-room-reason" data-reason="(\w+)"[^>]*>(?:<svg.*?<\/svg>)?([^<]*)/g)].map(m => [m[1], m[2]]);
    expect(reasons.filter(([reason]) => reason === 'teacher')).toHaveLength(2);
    expect(reasons.filter(([reason]) => reason === 'room')).toHaveLength(2);
    expect(reasons.every(([, words]) => / · with /.test(words))).toBe(true);
    expect(reasons.find(([reason]) => reason === 'teacher')?.[1]).toMatch(/^Same teacher · with /);
    expect(reasons.find(([reason]) => reason === 'room')?.[1]).toMatch(/^Same room · with /);
    expect(html).toContain('lucide-door-open');
    expect(html).toContain('lucide-user-round');
    const th = renderToStaticMarkup(createElement(RoomBoard, { ...props, input: { ...props.input, locale: 'th' as const } }));
    expect(th).toContain('ครูคนเดียวกัน · กับ ');
    expect(th).toContain('ห้องเดียวกัน · กับ ');
  });
  it('names permitted kinds and their room without presenting them as warnings', () => {
    const sessions = [input.sessions[0], {...input.sessions[0], id:'second'}].map(s=>({...s, room_shared:true, teacher_overlap_ok:true}));
    const html = renderToStaticMarkup(createElement(RoomBoard, {input:{...input,sessions}, onSelect:()=>{}}));
    expect(html).toMatch(/aria-label="[^"]*Mixed · permitted/);
    expect(html).toContain('Approved 1');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('lucide-circle-check');
    expect(html).not.toContain('lucide-triangle-alert');
  });
  it('does not bypass safe labels through the course resolver', () => {
    const html = renderToStaticMarkup(createElement(RoomBoard, {input, courseForSession:() => 'Synthetic pupil private lesson', onSelect:() => {}}));
    expect(html).not.toContain('Synthetic pupil');
    expect(html).toContain('ALG-0001');
  });
  it('keeps hidden-filter counterparts in issue evidence and uses course titles', () => {
    const other = { ...input.sessions[0], id:'other', room_id:'other-room', starts_at:'2026-10-24T10:30:00+07:00' };
    const html = renderToStaticMarkup(createElement(RoomBoard, { input:{...input,rooms:[...input.rooms,{...input.rooms[0],id:'other-room',name:'SY2'}]}, allSessions:[...input.sessions,other], courseForSession:() => 'Python', onSelect:() => {} }));
    expect(html).not.toContain('Room overlap');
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
  it('stacks the branch above the label only on a labelled row; room rows and teacher rows keep their look (r2.7 L11)', () => {
    const sessions = [...input.sessions, { ...input.sessions[0], id: 'roomless', room_id: null }];
    const rooms = renderToStaticMarkup(createElement(RoomBoard, { input: { ...input, sessions }, onSelect: () => {} }));
    const names = rooms.match(/<div class="admin-room-name"[^>]*>/g) ?? [];
    expect([...names].sort()).toEqual(['<div class="admin-room-name" data-stacked="narrow">', '<div class="admin-room-name" data-stacked="true">']);
    expect(rooms.match(/<h3 class="admin-room-branch"/g)).toHaveLength(2);
    const stacked = rooms.slice(rooms.indexOf('data-stacked="true"'));
    expect(stacked).toMatch(/^data-stacked="true"><h3 class="admin-room-branch"[^>]*>[^<]+<\/h3><span class="admin-room-label">[^<]+<\/span><\/div>/);
    const teachers = renderToStaticMarkup(createElement(RoomBoard, { input: { ...input, sessions }, lens: 'teachers', onSelect: () => {} }));
    expect(teachers).not.toContain('data-stacked');
    expect(teachers).not.toContain('admin-room-branch');
    expect(teachers).toContain('<span class="admin-room-label">Demo Tutor</span>');
  });
  it('stacks "Unassigned" above a real room that has no branch, and lets the track grow with a stacked row (r2.8 L11)', () => {
    const rooms = [...input.rooms, { id: 'loose', name: 'LX1', branch: '', colour: '#16A34A' }];
    const sessions = [...input.sessions, { ...input.sessions[0], id: 'loose-meeting', room_id: 'loose' }];
    const html = renderToStaticMarkup(createElement(RoomBoard, { input: { ...input, rooms, sessions }, onSelect: () => {} }));
    const loose = html.split('<div class="admin-room-row">').slice(1).map(row => row.slice(0, row.indexOf('admin-room-track'))).find(name => name.includes('LX1')) ?? '';
    expect(loose).toMatch(/^<div class="admin-room-name" data-stacked="true"><h3 class="admin-room-branch"/);
    expect(html).toMatch(/class="admin-room-track" style="min-height:calc\(/);
    expect(html).not.toMatch(/class="admin-room-track" style="height:/);
  });
  it('lets a long label wrap by word inside the gutter instead of widening it (r2.7 L11)', () => {
    const css = readFileSync(new URL('./room-board.css', import.meta.url), 'utf8').replace(/\s+/g, ' ');
    const label = css.match(/\.admin-room-name \.admin-room-label \{([^}]*)\}/)?.[1] ?? '';
    expect(label).toContain('min-width:0;'); expect(label).toContain('overflow-wrap:break-word;'); expect(label).not.toContain('min-content');
    expect(css).toMatch(/\.admin-room-name\[data-stacked="true"\] \{[^}]*flex-direction:column;/);
    expect(css).toMatch(/\.school-board-layout:not\(\[data-has-panel=true\]\) \.admin-room-name\[data-stacked="narrow"\] \{[^}]*flex-direction:column;/);
    const branch = css.match(/\.admin-room-name \.admin-room-branch \{([^}]*)\}/)?.[1] ?? '';
    expect(branch).toContain('overflow-wrap:break-word;'); expect(branch).not.toContain('anywhere');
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
  it('keeps approved groups collapsed inside the band and shows their course first when opened', async () => {
    const sessions = [...input.sessions, {...input.sessions[0],id:'mixed-second'}];
    await render({input:{...input,sessions},allSessions:sessions,catalogCourseTitles:new Map([['class','Python Explorers']])});
    const toggle = find(e => e.getAttribute('class') === 'school-board-approved-toggle')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect((toggle.parentNode as typeof toggle).getAttribute('class')).toBe('school-board-action-band');
    expect(find(e => e.getAttribute('class') === 'school-board-approved-list')).toBeNull();
    expect(find(e => e.getAttribute('class') === 'school-board-action-title')?.textContent).toContain('All clear');
    await act(async () => reactProps(toggle).onClick());
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const list = find(e => e.getAttribute('class') === 'school-board-approved-list')!;
    expect(list.textContent).toMatch(/^Python Explorers \+ Python Explorers/);
    expect(list.textContent).toContain('Mixed');
    expect(find(e => e.getAttribute('class') === 'school-board-issue-list')).toBeNull();
    const heat = find(e => e.getAttribute('class') === 'school-board-heat')!;
    expect(elementsIn(heat).filter(e => e.tagName === 'BUTTON').every(e => reactProps(e).disabled)).toBe(true);
  });
  it('does not claim all clear without complete source or known rooms', () => {
    const missing = {...input,sessions:[{...input.sessions[0],room_id:'unknown'}]};
    for (const props of [{input},{input:missing,allSessions:missing.sessions}]) {
      const html = renderToStaticMarkup(createElement(RoomBoard,{...props,onSelect:()=>{}}));
      expect(html).not.toContain('All clear');
      expect(html).toContain('Schedule check incomplete');
    }
  });
  it('puts actionable evidence before the timeline and excludes approved groups from keyboard issue navigation', async () => {
    const sessions = [...input.sessions,{...input.sessions[0],id:'mixed'}, {...input.sessions[0],id:'cover',teacher_id:null,starts_at:'2026-10-24T12:00:00+07:00',ends_at:'2026-10-24T13:00:00+07:00'}];
    const props = {input:{...input,sessions},allSessions:sessions};
    const html = renderToStaticMarkup(createElement(RoomBoard,{...props,onSelect:()=>{}}));
    expect(html.indexOf('class="school-board-issues"')).toBeLessThan(html.indexOf('class="admin-room-scroll"'));
    await render(props);
    const board = find(e => e.getAttribute('class') === 'admin-room-board')!;
    await act(async () => reactProps(board).onKeyDown({target:{closest:()=>null},key:'j',preventDefault:()=>{}}));
    expect(find(e => e.getAttribute('class') === 'school-board-detail')?.textContent).toContain('Cover gap');
    expect(find(e => e.getAttribute('class') === 'school-board-issue-list')?.textContent).not.toContain('Mixed');
    expect(elementsIn(dom.document.body).filter(e => e.getAttribute('class') === 'school-board-primary')).toHaveLength(1);
  });
  it('labels cancelled bookings with a dedicated icon and a separate disclosure', async () => {
    const sessions = [{...input.sessions[0],status:'cancelled'}];
    await render({input:{...input,sessions},allSessions:sessions});
    const toggle = find(e => e.getAttribute('class') === 'school-board-cancelled-toggle')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await act(async () => reactProps(toggle).onClick());
    const list = find(e => e.getAttribute('class') === 'school-board-cancelled-list')!;
    expect(list.textContent).toContain('Cancelled');
    expect(elementsIn(list).some(e => e.tagName === 'svg'.toUpperCase() || e.getAttribute('class')?.includes('lucide-circle-slash'))).toBe(true);
  });

  it('renders cross-branch panel and opens issue detail from Fix overlap button when comparing branches', async () => {
    const crossInput = {
      ...input,
      rooms: [
        { id: 'room-sy', name: 'SY1', branch: 'Samyan', colour: '#2563EB' },
        { id: 'room-pk', name: 'PK1', branch: 'Pinklao', colour: '#10B981' },
      ],
      sessions: [
        { id: 's-sy', room_id: 'room-sy', teacher_id: 'teacher', class_id: 'class', status: 'scheduled',
          starts_at: '2026-10-24T10:00:00+07:00', ends_at: '2026-10-24T11:00:00+07:00' },
        { id: 's-pk', room_id: 'room-pk', teacher_id: 'teacher', class_id: 'class', status: 'scheduled',
          starts_at: '2026-10-24T10:30:00+07:00', ends_at: '2026-10-24T11:30:00+07:00' },
      ],
    };
    await render({
      input: crossInput,
      allSessions: crossInput.sessions,
      branch: ['branch:samyan', 'branch:pinklao'],
    });
    const panel = find(e => e.getAttribute('class') === 'school-board-cross');
    expect(panel).not.toBeNull();
    expect(panel?.textContent).toContain('Demo Tutor');
    expect(panel?.textContent).toContain('Fix overlap');

    const fixBtn = elementsIn(panel!).find(e => e.tagName === 'BUTTON' && e.textContent?.includes('Fix overlap'));
    expect(fixBtn).toBeDefined();
    await act(async () => { reactProps(fixBtn!).onClick(); });

    const detail = find(e => e.getAttribute('class') === 'school-board-detail');
    expect(detail).not.toBeNull();
    expect(detail?.textContent).toContain('Teacher overlap');

    const teacherBadges = elementsIn(dom.document.body).filter(e => e.getAttribute('class') === 'school-board-teacher-badge');
    expect(teacherBadges.length).toBeGreaterThanOrEqual(2);
    expect(teacherBadges[0].textContent).toBe('2 branches');
    expect(teacherBadges[0].getAttribute('aria-label')).toBe('Demo Tutor teaches in 2 selected branches today');
  });
});


it('withholds all clear while the requested date is loading or old data remains', async () => {
  const props = { allSessions:input.sessions, catalogCourseTitles:new Map([['class','Python']]) };
  await render(props);
  expect(find(e => e.getAttribute('class') === 'school-board-action-title')?.textContent).toContain('All clear');
  await render({...props, input:{...input,selectedDate:'2026-11-01'},dataCurrent:false});
  expect(find(e => e.getAttribute('class') === 'school-board-action-title')?.textContent).not.toContain('All clear');
  expect(find(e => e.getAttribute('class') === 'school-board-action-title')?.textContent).toContain('Schedule check incomplete');
  await render({...props,dataCurrent:false});
  expect(find(e => e.getAttribute('class') === 'school-board-action-title')?.textContent).not.toContain('All clear');
  await render(props);
  expect(find(e => e.getAttribute('class') === 'school-board-action-title')?.textContent).toContain('All clear');
});

it('omits the raw code subline from phone cards when a course title is available', () => {
  const html = renderToStaticMarkup(createElement(RoomBoard,{input,onSelect:()=>{},catalogCourseTitles:new Map([['class','Python']])}));
  const mobile = html.slice(html.indexOf('<ol class="admin-room-mobile"'));
  expect(mobile).toContain('Python');
  expect(mobile).not.toContain('ALG-0001');
});

it('places approved items immediately after their toggle and Escape restores its focus', async () => {
  const sessions=[...input.sessions,{...input.sessions[0],id:'mixed'}, {...input.sessions[0],id:'cancelled',status:'cancelled'}];
  await render({input:{...input,sessions},allSessions:sessions});
  const toggle=find(e=>e.getAttribute('class')==='school-board-approved-toggle')!;
  await act(async()=>reactProps(toggle).onClick());
  const list=find(e=>e.getAttribute('class')==='school-board-approved-list')!;
  expect(toggle.nextSibling).toBe(list);
  const item=elementsIn(list).find(e=>e.tagName==='BUTTON')!;
  item.focus();
  expect(dom.document.activeElement).toBe(item);
  const board=find(e=>e.getAttribute('class')==='admin-room-board')!;
  await act(async()=>reactProps(board).onKeyDown({key:'Escape',target:item,preventDefault:()=>{}}));
  expect(find(e=>e.getAttribute('class')==='school-board-approved-list')).toBeNull();
  expect(dom.document.activeElement).toBe(toggle);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
});

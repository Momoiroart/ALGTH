import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SessionCalendar } from './SessionCalendar';
import { WeekCalendar } from './WeekCalendar';
const session = {id:'s1',class_id:'c1',teacher_id:'t1',room_id:'r1',starts_at:'2026-10-05T09:00:00+07:00',ends_at:'2026-10-05T10:30:00+07:00',status:'scheduled'};
const input = {sessions:[session],rooms:[{id:'r1',name:'SY1',branch:'Samyan'}],classes:[{id:'c1',code:'DEMO-1',status:'active'}],profiles:[{id:'t1',display_name:'Demo teacher'}],selectedDate:'2026-10-05',locale:'en' as const};
describe('Week-style Day and Month workspaces',()=>{
 it('gives phone view and filter groups full rows after the compact header overrides',()=>{
  const css = readFileSync(new URL('./admin-v2/room-board.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const start = css.indexOf('@media(max-width:700px) {\n .ops-page.admin-v2 :is(.admin-room-board,.admin-period-board) .school-board-header');
  expect(start).toBeGreaterThanOrEqual(0);
  const phone = css.slice(start);
  const rule = '.school-board-header :is(.calendar-view-options,.admin-calendar-tools) { grid-column:1/-1; }';
  expect(phone).toContain(rule);
  expect(phone.indexOf(rule)).toBeGreaterThan(phone.indexOf('grid-column:auto;'));
 });
 it('limits a 70-meeting Month cell to three detail actions and a full-day action without losing the total',()=>{
  const html=renderToStaticMarkup(createElement(SessionCalendar,{...input,board:true,month:'2026-10',sessions:Array.from({length:70},(_,n)=>({...session,id:`s${n}`})),onMonthChange:()=>{},titleForSession:s=>`DEMO ${s.id}`}));
  expect((html.match(/class="calendar-session"/g)??[])).toHaveLength(3);
  expect(html).toContain('View all'); expect(html).toMatch(/View all 70 /);
  expect(html).toContain('70 sessions'); expect(html).toContain('data-month-board="true"');
 });
 it('does not present stale Month details or overflow counts while the data is unavailable',()=>{
  const html=renderToStaticMarkup(createElement(SessionCalendar,{...input,board:true,month:'2026-10',unavailableText:'Loading',onMonthChange:()=>{},titleForSession:()=> 'HIDDEN_CANARY'}));
  expect(html).not.toContain('HIDDEN_CANARY'); expect(html).not.toContain('class="calendar-session"'); expect(html).toContain('Loading');
 });
 it('shows the cancelled count even when that session is past the three displayed blocks',()=>{
  const sessions=Array.from({length:4},(_,n)=>({...session,id:`s${n}`,status:n===3?'cancelled':'scheduled'}));
  const html=renderToStaticMarkup(createElement(SessionCalendar,{...input,board:true,month:'2026-10',sessions,onMonthChange:()=>{},titleForSession:s=>s.id}));
  expect(html).toContain('calendar-cancelled-count'); expect(html).toContain('Cancelled'); expect(html).not.toContain('title="s3"');
 });
 it('Day retains only its selected date, true duration and authorized scope',()=>{
  const sessions=[session,{...session,id:'secret',class_id:'c2'},{...session,id:'tomorrow',starts_at:'2026-10-06T09:00:00+07:00',ends_at:'2026-10-06T10:00:00+07:00'}];
  const html=renderToStaticMarkup(createElement(WeekCalendar,{...input,sessions,dayOnly:true,filters:{visibleIds:new Set(['s1','tomorrow']),scopeIds:new Set(['s1','tomorrow'])},onFilters:()=>{},onDate:()=>{},onOpenDay:()=>{},onSelect:()=>{}}));
  expect((html.match(/class="week-day-column"/g)??[])).toHaveLength(1);
  expect((html.match(/class="week-block"/g)??[])).toHaveLength(1);
  expect(html).toContain('height:135px'); expect(html).not.toContain('data-session-id="secret"'); expect(html).not.toContain('data-session-id="tomorrow"');
 });
});

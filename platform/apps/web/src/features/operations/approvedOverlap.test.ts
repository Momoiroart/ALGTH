import {describe,it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseBatchPreview} from './irregularBookingModel';
import {buildSafeDay,dayConflicts,dayRelations} from './dayLanesModel';
import {CalendarMixedStatus,calendarBookingLabel} from './CalendarAppearance';
import {bookingWarningText} from './bookingWarningText';
import type {OpsData} from './useOps';
const base={id:'a',class_id:'ca',teacher_id:'teacher',room_id:'room',starts_at:'2030-01-01T03:00Z',ends_at:'2030-01-01T04:30Z',status:'scheduled'};
const peer={...base,id:'b',class_id:'cb',teacher_overlap_ok:true,starts_at:'2030-01-01T03:45Z',ends_at:'2030-01-01T05:15Z'};
const members=[{...base},{...peer}];
const p=()=>({scheduling_version:3,settings:{},issues:[],warnings:[],round:null,rows:[{mixed:{group_id:null,pay_mode:'separate',teacher_overlap_ok:true,members}}]});
describe('approved separate overlap',()=>{
 it('accepts only v3 ungrouped approvals with complete identified members',()=>{
  expect(parseBatchPreview(p(),1).rows[0].mixed?.teacher_overlap_ok).toBe(true);
  for(const change of [{scheduling_version:2},{rows:[{mixed:{...p().rows[0].mixed,group_id:'g'}}]},{rows:[{mixed:{...p().rows[0].mixed,members:[{id:'x'}]}}]}])expect(()=>parseBatchPreview({...p(),...change},1)).toThrow();
 });
 it('keeps a room clash while distinguishing an approved teacher overlap',()=>{
  const input={sessions:[base,peer],rooms:[{id:'room',name:'Room',branch:'Samyan',allow_shared:false}],classes:[],profiles:[],selectedDate:'2030-01-01'};
  const day=buildSafeDay(input),conflicts=dayConflicts(day),relations=dayRelations(day);
  expect(conflicts.get('a')).toMatchObject({teacher:false,room:true});
  expect(relations.get('a')?.approved).toEqual(['b']);expect(relations.get('a')?.teacher).toEqual([]);
  expect(dayConflicts(buildSafeDay({...input,sessions:[base,{...peer,teacher_overlap_ok:false}]})).get('a')?.teacher).toBe(true);
 });
 it.each(['en','th'] as const)('keeps named icon and accessible policy label in %s',locale=>{
  const html=renderToStaticMarkup(createElement(CalendarMixedStatus,{session:peer,locale}));
  expect(html).toContain('data-booking="approved-overlap"');expect(html).toContain('lucide-check-check');
  expect(calendarBookingLabel(peer,locale)).toBeTruthy();
 });
 it('formats every warned class, teacher and exact overlap times',()=>{
  const warning={row:1,reason:'teacher-overlap' as const,session_id:'a',class_id:'ca',teacher_id:'teacher',starts_at:base.starts_at,ends_at:base.ends_at};
  const data={profiles:[{id:'teacher',display_name:'Synthetic teacher'}],classes:[{id:'ca',code:'PY-1'}]} as unknown as OpsData;
  const text=bookingWarningText(warning,data,'en');expect(text).toContain('PY-1');expect(text).toContain('Synthetic teacher');expect(text).toContain('10:00');expect(text).toContain('11:30');
  expect(()=>parseBatchPreview({...p(),warnings:[{...warning,ends_at:base.starts_at}]},1)).toThrow();
 });
});

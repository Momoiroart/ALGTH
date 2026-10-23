import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe,expect,it } from 'vitest';
import { coverWorkload, indexCoverWorkload } from './coverWorkload';
import { ClassCoverQueue, classesWithoutTeacher } from './ClassCoverQueue';
import { CoverDetail } from './CoverDetail';
import { buildDenseDay } from '../denseDayModel';
const session = {id:'cover',class_id:'c',teacher_id:null,room_id:'r1',status:'scheduled',starts_at:'2026-10-24T10:00:00+07:00',ends_at:'2026-10-24T11:00:00+07:00'};
const teachers=[{id:'a',display_name:'Demo A',status:'active'},{id:'b',display_name:'Demo B',status:'active'},{id:'c',display_name:'Paused',status:'paused'}];
const input={selectedDate:'2026-10-24',rooms:[{id:'r1',name:'SY1',branch:'Samyan'},{id:'r2',name:'PK1',branch:'Pinklao'}],profiles:teachers,classes:[],sessions:[session]};
describe('teacher cover workload evidence',()=>{
 it('handles absent entries without a calendar crash',()=>{
  expect(coverWorkload(input,null,teachers)).toEqual([]);
  const html=renderToStaticMarkup(createElement(CoverDetail,{input,entry:null,teachers,allSessions:input.sessions,onSelect:()=>{}}));
  expect(html).toContain('cannot be checked');
  expect(html).toContain('disabled');
 });
 it('indexes peers by teacher and keeps only candidate travel relationships',()=>{
  const scoped={...input,sessions:[session,...Array.from({length:1000},(_,i)=>({...session,id:`busy-${i}`,teacher_id:`teacher-${i}`,room_id:'r2'}))]};
  const index=indexCoverWorkload(scoped);
  expect(index.size).toBe(1000);
  const result=coverWorkload(scoped,session,[{id:'teacher-9',display_name:'Demo',status:'active'}],index);
  expect(result[0].busy.map(entry=>entry.session.id)).toEqual(['busy-9']);
  expect(result[0].travel).toEqual([]);
 });
 it('sources missing teachers from active classes using the effective-date contract',()=>{
  const classes=[{id:'a',status:'active',teacher_id:null},{id:'b',status:'archived',teacher_id:null},{id:'c',status:'active',teacher_id:'next',previous_teacher_id:null,teacher_effective_from:'2026-10-25'}];
  expect(classesWithoutTeacher(classes,'2026-10-24').map(row=>row.id)).toEqual(['a','c']);
  expect(classesWithoutTeacher(classes,'2026-10-25').map(row=>row.id)).toEqual(['a']);
  const html=renderToStaticMarkup(createElement(ClassCoverQueue,{classes:[{...classes[0],name:'CANARY CHILD',class_code:'ALG-009'}],selectedDate:'2026-10-24',locale:'en',onOpen:()=>{}}));
  expect(html).toContain('ALG-009');expect(html).not.toContain('CANARY CHILD');expect(html).toContain('not timed bookings');
 });
 it('limits the setup queue to the selected date with inclusive class boundaries',()=>{
  const classes=[{id:'ended',ends_on:'2026-10-23'},{id:'future',starts_on:'2026-10-25'},{id:'starts',starts_on:'2026-10-24'},{id:'ends',ends_on:'2026-10-24'},{id:'open'}].map(row=>({...row,status:'active',teacher_id:null}));
  expect(classesWithoutTeacher(classes,'2026-10-24').map(row=>row.id)).toEqual(['starts','ends','open']);
 });
 it('shows conflicts even if overlap was approved, and never includes paused profiles',()=>{
  const rows=coverWorkload({...input,sessions:[session,{...session,id:'other',teacher_id:'a',teacher_overlap_ok:true}]},session,teachers);
  expect(rows.map(row=>row.teacher.id)).toEqual(['b','a']);
  expect(rows[1].busy).toHaveLength(1);
 });
 it('ignores cancelled bookings and flags cross-branch gaps for human travel checks',()=>{
  const rows=coverWorkload({...input,sessions:[session,{...session,id:'cancelled',teacher_id:'b',status:'cancelled'},{...session,id:'before',teacher_id:'a',room_id:'r2',starts_at:'2026-10-24T08:30:00+07:00',ends_at:'2026-10-24T09:30:00+07:00'}]},session,teachers);
  expect(rows.every(row=>row.busy.length===0)).toBe(true);
  expect(rows.find(row=>row.teacher.id==='a')?.travel[0].minutes).toBe(30);
 });
 it('fails closed without the loaded teacher list and does not invent qualification evidence',()=>{
  const html=renderToStaticMarkup(createElement(CoverDetail,{input,entry:buildDenseDay(input)[0],onSelect:()=>{}}));
  expect(html).toContain('cannot be checked');
  expect(html).toContain('qualifications');
  expect(html).not.toContain('Demo A');
 });
 it('renders neutral workload language and the existing editor action',()=>{
  const html=renderToStaticMarkup(createElement(CoverDetail,{input,entry:buildDenseDay(input)[0],teachers,allSessions:input.sessions,onSelect:()=>{}}));
  expect(html).toContain('No overlap in the loaded schedule');
  expect(html).toContain('Open booking to arrange cover');
  expect(html).not.toContain('Paused');
  expect(html).toContain('not recommendations');
 });
});

import {describe,it,expect} from 'vitest';
import {parseHighestCase} from './highestOverlapCaseModel';
const meeting=(id:string,start='2030-01-01T03:00Z',end='2030-01-01T04:30Z')=>({id,class_id:`class-${id}`,teacher_id:'teacher',room_id:'room',starts_at:start,ends_at:end});
const preview=()=>({anchor:'c',case_id:'case',scheduling_version:3,meetings:[meeting('a'),meeting('b'),meeting('c','2030-01-01T03:45Z','2030-01-01T05:15Z')],pending:false,
 pay_changes:[{id:'log-c',session_id:'c',author_id:'teacher',before:{amount:500,payable:true},after:{amount:0,payable:false}}]});
describe('case-by-case highest-pay boundary',()=>{
 it('retains the exact crossing times and full preview for CAS',()=>{const p=preview();expect(parseHighestCase(p,'c')).toBe(p);expect(p.meetings[2].ends_at).toBe('2030-01-01T05:15Z');});
 it.each([undefined,2,4])('rejects an unrecognized backend version %s',version=>{expect(()=>parseHighestCase({...preview(),scheduling_version:version},'c')).toThrow();});
 it('rejects another anchor, missing anchor, duplicate meetings and orphan pay rows',()=>{
  expect(()=>parseHighestCase(preview(),'a')).toThrow();
  const p=preview();p.meetings[2]=p.meetings[0];expect(()=>parseHighestCase(p,'c')).toThrow();
  const q=preview();q.pay_changes[0].session_id='outside';expect(()=>parseHighestCase(q,'c')).toThrow();
 });
 it('rejects inverted times and nonfinite/negative pay',()=>{
  const p=preview();p.meetings[0].ends_at=p.meetings[0].starts_at;expect(()=>parseHighestCase(p,'c')).toThrow();
  for(const amount of [NaN,Infinity,-1]){const q=preview();q.pay_changes[0].after.amount=amount;expect(()=>parseHighestCase(q,'c')).toThrow();}
 });
 it('allows pending and unreported cases without inventing amounts',()=>{const p={...preview(),pending:true,pay_changes:[]};expect(parseHighestCase(p,'c').pay_changes).toEqual([]);});
});

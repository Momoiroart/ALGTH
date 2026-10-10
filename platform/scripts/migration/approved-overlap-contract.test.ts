import {readFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
// Builder static security boundaries only. Relief owns live DB/RLS/pay/race proof.
const sql=readFileSync(new URL('../../supabase/migrations/20261010150000_approved_teacher_overlap.sql',import.meta.url),'utf8');
const audited=readFileSync(new URL('../../supabase/migrations/20261010153000_case_highest_overlap.sql',import.meta.url),'utf8');
const body=(source:string,name:string)=>source.match(new RegExp(`create(?: or replace)? function public\\.${name}\\([\\s\\S]*?as \\$\\$([\\s\\S]*?)\\$\\$;`))![1];
describe('approved overlap SQL boundaries (static)',()=>{
 it('gives no API role direct authority to mint one-use permits or case records',()=>{
  expect(sql).toContain('alter table public.session_overlap_permits enable row level security');
  expect(sql).toContain('revoke all on public.session_overlap_permits from public,anon,authenticated,service_role');
  expect(audited).toContain('revoke all on public.highest_overlap_cases from public,anon,authenticated,service_role');
  expect(audited).not.toMatch(/grant (?:all|insert|update|delete) on public.highest_overlap_cases/);
 });
 it('binds consumed permission to actor, transaction and final coordinates, without trusting a GUC',()=>{
  const guard=body(audited,'guard_teacher_overlap');
  for(const field of ['p.actor_id=auth.uid()','p.transaction_id=pg_catalog.txid_current()','p.starts_at=new.starts_at','p.ends_at=new.ends_at','p.room_id is not distinct from new.room_id','p.target_group'])expect(guard).toContain(field);
  expect(guard).toContain('delete from public.session_overlap_permits');expect(guard).not.toContain('current_setting');
  expect(guard).toContain('Fresh teacher overlap approval required');
 });
 it('keeps flagged meetings out of highest allocation and leaves original rates untouched',()=>{
  expect(body(sql,'mixed_pay_for_log')).toContain("if s.teacher_overlap_ok or s.mixed_pay_mode is distinct from 'highest' then return base");
  expect(body(sql,'refresh_mixed_pay')).toContain('and not member.teacher_overlap_ok');
  expect(audited).not.toMatch(/(?:insert into|update|delete from) public.pay_rates/);
 });
 it('uses a read-only count and exact fingerprint before one-time legacy conversion',()=>{
  expect(body(sql,'preview_legacy_separate_conversion')).not.toMatch(/insert into|update public|delete from/);
  const convert=body(sql,'convert_legacy_separate_groups');expect(convert).toContain('snapshot is distinct from p_expected');
  expect(convert).toContain('Separate groups already converted');expect(convert).not.toMatch(/update public.teaching_logs/);
 });
 it('keeps case preview read-only and prevents chains, cross-branch/period, self-pay and paid corrections',()=>{
  const plan=body(audited,'plan_highest_overlap_case');expect(plan).not.toMatch(/insert into|update public|delete from/);
  for(const check of ['Every pair must overlap','Same teacher and branch required','Same pay period required','public.require_open_pay_period','item.author_id=auth.uid()','public.payouts'])expect(plan).toContain(check);
 });
 it('compares the whole pay case, records a reason, and changes only group/approval fields',()=>{
  const save=body(audited,'save_highest_overlap_case');expect(save).toContain('p_expected is distinct from plan');
  expect(save).toContain('length(case_reason) not between 1 and 500');expect(save).toContain('sessions.highest_overlap_case');
  expect(save).not.toMatch(/update public.sessions set (?:starts_at|ends_at|teacher_id|room_id)/);
  expect(save).toContain('perform public.refresh_mixed_pay(case_id)');
 });
});

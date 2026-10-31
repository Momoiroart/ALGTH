begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(20);

-- GPT step 1 (20261026221000_report_parent_feedback, Owner deck answer a1, 26 Oct): a report keeps the note for the school
-- (staff only) and a separate parent box; parents read approved parent boxes only through family_report_feedback.
-- Seed people: 1 admin A, 2 teacher A, 3 another teacher of school A, 4 pupil A (verified child of parent A 6),
-- 5 pupil Ready (unverified link to parent A), 10 parent B of school B. Synthetic: class FB201 of teacher A with both
-- pupils and a meeting FB301 at the latest past 03:00-04:00 Bangkok, which can never meet teacher A's seeded Saturday
-- 10:30-12:00 class (sessions_teacher_free failed on Saturday afternoons with now()-3h; Relief 31 Oct 14:04). Everything rolls back.
delete from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111';   -- no cutover line
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('fb000000-0000-4000-8000-000000000201','11111111-1111-4111-8111-111111111111','Test Class FB201',
  '00000000-0000-4000-8000-000000000002','active');
insert into public.class_members(org_id,class_id,student_id,joined_at) values
 ('11111111-1111-4111-8111-111111111111','fb000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000004',now()-interval '30 days'),
 ('11111111-1111-4111-8111-111111111111','fb000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000005',now()-interval '30 days');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 ('fb000000-0000-4000-8000-000000000301','11111111-1111-4111-8111-111111111111','fb000000-0000-4000-8000-000000000201',
  '00000000-0000-4000-8000-000000000002',
  (date_trunc('day',(now() at time zone 'Asia/Bangkok')-interval '4 hours')+interval '3 hours') at time zone 'Asia/Bangkok',
  (date_trunc('day',(now() at time zone 'Asia/Bangkok')-interval '4 hours')+interval '4 hours') at time zone 'Asia/Bangkok');

select col_default_is('public','teaching_logs','parent_feedback',''::text,'the parent box is empty by default (old notes are not copied)');
select ok(not has_function_privilege('anon','public.save_teaching_log_parent_feedback(uuid,text)','execute')
 and not has_function_privilege('anon','public.family_report_feedback(uuid)','execute'),'anonymous callers can use neither new function');

-- A. The teacher saves both boxes; the old seven-argument save keeps the parent box.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$select public.save_teaching_log('fb000000-0000-4000-8000-000000000301','{L1}',
 '[{"student_id":"00000000-0000-4000-8000-000000000004","present":true},{"student_id":"00000000-0000-4000-8000-000000000005","present":true}]',
 0,'Synthetic school note',false,false)$$,'the teacher saves the report');
select is((public.save_teaching_log_parent_feedback((select id from public.teaching_logs where session_id='fb000000-0000-4000-8000-000000000301'),
 'Synthetic class feedback')).parent_feedback,'Synthetic class feedback','the teacher saves the parent box');
select throws_ok($$select public.save_teaching_log_parent_feedback((select id from public.teaching_logs where session_id='fb000000-0000-4000-8000-000000000301'),repeat('x',4001))$$,
 '22023','Invalid log','a parent box over 4000 characters is refused');
select lives_ok($$select public.save_teaching_log('fb000000-0000-4000-8000-000000000301','{L1,L2}',
 '[{"student_id":"00000000-0000-4000-8000-000000000004","present":true}]',0,'Synthetic school note 2',false,false)$$,'the teacher saves again without the parent box');
select is((select note||' | '||parent_feedback from public.teaching_logs where session_id='fb000000-0000-4000-8000-000000000301'),
 'Synthetic school note 2 | Synthetic class feedback','the two boxes stay separate and the parent box is kept');
reset role;

-- B. Nobody else writes the parent box, and a sent report is locked.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.save_teaching_log_parent_feedback('00000000-0000-0000-0000-000000000000'::uuid,'x')$$,'42501','Session access denied',
 'an unknown report is refused');
reset role;
create temporary table fb_log as select id from public.teaching_logs where session_id='fb000000-0000-4000-8000-000000000301';
grant select on fb_log to authenticated;
set local role authenticated;
select throws_ok($$select public.save_teaching_log_parent_feedback((select id from fb_log),'Not mine')$$,'42501','Session access denied',
 'another teacher cannot write the parent box');
reset role;
update public.teaching_logs set status='submitted',submitted_at=now() where id=(select id from fb_log);
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.save_teaching_log_parent_feedback((select id from fb_log),'Too late')$$,'42501','Log is locked',
 'a sent report cannot be changed');
reset role;

-- B2. Review fixes F1 and F3 (Relief 23:12): a report with parent text is never clean, and a send-back keeps the box.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select ok((public.teaching_log_evidence((select id from fb_log))->'flags') ? 'parent-feedback'
 and not (public.teaching_log_evidence((select id from fb_log))->>'matches')::boolean,'a report with parent text is flagged, so it is never approved in bulk');
reset role;
update public.teaching_logs set status='rejected',review_reason='Synthetic fix the attendance',reviewed_by='00000000-0000-4000-8000-000000000001'
 where id=(select id from fb_log);
select is((select r.seen->>'parent_feedback'||' | '||l.parent_feedback from public.teaching_log_reviews r join public.teaching_logs l on l.id=r.log_id
 where r.log_id=(select id from fb_log)),'Synthetic class feedback | Synthetic class feedback','a send-back keeps the parent box and records what the admin saw');
update public.teaching_logs set status='submitted',review_reason=null where id=(select id from fb_log);

-- C. Families: approved parent boxes only, through the read function, for their own verified child only.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}',true);
set local role authenticated;
select is((select count(*)::integer from public.family_report_feedback('00000000-0000-4000-8000-000000000004')),0,
 'a report waiting for review is not shown to the family');
reset role;
update public.teaching_logs set status='approved' where id=(select id from fb_log);
set local role authenticated;
select is((select count(*)::integer from public.teaching_logs),0,'a parent still reads no teaching report rows');
select is((select session_id||' '||class_id||' '||parent_feedback from public.family_report_feedback('00000000-0000-4000-8000-000000000004')),
 'fb000000-0000-4000-8000-000000000301 fb000000-0000-4000-8000-000000000201 Synthetic class feedback',
 'the verified parent reads the approved parent box of the child''s meeting');
select is((select count(*)::integer from public.family_report_feedback('00000000-0000-4000-8000-000000000005')),0,
 'nothing for a child whose link is not verified');
reset role;
delete from public.class_members where class_id='fb000000-0000-4000-8000-000000000201' and student_id='00000000-0000-4000-8000-000000000005';
update public.guardian_links set verified_at=now() where guardian_id='00000000-0000-4000-8000-000000000006' and student_id='00000000-0000-4000-8000-000000000005';
set local role authenticated;
select is((select count(*)::integer from public.family_report_feedback('00000000-0000-4000-8000-000000000005')),0,
 'a verified guardian of a child outside the class reads nothing');
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}',true);
set local role authenticated;
select is((select count(*)::integer from public.family_report_feedback('00000000-0000-4000-8000-000000000004')),0,
 'a parent of another school reads nothing');
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
set local role authenticated;
select is((select count(*)::integer from public.teaching_logs)+(select count(*)::integer from public.family_report_feedback('00000000-0000-4000-8000-000000000004')),0,
 'the pupil reads neither the report nor the parent box');
reset role;
select is((select proargnames from pg_catalog.pg_proc where oid='public.family_report_feedback(uuid)'::regprocedure),
 array['p_student','session_id','class_id','starts_at','parent_feedback']::text[],'the family read returns no note, attendance or pay');

select * from finish();
rollback;

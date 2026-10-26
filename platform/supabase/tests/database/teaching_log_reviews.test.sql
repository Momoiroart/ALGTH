begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(24);

-- GPT rework row 4 (20261024090000_teaching_log_reviews, Owner approval 24 Oct 07:54): every send-back of a teaching
-- report keeps its reason, what the admin saw and the teacher's optional reply, round by round.
-- Seed people: 1 admin A, 3 another teacher of school A. Synthetic: teacher EC101 of school A with class EC201 and a
-- meeting EC301 that ended two hours ago; report EC401 is already submitted. Everything rolls back.
delete from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111';   -- no cutover line
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','ec000000-0000-4000-8000-000000000101','authenticated','authenticated',
  'test.ec101@example.test','$2a$10$synthetic.hash.ec',now(),now());
insert into public.profiles(id,org_id,display_name,status) values
 ('ec000000-0000-4000-8000-000000000101','11111111-1111-4111-8111-111111111111','Test Teacher EC101','active');
insert into public.user_roles(user_id,org_id,role) values
 ('ec000000-0000-4000-8000-000000000101','11111111-1111-4111-8111-111111111111','teacher');
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('ec000000-0000-4000-8000-000000000201','11111111-1111-4111-8111-111111111111','Test Class EC201',
  'ec000000-0000-4000-8000-000000000101','active');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 ('ec000000-0000-4000-8000-000000000301','11111111-1111-4111-8111-111111111111','ec000000-0000-4000-8000-000000000201',
  'ec000000-0000-4000-8000-000000000101',now()-interval '3 hours',now()-interval '2 hours');
insert into public.teaching_logs(id,org_id,session_id,author_id,lessons,present,total,guests,note,status,submitted_at) values
 ('ec000000-0000-4000-8000-000000000401','11111111-1111-4111-8111-111111111111','ec000000-0000-4000-8000-000000000301',
  'ec000000-0000-4000-8000-000000000101','{L1}',6,8,0,'First note','submitted',now()-interval '1 hour');

select has_table('public','teaching_log_reviews','the send-back history table exists');
select ok((select relrowsecurity from pg_catalog.pg_class where oid='public.teaching_log_reviews'::regclass),'row level security is on');
select ok(not has_table_privilege('authenticated','public.teaching_log_reviews','insert')
 and not has_table_privilege('authenticated','public.teaching_log_reviews','update')
 and not has_table_privilege('authenticated','public.teaching_log_reviews','delete'),
 'signed-in users can only read the history; rows come from the trigger and reply_teaching_log');
select ok(not has_function_privilege('anon','public.reply_teaching_log(uuid,text)','execute'),'anonymous callers cannot reply');

-- A. The admin sends the report back: round 1 keeps the trimmed reason and what was seen.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$select public.review_teaching_log('ec000000-0000-4000-8000-000000000401',false,'  Attendance does not match  ')$$,
 'the admin sends the report back with a reason');
reset role;
select is((select count(*)::integer from public.teaching_log_reviews where log_id='ec000000-0000-4000-8000-000000000401'),1,'one round is kept');
select is((select round||' '||reason||' '||(reviewer_id='00000000-0000-4000-8000-000000000001')::text
 from public.teaching_log_reviews where log_id='ec000000-0000-4000-8000-000000000401'),
 '1 Attendance does not match true','round 1 holds the trimmed reason and the reviewing admin');
select is((select seen from public.teaching_log_reviews where log_id='ec000000-0000-4000-8000-000000000401'),
 '{"lessons":["L1"],"present":6,"total":8,"guests":0,"note":"First note","parent_feedback":""}'::jsonb,'round 1 holds what the admin saw');

-- B. Who can read and answer it.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
set local role authenticated;
select is((select count(*)::integer from public.teaching_log_reviews),0,'another teacher of the school cannot read the history');
select throws_ok($$select public.reply_teaching_log('ec000000-0000-4000-8000-000000000401','Not mine')$$,'42501',
 'Only your own sent-back report can be answered','another teacher cannot reply');
reset role;
select set_config('request.jwt.claims','{"sub":"ec000000-0000-4000-8000-000000000101","role":"authenticated"}',true);
set local role authenticated;
select is((select count(*)::integer from public.teaching_log_reviews),1,'the author reads their own history');
select throws_ok($$select public.reply_teaching_log('ec000000-0000-4000-8000-000000000401',repeat('x',1001))$$,'22023',
 'Reply is too long','a reply over 1000 characters is refused');
select throws_ok($$insert into public.teaching_log_reviews(org_id,log_id,round,reason) values
 ('11111111-1111-4111-8111-111111111111','ec000000-0000-4000-8000-000000000401',9,'Forged')$$,'42501',null,
 'the author cannot write a round directly');
select lives_ok($$select public.reply_teaching_log('ec000000-0000-4000-8000-000000000401','  Counted again: 7 of 8  ')$$,
 'the author replies to the sent-back report');
select is((select reply from public.teaching_log_reviews where log_id='ec000000-0000-4000-8000-000000000401'),
 'Counted again: 7 of 8','the trimmed reply is on round 1');

-- C. Fix and send again: the reply stays, review_reason is cleared as before, and the report waits again.
select lives_ok($$select public.save_teaching_log('ec000000-0000-4000-8000-000000000301','{L1}','[]',0,'Fixed note',false,false)$$,
 'the author edits the sent-back report');
select lives_ok($$select public.submit_teaching_log('ec000000-0000-4000-8000-000000000401')$$,'the author sends it again');
select throws_ok($$select public.reply_teaching_log('ec000000-0000-4000-8000-000000000401','Too late')$$,'42501',
 'Only your own sent-back report can be answered','a report waiting for review cannot be answered');
reset role;
select is((select status||' '||coalesce(review_reason,'none') from public.teaching_logs where id='ec000000-0000-4000-8000-000000000401'),
 'submitted none','the resent report waits for review with its old reason cleared');
select is((select reply from public.teaching_log_reviews where log_id='ec000000-0000-4000-8000-000000000401' and round=1),
 'Counted again: 7 of 8','the reply survives the resend');

-- D. A second send-back is round 2; a send-back without a usable reason (a class dec‍line) never fails or adds a round.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select lives_ok($$select public.review_teaching_log('ec000000-0000-4000-8000-000000000401',false,'Lesson missing')$$,
 'the admin sends it back again');
reset role;
select is((select string_agg(round||':'||reason,',' order by round) from public.teaching_log_reviews
 where log_id='ec000000-0000-4000-8000-000000000401'),'1:Attendance does not match,2:Lesson missing','round 2 is added after round 1');
update public.teaching_logs set status='submitted',review_reason=null where id='ec000000-0000-4000-8000-000000000401';
select lives_ok($$update public.teaching_logs set status='rejected',review_reason=null where id='ec000000-0000-4000-8000-000000000401'$$,
 'a send-back without a reason is not blocked by the history');
select is((select count(*)::integer from public.teaching_log_reviews where log_id='ec000000-0000-4000-8000-000000000401'),2,
 'and it adds no round');

select * from finish();
rollback;

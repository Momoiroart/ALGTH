begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- A synthetic teacher with no classes proves that the new entry point does not
-- depend on an existing assignment. All fixtures and audit events roll back.
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
values('00000000-0000-4000-8000-000000910070','authenticated','authenticated','urgent-new-class-test@example.test','{}','{}',now(),now());
insert into public.profiles(id,org_id,display_name,status)
values('00000000-0000-4000-8000-000000910070','11111111-1111-4111-8111-111111111111','Synthetic urgent teacher','active');
insert into public.user_roles(user_id,org_id,role)
values('00000000-0000-4000-8000-000000910070','11111111-1111-4111-8111-111111111111','teacher');
-- Catalog rooms: reuse the demo org's SY1 (made private here); the foreign org gets SY1 only if it lacks one.
update public.rooms set allow_shared=false where org_id='11111111-1111-4111-8111-111111111111' and name='SY1';
insert into public.rooms(id,org_id,name,active) values
 ('70070000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','Synthetic urgent inactive',false);
insert into public.rooms(org_id,name,branch,active)
values('22222222-2222-4222-8222-222222222222','SY1','Samyan',true) on conflict(org_id,name) do nothing;
update public.rooms set active=true where org_id='22222222-2222-4222-8222-222222222222' and name='SY1';
-- Ids captured as superuser: RLS hides the foreign room from the teacher role.
create temporary table urgent_rooms as select org_id,id from public.rooms
 where name='SY1' and org_id in ('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222');
grant select on urgent_rooms to authenticated;
insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at)
values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002',
 (select id from public.rooms where org_id='11111111-1111-4111-8111-111111111111' and name='SY1'),
 '00000000-0000-4000-8000-000000000003','1996-02-03 03:00Z','1996-02-03 04:00Z');
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_by,locked_at)
values('11111111-1111-4111-8111-111111111111','1996-03-01','1996-03-15','1996-03-16','00000000-0000-4000-8000-000000000001',now());
create temporary table urgent_new_result as select * from public.sessions with no data;
grant select,insert on urgent_new_result to authenticated;
create function pg_temp.urgent_counts() returns text language sql as $$
 select row((select count(*) from public.classes),(select count(*) from public.sessions),
  (select count(*) from public.audit_log),(select count(*) from public.pay_rates))::text
$$;
create temporary table urgent_before(value text);
insert into urgent_before select pg_temp.urgent_counts();

select ok(not has_function_privilege('anon','public.create_unscheduled_class_session(text,timestamptz,integer,uuid)','EXECUTE'),'anonymous callers cannot create a class and meeting');
select ok(has_function_privilege('authenticated','public.create_unscheduled_class_session(text,timestamptz,integer,uuid)','EXECUTE'),'authenticated callers reach the role-checked wrapper');
select ok(not has_function_privilege('authenticated','public.create_urgent_class_for_current_teacher(text)','EXECUTE'),'the foundation helper cannot bypass the session guards');
select is((select prorettype from pg_proc where oid='public.create_unscheduled_class_session(text,timestamptz,integer,uuid)'::regprocedure),'public.sessions'::regtype::oid,'the wrapper returns the same session record as existing urgent creation');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
set local role authenticated;
select throws_ok($$select public.create_unscheduled_class_session('Denied student','1996-01-02 03:00Z',60)$$,'42501','Teacher required','students cannot create classes');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
set local role authenticated;
select throws_ok($$select public.create_unscheduled_class_session('Denied parent','1996-01-02 03:00Z',60)$$,'42501','Teacher required','parents cannot create classes');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
set local role authenticated;
select throws_ok($$select public.create_unscheduled_class_session('Denied frozen','1996-01-02 03:00Z',60)$$,'42501','Teacher required','a frozen teacher cannot create classes');
reset role;
select set_config('request.jwt.claim.sub','',true);
set local role authenticated;
select throws_ok($$select public.create_unscheduled_class_session('Denied missing actor','1996-01-02 03:00Z',60)$$,'42501','Teacher required','an authenticated role without a signed-in actor is denied');
reset role;
select is(pg_temp.urgent_counts(),(select value from urgent_before),'access failures leave class, session, audit and rate counts unchanged');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000910070',true);
set local role authenticated;
select is((select count(*)::integer from public.classes),0,'a new teacher starts with no visible class');
select throws_ok($$select public.create_urgent_class_for_current_teacher('Bypass attempt')$$,'42501',null,'teacher cannot call the private foundation helper directly');
select throws_ok($$insert into public.classes(org_id,name,teacher_id) values('11111111-1111-4111-8111-111111111111','Direct bypass','00000000-0000-4000-8000-000000910070')$$,'42501',null,'direct class creation remains denied by the existing RLS policy');
select lives_ok($$insert into urgent_new_result select * from public.create_unscheduled_class_session('  Synthetic urgent ใหม่  ','1996-01-02 03:00Z',90)$$,'a teacher with no existing class creates a new class and first meeting atomically');
select is((select count(*)::integer from public.classes),1,'the teacher can read the newly assigned class');
select is((select needs_admin_review from public.classes where id=(select class_id from urgent_new_result)),true,'the composed RPC creates a class awaiting admin confirmation');
select throws_ok($$insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111',(select class_id from urgent_new_result),'00000000-0000-4000-8000-000000000004')$$,
 '42501',null,'urgent creation does not let a classless teacher claim an existing pupil');
select is(public.can_view_student('00000000-0000-4000-8000-000000000004'),false,'failed roster claim grants no pupil visibility');
select is((select count(*)::integer from public.sessions where id=(select id from urgent_new_result)),1,'the returned session opens through existing teacher session access');
select ok(public.get_teaching_context()->'classes' @> jsonb_build_array(jsonb_build_object('id',(select class_id from urgent_new_result))),'the new class appears in the normal reporting context');
reset role;
select is((select name from public.classes where id=(select class_id from urgent_new_result)),'Synthetic urgent ใหม่','the foundation helper trims a bilingual class name');
select is((select row(org_id,teacher_id,status)::text from public.classes where id=(select class_id from urgent_new_result)),
 row('11111111-1111-4111-8111-111111111111'::uuid,'00000000-0000-4000-8000-000000910070'::uuid,'active')::text,'class ownership and school come from the current actor');
select is((select row(org_id,teacher_id,created_by,unscheduled,starts_at,ends_at,status)::text from urgent_new_result),
 row('11111111-1111-4111-8111-111111111111'::uuid,'00000000-0000-4000-8000-000000910070'::uuid,'00000000-0000-4000-8000-000000910070'::uuid,true,
 '1996-01-02 03:00Z'::timestamptz,'1996-01-02 04:30Z'::timestamptz,'scheduled')::text,'the first session retains actor, duration and unscheduled provenance');
select is((select row(kind,pay_kind,course_levels)::text from urgent_new_result),row('group','regular','{}'::text[])::text,'a fresh class does not inherit another class pay template');
select is((select count(*)::integer from public.class_members where class_id=(select class_id from urgent_new_result)),0,'new classes copy no roster');
select is((select count(*)::integer from public.class_courses where class_id=(select class_id from urgent_new_result)),0,'new classes copy no courses');
select is((select count(*)::integer from public.class_lesson_access where class_id=(select class_id from urgent_new_result)),0,'new classes open no lessons');
select is((select count(*)::integer from public.teaching_logs where session_id=(select id from urgent_new_result)),0,'creation leaves the report to be written and submitted by the teacher');
select is((select count(*)::integer from public.audit_log where action='insert' and entity='sessions' and entity_id=(select id::text from urgent_new_result)),1,'existing trigger records exactly one session creation audit');
select is((select count(*)::integer from public.audit_log where action='class.urgent_created' and entity='classes' and entity_id=(select class_id::text from urgent_new_result)
 and actor_id='00000000-0000-4000-8000-000000910070' and org_id='11111111-1111-4111-8111-111111111111'
 and detail @> jsonb_build_object('session_id',(select id from urgent_new_result),'teacher_id','00000000-0000-4000-8000-000000910070'::uuid)),1,'class creation audit links the actor and first meeting');

-- Other teachers and schools gain no access through the creation convenience.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
set local role authenticated;
select is((select count(*)::integer from public.classes where id=(select class_id from urgent_new_result)),0,'another teacher cannot see the new class');
select is((select count(*)::integer from public.sessions where id=(select id from urgent_new_result)),0,'another teacher cannot see the new session');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select is((select count(*)::integer from public.classes where id=(select class_id from urgent_new_result)),0,'another school admin cannot see the new class');
select is((select count(*)::integer from public.sessions where id=(select id from urgent_new_result)),0,'another school admin cannot see the new session');
reset role;

-- No-template reports follow unchanged pay rules: approval can record the
-- teaching, but it cannot manufacture a payable rate.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000910070',true);
set local role authenticated;
select lives_ok($$select public.save_teaching_log((select id from urgent_new_result),'{}','[]',1,'Synthetic urgent report',false,false)$$,'a newly created class can report one guest without inventing a roster');
select lives_ok($$select public.submit_teaching_log((select id from public.teaching_logs where session_id=(select id from urgent_new_result)))$$,'the new class report follows normal submission');
select is((public.my_pay_summary('1996-01-02')->>'confirmed')::numeric,0::numeric,'no confirmed pay before approval');
select is((public.my_pay_summary('1996-01-02')->>'estimated')::numeric,0::numeric,'missing template produces no invented estimated pay');
reset role;
select is((select payable from public.teaching_logs where session_id=(select id from urgent_new_result)),false,'submitted new-class report is not payable');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select public.review_teaching_log((select id from public.teaching_logs where session_id=(select id from urgent_new_result)),true)$$,'admin can approve the teaching record using existing review rules');
reset role;
select ok((select status='approved' and not payable and pay_amount=0 and pay_detail->'reasons' ? 'no-rate' from public.teaching_logs where session_id=(select id from urgent_new_result)),'approval without a rate remains nonpayable and explicitly records no-rate');

-- Each throws_ok rolls back its failed statement. Count comparisons prove the
-- helper-created class is rolled back along with session/audit/rate effects.
update urgent_before set value=pg_temp.urgent_counts();
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000910070',true);
set local role authenticated;
select throws_ok($$select public.create_unscheduled_class_session(null,'1996-01-03 03:00Z',60)$$,'22023',null,'null class name is rejected');
select throws_ok($$select public.create_unscheduled_class_session('   ','1996-01-03 03:00Z',60)$$,'22023',null,'blank class name is rejected');
select throws_ok($$select public.create_unscheduled_class_session(repeat('x',121),'1996-01-03 03:00Z',60)$$,'22023',null,'names beyond the foundation limit are rejected');
reset role;
select is(pg_temp.urgent_counts(),(select value from urgent_before),'invalid names leave no persistent rows or audit events');
set local role authenticated;
select throws_ok($$select public.create_unscheduled_class_session('Rollback future',now()+interval '1 hour',60)$$,'22023','Session has not started','future session error reaches the wrapper');
select throws_ok($$select public.create_unscheduled_class_session('Rollback duration','1996-01-03 03:00Z',14)$$,'22023','Invalid session','invalid duration reaches the wrapper');
select throws_ok($$select public.create_unscheduled_class_session('Rollback null',null,60)$$,'22023','Invalid session','null session date reaches the wrapper');
reset role;
select is(pg_temp.urgent_counts(),(select value from urgent_before),'invalid session input rolls back each newly created class');
set local role authenticated;
select throws_ok($$select public.create_unscheduled_class_session('Rollback foreign room','1996-01-03 03:00Z',60,(select id from urgent_rooms where org_id='22222222-2222-4222-8222-222222222222'))$$,'22023','Room unavailable','a cross-school room is refused');
select throws_ok($$select public.create_unscheduled_class_session('Rollback inactive room','1996-01-03 03:00Z',60,'70070000-0000-4000-8000-000000000002')$$,'22023','Room unavailable','an inactive room is refused');
reset role;
select is(pg_temp.urgent_counts(),(select value from urgent_before),'room access errors roll back each new class');
set local role authenticated;
select throws_ok($$select public.create_unscheduled_class_session('Rollback locked period','1996-03-09 03:00Z',60)$$,'42501','Pay period is locked','locked period guard is preserved');
reset role;
select is(pg_temp.urgent_counts(),(select value from urgent_before),'locked period failure rolls back the new class and audit');
set local role authenticated;
select throws_ok($$select public.create_unscheduled_class_session('Rollback room clash','1996-02-03 03:30Z',60,(select id from urgent_rooms where org_id='11111111-1111-4111-8111-111111111111'))$$,'23P01',null,'private room conflict is preserved');
select throws_ok($$select public.create_unscheduled_class_session('Rollback teacher clash','1996-01-02 03:30Z',60)$$,'23P01',null,'teacher conflict is preserved across different classes');
reset role;
select is(pg_temp.urgent_counts(),(select value from urgent_before),'conflicts roll back the new classes and both audit paths');

-- Existing-class and new-class routes share the same rolling cap; cancellation
-- does not refund it. One success above plus eighteen fixtures leaves one slot.
insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at,unscheduled,created_by,status,cancel_reason)
select '11111111-1111-4111-8111-111111111111',r.class_id,'00000000-0000-4000-8000-000000910070',
 '1996-04-01 03:00Z'::timestamptz+w*interval '1 day','1996-04-01 04:00Z'::timestamptz+w*interval '1 day',true,
 '00000000-0000-4000-8000-000000910070','cancelled','Synthetic cap fixture'
from urgent_new_result r cross join generate_series(1,18) w;
set local role authenticated;
select lives_ok($$select public.create_unscheduled_session((select class_id from urgent_new_result),'1996-05-02 03:00Z',60)$$,'existing-class route may use the twentieth shared slot');
reset role;
update urgent_before set value=pg_temp.urgent_counts();
set local role authenticated;
select throws_ok($$select public.create_unscheduled_class_session('Rollback exhausted cap','1996-05-03 03:00Z',60)$$,'22023','Too many unscheduled sessions today','new-class route cannot evade the existing twenty-claim limit');
reset role;
select is(pg_temp.urgent_counts(),(select value from urgent_before),'exhausted cap rolls back its tentative class with no extra audit or pay rate');
select is((select count(*)::integer from public.classes where teacher_id='00000000-0000-4000-8000-000000910070'),1,'all rejected calls leave only the single successful new class');
select * from finish();
rollback;

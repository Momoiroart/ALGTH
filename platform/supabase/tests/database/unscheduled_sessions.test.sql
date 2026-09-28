begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Dedicated synthetic class taught by demo teacher A, with one scheduled 1997 session whose pay kind and
-- course levels the unscheduled session must copy. Everything rolls back.
insert into public.classes(id,org_id,name,teacher_id) values
 ('ca900000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Synthetic urgent class','00000000-0000-4000-8000-000000000002');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels) values
 ('5e900000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ca900000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','1997-06-02 03:00Z','1997-06-02 04:30Z','weekly','regular','{python-start}');
insert into public.class_members(org_id,class_id,student_id,joined_at) values
 ('11111111-1111-4111-8111-111111111111','ca900000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004','1997-06-01 00:00Z');

select has_column('public','sessions','unscheduled','sessions carry the unscheduled mark');
select has_column('public','sessions','created_by','sessions record who created them');

-- Teacher A creates and reports an urgent class.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.create_unscheduled_session('ca900000-0000-4000-8000-000000000001',now()+interval '1 hour',60)$$,'22023','Session has not started','future sessions cannot be created');
select throws_ok($$select public.create_unscheduled_session('ca900000-0000-4000-8000-000000000001','1997-06-09 03:00Z',10)$$,'22023','Invalid session','length must be 15 to 480 minutes');
select throws_ok($$select public.create_unscheduled_session('ca900000-0000-4000-8000-000000000001','1997-06-02 03:30Z',60)$$,'23P01',null,'a teacher still cannot be booked twice');
select lives_ok($$select public.create_unscheduled_session('ca900000-0000-4000-8000-000000000001','1997-06-09 03:00Z',60)$$,'teacher creates a past unscheduled session for their class');
reset role;
select is((select row(unscheduled,created_by,teacher_id,pay_kind,course_levels,kind,status)::text from public.sessions where class_id='ca900000-0000-4000-8000-000000000001' and starts_at='1997-06-09 03:00Z'),
 row(true,'00000000-0000-4000-8000-000000000002'::uuid,'00000000-0000-4000-8000-000000000002'::uuid,'regular','{python-start}'::text[],'weekly','scheduled')::text,
 'unscheduled session is marked and copies pay kind, levels and kind from the class schedule');
select ok(exists(select 1 from public.audit_log where entity='sessions' and action='insert' and entity_id=(select id::text from public.sessions where class_id='ca900000-0000-4000-8000-000000000001' and unscheduled)),'creation is audited');

set local role authenticated;
select lives_ok($$select public.save_teaching_log((select id from public.sessions where class_id='ca900000-0000-4000-8000-000000000001' and unscheduled),'{}','[{"student_id":"00000000-0000-4000-8000-000000000004","present":true}]',0,'Urgent make-up class',false,false)$$,'teacher reports the unscheduled session');
select lives_ok($$select public.submit_teaching_log((select id from public.teaching_logs where session_id=(select id from public.sessions where class_id='ca900000-0000-4000-8000-000000000001' and unscheduled)))$$,'teacher submits it');
select throws_ok($$select public.withdraw_unscheduled_session((select id from public.sessions where class_id='ca900000-0000-4000-8000-000000000001' and unscheduled))$$,'42501','Session has a submitted log','a submitted session cannot be withdrawn');
reset role;

-- Teacher B cannot add sessions to a class they have never taught, nor withdraw A's session.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
set local role authenticated;
select throws_ok($$select public.create_unscheduled_session('ca900000-0000-4000-8000-000000000001','1997-06-16 03:00Z',60)$$,'42501','Class access denied','another teacher cannot use the class');
select throws_ok($$select public.withdraw_unscheduled_session((select id from public.sessions where class_id='ca900000-0000-4000-8000-000000000001' and starts_at='1997-06-09 03:00Z'))$$,'42501','Session unavailable','another teacher cannot withdraw it');
select is((select count(*)::integer from public.sessions where class_id='ca900000-0000-4000-8000-000000000001'),0,'another teacher cannot even read the sessions');
reset role;

-- Parents and students cannot create sessions.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
set local role authenticated;
select throws_ok($$select public.create_unscheduled_session('ca900000-0000-4000-8000-000000000001','1997-06-16 03:00Z',60)$$,'42501','Teacher required','students cannot create sessions');
reset role;

-- The admin sees the flag, and approval and send-back work as for any report.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select ok((select public.teaching_log_evidence(l.id)->'flags' ? 'unscheduled-session' from public.teaching_logs l join public.sessions s on s.id=l.session_id where s.class_id='ca900000-0000-4000-8000-000000000001'),'evidence flags the unscheduled session for the admin');
select lives_ok($$select public.review_teaching_log((select l.id from public.teaching_logs l join public.sessions s on s.id=l.session_id where s.class_id='ca900000-0000-4000-8000-000000000001'),false,'Please add the lessons covered')$$,'admin can send it back');
reset role;
select is((select l.status from public.teaching_logs l join public.sessions s on s.id=l.session_id where s.class_id='ca900000-0000-4000-8000-000000000001'),'rejected','sent-back report returns to the teacher');

-- After a send-back the teacher may withdraw the session; it is cancelled, not deleted.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select lives_ok($$select public.withdraw_unscheduled_session((select id from public.sessions where class_id='ca900000-0000-4000-8000-000000000001' and unscheduled))$$,'teacher withdraws a sent-back unscheduled session');
select throws_ok($$select public.withdraw_unscheduled_session('5e900000-0000-4000-8000-000000000001')$$,'42501','Session unavailable','a scheduled session cannot be withdrawn by the teacher');
reset role;
select is((select status from public.sessions where class_id='ca900000-0000-4000-8000-000000000001' and unscheduled),'cancelled','withdrawn session stays as cancelled history');

-- Direct writes stay closed.
set local role authenticated;
select throws_ok($$insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at,unscheduled,created_by) values('11111111-1111-4111-8111-111111111111','ca900000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','1997-07-01 03:00Z','1997-07-01 04:00Z',true,'00000000-0000-4000-8000-000000000002')$$,'42501',null,'clients cannot insert sessions directly');
reset role;
select * from finish();
rollback;

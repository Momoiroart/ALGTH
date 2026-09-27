begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,course_levels) values
('5e990000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2026-07-02 03:30Z','2026-07-02 05:00Z','{python-start}'),
('5e990000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2026-07-03 03:30Z','2026-07-03 05:00Z','{python-start}'),
('5e990000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2026-07-04 03:30Z','2026-07-04 05:00Z','{python-start}');
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,pay_amount,payable) values
('7e990000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','5e990000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','approved',0,1,600,false),
('7e990000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','5e990000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000002','submitted',0,1,null,false),
('7e990000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','5e990000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002','draft',1,2,null,false);
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((public.my_pay_summary('2026-07-02')->>'confirmed')::numeric,0::numeric,'nonpayable approved amount excluded from confirmed pay');
select is((public.my_pay_summary('2026-07-02')->>'estimated')::numeric,0::numeric,'ineligible submitted amount excluded from estimates');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is(public.teaching_log_evidence('7e990000-0000-4000-8000-000000000003')->'matches','false'::jsonb,'guest-only log with no lessons/activity cannot match');
select ok(public.teaching_log_evidence('7e990000-0000-4000-8000-000000000003')->'flags' ? 'lessons-without-activity','missing lesson evidence disclosed');
select throws_ok($$select public.update_session('5e990000-0000-4000-8000-000000000003',null,null,null,'00000000-0000-4000-8000-000000000004')$$,'22023',null,'session edit rejects a student as teacher');
reset role;
-- Falsify over-restrictive fixes: correct activity must match; unrelated activity must not.
update public.teaching_logs set lessons='{find-the-platform}',present=1,total=1 where id='7e990000-0000-4000-8000-000000000003';
insert into public.attendance(org_id,log_id,student_id,present) values('11111111-1111-4111-8111-111111111111','7e990000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000004',true);
insert into public.activity_events(org_id,student_id,lesson_id,kind,created_at) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000004','f1100000-0000-4000-8000-000000000002','run','2026-07-04 04:00Z');
set local role authenticated;
select is(public.teaching_log_evidence('7e990000-0000-4000-8000-000000000003')->'matches','false'::jsonb,'activity on a different lesson does not verify claimed lesson');
reset role;
insert into public.activity_events(org_id,student_id,lesson_id,kind,created_at) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000004','f1100000-0000-4000-8000-000000000001','run','2026-07-04 04:00Z');
set local role authenticated;
select is(public.teaching_log_evidence('7e990000-0000-4000-8000-000000000003')->'matches','true'::jsonb,'present student activity on the claimed lesson can match');
select lives_ok($$select public.update_session('5e990000-0000-4000-8000-000000000003',null,null,null,'00000000-0000-4000-8000-000000000002')$$,'valid active teacher remains assignable');
reset role;
update public.teaching_logs set present=2,total=2 where id='7e990000-0000-4000-8000-000000000003';
set local role authenticated;
select ok(public.teaching_log_evidence('7e990000-0000-4000-8000-000000000003')->'flags' ? 'unverified-guests','guest attendance stays disclosed despite valid roster activity');
reset role;
update public.teaching_logs set payable=true,present=1 where id='7e990000-0000-4000-8000-000000000001';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((public.my_pay_summary('2026-07-02')->>'confirmed')::numeric,600::numeric,'eligible approved amount still counted');
reset role;
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_by,locked_at) values('11111111-1111-4111-8111-111111111111','2026-07-01','2026-07-15','2026-07-16','00000000-0000-4000-8000-000000000001',now());
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.save_teaching_log('5e990000-0000-4000-8000-000000000003','{}','[]',1,'',false,false)$$,'42501',null,'locked pay period rejects draft changes');
select throws_ok($$select public.submit_teaching_log('7e990000-0000-4000-8000-000000000003')$$,'42501',null,'locked pay period rejects draft submission');
reset role;
select * from finish();
rollback;

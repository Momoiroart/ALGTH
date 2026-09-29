begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- All fixtures, including changes to seeded accounts, roll back. Two different
-- enrollment dates expose whether a self-created claim can widen a former
-- teacher's historical roster access.
insert into public.classes(id,org_id,name,teacher_id) values
 ('ca910000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Synthetic former-teacher claim','00000000-0000-4000-8000-000000000003'),
 ('ca910000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','Synthetic current-teacher claim','00000000-0000-4000-8000-000000000002');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,course_levels) values
 ('5e910000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ca910000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2021-01-02 03:00Z','2021-01-02 04:00Z','{python-start}'),
 ('5e910000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','ca910000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000002','2021-01-03 03:00Z','2021-01-03 04:00Z','{python-start}');
insert into public.class_members(org_id,class_id,student_id,joined_at) values
 ('11111111-1111-4111-8111-111111111111','ca910000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004','2021-01-01'),
 ('11111111-1111-4111-8111-111111111111','ca910000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005','2021-02-01'),
 ('11111111-1111-4111-8111-111111111111','ca910000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000004','2021-01-01');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select ok(not public.get_teaching_context()->'class_members' @> '[{"class_id":"ca910000-0000-4000-8000-000000000001","student_id":"00000000-0000-4000-8000-000000000005"}]'::jsonb,'former teacher cannot see enrollment after their assigned session');
select throws_ok($$select public.create_unscheduled_session('ca910000-0000-4000-8000-000000000001','2021-02-09 03:00Z',60)$$,'42501','Class access denied','former teacher cannot self-assign a new session to recover a newer roster');
select ok(not public.get_teaching_context()->'class_members' @> '[{"class_id":"ca910000-0000-4000-8000-000000000001","student_id":"00000000-0000-4000-8000-000000000005"}]'::jsonb,'denied claim leaves the historical roster cutoff unchanged');
select lives_ok($$select public.save_teaching_log('5e910000-0000-4000-8000-000000000001','{}','[{"student_id":"00000000-0000-4000-8000-000000000004","present":true}]',0,'Historical report remains allowed',false,false)$$,'former teacher can still report an existing assigned historical session');
select throws_ok($$select public.save_teaching_log('5e910000-0000-4000-8000-000000000001','{}','[{"student_id":"00000000-0000-4000-8000-000000000005","present":true}]',0,'',false,false)$$,'22023','Attendance must list class members','newer enrollment remains ineligible for the historical report');
select lives_ok($$select public.create_unscheduled_session('ca910000-0000-4000-8000-000000000002','2021-02-10 03:00Z',90)$$,'current class teacher can create an urgent session');
select lives_ok($$select public.save_teaching_log((select id from public.sessions where class_id='ca910000-0000-4000-8000-000000000002' and unscheduled),'{}','[{"student_id":"00000000-0000-4000-8000-000000000004","present":true}]',0,'Urgent class',false,false)$$,'new urgent session follows normal attendance and report rules');
select lives_ok($$select public.submit_teaching_log((select l.id from public.teaching_logs l join public.sessions s on s.id=l.session_id where s.class_id='ca910000-0000-4000-8000-000000000002' and s.unscheduled))$$,'urgent report can be submitted');
select is((public.my_pay_summary('2021-02-10')->>'confirmed')::numeric,0::numeric,'submitted urgent report earns no confirmed pay');
select is((public.my_pay_summary('2021-02-10')->>'estimated')::numeric,600::numeric,'submitted estimate still uses the existing confirmed SalaryRevision rate');
reset role;
select is((select count(*)::integer from public.teaching_logs l join public.sessions s on s.id=l.session_id where s.class_id='ca910000-0000-4000-8000-000000000002' and l.payable),0,'submitted urgent report is not payable');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select public.review_teaching_log((select l.id from public.teaching_logs l join public.sessions s on s.id=l.session_id where s.class_id='ca910000-0000-4000-8000-000000000002' and s.unscheduled),true)$$,'admin approval captures the existing rate');
reset role;
select is((select pay_amount from public.teaching_logs l join public.sessions s on s.id=l.session_id where s.class_id='ca910000-0000-4000-8000-000000000002' and l.payable),600::numeric,'approved urgent class is payable at the audited rate');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((public.my_pay_summary('2021-02-10')->>'confirmed')::numeric,600::numeric,'approved urgent class contributes to confirmed pay');
select throws_ok($$select public.withdraw_unscheduled_session((select id from public.sessions where class_id='ca910000-0000-4000-8000-000000000002' and unscheduled))$$,'42501','Session has a submitted log','approved urgent session cannot be withdrawn');
reset role;

-- The cap includes cancelled claims: withdrawing must not replenish the budget.
-- Dedicated actor B is the current teacher of the first fixture class.
insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at,unscheduled,created_by,status,cancel_reason)
select '11111111-1111-4111-8111-111111111111','ca910000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003',
 '2021-03-01 03:00Z'::timestamptz+w*interval '1 day','2021-03-01 04:00Z'::timestamptz+w*interval '1 day',true,'00000000-0000-4000-8000-000000000003','cancelled','Synthetic cancelled claim'
from generate_series(1,20) w;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
set local role authenticated;
select throws_ok($$select public.create_unscheduled_session('ca910000-0000-4000-8000-000000000001','2021-04-09 03:00Z',60)$$,'22023','Too many unscheduled sessions today','20 claims in rolling 24 hours blocks another even when earlier claims were cancelled');
reset role;

select ok(not has_function_privilege('anon','public.create_unscheduled_session(uuid,timestamptz,integer,uuid)','EXECUTE'),'anonymous callers cannot execute urgent creation');
select ok(not has_function_privilege('anon','public.withdraw_unscheduled_session(uuid)','EXECUTE'),'anonymous callers cannot execute withdrawal');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
set local role authenticated;
select throws_ok($$select public.create_unscheduled_session('ca910000-0000-4000-8000-000000000002','2021-05-09 03:00Z',60)$$,'42501','Teacher required','parent cannot create an urgent session');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
set local role authenticated;
select throws_ok($$select public.create_unscheduled_session('ca910000-0000-4000-8000-000000000002','2021-05-09 03:00Z',60)$$,'42501','Teacher required','frozen teacher cannot create an urgent session');
select throws_ok($$select public.withdraw_unscheduled_session('5e910000-0000-4000-8000-000000000001')$$,'42501','Teacher required','frozen teacher cannot withdraw a session');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select throws_ok($$select public.create_unscheduled_session('ca910000-0000-4000-8000-000000000002','2021-05-09 03:00Z',60)$$,'42501','Class access denied','foreign school teacher cannot claim a local class');
select throws_ok($$select public.withdraw_unscheduled_session('5e910000-0000-4000-8000-000000000001')$$,'42501','Session unavailable','foreign school teacher cannot withdraw a local session');
reset role;

insert into public.pay_periods(org_id,start_date,end_date,payday,locked_by,locked_at)
values('11111111-1111-4111-8111-111111111111','1998-03-01','1998-03-15','1998-03-16','00000000-0000-4000-8000-000000000001',now());
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.create_unscheduled_session('ca910000-0000-4000-8000-000000000002','1998-03-09 03:00Z',60)$$,'42501','Pay period is locked','current teacher cannot add an urgent meeting to a locked pay period');
reset role;
update public.classes set status='archived' where id='ca910000-0000-4000-8000-000000000002';
set local role authenticated;
select throws_ok($$select public.create_unscheduled_session('ca910000-0000-4000-8000-000000000002','2021-05-09 03:00Z',60)$$,'42501','Class access denied','archived class cannot receive new urgent sessions');
reset role;
select * from finish();
rollback;

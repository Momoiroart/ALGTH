begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(11);

-- GPT admin step 3 (20261027130000_class_meeting_dates): an admin reads each class's first, last and next meeting.
-- Seed people: 1 admin A, 2 teacher A, 4 pupil A, 6 parent A, 7 frozen admin A, 8 admin B. Synthetic class MTD301 of
-- teacher A with four meetings: two past, one cancelled in the future, one in the future. Rolls back.
select ok(not has_function_privilege('anon','public.class_meeting_dates()','execute'),'anonymous callers cannot read meeting dates');
select ok((select prosecdef and proconfig=array['search_path=pg_catalog'] from pg_proc where oid='public.class_meeting_dates()'::regprocedure),
 'the read runs as definer with a fixed search path');

insert into public.classes(id,org_id,name,teacher_id,status,code) values
 ('ae000000-0000-4000-8000-000000000301','11111111-1111-4111-8111-111111111111','Test Class Meeting Dates',
  '00000000-0000-4000-8000-000000000002','active','mtd301'),
 ('ae000000-0000-4000-8000-000000000302','11111111-1111-4111-8111-111111111111','Test Class Only Cancelled',
  '00000000-0000-4000-8000-000000000002','active','mtd302');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status) values
 ('ad000000-0000-4000-8000-000000000301','11111111-1111-4111-8111-111111111111','ae000000-0000-4000-8000-000000000301','00000000-0000-4000-8000-000000000002',
  '2001-02-01 03:00Z','2001-02-01 04:00Z','scheduled'),
 ('ad000000-0000-4000-8000-000000000302','11111111-1111-4111-8111-111111111111','ae000000-0000-4000-8000-000000000301','00000000-0000-4000-8000-000000000002',
  '2001-02-08 03:00Z','2001-02-08 04:00Z','scheduled'),
 ('ad000000-0000-4000-8000-000000000303','11111111-1111-4111-8111-111111111111','ae000000-0000-4000-8000-000000000301','00000000-0000-4000-8000-000000000002',
  date_trunc('minute',now())+interval '1 day',date_trunc('minute',now())+interval '1 day 1 hour','cancelled'),
 ('ad000000-0000-4000-8000-000000000304','11111111-1111-4111-8111-111111111111','ae000000-0000-4000-8000-000000000301','00000000-0000-4000-8000-000000000002',
  date_trunc('minute',now())+interval '9 days',date_trunc('minute',now())+interval '9 days 1 hour','scheduled'),
 ('ad000000-0000-4000-8000-000000000305','11111111-1111-4111-8111-111111111111','ae000000-0000-4000-8000-000000000302','00000000-0000-4000-8000-000000000002',
  date_trunc('minute',now())+interval '2 days',date_trunc('minute',now())+interval '2 days 1 hour','cancelled');

-- A. Only an admin of the school.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select * from public.class_meeting_dates()$$,'42501','Admin required','a teacher is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}',true);
select throws_ok($$select * from public.class_meeting_dates()$$,'42501','Admin required','a parent is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
select throws_ok($$select * from public.class_meeting_dates()$$,'42501','Admin required','a pupil is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000007","role":"authenticated"}',true);
select throws_ok($$select * from public.class_meeting_dates()$$,'42501','Admin required','a frozen admin is refused');

-- B. Admin B sees nothing of school A.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}',true);
select is((select count(*)::integer from public.class_meeting_dates() where class_id in
 ('ae000000-0000-4000-8000-000000000301','ae000000-0000-4000-8000-000000000302')),0,'an admin of another school gets no class of this school');
reset role;

-- C. Admin A: first and last ignore the cancelled meeting; next is the next scheduled one.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select is((select first_at from public.class_meeting_dates() where class_id='ae000000-0000-4000-8000-000000000301'),
 '2001-02-01 03:00Z'::timestamptz,'the first meeting is the earliest scheduled one');
select is((select last_at from public.class_meeting_dates() where class_id='ae000000-0000-4000-8000-000000000301'),
 date_trunc('minute',now())+interval '9 days','the last meeting is the latest scheduled one');
select is((select next_at from public.class_meeting_dates() where class_id='ae000000-0000-4000-8000-000000000301'),
 date_trunc('minute',now())+interval '9 days','the next meeting skips the cancelled one');
select is((select count(*)::integer from public.class_meeting_dates() where class_id='ae000000-0000-4000-8000-000000000302'),0,
 'a class with only cancelled meetings has no row');
reset role;

select * from finish();
rollback;

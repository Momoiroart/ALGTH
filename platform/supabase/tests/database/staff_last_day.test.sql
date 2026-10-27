begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(21);

-- GPT Q-STEP1-1 (a) (20261027110000_staff_last_day, Owner 27 Oct, DATA_RULES 27): an admin sets a teacher's last day.
-- Seed people: 1 admin A, 2 teacher A, 3 other teacher A, 4 pupil A, 6 parent A, 7 frozen admin A, 8 admin B. Rolls back.
select ok(not has_function_privilege('anon','public.set_staff_last_day(uuid,date)','execute'),'anonymous callers cannot set a last day');
select ok((select prosecdef and proconfig=array['search_path=pg_catalog'] from pg_proc where oid='public.set_staff_last_day(uuid,date)'::regprocedure),
 'the setter runs as definer with a fixed search path');
select is((select data_type||'/'||is_nullable from information_schema.columns where table_schema='public' and table_name='profiles'
 and column_name='last_day'),'date/YES','profiles.last_day is an optional date');

-- A. Only an admin of the school.
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select throws_ok($$select public.set_staff_last_day('00000000-0000-4000-8000-000000000003','2026-10-20')$$,'42501','Admin required','a teacher is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}',true);
select throws_ok($$select public.set_staff_last_day('00000000-0000-4000-8000-000000000002','2026-10-20')$$,'42501','Admin required','a parent is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000007","role":"authenticated"}',true);
select throws_ok($$select public.set_staff_last_day('00000000-0000-4000-8000-000000000002','2026-10-20')$$,'42501','Admin required','a frozen admin is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}',true);
select throws_ok($$select public.set_staff_last_day('00000000-0000-4000-8000-000000000002','2026-10-20')$$,'22023','Invalid teacher',
 'an admin of another school is refused for this school''s teacher');

-- B. Teachers only: not yourself, not an admin, not a parent, not nobody.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select throws_ok($$select public.set_staff_last_day('00000000-0000-4000-8000-000000000001','2026-10-20')$$,'22023','Invalid teacher','an admin cannot set their own');
select throws_ok($$select public.set_staff_last_day('00000000-0000-4000-8000-000000000007','2026-10-20')$$,'22023','Invalid teacher','another admin is refused');
select throws_ok($$select public.set_staff_last_day('00000000-0000-4000-8000-000000000006','2026-10-20')$$,'22023','Invalid teacher','a parent is refused as the target');
select throws_ok($$select public.set_staff_last_day(null,'2026-10-20')$$,'22023','Invalid teacher','no teacher is refused');

-- C. Set, clear, set again; each call audited with the date only.
select lives_ok($$select public.set_staff_last_day('00000000-0000-4000-8000-000000000002','2026-10-20')$$,'the admin sets a teacher''s last day');
select is((select last_day from public.profiles where id='00000000-0000-4000-8000-000000000002'),'2026-10-20'::date,'the day is stored');
select is((select detail from public.audit_log where action='staff.last_day_set' and entity_id='00000000-0000-4000-8000-000000000002'
 order by id desc limit 1),'{"last_day":"2026-10-20"}'::jsonb,'the audit row holds the date only');
select lives_ok($$select public.set_staff_last_day('00000000-0000-4000-8000-000000000002',null)$$,'an empty day clears it');
select is((select last_day from public.profiles where id='00000000-0000-4000-8000-000000000002'),null::date,'the day is cleared');
select lives_ok($$select public.set_staff_last_day('00000000-0000-4000-8000-000000000002','2026-10-21')$$,'the admin sets it again');
select is((select count(*)::integer from public.audit_log where action='staff.last_day_set'
 and entity_id='00000000-0000-4000-8000-000000000002' and actor_id='00000000-0000-4000-8000-000000000001'),3,'one audit row per call, none when refused');

-- D. The teacher reads their own day; another teacher does not; nobody writes the column directly.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select is((select last_day from public.profiles where id='00000000-0000-4000-8000-000000000002'),'2026-10-21'::date,'the teacher sees their own last day');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
select is((select count(*)::integer from public.profiles where id='00000000-0000-4000-8000-000000000002'),0,'another teacher does not see it');
select throws_ok($$update public.profiles set last_day=null where id='00000000-0000-4000-8000-000000000003'$$,'42501',null,
 'a teacher cannot write the column directly');
reset role;

select * from finish();
rollback;

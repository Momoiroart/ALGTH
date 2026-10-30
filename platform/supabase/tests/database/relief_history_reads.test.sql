begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(12);

-- Relief, 30 Oct 2026: access gate for 20261024140000_history_reads and 20261024130000_history_undo (claude/history-h0c,
-- merged into preview1029 on the Owner's 10:5x approval). The behaviour of each read is covered by the static contract
-- tests in scripts/migration; this file proves on a live database that only an admin of the school at aal2 gets in.
-- Seed people: 1 admin A, 2 teacher A, 4 pupil A, 6 parent A, 7 frozen admin A. Nothing is written; rolls back.
select ok(not exists(select 1 from (values
  ('public.history_class_page(text,text,jsonb,integer)'),
  ('public.history_meeting_page(date,date,uuid,text,timestamptz,uuid,integer)'),
  ('public.history_meeting(uuid)'), ('public.history_note(uuid)'),
  ('public.history_person_page(text,jsonb,integer)'), ('public.history_person(uuid,timestamptz,uuid,integer)'),
  ('public.history_month_counts(date,date)'), ('public.undo_history_run(uuid)')) f(sig)
 where has_function_privilege('anon',f.sig,'execute')),'anonymous callers cannot run any history read or the undo');
select ok((select bool_and(prosecdef and proconfig=array['search_path=pg_catalog']) from pg_proc
 where oid in ('public.history_class_page(text,text,jsonb,integer)'::regprocedure,
  'public.history_meeting_page(date,date,uuid,text,timestamptz,uuid,integer)'::regprocedure,
  'public.history_meeting(uuid)'::regprocedure, 'public.history_note(uuid)'::regprocedure,
  'public.history_person_page(text,jsonb,integer)'::regprocedure,
  'public.history_person(uuid,timestamptz,uuid,integer)'::regprocedure,
  'public.history_month_counts(date,date)'::regprocedure, 'public.undo_history_run(uuid)'::regprocedure)),
 'every history read and the undo run as definer with a fixed search path');

-- A. Everyone but an admin of the school at aal2 is refused.
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}',true);
select throws_ok($$select public.history_class_page(null,null,null,10)$$,'42501','Admin access denied','a teacher is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated","aal":"aal2"}',true);
select throws_ok($$select public.history_month_counts('2026-01-01','2026-01-31')$$,'42501','Admin access denied','a parent is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal2"}',true);
select throws_ok($$select public.history_person_page(null,null,10)$$,'42501','Admin access denied','a pupil is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000007","role":"authenticated","aal":"aal2"}',true);
select throws_ok($$select public.history_class_page(null,null,null,10)$$,'42501','Admin access denied','a frozen admin is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}',true);
select throws_ok($$select public.history_class_page(null,null,null,10)$$,'42501','Admin access denied','an admin without two-step sign-in is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}',true);
select throws_ok($$select public.undo_history_run('00000000-0000-4000-8000-0000000000aa')$$,'42501',null,'a teacher cannot undo a history run');

-- B. Admin A at aal2 reads; an unknown run cannot be undone.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}',true);
select lives_ok($$select public.history_class_page(null,null,null,10)$$,'an admin at aal2 reads the class page');
select isnt(public.history_month_counts('2026-01-01','2026-01-31'),null,'an admin at aal2 reads the month counts');
select lives_ok($$select public.history_person_page(null,null,10)$$,'an admin at aal2 reads the person page');
select throws_ok($$select public.undo_history_run('00000000-0000-4000-8000-0000000000aa')$$,'42501','Run unavailable','an unknown run cannot be undone');
reset role;

select * from finish();
rollback;

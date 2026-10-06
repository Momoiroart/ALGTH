begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- Relief, 5 Oct 2026: 20261005174500_retire_imported_teaching_logs (GPT a1ca32e1; H0 decision 13, Owner 16:56 "unblock").
-- No writer may create an imported teaching log or change a legacy one; reads, deletes and every other log path stay.
-- Legacy rows: made here with the guard switched off for that one insert, standing in for rows that existed before
-- the migration (Relief's scratch run also checks two rows that were really inserted before it). All rolled back.
-- Two meetings with no log yet: a non-imported log needs one (check status='imported' or session_id is not null).
create temp table relief_s on commit drop as
 select (array_agg(id order by starts_at))[1] as s1,(array_agg(id order by starts_at))[2] as s2 from public.sessions s
 where org_id='11111111-1111-4111-8111-111111111111' and not exists(select 1 from public.teaching_logs l where l.session_id=s.id);
grant select on relief_s to service_role;
alter table public.teaching_logs disable trigger guard_retired_imported_log;
insert into public.teaching_logs(id,org_id,author_id,status,note) values
 ('e1310000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000002','imported','legacy A'),
 ('e1310000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000002','imported','legacy B');
update public.teaching_logs set session_id=(select s1 from relief_s) where id='e1310000-0000-4000-8000-000000000002';
alter table public.teaching_logs enable always trigger guard_retired_imported_log;

-- The guard's shape.
select is((select tgenabled from pg_trigger where tgrelid='public.teaching_logs'::regclass and tgname='guard_retired_imported_log'),'A'::"char",'the guard fires ALWAYS (replica sessions included)');
select ok((select tgtype & 1 = 1 and tgtype & 2 = 0 and tgtype & 4 = 4 and tgtype & 16 = 16 and tgtype & 8 = 0 from pg_trigger where tgrelid='public.teaching_logs'::regclass and tgname='guard_retired_imported_log'),'AFTER, FOR EACH ROW, on INSERT and UPDATE, not DELETE');
select ok(not (select prosecdef from pg_proc where oid='public.guard_retired_imported_log()'::regprocedure),'the guard function is security invoker');
select ok((select proconfig from pg_proc where oid='public.guard_retired_imported_log()'::regprocedure)@>array['search_path=pg_catalog'],'the guard pins search_path');
select ok(not exists(select 1 from (values('anon'),('authenticated'),('service_role')) r(n) where has_function_privilege(r.n,'public.guard_retired_imported_log()','execute')),'no API role may call the guard directly');
select ok(not exists(select 1 from pg_proc p,aclexplode(p.proacl) a where p.oid='public.guard_retired_imported_log()'::regprocedure and a.grantee=0),'PUBLIC holds no execute on the guard');

-- No new imported log, from any writer.
select throws_ok($$insert into public.teaching_logs(org_id,author_id,status) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000002','imported')$$,'55000','Imported teaching logs are retired','the owner cannot insert an imported log');
set local session_replication_role=replica;
select throws_ok($$insert into public.teaching_logs(org_id,author_id,status) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000002','imported')$$,'55000',null,'a replica session cannot insert one either');
select throws_ok($$update public.teaching_logs set note='replica edit' where id='e1310000-0000-4000-8000-000000000001'$$,'55000',null,'a replica session cannot update a legacy imported log');
set local session_replication_role=origin;
set local role service_role;
select throws_ok($$insert into public.teaching_logs(org_id,author_id,status) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000002','imported')$$,'55000',null,'service_role cannot insert an imported log');
select throws_ok($$update public.teaching_logs set status='approved',payable=true,pay_amount=500 where id='e1310000-0000-4000-8000-000000000002'$$,'55000',null,'service_role cannot convert a legacy log into approved pay');
reset role;

-- Legacy imported rows: no update of any kind, by the owner either.
select throws_ok($$update public.teaching_logs set status='approved' where id='e1310000-0000-4000-8000-000000000002'$$,'55000',null,'imported → approved is refused');
select throws_ok($$update public.teaching_logs set status='draft' where id='e1310000-0000-4000-8000-000000000002'$$,'55000',null,'imported → draft is refused');
select throws_ok($$update public.teaching_logs set note='edited' where id='e1310000-0000-4000-8000-000000000001'$$,'55000',null,'an in-place edit of a legacy log is refused');
select throws_ok($$update public.teaching_logs set updated_at=updated_at where id='e1310000-0000-4000-8000-000000000001'$$,'55000',null,'even a no-op update is refused');
select throws_ok($$update public.teaching_logs set note=note||'' where id in ('e1310000-0000-4000-8000-000000000001','e1310000-0000-4000-8000-000000000002')$$,'55000',null,'a multi-row update fails whole');
select is((select string_agg(note,',' order by note) from public.teaching_logs where id in ('e1310000-0000-4000-8000-000000000001','e1310000-0000-4000-8000-000000000002')),'legacy A,legacy B','and changes nothing');
select is((select count(*) from public.teaching_logs where status='imported' and id in ('e1310000-0000-4000-8000-000000000001','e1310000-0000-4000-8000-000000000002')),2::bigint,'legacy imported logs stay readable');

-- A statement mixing a normal log with an imported one fails whole.
select throws_ok($$insert into public.teaching_logs(org_id,session_id,author_id,status,note) values('11111111-1111-4111-8111-111111111111',(select s2 from relief_s),'00000000-0000-4000-8000-000000000002','draft','mix-ok'),('11111111-1111-4111-8111-111111111111',null,'00000000-0000-4000-8000-000000000003','imported','mix-bad')$$,'55000',null,'a mixed insert is refused');
select is((select count(*) from public.teaching_logs where note in ('mix-ok','mix-bad')),0::bigint,'and leaves no row behind');

-- Deletes stay (purge paths): a legacy row can be removed.
savepoint before_delete;
select lives_ok($$delete from public.teaching_logs where id='e1310000-0000-4000-8000-000000000002'$$,'a legacy imported log can still be deleted');
select is((select count(*) from public.teaching_logs where id='e1310000-0000-4000-8000-000000000002'),0::bigint,'and is gone');
rollback to savepoint before_delete;

-- Every other log path is unchanged: draft → submitted → approved/rejected and pay edits on approved rows.
select lives_ok($$insert into public.teaching_logs(id,org_id,session_id,author_id,status,note) values('e1310000-0000-4000-8000-000000000010','11111111-1111-4111-8111-111111111111',(select s2 from relief_s),'00000000-0000-4000-8000-000000000003','draft','normal')$$,'a draft log is created');
select lives_ok($$update public.teaching_logs set status='submitted',submitted_at=now() where id='e1310000-0000-4000-8000-000000000010'$$,'draft → submitted');
select lives_ok($$update public.teaching_logs set status='approved',payable=true,pay_amount=400,reviewed_at=now() where id='e1310000-0000-4000-8000-000000000010'$$,'submitted → approved with pay');
select lives_ok($$update public.teaching_logs set pay_amount=450 where id='e1310000-0000-4000-8000-000000000010'$$,'an approved log''s pay can be recalculated');
select throws_ok($$update public.teaching_logs set status='imported',payable=false where id='e1310000-0000-4000-8000-000000000010'$$,'55000',null,'a live log cannot be relabelled imported');
select is((select status||':'||pay_amount from public.teaching_logs where id='e1310000-0000-4000-8000-000000000010'),'approved:450.00','and keeps its approved pay');
select lives_ok($$update public.teaching_logs set status='rejected',payable=false,pay_amount=null,pay_detail=null,review_reason='x' where id='e1310000-0000-4000-8000-000000000010'$$,'approved → rejected still works');
select lives_ok($$delete from public.teaching_logs where id='e1310000-0000-4000-8000-000000000010'$$,'a normal log can be deleted');

-- The existing pay rule still treats imported history as not payable.
select ok(not exists(select 1 from public.teaching_logs where status='imported' and payable),'no imported log is payable');

select * from finish();
rollback;

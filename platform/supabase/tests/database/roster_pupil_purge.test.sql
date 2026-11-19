-- Ops-first migration, C5: purge_roster_pupil. Three cases need a transaction of their own, so they run first, in this
-- new session, each rolled back; each keeps its result in a psql variable (\gset) that the plan below asserts.
--   c56_domain (R15b lens N1): the first purge call of the session, made as service_role (like E7) after that role
--   created temporary DOMAINs named text (over varchar(1)), uuid and int8. pg_temp is searched before pg_catalog for
--   type names, even with search_path=pg_catalog. Before the fix, lock_account_roles cast p_user::text, which became
--   the first character of the id, so the purge went ahead holding the lock 'account-roles:0' and not the pupil's.
--   c56_rr (R15b lens N3): an undo in a REPEATABLE READ transaction. The isolation level is fixed at the first
--   statement of a transaction, so this cannot run inside the plan's transaction.
--   c56_ser (R15b recheck P3-2): the same undo in a SERIALIZABLE transaction, which also reads one snapshot, so a
--   check narrowed to REPEATABLE READ fails here.
--   c56_rr_g7 and c56_ser_g7 (Relief 05:01 P3-1), from the same two transactions: G7 refuses a roster_only pupil's
--   membership outside READ COMMITTED, where its mark lookup could miss a purge that committed after the snapshot.
-- Their pupil C8 (...0c08) is a synthetic roster_only pupil of school A with one ref, and no role, membership or
-- attendance (no role, so no trigger has taken the account lock before the purge does).
begin;
set local search_path=public,extensions,pg_catalog;
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,phone,banned_until,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000c08','authenticated','authenticated',
  'a0000000-0000-4000-8000-000000000c08@nologin.algorithmics.invalid','$2a$10$synthetic.hash.c08',null,null,now()+interval '100 years',now(),now());
insert into public.profiles(id,org_id,display_name,status) values
 ('00000000-0000-4000-8000-000000000c08','11111111-1111-4111-8111-111111111111','Test Pupil C8','roster_only');
insert into public.student_profiles(user_id,org_id) values ('00000000-0000-4000-8000-000000000c08','11111111-1111-4111-8111-111111111111');
insert into public.person_refs(org_id,source_ref,person_id) values
 ('11111111-1111-4111-8111-111111111111','reg:000000000000c081','00000000-0000-4000-8000-000000000c08');
-- Both helpers are made before the domains exist, so their own argument and result types are the real ones.
create function pg_temp.pre_call(p_user uuid,p_reason text,p_request text) returns text language plpgsql as $t$
begin
 perform public.purge_roster_pupil('00000000-0000-4000-8000-000000000001',p_user,p_reason,p_request);
 return 'ok';
exception when others then return sqlstate||' '||sqlerrm;
end $t$;
create function pg_temp.key_held(k text) returns boolean language sql stable as $t$
 select exists(select 1 from pg_locks l where l.locktype='advisory' and l.pid=pg_backend_pid() and l.granted and l.objsubid=1
  and ((l.classid::text::bigint<<32)|l.objid::text::bigint)=hashtextextended(k,0)) $t$;
select 1 where set_config('c56.key_before',pg_temp.key_held('account-roles:00000000-0000-4000-8000-000000000c08')::text,true) is null;
-- While the domains exist, the statements here name no type.
set local role service_role;
create domain pg_temp.text as pg_catalog.varchar(1);
create domain pg_temp.uuid as pg_catalog.varchar(1);
create domain pg_temp.int8 as pg_catalog.int4;
select 1 where set_config('c56.domain_call',pg_temp.pre_call('00000000-0000-4000-8000-000000000c08','Synthetic deletion request','DR-2026-002'),true) is null;
drop domain pg_temp.text;
drop domain pg_temp.uuid;
drop domain pg_temp.int8;
reset role;
select 'purge '||current_setting('c56.domain_call')||', refs left '||(select count(*) from public.person_refs where person_id='00000000-0000-4000-8000-000000000c08')
 ||', pupil key held '||current_setting('c56.key_before')||' -> '||pg_temp.key_held('account-roles:00000000-0000-4000-8000-000000000c08')
 ||', account-roles:0 held '||pg_temp.key_held('account-roles:0') as c56_domain \gset
rollback;

begin;
set transaction isolation level repeatable read;
set local search_path=public,extensions,pg_catalog;
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,phone,banned_until,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000c08','authenticated','authenticated',
  'a0000000-0000-4000-8000-000000000c08@nologin.algorithmics.invalid','$2a$10$synthetic.hash.c08',null,null,now()+interval '100 years',now(),now());
insert into public.profiles(id,org_id,display_name,status) values
 ('00000000-0000-4000-8000-000000000c08','11111111-1111-4111-8111-111111111111','Test Pupil C8','roster_only');
insert into public.student_profiles(user_id,org_id) values ('00000000-0000-4000-8000-000000000c08','11111111-1111-4111-8111-111111111111');
insert into public.person_refs(org_id,source_ref,person_id) values
 ('11111111-1111-4111-8111-111111111111','reg:000000000000c081','00000000-0000-4000-8000-000000000c08');
create function pg_temp.pre_call(p_user uuid,p_reason text,p_request text) returns text language plpgsql as $t$
begin
 perform public.purge_roster_pupil('00000000-0000-4000-8000-000000000001',p_user,p_reason,p_request);
 return 'ok';
exception when others then return sqlstate||' '||sqlerrm;
end $t$;
create function pg_temp.try_sql(p_sql text) returns text language plpgsql as $t$
begin
 execute p_sql;
 return 'ok';
exception when others then return sqlstate||' '||sqlerrm;
end $t$;
-- An undo of C8 (who has no membership and no attendance, so READ COMMITTED would purge them), an undo of an unknown
-- pupil (the roster check comes first), then a purge of C8 by request (the rule is undo's only).
set local role service_role;
select 1 where set_config('c56.rr_undo',pg_temp.pre_call('00000000-0000-4000-8000-000000000c08','undo',null),true) is null;
select 1 where set_config('c56.rr_unknown',pg_temp.pre_call('00000000-0000-4000-8000-000000000cfd','undo',null),true) is null;
reset role;
select 1 where set_config('c56.rr_left','refs '||(select count(*) from public.person_refs where person_id='00000000-0000-4000-8000-000000000c08')
 ||', audit+'||(select count(*) from public.audit_log where entity_id='00000000-0000-4000-8000-000000000c08'),true) is null;
-- G7 in REPEATABLE READ (Relief 05:01 P3-1): a membership for roster_only C8 (not purged) is refused, one for active
-- pupil 5 is not. Owner-level code, as the rule holds for every writer.
select 1 where set_config('c56.rr_g7_roster',pg_temp.try_sql('insert into public.class_members(org_id,class_id,student_id) values '||
 '(''11111111-1111-4111-8111-111111111111'',''c1000000-0000-4000-8000-000000000001'',''00000000-0000-4000-8000-000000000c08'')'),true) is null;
select 1 where set_config('c56.rr_g7_active',pg_temp.try_sql('insert into public.class_members(org_id,class_id,student_id) values '||
 '(''11111111-1111-4111-8111-111111111111'',''c1000000-0000-4000-8000-000000000001'',''00000000-0000-4000-8000-000000000005'')'),true) is null;
set local role service_role;
select 1 where set_config('c56.rr_request',pg_temp.pre_call('00000000-0000-4000-8000-000000000c08','request','DR-2026-002'),true) is null;
reset role;
select 1 where set_config('c56.rr_g7_purged',pg_temp.try_sql('insert into public.class_members(org_id,class_id,student_id) values '||
 '(''11111111-1111-4111-8111-111111111111'',''c1000000-0000-4000-8000-000000000001'',''00000000-0000-4000-8000-000000000c08'')'),true) is null;
select current_setting('transaction_isolation')||': undo '||current_setting('c56.rr_undo')||' ('||current_setting('c56.rr_left')||')'
 ||' | unknown pupil, undo '||current_setting('c56.rr_unknown')
 ||' | request '||current_setting('c56.rr_request')||' (refs '||(select count(*) from public.person_refs where person_id='00000000-0000-4000-8000-000000000c08')||')'
 as c56_rr \gset
select current_setting('transaction_isolation')||': roster pupil '||current_setting('c56.rr_g7_roster')||' | active pupil '||current_setting('c56.rr_g7_active')
 ||' | purged pupil '||current_setting('c56.rr_g7_purged')||' (C8 memberships '
 ||(select count(*) from public.class_members where student_id='00000000-0000-4000-8000-000000000c08')||')' as c56_rr_g7 \gset
rollback;

-- The same three calls in a SERIALIZABLE transaction (R15b recheck P3-2).
begin;
set transaction isolation level serializable;
set local search_path=public,extensions,pg_catalog;
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,phone,banned_until,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000c08','authenticated','authenticated',
  'a0000000-0000-4000-8000-000000000c08@nologin.algorithmics.invalid','$2a$10$synthetic.hash.c08',null,null,now()+interval '100 years',now(),now());
insert into public.profiles(id,org_id,display_name,status) values
 ('00000000-0000-4000-8000-000000000c08','11111111-1111-4111-8111-111111111111','Test Pupil C8','roster_only');
insert into public.student_profiles(user_id,org_id) values ('00000000-0000-4000-8000-000000000c08','11111111-1111-4111-8111-111111111111');
insert into public.person_refs(org_id,source_ref,person_id) values
 ('11111111-1111-4111-8111-111111111111','reg:000000000000c081','00000000-0000-4000-8000-000000000c08');
create function pg_temp.pre_call(p_user uuid,p_reason text,p_request text) returns text language plpgsql as $t$
begin
 perform public.purge_roster_pupil('00000000-0000-4000-8000-000000000001',p_user,p_reason,p_request);
 return 'ok';
exception when others then return sqlstate||' '||sqlerrm;
end $t$;
create function pg_temp.try_sql(p_sql text) returns text language plpgsql as $t$
begin
 execute p_sql;
 return 'ok';
exception when others then return sqlstate||' '||sqlerrm;
end $t$;
set local role service_role;
select 1 where set_config('c56.ser_undo',pg_temp.pre_call('00000000-0000-4000-8000-000000000c08','undo',null),true) is null;
select 1 where set_config('c56.ser_unknown',pg_temp.pre_call('00000000-0000-4000-8000-000000000cfd','undo',null),true) is null;
reset role;
select 1 where set_config('c56.ser_left','refs '||(select count(*) from public.person_refs where person_id='00000000-0000-4000-8000-000000000c08')
 ||', audit+'||(select count(*) from public.audit_log where entity_id='00000000-0000-4000-8000-000000000c08'),true) is null;
select 1 where set_config('c56.ser_g7_roster',pg_temp.try_sql('insert into public.class_members(org_id,class_id,student_id) values '||
 '(''11111111-1111-4111-8111-111111111111'',''c1000000-0000-4000-8000-000000000001'',''00000000-0000-4000-8000-000000000c08'')'),true) is null;
select 1 where set_config('c56.ser_g7_active',pg_temp.try_sql('insert into public.class_members(org_id,class_id,student_id) values '||
 '(''11111111-1111-4111-8111-111111111111'',''c1000000-0000-4000-8000-000000000001'',''00000000-0000-4000-8000-000000000005'')'),true) is null;
set local role service_role;
select 1 where set_config('c56.ser_request',pg_temp.pre_call('00000000-0000-4000-8000-000000000c08','request','DR-2026-002'),true) is null;
reset role;
select 1 where set_config('c56.ser_g7_purged',pg_temp.try_sql('insert into public.class_members(org_id,class_id,student_id) values '||
 '(''11111111-1111-4111-8111-111111111111'',''c1000000-0000-4000-8000-000000000001'',''00000000-0000-4000-8000-000000000c08'')'),true) is null;
select current_setting('transaction_isolation')||': undo '||current_setting('c56.ser_undo')||' ('||current_setting('c56.ser_left')||')'
 ||' | unknown pupil, undo '||current_setting('c56.ser_unknown')
 ||' | request '||current_setting('c56.ser_request')||' (refs '||(select count(*) from public.person_refs where person_id='00000000-0000-4000-8000-000000000c08')||')'
 as c56_ser \gset
select current_setting('transaction_isolation')||': roster pupil '||current_setting('c56.ser_g7_roster')||' | active pupil '||current_setting('c56.ser_g7_active')
 ||' | purged pupil '||current_setting('c56.ser_g7_purged')||' (C8 memberships '
 ||(select count(*) from public.class_members where student_id='00000000-0000-4000-8000-000000000c08')||')' as c56_ser_g7 \gset
rollback;
-- The purge's PL/pgSQL statements were planned above; forget those plans, so the temp-table cases below (R15b #1)
-- plan them afresh, as the first calls of a new session would.
discard plans;

begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(77);
-- W1 (20261004101500): operational_course_teachers(org_id,teacher_id) -> profiles is a staff column (Claude 776aaa0,
-- K19). One base row, a synthetic course with demo teacher A on its list, gives the per-column refusal case a row to
-- point at the pupil. It rolls back with the plan.
insert into public.operational_courses(id,org_id,name,kind,restrict_teachers) values
 ('c0000c56-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','C5 purge fixture course','custom',true);
insert into public.operational_course_teachers(org_id,course_id,teacher_id) values
 ('11111111-1111-4111-8111-111111111111','c0000c56-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002');

-- purge_roster_pupil (contract K19 in docs/MIGRATION_PLAN.md section 6, as amended by Claude
-- on 29 Sep 20:37; DATA_RULES rules 25 and 31; K21 for errors). Written from the contract, not from the migration.
-- K19: roster_only student only; deletes the pupil's refs, the teacher notes ABOUT the pupil and any learning rows
-- (these are NO ACTION, so E7's Auth delete would fail otherwise); teaching logs keep their present/total counts; one
-- audit row with IDs and counts; E7 then deletes the Auth user, which cascades memberships, attendance, guardian
-- links and parent invitations. Service functions run as service_role only with p_actor re-checked as an active admin
-- of the school (K14 pattern), so a refused actor is asserted as 42501. The first cases below accept the plausible
-- refusal codes for a refused target or reason (42501, 22023, P0002, 55000; 22001/22004/23514 for the reason), as
-- the plan's K19 fixes none; FOUNDATION-CONTRACT K19 then fixes every message and the order of the checks, and the
-- refusal-order cases assert those exactly (R15b #5).
-- Behaviours E7 is built against come from platform/docs/FOUNDATION-CONTRACT.md K19 and are asserted exactly: a
-- staff reference to the pupil stops the purge with 55000 before anything changes; a repeat call with nothing left
-- returns already_purged true with zero counts and writes no audit row (a repeat that finds new rows deletes them and
-- writes one audit row marked repeat); p_request is a deletion-request number DR-YYYY-NNN, or NULL only with reason
-- 'undo' (R15b #2), and a DR number never comes with reason 'undo' (R15b lens N2); an undo refuses a pupil who has a
-- class membership or an attendance row (R15b #3), and runs only in READ COMMITTED (R15b lens N3).
-- The reason bounds (1-500) come from MIGRATION_CORE_DESIGN r2 section 3.6.
-- Seed people: 1 admin A (+teacher), 2 teacher of class A, 3 teacher of other class, 4 and 5 active pupils,
-- 6 parent A, 7 frozen admin, 8 admin B, 9 pupil B. Synthetic fixtures use ...0c0x ids: C1 the pupil to purge,
-- C2 another roster_only pupil of school A, C3 a roster_only pupil of school B, C4-C6 roster_only pupils of school A
-- for the undo cases, C7 a frozen pupil of school A, C9 a roster_only pupil of school A with one ref and no membership
-- or attendance for the collation cases (C8 is only in the three transactions above). Everything rolls back.

-- p_request: a deletion-request number in the one format FOUNDATION-CONTRACT K19 fixes (R15b #2).
create function pg_temp.req() returns text language sql immutable as $t$ select 'DR-2026-001'::text $t$;
-- One call with every argument given, as 'ok' or '<SQLSTATE> <message>' (K21 fixes both). Its argument types are
-- fixed here, before any case below makes a temporary table that shadows a type name.
create function pg_temp.call(p_actor uuid,p_user uuid,p_reason text,p_request text) returns text language plpgsql as $t$
begin
 perform public.purge_roster_pupil(p_actor,p_user,p_reason,p_request);
 return 'ok';
exception when others then return sqlstate||' '||sqlerrm;
end $t$;
-- Calls the purge by argument name; returns its result as a jsonb array of rows (any return shape), or
-- 'error <SQLSTATE>', so a broken call fails one assertion instead of aborting the file.
create function pg_temp.purge(p_actor text,p_user text,p_reason text) returns text language plpgsql as $t$
declare v jsonb;
begin
 execute format('select coalesce(jsonb_agg(to_jsonb(r)),''[]''::jsonb) from public.purge_roster_pupil(p_actor=>%L,p_user=>%L,p_reason=>%L,p_request=>%L) r',
  p_actor,p_user,p_reason,pg_temp.req()) into v;
 return v::text;
exception when others then return 'error '||sqlstate;
end $t$;
-- The full error text of a refused call (message, detail and hint), for the K21 no-values check.
create function pg_temp.purge_error_text(p_actor text,p_user text,p_reason text) returns text language plpgsql as $t$
declare m text; d text; h text;
begin
 execute format('select 1 from public.purge_roster_pupil(p_actor=>%L,p_user=>%L,p_reason=>%L,p_request=>%L) r',p_actor,p_user,p_reason,pg_temp.req());
 return '<no error>';
exception when others then get stacked diagnostics m=message_text,d=pg_exception_detail,h=pg_exception_hint;
 return concat_ws(' | ',m,d,h);
end $t$;
create function pg_temp.reason() returns text language sql immutable as $t$
 select rpad('Synthetic deletion request for Test Pupil C1, marker qzreasonq ',500,'x') $t$;
-- The pupil's own rows that K19 deletes: refs, notes about the pupil, and the nine learning tables.
create function pg_temp.purged_rows(p uuid) returns text language plpgsql as $t$
declare t text; n bigint; o text[]:='{}';
begin
 foreach t in array array['person_refs','teacher_notes','lesson_progress','predictions','code_snapshots','notebook_entries',
  'activity_events','xp_ledger','inventory','world_placements','student_achievements'] loop
  execute format('select count(*) from public.%I where %I=$1',t,case when t='person_refs' then 'person_id' else 'student_id' end) into n using p;
  o:=o||(t||'='||n);
 end loop;
 return array_to_string(o,',');
end $t$;
-- The pupil's rows that E7's Auth delete removes by cascade.
create function pg_temp.cascade_rows(p uuid) returns text language plpgsql as $t$
declare t text; n bigint; o text[]:='{}';
begin
 o:=o||('profile='||coalesce((select status from public.profiles where id=p),'none'));
 foreach t in array array['student_profiles','user_roles','class_members','attendance','homework_scores','guardian_links','parent_invites'] loop
  execute format('select count(*) from public.%I where %I=$1',t,case t when 'student_profiles' then 'user_id' when 'user_roles' then 'user_id' else 'student_id' end) into n using p;
  o:=o||(t||'='||n);
 end loop;
 return array_to_string(o,',');
end $t$;
-- A fingerprint of everyone else's rows in every table K19 or E7 can reach, plus sessions, logs and classes.
create function pg_temp.others(p uuid) returns text language plpgsql as $t$
declare r record; h text; o text[]:='{}';
begin
 for r in select * from (values ('person_refs','person_id'),('teacher_notes','student_id'),('lesson_progress','student_id'),('predictions','student_id'),
  ('code_snapshots','student_id'),('notebook_entries','student_id'),('activity_events','student_id'),('xp_ledger','student_id'),('inventory','student_id'),
  ('world_placements','student_id'),('student_achievements','student_id'),('class_members','student_id'),('attendance','student_id'),
  ('homework_scores','student_id'),('guardian_links','student_id'),('parent_invites','student_id'),('profiles','id'),('student_profiles','user_id'),('user_roles','user_id'),
  ('sessions',null),('teaching_logs',null),('classes',null)) v(tbl,col) loop
  execute format('select md5(coalesce(string_agg(x::text,''|'' order by x::text),'''')) from (select to_jsonb(r) x from public.%I r %s) s',
   r.tbl,case when r.col is null then '' else format('where r.%I is distinct from $1',r.col) end) into h using p;
  o:=o||(r.tbl||':'||left(h,10));
 end loop;
 return array_to_string(o,' ');
end $t$;
-- Numbers in a result that are not zero (the request number, if numeric, is ignored).
create function pg_temp.nonzero_numbers(v jsonb) returns integer language sql as $t$
 select count(*)::integer from jsonb_path_query(v,'strict $.**') x where jsonb_typeof(x)='number' and x<>'0'::jsonb and x::text<>pg_temp.req() $t$;
-- A call's result in one line: its already_purged and total fields (FOUNDATION-CONTRACT K19) and how many numbers
-- in it are not zero; a refused call stays 'error <SQLSTATE>'.
create function pg_temp.summary(v text) returns text language sql as $t$
 select case when v like 'error %' then v else
  'already_purged='||coalesce(jsonb_path_query_first(v::jsonb,'$.**.already_purged')::text,'<none>')||
  ' total='||coalesce(jsonb_path_query_first(v::jsonb,'$.**.total')::text,'<none>')||' nonzero='||pg_temp.nonzero_numbers(v::jsonb) end $t$;
-- Every table whose rows E7's Auth delete removes: auth.users and everything that cascades from it, at any depth.
create function pg_temp.e7_closure() returns setof regclass language sql stable as $t$
 with recursive closure(rel) as (
  select 'auth.users'::regclass
  union
  select c.conrelid::regclass from closure t join pg_constraint c on c.contype='f' and c.confrelid=t.rel and c.confdeltype='c')
 select rel from closure $t$;
-- Every FK on profiles that does not cascade (the staff columns of pin 2), with what the staff-refusal cases need:
-- the column list to set and the pupil's profile columns it references.
create function pg_temp.profile_blockers() returns table(tbl text, label text, setcols text, refcols text, has_org boolean)
language sql stable as $t$
 select c.conrelid::regclass::text,
  c.conrelid::regclass::text||'('||(select string_agg(a.attname,',' order by k.i) from unnest(c.conkey) with ordinality k(n,i)
   join pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.n)||')',
  (select string_agg(format('%I',a.attname),',' order by k.i) from unnest(c.conkey) with ordinality k(n,i)
   join pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.n),
  (select string_agg(format('p.%I',a.attname),',' order by k.i) from unnest(c.confkey) with ordinality k(n,i)
   join pg_attribute a on a.attrelid=c.confrelid and a.attnum=k.n),
  exists(select 1 from pg_attribute a where a.attrelid=c.conrelid and a.attname='org_id' and not a.attisdropped)
 from pg_constraint c where c.contype='f' and c.confrelid='public.profiles'::regclass and c.confdeltype<>'c' $t$;
-- One case per staff FK: inside a block that is always rolled back, point one row of that table at C1 with triggers
-- off (history_private.people, which is empty and final, gets an inserted row instead: see the case below), like the guardian-link fixture (G1/G3 keep a roster_only pupil out of every staff column, so no server path
-- can do this), then call the purge as E7 does. The row is one whose staff column is already set (so CHECKs tied to
-- it hold, such as a declined class's), in the pupil's school when there is one. Each case reports the call's
-- result, whether any of C1's rows were deleted and how many audit rows it wrote.
create function pg_temp.staff_refusals() returns text language plpgsql as $t$
declare r record; n integer; res text; v_rows text; v_audit bigint; o text[]:='{}';
 v_before text := pg_temp.purged_rows('00000000-0000-4000-8000-000000000c01');
 v_mark bigint := (select coalesce(max(id),0) from public.audit_log);
begin
 for r in select * from pg_temp.profile_blockers() b order by b.label collate "C" loop
  res:='<not run>'; v_rows:=''; v_audit:=0;
  begin
   if r.label='history_private.people(org_id,profile_id)' then
    -- The history store (H0a 18f40626 / import run metadata 045b9bb0, Relief 6 Oct): the table starts empty and is final (its UPDATE refusal is
    -- ENABLE ALWAYS, so replica mode does not help), so this case inserts its fixture: a history run of the pupil's
    -- school and one history person linked to the pupil's profile (a linked person has no display name).
    insert into import_private.migration_runs(id,org_id,created_by,plan_sha256,ref_key_fingerprint,files,go_live,run_window,kind,
     history_from,history_to,as_of,parser_version,mapping_version)
    values('e2c56000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001',
     repeat('5',64),'00000000000000c5','[{"role":"decisions","sha256":"5555555555555555555555555555555555555555555555555555555555555555"}]',
     null,'history','history','2026-04-05','2026-10-04','2026-10-05 00:00+07','synthetic-1','synthetic-1');
    insert into history_private.people(org_id,run_id,profile_id)
    values('11111111-1111-4111-8111-111111111111','e2c56000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c01');
    get diagnostics n = row_count;
   else
   execute 'set local session_replication_role = replica';
   execute format('update %s t set (%s)=(select %s from public.profiles p where p.id=$1) where t.ctid=(select x.ctid from %s x order by (%s) is not null desc%s limit 1)',
    r.tbl,r.setcols,r.refcols,r.tbl,r.setcols,case when r.has_org then ', x.org_id is distinct from $2' else '' end)
    using '00000000-0000-4000-8000-000000000c01'::uuid,'11111111-1111-4111-8111-111111111111'::uuid;
   get diagnostics n = row_count;
   execute 'set local session_replication_role = origin';
   end if;
   if n=0 then res:='no row to point at the pupil';
   else
    execute 'set local role service_role';
    res:=pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c01',pg_temp.reason());
    execute 'reset role';
    v_rows:=case when pg_temp.purged_rows('00000000-0000-4000-8000-000000000c01')=v_before then 'nothing deleted' else 'rows deleted' end;
    v_audit:=(select count(*) from public.audit_log where id>v_mark);
   end if;
   raise exception 'case done' using errcode='ZC561';
  exception when others then
   if sqlstate<>'ZC561' then res:='fixture error '||sqlstate; end if;
  end;
  o:=o||(r.label||'='||res||'|'||v_rows||'|audit+'||v_audit);
 end loop;
 return array_to_string(o,',');
end $t$;
-- R15b #1: a caller's temporary tables named like a catalog table or a type. pg_temp is searched before pg_catalog
-- for relation and type names, even inside a function with search_path=pg_catalog, so the purge has to write
-- pg_catalog.<name> itself. Each case runs in a block that is always rolled back: with triggers off, make C1 the
-- author of note C21 (a staff reference, like the staff-refusal cases); then, as service_role (like Relief's proof),
-- make the temp tables, call the purge as E7 does, drop them again, and report the result, whether any of C1's rows
-- were deleted and how many audit rows were written. Statements that run while the temp tables exist name no type
-- and no catalog table without pg_catalog. Case 3 reaches the staff check too: the helpers the purge calls
-- (ops_admin_org, lock_account_roles) name no type without pg_catalog either (R15b lens N1; temp DOMAINs are c56_domain).
create function pg_temp.shadow_cases() returns text language plpgsql as $t$
declare r record; t text; res text; v_rows text; v_audit bigint; o text[]:='{}';
 v_admin uuid := '00000000-0000-4000-8000-000000000001'; v_req text := pg_temp.req();
 v_c1 uuid := '00000000-0000-4000-8000-000000000c01';
 v_before text := pg_temp.purged_rows('00000000-0000-4000-8000-000000000c01');
 v_mark bigint := (select coalesce(max(id),0) from public.audit_log);
begin
 for r in select * from (values
   (1,'an empty pg_constraint, staff reference',array['pg_constraint'],
    array['create temp table pg_constraint as select conname,contype,conrelid,confrelid,confdeltype,conkey,confkey from pg_catalog.pg_constraint where false']),
   (2,'a pg_attribute that calls teacher_notes.author_id "id", staff reference',array['pg_attribute'],
    array['create temp table pg_attribute as select attrelid,attnum,case when attrelid=''public.teacher_notes''::pg_catalog.regclass and attname=''author_id'' '||
     'then ''id''::pg_catalog.name else attname end as attname from pg_catalog.pg_attribute']),
   (3,'tables named jsonb, text, uuid, regclass and record, staff reference',array['jsonb','text','uuid','regclass','record'],
    array['create temp table jsonb(x int)','create temp table text(x int)','create temp table uuid(x int)','create temp table regclass(x int)','create temp table record(x int)'])
  ) v(n,label,names,ddl) order by n loop
  res:='<not run>'; v_rows:=''; v_audit:=0;
  begin
   execute 'set local session_replication_role = replica';
   update public.teacher_notes set author_id=v_c1 where id='ae000000-0000-4000-8000-000000000c21';
   execute 'set local session_replication_role = origin';
   execute 'set local role service_role';
   foreach t in array r.ddl loop execute t; end loop;
   res:=pg_temp.call(v_admin,v_c1,'Synthetic deletion request',v_req);
   foreach t in array r.names loop execute format('drop table pg_temp.%I',t); end loop;
   execute 'reset role';
   v_rows:=case when pg_temp.purged_rows(v_c1)=v_before then 'nothing deleted' else 'rows deleted' end;
   v_audit:=(select count(*) from public.audit_log where id>v_mark);
   raise exception 'case done' using errcode='ZC561';
  exception when others then
   if sqlstate<>'ZC561' then res:='fixture error '||sqlstate||' '||sqlerrm; end if;
  end;
  o:=o||(r.n||' '||r.label||': '||res||'|'||v_rows||'|audit+'||v_audit);
 end loop;
 return array_to_string(o,' ; ');
end $t$;
-- R15b recheck P3-1: the caller's collation. A PL/pgSQL function takes the collation of the call for its text
-- arguments and text variables, and a service_role session may create a nondeterministic ICU collation in pg_temp.
-- Each case runs in a block that is always rolled back: as service_role, create the collation, call the purge directly
-- with the reason in it (as a direct SQL session would), then report the result, whether any of the pupil's rows were
-- deleted and the reason of each audit row written ('none' if none). C9 is a roster pupil with no membership and no
-- attendance, so any undo that passes the argument check purges C9; C7 is frozen.
create function pg_temp.collation_cases(p_cases integer[]) returns text language plpgsql as $t$
declare r record; res text; v_rows text; v_audit text; v_before text; o text[]:='{}';
 v_mark bigint := (select coalesce(max(id),0) from public.audit_log);
begin
 for r in select * from (values
   (1,'''UNDO'', case-insensitive, no request','00000000-0000-4000-8000-000000000c09',$c$'UNDO'$c$,null::text,'c56_ci',
    $c$create collation pg_temp.c56_ci (provider = icu, locale = 'und-u-ks-level2', deterministic = false)$c$),
   (2,'''undo''+zero-width space, und nondeterministic, no request','00000000-0000-4000-8000-000000000c09',$c$E'undo\u200b'$c$,null,'c56_und',
    $c$create collation pg_temp.c56_und (provider = icu, locale = 'und', deterministic = false)$c$),
   (3,'''undo''+soft hyphen, und nondeterministic, no request','00000000-0000-4000-8000-000000000c09',$c$E'undo\u00ad'$c$,null,'c56_und',
    $c$create collation pg_temp.c56_und (provider = icu, locale = 'und', deterministic = false)$c$),
   (4,'''REQUEST'', case-insensitive, DR number','00000000-0000-4000-8000-000000000c09',$c$'REQUEST'$c$,'DR-2026-004','c56_ci',
    $c$create collation pg_temp.c56_ci (provider = icu, locale = 'und-u-ks-level2', deterministic = false)$c$),
   (5,'''undo'', case-insensitive, no request (control)','00000000-0000-4000-8000-000000000c09',$c$'undo'$c$,null,'c56_ci',
    $c$create collation pg_temp.c56_ci (provider = icu, locale = 'und-u-ks-level2', deterministic = false)$c$),
   -- Relief 05:01 P3-3: the check that refuses a DR number with the reason 'undo' compares in "C" as well, so 'UNDO'
   -- with a DR number is a purge by request (audited 'other'), not refused as if it were 'undo'.
   (7,'''UNDO'', case-insensitive, DR number','00000000-0000-4000-8000-000000000c09',$c$'UNDO'$c$,'DR-2026-005','c56_ci',
    $c$create collation pg_temp.c56_ci (provider = icu, locale = 'und-u-ks-level2', deterministic = false)$c$),
   -- ICU rules that make every letter equal at the primary level and read ro, st, er_, on and ly as one letter each,
   -- so that 'frozen' (f,ro,z,e,n) equals 'roster_only' (ro,st,er_,on,ly).
   (6,'frozen pupil, ''undo'' where frozen equals roster_only, no request','00000000-0000-4000-8000-000000000c07',$c$'undo'$c$,null,'c56_merge',
    $c$create collation pg_temp.c56_merge (provider = icu, locale = 'und-u-ks-level1', deterministic = false,
     rules = $r$&a=b=c=d=e=f=g=h=i=j=k=l=m=n=o=p=q=r=s=t=u=v=w=x=y=z=ro=st='er_'=on=ly$r$)$c$)
  ) v(n,label,pupil,reason,req,coll,ddl) where v.n=any(p_cases) order by n loop
  res:='<not run>'; v_rows:=''; v_audit:=''; v_before:=pg_temp.purged_rows(r.pupil::uuid);
  begin
   execute 'set local role service_role';
   execute r.ddl;
   begin
    execute format('select public.purge_roster_pupil($1,$2,%s collate pg_temp.%I,$3)',r.reason,r.coll)
     using '00000000-0000-4000-8000-000000000001'::uuid,r.pupil::uuid,r.req;
    res:='ok';
   exception when others then res:=sqlstate||' '||sqlerrm;
   end;
   execute 'reset role';
   v_rows:=case when pg_temp.purged_rows(r.pupil::uuid)=v_before then 'nothing deleted' else 'rows deleted' end;
   v_audit:=coalesce((select string_agg(coalesce(a.detail->>'reason','<no reason>'),',' order by a.id) from public.audit_log a where a.id>v_mark),'none');
   raise exception 'case done' using errcode='ZC561';
  exception when others then
   if sqlstate<>'ZC561' then res:='fixture error '||sqlstate||' '||sqlerrm; end if;
  end;
  o:=o||(r.n||' '||r.label||': '||res||'|'||v_rows||'|audit reason '||v_audit);
 end loop;
 return array_to_string(o,' ; ');
end $t$;
-- One statement, as 'ok' or '<SQLSTATE> <message>'.
create function pg_temp.try_sql(p_sql text) returns text language plpgsql as $t$
begin
 execute p_sql;
 return 'ok';
exception when others then return sqlstate||' '||sqlerrm;
end $t$;
-- E7's undo call (reason 'undo', no request number): its result, or 'error <SQLSTATE>'.
create function pg_temp.undo_call(p_user uuid) returns text language plpgsql as $t$
begin
 return public.purge_roster_pupil('00000000-0000-4000-8000-000000000001',p_user,'undo',null)::text;
exception when others then return 'error '||sqlstate;
end $t$;
-- Relief 05:01 P3-1: G7 keeps a purged pupil out of class rosters until E7's Auth delete. C1 is purged by request and
-- still has its two memberships (E7's cascade removes them). Each case runs one roster write, as the admin through
-- REST (authenticated, member_manage) or as service_role, and reports 'ok <rows>' or the error; C2, a roster_only
-- pupil who was not purged, is the control. The whole block is rolled back.
create function pg_temp.g7_cases() returns text language plpgsql as $t$
declare r record; res text; n bigint; o text[]:='{}';
begin
 begin
  for r in select * from (values
    (1,'admin updates C1''s membership','authenticated',
     $s$update public.class_members set joined_at=joined_at where class_id='c1000000-0000-4000-8000-000000000001' and student_id='00000000-0000-4000-8000-000000000c01'$s$),
    (2,'admin takes C1 off the other class','authenticated',
     $s$delete from public.class_members where class_id='c1000000-0000-4000-8000-000000000002' and student_id='00000000-0000-4000-8000-000000000c01'$s$),
    (3,'admin adds C1 back','authenticated',
     $s$insert into public.class_members(org_id,class_id,student_id) values ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000c01')$s$),
    (4,'service_role adds C1','service_role',
     $s$insert into public.class_members(org_id,class_id,student_id) values ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000c01')$s$),
    (5,'control: admin adds C2','authenticated',
     $s$insert into public.class_members(org_id,class_id,student_id) values ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000c02')$s$),
    (6,'control: admin updates C2''s membership','authenticated',
     $s$update public.class_members set joined_at=joined_at where class_id='c1000000-0000-4000-8000-000000000001' and student_id='00000000-0000-4000-8000-000000000c02'$s$)
   ) v(n,label,who,stmt) order by n loop
   begin
    perform set_config('request.jwt.claim.sub',case when r.who='authenticated' then '00000000-0000-4000-8000-000000000001' else '' end,true);
    execute format('set local role %I',r.who);
    execute r.stmt;
    get diagnostics n = row_count;
    res:='ok '||n;
    execute 'reset role';
    perform set_config('request.jwt.claim.sub','',true);
   exception when others then res:=sqlstate||' '||sqlerrm;   -- the role and the claim go back with the block
   end;
   o:=o||(r.n||' '||r.label||': '||res);
  end loop;
  o:=o||('# C1 in '||(select count(*) from public.class_members where student_id='00000000-0000-4000-8000-000000000c01')
   ||', C2 in '||(select count(*) from public.class_members where student_id='00000000-0000-4000-8000-000000000c02'));
  raise exception 'case done' using errcode='ZC561';
 exception when others then
  if sqlstate<>'ZC561' then o:=o||('fixture error '||sqlstate||' '||sqlerrm); end if;
 end;
 return array_to_string(o,' ; ');
end $t$;
create temp table marks(label text primary key, id bigint) on commit drop;
create temp table saved(label text primary key, v text) on commit drop;

-- K19 shape: one service function, definer with a fixed path, service_role only.
create temp table fn on commit drop as select p.oid,p.prosecdef,p.proconfig,p.proargnames,p.proacl,p.proowner from pg_proc p
 join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='purge_roster_pupil';
select is((select count(*)::integer from fn),1,'purge_roster_pupil exists, with one signature (K19)');
select is((select string_agg(array_to_string(proargnames[1:4],','),' ; ') from fn),'p_actor,p_user,p_reason,p_request',
 'its arguments are p_actor, p_user, p_reason and p_request, in that order');
select ok((select bool_and(prosecdef and exists(select 1 from unnest(proconfig) c where c like 'search_path=%' and c !~ '(public|\$user|pg_temp)')) from fn),
 'it is a security definer with a fixed search_path that leaves out public');
select is((select string_agg(r||'='||has_function_privilege(r,oid,'execute'),',' order by r) from fn cross join unnest(array['anon','authenticated','service_role']) r)
  ||',public='||(select bool_or(exists(select 1 from aclexplode(coalesce(proacl,acldefault('f',proowner))) a where a.grantee=0 and a.privilege_type='EXECUTE')) from fn),
 'anon=false,authenticated=false,service_role=true,public=false','only service_role may execute it (not anon, authenticated or PUBLIC)');

-- E7 can delete the Auth user only if nothing blocks the cascade. Pin 1, the pupil side (Claude 20:37): every FK on
-- student_profiles that does not cascade. K19 deletes all eleven tables (pupil_leaves since A2b card 2, 15c); a new one
-- fails here until K19 handles it.
select is((select string_agg(x,',' order by x collate "C") from (select c.conrelid::regclass::text||'('||
  (select string_agg(a.attname,',' order by k.i) from unnest(c.conkey) with ordinality k(n,i) join pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.n)||')/'||c.confdeltype::text x
  from pg_constraint c where c.contype='f' and c.confrelid='public.student_profiles'::regclass and c.confdeltype<>'c') s),
 'activity_events(org_id,student_id)/a,code_snapshots(org_id,student_id)/a,inventory(org_id,student_id)/a,lesson_progress(org_id,student_id)/a,'||
 'notebook_entries(org_id,student_id)/a,predictions(org_id,student_id)/a,pupil_leaves(org_id,student_id)/r,student_achievements(org_id,student_id)/a,'||
 'teacher_notes(org_id,student_id)/a,world_placements(org_id,student_id)/a,xp_ledger(org_id,student_id)/a',
 'pin: exactly these eleven pupil-side FKs on student_profiles block a delete, and K19 clears them');
-- Pin 2: every FK on profiles that does not cascade is a staff column (a roster_only pupil holds only the student
-- role, so none can point at one). The list is the Phase 2 staff list (design r2 3.6) plus Relief's R5 migration_runs.
select is((select coalesce(string_agg(x,',' order by x collate "C"),'') from (select c.conrelid::regclass::text||'('||
  (select string_agg(a.attname,',' order by k.i) from unnest(c.conkey) with ordinality k(n,i) join pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.n)||')' x
  from pg_constraint c where c.contype='f' and c.confrelid='public.profiles'::regclass and c.confdeltype<>'c') s
  where x not in ('classes(org_id,teacher_id)','classes(org_id,declined_by)','sessions(org_id,teacher_id)','sessions(org_id,created_by)',
   'teaching_logs(org_id,author_id)','teaching_logs(org_id,reviewed_by)','payouts(org_id,teacher_id)','pay_rates(org_id,confirmed_by)',
   'pay_periods(org_id,locked_by)','parent_invites(org_id,created_by)','teacher_notes(org_id,author_id)',
   'import_private.import_batches(org_id,created_by)','import_private.import_staging(org_id,updated_by)','import_private.migration_runs(org_id,created_by)',
   'operational_course_teachers(org_id,teacher_id)',
   -- The 16th: a history person linked to a profile (H0a 18f40626 / import run metadata 045b9bb0, Relief 6 Oct).
   'history_private.people(org_id,profile_id)',
   -- Staff references (CLAUDE 19 Oct): the admin of a class setup, and the admin who reviewed a payment slip.
   'class_setup_requests(actor_id)','classes(org_id,previous_teacher_id)','slip_private.slips(org_id,reviewed_by)',
   -- Row 4 (20261024090000): the admin who sent a teaching log back.
   'teaching_log_reviews(org_id,reviewer_id)',
   -- Card 13 (20261027100000): the admin who asked a teacher, in the app, to write missing reports.
   'report_asks(org_id,asked_by)',
   -- O35 (20261028120000): the admin who recorded a family consent tick in a class setup.
   'class_setup_family_consents(actor_id)',
   -- T2 P7/P11/P12 (20261114020000, 20261114110000, 20261114120000): the staff member who scored the stars of a pupil, the
   -- admin who locked a meeting, and the teacher and admins on a payslip, a pay question or a pay correction.
   'homework_scores(scored_by)','sessions(org_id,locked_by)','payslips(org_id,teacher_id)','payslips(org_id,issued_by)',
   'pay_disputes(org_id,teacher_id)','pay_disputes(org_id,reviewed_by)','pay_disputes(org_id,resolved_by)',
   'pay_adjustments(org_id,teacher_id)','pay_adjustments(org_id,created_by)')),
 '','pin: no FK on profiles blocks a delete except the known staff columns');
select is((select string_agg(c.conrelid::regclass::text||'->'||c.confrelid::regclass::text||'/'||c.confdeltype::text,',' order by c.conrelid::regclass::text collate "C")
  from pg_constraint c where c.contype='f' and (
   (c.conrelid='public.profiles'::regclass and c.confrelid='auth.users'::regclass)
   or (c.confrelid='public.profiles'::regclass and c.conrelid in ('public.student_profiles'::regclass,'public.user_roles'::regclass,'public.person_refs'::regclass))
   or (c.confrelid='public.student_profiles'::regclass and c.conrelid in ('public.class_members'::regclass,'public.attendance'::regclass,
       'public.guardian_links'::regclass,'public.parent_invites'::regclass)))),
 'attendance->student_profiles/c,class_members->student_profiles/c,guardian_links->student_profiles/c,parent_invites->student_profiles/c,'||
 'person_refs->profiles/c,profiles->auth.users/c,student_profiles->profiles/c,user_roles->profiles/c',
 'the E7 cascade path: Auth user -> profile -> pupil row -> memberships, attendance, guardian links and invitations');
select is((select coalesce(string_agg(c.conrelid::regclass::text,','),'') from pg_constraint c join pg_class t on t.oid=c.conrelid join pg_namespace n on n.oid=t.relnamespace
  where c.contype='f' and c.confrelid='auth.users'::regclass and c.confdeltype<>'c' and n.nspname in ('public','import_private')),'',
 'no app table holds a blocking FK to auth.users');
-- Pin 5, the rest of E7's cascade: every row in the closure of auth.users is deleted by E7's Auth delete, after K19
-- has already committed, so any FK into it that does not cascade leaves a pupil half-purged (23503). Pins 1 and 2
-- cover student_profiles and profiles; nothing else may point into the closure except Auth's own SET NULL columns.
-- The walk must reach the eight app tables of the E7 cascade path above, so it cannot pass by finding nothing.
select is('blocking: '||coalesce((select string_agg(x,',' order by x collate "C") from (select c.conrelid::regclass::text||'('||
   (select string_agg(a.attname,',' order by k.i) from unnest(c.conkey) with ordinality k(n,i) join pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.n)||')->'||
   c.confrelid::regclass::text||'/'||c.confdeltype::text x
  from pg_constraint c join pg_class r on r.oid=c.conrelid join pg_namespace n on n.oid=r.relnamespace
  where c.contype='f' and c.confrelid in (select pg_temp.e7_closure()) and c.confdeltype<>'c'
   and c.confrelid not in ('public.profiles'::regclass,'public.student_profiles'::regclass)
   and not (n.nspname='auth' and c.confdeltype='n')
   -- A slip check's link to the earlier slip it reuses is cleared, not kept, when that slip goes (erasure wins, 19 Oct).
   and not (n.nspname||'.'||r.relname='slip_private.slip_checks' and c.confdeltype='n')
   -- A fee receipt keeps its row and loses only its slip link when the slip goes (rule 41h).
   and not (n.nspname||'.'||r.relname='fee_private.receipts' and c.confdeltype='n')) s),'none')
  ||'; reaches '||(select count(*) from pg_temp.e7_closure() e where e in ('public.profiles'::regclass,'public.student_profiles'::regclass,
   'public.user_roles'::regclass,'public.person_refs'::regclass,'public.class_members'::regclass,'public.attendance'::regclass,
   'public.guardian_links'::regclass,'public.parent_invites'::regclass)),
 'blocking: none; reaches 8',
 'pin: no FK into the rest of E7''s cascade (roles, refs, memberships, attendance, links, invitations, Auth rows) blocks it');
-- Pin 6: no trigger fires on DELETE in that closure (one that raises, or writes a row that points back, would block
-- E7 in the same way).
select is((select coalesce(string_agg(tg.tgrelid::regclass::text||'.'||tg.tgname,',' order by tg.tgrelid::regclass::text collate "C",tg.tgname),'none')
  from pg_trigger tg where tg.tgrelid in (select pg_temp.e7_closure()) and not tg.tgisinternal and (tg.tgtype::integer & 8)<>0
   -- The roster archive (history gaps, 19 Oct) writes nothing for a pupil whose profile is gone, so in E7's cascade it is a no-op
   -- (the others fingerprint below proves nothing else changes).
   -- The locked-meeting guard (ops_rules.sql, guard_locked_session_rows) lets a cascade delete through for a pupil
   -- whose student profile is gone, and still refuses a direct delete in a locked meeting; both are proven below
   -- (the locked-meeting pupil C1 through E7, and pupil 4's direct deletes).
   and tg.tgrelid::regclass::text||'.'||tg.tgname not in ('class_members.archive_class_members',
    'attendance.a0_guard_locked_session_rows','homework_scores.a0_guard_locked_session_rows')),'none',
 'pin: no trigger fires on DELETE in E7''s cascade (but the no-op roster archive and the locked-meeting guard''s cascade pass-through)');

-- Fixtures (owner-level code, like record_people_without_login and add_class_members_by_ref would leave them).
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,phone,banned_until,created_at,updated_at)
select '00000000-0000-0000-0000-000000000000',('00000000-0000-4000-8000-'||lpad(n,12,'0'))::uuid,'authenticated','authenticated',
 'a0000000-0000-4000-8000-'||lpad(n,12,'0')||'@nologin.algorithmics.invalid','$2a$10$synthetic.hash.'||n,null,null,now()+interval '100 years',now(),now()
from unnest(array['c01','c02','c03','c04','c05','c06','c07','c09']) n;
insert into public.profiles(id,org_id,display_name,status) values
 ('00000000-0000-4000-8000-000000000c01','11111111-1111-4111-8111-111111111111','Test Pupil C1','roster_only'),
 ('00000000-0000-4000-8000-000000000c02','11111111-1111-4111-8111-111111111111','Test Pupil C2','roster_only'),
 ('00000000-0000-4000-8000-000000000c03','22222222-2222-4222-8222-222222222222','Test Pupil C3','roster_only'),
 ('00000000-0000-4000-8000-000000000c04','11111111-1111-4111-8111-111111111111','Test Pupil C4','roster_only'),
 ('00000000-0000-4000-8000-000000000c05','11111111-1111-4111-8111-111111111111','Test Pupil C5','roster_only'),
 ('00000000-0000-4000-8000-000000000c06','11111111-1111-4111-8111-111111111111','Test Pupil C6','roster_only'),
 ('00000000-0000-4000-8000-000000000c07','11111111-1111-4111-8111-111111111111','Test Pupil C7','frozen'),
 ('00000000-0000-4000-8000-000000000c09','11111111-1111-4111-8111-111111111111','Test Pupil C9','roster_only');
insert into public.student_profiles(user_id,org_id,username) select id,org_id,case when status='frozen' then 'test.frozen.c07' end
 from public.profiles where id::text like '00000000-0000-4000-8000-000000000c0_';
insert into public.user_roles(user_id,org_id,role) select id,org_id,'student' from public.profiles where id::text like '00000000-0000-4000-8000-000000000c0_'
 and id<>'00000000-0000-4000-8000-000000000c04';   -- C4's role is added below with triggers off
insert into public.person_refs(org_id,source_ref,person_id) values
 ('11111111-1111-4111-8111-111111111111','reg:000000000000c011','00000000-0000-4000-8000-000000000c01'),
 ('11111111-1111-4111-8111-111111111111','reg:000000000000c012','00000000-0000-4000-8000-000000000c01'),
 ('11111111-1111-4111-8111-111111111111','reg:000000000000c021','00000000-0000-4000-8000-000000000c02'),
 ('22222222-2222-4222-8222-222222222222','reg:000000000000c031','00000000-0000-4000-8000-000000000c03'),
 ('11111111-1111-4111-8111-111111111111','reg:000000000000c041','00000000-0000-4000-8000-000000000c04'),
 ('11111111-1111-4111-8111-111111111111','reg:000000000000c051','00000000-0000-4000-8000-000000000c05'),
 ('11111111-1111-4111-8111-111111111111','reg:000000000000c061','00000000-0000-4000-8000-000000000c06'),
 ('11111111-1111-4111-8111-111111111111','reg:000000000000c071','00000000-0000-4000-8000-000000000c07'),
 ('11111111-1111-4111-8111-111111111111','reg:000000000000c901','00000000-0000-4000-8000-000000000c09');
-- Rosters: C1 in class A and the other class, C2 in class A. Two past reports: class A 2/3 (C1 present, C2 absent,
-- pupil 4 present) and the other class 1/1 (C1 present).
insert into public.class_members(org_id,class_id,student_id,joined_at) values
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c01','1998-01-05 02:00Z'),
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000c01','1998-01-05 02:00Z'),
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c02','1998-01-05 02:00Z');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 ('5e000000-0000-4000-8000-000000000c01','11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','1998-05-02 02:00Z','1998-05-02 03:00Z'),
 ('5e000000-0000-4000-8000-000000000c02','11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','1998-05-02 02:00Z','1998-05-02 03:00Z');
insert into public.teaching_logs(id,org_id,session_id,author_id,present,total,status,submitted_at,note) values
 ('7e000000-0000-4000-8000-000000000c01','11111111-1111-4111-8111-111111111111','5e000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000002',2,3,'submitted','1998-05-02 04:00Z','Synthetic class note'),
 ('7e000000-0000-4000-8000-000000000c02','11111111-1111-4111-8111-111111111111','5e000000-0000-4000-8000-000000000c02','00000000-0000-4000-8000-000000000003',1,1,'submitted','1998-05-02 04:00Z','Synthetic class note');
insert into public.attendance(org_id,log_id,student_id,present,comment) values
 ('11111111-1111-4111-8111-111111111111','7e000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000c01',true,'Synthetic comment'),
 ('11111111-1111-4111-8111-111111111111','7e000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000c02',false,''),
 ('11111111-1111-4111-8111-111111111111','7e000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000004',true,''),
 ('11111111-1111-4111-8111-111111111111','7e000000-0000-4000-8000-000000000c02','00000000-0000-4000-8000-000000000c01',true,'');
-- Teacher notes: three about C1 (two authors), one about C2, one about pupil 4, one about C4.
insert into public.teacher_notes(id,org_id,student_id,author_id,body) values
 ('ae000000-0000-4000-8000-000000000c11','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000002','Synthetic note qznoteq 1'),
 ('ae000000-0000-4000-8000-000000000c12','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000002','Synthetic note qznoteq 2'),
 ('ae000000-0000-4000-8000-000000000c13','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000003','Synthetic note qznoteq 3'),
 ('ae000000-0000-4000-8000-000000000c21','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c02','00000000-0000-4000-8000-000000000002','Synthetic note about C2'),
 ('ae000000-0000-4000-8000-000000000c41','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000002','Synthetic note about pupil 4'),
 ('ae000000-0000-4000-8000-000000000c42','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c04','00000000-0000-4000-8000-000000000002','Synthetic note about C4');
-- Learning rows (a roster_only pupil never signs in, but K19 clears "any learning rows"): C1 has 4 progress rows,
-- 5 XP rows and one row in each other learning table; C2 has a few as the control.
insert into public.lesson_progress(org_id,student_id,lesson_id,content_version)
select '11111111-1111-4111-8111-111111111111'::uuid,'00000000-0000-4000-8000-000000000c01'::uuid,('f1000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'demo-v1' from generate_series(1,4) n
union all select '11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c02','f1000000-0000-4000-8000-000000000001','demo-v1';
insert into public.xp_ledger(org_id,student_id,lesson_id,amount)
select '11111111-1111-4111-8111-111111111111'::uuid,'00000000-0000-4000-8000-000000000c01'::uuid,('f1000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,10 from generate_series(1,5) n
union all select '11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c02','f1000000-0000-4000-8000-000000000001',10;
insert into public.predictions(org_id,student_id,lesson_id,answer) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','f1000000-0000-4000-8000-000000000001','{}');
insert into public.code_snapshots(org_id,student_id,lesson_id,code,content_version,result) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','f1000000-0000-4000-8000-000000000001','print(1)','demo-v1','{}');
insert into public.notebook_entries(org_id,student_id,lesson_id,body) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','f1000000-0000-4000-8000-000000000001','Synthetic notebook qznoteq'),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c02','f1000000-0000-4000-8000-000000000001','Synthetic notebook C2');
insert into public.activity_events(org_id,student_id,lesson_id,kind) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','f1000000-0000-4000-8000-000000000001','synthetic');
insert into public.inventory(org_id,student_id,item_id,source) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','decoration-01','synthetic'),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c02','decoration-01','synthetic');
insert into public.world_placements(org_id,student_id,item_id,x,y,z,rotation) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','decoration-01',0,0,0,0),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c02','decoration-01',1,1,1,0);
insert into public.student_achievements(org_id,student_id,achievement_id) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','first-lesson');
-- A guardian link and an open invitation for C1. G5 and G6 refuse both for a roster_only pupil, so they are built
-- with triggers off; they stand for rows E7 must still clear (the contract lists them in the cascade).
set local session_replication_role = replica;
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000c01',now());
insert into public.parent_invites(id,org_id,student_id,created_by,token_hash,recipient_email,expires_at) values
 ('a9000000-0000-4000-8000-000000000c01','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000001',
  md5('c56 invite 1')||md5('c56 invite 2'),'test.parent.c01@example.test',now()+interval '1 day');
-- C4's student role: its trigger (G3) would take C4's account lock for the rest of this transaction, and the undo
-- cases check that the purge takes that lock.
insert into public.user_roles(user_id,org_id,role) values ('00000000-0000-4000-8000-000000000c04','11111111-1111-4111-8111-111111111111','student');
-- Base rows for the staff-refusal cases, in staff tables the seed may leave empty (a declined class, pay, imports, and
-- Relief's migration_runs once R5 is applied). They point at staff, never at a pupil.
insert into public.classes(id,org_id,name,teacher_id,status,needs_admin_review,declined_at,declined_by,decline_reason) values
 ('c1000000-0000-4000-8000-000000000c01','11111111-1111-4111-8111-111111111111','Synthetic declined class','00000000-0000-4000-8000-000000000002',
  'archived',true,'1998-05-01 02:00Z','00000000-0000-4000-8000-000000000001','Synthetic decline');
-- A populated handover satisfies its CHECK while staff_refusals substitutes the pupil.
update public.classes set previous_teacher_id='00000000-0000-4000-8000-000000000002', teacher_effective_from='1998-05-01'
 where id='c1000000-0000-4000-8000-000000000c01';
insert into public.class_setup_requests(org_id,request_id,actor_id,class_id,expected_rows,payload_hash) values
 ('11111111-1111-4111-8111-111111111111','c4000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000001',
  'c1000000-0000-4000-8000-000000000c01',0,repeat('a',64));
-- O35: one family's consent tick on that setup, recorded by the admin.
insert into public.class_setup_family_consents(org_id,request_id,parent_key,row_ids,consent_version,actor_id) values
 ('11111111-1111-4111-8111-111111111111','c4000000-0000-4000-8000-000000000c01','parent:synthetic-c56',
  array['c4000000-0000-4000-8000-000000000c02'::uuid],'synthetic-v1','00000000-0000-4000-8000-000000000001');
-- No storage object is needed: this transaction-only row exercises reviewed_by refusal.
insert into slip_private.slips(org_id,id,session_id,student_id,parent_id,object_path,mime,size_bytes,status,uploaded_at,reviewed_by,reviewed_at)
 select '11111111-1111-4111-8111-111111111111','c5000000-0000-4000-8000-000000000c01',s.id,
  '00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111/c5000000-0000-4000-8000-000000000c01.png','image/png',1,'accepted',now(),
  '00000000-0000-4000-8000-000000000001',now()
 from public.sessions s where s.org_id='11111111-1111-4111-8111-111111111111' order by s.id limit 1;
-- A send-back on C1's log by the admin (row 4); the trigger that normally writes it is off here.
insert into public.teaching_log_reviews(org_id,log_id,round,reason,reviewer_id) values
 ('11111111-1111-4111-8111-111111111111','7e000000-0000-4000-8000-000000000c01',1,'Synthetic send-back','00000000-0000-4000-8000-000000000001');
-- An in-app report ask (card 13) from the admin to the teacher; only its functions write it normally.
insert into public.report_asks(org_id,teacher_id,session_ids,asked_by)
 select '11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000002',array[s.id],'00000000-0000-4000-8000-000000000001'
 from public.sessions s where s.org_id='11111111-1111-4111-8111-111111111111' order by s.id limit 1;
insert into public.payouts(org_id,period_start,teacher_id,amount,log_count) values
 ('11111111-1111-4111-8111-111111111111','1998-05-01','00000000-0000-4000-8000-000000000002',0,0);
insert into public.pay_periods(org_id,start_date,end_date,payday) values
 ('11111111-1111-4111-8111-111111111111','1998-05-01','1998-05-15','1998-05-20');
insert into import_private.import_batches(id,org_id,created_by,upload_key,source_kind,source_name,expected_bytes,expected_source_sha256) values
 ('b1000000-0000-4000-8000-000000000c01','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001',
  'b2000000-0000-4000-8000-000000000c01','teaching_feedback_csv','synthetic.csv',1,repeat('a',64));
insert into import_private.import_staging(org_id,batch_id,record_no) values
 ('11111111-1111-4111-8111-111111111111','b1000000-0000-4000-8000-000000000c01',1);
do $d$ begin
 if to_regclass('import_private.migration_runs') is not null then
  execute $x$insert into import_private.migration_runs(org_id,created_by,plan_sha256,ref_key_fingerprint,files,go_live,run_window)
   values ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001',repeat('c',64),repeat('c',16),'[{}]','1998-06-01','synthetic')$x$;
 end if;
end $d$;
-- T2 P7/P11/P12: one locked meeting of class A (locked_at and locked_by both set, so staff_refusals keeps
-- sessions_lock_pair when it points locked_by at the pupil), with a sent report, C1 and pupil 4 marked present and
-- one star mark each by teacher 2. C1 is the pupil E7 deletes below, so the full Auth chain runs through a locked
-- meeting. The 5f/7f ids keep the 5e/7e report checks and the first-session picks above unchanged.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,locked_at,locked_by) values
 ('5f000000-0000-4000-8000-000000000c03','11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',
  '1998-05-09 02:00Z','1998-05-09 03:00Z','1998-05-10 02:00Z','00000000-0000-4000-8000-000000000001');
insert into public.teaching_logs(id,org_id,session_id,author_id,present,total,status,submitted_at,note) values
 ('7f000000-0000-4000-8000-000000000c03','11111111-1111-4111-8111-111111111111','5f000000-0000-4000-8000-000000000c03','00000000-0000-4000-8000-000000000002',2,2,'submitted','1998-05-09 04:00Z','Synthetic locked note');
-- Status is given: attendance_sync_status is off in replica mode.
insert into public.attendance(org_id,log_id,student_id,status,present,comment) values
 ('11111111-1111-4111-8111-111111111111','7f000000-0000-4000-8000-000000000c03','00000000-0000-4000-8000-000000000c01','present',true,''),
 ('11111111-1111-4111-8111-111111111111','7f000000-0000-4000-8000-000000000c03','00000000-0000-4000-8000-000000000004','present',true,'');
insert into public.homework_scores(org_id,session_id,student_id,task_key,stars,scored_by) values
 ('11111111-1111-4111-8111-111111111111','5f000000-0000-4000-8000-000000000c03','00000000-0000-4000-8000-000000000c01','c56.task-1',2,'00000000-0000-4000-8000-000000000002'),
 ('11111111-1111-4111-8111-111111111111','5f000000-0000-4000-8000-000000000c03','00000000-0000-4000-8000-000000000004','c56.task-1',3,'00000000-0000-4000-8000-000000000002');
-- A zero payslip for teacher 2 in the 1998-05-01 pay period, issued by the admin; a pay question on it that was
-- reviewed and resolved (both pairs set, so its CHECKs hold while staff_refusals points either at the pupil); and the
-- pay correction it led to.
insert into public.payslips(id,org_id,period_start,period_end,payday,teacher_id,issued_by) values
 ('c6000000-0000-4000-8000-000000000c01','11111111-1111-4111-8111-111111111111','1998-05-01','1998-05-15','1998-05-20',
  '00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001');
insert into public.pay_disputes(id,org_id,payslip_id,teacher_id,kind,note,status,answer,reviewed_by,reviewed_at,resolved_by,resolved_at) values
 ('c6000000-0000-4000-8000-000000000c02','11111111-1111-4111-8111-111111111111','c6000000-0000-4000-8000-000000000c01',
  '00000000-0000-4000-8000-000000000002','other','Synthetic pay question','corrected','Synthetic answer',
  '00000000-0000-4000-8000-000000000001','1998-05-21 02:00Z','00000000-0000-4000-8000-000000000001','1998-05-22 02:00Z');
insert into public.pay_adjustments(id,org_id,teacher_id,dispute_id,from_payslip_id,session_id,amount,detail,created_by) values
 ('c6000000-0000-4000-8000-000000000c03','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000002',
  'c6000000-0000-4000-8000-000000000c02','c6000000-0000-4000-8000-000000000c01','5f000000-0000-4000-8000-000000000c03',1,'{}',
  '00000000-0000-4000-8000-000000000001');
set local session_replication_role = origin;
select is(pg_temp.purged_rows('00000000-0000-4000-8000-000000000c01')||' / '||pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c01'),
 'person_refs=2,teacher_notes=3,lesson_progress=4,predictions=1,code_snapshots=1,notebook_entries=1,activity_events=1,xp_ledger=5,inventory=1,world_placements=1,student_achievements=1'||
 ' / profile=roster_only,student_profiles=1,user_roles=1,class_members=2,attendance=3,homework_scores=1,guardian_links=1,parent_invites=1',
 'fixture: the pupil to purge has refs, notes, learning rows, memberships, attendance (one in a locked meeting), a star mark, a link and an invitation');
select is((select count(*) from public.sessions where id='5f000000-0000-4000-8000-000000000c03' and locked_at is not null and locked_by is not null)||
  ' locked, attendance='||(select count(*) from public.attendance where log_id='7f000000-0000-4000-8000-000000000c03')||
  ', stars='||(select count(*) from public.homework_scores where session_id='5f000000-0000-4000-8000-000000000c03')||
  ', payslips='||(select count(*) from public.payslips where id='c6000000-0000-4000-8000-000000000c01')||
  ', disputes='||(select count(*) from public.pay_disputes where id='c6000000-0000-4000-8000-000000000c02' and reviewed_at is not null and resolved_at is not null)||
  ', adjustments='||(select count(*) from public.pay_adjustments where id='c6000000-0000-4000-8000-000000000c03'),
 '1 locked, attendance=2, stars=2, payslips=1, disputes=1, adjustments=1',
 'fixture: one locked meeting (locked_at and locked_by) with marks and stars, and a payslip, a resolved pay question and a pay correction');
insert into saved values ('others',pg_temp.others('00000000-0000-4000-8000-000000000c01')),
 ('c1',pg_temp.purged_rows('00000000-0000-4000-8000-000000000c01')||' / '||pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c01')),
 ('c3',pg_temp.purged_rows('00000000-0000-4000-8000-000000000c03')||' / '||pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c03')),
 ('c4',pg_temp.purged_rows('00000000-0000-4000-8000-000000000c04'));
insert into marks select 'refusals',coalesce(max(id),0) from public.audit_log;

-- R15b lens N1, from the first transaction of this file (c56_domain): with the caller's temporary domains named text,
-- uuid and int8 in place, the purge still took the pupil's own account lock, and not 'account-roles:0'.
select is(:'c56_domain'::text,
 'purge ok, refs left 0, pupil key held false -> true, account-roles:0 held false',
 'a caller''s temp domain named text (varchar(1)), uuid or int8 cannot move the account lock the purge takes off the pupil');
-- lock_account_roles is replaced by the purge migration with only its body qualified: same arguments and result,
-- language, volatility, security definer and search_path, the same owner as before (the purge's owner, as both come
-- from the migrations) and EXECUTE for that owner only.
select is((select string_agg(pg_get_function_identity_arguments(p.oid)||' -> '||format_type(p.prorettype,null)||', '||l.lanname||', volatile '||(p.provolatile='v')
   ||', definer '||p.prosecdef||', '||array_to_string(p.proconfig,',')||', same owner '||(p.proowner=(select q.proowner from pg_proc q join pg_namespace m on m.oid=q.pronamespace
    where m.nspname='public' and q.proname='purge_roster_pupil'))
   ||', others may execute '||(select count(*) from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where a.privilege_type='EXECUTE' and a.grantee<>p.proowner),' ; ')
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace join pg_language l on l.oid=p.prolang where n.nspname='public' and p.proname='lock_account_roles'),
 'p_user uuid -> void, sql, volatile true, definer true, search_path=pg_catalog, same owner true, others may execute 0',
 'lock_account_roles keeps its signature, definer rights, search_path, owner and owner-only EXECUTE');
-- G7 (guard_member_status) is replaced by the purge migration too (Relief 05:01 P3-1): the same shape, and the same
-- trigger (row level, before insert or update of class_members, enabled).
select is((select string_agg(pg_get_function_identity_arguments(p.oid)||'-> '||format_type(p.prorettype,null)||', '||l.lanname
   ||', definer '||p.prosecdef||', '||array_to_string(p.proconfig,',')||', same owner '||(p.proowner=(select q.proowner from pg_proc q join pg_namespace m on m.oid=q.pronamespace
    where m.nspname='public' and q.proname='purge_roster_pupil'))
   ||', others may execute '||(select count(*) from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where a.privilege_type='EXECUTE' and a.grantee<>p.proowner),' ; ')
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace join pg_language l on l.oid=p.prolang where n.nspname='public' and p.proname='guard_member_status')
  ||' | '||(select coalesce(string_agg(tg.tgname||' row '||((tg.tgtype::integer&1)<>0)||' before '||((tg.tgtype::integer&2)<>0)||' insert '||((tg.tgtype::integer&4)<>0)
   ||' delete '||((tg.tgtype::integer&8)<>0)||' update '||((tg.tgtype::integer&16)<>0)||' columns '||cardinality(tg.tgattr::int2[])||' enabled '||tg.tgenabled::text,','),'none')
  from pg_trigger tg where tg.tgrelid='public.class_members'::regclass and not tg.tgisinternal and tg.tgfoid='public.guard_member_status'::regproc),
 '-> trigger, plpgsql, definer true, search_path=pg_catalog, same owner true, others may execute 0 | '||
 'guard_member_status row true before true insert true delete false update true columns 0 enabled O',
 'G7 keeps its signature, definer rights, search_path, owner, owner-only EXECUTE and its trigger on class_members');
-- The mark lookup (G7's and the purge's already_purged) has a partial index of its own: purge rows only, by school
-- and pupil id, compared in "C".
select is(pg_get_indexdef(to_regclass('public.audit_log_person_purged')),
 'CREATE INDEX audit_log_person_purged ON public.audit_log USING btree (org_id, entity_id COLLATE "C") '||
 'WHERE (((action COLLATE "C") = ''person.purged''::text) AND ((entity COLLATE "C") = ''profiles''::text))',
 'the person.purged mark is indexed by school and pupil id');

-- R15b #1: temporary tables that a service_role session names after a catalog table or a type change nothing. These
-- are the first calls that run the purge after DISCARD PLANS (above), because PL/pgSQL keeps each statement's plan
-- for the session (a temp table made later would not reach a statement already planned; E7's sessions are new ones).
-- Before the fix, cases 1 and 2 purged C1 past the staff reference (E7's Auth delete then failed with 23503, leaving
-- a half-purged pupil). Case 3, tables named after types, reaches the staff check as well.
select is(pg_temp.shadow_cases(),
 '1 an empty pg_constraint, staff reference: 55000 Purge blocked|nothing deleted|audit+0 ; '||
 '2 a pg_attribute that calls teacher_notes.author_id "id", staff reference: 55000 Purge blocked|nothing deleted|audit+0 ; '||
 '3 tables named jsonb, text, uuid, regclass and record, staff reference: 55000 Purge blocked|nothing deleted|audit+0',
 'a caller''s temp tables named pg_constraint, pg_attribute or a type cannot hide a staff reference from the purge');

-- Browser roles cannot call it, even an admin session.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is(pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c01',pg_temp.reason()),'error 42501',
 'an admin browser session cannot call the purge');
reset role;
select set_config('request.jwt.claim.sub','',true);
set local role anon;
select is(pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c01',pg_temp.reason()),'error 42501',
 'anonymous cannot call the purge');
reset role;

-- p_actor must be an active admin of the pupil's school.
set local role service_role;
select is(pg_temp.purge('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000c01',pg_temp.reason()),'error 42501',
 'a teacher actor is refused');
select is(pg_temp.purge('00000000-0000-4000-8000-000000000007','00000000-0000-4000-8000-000000000c01',pg_temp.reason()),'error 42501',
 'a frozen admin actor is refused');
select matches(pg_temp.purge('00000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-000000000c01',pg_temp.reason()),'^error (42501|22023|P0002)$',
 'an admin of another school is refused');
select is(pg_temp.purge('00000000-0000-4000-8000-000000000c02','00000000-0000-4000-8000-000000000c01',pg_temp.reason()),'error 42501',
 'a roster_only person as actor is refused');
select is(pg_temp.purge('00000000-0000-4000-8000-000000000cff','00000000-0000-4000-8000-000000000c01',pg_temp.reason()),'error 42501',
 'an unknown actor is refused');

-- The target must be a roster_only student of that school.
select matches(pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004',pg_temp.reason()),'^error (42501|22023|P0002|55000)$',
 'an active pupil with a login is refused');
select matches(pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',pg_temp.reason()),'^error (42501|22023|P0002|55000)$',
 'a teacher is refused');
select matches(pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000006',pg_temp.reason()),'^error (42501|22023|P0002|55000)$',
 'a parent is refused');
select matches(pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c03',pg_temp.reason()),'^error (42501|22023|P0002|55000)$',
 'a roster_only pupil of another school is refused');
select matches(pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000cfe',pg_temp.reason()),'^error (42501|22023|P0002|55000)$',
 'an unknown person is refused');

-- Reason: 1-500 characters (design r2 3.6).
select matches(pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c01',null),'^error (22023|22004|22001|23514)$',
 'a missing reason is refused');
select matches(pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c01',''),'^error (22023|22001|23514)$',
 'an empty reason is refused');
select matches(pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c01',pg_temp.reason()||'x'),'^error (22023|22001|23514)$',
 'a 501-character reason is refused');
-- K21: refusals carry fixed messages, never a row value (no name, no id).
select is((select coalesce(string_agg(t,' || '),'') from (select pg_temp.purge_error_text(a,u,pg_temp.reason()) t from (values
  ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000c01'),('00000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-000000000c01'),
  ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004'),('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c03')) v(a,u)) s
  where t ~* '[0-9a-f]{8}-[0-9a-f]{4}-' or t ~* '(Test Pupil|Demo )' or t='<no error>'),'',
 'refusal messages hold no names or ids (K21)');
-- p_request is the Owner's deletion-request number, DR-YYYY-NNN and nothing else (R15b #2; it is stored in the
-- append-only audit log, so a name must not fit). Every other spelling is refused on C1, whom the right one purges.
select is((select coalesce(string_agg(format('%L -> %s',q,res),', ' order by n),'') from (select n,q,pg_temp.call('00000000-0000-4000-8000-000000000001',
   '00000000-0000-4000-8000-000000000c01',pg_temp.reason(),q) res from unnest(array['Test.Pupil-C1','DR-2026-01','DR-2026-0001','DR-26-001',
   'dr-2026-001','DR_2026_001','DR 2026 001','DR-2026-001 ',' DR-2026-001',E'DR-2026-001\n','DR-2026-001x','xDR-2026-001','DR-2026-001;','',
   'DR-'||chr(3666)||chr(3664)||chr(3666)||chr(3670)||'-'||chr(3664)||chr(3664)||chr(3665)]) with ordinality u(q,n)) s
  where res<>'22023 Invalid purge request'),'',
 'a request that is not DR-YYYY-NNN (a name, other digits or spacing, lower case, Thai digits) is refused: 22023 ''Invalid purge request''');
-- NULL means the undo of a migration run, so it comes only with reason 'undo'. C4 has no membership and no
-- attendance, so these would purge C4 if the rule were missing.
select is((select string_agg(v.label||' -> '||pg_temp.call('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c04',v.r,null),', ' order by v.n)
  from (values (1,'request','request'),(2,'Undo','Undo'),(3,'undo+space','undo '),(4,'500 characters',pg_temp.reason())) v(n,label,r)),
 'request -> 22023 Invalid purge request, Undo -> 22023 Invalid purge request, undo+space -> 22023 Invalid purge request, '||
 '500 characters -> 22023 Invalid purge request',
 'a NULL request is refused unless the reason is ''undo'' (22023 ''Invalid purge request'')');
-- The checks run in FOUNDATION-CONTRACT K19's order, each with its own fixed message (R15b #5). Each case fails one
-- check and, where it can, every later one too, so a check that moved or went missing shows up as another message.
select is((select string_agg(v.label||': '||pg_temp.call(v.a::uuid,v.u::uuid,v.r,v.q),' | ' order by v.n) from (values
  (1,'unknown actor, no pupil, no reason, bad request','00000000-0000-4000-8000-000000000cff',null,null,'x'),
  (2,'teacher actor','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000c01',pg_temp.reason(),pg_temp.req()),
  (3,'frozen admin actor','00000000-0000-4000-8000-000000000007','00000000-0000-4000-8000-000000000c01',pg_temp.reason(),pg_temp.req()),
  (4,'no pupil','00000000-0000-4000-8000-000000000001',null,pg_temp.reason(),pg_temp.req()),
  (5,'active pupil, bad request','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004',pg_temp.reason(),'x'),
  (6,'frozen pupil','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c07',pg_temp.reason(),pg_temp.req()),
  (7,'frozen pupil, undo','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c07','undo',null),
  (8,'active pupil with attendance, undo','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004','undo',null),
  (9,'teacher as the pupil','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',pg_temp.reason(),pg_temp.req()),
  (10,'other school''s roster pupil','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c03',pg_temp.reason(),pg_temp.req()),
  (11,'admin of another school','00000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-000000000c01',pg_temp.reason(),pg_temp.req()),
  (12,'unknown pupil','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000cfe',pg_temp.reason(),pg_temp.req()),
  (13,'roster pupil with memberships and attendance, undo','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c01','undo',null),
  (14,'frozen pupil, undo with a request number','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c07','undo',pg_temp.req())
 ) v(n,label,a,u,r,q)),
 'unknown actor, no pupil, no reason, bad request: 42501 Admin access denied | teacher actor: 42501 Admin access denied | '||
 'frozen admin actor: 42501 Admin access denied | no pupil: 22023 Invalid purge request | '||
 'active pupil, bad request: 22023 Invalid purge request | frozen pupil: 42501 Roster pupil required | '||
 'frozen pupil, undo: 42501 Roster pupil required | active pupil with attendance, undo: 42501 Roster pupil required | '||
 'teacher as the pupil: 42501 Roster pupil required | other school''s roster pupil: 42501 Roster pupil required | '||
 'admin of another school: 42501 Roster pupil required | unknown pupil: 42501 Roster pupil required | '||
 'roster pupil with memberships and attendance, undo: 55000 Purge blocked | '||
 'frozen pupil, undo with a request number: 22023 Invalid purge request',
 'refusals come in the contract''s order with fixed messages: admin, then arguments, then a roster pupil (a frozen pupil is refused), then undo''s rule');
-- A deletion-request number with the reason 'undo' is a bad argument too (R15b lens N2): the audit row would call a
-- purge by request an undo, and the undo rule would not run. C4 is a roster pupil with no membership and no
-- attendance, so this call would purge C4 if the check were missing.
select 1 where set_config('c56.undo_dr',pg_temp.call('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c04','undo','DR-2026-003'),true) is null;
reset role;
select is(current_setting('c56.undo_dr')||' # C4 unchanged '||(pg_temp.purged_rows('00000000-0000-4000-8000-000000000c04')=(select v from saved where label='c4'))
  ||' # audit+'||(select count(*) from public.audit_log where id>(select id from marks where label='refusals')),
 '22023 Invalid purge request # C4 unchanged true # audit+0',
 'a DR number with the reason ''undo'' is refused (22023 ''Invalid purge request''), with nothing deleted or audited');
select is((select pg_temp.purged_rows('00000000-0000-4000-8000-000000000c01')||' / '||pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c01')
  ||' # '||pg_temp.purged_rows('00000000-0000-4000-8000-000000000c03')||' / '||pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c03')
  ||' # audit+'||(select count(*) from public.audit_log where id>(select id from marks where label='refusals'))
  ||' # others '||(pg_temp.others('00000000-0000-4000-8000-000000000c01')=(select v from saved where label='others'))),
 (select v from saved where label='c1')||' # '||(select v from saved where label='c3')||' # audit+0 # others true',
 'refused calls deleted nothing, changed nobody else''s rows and wrote no audit row');

-- R15b recheck P3-1 (K19, K21): a reason in the caller's own nondeterministic collation is compared as its exact
-- text. 'UNDO' and 'undo' with a zero-width space or a soft hyphen are not 'undo', so without a request number they
-- are refused before anything changes; with a DR number 'REQUEST' is purged and audited as the code 'other', never as
-- the text given, and the DR pattern does not fail on the collation (K21's fixed messages). The control: 'undo'
-- itself in the same collation is an undo. 'UNDO' with a DR number (Relief 05:01 P3-3) is not 'undo' either, so it is
-- a purge by request audited as 'other', where a check in the caller's collation would refuse it as undo + DR number.
select is(pg_temp.collation_cases(array[1,2,3,4,5,7]),
 '1 ''UNDO'', case-insensitive, no request: 22023 Invalid purge request|nothing deleted|audit reason none ; '||
 '2 ''undo''+zero-width space, und nondeterministic, no request: 22023 Invalid purge request|nothing deleted|audit reason none ; '||
 '3 ''undo''+soft hyphen, und nondeterministic, no request: 22023 Invalid purge request|nothing deleted|audit reason none ; '||
 '4 ''REQUEST'', case-insensitive, DR number: ok|rows deleted|audit reason other ; '||
 '5 ''undo'', case-insensitive, no request (control): ok|rows deleted|audit reason undo ; '||
 '7 ''UNDO'', case-insensitive, DR number: ok|rows deleted|audit reason other',
 'a reason in a caller''s nondeterministic collation is refused, or audited only as the code undo, request or other');
-- The pupil check does not follow the caller's collation either: in one where 'frozen' equals 'roster_only', a frozen
-- pupil is still refused (K19: roster_only pupils only).
select is(pg_temp.collation_cases(array[6]),
 '6 frozen pupil, ''undo'' where frozen equals roster_only, no request: 42501 Roster pupil required|nothing deleted|audit reason none',
 'a caller''s collation in which frozen equals roster_only cannot purge a frozen pupil');
select is(pg_temp.others('00000000-0000-4000-8000-000000000c01')||' # audit+'||(select count(*) from public.audit_log where id>(select id from marks where label='refusals')),
 (select v from saved where label='others')||' # audit+0',
 'the collation cases left every row and the audit log as they were');

-- A staff reference that points at the pupil (FOUNDATION-CONTRACT K19): the purge refuses with 55000 before it
-- deletes or audits anything, because E7's Auth delete would fail on that reference. One case per FK on profiles
-- that does not cascade, read from the catalog, so a staff column added to pin 2 is tested here too.
select is(pg_temp.staff_refusals(),
 (select string_agg(b.label||'=error 55000|nothing deleted|audit+0',',' order by b.label collate "C") from pg_temp.profile_blockers() b),
 'each staff reference to the pupil stops the purge with 55000, with nothing deleted or audited');
select is((select string_agg(b.label,',' order by b.label collate "C") from pg_temp.profile_blockers() b
  where b.label in ('classes(org_id,teacher_id)','classes(org_id,declined_by)','sessions(org_id,teacher_id)','sessions(org_id,created_by)',
   'teaching_logs(org_id,author_id)','teaching_logs(org_id,reviewed_by)','payouts(org_id,teacher_id)','pay_rates(org_id,confirmed_by)',
   'pay_periods(org_id,locked_by)','parent_invites(org_id,created_by)','teacher_notes(org_id,author_id)',
   'import_private.import_batches(org_id,created_by)','import_private.import_staging(org_id,updated_by)')),
 'classes(org_id,declined_by),classes(org_id,teacher_id),import_private.import_batches(org_id,created_by),'||
 'import_private.import_staging(org_id,updated_by),parent_invites(org_id,created_by),pay_periods(org_id,locked_by),'||
 'pay_rates(org_id,confirmed_by),payouts(org_id,teacher_id),sessions(org_id,created_by),sessions(org_id,teacher_id),'||
 'teacher_notes(org_id,author_id),teaching_logs(org_id,author_id),teaching_logs(org_id,reviewed_by)',
 'the staff-refusal cases include the 13 staff columns K19 names');
-- R15b #1 for the declarations, which PL/pgSQL resolves once per session (so the temp-table cases cannot reach them):
-- outside comments and string literals, the purge body and lock_account_roles (R15b lens N1) name no catalog table
-- or type without pg_catalog. The list holds every type the purge declares or casts to (uuid, text, int4 and
-- integer, jsonb, bool and boolean, record, regclass) and the other common ones.
select is((select coalesce(string_agg(distinct p.proname||':'||m[2],',' order by p.proname||':'||m[2]),'none') from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  cross join lateral regexp_matches(regexp_replace(regexp_replace(p.prosrc,'--[^\n]*','','g'),'''[^'']*''','','g'),
   '(^|[^.[:alnum:]_])(pg_(?!catalog\M)[a-z_]+|jsonb|json|text|varchar|uuid|regclass|regtype|regproc|record|name|oid|date|timestamptz|timestamp|'||
   'int2|int4|int8|integer|bigint|smallint|numeric|bool|boolean)\M','g') m
  where n.nspname='public' and p.proname in ('purge_roster_pupil','lock_account_roles','guard_member_status')),'none',
 'the purge body, lock_account_roles and G7 write pg_catalog.<name> for every catalog table and type they name');
-- Lock order (staff_not_parents): the account lock, then the profile and student profile rows FOR UPDATE, before
-- the pupil checks and any delete. No purge race script exists and pgTAP runs one session, so this is a text pin on
-- the body; the undo cases below check that the account lock is really held after a purge.
select ok((select p.prosrc ~ ('perform public\.lock_account_roles\(p_user\);\s*select p\.status into v_status from public\.profiles p where [^;]* for update;\s*'||
   'perform 1 from public\.student_profiles s where [^;]* for update;\s*if v_status is distinct from ''roster_only''')
  and strpos(p.prosrc,'lock_account_roles')<strpos(p.prosrc,'delete from')
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='purge_roster_pupil'),
 'the purge takes the account lock, then the profile and student profile rows FOR UPDATE, before the pupil checks and any delete');

-- The purge, as Edge E7 calls it (service_role, p_actor = the verified admin), with a 500-character reason.
insert into marks select 'purge',coalesce(max(id),0) from public.audit_log;
set local role service_role;
select 1 where set_config('c56.first',pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c01',pg_temp.reason()),true) is null;
reset role;
select diag('first call returned: '||current_setting('c56.first'));
select unalike(current_setting('c56.first'),'error %','an active admin purges a roster_only pupil of the school (500-character reason)');
select is(pg_temp.purged_rows('00000000-0000-4000-8000-000000000c01'),
 'person_refs=0,teacher_notes=0,lesson_progress=0,predictions=0,code_snapshots=0,notebook_entries=0,activity_events=0,xp_ledger=0,inventory=0,world_placements=0,student_achievements=0',
 'the pupil''s refs, the notes about the pupil and every learning row are gone');
select is((select string_agg(id::text,',' order by id) from public.teacher_notes where id::text like 'ae000000-0000-4000-8000-000000000c%'),
 'ae000000-0000-4000-8000-000000000c21,ae000000-0000-4000-8000-000000000c41,ae000000-0000-4000-8000-000000000c42','notes about other pupils stay');
select is(pg_temp.purged_rows('00000000-0000-4000-8000-000000000c02')||' # '||(select string_agg(source_ref,',' order by source_ref) from public.person_refs where source_ref like 'reg:000000000000c0%'),
 'person_refs=1,teacher_notes=1,lesson_progress=1,predictions=0,code_snapshots=0,notebook_entries=1,activity_events=0,xp_ledger=1,inventory=1,world_placements=1,student_achievements=0'||
 ' # reg:000000000000c021,reg:000000000000c031,reg:000000000000c041,reg:000000000000c051,reg:000000000000c061,reg:000000000000c071',
 'another pupil''s refs, notes and learning rows stay');
select is((select string_agg(l.id||'='||l.present||'/'||l.total||'/'||l.status,',' order by l.id)||' sessions='||(select count(*) from public.sessions s where s.id::text like '5e000000-0000-4000-8000-000000000c%')
  from public.teaching_logs l where l.id::text like '7e000000-0000-4000-8000-000000000c%'),
 '7e000000-0000-4000-8000-000000000c01=2/3/submitted,7e000000-0000-4000-8000-000000000c02=1/1/submitted sessions=2',
 'the class sessions and teaching logs stay, with their present/total counts');
select is(pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c01'),
 'profile=roster_only,student_profiles=1,user_roles=1,class_members=2,attendance=3,homework_scores=1,guardian_links=1,parent_invites=1',
 'the pupil record, memberships, attendance (also in the locked meeting), star mark, link and invitation are left for E7''s cascade');
select is(pg_temp.others('00000000-0000-4000-8000-000000000c01'),(select v from saved where label='others'),'nobody else''s rows changed (fingerprint of every reachable table)');

-- One audit row, with the admin as actor, ids and counts, and no name or free text.
select is((select string_agg(coalesce(actor_id::text,'<null>')||'|'||org_id||'|pupil id '||
   (entity_id='00000000-0000-4000-8000-000000000c01' or strpos(detail::text,'00000000-0000-4000-8000-000000000c01')>0),',')
  from public.audit_log where id>(select id from marks where label='purge')),
 '00000000-0000-4000-8000-000000000001|11111111-1111-4111-8111-111111111111|pupil id true',
 'the purge writes exactly one audit row, in the school, with the admin as actor and the pupil''s id');
select ok((select bool_and(jsonb_path_exists(detail,'$.** ? (@ == 2)') and jsonb_path_exists(detail,'$.** ? (@ == 3)') and jsonb_path_exists(detail,'$.** ? (@ == 4 || @ == 16)'))
  from public.audit_log where id>(select id from marks where label='purge')),
 'the audit row counts the 2 refs, the 3 notes and the learning rows (4 progress rows, or 16 in all)');
select is((select coalesce(string_agg(m,',' order by m),'') from unnest(array['Test Pupil','qzreasonq','qznoteq','Synthetic','000000000000c01']) m
  where exists(select 1 from public.audit_log a where a.id>(select id from marks where label='purge') and strpos(to_jsonb(a)::text,m)>0)),'',
 'the audit row holds no name, reason, note text or old-system ref');

-- Relief 05:01 P3-1: between the purge and E7's Auth delete, G7 refuses every roster write that would keep or put C1
-- in a class (42501 'Pupil removed'), by the admin or by service_role; taking C1 off a roster still works, and C2 (not
-- purged) is not affected. Before the fix, cases 1, 3 and 4 were 'ok 1'.
select is(pg_temp.g7_cases(),
 '1 admin updates C1''s membership: 42501 Pupil removed ; 2 admin takes C1 off the other class: ok 1 ; '||
 '3 admin adds C1 back: 42501 Pupil removed ; 4 service_role adds C1: 42501 Pupil removed ; '||
 '5 control: admin adds C2: ok 1 ; 6 control: admin updates C2''s membership: ok 1 ; # C1 in 1, C2 in 2',
 'a purged pupil cannot be added to a class or have a membership changed until E7 runs; removal and other pupils are unaffected');
-- A second call for the same pupil, as E7 makes when it retries a failed Auth delete by id (FOUNDATION-CONTRACT
-- K19): nothing is left, so it reports already_purged with zero counts and writes no second audit row.
set local role service_role;
select 1 where set_config('c56.second',pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c01',pg_temp.reason()),true) is null;
reset role;
select is(pg_temp.summary(current_setting('c56.second'))||', audit rows '||(select count(*) from public.audit_log where id>(select id from marks where label='purge')),
 'already_purged=true total=0 nonzero=0, audit rows 1',
 'a second call reports already_purged with zero counts and writes no audit row');
select is(pg_temp.others('00000000-0000-4000-8000-000000000c01')||' # '||pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c01'),
 (select v from saved where label='others')||' # profile=roster_only,student_profiles=1,user_roles=1,class_members=2,attendance=3,homework_scores=1,guardian_links=1,parent_invites=1',
 'a second call changes nothing');
-- A note written after the purge and before E7's Auth delete (that delete then fails on it, and E7 retries): the
-- next call deletes it, reports it and writes one audit row marked repeat; the call after that is a no-op again.
insert into public.teacher_notes(id,org_id,student_id,author_id,body) values
 ('ae000000-0000-4000-8000-000000000c14','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000002','Synthetic note qznoteq 4');
insert into marks select 'late',coalesce(max(id),0) from public.audit_log;
set local role service_role;
select 1 where set_config('c56.late',pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c01',pg_temp.reason()),true) is null;
select 1 where set_config('c56.after',pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c01',pg_temp.reason()),true) is null;
reset role;
select is(pg_temp.summary(current_setting('c56.late'))||' notes='||coalesce(jsonb_path_query_first(current_setting('c56.late')::jsonb,'$.**.teacher_notes')::text,'<none>')
  ||' # audit '||coalesce((select string_agg('repeat='||coalesce(detail->>'repeat','<none>')||' total='||coalesce(detail->>'total','<none>'),',' order by id)
   from public.audit_log where id>(select id from marks where label='late')),'<none>')
  ||' # then '||pg_temp.summary(current_setting('c56.after')),
 'already_purged=false total=1 nonzero=2 notes=1 # audit repeat=true total=1 # then already_purged=true total=0 nonzero=0',
 'a note written between the purge and E7 is deleted by the next call, with one audit row marked repeat');

-- E7: deleting the Auth user now succeeds and cascades the rest. Control: an unpurged pupil's delete is blocked.
select throws_ok($$delete from auth.users where id='00000000-0000-4000-8000-000000000c02'$$,'23503',null,
 'control: without the purge, notes and learning rows block the Auth delete (why K19 runs first)');
select lives_ok($$delete from auth.users where id='00000000-0000-4000-8000-000000000c01'$$,'E7: the purged pupil''s Auth user is deleted, and no FK blocks it');
select is((select count(*)::integer from auth.users where id='00000000-0000-4000-8000-000000000c01')||' / '||pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c01'),
 '0 / profile=none,student_profiles=0,user_roles=0,class_members=0,attendance=0,homework_scores=0,guardian_links=0,parent_invites=0',
 'the cascade removes the profile, memberships, attendance (also the locked meeting''s), star mark, guardian link and invitation');
select is((select string_agg(l.id||'='||l.present||'/'||l.total||'/'||l.status||'/'||(select count(*) from public.attendance a where a.log_id=l.id),',' order by l.id)
  from public.teaching_logs l where l.id::text like '7e000000-0000-4000-8000-000000000c%'),
 '7e000000-0000-4000-8000-000000000c01=2/3/submitted/2,7e000000-0000-4000-8000-000000000c02=1/1/submitted/0',
 'teaching logs keep their present/total counts after the pupil''s attendance rows are gone');
select is(pg_temp.others('00000000-0000-4000-8000-000000000c01'),(select v from saved where label='others'),
 'after E7 nobody else''s rows changed (other pupils'' attendance, rosters, notes and learning rows; sessions; logs)');
-- Locked meeting (Relief 82540-82546): C1 had a mark and a star in a locked meeting. The Auth cascade above removed
-- them through the guard's cascade pass-through; the meeting stays locked, its log keeps its counts, pupil 4's rows
-- stay, and a direct delete of a locked row (not part of a pupil's Auth cascade) is still refused.
select is((select count(*) from public.sessions where id='5f000000-0000-4000-8000-000000000c03' and locked_at is not null and locked_by is not null)||
  ' locked, log='||(select present||'/'||total||'/'||status from public.teaching_logs where id='7f000000-0000-4000-8000-000000000c03')||
  ', attendance='||coalesce((select string_agg(student_id::text,',' order by student_id) from public.attendance where log_id='7f000000-0000-4000-8000-000000000c03'),'<none>')||
  ', stars='||coalesce((select string_agg(student_id::text,',' order by student_id) from public.homework_scores where session_id='5f000000-0000-4000-8000-000000000c03'),'<none>'),
 '1 locked, log=2/2/submitted, attendance=00000000-0000-4000-8000-000000000004, stars=00000000-0000-4000-8000-000000000004',
 'E7 on a pupil with marks in a locked meeting: the meeting stays locked, its log keeps 2/2, and only the other pupil''s mark and star remain');
select throws_ok($$delete from public.attendance where log_id='7f000000-0000-4000-8000-000000000c03' and student_id='00000000-0000-4000-8000-000000000004'$$,
 '55000','Meeting is locked','a direct delete of a mark in a locked meeting is still refused (the guard passes only a pupil''s own Auth cascade)');
select throws_ok($$delete from public.homework_scores where session_id='5f000000-0000-4000-8000-000000000c03' and student_id='00000000-0000-4000-8000-000000000004'$$,
 '55000','Meeting is locked','a direct delete of a star in a locked meeting is still refused (the guard passes only a pupil''s own Auth cascade)');

-- Control for the school check: the other school's admin can purge that school's roster_only pupil.
set local role service_role;
select 1 where set_config('c56.other',pg_temp.purge('00000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-000000000c03','Synthetic request for the other school'),true) is null;
reset role;
select is((case when current_setting('c56.other') like 'error %' then current_setting('c56.other') else 'purged' end)||', refs left '||
  (select count(*) from public.person_refs where source_ref='reg:000000000000c031'),'purged, refs left 0',
 'control: the admin of the other school purges its own roster_only pupil');

-- Undo (p_request NULL, reason 'undo'; R15b #3): undo hands out only pupils with no class membership and no
-- attendance, and the purge checks that again under its locks. C4 has neither and is purged. C5 is the race Relief
-- proved: undo handed C5 out, then C5 joined a class before E7 got there (the membership is added just before the
-- call). C6 has an attendance row only (built with triggers off). Each refused call deletes nothing and writes no
-- audit row, and a purge of C5 by request still goes ahead (the rule is undo's only).
create function pg_temp.account_lock_held(p uuid) returns boolean language sql stable as $t$
 select exists(select 1 from pg_locks l where l.locktype='advisory' and l.pid=pg_backend_pid() and l.granted and l.objsubid=1
  and ((l.classid::text::bigint<<32)|l.objid::text::bigint)=hashtextextended('account-roles:'||p::text,0)) $t$;
insert into public.class_members(org_id,class_id,student_id,joined_at) values
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c05','1998-06-01 02:00Z');
set local session_replication_role = replica;
insert into public.attendance(org_id,log_id,student_id,status,present,comment) values
 ('11111111-1111-4111-8111-111111111111','7e000000-0000-4000-8000-000000000c02','00000000-0000-4000-8000-000000000c06','absent',false,'');
set local session_replication_role = origin;
insert into saved values ('c5',pg_temp.purged_rows('00000000-0000-4000-8000-000000000c05')),('c6',pg_temp.purged_rows('00000000-0000-4000-8000-000000000c06')),
 ('lock4 before',pg_temp.account_lock_held('00000000-0000-4000-8000-000000000c04')::text);
insert into marks select 'undo',coalesce(max(id),0) from public.audit_log;
set local role service_role;
select 1 where set_config('c56.undo5',pg_temp.call('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c05','undo',null),true) is null;
select 1 where set_config('c56.undo6',pg_temp.call('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c06','undo',null),true) is null;
reset role;
select is(current_setting('c56.undo5')||' # '||(pg_temp.purged_rows('00000000-0000-4000-8000-000000000c05')=(select v from saved where label='c5'))
  ||' # '||current_setting('c56.undo6')||' # '||(pg_temp.purged_rows('00000000-0000-4000-8000-000000000c06')=(select v from saved where label='c6'))
  ||' # audit+'||(select count(*) from public.audit_log where id>(select id from marks where label='undo')),
 '55000 Purge blocked # true # 55000 Purge blocked # true # audit+0',
 'an undo refuses a pupil who joined a class since undo handed them out, and one with attendance, with nothing deleted or audited');
set local role service_role;
select 1 where set_config('c56.undo4',pg_temp.call('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c04','undo',null),true) is null;
reset role;
select is(current_setting('c56.undo4')||' # '||pg_temp.purged_rows('00000000-0000-4000-8000-000000000c04')||' # '||
  (select string_agg(coalesce(detail->>'request','<null>')||'/'||coalesce(detail->>'reason','<none>'),',') from public.audit_log
   where id>(select id from marks where label='undo') and entity_id='00000000-0000-4000-8000-000000000c04'),
 'ok # person_refs=0,teacher_notes=0,lesson_progress=0,predictions=0,code_snapshots=0,notebook_entries=0,activity_events=0,xp_ledger=0,inventory=0,world_placements=0,student_achievements=0 # <null>/undo',
 'an undo purges a roster pupil with no membership and no attendance; its audit row has no request number and reason undo');
select is((select v from saved where label='lock4 before')||' -> '||pg_temp.account_lock_held('00000000-0000-4000-8000-000000000c04'),'false -> true',
 'the purge takes the pupil''s account lock (lock_account_roles) and holds it until the transaction ends');
-- Relief 05:01 P3-1, the undo side: after C4's undo and before E7's Auth delete, the admin tries to add C4 to class A.
-- G7 refuses (42501 'Pupil removed'), so E7's retry of the undo still finds no membership and reports already_purged
-- with zero counts and no audit row. Before the fix the add went through and the retry was refused (55000).
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select 1 where set_config('c56.add4',pg_temp.try_sql('insert into public.class_members(org_id,class_id,student_id) values '||
 '(''11111111-1111-4111-8111-111111111111'',''c1000000-0000-4000-8000-000000000001'',''00000000-0000-4000-8000-000000000c04'')'),true) is null;
reset role;
select set_config('request.jwt.claim.sub','',true);
insert into marks select 'retry4',coalesce(max(id),0) from public.audit_log;
set local role service_role;
select 1 where set_config('c56.retry4',pg_temp.undo_call('00000000-0000-4000-8000-000000000c04'),true) is null;
reset role;
select is(current_setting('c56.add4')||' # retry '||pg_temp.summary(current_setting('c56.retry4'))
  ||' # memberships '||(select count(*) from public.class_members where student_id='00000000-0000-4000-8000-000000000c04')
  ||' # audit+'||(select count(*) from public.audit_log where id>(select id from marks where label='retry4')),
 '42501 Pupil removed # retry already_purged=true total=0 nonzero=0 # memberships 0 # audit+0',
 'after an undo, an admin cannot add the pupil to a class, and E7''s retry of the undo reports already_purged');
set local role service_role;
select 1 where set_config('c56.req5',pg_temp.call('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c05','request',pg_temp.req()),true) is null;
reset role;
select is(current_setting('c56.req5')||' # refs '||(select count(*) from public.person_refs where person_id='00000000-0000-4000-8000-000000000c05')
  ||' # memberships '||(select count(*) from public.class_members where student_id='00000000-0000-4000-8000-000000000c05'),
 'ok # refs 0 # memberships 1',
 'a purge of the same pupil by deletion request goes ahead; the membership is left for E7''s cascade');
-- R15b lens N3, from the second transaction of this file (c56_rr): the undo rule must read what was committed when
-- the locks were granted, so an undo runs only in READ COMMITTED, like this file's own transaction, where C4's undo
-- above went ahead. In REPEATABLE READ the same undo of a pupil with no membership and no attendance is refused after
-- the roster check (an unknown pupil still gets 'Roster pupil required'), and a purge by request is not affected.
select is(:'c56_rr'::text,
 'repeatable read: undo 55000 Purge blocked (refs 1, audit+0) | unknown pupil, undo 42501 Roster pupil required | request ok (refs 0)',
 'an undo in a REPEATABLE READ transaction is refused (55000) with nothing deleted or audited; a purge by request is not');
-- R15b recheck P3-2, from the third transaction of this file (c56_ser): SERIALIZABLE reads one snapshot as well, so
-- the same undo is refused there too.
select is(:'c56_ser'::text,
 'serializable: undo 55000 Purge blocked (refs 1, audit+0) | unknown pupil, undo 42501 Roster pupil required | request ok (refs 0)',
 'an undo in a SERIALIZABLE transaction is refused (55000) with nothing deleted or audited; a purge by request is not');
-- Relief 05:01 P3-1, from the same two transactions (c56_rr_g7, c56_ser_g7): G7's mark lookup reads the transaction's
-- snapshot, which in REPEATABLE READ or SERIALIZABLE may predate a purge that committed while G7 waited for its lock,
-- so a roster_only pupil's membership is refused there (55000 'Membership blocked'); an active pupil's is not, and a
-- purge the transaction can see is refused as 'Pupil removed'.
select is(:'c56_rr_g7'::text,
 'repeatable read: roster pupil 55000 Membership blocked | active pupil ok | purged pupil 42501 Pupil removed (C8 memberships 0)',
 'G7 in REPEATABLE READ refuses a roster_only pupil''s membership (55000), not an active pupil''s');
select is(:'c56_ser_g7'::text,
 'serializable: roster pupil 55000 Membership blocked | active pupil ok | purged pupil 42501 Pupil removed (C8 memberships 0)',
 'G7 in SERIALIZABLE refuses a roster_only pupil''s membership (55000), not an active pupil''s');

select * from finish();
rollback;

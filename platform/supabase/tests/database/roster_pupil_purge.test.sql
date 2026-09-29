begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(49);

-- Ops-first migration, C5: purge_roster_pupil (contract K19 in docs/MIGRATION_PLAN.md section 6, as amended by Claude
-- on 29 Sep 20:37; DATA_RULES rules 25 and 31; K21 for errors). Written from the contract, not from the migration.
-- K19: roster_only student only; deletes the pupil's refs, the teacher notes ABOUT the pupil and any learning rows
-- (these are NO ACTION, so E7's Auth delete would fail otherwise); teaching logs keep their present/total counts; one
-- audit row with IDs and counts; E7 then deletes the Auth user, which cascades memberships, attendance, guardian
-- links and parent invitations. Service functions run as service_role only with p_actor re-checked as an active admin
-- of the school (K14 pattern), so a refused actor is asserted as 42501. The contract fixes no SQLSTATE for a refused
-- target or reason, nor the argument types: those accept the plausible refusal codes (42501, 22023, P0002, 55000;
-- 22001/22004/23514 for the reason) and anything else, including no error, fails.
-- Two behaviours E7 is built against come from platform/docs/FOUNDATION-CONTRACT.md K19 and are asserted exactly: a
-- staff reference to the pupil stops the purge with 55000 before anything changes, and a repeat call with nothing
-- left returns already_purged true with zero counts and writes no audit row (a repeat that finds new rows deletes
-- them and writes one audit row marked repeat).
-- The reason bounds (1-500) come from MIGRATION_CORE_DESIGN r2 section 3.6.
-- Seed people: 1 admin A (+teacher), 2 teacher of class A, 3 teacher of other class, 4 and 5 active pupils,
-- 6 parent A, 7 frozen admin, 8 admin B, 9 pupil B. Synthetic fixtures use ...0c0x ids: C1 the pupil to purge,
-- C2 another roster_only pupil of school A, C3 a roster_only pupil of school B. Everything rolls back.

-- p_request's type is not in the contract: a uuid, a number or a text request number, whichever the function takes.
create function pg_temp.req() returns text language sql stable as $t$
 select case when t in ('uuid'::regtype) then 'd0000000-0000-4000-8000-000000000c01'
  when t in ('smallint'::regtype,'integer'::regtype,'bigint'::regtype,'numeric'::regtype) then '1001' else 'DR-0001' end
 from (select (select a.t from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   cross join lateral unnest(coalesce(p.proallargtypes,p.proargtypes::oid[])::regtype[],p.proargnames) a(t,nm)
   where n.nspname='public' and p.proname='purge_roster_pupil' and a.nm='p_request' limit 1) t) x
$t$;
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
 foreach t in array array['student_profiles','user_roles','class_members','attendance','guardian_links','parent_invites'] loop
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
  ('guardian_links','student_id'),('parent_invites','student_id'),('profiles','id'),('student_profiles','user_id'),('user_roles','user_id'),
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
-- off, like the guardian-link fixture (G1/G3 keep a roster_only pupil out of every staff column, so no server path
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
   execute 'set local session_replication_role = replica';
   execute format('update %s t set (%s)=(select %s from public.profiles p where p.id=$1) where t.ctid=(select x.ctid from %s x order by (%s) is not null desc%s limit 1)',
    r.tbl,r.setcols,r.refcols,r.tbl,r.setcols,case when r.has_org then ', x.org_id is distinct from $2' else '' end)
    using '00000000-0000-4000-8000-000000000c01'::uuid,'11111111-1111-4111-8111-111111111111'::uuid;
   get diagnostics n = row_count;
   execute 'set local session_replication_role = origin';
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
-- student_profiles that does not cascade. K19 deletes all ten tables; a new one fails here until K19 handles it.
select is((select string_agg(x,',' order by x collate "C") from (select c.conrelid::regclass::text||'('||
  (select string_agg(a.attname,',' order by k.i) from unnest(c.conkey) with ordinality k(n,i) join pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.n)||')/'||c.confdeltype::text x
  from pg_constraint c where c.contype='f' and c.confrelid='public.student_profiles'::regclass and c.confdeltype<>'c') s),
 'activity_events(org_id,student_id)/a,code_snapshots(org_id,student_id)/a,inventory(org_id,student_id)/a,lesson_progress(org_id,student_id)/a,'||
 'notebook_entries(org_id,student_id)/a,predictions(org_id,student_id)/a,student_achievements(org_id,student_id)/a,teacher_notes(org_id,student_id)/a,'||
 'world_placements(org_id,student_id)/a,xp_ledger(org_id,student_id)/a',
 'pin: exactly these ten pupil-side FKs on student_profiles block a delete, and K19 clears them');
-- Pin 2: every FK on profiles that does not cascade is a staff column (a roster_only pupil holds only the student
-- role, so none can point at one). The list is the Phase 2 staff list (design r2 3.6) plus Relief's R5 migration_runs.
select is((select coalesce(string_agg(x,',' order by x collate "C"),'') from (select c.conrelid::regclass::text||'('||
  (select string_agg(a.attname,',' order by k.i) from unnest(c.conkey) with ordinality k(n,i) join pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.n)||')' x
  from pg_constraint c where c.contype='f' and c.confrelid='public.profiles'::regclass and c.confdeltype<>'c') s
  where x not in ('classes(org_id,teacher_id)','classes(org_id,declined_by)','sessions(org_id,teacher_id)','sessions(org_id,created_by)',
   'teaching_logs(org_id,author_id)','teaching_logs(org_id,reviewed_by)','payouts(org_id,teacher_id)','pay_rates(org_id,confirmed_by)',
   'pay_periods(org_id,locked_by)','parent_invites(org_id,created_by)','teacher_notes(org_id,author_id)',
   'import_private.import_batches(org_id,created_by)','import_private.import_staging(org_id,updated_by)','import_private.migration_runs(org_id,created_by)')),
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
   and not (n.nspname='auth' and c.confdeltype='n')) s),'none')
  ||'; reaches '||(select count(*) from pg_temp.e7_closure() e where e in ('public.profiles'::regclass,'public.student_profiles'::regclass,
   'public.user_roles'::regclass,'public.person_refs'::regclass,'public.class_members'::regclass,'public.attendance'::regclass,
   'public.guardian_links'::regclass,'public.parent_invites'::regclass)),
 'blocking: none; reaches 8',
 'pin: no FK into the rest of E7''s cascade (roles, refs, memberships, attendance, links, invitations, Auth rows) blocks it');
-- Pin 6: no trigger fires on DELETE in that closure (one that raises, or writes a row that points back, would block
-- E7 in the same way).
select is((select coalesce(string_agg(tg.tgrelid::regclass::text||'.'||tg.tgname,',' order by tg.tgrelid::regclass::text collate "C",tg.tgname),'none')
  from pg_trigger tg where tg.tgrelid in (select pg_temp.e7_closure()) and not tg.tgisinternal and (tg.tgtype::integer & 8)<>0),'none',
 'pin: no trigger fires on DELETE in E7''s cascade');

-- Fixtures (owner-level code, like record_people_without_login and add_class_members_by_ref would leave them).
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,phone,banned_until,created_at,updated_at)
select '00000000-0000-0000-0000-000000000000',('00000000-0000-4000-8000-'||lpad(n,12,'0'))::uuid,'authenticated','authenticated',
 'a0000000-0000-4000-8000-'||lpad(n,12,'0')||'@nologin.algorithmics.invalid','$2a$10$synthetic.hash.'||n,null,null,now()+interval '100 years',now(),now()
from unnest(array['c01','c02','c03']) n;
insert into public.profiles(id,org_id,display_name,status) values
 ('00000000-0000-4000-8000-000000000c01','11111111-1111-4111-8111-111111111111','Test Pupil C1','roster_only'),
 ('00000000-0000-4000-8000-000000000c02','11111111-1111-4111-8111-111111111111','Test Pupil C2','roster_only'),
 ('00000000-0000-4000-8000-000000000c03','22222222-2222-4222-8222-222222222222','Test Pupil C3','roster_only');
insert into public.student_profiles(user_id,org_id,username) select id,org_id,null from public.profiles where id in
 ('00000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000c02','00000000-0000-4000-8000-000000000c03');
insert into public.user_roles(user_id,org_id,role) select id,org_id,'student' from public.profiles where id in
 ('00000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000c02','00000000-0000-4000-8000-000000000c03');
insert into public.person_refs(org_id,source_ref,person_id) values
 ('11111111-1111-4111-8111-111111111111','reg:000000000000c011','00000000-0000-4000-8000-000000000c01'),
 ('11111111-1111-4111-8111-111111111111','reg:000000000000c012','00000000-0000-4000-8000-000000000c01'),
 ('11111111-1111-4111-8111-111111111111','reg:000000000000c021','00000000-0000-4000-8000-000000000c02'),
 ('22222222-2222-4222-8222-222222222222','reg:000000000000c031','00000000-0000-4000-8000-000000000c03');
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
-- Teacher notes: three about C1 (two authors), one about C2, one about pupil 4.
insert into public.teacher_notes(id,org_id,student_id,author_id,body) values
 ('ae000000-0000-4000-8000-000000000c11','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000002','Synthetic note qznoteq 1'),
 ('ae000000-0000-4000-8000-000000000c12','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000002','Synthetic note qznoteq 2'),
 ('ae000000-0000-4000-8000-000000000c13','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c01','00000000-0000-4000-8000-000000000003','Synthetic note qznoteq 3'),
 ('ae000000-0000-4000-8000-000000000c21','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000c02','00000000-0000-4000-8000-000000000002','Synthetic note about C2'),
 ('ae000000-0000-4000-8000-000000000c41','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000002','Synthetic note about pupil 4');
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
-- Base rows for the staff-refusal cases, in staff tables the seed may leave empty (a declined class, pay, imports, and
-- Relief's migration_runs once R5 is applied). They point at staff, never at a pupil.
insert into public.classes(id,org_id,name,teacher_id,status,needs_admin_review,declined_at,declined_by,decline_reason) values
 ('c1000000-0000-4000-8000-000000000c01','11111111-1111-4111-8111-111111111111','Synthetic declined class','00000000-0000-4000-8000-000000000002',
  'archived',true,'1998-05-01 02:00Z','00000000-0000-4000-8000-000000000001','Synthetic decline');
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
set local session_replication_role = origin;
select is(pg_temp.purged_rows('00000000-0000-4000-8000-000000000c01')||' / '||pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c01'),
 'person_refs=2,teacher_notes=3,lesson_progress=4,predictions=1,code_snapshots=1,notebook_entries=1,activity_events=1,xp_ledger=5,inventory=1,world_placements=1,student_achievements=1'||
 ' / profile=roster_only,student_profiles=1,user_roles=1,class_members=2,attendance=2,guardian_links=1,parent_invites=1',
 'fixture: the pupil to purge has refs, notes, learning rows, memberships, attendance, a link and an invitation');
insert into saved values ('others',pg_temp.others('00000000-0000-4000-8000-000000000c01')),
 ('c1',pg_temp.purged_rows('00000000-0000-4000-8000-000000000c01')||' / '||pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c01')),
 ('c3',pg_temp.purged_rows('00000000-0000-4000-8000-000000000c03')||' / '||pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c03'));
insert into marks select 'refusals',coalesce(max(id),0) from public.audit_log;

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
reset role;
select is((select pg_temp.purged_rows('00000000-0000-4000-8000-000000000c01')||' / '||pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c01')
  ||' # '||pg_temp.purged_rows('00000000-0000-4000-8000-000000000c03')||' / '||pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c03')
  ||' # audit+'||(select count(*) from public.audit_log where id>(select id from marks where label='refusals'))
  ||' # others '||(pg_temp.others('00000000-0000-4000-8000-000000000c01')=(select v from saved where label='others'))),
 (select v from saved where label='c1')||' # '||(select v from saved where label='c3')||' # audit+0 # others true',
 'refused calls deleted nothing, changed nobody else''s rows and wrote no audit row');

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
 'ae000000-0000-4000-8000-000000000c21,ae000000-0000-4000-8000-000000000c41','notes about other pupils stay');
select is(pg_temp.purged_rows('00000000-0000-4000-8000-000000000c02')||' # '||(select string_agg(source_ref,',' order by source_ref) from public.person_refs where source_ref like 'reg:000000000000c0%'),
 'person_refs=1,teacher_notes=1,lesson_progress=1,predictions=0,code_snapshots=0,notebook_entries=1,activity_events=0,xp_ledger=1,inventory=1,world_placements=1,student_achievements=0'||
 ' # reg:000000000000c021,reg:000000000000c031','another pupil''s refs, notes and learning rows stay');
select is((select string_agg(l.id||'='||l.present||'/'||l.total||'/'||l.status,',' order by l.id)||' sessions='||(select count(*) from public.sessions s where s.id::text like '5e000000-0000-4000-8000-000000000c%')
  from public.teaching_logs l where l.id::text like '7e000000-0000-4000-8000-000000000c%'),
 '7e000000-0000-4000-8000-000000000c01=2/3/submitted,7e000000-0000-4000-8000-000000000c02=1/1/submitted sessions=2',
 'the class sessions and teaching logs stay, with their present/total counts');
select is(pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c01'),
 'profile=roster_only,student_profiles=1,user_roles=1,class_members=2,attendance=2,guardian_links=1,parent_invites=1',
 'the pupil record, memberships, attendance, link and invitation are left for E7''s cascade');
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

-- A second call for the same pupil, as E7 makes when it retries a failed Auth delete by id (FOUNDATION-CONTRACT
-- K19): nothing is left, so it reports already_purged with zero counts and writes no second audit row.
set local role service_role;
select 1 where set_config('c56.second',pg_temp.purge('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000c01',pg_temp.reason()),true) is null;
reset role;
select is(pg_temp.summary(current_setting('c56.second'))||', audit rows '||(select count(*) from public.audit_log where id>(select id from marks where label='purge')),
 'already_purged=true total=0 nonzero=0, audit rows 1',
 'a second call reports already_purged with zero counts and writes no audit row');
select is(pg_temp.others('00000000-0000-4000-8000-000000000c01')||' # '||pg_temp.cascade_rows('00000000-0000-4000-8000-000000000c01'),
 (select v from saved where label='others')||' # profile=roster_only,student_profiles=1,user_roles=1,class_members=2,attendance=2,guardian_links=1,parent_invites=1',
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
 '0 / profile=none,student_profiles=0,user_roles=0,class_members=0,attendance=0,guardian_links=0,parent_invites=0',
 'the cascade removes the profile, memberships, attendance, guardian link and invitation');
select is((select string_agg(l.id||'='||l.present||'/'||l.total||'/'||l.status||'/'||(select count(*) from public.attendance a where a.log_id=l.id),',' order by l.id)
  from public.teaching_logs l where l.id::text like '7e000000-0000-4000-8000-000000000c%'),
 '7e000000-0000-4000-8000-000000000c01=2/3/submitted/2,7e000000-0000-4000-8000-000000000c02=1/1/submitted/0',
 'teaching logs keep their present/total counts after the pupil''s attendance rows are gone');
select is(pg_temp.others('00000000-0000-4000-8000-000000000c01'),(select v from saved where label='others'),
 'after E7 nobody else''s rows changed (other pupils'' attendance, rosters, notes and learning rows; sessions; logs)');

-- Control for the school check: the other school's admin can purge that school's roster_only pupil.
set local role service_role;
select 1 where set_config('c56.other',pg_temp.purge('00000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-000000000c03','Synthetic request for the other school'),true) is null;
reset role;
select is((case when current_setting('c56.other') like 'error %' then current_setting('c56.other') else 'purged' end)||', refs left '||
  (select count(*) from public.person_refs where source_ref='reg:000000000000c031'),'purged, refs left 0',
 'control: the admin of the other school purges its own roster_only pupil');

select * from finish();
rollback;

-- C4 (K20): profiles.must_change_password and its service functions (migration 20260930050000). Synthetic seed only:
-- org A 111..., org B 222...; 001 admin+teacher A, 002 teacher A, 003 teacher A (other class), 005 ready student,
-- 006 parent A, 007 frozen admin+teacher A, 008 admin+teacher B, 011 flagged first-sign-in teacher A (seed 10_core).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Disposable Auth users: 921 a new teacher (provisioned below), 922 an admin of school A (becomes admin+teacher),
-- 923 a roster_only pupil of school A, 924 a teacher of school B, 925 a paused ('frozen') teacher of school A.
insert into auth.users(instance_id,id,aud,role,email,created_at,updated_at)
select '00000000-0000-0000-0000-000000000000',('00000000-0000-4000-8000-000000000'||n)::uuid,'authenticated','authenticated','test.c4.'||n||'@example.test',now(),now()
from unnest(array['921','922','923','924','925']) n;
insert into public.profiles(id,org_id,display_name) values
 ('00000000-0000-4000-8000-000000000922','11111111-1111-4111-8111-111111111111','Test Admin 922'),
 ('00000000-0000-4000-8000-000000000924','22222222-2222-4222-8222-222222222222','Test Teacher 924');
insert into public.profiles(id,org_id,display_name,status) values
 ('00000000-0000-4000-8000-000000000923','11111111-1111-4111-8111-111111111111','Test Pupil 923','roster_only'),
 ('00000000-0000-4000-8000-000000000925','11111111-1111-4111-8111-111111111111','Test Teacher 925','frozen');
insert into public.user_roles(user_id,org_id,role) values
 ('00000000-0000-4000-8000-000000000922','11111111-1111-4111-8111-111111111111','admin'),
 ('00000000-0000-4000-8000-000000000923','11111111-1111-4111-8111-111111111111','student'),
 ('00000000-0000-4000-8000-000000000924','22222222-2222-4222-8222-222222222222','teacher'),
 ('00000000-0000-4000-8000-000000000925','11111111-1111-4111-8111-111111111111','teacher');

-- State independence (Relief's 1 Oct QA batch 1): the shared demo DB is used, never reset, and keeps every audit row.
-- (a) The flagged first-sign-in teacher 011 is put in place exactly as seed 10_core has it: a no-op on a fresh seed, and
--     on a demo DB that predates the seed (or where 011 was used) it is created or re-flagged; rolled back either way.
-- (b) Every audit read below counts only rows written after this watermark, i.e. by this test.
-- (c) Flag checks over all accounts are limited to the seeded and fixture accounts (pg_temp.c4_known).
insert into auth.users(instance_id,id,aud,role,email,created_at,updated_at)
values('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000011','authenticated','authenticated','demo.teacher.first@example.test',now(),now())
on conflict (id) do nothing;
insert into public.profiles(id,org_id,display_name,status,must_change_password)
values('00000000-0000-4000-8000-000000000011','11111111-1111-4111-8111-111111111111','Demo Teacher First','active',true)
on conflict (id) do update set display_name='Demo Teacher First', status='active', must_change_password=true;
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000011','11111111-1111-4111-8111-111111111111','teacher')
on conflict do nothing;
select set_config('test.audit_from',coalesce((select max(id) from public.audit_log),0)::text,true);
create function pg_temp.c4_known(p uuid) returns boolean language sql stable as
 $$ select p in (select ('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid from generate_series(1,11) n
    union all select ('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid from generate_series(921,925) n) $$;
create function pg_temp.c4_new(p bigint) returns boolean language sql stable as
 $$ select p > current_setting('test.audit_from')::bigint $$;
-- The seeded accounts' flags as the seed has them: only 011 flagged (an admin's New card on the shared demo raises one).
update public.profiles set must_change_password=false
 where must_change_password and id<>'00000000-0000-4000-8000-000000000011' and pg_temp.c4_known(id);

-- 1. The column.
select col_type_is('public','profiles','must_change_password','boolean','must_change_password is boolean');
select col_not_null('public','profiles','must_change_password','must_change_password is not null');
select col_default_is('public','profiles','must_change_password','false','must_change_password defaults to false');
select is((select string_agg(id::text,',') from public.profiles where must_change_password and pg_temp.c4_known(id)),'00000000-0000-4000-8000-000000000011',
 'no backfill: of the seeded and fixture accounts only the synthetic first-sign-in teacher is flagged');

-- 2. No browser role can write the flag (PostgREST): no INSERT or UPDATE on the table or the column.
select is((select string_agg(r||':'||p,',' order by r,p) from unnest(array['anon','authenticated']) r cross join unnest(array['INSERT','UPDATE']) p
 where has_column_privilege(r,'public.profiles','must_change_password',p) or has_table_privilege(r,'public.profiles',p)),null,
 'anon and authenticated have no INSERT or UPDATE on profiles or on must_change_password');
select ok(not has_column_privilege('anon','public.profiles','must_change_password','SELECT'),'anon cannot read the flag');
-- 2b. The fingerprints of started changes (Relief's P2 #1): no API role reaches the schema or the table, not even
-- service_role (which bypasses RLS); RLS is on with no policy, so only the definer functions (the owner) use it.
select ok(not exists(select 1 from unnest(array['anon','authenticated','service_role']) r where has_schema_privilege(r,'staff_password_private','usage')),
 'no API role has USAGE on staff_password_private');
select ok(not exists(select 1 from unnest(array['anon','authenticated','service_role']) r
 cross join unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p
 where has_table_privilege(r,'staff_password_private.change_fingerprints',p)),'no API role has any privilege on change_fingerprints');
select ok((select relrowsecurity from pg_class where oid='staff_password_private.change_fingerprints'::regclass),'change_fingerprints has RLS enabled');
select is((select count(*)::integer from pg_policies where schemaname='staff_password_private'),0,'and no policy: nobody but its owner reads it');
select is((select string_agg(column_name||':'||data_type,',' order by ordinal_position) from information_schema.columns
 where table_schema='staff_password_private' and table_name='change_fingerprints'),
 'user_id:uuid,started:bigint,fingerprint:text,created_at:timestamp with time zone','an ID, the started row, an md5 and a time; never a password or a hash');

-- 3. Reads: the person and an admin of the school; nobody else.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000011',true);
set local role authenticated;
select is((select must_change_password from public.profiles where id=auth.uid()),true,'a flagged teacher reads the own flag');
select throws_ok($$update public.profiles set must_change_password=false where id=auth.uid()$$,'42501',null,'a flagged teacher cannot clear the own flag directly');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$update public.profiles set must_change_password=true where id=auth.uid()$$,'42501',null,'a teacher cannot set the own flag directly');
select throws_ok($$insert into public.profiles(id,org_id,display_name,must_change_password) values(auth.uid(),public.current_org(),'x',false)$$,'42501',null,
 'a teacher cannot insert a profile row with the flag');
select is((select count(*)::integer from public.profiles where id='00000000-0000-4000-8000-000000000011'),0,'a second teacher reads no row of the flagged teacher');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000011'),true,'an admin of the school reads the flag');
reset role;
select set_config('request.jwt.claim.sub','',true);


-- 4. Function privileges: the seven service functions for service_role only, the admin list for authenticated only,
-- the six helpers for no API role; all SECURITY DEFINER with search_path=pg_catalog. The reads are STABLE; the gate
-- writes its try row, so it is VOLATILE (Relief's P3 #4).
select is((select string_agg(f||':'||r,',' order by f,r) from unnest(array[
  'public.mark_staff_password_temporary(uuid,uuid)','public.staff_password_reset_done(uuid,uuid,bigint)',
  'public.own_password_gate(uuid)','public.own_password_refused(uuid)','public.own_password_changed(uuid)',
  'public.own_password_change_started(uuid,bigint)','public.own_password_change_failed(uuid)',
  'public.provision_teacher_record(uuid,uuid,text)','public.staff_password_pending()','public.own_password_staff_org(uuid)',
  'public.own_password_change_open(uuid,uuid,interval)','public.own_password_lock(uuid)','public.own_password_reset_state(uuid,uuid)',
  'public.own_password_gate_state(uuid,uuid)','public.own_password_hash_print(uuid)']) f
 cross join unnest(array['anon','authenticated','service_role']) r where has_function_privilege(r,f::regprocedure,'EXECUTE')),
 'public.mark_staff_password_temporary(uuid,uuid):service_role,public.own_password_change_failed(uuid):service_role,'
 ||'public.own_password_change_started(uuid,bigint):service_role,public.own_password_changed(uuid):service_role,public.own_password_gate(uuid):service_role,'
 ||'public.own_password_refused(uuid):service_role,public.provision_teacher_record(uuid,uuid,text):service_role,public.staff_password_pending():authenticated,'
 ||'public.staff_password_reset_done(uuid,uuid,bigint):service_role',
 'service functions: service_role only; staff_password_pending: authenticated only; the six helpers: no API role');
select is((select count(*)::integer from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname in ('mark_staff_password_temporary','staff_password_reset_done','own_password_gate','own_password_refused',
  'own_password_changed','own_password_change_started','own_password_change_failed','own_password_change_open','own_password_lock',
  'own_password_reset_state','own_password_staff_org','staff_password_pending','provision_teacher_record','own_password_gate_state','own_password_hash_print')
  and p.prosecdef and p.proconfig @> array['search_path=pg_catalog']),15,'all fifteen are SECURITY DEFINER with search_path=pg_catalog');
select is((select string_agg(p.proname||':'||p.provolatile::text,',' order by p.proname) from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname in ('staff_password_pending','own_password_gate','own_password_change_open','own_password_staff_org',
  'own_password_reset_state','own_password_changed','own_password_change_started','own_password_change_failed','own_password_refused',
  'mark_staff_password_temporary','staff_password_reset_done','own_password_gate_state','own_password_hash_print')),
 'mark_staff_password_temporary:v,own_password_change_failed:v,own_password_change_open:s,own_password_change_started:v,own_password_changed:v,'
 ||'own_password_gate:v,own_password_gate_state:s,own_password_hash_print:s,own_password_refused:v,own_password_reset_state:s,own_password_staff_org:s,'
 ||'staff_password_pending:s,staff_password_reset_done:v',
 'the reads are STABLE (staff_password_pending and the helpers); the writers, the gate included, are VOLATILE');
select is(pg_catalog.pg_get_function_result('public.staff_password_pending()'::regprocedure),'TABLE(user_id uuid, display_name text)',
 'the admin list returns an ID and a name only');
select is(pg_catalog.pg_get_function_result('public.mark_staff_password_temporary(uuid,uuid)'::regprocedure),'bigint',
 'a reset returns its audit row ID (for staff_password_reset_done)');
-- Test helpers (rolled back with the rest): the newest reset row of a person; what the gate reports without writing
-- its try row (school A); what Auth does when it applies a new password (a new hash); a started change written
-- directly with a given age and a fingerprint of a hash from before it (as own_password_change_started keeps it);
-- the number of a person's attempt rows; whether this session holds a person's account lock.
create function pg_temp.c4_last_reset(p uuid) returns bigint language sql as
 $$ select max(id) from public.audit_log where action='account.password_reset' and entity_id=p::text $$;
create function pg_temp.c4_state(p uuid) returns jsonb language sql as
 $$ select public.own_password_gate_state(p,'11111111-1111-4111-8111-111111111111') $$;
create function pg_temp.c4_auth_update(p uuid) returns void language sql as
 $$ update auth.users set encrypted_password='$2a$10$c4test.'||md5(clock_timestamp()::text||random()::text) where id=p $$;
create function pg_temp.c4_start(p uuid, o uuid, age interval) returns bigint language plpgsql as $f$
declare v bigint;
begin
 insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
 values(o,p,'account.password_change_started','profiles',p::text,now()-age) returning id into v;
 insert into staff_password_private.change_fingerprints(user_id,started,fingerprint) values(p,v,md5('c4 hash before the start'))
 on conflict(user_id) do update set started=excluded.started,fingerprint=excluded.fingerprint;
 return v;
end $f$;
create function pg_temp.c4_attempts(p uuid) returns integer language sql as
 $$ select count(*)::integer from public.audit_log where action='account.password_change_attempt' and entity_id=p::text and pg_temp.c4_new(id) $$;
create function pg_temp.c4_holds_lock(p uuid) returns boolean language sql as
 $$ select exists(select 1 from pg_locks l where l.locktype='advisory' and l.pid=pg_backend_pid() and l.objsubid=1
    and ((l.classid::bigint<<32)|l.objid::bigint)=hashtextextended('account-roles:'||p::text,0)) $$;

-- 5. provision_teacher_record: a new account starts flagged; an existing adult who also starts teaching does not, and
-- an existing flag is kept.
select lives_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000921','Aaa Test Teacher 921')$$,
 'an admin provisions a new teacher');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000921'),true,'a new teacher account is flagged');
select lives_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000922','Ignored Name')$$,
 'an existing admin of the school also becomes a teacher');
select is((select must_change_password::text||'|'||display_name from public.profiles where id='00000000-0000-4000-8000-000000000922'),'false|Test Admin 922',
 'an existing adult who gains the teacher role is not flagged, and keeps the name');
update public.profiles set must_change_password=true where id='00000000-0000-4000-8000-000000000922';
select lives_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000922','Ignored Name')$$,
 'provisioning an existing flagged adult again');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000922'),true,'provisioning never clears an existing flag');
update public.profiles set must_change_password=false where id='00000000-0000-4000-8000-000000000922';

-- 6. mark_staff_password_temporary: every wrong actor or target is refused with one fixed message, and changes nothing.
select throws_ok(format($$select public.mark_staff_password_temporary(%L,%L)$$,c.actor,c.target),'42501','Account access denied',c.label)
from (values
 ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','a teacher cannot reset a teacher'),
 ('00000000-0000-4000-8000-000000000007','00000000-0000-4000-8000-000000000003','a frozen admin cannot reset a teacher'),
 ('00000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-000000000003','an admin of another school cannot reset a teacher'),
 ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001','an admin cannot reset the own password this way'),
 ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000922','an admin cannot reset another admin (admin+teacher)'),
 ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005','an admin cannot reset a student this way'),
 ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000006','an admin cannot reset a parent this way'),
 ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000923','an admin cannot reset a roster_only pupil'),
 ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000924','an admin cannot reset a teacher of another school'),
 ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000999','an unknown account is refused the same way'),
 ('00000000-0000-4000-8000-000000000001',null,'a missing account is refused the same way')) c(actor,target,label);
-- (A paused teacher, which this file refused until Claude's 07:50 decision, now gets a new card: section 6b.)
-- Server code can give a pupil's login the teacher role too (nothing in user_roles refuses it); such a login is still a
-- pupil's, so its password is never reset through the staff path.
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','teacher');
select throws_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005')$$,
 '42501','Account access denied','an admin cannot reset a pupil who also holds the teacher role');
delete from public.user_roles where user_id='00000000-0000-4000-8000-000000000005' and role='teacher';
select is((select count(*)::integer from public.profiles where must_change_password and pg_temp.c4_known(id)),2,'the refusals flagged nobody');
select is((select count(*)::integer from public.audit_log where action='account.password_reset' and pg_temp.c4_new(id)),0,'the refusals wrote no audit row');
create temp table c4_reset on commit drop as
 select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002') as id;
select is((select id from c4_reset),pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002'),
 'an admin marks a teacher of the school for a new card, and gets the reset row ID');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000002'),true,'the teacher is flagged');
select is((select string_agg(org_id||'|'||actor_id||'|'||entity||'|'||entity_id||'|'||detail::text,',') from public.audit_log where action='account.password_reset' and pg_temp.c4_new(id)),
 '11111111-1111-4111-8111-111111111111|00000000-0000-4000-8000-000000000001|profiles|00000000-0000-4000-8000-000000000002|{}',
 'one audit row, IDs only');
-- The reset is PENDING until reset-staff-password records that Auth accepted the card: no change may start meanwhile
-- (the password the card replaces may still pass the current-password check), and the gate writes no try row.
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')-'allowed'-'change_open',
 jsonb_build_object('reset_pending',true,'reset',(select id from c4_reset)),'the gate reports the pending reset and its ID');
select is(pg_temp.c4_attempts('00000000-0000-4000-8000-000000000002'),0,'a gate that reports a pending reset writes no try row (no password is checked)');
select throws_ok(format($$select public.own_password_change_started(%L,%s)$$,'00000000-0000-4000-8000-000000000002',(select id from c4_reset)),
 '55000','Password reset since the check','no change starts while a reset is pending');
-- staff_password_reset_done: only the actor's reset row of that person; one fixed message for every other case.
select throws_ok(format($$select public.staff_password_reset_done(%L,%L,%s)$$,c.actor,c.target,coalesce(c.reset::text,'null')),'22023','Unknown password reset',c.label)
from (values
 ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003',(select id from c4_reset),'the reset of another person'),
 ('00000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-000000000002',(select id from c4_reset),'the reset of another admin'),
 ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',coalesce((select max(id) from public.audit_log where action<>'account.password_reset'),0),'a row that is no reset'),
 ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',null,'no reset ID'),
 ('00000000-0000-4000-8000-000000000001',null,(select id from c4_reset),'no person')) c(actor,target,reset,label);
select is((select count(*)::integer from public.audit_log where action='account.password_reset_done' and pg_temp.c4_new(id)),0,'those refusals wrote nothing');
select lives_ok(format($$select public.staff_password_reset_done(%L,%L,%s)$$,'00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',(select id from c4_reset)),
 'reset-staff-password records that Auth accepted the card');
select lives_ok(format($$select public.staff_password_reset_done(%L,%L,%s)$$,'00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',(select id from c4_reset)),
 'a repeat is accepted');
select is((select string_agg(org_id||'|'||actor_id||'|'||entity_id||'|'||detail::text,',') from public.audit_log where action='account.password_reset_done' and pg_temp.c4_new(id)),
 '11111111-1111-4111-8111-111111111111|00000000-0000-4000-8000-000000000001|00000000-0000-4000-8000-000000000002|'||jsonb_build_object('reset',(select id from c4_reset))::text,
 'one done row, naming the reset by its ID (a repeat writes nothing)');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000002')->'reset_pending','false'::jsonb,'the reset is no longer pending');

-- 6b. A paused teacher gets a new card too (Claude's decision, TEAM_CHAT 30 Sep 07:50: a lost phone is paused, then
-- New card, then Resume). 925: a teacher of school A with the profile 'frozen' (freeze-account also bans the Auth
-- user; the database never sees the ban, and reset-staff-password never lifts it). A pause opens nothing else.
select throws_ok(format($$select public.mark_staff_password_temporary(%L,%L)$$,c.actor,c.target),'42501','Account access denied',c.label)
from (values
 ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000007','a paused admin+teacher is still refused (admins get no card here)'),
 ('00000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-000000000925','an admin of another school cannot reset a paused teacher'),
 ('00000000-0000-4000-8000-000000000925','00000000-0000-4000-8000-000000000925','a paused teacher cannot reset anyone, the own account included'),
 ('00000000-0000-4000-8000-000000000007','00000000-0000-4000-8000-000000000925','a paused admin cannot reset a paused teacher')) c(actor,target,label);
update public.profiles set status='frozen' where id='00000000-0000-4000-8000-000000000924';
select throws_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000924')$$,
 '42501','Account access denied','a paused teacher of another school is refused');
update public.profiles set status='active' where id='00000000-0000-4000-8000-000000000924';
-- (roster_only, which can never become 'frozen', stays refused: section 6.)
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000925','11111111-1111-4111-8111-111111111111','student');
select throws_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000925')$$,
 '42501','Account access denied','a paused teacher who also holds the student role is refused');
delete from public.user_roles where user_id='00000000-0000-4000-8000-000000000925' and role='student';
select is((select count(*)::integer from public.audit_log where action='account.password_reset' and entity_id<>'00000000-0000-4000-8000-000000000002' and pg_temp.c4_new(id)),0,
 'those refusals wrote no reset row');
create temp table c4_paused_reset on commit drop as
 select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000925') as id;
select is((select id from c4_paused_reset),pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000925'),
 'an admin gives a paused teacher a new card, and gets the reset row ID');
select is((select must_change_password::text||'|'||status from public.profiles where id='00000000-0000-4000-8000-000000000925'),'true|frozen',
 'the flag is raised and the pause stays (Resume is its own step)');
select lives_ok(format($$select public.staff_password_reset_done(%L,%L,%s)$$,'00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000925',
 (select id from c4_paused_reset)),'reset-staff-password records that Auth took the paused teacher''s card');
select throws_ok($$select public.own_password_gate('00000000-0000-4000-8000-000000000925')$$,'42501','Staff account required',
 'while paused, the teacher still cannot start a change');
update public.profiles set status='active' where id='00000000-0000-4000-8000-000000000925'; -- Resume (freeze-account also lifts the ban)
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000925')-'change_open'-'reset',jsonb_build_object('allowed',true,'reset_pending',false),
 'after Resume the forced change with the card may start');
update public.profiles set status='frozen' where id='00000000-0000-4000-8000-000000000925'; -- paused again, for the list in section 9

-- 7. own_password_gate and own_password_refused: staff only. The gate takes the account lock, then counts, and writes
-- one 'account.password_change_attempt' row for each password check it lets go on (Relief's P3 #4), none when it
-- blocks or a reset is pending. Per person in 15 minutes and after the newest reset: 4 wrong passwords still pass, the
-- 5th blocks, where a try with no started row after it counts as wrong (security review of 31f699e) and refusal rows
-- are the floor; 10 tries (attempt rows) pass, then the gate blocks.
select throws_ok(format($$select public.own_password_gate(%L)$$,u),'42501','Staff account required','the gate refuses '||l)
from (values ('00000000-0000-4000-8000-000000000005','a student'),('00000000-0000-4000-8000-000000000006','a parent'),
 ('00000000-0000-4000-8000-000000000007','a frozen admin'),('00000000-0000-4000-8000-000000000923','a roster_only pupil'),
 ('00000000-0000-4000-8000-000000000999','an unknown account')) v(u,l);
select throws_ok(format($$select public.%s(%L%s)$$,f,u,case f when 'own_password_change_started' then ',null' else '' end),'42501','Staff account required',f||' is only for staff: '||l)
from unnest(array['own_password_refused','own_password_change_started','own_password_change_failed','own_password_changed']) f
cross join (values ('00000000-0000-4000-8000-000000000005','a student'),('00000000-0000-4000-8000-000000000006','a parent'),
 ('00000000-0000-4000-8000-000000000007','a frozen admin')) v(u,l);
select is((select count(*)::integer from public.audit_log where (action like 'account.password_change%' or action='account.password_changed') and pg_temp.c4_new(id)),0,
 'the staff refusals wrote no row');
select ok(not pg_temp.c4_holds_lock('00000000-0000-4000-8000-000000000001'),'before its gate, this session does not hold the admin''s account lock');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002'),
 jsonb_build_object('allowed',true,'change_open',false,'reset_pending',false,'reset',(select id from c4_reset)),
 'a flagged teacher may try; the gate names the newest reset (and says nothing about the flag)');
select is(pg_temp.c4_attempts('00000000-0000-4000-8000-000000000002'),1,'the gate wrote one try row, before any password check');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000001'),
 '{"allowed": true, "change_open": false, "reset_pending": false, "reset": null}'::jsonb,'an admin may try, never reset');
select ok(pg_temp.c4_holds_lock('00000000-0000-4000-8000-000000000001'),'the gate took the account lock (lock_account_roles) to count and write');
select is((select string_agg(distinct org_id||'|'||actor_id||'|'||entity||'|'||entity_id||'|'||detail::text,',') from public.audit_log
 where action='account.password_change_attempt' and entity_id='00000000-0000-4000-8000-000000000001' and pg_temp.c4_new(id)),
 '11111111-1111-4111-8111-111111111111|00000000-0000-4000-8000-000000000001|profiles|00000000-0000-4000-8000-000000000001|{}','try rows carry IDs only');
select public.own_password_refused('00000000-0000-4000-8000-000000000002') from generate_series(1,4);
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000002')->'allowed','true'::jsonb,'4 wrong current passwords in 15 minutes still pass');
select public.own_password_refused('00000000-0000-4000-8000-000000000002');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000002')->'allowed','false'::jsonb,'the 5th wrong current password blocks');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')->'allowed','false'::jsonb,'the gate blocks too');
select is(pg_temp.c4_attempts('00000000-0000-4000-8000-000000000002'),1,'and a blocked gate writes no try row');
select is((select string_agg(distinct org_id||'|'||actor_id||'|'||entity_id||'|'||detail::text,',') from public.audit_log where action='account.password_change_refused' and pg_temp.c4_new(id)),
 '11111111-1111-4111-8111-111111111111|00000000-0000-4000-8000-000000000002|00000000-0000-4000-8000-000000000002|{}','refusal rows carry IDs only');
-- Only tries after the newest reset count: the reset ended every session, so the forced change with the new card is
-- not held up by what happened before it (5 refusals, then a reset, then allowed).
select lives_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002')$$,
 'an admin gives the blocked teacher a new card');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000002')->'allowed','true'::jsonb,'refusals from before the reset no longer count');
select public.staff_password_reset_done('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',
 pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002'));
select public.own_password_refused('00000000-0000-4000-8000-000000000002') from generate_series(1,4);
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000002')->'allowed','true'::jsonb,'4 refusals after the reset still pass');
select public.own_password_refused('00000000-0000-4000-8000-000000000002');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000002')->'allowed','false'::jsonb,'the 5th refusal after the reset blocks again');
-- The window is 15 minutes: rows 16 minutes old do not count, rows 14 minutes old do.
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
select '11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000921','account.password_change_refused','profiles','00000000-0000-4000-8000-000000000921',now()-interval '16 minutes'
from generate_series(1,5);
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
select '11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000921','account.password_change_refused','profiles','00000000-0000-4000-8000-000000000921',now()-interval '14 minutes'
from generate_series(1,4);
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000921')->'allowed','true'::jsonb,
 'refusals older than 15 minutes and other people''s refusals do not count (4 of 14 minutes still pass)');
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000921','account.password_change_refused','profiles','00000000-0000-4000-8000-000000000921',now()-interval '14 minutes');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000921')->'allowed','false'::jsonb,'a 5th refusal 14 minutes old blocks');
-- Tries in all: teacher 003 (unflagged). Try rows 16 minutes old do not count; started changes and refusals are no
-- tries of their own (the request that wrote them went through the gate first).
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
select '11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000003','account.password_change_attempt','profiles','00000000-0000-4000-8000-000000000003',now()-interval '16 minutes'
from generate_series(1,9);
select public.own_password_change_started('00000000-0000-4000-8000-000000000003',null) from generate_series(1,5);
select public.own_password_refused('00000000-0000-4000-8000-000000000003') from generate_series(1,4);
select is((select count(*)::integer from generate_series(1,9) g where public.own_password_gate('00000000-0000-4000-8000-000000000003')->>'allowed'='true'),9,
 '9 tries in a row pass the gate');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000003'),
 '{"allowed": true, "change_open": true, "reset_pending": false, "reset": null}'::jsonb,
 'after 9 tries one is left: old try rows, 5 started changes and 4 refusals are not counted as tries; the last change is open');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000003')->'allowed','true'::jsonb,'the 10th try passes');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000003')->'allowed','false'::jsonb,'after 10 tries in 15 minutes the gate blocks');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000003')->'allowed','false'::jsonb,'an 11th try is refused');
select is((select count(*)::integer from public.audit_log where action='account.password_change_attempt'
 and entity_id='00000000-0000-4000-8000-000000000003' and created_at>now()-interval '15 minutes' and pg_temp.c4_new(id)),10,'10 try rows in 15 minutes: a blocked gate writes none');
select is((select string_agg(distinct org_id||'|'||actor_id||'|'||entity||'|'||entity_id||'|'||detail::text,',') from public.audit_log
 where action='account.password_change_started' and created_at=now()),
 '11111111-1111-4111-8111-111111111111|00000000-0000-4000-8000-000000000003|profiles|00000000-0000-4000-8000-000000000003|{}','started rows carry IDs only');
-- Wrong passwords when requests run in parallel (security review of 31f699e): every gate of a burst runs before any of
-- its password checks, so no refusal row exists yet when the 6th meets the gate. A try counts as wrong until a started
-- row shows its current password was right, so the burst still gets 5 checks. Admin+teacher 922 has no rows yet.
select is((select count(*)::integer from generate_series(1,8) g where public.own_password_gate('00000000-0000-4000-8000-000000000922')->>'allowed'='true'),5,
 'with no refusal row written yet, 5 tries in a row pass the gate and the 6th is refused (each unproved try counts as wrong)');
select is(pg_temp.c4_attempts('00000000-0000-4000-8000-000000000922'),5,'five try rows: the refused gates wrote none');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000922'),
 '{"allowed": false, "change_open": false, "reset_pending": false, "reset": null}'::jsonb,'5 tries and no start: blocked, as after 5 refusals');
select public.own_password_change_started('00000000-0000-4000-8000-000000000922',null);
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000922')->'allowed','true'::jsonb,
 'a started change (its current password was right) takes its own try off the wrong count');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000922')->'allowed','true'::jsonb,'so one more try passes');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000922')->'allowed','false'::jsonb,
 'and it counts as wrong again: a right password takes no earlier wrong one back');
-- The refusal rows stay a floor. With 3 more started rows written directly (6 tries, 4 starts: 2 unproved tries),
-- 4 refusal rows still pass and the 5th blocks, whatever the started rows say.
insert into public.audit_log(org_id,actor_id,action,entity,entity_id)
select '11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000922','account.password_change_started','profiles','00000000-0000-4000-8000-000000000922'
from generate_series(1,3);
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000922')->'allowed','true'::jsonb,'6 tries and 4 starts: 2 unproved tries pass');
select public.own_password_refused('00000000-0000-4000-8000-000000000922') from generate_series(1,4);
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000922')->'allowed','true'::jsonb,'4 refusal rows still pass');
select public.own_password_refused('00000000-0000-4000-8000-000000000922');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000922')->'allowed','false'::jsonb,'the 5th refusal row blocks');

-- 8. own_password_changed records only an OPEN change whose Auth password really changed (Relief's P2 #1): one that
-- own_password_change_started opened within the hour, with no later failed, changed or reset row, and an Auth hash
-- that differs from the fingerprint kept at the start. Teacher 002 is flagged (the resets in 6 and 7, both recorded as
-- done). A request that never reached Auth (a wrong current password whose "new" password is the card) records nothing.
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000002')$$,'55000','No password change to record',
 'no change was started: nothing is recorded (the card as the new password)');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000002'),true,'the flag stays raised');
select public.own_password_change_started('00000000-0000-4000-8000-000000000002',pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002'));
select is((select started::text||'|'||fingerprint from staff_password_private.change_fingerprints where user_id='00000000-0000-4000-8000-000000000002'),
 (select max(id)::text from public.audit_log where action='account.password_change_started' and entity_id='00000000-0000-4000-8000-000000000002')
 ||'|'||(select md5(encrypted_password) from auth.users where id='00000000-0000-4000-8000-000000000002'),
 'the start keeps its row ID and the md5 of the Auth hash at that moment');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000002')->'change_open','true'::jsonb,'a started change is open');
-- Relief's probe: the Auth update failed without applying (a GoTrue 500, a timeout before the write), so the card
-- still signs in, and {current: anything, new: the card} reaches own_password_changed through the resend.
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000002')$$,'55000','Password unchanged in Auth',
 'started, then changed with no hash change: 55000, nothing recorded');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000002'),true,'the flag stays raised (the card still works)');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000002')->'change_open','true'::jsonb,'and the change stays open, for a real Auth update to be recorded');
select pg_temp.c4_auth_update('00000000-0000-4000-8000-000000000002');
select is(public.own_password_changed('00000000-0000-4000-8000-000000000002'),true,'after Auth applied a new password the change is recorded, as forced');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000002'),false,'the flag is cleared');
select is((select count(*)::integer from staff_password_private.change_fingerprints where user_id='00000000-0000-4000-8000-000000000002'),0,'and the fingerprint is gone');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000002')->'change_open','false'::jsonb,'a recorded change is closed');
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000002')$$,'55000','No password change to record',
 'a repeat records nothing');
-- Auth refused the new password: the failed row closes the change and drops its fingerprint.
select public.own_password_change_started('00000000-0000-4000-8000-000000000002',pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002'));
select public.own_password_change_failed('00000000-0000-4000-8000-000000000002');
select is((select count(*)::integer from staff_password_private.change_fingerprints where user_id='00000000-0000-4000-8000-000000000002'),0,'a failed change leaves no fingerprint');
select pg_temp.c4_auth_update('00000000-0000-4000-8000-000000000002');
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000002')$$,'55000','No password change to record',
 'a change that Auth refused records nothing, whatever the hash does later');
select is((select detail::text from public.audit_log where action='account.password_change_failed' and pg_temp.c4_new(id)),'{}','the failed row carries IDs only');
-- A fingerprint is used only by its own start: one that names another started row is never accepted.
select public.own_password_change_started('00000000-0000-4000-8000-000000000002',pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002'));
update staff_password_private.change_fingerprints set started=started-1 where user_id='00000000-0000-4000-8000-000000000002';
select pg_temp.c4_auth_update('00000000-0000-4000-8000-000000000002');
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000002')$$,'55000','Password unchanged in Auth',
 'a fingerprint of another start is never used');

-- 8b. One password operation per account at a time, so a reset and a change never race in Auth.
-- Case B: a change has started (its Auth update may be in flight): a reset is refused and writes nothing, and the
-- change then completes.
select public.own_password_change_started('00000000-0000-4000-8000-000000000002',pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002'));
create temp table c4_before on commit drop as
 select pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002') as reset, pg_temp.c4_state('00000000-0000-4000-8000-000000000002') as gate;
select throws_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002')$$,
 '55006','Password change in progress','a reset while a change is in flight is refused (reset-staff-password: 409 try_again)');
select is(pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002'),(select reset from c4_before),'the refused reset wrote no row');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000002'),false,'and raised no flag');
select pg_temp.c4_auth_update('00000000-0000-4000-8000-000000000002');
select is(public.own_password_changed('00000000-0000-4000-8000-000000000002'),false,'the change in flight completes (not forced: the flag was clear)');
-- Case A: the reset first. While it is pending the gate says so and no change starts; after it, a change whose gate
-- came before it cannot start either (its current-password check may have passed with the password the card replaces).
select lives_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002')$$,
 'the change is closed, so the admin may reset now');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')-'allowed'-'change_open',
 jsonb_build_object('reset_pending',true,'reset',pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002')),
 'a gate after the reset sees it pending, with its ID');
select throws_ok(format($$select public.own_password_change_started(%L,%s)$$,'00000000-0000-4000-8000-000000000002',pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002')),
 '55000','Password reset since the check','while the reset is pending no change starts, even with its ID');
select public.staff_password_reset_done('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',
 pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002'));
select is((select gate->'reset' from c4_before),to_jsonb((select reset from c4_before)),'the earlier gate named the reset before this one');
select throws_ok(format($$select public.own_password_change_started(%L,%s)$$,'00000000-0000-4000-8000-000000000002',(select gate->>'reset' from c4_before)),
 '55000','Password reset since the check','a change whose gate came before the reset cannot start, even once the reset reached Auth');
select throws_ok(format($$select public.own_password_change_started(%L,null)$$,'00000000-0000-4000-8000-000000000002'),
 '55000','Password reset since the check','nor a change whose gate saw no reset');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000002'),true,'the reset''s flag stays');
-- With the newest reset's ID a change starts. Refusals, and other people's rows (a reset of teacher 011), leave it open.
select lives_ok(format($$select public.own_password_change_started(%L,%s)$$,'00000000-0000-4000-8000-000000000002',pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002')),
 'a change whose gate saw the newest reset, done, starts');
select public.own_password_refused('00000000-0000-4000-8000-000000000002');
select lives_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000011')$$,
 'another person''s reset');
select pg_temp.c4_auth_update('00000000-0000-4000-8000-000000000002');
select is(public.own_password_changed('00000000-0000-4000-8000-000000000002'),true,'a refusal or another person''s reset leaves the change open');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000002'),false,'and the flag is cleared');
select is((select string_agg(detail::text,',' order by id) from public.audit_log where action='account.password_changed' and actor_id='00000000-0000-4000-8000-000000000002' and pg_temp.c4_new(id)),
 '{"forced": true},{"forced": false},{"forced": true}','each change is audited with forced only');

-- 8c. A change stays open for one hour: a start 61 minutes old opens nothing, one 59 minutes old does.
select pg_temp.c4_start('00000000-0000-4000-8000-000000000921','11111111-1111-4111-8111-111111111111',interval '61 minutes');
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000921')$$,'55000','No password change to record',
 'a start more than 1 hour old opens nothing');
select pg_temp.c4_start('00000000-0000-4000-8000-000000000921','22222222-2222-4222-8222-222222222222',interval '59 minutes');
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000921')$$,'55000','No password change to record',
 'a start written under another school opens nothing');
-- A start with no fingerprint of its own (written by anything but own_password_change_started) records nothing.
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000921','account.password_change_started','profiles','00000000-0000-4000-8000-000000000921',now()-interval '59 minutes');
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000921')$$,'55000','Password unchanged in Auth',
 'a start without its own fingerprint is never recorded (fail closed)');
select pg_temp.c4_start('00000000-0000-4000-8000-000000000921','11111111-1111-4111-8111-111111111111',interval '59 minutes');
select is(public.own_password_changed('00000000-0000-4000-8000-000000000921'),true,'a start 59 minutes old is still open');
update public.profiles set must_change_password=true where id='00000000-0000-4000-8000-000000000921';
-- The lease is 10 minutes (longer than any Edge request runs). A change started 9 minutes ago still blocks a reset; one
-- started 11 minutes ago no longer does, and that reset closes it and drops its fingerprint. (These rows are written
-- directly, so a newer ID can carry an older time.)
select pg_temp.c4_start('00000000-0000-4000-8000-000000000921','11111111-1111-4111-8111-111111111111',interval '9 minutes');
select throws_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000921')$$,
 '55006','Password change in progress','a change started 9 minutes ago still blocks a reset');
select public.own_password_change_failed('00000000-0000-4000-8000-000000000921');
select pg_temp.c4_start('00000000-0000-4000-8000-000000000921','11111111-1111-4111-8111-111111111111',interval '11 minutes');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000921')->'change_open','true'::jsonb,'a start 11 minutes old is open (its lost reply may still be completed)');
select lives_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000921')$$,
 'but it no longer blocks a reset');
select is((select count(*)::integer from staff_password_private.change_fingerprints where user_id='00000000-0000-4000-8000-000000000921'),0,
 'the reset drops the fingerprint of the change it closes');
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000921')$$,'55000','No password change to record',
 'the reset closes it');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000921'),true,'and its flag stays');
-- A reset stays pending for at most the lease: with no done row, 9 minutes old it is pending, 11 minutes old it is not.
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001','account.password_reset','profiles','00000000-0000-4000-8000-000000000003',now()-interval '9 minutes');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000003')->'reset_pending','true'::jsonb,'a reset 9 minutes old with no done row is pending');
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001','account.password_reset','profiles','00000000-0000-4000-8000-000000000003',now()-interval '11 minutes');
select is(pg_temp.c4_state('00000000-0000-4000-8000-000000000003')->'reset_pending','false'::jsonb,'a reset 11 minutes old is no longer pending');

-- 9. staff_password_pending: active admins only, own school, flagged staff who are active, or paused teachers (the
-- ones a new card can reach: 925 from section 6b, 003 below), ordered by name.
update public.profiles set must_change_password=true where id in ('00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000007',
 '00000000-0000-4000-8000-000000000924','00000000-0000-4000-8000-000000000922');
update public.profiles set status='frozen' where id='00000000-0000-4000-8000-000000000003';
update public.profiles set must_change_password=true where id='00000000-0000-4000-8000-000000000003';
-- Paused and flagged, but no teacher a new card can reach, so never listed (review of 3c59802): parent A (006, no
-- teacher role) and the ready pupil (005) with the teacher role again (section 6 took it away) beside the student role.
update public.profiles set status='frozen', must_change_password=true where id in ('00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000006');
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','teacher');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is((select string_agg(display_name,',' order by n) from public.staff_password_pending() with ordinality t(user_id,display_name,n) where pg_temp.c4_known(user_id)),
 'Aaa Test Teacher 921,Demo Teacher First,Demo Teacher Other,Test Admin 922,Test Teacher 925',
 'school A list by name: active flagged teachers and admins, and paused flagged teachers; not a parent (active or paused), a paused pupil who holds the teacher role, the paused admin or school B');
select is((select string_agg(user_id::text,',' order by user_id) from public.staff_password_pending() where pg_temp.c4_known(user_id)),
 '00000000-0000-4000-8000-000000000003,00000000-0000-4000-8000-000000000011,00000000-0000-4000-8000-000000000921,00000000-0000-4000-8000-000000000922,00000000-0000-4000-8000-000000000925',
 'with each person''s ID');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select is((select string_agg(display_name,',') from public.staff_password_pending() where pg_temp.c4_known(user_id)),'Test Teacher 924','school B sees only its own');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select * from public.staff_password_pending()$$,'42501','Admin access denied','a teacher cannot read the list');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
set local role authenticated;
select throws_ok($$select * from public.staff_password_pending()$$,'42501','Admin access denied','a frozen admin cannot read the list');
reset role;
select set_config('request.jwt.claim.sub','',true);
set local role anon;
select throws_ok($$select * from public.staff_password_pending()$$,'42501',null,'anon cannot call the list');
reset role;

select * from finish();
rollback;

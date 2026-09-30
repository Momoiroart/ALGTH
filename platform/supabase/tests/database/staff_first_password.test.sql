-- C4 (K20): profiles.must_change_password and its service functions (migration 20260930050000). Synthetic seed only:
-- org A 111..., org B 222...; 001 admin+teacher A, 002 teacher A, 003 teacher A (other class), 005 ready student,
-- 006 parent A, 007 frozen admin+teacher A, 008 admin+teacher B, 011 flagged first-sign-in teacher A (seed 10_core).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Disposable Auth users: 921 a new teacher (provisioned below), 922 an admin of school A (becomes admin+teacher),
-- 923 a roster_only pupil of school A, 924 a teacher of school B.
insert into auth.users(instance_id,id,aud,role,email,created_at,updated_at)
select '00000000-0000-0000-0000-000000000000',('00000000-0000-4000-8000-000000000'||n)::uuid,'authenticated','authenticated','test.c4.'||n||'@example.test',now(),now()
from unnest(array['921','922','923','924']) n;
insert into public.profiles(id,org_id,display_name) values
 ('00000000-0000-4000-8000-000000000922','11111111-1111-4111-8111-111111111111','Test Admin 922'),
 ('00000000-0000-4000-8000-000000000924','22222222-2222-4222-8222-222222222222','Test Teacher 924');
insert into public.profiles(id,org_id,display_name,status) values
 ('00000000-0000-4000-8000-000000000923','11111111-1111-4111-8111-111111111111','Test Pupil 923','roster_only');
insert into public.user_roles(user_id,org_id,role) values
 ('00000000-0000-4000-8000-000000000922','11111111-1111-4111-8111-111111111111','admin'),
 ('00000000-0000-4000-8000-000000000923','11111111-1111-4111-8111-111111111111','student'),
 ('00000000-0000-4000-8000-000000000924','22222222-2222-4222-8222-222222222222','teacher');

-- 1. The column.
select col_type_is('public','profiles','must_change_password','boolean','must_change_password is boolean');
select col_not_null('public','profiles','must_change_password','must_change_password is not null');
select col_default_is('public','profiles','must_change_password','false','must_change_password defaults to false');
select is((select string_agg(id::text,',') from public.profiles where must_change_password),'00000000-0000-4000-8000-000000000011',
 'no backfill: of the seeded and fixture accounts only the synthetic first-sign-in teacher is flagged');

-- 2. No browser role can write the flag (PostgREST): no INSERT or UPDATE on the table or the column.
select is((select string_agg(r||':'||p,',' order by r,p) from unnest(array['anon','authenticated']) r cross join unnest(array['INSERT','UPDATE']) p
 where has_column_privilege(r,'public.profiles','must_change_password',p) or has_table_privilege(r,'public.profiles',p)),null,
 'anon and authenticated have no INSERT or UPDATE on profiles or on must_change_password');
select ok(not has_column_privilege('anon','public.profiles','must_change_password','SELECT'),'anon cannot read the flag');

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
-- the four helpers for no API role; all SECURITY DEFINER with search_path=pg_catalog. The reads are STABLE.
select is((select string_agg(f||':'||r,',' order by f,r) from unnest(array[
  'public.mark_staff_password_temporary(uuid,uuid)','public.staff_password_reset_done(uuid,uuid,bigint)',
  'public.own_password_gate(uuid)','public.own_password_refused(uuid)','public.own_password_changed(uuid)',
  'public.own_password_change_started(uuid,bigint)','public.own_password_change_failed(uuid)',
  'public.provision_teacher_record(uuid,uuid,text)','public.staff_password_pending()','public.own_password_staff_org(uuid)',
  'public.own_password_change_open(uuid,uuid,interval)','public.own_password_lock(uuid)','public.own_password_reset_state(uuid,uuid)']) f
 cross join unnest(array['anon','authenticated','service_role']) r where has_function_privilege(r,f::regprocedure,'EXECUTE')),
 'public.mark_staff_password_temporary(uuid,uuid):service_role,public.own_password_change_failed(uuid):service_role,'
 ||'public.own_password_change_started(uuid,bigint):service_role,public.own_password_changed(uuid):service_role,public.own_password_gate(uuid):service_role,'
 ||'public.own_password_refused(uuid):service_role,public.provision_teacher_record(uuid,uuid,text):service_role,public.staff_password_pending():authenticated,'
 ||'public.staff_password_reset_done(uuid,uuid,bigint):service_role',
 'service functions: service_role only; staff_password_pending: authenticated only; the four helpers: no API role');
select is((select count(*)::integer from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname in ('mark_staff_password_temporary','staff_password_reset_done','own_password_gate','own_password_refused',
  'own_password_changed','own_password_change_started','own_password_change_failed','own_password_change_open','own_password_lock',
  'own_password_reset_state','own_password_staff_org','staff_password_pending','provision_teacher_record')
  and p.prosecdef and p.proconfig @> array['search_path=pg_catalog']),13,'all thirteen are SECURITY DEFINER with search_path=pg_catalog');
select is((select string_agg(p.proname||':'||p.provolatile::text,',' order by p.proname) from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname in ('staff_password_pending','own_password_gate','own_password_change_open','own_password_staff_org',
  'own_password_reset_state','own_password_changed','own_password_change_started','own_password_change_failed','own_password_refused',
  'mark_staff_password_temporary','staff_password_reset_done')),
 'mark_staff_password_temporary:v,own_password_change_failed:v,own_password_change_open:s,own_password_change_started:v,own_password_changed:v,'
 ||'own_password_gate:s,own_password_refused:v,own_password_reset_state:s,own_password_staff_org:s,staff_password_pending:s,staff_password_reset_done:v',
 'the reads are STABLE (staff_password_pending, the gate and its helpers); the writers are VOLATILE');
select is(pg_catalog.pg_get_function_result('public.staff_password_pending()'::regprocedure),'TABLE(user_id uuid, display_name text)',
 'the admin list returns an ID and a name only');
select is(pg_catalog.pg_get_function_result('public.mark_staff_password_temporary(uuid,uuid)'::regprocedure),'bigint',
 'a reset returns its audit row ID (for staff_password_reset_done)');
-- Test helper: the newest reset row of a person (rolled back with the rest).
create function pg_temp.c4_last_reset(p uuid) returns bigint language sql as
 $$ select max(id) from public.audit_log where action='account.password_reset' and entity_id=p::text $$;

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
update public.profiles set status='frozen' where id='00000000-0000-4000-8000-000000000003';
select throws_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003')$$,
 '42501','Account access denied','an admin cannot reset a frozen teacher');
update public.profiles set status='active' where id='00000000-0000-4000-8000-000000000003';
-- Server code can give a pupil's login the teacher role too (nothing in user_roles refuses it); such a login is still a
-- pupil's, so its password is never reset through the staff path.
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','teacher');
select throws_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005')$$,
 '42501','Account access denied','an admin cannot reset a pupil who also holds the teacher role');
delete from public.user_roles where user_id='00000000-0000-4000-8000-000000000005' and role='teacher';
select is((select count(*)::integer from public.profiles where must_change_password),2,'the refusals flagged nobody');
select is((select count(*)::integer from public.audit_log where action='account.password_reset'),0,'the refusals wrote no audit row');
create temp table c4_reset on commit drop as
 select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002') as id;
select is((select id from c4_reset),pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002'),
 'an admin marks a teacher of the school for a new card, and gets the reset row ID');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000002'),true,'the teacher is flagged');
select is((select string_agg(org_id||'|'||actor_id||'|'||entity||'|'||entity_id||'|'||detail::text,',') from public.audit_log where action='account.password_reset'),
 '11111111-1111-4111-8111-111111111111|00000000-0000-4000-8000-000000000001|profiles|00000000-0000-4000-8000-000000000002|{}',
 'one audit row, IDs only');
-- The reset is PENDING until reset-staff-password records that Auth accepted the card: no change may start meanwhile
-- (the password the card replaces may still pass the current-password check).
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')-'allowed'-'must_change'-'change_open',
 jsonb_build_object('reset_pending',true,'reset',(select id from c4_reset)),'the gate reports the pending reset and its ID');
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
select is((select count(*)::integer from public.audit_log where action='account.password_reset_done'),0,'those refusals wrote nothing');
select lives_ok(format($$select public.staff_password_reset_done(%L,%L,%s)$$,'00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',(select id from c4_reset)),
 'reset-staff-password records that Auth accepted the card');
select lives_ok(format($$select public.staff_password_reset_done(%L,%L,%s)$$,'00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',(select id from c4_reset)),
 'a repeat is accepted');
select is((select string_agg(org_id||'|'||actor_id||'|'||entity_id||'|'||detail::text,',') from public.audit_log where action='account.password_reset_done'),
 '11111111-1111-4111-8111-111111111111|00000000-0000-4000-8000-000000000001|00000000-0000-4000-8000-000000000002|'||jsonb_build_object('reset',(select id from c4_reset))::text,
 'one done row, naming the reset by its ID (a repeat writes nothing)');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')->'reset_pending','false'::jsonb,'the reset is no longer pending');

-- 7. own_password_gate and own_password_refused: staff only. Per person in 15 minutes: 4 wrong current passwords
-- still pass, the 5th blocks; 9 tries in all (refusals and started changes) still pass, the 10th blocks.
select throws_ok(format($$select public.own_password_gate(%L)$$,u),'42501','Staff account required','the gate refuses '||l)
from (values ('00000000-0000-4000-8000-000000000005','a student'),('00000000-0000-4000-8000-000000000006','a parent'),
 ('00000000-0000-4000-8000-000000000007','a frozen admin'),('00000000-0000-4000-8000-000000000923','a roster_only pupil'),
 ('00000000-0000-4000-8000-000000000999','an unknown account')) v(u,l);
select throws_ok(format($$select public.%s(%L%s)$$,f,u,case f when 'own_password_change_started' then ',null' else '' end),'42501','Staff account required',f||' is only for staff: '||l)
from unnest(array['own_password_refused','own_password_change_started','own_password_change_failed','own_password_changed']) f
cross join (values ('00000000-0000-4000-8000-000000000005','a student'),('00000000-0000-4000-8000-000000000006','a parent'),
 ('00000000-0000-4000-8000-000000000007','a frozen admin')) v(u,l);
select is((select count(*)::integer from public.audit_log where action like 'account.password_change%' or action='account.password_changed'),0,
 'the staff refusals wrote no row');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002'),
 jsonb_build_object('allowed',true,'must_change',true,'change_open',false,'reset_pending',false,'reset',(select id from c4_reset)),
 'a flagged teacher may try; the gate names the newest reset');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000001'),
 '{"allowed": true, "must_change": false, "change_open": false, "reset_pending": false, "reset": null}'::jsonb,'an admin may try, unflagged, never reset');
select public.own_password_refused('00000000-0000-4000-8000-000000000002') from generate_series(1,4);
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')->'allowed','true'::jsonb,'4 wrong current passwords in 15 minutes still pass');
select public.own_password_refused('00000000-0000-4000-8000-000000000002');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')->'allowed','false'::jsonb,'the 5th wrong current password blocks');
select is((select string_agg(distinct org_id||'|'||actor_id||'|'||entity_id||'|'||detail::text,',') from public.audit_log where action='account.password_change_refused'),
 '11111111-1111-4111-8111-111111111111|00000000-0000-4000-8000-000000000002|00000000-0000-4000-8000-000000000002|{}','refusal rows carry IDs only');
-- Only tries after the newest reset count: the reset ended every session, so the forced change with the new card is
-- not held up by what happened before it (5 refusals, then a reset, then allowed).
select lives_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002')$$,
 'an admin gives the blocked teacher a new card');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')->'allowed','true'::jsonb,'refusals from before the reset no longer count');
select public.staff_password_reset_done('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',
 pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002'));
select public.own_password_refused('00000000-0000-4000-8000-000000000002') from generate_series(1,4);
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')->'allowed','true'::jsonb,'4 refusals after the reset still pass');
select public.own_password_refused('00000000-0000-4000-8000-000000000002');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')->'allowed','false'::jsonb,'the 5th refusal after the reset blocks again');
-- The window is 15 minutes: rows 16 minutes old do not count, rows 14 minutes old do.
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
select '11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000921','account.password_change_refused','profiles','00000000-0000-4000-8000-000000000921',now()-interval '16 minutes'
from generate_series(1,5);
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
select '11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000921','account.password_change_refused','profiles','00000000-0000-4000-8000-000000000921',now()-interval '14 minutes'
from generate_series(1,4);
select is(public.own_password_gate('00000000-0000-4000-8000-000000000921')->'allowed','true'::jsonb,
 'refusals older than 15 minutes and other people''s refusals do not count (4 of 14 minutes still pass)');
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000921','account.password_change_refused','profiles','00000000-0000-4000-8000-000000000921',now()-interval '14 minutes');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000921')->'allowed','false'::jsonb,'a 5th refusal 14 minutes old blocks');
-- Tries in all: teacher 003 (unflagged), started changes count as tries; old ones do not.
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
select '11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000003','account.password_change_started','profiles','00000000-0000-4000-8000-000000000003',now()-interval '16 minutes'
from generate_series(1,9);
select public.own_password_change_started('00000000-0000-4000-8000-000000000003',null) from generate_series(1,5);
select public.own_password_refused('00000000-0000-4000-8000-000000000003') from generate_series(1,4);
select is(public.own_password_gate('00000000-0000-4000-8000-000000000003'),
 '{"allowed": true, "must_change": false, "change_open": true, "reset_pending": false, "reset": null}'::jsonb,
 '5 started changes and 4 refusals (9 tries) still pass; started rows 16 minutes old do not count; the last change is open');
select public.own_password_change_started('00000000-0000-4000-8000-000000000003',null);
select is(public.own_password_gate('00000000-0000-4000-8000-000000000003')->'allowed','false'::jsonb,'the 10th try in 15 minutes blocks');
select is((select string_agg(distinct org_id||'|'||actor_id||'|'||entity||'|'||entity_id||'|'||detail::text,',') from public.audit_log
 where action='account.password_change_started' and created_at=now()),
 '11111111-1111-4111-8111-111111111111|00000000-0000-4000-8000-000000000003|profiles|00000000-0000-4000-8000-000000000003|{}','started rows carry IDs only');

-- 8. own_password_changed records only an OPEN change: one that own_password_change_started opened within the hour,
-- with no later failed, changed or reset row. Teacher 002 is flagged (the resets in 6 and 7, both recorded as done).
-- A request that never reached Auth (a wrong current password whose "new" password is the card) records nothing.
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000002')$$,'55000','No password change to record',
 'no change was started: nothing is recorded (the card as the new password)');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000002'),true,'the flag stays raised');
select public.own_password_change_started('00000000-0000-4000-8000-000000000002',pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002'));
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')->'change_open','true'::jsonb,'a started change is open');
select is(public.own_password_changed('00000000-0000-4000-8000-000000000002'),true,'the change is recorded and reported as forced');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000002'),false,'the flag is cleared');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')->'change_open','false'::jsonb,'a recorded change is closed');
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000002')$$,'55000','No password change to record',
 'a repeat records nothing');
-- Auth refused the new password: the failed row closes the change.
select public.own_password_change_started('00000000-0000-4000-8000-000000000002',pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002'));
select public.own_password_change_failed('00000000-0000-4000-8000-000000000002');
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000002')$$,'55000','No password change to record',
 'a change that Auth refused records nothing');
select is((select detail::text from public.audit_log where action='account.password_change_failed'),'{}','the failed row carries IDs only');

-- 8b. One password operation per account at a time, so a reset and a change never race in Auth.
-- Case B: a change has started (its Auth update may be in flight): a reset is refused and writes nothing, and the
-- change then completes.
select public.own_password_change_started('00000000-0000-4000-8000-000000000002',pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002'));
create temp table c4_before on commit drop as
 select pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002') as reset, public.own_password_gate('00000000-0000-4000-8000-000000000002') as gate;
select throws_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002')$$,
 '55006','Password change in progress','a reset while a change is in flight is refused (reset-staff-password: 409 try_again)');
select is(pg_temp.c4_last_reset('00000000-0000-4000-8000-000000000002'),(select reset from c4_before),'the refused reset wrote no row');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000002'),false,'and raised no flag');
select is(public.own_password_changed('00000000-0000-4000-8000-000000000002'),false,'the change in flight completes (not forced: the flag was clear)');
-- Case A: the reset first. While it is pending the gate says so and no change starts; after it, a change whose gate
-- came before it cannot start either (its current-password check may have passed with the password the card replaces).
select lives_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002')$$,
 'the change is closed, so the admin may reset now');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')-'allowed'-'must_change'-'change_open',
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
select is(public.own_password_changed('00000000-0000-4000-8000-000000000002'),true,'a refusal or another person''s reset leaves the change open');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000002'),false,'and the flag is cleared');
select is((select string_agg(detail::text,',' order by id) from public.audit_log where action='account.password_changed' and actor_id='00000000-0000-4000-8000-000000000002'),
 '{"forced": true},{"forced": false},{"forced": true}','each change is audited with forced only');

-- 8c. A change stays open for one hour: a start 61 minutes old opens nothing, one 59 minutes old does.
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000921','account.password_change_started','profiles','00000000-0000-4000-8000-000000000921',now()-interval '61 minutes');
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000921')$$,'55000','No password change to record',
 'a start more than 1 hour old opens nothing');
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
values('22222222-2222-4222-8222-222222222222','00000000-0000-4000-8000-000000000921','account.password_change_started','profiles','00000000-0000-4000-8000-000000000921',now()-interval '59 minutes');
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000921')$$,'55000','No password change to record',
 'a start written under another school opens nothing');
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000921','account.password_change_started','profiles','00000000-0000-4000-8000-000000000921',now()-interval '59 minutes');
select is(public.own_password_changed('00000000-0000-4000-8000-000000000921'),true,'a start 59 minutes old is still open');
update public.profiles set must_change_password=true where id='00000000-0000-4000-8000-000000000921';
-- The lease is 10 minutes (longer than any Edge request runs). A change started 9 minutes ago still blocks a reset; one
-- started 11 minutes ago no longer does, and that reset closes it. (These rows are written directly, so a newer ID can
-- carry an older time.)
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000921','account.password_change_started','profiles','00000000-0000-4000-8000-000000000921',now()-interval '9 minutes');
select throws_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000921')$$,
 '55006','Password change in progress','a change started 9 minutes ago still blocks a reset');
select public.own_password_change_failed('00000000-0000-4000-8000-000000000921');
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000921','account.password_change_started','profiles','00000000-0000-4000-8000-000000000921',now()-interval '11 minutes');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000921')->'change_open','true'::jsonb,'a start 11 minutes old is open (its lost reply may still be completed)');
select lives_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000921')$$,
 'but it no longer blocks a reset');
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000921')$$,'55000','No password change to record',
 'the reset closes it');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000921'),true,'and its flag stays');
-- A reset stays pending for at most the lease: with no done row, 9 minutes old it is pending, 11 minutes old it is not.
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001','account.password_reset','profiles','00000000-0000-4000-8000-000000000003',now()-interval '9 minutes');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000003')->'reset_pending','true'::jsonb,'a reset 9 minutes old with no done row is pending');
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001','account.password_reset','profiles','00000000-0000-4000-8000-000000000003',now()-interval '11 minutes');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000003')->'reset_pending','false'::jsonb,'a reset 11 minutes old is no longer pending');

-- 9. staff_password_pending: active admins only, own school, active flagged staff only, ordered by name.
update public.profiles set must_change_password=true where id in ('00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000007',
 '00000000-0000-4000-8000-000000000924','00000000-0000-4000-8000-000000000922');
update public.profiles set status='frozen' where id='00000000-0000-4000-8000-000000000003';
update public.profiles set must_change_password=true where id='00000000-0000-4000-8000-000000000003';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is((select string_agg(display_name,',' order by n) from public.staff_password_pending() with ordinality t(user_id,display_name,n)),
 'Aaa Test Teacher 921,Demo Teacher First,Test Admin 922',
 'school A list: active flagged teachers and admins by name; not the parent, the frozen admin, the frozen teacher or school B');
select is((select string_agg(user_id::text,',' order by user_id) from public.staff_password_pending()),
 '00000000-0000-4000-8000-000000000011,00000000-0000-4000-8000-000000000921,00000000-0000-4000-8000-000000000922','with each person''s ID');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select is((select string_agg(display_name,',') from public.staff_password_pending()),'Test Teacher 924','school B sees only its own');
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

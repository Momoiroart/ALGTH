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

-- 4. Function privileges: the four service functions for service_role only, the admin list for authenticated only;
-- all SECURITY DEFINER with search_path=pg_catalog.
select is((select string_agg(f||':'||r,',' order by f,r) from unnest(array[
  'public.mark_staff_password_temporary(uuid,uuid)','public.own_password_gate(uuid)','public.own_password_refused(uuid)','public.own_password_changed(uuid)',
  'public.provision_teacher_record(uuid,uuid,text)','public.staff_password_pending()','public.own_password_staff_org(uuid)']) f
 cross join unnest(array['anon','authenticated','service_role']) r where has_function_privilege(r,f::regprocedure,'EXECUTE')),
 'public.mark_staff_password_temporary(uuid,uuid):service_role,public.own_password_changed(uuid):service_role,public.own_password_gate(uuid):service_role,'
 ||'public.own_password_refused(uuid):service_role,public.provision_teacher_record(uuid,uuid,text):service_role,public.staff_password_pending():authenticated',
 'service functions: service_role only; staff_password_pending: authenticated only; the staff helper: no API role');
select is((select count(*)::integer from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname in ('mark_staff_password_temporary','own_password_gate','own_password_refused','own_password_changed',
  'own_password_staff_org','staff_password_pending','provision_teacher_record')
  and p.prosecdef and p.proconfig @> array['search_path=pg_catalog']),7,'all seven are SECURITY DEFINER with search_path=pg_catalog');
select is(pg_catalog.pg_get_function_result('public.staff_password_pending()'::regprocedure),'TABLE(user_id uuid, display_name text)',
 'the admin list returns an ID and a name only');

-- 5. provision_teacher_record: a new account starts flagged; an existing adult who also starts teaching does not.
select lives_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000921','Aaa Test Teacher 921')$$,
 'an admin provisions a new teacher');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000921'),true,'a new teacher account is flagged');
select lives_ok($$select public.provision_teacher_record('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000922','Ignored Name')$$,
 'an existing admin of the school also becomes a teacher');
select is((select must_change_password::text||'|'||display_name from public.profiles where id='00000000-0000-4000-8000-000000000922'),'false|Test Admin 922',
 'an existing adult who gains the teacher role is not flagged, and keeps the name');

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
select is((select count(*)::integer from public.profiles where must_change_password),2,'the refusals flagged nobody');
select is((select count(*)::integer from public.audit_log where action='account.password_reset'),0,'the refusals wrote no audit row');
select lives_ok($$select public.mark_staff_password_temporary('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002')$$,
 'an admin marks a teacher of the school for a new card');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000002'),true,'the teacher is flagged');
select is((select string_agg(org_id||'|'||actor_id||'|'||entity||'|'||entity_id||'|'||detail::text,',') from public.audit_log where action='account.password_reset'),
 '11111111-1111-4111-8111-111111111111|00000000-0000-4000-8000-000000000001|profiles|00000000-0000-4000-8000-000000000002|{}',
 'one audit row, IDs only');

-- 7. own_password_gate and own_password_refused: staff only; 4 refusals in 15 minutes still pass, the 5th blocks.
select throws_ok(format($$select public.own_password_gate(%L)$$,u),'42501','Staff account required','the gate refuses '||l)
from (values ('00000000-0000-4000-8000-000000000005','a student'),('00000000-0000-4000-8000-000000000006','a parent'),
 ('00000000-0000-4000-8000-000000000007','a frozen admin'),('00000000-0000-4000-8000-000000000923','a roster_only pupil'),
 ('00000000-0000-4000-8000-000000000999','an unknown account')) v(u,l);
select throws_ok($$select public.own_password_refused('00000000-0000-4000-8000-000000000005')$$,'42501','Staff account required','a refusal row is only for staff');
select throws_ok($$select public.own_password_changed('00000000-0000-4000-8000-000000000006')$$,'42501','Staff account required','the change is only for staff');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002'),'{"allowed": true, "must_change": true}'::jsonb,'a flagged teacher may try');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000001'),'{"allowed": true, "must_change": false}'::jsonb,'an admin may try, unflagged');
select public.own_password_refused('00000000-0000-4000-8000-000000000002') from generate_series(1,4);
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')->'allowed','true'::jsonb,'4 wrong current passwords in 15 minutes still pass');
select public.own_password_refused('00000000-0000-4000-8000-000000000002');
select is(public.own_password_gate('00000000-0000-4000-8000-000000000002')->'allowed','false'::jsonb,'the 5th wrong current password blocks');
select is((select string_agg(distinct org_id||'|'||actor_id||'|'||entity_id||'|'||detail::text,',') from public.audit_log where action='account.password_change_refused'),
 '11111111-1111-4111-8111-111111111111|00000000-0000-4000-8000-000000000002|00000000-0000-4000-8000-000000000002|{}','refusal rows carry IDs only');
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at)
select '11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000921','account.password_change_refused','profiles','00000000-0000-4000-8000-000000000921',now()-interval '16 minutes'
from generate_series(1,5);
select is(public.own_password_gate('00000000-0000-4000-8000-000000000921')->'allowed','true'::jsonb,
 'refusals older than 15 minutes and other people''s refusals do not count');

-- 8. own_password_changed: clears the flag once, reports whether the change was forced, and a repeat is harmless.
select is(public.own_password_changed('00000000-0000-4000-8000-000000000002'),true,'the first change reports a forced change');
select is((select must_change_password from public.profiles where id='00000000-0000-4000-8000-000000000002'),false,'the flag is cleared');
select is(public.own_password_changed('00000000-0000-4000-8000-000000000002'),false,'a repeat returns false');
select is((select string_agg(detail::text,',' order by id) from public.audit_log where action='account.password_changed' and actor_id='00000000-0000-4000-8000-000000000002'),
 '{"forced": true},{"forced": false}','each change is audited with forced only');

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

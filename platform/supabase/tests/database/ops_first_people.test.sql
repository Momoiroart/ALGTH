begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;

-- A fresh test-owned invitation; calendar time and demo acceptance must not affect this test.
insert into public.parent_invites(id,org_id,student_id,created_by,token_hash,recipient_email,expires_at) values
 ('a9100000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000002',repeat('91',32),'demo.parent.a@example.test',now()+interval '1 day');

select plan(147);

-- Ops-first migration, C2 (contract K9-K13) and C3 (K14): people without a login (roster_only), person_refs,
-- the no-login address backstop, guards G1-G7 and the service functions (docs/MIGRATION_PLAN.md section 6;
-- docs/MIGRATION_CORE_DESIGN.md r2 sections 2.2, 3 and 6, including its C8, P10 and P17 checks). Written from the
-- contract, not from the migration.
-- Where the contract fixes no message, only the SQLSTATE is asserted; where it fixes no SQLSTATE either
-- (G3, G4, G5 and a few input checks), the plausible refusal codes are accepted and anything else, including
-- no error at all, fails. Seed people: 1 admin A (+teacher), 2 teacher of class A, 3 teacher of other class,
-- 4 and 5 pupils, 6 parent A, 7 frozen admin, 8 admin B, 9 pupil B. Synthetic fixtures use ...09xx ids.
-- K11 as amended 29 Sep (R15a REQUEST #10): refs are reg:, app: or new: + 16 lower-case hex. Items tagged R15a #n
-- close the P3s of Relief's R15a review (TEAM_CHAT 29 Sep 23:50). Everything rolls back.

-- Runs a statement that yields one value; returns the value, or the error, so a broken call fails one
-- assertion instead of aborting the file.
create function pg_temp.try(statement text) returns text language plpgsql as $t$
declare v text;
begin execute statement into v; return coalesce(v,'<null>');
exception when others then return 'error '||sqlstate||': '||sqlerrm; end $t$;
create function pg_temp.sqlstate_of(statement text) returns text language plpgsql as $t$
begin execute statement; return 'no error';
exception when others then return sqlstate; end $t$;
create function pg_temp.pupil_row(p_user text,p_ref text,p_name text default 'Test Pupil',p_kind text default 'student') returns jsonb
language sql as $t$ select jsonb_build_array(jsonb_build_object('user_id',p_user,'kind',p_kind,'status','roster_only','display_name',p_name,'source_ref',p_ref)) $t$;
create function pg_temp.pupils() returns jsonb language sql as $t$ select '[
 {"user_id":"00000000-0000-4000-8000-000000000902","kind":"student","status":"roster_only","display_name":"Test Pupil 2","source_ref":"reg:0000000000000902"},
 {"user_id":"00000000-0000-4000-8000-000000000906","kind":"student","status":"roster_only","display_name":"Test Pupil 6","source_ref":"reg:0000000000000906"}]'::jsonb $t$;
create function pg_temp.members() returns jsonb language sql as $t$ select '[
 {"class_ref":"classdb:tp901","person_ref":"reg:0000000000000902","joined_at":"2026-09-05T09:00:00+07:00"},
 {"class_ref":"classdb:tp901","person_ref":"reg:0000000000000906","joined_at":"2026-09-05T09:00:00+07:00"}]'::jsonb $t$;
-- Row keys for upsert_class_records: the contract names no keys, so these use the class column names, with
-- the teacher given as teacher_id (an account id) or teacher_ref (a linked person ref).
create function pg_temp.class_rows() returns jsonb language sql as $t$ select '[
 {"source_ref":"classdb:tp901","name":"tp901 Test Course Sat 09:00","code":"tp901","branch":"Online","learning_platform":"algonova",
  "weekly_pattern":[{"day":6,"start":"09:00","minutes":90,"room_id":"e0000000-0000-4000-8000-000000000901"}],
  "starts_on":"2026-09-05","ends_on":"2026-12-26","status":"active","teacher_id":"00000000-0000-4000-8000-000000000002"},
 {"source_ref":"classdb:tp902","name":"tp902 Test Course Sun 13:00","code":"tp902","branch":"Online","learning_platform":"algonova",
  "weekly_pattern":[{"day":7,"start":"13:00","minutes":60}],
  "starts_on":"2026-09-06","status":"active","teacher_ref":"app:0000000000000002"}]'::jsonb $t$;
create function pg_temp.people_counts(p_ids uuid[]) returns text language plpgsql as $t$
begin return concat_ws('|',(select count(*) from public.profiles where id=any(p_ids)),(select count(*) from public.student_profiles where user_id=any(p_ids)),
 (select count(*) from public.user_roles where user_id=any(p_ids)),(select count(*) from public.person_refs where person_id=any(p_ids))); end $t$;
create temp table marks(label text primary key, id bigint) on commit drop;

-- Synthetic Auth users, as Edge E5 would leave them (and bad variants for the backstop).
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,phone,banned_until,created_at,updated_at)
select '00000000-0000-0000-0000-000000000000',('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'authenticated','authenticated',email,pw,confirmed,phone,banned,created,created
from (values
 (901,'a0000000-0000-4000-8000-000000000901@nologin.algorithmics.invalid','$2a$10$synthetic.hash.901',null::timestamptz,null::text,now()+interval '100 years',now()),
 (902,'a0000000-0000-4000-8000-000000000902@nologin.algorithmics.invalid','$2a$10$synthetic.hash.902',null,null,now()+interval '100 years',now()),
 (903,'a0000000-0000-4000-8000-000000000903@nologin.algorithmics.invalid','$2a$10$synthetic.hash.903',null,null,now()+interval '100 years',now()),
 (904,'a0000000-0000-4000-8000-000000000904@nologin.algorithmics.invalid','$2a$10$synthetic.hash.904',null,null,now()+interval '100 years',now()),
 (905,'test.adult.905@example.test','$2a$10$synthetic.hash.905',now(),null,null,now()),
 (906,'a0000000-0000-4000-8000-000000000906@nologin.algorithmics.invalid',null,null,null,now()+interval '100 years',now()-interval '2 hours'),
 (907,'a0000000-0000-4000-8000-000000000907@nologin.algorithmics.invalid',null,null,null,now()+interval '100 years',now()),
 (911,'a0000000-0000-4000-8000-000000000911@nologin.algorithmics.invalid','x',null,null,null,now()),
 (912,'a0000000-0000-4000-8000-000000000912@nologin.algorithmics.invalid','x',now(),null,now()+interval '100 years',now()),
 (913,'test.pupil.913@nologin.algorithmics.invalid','x',null,null,now()+interval '100 years',now()),
 (914,'a0000000-0000-4000-8000-000000000914@students.algorithmics.invalid','x',null,null,now()+interval '100 years',now()),
 (915,'a0000000-0000-4000-8000-000000000915@nologin.algorithmics.invalid','x',null,'10000000915',now()+interval '100 years',now()),
 (916,'a0000000-0000-4000-8000-000000000916@nologin.algorithmics.invalid','x',null,null,now()+interval '10 years',now()),
 (917,'a0000000-0000-1000-8000-000000000917@nologin.algorithmics.invalid','x',null,null,now()+interval '100 years',now()),
 (918,'a0000000-0000-4000-8000-000000000918@nologin.algorithmics.invalid.example.test','x',null,null,now()+interval '100 years',now()),
 (921,'a0000000-0000-4000-8000-000000000921@nologin.algorithmics.invalid','x',null,null,now()+interval '100 years',now()),
 (922,'a0000000-0000-4000-8000-000000000922@nologin.algorithmics.invalid','x',null,null,now()+interval '100 years',now()),
 (923,'a0000000-0000-4000-8000-000000000923@nologin.algorithmics.invalid','x',null,null,now()+interval '100 years',now()),
 (941,'a0000000-0000-4000-8000-000000000941@nologin.algorithmics.invalid','x',null,null,now()+interval '100 years',now()-interval '2 hours'),
 (942,'a0000000-0000-4000-8000-000000000942@nologin.algorithmics.invalid','x',null,null,now()+interval '100 years',now()),
 (943,'test.orphan.943@example.test','x',null,null,null,now()-interval '2 hours'),
 (944,'a0000000-0000-4000-8000-000000000944@nologin.algorithmics.invalid','x',null,null,now()+interval '100 years',now()),
 (945,'a0000000-0000-4000-8000-000000000945@nologin.algorithmics.invalid','x',null,null,now()+interval '100 years',now()),
 (946,'test.pupil.946@students.algorithmics.invalid','x',now(),null,null,now()),
 (947,'a0000000-0000-4000-8000-000000000947@nologin.algorithmics.invalid','x',null,null,now()+interval '100 years',now())) v(n,email,pw,confirmed,phone,banned,created);
-- Two ids with hex letters, for the upper-case uuid checks: a teacher and a no-login pupil.
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,phone,banned_until,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-0000000009ab','authenticated','authenticated','test.teacher.9ab@example.test','x',now(),null,null,now(),now()),
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-0000000009cd','authenticated','authenticated','a0000000-0000-4000-8000-0000000009cd@nologin.algorithmics.invalid','x',null,null,now()+interval '100 years',now(),now());
insert into public.profiles(id,org_id,display_name) values('00000000-0000-4000-8000-0000000009ab','11111111-1111-4111-8111-111111111111','Test Teacher 9ab');
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-0000000009ab','11111111-1111-4111-8111-111111111111','teacher');

-- K9 status values, checked with triggers off so only the CHECK speaks.
set local session_replication_role = replica;
select lives_ok($$insert into public.profiles(id,org_id,display_name,status) values('00000000-0000-4000-8000-000000000907','11111111-1111-4111-8111-111111111111','Test Pupil 7','roster_only')$$,
 'the status check accepts roster_only');
select throws_ok(format($$update public.profiles set status=%L where id='00000000-0000-4000-8000-000000000907'$$,s),'23514',null,'the status check rejects '||s)
 from unnest(array['deleted','history_only']) s;
delete from public.profiles where id='00000000-0000-4000-8000-000000000907';
set local session_replication_role = origin;
select ok(regexp_replace(pg_get_functiondef('public.current_org()'::regprocedure),'\s','','g') like '%status=''active''%',
 'current_org() still admits only active accounts (K9 pin: never rewritten to <>''frozen'')');
select col_is_null('public','student_profiles','username','student_profiles.username may be NULL until a login is given (K10)');
select is((select relrowsecurity from pg_class where oid=to_regclass('public.person_refs')),true,'person_refs exists with RLS enabled (K11)');
select is((select string_agg(r||':'||p,',' order by r,p) from unnest(array['anon','authenticated']) r cross join unnest(array['SELECT','INSERT','UPDATE','DELETE']) p
 where has_table_privilege(r,to_regclass('public.person_refs')::oid,p)),'authenticated:SELECT',
 'browser roles may only read person_refs; writes go through definer functions');
select is(pg_temp.try($$select public.nologin_email_domain()$$),'nologin.algorithmics.invalid','the no-login domain comes from nologin_email_domain() (K12)');
select is((select string_agg(r||'='||has_function_privilege(r,'public.nologin_email_domain()','execute'),',' order by r) from unnest(array['anon','authenticated','service_role']) r),
 'anon=false,authenticated=false,service_role=true','nologin_email_domain() is executable by service_role only');
select is((select coalesce(string_agg(g.fn,',' order by g.fn),'') from (values ('profiles','guard_profile_status'),('profiles','audit_profile_status'),
  ('user_roles','guard_no_login_roles'),('student_profiles','guard_student_username'),('guardian_links','guard_no_login_links'),
  ('student_profiles','guard_roster_username'),('parent_invites','guard_no_login_invites'),('class_members','guard_member_status')) g(tbl,fn)
 where not exists(select 1 from pg_trigger t join pg_proc p on p.oid=t.tgfoid where t.tgrelid=('public.'||g.tbl)::regclass and g.fn in (t.tgname,p.proname) and not t.tgisinternal)),'',
 'guards G1-G7 are installed on their tables (by trigger or function name) (K13)');
select is((select coalesce(string_agg(p.proname||'/'||r,',' order by p.proname,r),'') from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 cross join unnest(array['anon','authenticated']) r where n.nspname='public' and has_function_privilege(r,p.oid,'execute') and p.proname in
 ('guard_profile_status','audit_profile_status','guard_no_login_roles','guard_student_username','guard_roster_username','guard_no_login_links','guard_no_login_invites','guard_member_status')),'',
 'browser roles cannot execute the guard functions');
-- R15a #7: the two private helpers the K14 functions use are executable by no API role (not even service_role).
select is((select string_agg(f||'='||coalesce((select string_agg(r,'+' order by r) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   cross join unnest(array['anon','authenticated','service_role']) r where n.nspname='public' and p.proname=f and has_function_privilege(r,p.oid,'execute')),
  case when to_regproc('public.'||f) is null then 'missing' else 'none' end),',' order by f) from unnest(array['is_nologin_auth_user','ops_admin_org']) f),
 'is_nologin_auth_user=none,ops_admin_org=none','ops_admin_org and is_nologin_auth_user exist and no API role can execute them');

-- K14: definer functions for service_role only; the actor is re-checked inside.
create temp table k14 on commit drop as select p.oid,p.proname,p.prosecdef,p.proconfig,p.proargnames from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname in ('upsert_class_records','lookup_person_refs','link_person_ref','record_people_without_login','add_class_members_by_ref','nologin_orphans');
select is((select string_agg(distinct proname,',' order by proname) from k14),
 'add_class_members_by_ref,link_person_ref,lookup_person_refs,nologin_orphans,record_people_without_login,upsert_class_records','all six K14 service functions exist');
select is((select coalesce(string_agg(proname,','),'') from k14 where not has_function_privilege('service_role',oid,'execute')),'','the service role can execute every K14 function');
select is((select coalesce(string_agg(proname||'/'||r,',' order by proname,r),'') from k14 cross join unnest(array['anon','authenticated']) r where has_function_privilege(r,oid,'execute')),'',
 'anon and authenticated cannot execute any K14 function (the CLI goes through Relief''s wrappers)');
select is((select coalesce(string_agg(proname,','),'') from k14 where not prosecdef or proconfig is distinct from array['search_path=pg_catalog'] or proargnames[1] is distinct from 'p_actor'),'',
 'every K14 function is a fixed-path security definer whose first argument is p_actor');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select * from public.lookup_person_refs('00000000-0000-4000-8000-000000000001',array['reg:0000000000000901'])$$,'42501',null,
 'even an admin browser session cannot call a K14 function directly');
reset role;
select set_config('request.jwt.claim.sub','',true);

-- Owner-level fixtures: a roster_only pupil (G1 lets definer-level code insert it), and an active adult.
select lives_ok($$insert into public.profiles(id,org_id,display_name,status) values('00000000-0000-4000-8000-000000000901','11111111-1111-4111-8111-111111111111','Test Pupil 1','roster_only');
 insert into public.student_profiles(user_id,org_id,username) values('00000000-0000-4000-8000-000000000901','11111111-1111-4111-8111-111111111111',null);
 insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000901','11111111-1111-4111-8111-111111111111','student');
 insert into public.person_refs(org_id,source_ref,person_id) values('11111111-1111-4111-8111-111111111111','reg:0000000000000901','00000000-0000-4000-8000-000000000901')$$,
 'owner-level code records a roster_only pupil with no username, the student role and a reg: ref');
insert into public.profiles(id,org_id,display_name) values('00000000-0000-4000-8000-000000000905','11111111-1111-4111-8111-111111111111','Test Pupil 5b');
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000905','11111111-1111-4111-8111-111111111111','student');
-- K11 ref format: reg:<16 hex> or app:<16 hex> (keyed hashes, never raw ids), or new:<16 hex> (random, a pupil added
-- after go-live; R15a REQUEST #10). Lower-case hex only, and no other kind.
select throws_ok(format($$insert into public.person_refs(org_id,source_ref,person_id) values('11111111-1111-4111-8111-111111111111',%L,'00000000-0000-4000-8000-000000000905')$$,r),
 '23514',null,'person_refs rejects '||label)
 from (values ('another prefix','pid:0000000000000905'),('15 hex digits','reg:000000000000905'),('a non-hex digit','reg:000000000000090g'),
  ('an unknown kind','old:0000000000000905'),('a kind in upper case','NEW:0000000000000905'),('a new: ref with upper-case hex','new:00000000000009AB'),
  ('a new: ref with 15 hex digits','new:000000000000905')) t(label,r);
select lives_ok($$insert into public.person_refs(org_id,source_ref,person_id) values('11111111-1111-4111-8111-111111111111','new:0000000000000905','00000000-0000-4000-8000-000000000905')$$,
 'person_refs accepts a new: ref (K11 as amended)');

-- link_person_ref: an existing account (a teacher from provision-teacher) gets an old-system key.
insert into marks select 'link',coalesce(max(id),0) from public.audit_log;
set local role service_role;
select is(pg_temp.try($$select public.link_person_ref('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','app:0000000000000002')::text$$),'true',
 'an admin links a teacher account to its application ref (returns true: a new link)');
reset role;
select is((select count(*)::integer from public.audit_log where id>(select id from marks where label='link') and action='person.ref_linked' and actor_id='00000000-0000-4000-8000-000000000001'),1,
 'the link is audited as person.ref_linked with the admin as actor');
set local role service_role;
select is(pg_temp.try($$select public.link_person_ref('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','app:0000000000000002')::text$$),'false',
 'linking the same ref to the same person again is a no-op (returns false)');
select throws_ok($$select public.link_person_ref('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','app:0000000000000002')$$,
 '23505',null,'a ref already linked to another person is refused');
select throws_ok($$select public.link_person_ref('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','app:0000000000000003')$$,
 '42501',null,'a teacher actor cannot link refs');
select matches(pg_temp.sqlstate_of($$select public.link_person_ref('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000009','reg:0000000000000009')$$),
 '^(42501|22023|23503)$','an admin cannot link a person of another school');
select is(pg_temp.try($$select public.link_person_ref('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000009ab','new:00000000000009ab')::text$$),'true',
 'link_person_ref accepts a new: ref (K11 as amended)');
select throws_ok(format($$select public.link_person_ref('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000009ab',%L)$$,r),'22023',null,
 'link_person_ref refuses '||label) from (values ('an unknown ref kind','old:00000000000009ab'),('a new: ref with upper-case hex','new:00000000000009AB')) t(label,r);
reset role;
select is((select string_agg(org_id||'|'||person_id,',') from public.person_refs where source_ref='app:0000000000000002'),
 '11111111-1111-4111-8111-111111111111|00000000-0000-4000-8000-000000000002','exactly one ref row, in the admin''s school, for the teacher');

-- upsert_class_records: imported classes keyed by source_ref; later admin edits are never overwritten.
-- Active rooms must use a catalog name; park any seeded Z8 (inactive, legacy name) so the fixed-id fixtures can take it.
update public.rooms set name='Test parked '||name,active=false
 where org_id in ('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222') and name='Z8';
insert into public.rooms(id,org_id,name,branch,active) values
 ('e0000000-0000-4000-8000-000000000901','11111111-1111-4111-8111-111111111111','Z8','Online',true),
 ('e0000000-0000-4000-8000-000000000902','11111111-1111-4111-8111-111111111111','Test Room 902','Online',false),
 ('e0000000-0000-4000-8000-000000000903','22222222-2222-4222-8222-222222222222','Z8','Online',true);
insert into marks select 'upsert',coalesce(max(id),0) from public.audit_log;
set local role service_role;
select is(pg_temp.try($$select string_agg(source_ref||'|'||created,',' order by source_ref) from public.upsert_class_records('00000000-0000-4000-8000-000000000001',pg_temp.class_rows())$$),
 'classdb:tp901|true,classdb:tp902|true','the service role loads two algonova classes');
reset role;
select is((select count(*)::integer from public.audit_log where id>(select id from marks where label='upsert')),1,'the load writes one audit row per call');
select is((select string_agg(concat_ws('|',action,actor_id,entity,detail->>'rows',detail->>'created'),',') from public.audit_log where id>(select id from marks where label='upsert')),
 'class.records_upserted|00000000-0000-4000-8000-000000000001|classes|2|2','R15a #7: it is class.records_upserted, with the admin as actor and the counts');
select is(pg_temp.try($$select row(name,code,branch,learning_platform,teacher_id,status,starts_on,ends_on,weekly_pattern)::text from public.classes where org_id='11111111-1111-4111-8111-111111111111' and source_ref='classdb:tp901'$$),
 row('tp901 Test Course Sat 09:00','tp901','Online','algonova','00000000-0000-4000-8000-000000000002'::uuid,'active','2026-09-05'::date,'2026-12-26'::date,
  '[{"day":6,"start":"09:00","minutes":90,"room_id":"e0000000-0000-4000-8000-000000000901"}]'::jsonb)::text,
 'every field of the class is stored as given, with source_ref set');
select is(pg_temp.try($$select row(teacher_id,starts_on,ends_on)::text from public.classes where org_id='11111111-1111-4111-8111-111111111111' and source_ref='classdb:tp902'$$),
 row('00000000-0000-4000-8000-000000000002'::uuid,'2026-09-06'::date,null::date)::text,'a teacher given by linked ref resolves to that teacher');
update public.classes set name='tp901 renamed by admin' where org_id='11111111-1111-4111-8111-111111111111' and source_ref='classdb:tp901';
create temp table class_count on commit drop as select count(*) n from public.classes where org_id='11111111-1111-4111-8111-111111111111';
set local role service_role;
select is(pg_temp.try($$select string_agg(u.source_ref||'|'||(u.class_id=c.id)||'|'||u.created,',' order by u.source_ref)
 from public.upsert_class_records('00000000-0000-4000-8000-000000000001',pg_temp.class_rows()) u
 join public.classes c on c.org_id='11111111-1111-4111-8111-111111111111' and c.source_ref=u.source_ref$$),
 'classdb:tp901|true|false,classdb:tp902|true|false','a re-run returns the same class ids, marked not created');
reset role;
select is((select count(*) from public.classes where org_id='11111111-1111-4111-8111-111111111111'),(select n from class_count),'a re-run adds no class');
select is((select name from public.classes where org_id='11111111-1111-4111-8111-111111111111' and source_ref='classdb:tp901'),'tp901 renamed by admin',
 'a re-run never overwrites an admin edit');
-- uuid text in either case (K4 and the teacher_id key say uuid), and a branch with surrounding spaces (a room's branch
-- copied as typed): the row loads and is stored in canonical form (lower-case ids, trimmed branch as K3 requires).
set local role service_role;
select is(pg_temp.try($$select string_agg(source_ref||'|'||created,',') from public.upsert_class_records('00000000-0000-4000-8000-000000000001','[{"source_ref":"classdb:tp903","name":"tp903 Test Course Mon 17:00","branch":" Online ","learning_platform":"algonova",
 "weekly_pattern":[{"day":1,"start":"17:00","minutes":60,"room_id":"E0000000-0000-4000-8000-000000000901"}],"teacher_id":"00000000-0000-4000-8000-0000000009AB"}]')$$),
 'classdb:tp903|true','a class row with an upper-case teacher_id and room_id and a spaced branch loads');
reset role;
select is(pg_temp.try($$select row(teacher_id,branch,weekly_pattern)::text from public.classes where org_id='11111111-1111-4111-8111-111111111111' and source_ref='classdb:tp903'$$),
 row('00000000-0000-4000-8000-0000000009ab'::uuid,'Online','[{"day":1,"start":"17:00","minutes":60,"room_id":"e0000000-0000-4000-8000-000000000901"}]'::jsonb)::text,
 'it is stored with the canonical teacher id, room id and branch');
set local role service_role;
select is(pg_temp.try($$select string_agg(source_ref||'|'||created,',') from public.upsert_class_records('00000000-0000-4000-8000-000000000001','[{"source_ref":"classdb:tp904","name":"tp904 Test Course Tue 17:00","teacher_ref":"new:00000000000009ab"}]')$$),
 'classdb:tp904|true','a class row may name its teacher by a linked new: ref (K11 as amended)');
select throws_ok(format($$select * from public.upsert_class_records('00000000-0000-4000-8000-000000000001',%L::jsonb)$$,
 jsonb_build_array(jsonb_build_object('source_ref',r,'name','Test Class Bad Ref','teacher_id','00000000-0000-4000-8000-000000000002'))),'22023',null,
 'R15a #6: a class row whose source_ref is '||label||' is refused as a row error') from (values ('not classdb:','reg:0000000000000901'),
  ('an upper-case code','classdb:TP905'),('a code with a space','classdb:tp 905')) t(label,r);
-- R15a #7: pages hold at most 100 rows. A 101-row page is refused whole ('rows'); a 100-row page passes that check and
-- is refused by the first row's own check ('row'), so the limit is exactly 100.
select throws_ok(format($$select * from public.upsert_class_records('00000000-0000-4000-8000-000000000001',%L::jsonb)$$,
 (select jsonb_agg(jsonb_build_object('source_ref','classdb:tp8'||i)) from generate_series(1,n) i)),'22023',msg,
 'upsert_class_records: a '||n||'-row page is refused with '''||msg||'''') from (values (101,'Invalid class rows'),(100,'Invalid class row')) t(n,msg);
select throws_ok(format($$select * from public.record_people_without_login('00000000-0000-4000-8000-000000000001',%L::jsonb)$$,
 (select jsonb_agg('{}'::jsonb) from generate_series(1,n))),'22023',msg,
 'record_people_without_login: a '||n||'-row page is refused with '''||msg||'''') from (values (101,'Invalid person rows'),(100,'Invalid person row')) t(n,msg);
select throws_ok(format($$select public.add_class_members_by_ref('00000000-0000-4000-8000-000000000001',%L::jsonb)$$,
 (select jsonb_agg('{}'::jsonb) from generate_series(1,n))),'22023',msg,
 'add_class_members_by_ref: a '||n||'-row page is refused with '''||msg||'''') from (values (101,'Invalid member rows'),(100,'Invalid member row')) t(n,msg);
select throws_ok(format($$select * from public.upsert_class_records('00000000-0000-4000-8000-000000000001',%L::jsonb)$$,
 jsonb_build_array(jsonb_build_object('source_ref','classdb:tp9'||n,'name','Test Class '||n,'code','tp9'||n,'branch','Online','learning_platform','algonova',
  'weekly_pattern',jsonb_build_array(jsonb_build_object('day',1,'start','17:00','minutes',60,'room_id',room)),'status','active','teacher_id','00000000-0000-4000-8000-000000000002'))),
 '22023',null,'a slot room that '||label||' is refused')
 from (values (11,'does not exist','e0000000-0000-4000-8000-000000000999'),(12,'is inactive','e0000000-0000-4000-8000-000000000902'),
  (13,'belongs to another school','e0000000-0000-4000-8000-000000000903')) t(n,label,room);
select throws_ok($$select * from public.upsert_class_records('00000000-0000-4000-8000-000000000002',pg_temp.class_rows())$$,'42501',null,'a teacher actor cannot load classes');
select throws_ok($$select * from public.upsert_class_records('00000000-0000-4000-8000-000000000007',pg_temp.class_rows())$$,'42501',null,'a frozen admin actor cannot load classes');
select matches(pg_temp.sqlstate_of($$select * from public.upsert_class_records('00000000-0000-4000-8000-000000000001','[{"source_ref":"classdb:tp914","name":"Test Class 914","code":"tp914","branch":"Online","learning_platform":"algonova","weekly_pattern":[],"status":"active","teacher_id":"00000000-0000-4000-8000-000000000005"}]')$$),
 '^(42501|22023)$','a class cannot be loaded with a pupil as its teacher');
reset role;

-- record_people_without_login: pupils only in Phase 1; the Auth row must be a K12 placeholder.
insert into marks select 'record',coalesce(max(id),0) from public.audit_log;
set local role service_role;
select is(pg_temp.try($$select string_agg(source_ref||'|'||person_id||'|'||created,',' order by source_ref) from public.record_people_without_login('00000000-0000-4000-8000-000000000001',pg_temp.pupils())$$),
 'reg:0000000000000902|00000000-0000-4000-8000-000000000902|true,reg:0000000000000906|00000000-0000-4000-8000-000000000906|true',
 'the service role records two pupils without a login (a stored password does not matter)');
reset role;
select is((select row(p.org_id,p.display_name,p.status,s.username,(select array_agg(r.role) from public.user_roles r where r.user_id=p.id),
  (select array_agg(f.source_ref) from public.person_refs f where f.person_id=p.id))::text
 from public.profiles p join public.student_profiles s on s.user_id=p.id and s.org_id=p.org_id where p.id='00000000-0000-4000-8000-000000000902'),
 row('11111111-1111-4111-8111-111111111111'::uuid,'Test Pupil 2','roster_only',null::text,array['student'],array['reg:0000000000000902'])::text,
 'profile, student row without a username, the student role only, and the ref are written');
select ok((select count(*) from public.audit_log where id>(select id from marks where label='record') and actor_id='00000000-0000-4000-8000-000000000001')>0,
 'recording people is audited with the admin as actor');
select is((select string_agg(concat_ws('|',action,actor_id,entity,detail->>'rows',detail->>'created'),',') from public.audit_log where id>(select id from marks where label='record')),
 'person.recorded_without_login|00000000-0000-4000-8000-000000000001|profiles|2|2','R15a #7: one person.recorded_without_login row, with the admin as actor and the counts');
create temp table people_before on commit drop as select pg_temp.people_counts(array['00000000-0000-4000-8000-000000000902','00000000-0000-4000-8000-000000000906','00000000-0000-4000-8000-000000000903']::uuid[]) v;
set local role service_role;
select is(pg_temp.try($$select string_agg(source_ref||'|'||person_id||'|'||created,',' order by source_ref) from public.record_people_without_login('00000000-0000-4000-8000-000000000001',pg_temp.pupils())$$),
 'reg:0000000000000902|00000000-0000-4000-8000-000000000902|false,reg:0000000000000906|00000000-0000-4000-8000-000000000906|false',
 'a replay returns the same people, marked not created');
select is(pg_temp.try($$select person_id||'|'||created from public.record_people_without_login('00000000-0000-4000-8000-000000000001',pg_temp.pupil_row('00000000-0000-4000-8000-000000000903','reg:0000000000000902','Test Pupil 3'))$$),
 '00000000-0000-4000-8000-000000000902|false','a known ref with a spare Auth user returns the existing pupil');
select is(pg_temp.try($$select person_id||'|'||created from public.record_people_without_login('00000000-0000-4000-8000-000000000001',pg_temp.pupil_row('00000000-0000-4000-8000-0000000009CD','reg:00000000000009cd','Test Pupil CD'))$$),
 '00000000-0000-4000-8000-0000000009cd|true','an upper-case user_id is accepted and recorded as the canonical uuid');
select is(pg_temp.try($$select source_ref||'|'||person_id||'|'||created from public.record_people_without_login('00000000-0000-4000-8000-000000000001',pg_temp.pupil_row('00000000-0000-4000-8000-000000000947','new:00000000000009a7','Test Pupil 947'))$$),
 'new:00000000000009a7|00000000-0000-4000-8000-000000000947|true','a pupil added after go-live is recorded with a new: ref (K11 as amended)');
reset role;
select is(pg_temp.people_counts(array['00000000-0000-4000-8000-000000000902','00000000-0000-4000-8000-000000000906','00000000-0000-4000-8000-000000000903']::uuid[]),
 (select v from people_before),'replays write nothing (the spare Auth user gets no profile)');
set local role service_role;
select throws_ok(format($$select * from public.record_people_without_login('00000000-0000-4000-8000-000000000001',%L::jsonb)$$,pg_temp.pupil_row(u,'reg:'||lpad(n::text,16,'0'))),
 '42501',null,'the no-login backstop refuses an Auth user that '||label)
 from (values (911,'is not banned'),(912,'has a confirmed email'),(913,'has a local part that is not a uuid'),(914,'uses the student login domain'),
  (915,'has a phone number'),(916,'is banned for only 10 years'),(917,'has a uuid local part that is not v4'),(918,'uses a look-alike domain')) t(n,label)
 cross join lateral (select '00000000-0000-4000-8000-'||lpad(n::text,12,'0') u) x;
select throws_ok($$select * from public.record_people_without_login('00000000-0000-4000-8000-000000000001',pg_temp.pupil_row('00000000-0000-4000-8000-000000000921','reg:0000000000000921','Test Teacher 21','teacher'))$$,
 '22023',null,'Phase 1 records pupils only: the teacher kind is refused');
select throws_ok($$select * from public.record_people_without_login('00000000-0000-4000-8000-000000000001',pg_temp.pupil_row('00000000-0000-4000-8000-000000000922','reg:0000000000000922',repeat('x',101)))$$,
 '22023',null,'a 101-character name is refused');
select throws_ok($$select * from public.record_people_without_login('00000000-0000-4000-8000-000000000001',pg_temp.pupil_row('00000000-0000-4000-8000-000000000922','reg:0000000000000922','   '))$$,
 '22023',null,'a blank name is refused');
select matches(pg_temp.sqlstate_of($$select * from public.record_people_without_login('00000000-0000-4000-8000-000000000001',pg_temp.pupil_row('00000000-0000-4000-8000-000000000923','pid:0000000000000923'))$$),
 '^(22023|23514)$','a ref outside the reg:/app:/new: format is refused');
select matches(pg_temp.sqlstate_of($$select * from public.record_people_without_login('00000000-0000-4000-8000-000000000001',pg_temp.pupil_row('00000000-0000-4000-8000-000000000923','new:00000000000009A3'))$$),
 '^(22023|23514)$','a new: ref with upper-case hex is refused');
select throws_ok($$select * from public.record_people_without_login('00000000-0000-4000-8000-000000000002',pg_temp.pupil_row('00000000-0000-4000-8000-000000000921','reg:0000000000000921'))$$,
 '42501',null,'a teacher actor cannot record people');
select throws_ok($$select * from public.record_people_without_login('00000000-0000-4000-8000-000000000007',pg_temp.pupil_row('00000000-0000-4000-8000-000000000921','reg:0000000000000921'))$$,
 '42501',null,'a frozen admin actor cannot record people');
reset role;
select is(pg_temp.people_counts(array(select ('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid from unnest(array[911,912,913,914,915,916,917,918,921,922,923]) n)),
 '0|0|0|0','refused calls wrote nothing');

-- lookup_person_refs: the dedupe step before any createUser.
insert into marks select 'members',coalesce(max(id),0) from public.audit_log;
set local role service_role;
select is(pg_temp.try($$select string_agg(source_ref||'|'||person_id||'|'||status,',' order by source_ref) from public.lookup_person_refs('00000000-0000-4000-8000-000000000001',array['reg:0000000000000902','reg:0000000000000999','app:0000000000000002'])$$),
 'app:0000000000000002|00000000-0000-4000-8000-000000000002|active,reg:0000000000000902|00000000-0000-4000-8000-000000000902|roster_only',
 'lookup returns only known refs, with the person and the status');
select is(pg_temp.try($$select string_agg(source_ref||'|'||person_id||'|'||status,',' order by source_ref) from public.lookup_person_refs('00000000-0000-4000-8000-000000000001',array['new:00000000000009a7','new:0000000000000999'])$$),
 'new:00000000000009a7|00000000-0000-4000-8000-000000000947|roster_only','lookup finds a known new: ref (K11 as amended)');
select is(pg_temp.try($$select count(*)::text from public.lookup_person_refs('00000000-0000-4000-8000-000000000008',array['reg:0000000000000902'])$$),'0',
 'another school''s admin finds nothing');
select throws_ok($$select * from public.lookup_person_refs('00000000-0000-4000-8000-000000000002',array['reg:0000000000000902'])$$,'42501',null,'a teacher actor cannot look up refs');

-- add_class_members_by_ref: joined_at is required, never in the future, and kept.
select is(pg_temp.try($$select public.add_class_members_by_ref('00000000-0000-4000-8000-000000000001',pg_temp.members())::text$$),'2',
 'two roster_only pupils join the imported class by ref');
reset role;
select is((select string_agg(m.student_id||'|'||(m.joined_at='2026-09-05T09:00:00+07:00'::timestamptz),',' order by m.student_id) from public.class_members m
 join public.classes c on c.id=m.class_id where c.org_id='11111111-1111-4111-8111-111111111111' and c.source_ref='classdb:tp901'),
 '00000000-0000-4000-8000-000000000902|true,00000000-0000-4000-8000-000000000906|true','the memberships keep the given joined_at');
select is((select string_agg(concat_ws('|',action,actor_id,entity,detail->>'rows',detail->>'added'),',') from public.audit_log where id>(select id from marks where label='members')),
 'class.members_added|00000000-0000-4000-8000-000000000001|class_members|2|2','R15a #7: one class.members_added row, with the admin as actor and the counts');
set local role service_role;
select is(pg_temp.try($$select public.add_class_members_by_ref('00000000-0000-4000-8000-000000000001',pg_temp.members())::text$$),'0','a replay adds nobody');
select is(pg_temp.try($$select public.add_class_members_by_ref('00000000-0000-4000-8000-000000000001','[{"class_ref":"classdb:tp903","person_ref":"new:00000000000009a7","joined_at":"2026-09-05"}]')::text$$),'1',
 'a pupil joins a class by a new: ref (K11 as amended)');
select throws_ok($$select public.add_class_members_by_ref('00000000-0000-4000-8000-000000000001','[{"class_ref":"classdb:tp902","person_ref":"reg:0000000000000902","joined_at":"2099-01-01T00:00:00Z"}]')$$,
 '22023',null,'a future joined_at is refused');
select throws_ok($$select public.add_class_members_by_ref('00000000-0000-4000-8000-000000000001','[{"class_ref":"classdb:tp902","person_ref":"reg:0000000000000902"}]')$$,
 '22023',null,'joined_at is required');
select throws_ok($$select public.add_class_members_by_ref('00000000-0000-4000-8000-000000000002','[{"class_ref":"classdb:tp902","person_ref":"reg:0000000000000902","joined_at":"2026-09-06T13:00:00+07:00"}]')$$,
 '42501',null,'a teacher actor cannot add members');

-- nologin_orphans: no-login-domain Auth users with no profile, more than 1 hour old (906 is old but recorded).
select is(pg_temp.try($$select coalesce(string_agg(x::text,',' order by x),'') from public.nologin_orphans('00000000-0000-4000-8000-000000000001') x where x::text like '00000000-0000-4000-8000-0000000009%'$$),
 '00000000-0000-4000-8000-000000000941','orphans are no-login-domain Auth users with no profile, older than 1 hour');
select throws_ok($$select * from public.nologin_orphans('00000000-0000-4000-8000-000000000002')$$,'42501',null,'a teacher actor cannot list orphans');
reset role;

-- G1 status matrix: plain writers (service_role, e.g. the Edge freeze) only do active<->frozen. G2 audits.
insert into marks select 'status',coalesce(max(id),0) from public.audit_log;
set local role service_role;
select lives_ok($$update public.profiles set status='frozen' where id='00000000-0000-4000-8000-000000000005'$$,'a plain writer freezes an active account');
select lives_ok($$update public.profiles set status='active' where id='00000000-0000-4000-8000-000000000005'$$,'a plain writer unfreezes it');
select throws_ok($$update public.profiles set status='roster_only' where id='00000000-0000-4000-8000-000000000004'$$,'42501','Status change not allowed',
 'a plain writer cannot turn a login account into roster_only');
select throws_ok($$insert into public.profiles(id,org_id,display_name,status) values('00000000-0000-4000-8000-000000000904','11111111-1111-4111-8111-111111111111','Test Pupil 4','roster_only')$$,
 '42501',null,'a plain writer cannot insert a roster_only person');
reset role;
select throws_ok($$update public.profiles set status='active' where id='00000000-0000-4000-8000-000000000901'$$,'42501',null,
 'even owner-level code cannot activate a pupil whose username is NULL');
-- R15a #7: the matrix itself must refuse the rest, not the username rule, so the roster_only pupil gets a username here
-- (a fixture with triggers off; G4 refuses it at commit) and loses it again below.
set local session_replication_role = replica;
update public.student_profiles set username='test.pupil.901' where user_id='00000000-0000-4000-8000-000000000901';
set local session_replication_role = origin;
set local role service_role;
select throws_ok($$update public.profiles set status='active' where id='00000000-0000-4000-8000-000000000901'$$,'42501','Status change not allowed',
 'a plain writer cannot activate a roster_only pupil, even one with a username');
select throws_ok($$update public.profiles set status='frozen' where id='00000000-0000-4000-8000-000000000901'$$,'42501','Status change not allowed',
 'a plain writer cannot freeze a roster_only pupil, even one with a username');
reset role;
select throws_ok($$update public.profiles set status='roster_only' where id='00000000-0000-4000-8000-000000000005'$$,'42501','Status change not allowed',
 'even owner-level code cannot turn a login account (with a username) into roster_only');
select throws_ok($$update public.profiles set status='frozen' where id='00000000-0000-4000-8000-000000000901'$$,'42501','Status change not allowed',
 'even owner-level code cannot freeze a roster_only pupil, even one with a username');
set local session_replication_role = replica;
update public.student_profiles set username=null where user_id='00000000-0000-4000-8000-000000000901';
set local session_replication_role = origin;
select is((select string_agg((detail->>'before')||'>'||(detail->>'after'),',' order by id) from public.audit_log
 where id>(select id from marks where label='status') and entity='profiles' and entity_id='00000000-0000-4000-8000-000000000005'),
 'active>frozen,frozen>active','G2: each status change writes one audit row with the old and new status');

-- G3-G6 as a plain writer: a roster_only pupil gets no login features.
set local role service_role;
select matches(pg_temp.sqlstate_of(format($$insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000901','11111111-1111-4111-8111-111111111111',%L)$$,r)),
 '^(42501|23514|22023)$','G3: a roster_only pupil cannot get the '||r||' role') from unnest(array['teacher','parent','admin']) r;
select lives_ok($$insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000901','11111111-1111-4111-8111-111111111111','student') on conflict do nothing$$,
 'G3: the student role stays allowed');
select matches(pg_temp.sqlstate_of($$update public.student_profiles set username=null where user_id='00000000-0000-4000-8000-000000000005'$$),
 '^(42501|23514|22023)$','G4: an active pupil cannot lose the username');
select matches(pg_temp.sqlstate_of($$insert into public.student_profiles(user_id,org_id,username) values('00000000-0000-4000-8000-000000000905','11111111-1111-4111-8111-111111111111',null)$$),
 '^(42501|23514|22023)$','G4: an active account cannot get a student row without a username');
select matches(pg_temp.sqlstate_of($$insert into public.guardian_links(org_id,guardian_id,student_id) values('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000901')$$),
 '^(42501|23514|22023)$','G5: a roster_only pupil cannot get a guardian link');
select throws_ok($$insert into public.parent_invites(id,org_id,student_id,created_by,token_hash,recipient_email,expires_at) values('a9000000-0000-4000-8000-000000000901','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000901','00000000-0000-4000-8000-000000000001',repeat('f',64),'test.parent.901@example.test',now()+interval '1 day')$$,
 '42501','Login not available','G6: no parent invitation for a roster_only pupil');
-- R15a #5: nor by re-pointing an invitation for a pupil with a login.
insert into public.parent_invites(id,org_id,student_id,created_by,token_hash,recipient_email,expires_at) values('a9000000-0000-4000-8000-000000000902','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000001',repeat('c',63)||'9','test.parent.902@example.test',now()+interval '1 day');
select throws_ok($$update public.parent_invites set student_id='00000000-0000-4000-8000-000000000901' where id='a9000000-0000-4000-8000-000000000902'$$,
 '42501','Login not available','G6: an invitation cannot be re-pointed at a roster_only pupil');
reset role;

-- G4 (K10, R15a #3 and #4): NULL username until a login, in both directions. Fixtures made by owner-level code: 944 a
-- roster_only pupil (student row, no username), 945 a roster_only person with no student row yet, 946 an active pupil.
insert into public.profiles(id,org_id,display_name,status) values
 ('00000000-0000-4000-8000-000000000944','11111111-1111-4111-8111-111111111111','Test Pupil 944','roster_only'),
 ('00000000-0000-4000-8000-000000000945','11111111-1111-4111-8111-111111111111','Test Pupil 945','roster_only');
insert into public.profiles(id,org_id,display_name) values('00000000-0000-4000-8000-000000000946','11111111-1111-4111-8111-111111111111','Test Pupil 946');
insert into public.student_profiles(user_id,org_id,username) values
 ('00000000-0000-4000-8000-000000000944','11111111-1111-4111-8111-111111111111',null),
 ('00000000-0000-4000-8000-000000000946','11111111-1111-4111-8111-111111111111','test.pupil.946');
insert into public.user_roles(user_id,org_id,role) select id,'11111111-1111-4111-8111-111111111111','student'
 from unnest(array['00000000-0000-4000-8000-000000000944','00000000-0000-4000-8000-000000000945','00000000-0000-4000-8000-000000000946']::uuid[]) id;
set local role service_role;
select matches(pg_temp.sqlstate_of($$update public.student_profiles set user_id='00000000-0000-4000-8000-000000000905' where user_id='00000000-0000-4000-8000-000000000944'$$),
 '^(42501|23514|22023)$','G4: a student row without a username cannot be re-pointed at an active account');
-- The roster_only half is checked at commit; SET CONSTRAINTS ... IMMEDIATE runs that check now, inside the statement.
select matches(pg_temp.sqlstate_of($$update public.student_profiles set username='test.pupil.944' where user_id='00000000-0000-4000-8000-000000000944';
 set constraints guard_roster_username immediate$$),
 '^(42501|23514|22023)$','G4: a plain writer cannot give a roster_only pupil a username');
select matches(pg_temp.sqlstate_of($$update public.student_profiles set user_id='00000000-0000-4000-8000-000000000945' where user_id='00000000-0000-4000-8000-000000000946';
 set constraints guard_roster_username immediate$$),
 '^(42501|23514|22023)$','G4: a student row with a username cannot be re-pointed at a roster_only person');
reset role;
select matches(pg_temp.sqlstate_of($$update public.student_profiles set username='test.pupil.944' where user_id='00000000-0000-4000-8000-000000000944';
 set constraints guard_roster_username immediate$$),
 '^(42501|23514|22023)$','G4: even owner-level code cannot leave a username on a roster_only pupil');
select matches(pg_temp.sqlstate_of($$insert into public.student_profiles(user_id,org_id,username) values('00000000-0000-4000-8000-000000000945','11111111-1111-4111-8111-111111111111','test.pupil.945');
 set constraints guard_roster_username immediate$$),
 '^(42501|23514|22023)$','G4: nor record a roster_only pupil with a username');
-- The Phase 2 give-login path: owner-level code sets the username and activates the pupil in one transaction.
select lives_ok($$update public.student_profiles set username='test.pupil.944' where user_id='00000000-0000-4000-8000-000000000944';
 update public.profiles set status='active' where id='00000000-0000-4000-8000-000000000944';
 set constraints guard_roster_username immediate; set constraints guard_roster_username deferred$$,
 'G4 carve-out: owner-level code gives a roster_only pupil a username and a login in one transaction');
select is((select p.status||'|'||s.username from public.profiles p join public.student_profiles s on s.user_id=p.id where p.id='00000000-0000-4000-8000-000000000944'),
 'active|test.pupil.944','the pupil is now active with the username');

-- G7: rosters accept roster_only pupils (admin REST insert), and the class teacher sees them.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000901')$$,
 'G7: an admin adds a roster_only pupil to a class roster');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((select string_agg(p.display_name,',') from public.class_members m join public.profiles p on p.id=m.student_id
 where m.class_id='c1000000-0000-4000-8000-000000000001' and m.student_id='00000000-0000-4000-8000-000000000901'),'Test Pupil 1',
 'the class teacher sees the no-login pupil on the roster');
reset role;

-- C8/P10 (design r2 section 6): an algonova class runs on the ops side, and roster_only pupils joined by ref count in
-- its reports (present and total), for every session that ends on or after joined_at.
set local role service_role;
select is(pg_temp.try($$select public.add_class_members_by_ref('00000000-0000-4000-8000-000000000001','[
 {"class_ref":"classdb:tp902","person_ref":"reg:0000000000000901","joined_at":"1999-03-01"},
 {"class_ref":"classdb:tp902","person_ref":"reg:0000000000000906","joined_at":"1999-03-01T09:00:00+07:00"}]')::text$$),'2',
 'two roster_only pupils join the second imported class with past join dates (a date, and a timestamp with offset)');
reset role;
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at)
select '5e000000-0000-4000-8000-000000000951',c.org_id,c.id,c.teacher_id,'1999-03-07 06:00Z','1999-03-07 07:00Z' from public.classes c
 where c.org_id='11111111-1111-4111-8111-111111111111' and c.source_ref='classdb:tp902';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select lives_ok($$select public.save_teaching_log('5e000000-0000-4000-8000-000000000951','{}','[{"student_id":"00000000-0000-4000-8000-000000000901","present":true},{"student_id":"00000000-0000-4000-8000-000000000906","present":false}]',0,'',false,false)$$,
 'the teacher reports a past session of an algonova class with attendance for roster_only pupils');
select is((select present||'/'||total from public.teaching_logs where session_id='5e000000-0000-4000-8000-000000000951'),'1/2',
 'the report counts roster_only pupils in present and total');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is(pg_temp.try($$select count(*)::text from public.schedule_sessions((select id from public.classes where org_id='11111111-1111-4111-8111-111111111111' and source_ref='classdb:tp902'),null,null,'2099-01-04 06:10Z',60,2)$$),'2',
 'an admin schedules weekly sessions for an algonova class');
reset role;

-- P17: an invitation for a pupil without a login is never accepted. Such an invitation can only exist by bypassing
-- G1 and G6 (fixture); the seeded invitation for pupil 4 is refused while pupil 4 is roster_only, accepted once active.
set local session_replication_role = replica;
update public.profiles set status='roster_only' where id='00000000-0000-4000-8000-000000000004';
set local session_replication_role = origin;
set local role service_role;
select throws_ok($$select public.accept_parent_token('00000000-0000-4000-8000-000000000006',repeat('91',32))$$,'42501','Invalid invitation',
 'P17: accept_parent_token refuses an invitation for a roster_only pupil');
reset role;
set local session_replication_role = replica;
update public.profiles set status='active' where id='00000000-0000-4000-8000-000000000004';
set local session_replication_role = origin;
set local role service_role;
select lives_ok($$select public.accept_parent_token('00000000-0000-4000-8000-000000000006',repeat('91',32))$$,
 'control: the same invitation is accepted once the pupil has a login');
reset role;

-- A roster_only JWT (never issued, but pinned): current_org() is NULL, so RLS and RPCs deny everything.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000901',true);
set local role authenticated;
select is(public.current_org(),null::uuid,'a roster_only pupil has no active organization');
select ok(not public.has_role('student'),'a roster_only pupil holds no usable role');
select is((select count(*) from public.profiles)+(select count(*) from public.student_profiles)+(select count(*) from public.user_roles)+(select count(*) from public.person_refs),0::bigint,
 'RLS shows a roster_only pupil no people rows, not even their own');
select is((select count(*) from public.classes)+(select count(*) from public.class_members)+(select count(*) from public.lessons),0::bigint,
 'RLS shows no class or lesson rows although the pupil is enrolled in a class with open lessons');
select is((select count(*) from public.sessions)+(select count(*) from public.teaching_logs)+(select count(*) from public.attendance)+(select count(*) from public.teacher_notes),0::bigint,
 'RLS shows no sessions, reports, attendance or notes although the pupil has an attendance row');
select is(public.get_my_course_map(),'[]'::jsonb,'the course map is empty');
select throws_ok($$select public.update_my_preferences('en',null,null)$$,'42501',null,'write RPCs refuse a roster_only pupil');
reset role;

-- person_refs: admin-read only, per school; no direct writes.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is((select count(*)::integer from public.person_refs where source_ref in ('reg:0000000000000901','reg:0000000000000902','reg:0000000000000906','app:0000000000000002')),4,
 'an admin reads the school''s refs');
select throws_ok($$insert into public.person_refs(org_id,source_ref,person_id) values('11111111-1111-4111-8111-111111111111','reg:0000000000000905','00000000-0000-4000-8000-000000000905')$$,
 '42501',null,'an admin cannot write refs directly');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select is((select count(*)::integer from public.person_refs where org_id='11111111-1111-4111-8111-111111111111'),0,'another school''s admin reads none of them');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((select count(*)::integer from public.person_refs),0,'a teacher reads no refs, not even the own one');
reset role;
set local role anon;
select throws_ok($$select * from public.person_refs$$,'42501',null,'anonymous cannot read refs');
reset role;

select * from finish();
rollback;

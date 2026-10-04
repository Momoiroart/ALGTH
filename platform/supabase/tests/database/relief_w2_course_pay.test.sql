begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Relief W2: course pay defaults (20261004110000_operational_course_pay.sql and the Owner's 12:56 correction
-- 20261004133000_course_pay_default_choice.sql). The catalog is a default, not an override: an explicit admin pay
-- choice wins; a null choice takes the course mapping; an unmapped course leaves the caller's or template's inputs;
-- teacher-made (unscheduled) meetings take the mapping, else their template. Real IL time is kept. Nothing existing is
-- repriced. Synthetic rows only (b2…); all of it rolls back.
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at) values
 ('00000000-0000-4000-8000-0000000b2001','authenticated','authenticated','w2-1@example.test','{}','{}',now(),now());
insert into public.profiles(id,org_id,display_name,status) values
 ('00000000-0000-4000-8000-0000000b2001','11111111-1111-4111-8111-111111111111','W2 teacher','active');
insert into public.user_roles(user_id,org_id,role) values
 ('00000000-0000-4000-8000-0000000b2001','11111111-1111-4111-8111-111111111111','teacher');
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('ca000b20-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','W2 mapped regular class','00000000-0000-4000-8000-0000000b2001','active'),
 ('ca000b20-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','W2 unmapped class','00000000-0000-4000-8000-0000000b2001','active'),
 ('ca000b20-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','W2 IL class','00000000-0000-4000-8000-0000000b2001','active'),
 ('ca000b20-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','W2 no-course class','00000000-0000-4000-8000-0000000b2001','active');
create function pg_temp.as_user(p uuid) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $f$;
create temporary table w2_seen(label text, pay_kind text, levels text[], source uuid, minutes integer);
grant select,insert on w2_seen to authenticated;

-- 1. The admin sets up three courses and assigns them.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select lives_ok($$select public.save_operational_course('c0000b20-0000-4000-8000-000000000001',0,'W2 Python Pro','local','active',false,'{}')$$,'course 1 created');
select lives_ok($$select public.save_operational_course('c0000b20-0000-4000-8000-000000000002',0,'W2 Unmapped','custom','active',false,'{}')$$,'course 2 created (no pay mapping)');
select lives_ok($$select public.save_operational_course('c0000b20-0000-4000-8000-000000000003',0,'W2 IL course','local','active',false,'{}')$$,'course 3 created');
select throws_ok($$select public.set_operational_course_pay('c0000b20-0000-4000-8000-000000000001',1,'regular','{}')$$,'22023',null,'regular needs a level');
select throws_ok($$select public.set_operational_course_pay('c0000b20-0000-4000-8000-000000000001',1,'IL','{python-pro}')$$,'22023',null,'IL takes no level');
select throws_ok($$select public.set_operational_course_pay('c0000b20-0000-4000-8000-000000000001',1,'regular','{made-up-level}')$$,'22023',null,'an unknown level is refused');
select is((public.set_operational_course_pay('c0000b20-0000-4000-8000-000000000001',1,'regular','{python-pro}')).revision,2::bigint,'course 1 mapped regular {python-pro}');
select is((public.set_operational_course_pay('c0000b20-0000-4000-8000-000000000001',1,'regular','{python-pro}')).revision,2::bigint,'the same mapping again is a no-op, even with a stale revision');
select throws_ok($$select public.set_operational_course_pay('c0000b20-0000-4000-8000-000000000001',1,'CUD','{}')$$,'40001',null,'a stale revision with a new mapping is refused');
select is((select detail->'before'->>'pay_kind' from public.audit_log where action='operational_course.pay_defaults_changed' and entity_id='c0000b20-0000-4000-8000-000000000001' order by id desc limit 1),null,'the audit row records the previous (empty) mapping');
select is((public.set_operational_course_pay('c0000b20-0000-4000-8000-000000000003',1,'IL','{}')).default_pay_kind,'IL','course 3 mapped IL');
select lives_ok($$select public.set_class_operational_course('ca000b20-0000-4000-8000-000000000001','c0000b20-0000-4000-8000-000000000001',null)$$,'class 1 gets course 1');
select lives_ok($$select public.set_class_operational_course('ca000b20-0000-4000-8000-000000000002','c0000b20-0000-4000-8000-000000000002',null)$$,'class 2 gets the unmapped course');
select lives_ok($$select public.set_class_operational_course('ca000b20-0000-4000-8000-000000000003','c0000b20-0000-4000-8000-000000000003',null)$$,'class 3 gets the IL course');

-- 2. Admin bookings through schedule_sessions (one 90-minute meeting each, in 2027).
insert into w2_seen select 'mapped, no choice',pay_kind,course_levels,course_pay_source_id,extract(epoch from ends_at-starts_at)::integer/60
 from public.schedule_sessions('ca000b20-0000-4000-8000-000000000001',null,null,'2027-05-03 03:00Z',90,1,'weekly',null,'{}');
insert into w2_seen select 'mapped, explicit CUD',pay_kind,course_levels,course_pay_source_id,extract(epoch from ends_at-starts_at)::integer/60
 from public.schedule_sessions('ca000b20-0000-4000-8000-000000000001',null,null,'2027-05-04 03:00Z',90,1,'catchup','CUD','{}');
insert into w2_seen select 'mapped, explicit IL',pay_kind,course_levels,course_pay_source_id,extract(epoch from ends_at-starts_at)::integer/60
 from public.schedule_sessions('ca000b20-0000-4000-8000-000000000001',null,null,'2027-05-05 03:00Z',90,1,'private','IL','{}');
insert into w2_seen select 'mapped, explicit other level',pay_kind,course_levels,course_pay_source_id,extract(epoch from ends_at-starts_at)::integer/60
 from public.schedule_sessions('ca000b20-0000-4000-8000-000000000001',null,null,'2027-05-06 03:00Z',90,1,'weekly','regular','{front-end}');
insert into w2_seen select 'unmapped, no choice',pay_kind,course_levels,course_pay_source_id,extract(epoch from ends_at-starts_at)::integer/60
 from public.schedule_sessions('ca000b20-0000-4000-8000-000000000002',null,null,'2027-05-07 03:00Z',90,1,'weekly',null,'{coding-knight}');
insert into w2_seen select 'IL course, no choice, 90 minutes',pay_kind,course_levels,course_pay_source_id,extract(epoch from ends_at-starts_at)::integer/60
 from public.schedule_sessions('ca000b20-0000-4000-8000-000000000003',null,null,'2027-05-08 03:00Z',90,1,'private',null,'{}');
insert into w2_seen select 'no course, no choice',pay_kind,course_levels,course_pay_source_id,extract(epoch from ends_at-starts_at)::integer/60
 from public.schedule_sessions('ca000b20-0000-4000-8000-000000000004',null,null,'2027-05-09 03:00Z',90,1,'weekly',null,'{python-start}');
reset role;
select results_eq($$select pay_kind,levels,source is not null,minutes from w2_seen where label='mapped, no choice'$$,$$select * from (values('regular'::text,'{python-pro}'::text[],true,90)) v$$,'a null choice takes the course mapping, with provenance');
select results_eq($$select pay_kind,levels,source is not null from w2_seen where label='mapped, explicit CUD'$$,$$select * from (values('CUD'::text,'{}'::text[],false)) v$$,'an explicit CUD survives on a mapped class, no provenance');
select results_eq($$select pay_kind,levels,source is not null,minutes from w2_seen where label='mapped, explicit IL'$$,$$select * from (values('IL'::text,'{}'::text[],false,90)) v$$,'an explicit 90-minute IL survives (no 60-minute veto)');
select results_eq($$select pay_kind,levels,source is not null from w2_seen where label='mapped, explicit other level'$$,$$select * from (values('regular'::text,'{front-end}'::text[],false)) v$$,'an explicit level survives');
select results_eq($$select pay_kind,levels,source is not null from w2_seen where label='unmapped, no choice'$$,$$select * from (values('regular'::text,'{coding-knight}'::text[],false)) v$$,'an unmapped course keeps the caller''s inputs');
select results_eq($$select pay_kind,levels,source is not null,minutes from w2_seen where label='IL course, no choice, 90 minutes'$$,$$select * from (values('IL'::text,'{}'::text[],true,90)) v$$,'an IL mapping keeps the real 90 minutes');
select results_eq($$select pay_kind,levels,source is not null from w2_seen where label='no course, no choice'$$,$$select * from (values('regular'::text,'{python-start}'::text[],false)) v$$,'no course: inputs as before');

-- 3. Teacher-made (unscheduled) meetings and direct inserts, as the table owner.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,unscheduled,created_by)
values ('5e000b20-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ca000b20-0000-4000-8000-000000000001','00000000-0000-4000-8000-0000000b2001','2027-05-10 03:00Z','2027-05-10 04:30Z','private','CUD','{}',true,'00000000-0000-4000-8000-0000000b2001'),
       ('5e000b20-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','ca000b20-0000-4000-8000-000000000002','00000000-0000-4000-8000-0000000b2001','2027-05-11 03:00Z','2027-05-11 04:30Z','weekly','regular','{coding-knight}',true,'00000000-0000-4000-8000-0000000b2001');
select results_eq($$select pay_kind,course_levels,course_pay_source_id is not null from public.sessions where id='5e000b20-0000-4000-8000-000000000001'$$,$$select * from (values('regular'::text,'{python-pro}'::text[],true)) v$$,'a teacher-made meeting on a mapped class takes the mapping over its template');
select results_eq($$select pay_kind,course_levels,course_pay_source_id is not null from public.sessions where id='5e000b20-0000-4000-8000-000000000002'$$,$$select * from (values('regular'::text,'{coding-knight}'::text[],false)) v$$,'a teacher-made meeting on an unmapped class keeps its template');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,course_pay_source_id,course_pay_source_revision)
values ('5e000b20-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','ca000b20-0000-4000-8000-000000000004','00000000-0000-4000-8000-0000000b2001','2027-05-12 03:00Z','2027-05-12 04:30Z','regular','{python-start}','c0000b20-0000-4000-8000-000000000001',9);
select is((select course_pay_source_id from public.sessions where id='5e000b20-0000-4000-8000-000000000003'),null,'forged provenance is cleared on a class with no course');

-- 4. Changing a mapping reprices nothing already booked.
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select lives_ok($$select public.set_operational_course_pay('c0000b20-0000-4000-8000-000000000001',2,'regular','{coding-knight}')$$,'course 1 remapped to {coding-knight}');
reset role;
select is((select count(*) from public.sessions where class_id='ca000b20-0000-4000-8000-000000000001' and course_levels='{coding-knight}'),0::bigint,'no booked meeting of class 1 changed its levels');
select is((select course_pay_source_revision from public.sessions s join w2_seen w on w.source=s.course_pay_source_id where s.class_id='ca000b20-0000-4000-8000-000000000001' and s.starts_at='2027-05-03 03:00Z'),2::bigint,'the booked meeting keeps the revision it was booked with');

-- 5. Weekly generation on the IL class with a 90-minute slot: no veto, dry run and real run.
update public.classes set starts_on='2027-06-01',ends_on='2027-06-14',weekly_pattern='[{"day":2,"start":"10:00","minutes":90}]'::jsonb where id='ca000b20-0000-4000-8000-000000000003';
select pg_temp.as_user('00000000-0000-4000-8000-000000000001');
select is((public.generate_class_sessions('ca000b20-0000-4000-8000-000000000003','2027-06-01','2027-06-14','private',null,'{}','{}',true))->>'created','2','a dry run on an IL course with 90-minute slots counts both meetings');
select is((public.generate_class_sessions('ca000b20-0000-4000-8000-000000000003','2027-06-01','2027-06-14','private',null,'{}','{}',false))->>'created','2','the real run creates them');
reset role;
select results_eq($$select distinct pay_kind,extract(epoch from ends_at-starts_at)::integer/60 from public.sessions where class_id='ca000b20-0000-4000-8000-000000000003' and starts_at>='2027-06-01'$$,$$select * from (values('IL'::text,90)) v$$,'generated IL meetings keep 90 minutes');

-- 6. The former-course teacher read is gone: a teacher sees a course only through a current or historic class.
select pg_temp.as_user('00000000-0000-4000-8000-0000000b2001');
select is((select count(*) from public.operational_courses where id::text like 'c0000b20%'),3::bigint,'the class teacher reads the three courses of their classes');
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-000000000003');
select is((select count(*) from public.operational_courses where id::text like 'c0000b20%'),0::bigint,'another teacher reads none');
reset role;

select * from finish();
rollback;

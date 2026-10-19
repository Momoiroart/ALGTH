-- Rule 38 parent registration form: entirely synthetic school, transaction rollback. Relief executes.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(42);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('8e1b5000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.h(t text) returns text language sql immutable as $$ select md5(t)||md5(t||'x') $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;
create function pg_temp.entry(e text, phone text, nick text, y int) returns jsonb language sql stable as $$
 select jsonb_build_object('email',e,'contact_name','Synthetic Parent','phone',phone,'consent_version','draft-2026-10-19',
  'weekdays',jsonb_build_array(6,7),'time_band','morning','course_id',pg_temp.k(40),
  'children',jsonb_build_array(jsonb_build_object('nickname',nick,'birth_year',y))) $$;

insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic registration school'),(pg_temp.k(9),'Synthetic foreign school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','reg-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,7) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic admin','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic teacher','active'),
 (pg_temp.k(4),pg_temp.k(1),'Synthetic parent','active'),(pg_temp.k(5),pg_temp.k(1),'Mali','active'),
 (pg_temp.k(6),pg_temp.k(9),'Synthetic foreign admin','active'),(pg_temp.k(7),pg_temp.k(1),'Somchai','active');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(4),pg_temp.k(1),'parent'),(pg_temp.k(5),pg_temp.k(1),'student'),(pg_temp.k(6),pg_temp.k(9),'admin'),(pg_temp.k(7),pg_temp.k(1),'student');
insert into public.student_profiles(user_id,org_id,username) values(pg_temp.k(5),pg_temp.k(1),'synthetic.mali'),(pg_temp.k(7),pg_temp.k(1),'synthetic.somchai');
insert into public.guardian_links(org_id,guardian_id,student_id) values(pg_temp.k(1),pg_temp.k(4),pg_temp.k(5));
insert into public.classes(id,org_id,name,teacher_id,status,branch,starts_on,ends_on) values
 (pg_temp.k(30),pg_temp.k(1),'Synthetic ended class',pg_temp.k(3),'archived','Samyan',current_date-200,current_date-30);
insert into public.class_members(org_id,class_id,student_id) values(pg_temp.k(1),pg_temp.k(30),pg_temp.k(5));
insert into public.operational_courses(id,org_id,name,kind) values(pg_temp.k(40),pg_temp.k(1),'Synthetic Python','local'),
 (pg_temp.k(41),pg_temp.k(1),'Synthetic archived course','local');
update public.operational_courses set status='archived' where id=pg_temp.k(41);

-- Grants: the schema and its tables are closed to every API role; submit is the service role's only door.
select ok(not has_schema_privilege('anon','registration_private','usage'),'anon cannot reach the private schema');
select ok(not has_schema_privilege('authenticated','registration_private','usage'),'signed-in users cannot reach the private schema');
select ok(not has_schema_privilege('service_role','registration_private','usage'),'the service role cannot read the private schema directly');
select ok(not has_function_privilege('anon','public.submit_parent_registration(uuid,jsonb,text,text,text)','execute'),'anon cannot submit directly');
select ok(not has_function_privilege('authenticated','public.submit_parent_registration(uuid,jsonb,text,text,text)','execute'),'signed-in users cannot submit directly');
select ok(has_function_privilege('service_role','public.submit_parent_registration(uuid,jsonb,text,text,text)','execute'),'the edge function (service role) submits');
select ok(not has_function_privilege('anon','public.list_parent_registrations(text)','execute'),'anon cannot list');
select ok(not has_function_privilege('authenticated','public.registration_courses(uuid)','execute'),'the course list is service-only');

-- Submit (as the service role).
set local role service_role;
select is(public.submit_parent_registration(pg_temp.k(1),pg_temp.entry(' Reg-4@Example.TEST ','+66812345678','Mali',2016),pg_temp.h('ip1'),pg_temp.h('e4'),pg_temp.h('p1')),'ok','a good entry is stored');
select is(public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('new.parent@example.test','+66812345678','Ploy',2017),pg_temp.h('ip1'),pg_temp.h('e8'),pg_temp.h('p1')),'ok','a second entry with the same phone');
select throws_ok($$select public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('bad@example.test','0812345678','Ploy',2017),pg_temp.h('ip2'),pg_temp.h('e9'),pg_temp.h('p2'))$$,'22023',null,'a phone not in E.164 is refused');
select throws_ok($$select public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('bad@example.test','+66812345678','Ploy',1990),pg_temp.h('ip2'),pg_temp.h('e9'),pg_temp.h('p2'))$$,'22023',null,'a birth year outside ages 2-20 is refused');
select throws_ok($$select public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('bad@example.test','+66812345678','Ploy',2017)||'{"course_id":"8e1b5000-0000-4000-8000-000000000041"}',pg_temp.h('ip2'),pg_temp.h('e9'),pg_temp.h('p2'))$$,'22023',null,'an archived course is refused');
select throws_ok($$select public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('bad@example.test','+66812345678',E'Ploy​',2017),pg_temp.h('ip2'),pg_temp.h('e9'),pg_temp.h('p2'))$$,'22023',null,'a zero-width character in a nickname is refused');
select throws_ok($$select public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('bad@example.test','+66812345678','Ploy',2017)||'{"weekdays":[8]}',pg_temp.h('ip2'),pg_temp.h('e9'),pg_temp.h('p2'))$$,'22023',null,'weekday 8 is refused');
select throws_ok($$select public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('bad@example.test','+66812345678','Ploy',2017),'nothex',pg_temp.h('e9'),pg_temp.h('p2'))$$,'22023',null,'an unkeyed network value is refused');
-- 5 hits per network key per hour: two counted above, then three more fill the hour (refused shapes roll back their hit).
select is(public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('a1@example.test','+66812345671','A',2016),pg_temp.h('ip1'),pg_temp.h('a1'),pg_temp.h('q1')),'ok','third from one network');
select is(public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('a2@example.test','+66812345672','B',2016),pg_temp.h('ip1'),pg_temp.h('a2'),pg_temp.h('q2')),'ok','fourth from one network');
select is(public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('a3@example.test','+66812345673','C',2016),pg_temp.h('ip1'),pg_temp.h('a3'),pg_temp.h('q3')),'ok','fifth from one network');
select is(public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('a4@example.test','+66812345674','D',2016),pg_temp.h('ip1'),pg_temp.h('a4'),pg_temp.h('q4')),'limited','the sixth in an hour is limited');
select is(public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('a4@example.test','+66812345674','D',2016),pg_temp.h('ip3'),pg_temp.h('a4'),pg_temp.h('q4')),'ok','another network still gets in');
select is(public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('a4@example.test','+66812345674','D',2016),pg_temp.h('ip4'),pg_temp.h('a4'),pg_temp.h('q4')),'ok','the same email twice');
select is(public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('a4@example.test','+66812345674','D',2016),pg_temp.h('ip5'),pg_temp.h('a4'),pg_temp.h('q4')),'ok','the same email three times');
select is(public.submit_parent_registration(pg_temp.k(1),pg_temp.entry('a4@example.test','+66812345674','D',2016),pg_temp.h('ip6'),pg_temp.h('a4'),pg_temp.h('q4')),'limited','a fourth from one email in a day is limited');
select is(jsonb_array_length(public.registration_courses(pg_temp.k(1))),1,'the public course list holds active courses only');
reset role;

create temporary table ids as select r.id, c.nickname from registration_private.requests r join registration_private.children c on c.request_id=r.id
 where r.org_id=pg_temp.k(1);
grant select on ids to authenticated;

-- Admin reads.
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.list_parent_registrations(null)$$,'42501',null,'a teacher cannot list');
select throws_ok($$select public.reveal_parent_registration_contact((select id from ids where nickname='Mali'))$$,'42501',null,'a teacher cannot reveal a contact');
select pg_temp.as_user(pg_temp.k(6));
select is(jsonb_array_length(public.list_parent_registrations(null)),0,'another school''s admin sees none of them');
select pg_temp.as_user(pg_temp.k(2));
select is(jsonb_array_length(public.list_parent_registrations('new')),8,'the admin lists the 8 stored entries');
select ok(not (public.list_parent_registrations(null)::text ~ '(contact_name|phone|\+668)'),'the list carries no contact name or phone');
select is((select (x->>'known_parent')::boolean from jsonb_array_elements(public.list_parent_registrations(null)) x where x->>'email'='reg-4@example.test'),true,'the email is lowercased and flagged as a known parent');
select is(public.reveal_parent_registration_contact((select id from ids where nickname='Mali'))->>'phone','+66812345678','the admin reveals the phone');
select ok(exists(select 1 from public.audit_log where org_id=pg_temp.k(1) and action='registration.contact_revealed' and actor_id=pg_temp.k(2)),'the reveal is audited');
select is(public.match_parent_registration((select id from ids where nickname='Mali'))#>>'{parent,id}',pg_temp.k(4)::text,'the match finds the parent by email');
select is((public.match_parent_registration((select id from ids where nickname='Mali'))#>>'{parent,returning}')::boolean,true,'no active class: a returning parent');
select is(public.match_parent_registration((select id from ids where nickname='Mali'))#>>'{children,0,candidates,0}',pg_temp.k(5)::text,'the nickname matches the parent''s child');
select is(jsonb_array_length(public.match_parent_registration((select id from ids where nickname='Mali'))->'earlier_entries'),1,'the same phone links the other entry');
select throws_ok($$select public.link_parent_registration((select id from ids where nickname='Mali'),pg_temp.k(4),jsonb_build_array(jsonb_build_object('position',1,'student_id',pg_temp.k(7))))$$,'22023',null,'a pupil not linked to that parent cannot be linked');
select lives_ok($$select public.link_parent_registration((select id from ids where nickname='Mali'),pg_temp.k(4),jsonb_build_array(jsonb_build_object('position',1,'student_id',pg_temp.k(5))))$$,'the admin links the entry');
select throws_ok($$select public.reveal_parent_registration_contact((select id from ids where nickname='Mali'))$$,'P0002',null,'the contact is gone after linking (rule 38g)');
select throws_ok($$select public.set_parent_registration_status((select id from ids where nickname='Mali'),'spam')$$,'40001',null,'a linked entry keeps its status');
reset role;
update registration_private.requests set delete_after=now()-interval '1 second' where org_id=pg_temp.k(1) and parent_email='a1@example.test';
select pg_temp.as_user(pg_temp.k(2));
select is(jsonb_array_length(public.list_parent_registrations(null)),7,'an entry past 180 days is purged on the next read');
select * from finish();
rollback;

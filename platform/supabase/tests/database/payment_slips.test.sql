-- Rule 39 payment slips: entirely synthetic school, transaction rollback. Relief executes. No file is stored here: the
-- edge function makes and reads the bucket objects; these tests cover the rows, the checks and the audit.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(54);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('8e1b5100-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;

-- k(2) admin, k(3) teacher, k(4) parent of k(5), k(6) parent of k(7), k(8) a second parent of k(5) (staff can never be parents: staff_not_parents), k(3) also teaches the slip class,
-- k(10) another school's admin, k(11) a parent whose link to k(5) is not verified.
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic slip school'),(pg_temp.k(9),'Synthetic foreign school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','slip-'||n||'@example.test','{}','{}',now(),now() from unnest(array[2,3,4,5,6,7,8,10,11]) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic admin','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic teacher','active'),
 (pg_temp.k(4),pg_temp.k(1),'Synthetic parent A','active'),(pg_temp.k(5),pg_temp.k(1),'Synthetic pupil A','active'),
 (pg_temp.k(6),pg_temp.k(1),'Synthetic parent B','active'),(pg_temp.k(7),pg_temp.k(1),'Synthetic pupil B','active'),
 (pg_temp.k(8),pg_temp.k(1),'Synthetic second parent A','active'),(pg_temp.k(10),pg_temp.k(9),'Synthetic foreign admin','active'),
 (pg_temp.k(11),pg_temp.k(1),'Synthetic unverified parent','active');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(4),pg_temp.k(1),'parent'),(pg_temp.k(5),pg_temp.k(1),'student'),(pg_temp.k(6),pg_temp.k(1),'parent'),(pg_temp.k(7),pg_temp.k(1),'student'),
 (pg_temp.k(8),pg_temp.k(1),'parent'),(pg_temp.k(10),pg_temp.k(9),'admin'),(pg_temp.k(11),pg_temp.k(1),'parent');
insert into public.student_profiles(user_id,org_id,username) values(pg_temp.k(5),pg_temp.k(1),'synthetic.slip.a'),(pg_temp.k(7),pg_temp.k(1),'synthetic.slip.b');
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(pg_temp.k(1),pg_temp.k(4),pg_temp.k(5),now()),
 (pg_temp.k(1),pg_temp.k(6),pg_temp.k(7),now()),(pg_temp.k(1),pg_temp.k(8),pg_temp.k(5),now()),(pg_temp.k(1),pg_temp.k(11),pg_temp.k(5),null);
insert into public.classes(id,org_id,name,teacher_id,status) values(pg_temp.k(30),pg_temp.k(1),'Synthetic slip class',pg_temp.k(3),'active'),
 (pg_temp.k(31),pg_temp.k(1),'Synthetic other class',pg_temp.k(3),'active');
insert into public.class_members(org_id,class_id,student_id) values(pg_temp.k(1),pg_temp.k(30),pg_temp.k(5)),(pg_temp.k(1),pg_temp.k(30),pg_temp.k(7));
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2026-11-07 03:00Z','2026-11-07 04:30Z'),
 (pg_temp.k(41),pg_temp.k(1),pg_temp.k(31),pg_temp.k(3),'2026-11-07 05:00Z','2026-11-07 06:30Z');
create temporary table slip_ids(name text primary key, id uuid not null);
grant all on slip_ids to authenticated, service_role;

-- Grants and storage.
select ok(not has_schema_privilege('anon','slip_private','usage'),'anon cannot reach the private schema');
select ok(not has_schema_privilege('authenticated','slip_private','usage'),'signed-in users cannot reach the private schema');
select ok(not has_schema_privilege('service_role','slip_private','usage'),'the service role cannot read the private schema directly');
select ok(not has_table_privilege('authenticated','slip_private.slips','select'),'the slip table is not readable by signed-in users');
select ok(not has_function_privilege('authenticated','public.prepare_payment_slip(uuid,uuid,uuid,text,integer)','execute'),'signed-in users cannot prepare directly');
select ok(has_function_privilege('service_role','public.prepare_payment_slip(uuid,uuid,uuid,text,integer)','execute'),'the edge function prepares');
select ok(not has_function_privilege('authenticated','public.payment_slip_view_path(uuid,uuid)','execute'),'signed-in users cannot ask for a file path');
select ok(not has_function_privilege('authenticated','public.remove_payment_slip_record(uuid,uuid)','execute'),'removal goes through the edge function');
select ok(not has_function_privilege('anon','public.list_my_payment_slips(uuid)','execute'),'anon cannot list');
select ok(not has_function_privilege('service_role','public.review_payment_slip(uuid,text)','execute'),'review is for signed-in admins only');
select is((select public from storage.buckets where id='payment-slips'),false,'the bucket is private');
select is((select file_size_limit from storage.buckets where id='payment-slips'),5242880::bigint,'the bucket takes at most 5 MB');
select is((select count(*)::int from pg_policies where schemaname='storage' and tablename='objects'
 and (coalesce(qual,'') ~ 'payment-slips' or coalesce(with_check,'') ~ 'payment-slips')),0,'no storage policy opens the bucket');

-- The switch is off (no settings row).
select pg_temp.as_user(pg_temp.k(4));
select is(public.payment_slips_enabled(),false,'the switch reads off');
reset role;
set local role service_role;
select throws_ok($$select public.prepare_payment_slip(pg_temp.k(4),pg_temp.k(40),pg_temp.k(5),'image/png',1000)$$,'55000',null,'switch off: every upload is refused');
reset role;
insert into slip_private.settings(org_id,enabled) values(pg_temp.k(1),true);
select pg_temp.as_user(pg_temp.k(4));
select is(public.payment_slips_enabled(),true,'the switch reads on');
reset role;

-- Prepare and finish (edge, service role).
set local role service_role;
select throws_ok($$select public.prepare_payment_slip(pg_temp.k(6),pg_temp.k(40),pg_temp.k(5),'image/png',1000)$$,'42501',null,'the parent of another child is refused');
select throws_ok($$select public.prepare_payment_slip(pg_temp.k(11),pg_temp.k(40),pg_temp.k(5),'image/png',1000)$$,'42501',null,'an unverified link is refused');
select throws_ok($$select public.prepare_payment_slip(pg_temp.k(3),pg_temp.k(40),pg_temp.k(5),'image/png',1000)$$,'42501',null,'a teacher is refused');
select throws_ok($$select public.prepare_payment_slip(pg_temp.k(4),pg_temp.k(41),pg_temp.k(5),'image/png',1000)$$,'42501',null,'a session of a class the pupil is not in is refused');
select throws_ok($$select public.prepare_payment_slip(pg_temp.k(4),pg_temp.k(40),pg_temp.k(5),'image/gif',1000)$$,'22023',null,'another file type is refused');
select throws_ok($$select public.prepare_payment_slip(pg_temp.k(4),pg_temp.k(40),pg_temp.k(5),'image/png',5242881)$$,'22023',null,'a file over 5 MB is refused');
insert into slip_ids select 'bad', (public.prepare_payment_slip(pg_temp.k(4),pg_temp.k(40),pg_temp.k(5),'image/png',1000)->>'id')::uuid;
select matches(public.payment_slip_upload_path(pg_temp.k(4),(select id from slip_ids where name='bad')),'^8e1b5100-0000-4000-8000-000000000001/[0-9a-f-]{36}\.png$','the path is school/slip.png');
select throws_ok($$select public.payment_slip_upload_path(pg_temp.k(6),(select id from slip_ids where name='bad'))$$,'P0002',null,'another parent cannot check the upload');
select throws_ok($$select public.payment_slip_view_path(pg_temp.k(4),(select id from slip_ids where name='bad'))$$,'42501',null,'an unchecked slip cannot be viewed');
select is(public.finish_payment_slip_upload(pg_temp.k(4),(select id from slip_ids where name='bad'),'application/pdf',1000),false,'a file whose bytes are not the announced type is refused');
reset role; -- the private schema is closed to every API role, so the test reads it as the owner
select is((select count(*)::int from slip_private.slips where id=(select id from slip_ids where name='bad')),0,'the refused row is gone');
set local role service_role;
insert into slip_ids select 'a', (public.prepare_payment_slip(pg_temp.k(4),pg_temp.k(40),pg_temp.k(5),'image/jpeg',2048)->>'id')::uuid;
select is(public.finish_payment_slip_upload(pg_temp.k(4),(select id from slip_ids where name='a'),'image/jpeg',2048),true,'a matching file is submitted');
insert into slip_ids select 'dual', (public.prepare_payment_slip(pg_temp.k(8),pg_temp.k(40),pg_temp.k(5),'application/pdf',4096)->>'id')::uuid;
select is(public.finish_payment_slip_upload(pg_temp.k(8),(select id from slip_ids where name='dual'),'application/pdf',4096),true,'a second parent of the same pupil uploads');

-- Viewing (39d).
select ok(public.payment_slip_view_path(pg_temp.k(4),(select id from slip_ids where name='a')) like '%.jpg','the uploader views the own slip');
select ok(public.payment_slip_view_path(pg_temp.k(2),(select id from slip_ids where name='a')) like '%.jpg','an active admin views it');
select throws_ok($$select public.payment_slip_view_path(pg_temp.k(3),(select id from slip_ids where name='a'))$$,'42501',null,'the class teacher never views a slip');
select throws_ok($$select public.payment_slip_view_path(pg_temp.k(8),(select id from slip_ids where name='a'))$$,'42501',null,'the pupil''s other parent cannot view this parent''s slip');
select ok(public.payment_slip_view_path(pg_temp.k(8),(select id from slip_ids where name='dual')) like '%.pdf','the second parent views only the slip they uploaded');
select throws_ok($$select public.payment_slip_view_path(pg_temp.k(10),(select id from slip_ids where name='a'))$$,'42501',null,'another school''s admin cannot view it');
select throws_ok($$select public.payment_slip_view_path(pg_temp.k(6),(select id from slip_ids where name='a'))$$,'42501',null,'another parent cannot view it');
reset role;

-- Browser lists.
select pg_temp.as_user(pg_temp.k(4));
select is(jsonb_array_length(public.list_my_payment_slips(pg_temp.k(40))),1,'the parent lists the own slip for the session');
select throws_ok($$select public.list_payment_slips(pg_temp.k(40),null)$$,'42501',null,'a parent cannot use the admin list');
select pg_temp.as_user(pg_temp.k(8));
select is((select array_agg(x->>'id') from jsonb_array_elements(public.list_my_payment_slips(null)) x),array[(select id::text from slip_ids where name='dual')],'the second parent lists only the own upload');
select throws_ok($$select public.list_payment_slips(pg_temp.k(40),null)$$,'42501',null,'a parent cannot list the session''s slips');
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.list_my_payment_slips(null)$$,'42501',null,'the class teacher has no own list');
select pg_temp.as_user(pg_temp.k(2));
select is(jsonb_array_length(public.list_payment_slips(pg_temp.k(40),null)),2,'the admin lists the session''s two checked slips');
select is(jsonb_array_length(public.list_payment_slips(null,pg_temp.k(30))),2,'the admin lists them by class');
select throws_ok($$select public.list_payment_slips(null,null)$$,'22023',null,'the admin list needs a session or a class');

-- Review and removal (39e).
select lives_ok($$select public.review_payment_slip((select id from slip_ids where name='a'),'accepted')$$,'the admin accepts a slip');
select throws_ok($$select public.review_payment_slip((select id from slip_ids where name='a'),'submitted')$$,'22023',null,'review sets accepted or rejected only');
select pg_temp.as_user(pg_temp.k(10));
select throws_ok($$select public.review_payment_slip((select id from slip_ids where name='a'),'rejected')$$,'P0002',null,'another school''s admin cannot review it');
reset role;
set local role service_role;
select throws_ok($$select public.remove_payment_slip_record(pg_temp.k(4),(select id from slip_ids where name='a'))$$,'40001',null,'a reviewed slip stays for the parent');
select ok(public.remove_payment_slip_record(pg_temp.k(8),(select id from slip_ids where name='dual')) like '%.pdf','the uploader removes the own submitted slip');
select ok(public.remove_payment_slip_record(pg_temp.k(2),(select id from slip_ids where name='a')) like '%.jpg','an admin removes a reviewed slip');
reset role;

-- The switch off again stops a started upload.
set local role service_role;
insert into slip_ids select 'late', (public.prepare_payment_slip(pg_temp.k(4),pg_temp.k(40),pg_temp.k(5),'image/webp',512)->>'id')::uuid;
reset role;
update slip_private.settings set enabled=false where org_id=pg_temp.k(1);
set local role service_role;
select throws_ok($$select public.finish_payment_slip_upload(pg_temp.k(4),(select id from slip_ids where name='late'),'image/webp',512)$$,'55000',null,'switch off: a started upload cannot finish');
reset role;

-- Audit: every read and change, IDs only.
select is((select array_agg(distinct action order by action) from public.audit_log where org_id=pg_temp.k(1) and action like 'payment_slip.%'),
 array['payment_slip.listed','payment_slip.listed_own','payment_slip.prepared','payment_slip.removed','payment_slip.reviewed',
  'payment_slip.upload_checked','payment_slip.upload_refused','payment_slip.uploaded','payment_slip.viewed'],'every kind of read and change is audited');
select is((select count(*)::int from public.audit_log where org_id=pg_temp.k(1) and action='payment_slip.viewed'),3,'each successful view is one audit row');
select ok(not exists(select 1 from public.audit_log where action like 'payment_slip.%' and detail::text ~ '(/|\.jpg|\.png|\.pdf|\.webp|Synthetic)'),'audit rows carry no path or name');

select * from finish();
rollback;

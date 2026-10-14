-- Source for Relief's protected DB gate. Entirely synthetic, isolated school,
-- transaction rollback. Writing this file does not apply migrations or run QA.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
create function pg_temp.k(n int) returns uuid language sql immutable as $$
 select ('8e070000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
 begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('request.jwt.claim.role','authenticated',true); perform set_config('role','authenticated',true); end $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic mixed booking school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','mixed-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,4) n;
insert into public.profiles(id,org_id,display_name,status)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic staff '||n,'active' from generate_series(2,4) n;
insert into public.user_roles(user_id,org_id,role) values
 (pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),(pg_temp.k(4),pg_temp.k(1),'teacher');
insert into public.classes(id,org_id,name,teacher_id,status)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic class '||n,pg_temp.k(3),'active' from generate_series(10,14) n;
insert into public.rooms(id,org_id,name,branch,allow_shared,active) values
 (pg_temp.k(20),pg_temp.k(1),'SY1','Samyan',false,true),(pg_temp.k(21),pg_temp.k(1),'SY2','Samyan',false,true),
 (pg_temp.k(22),pg_temp.k(1),'PK1','Pinklao',false,true),(pg_temp.k(23),pg_temp.k(1),'Z1','Online',false,true),
 (pg_temp.k(24),pg_temp.k(1),'Room E','',false,false);
insert into public.pay_rates(org_id,pay_kind,course_level,amount,per_minutes,valid_from,confirmed_by,confirmed_at) values
 (pg_temp.k(1),'regular','python-start',600,90,'2020-01-01',pg_temp.k(2),now()),
 (pg_temp.k(1),'regular','coding-knight',500,90,'2020-01-01',pg_temp.k(2),now());
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels) values
 (pg_temp.k(30),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-09-10 09:00+07','2026-09-10 10:30+07','regular','{python-start}'),
 (pg_temp.k(31),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-09-11 09:00+07','2026-09-11 10:30+07','regular','{python-start}'),
 (pg_temp.k(32),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-09-12 09:00+07','2026-09-12 10:00+07','regular','{python-start}');
update public.sessions set class_id=pg_temp.k(11) where id=pg_temp.k(31);
select pg_temp.as_user(pg_temp.k(2));
select throws_ok(format('select public.update_session(%L,%L,%L,%L,%L)',pg_temp.k(31),'2026-09-10 09:30+07','2026-09-10 11:00+07',pg_temp.k(21),pg_temp.k(3)),
 '23P01',null,'Repro: legacy edit rejects a partial same-teacher overlap even in the same branch');
select * from finish();
rollback;

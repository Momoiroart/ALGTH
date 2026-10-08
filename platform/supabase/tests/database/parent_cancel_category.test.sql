-- Parents see a fixed cancel category, never the staff's text (Owner 8 Oct; 20261009100000). Synthetic, rolled back.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
create function pg_temp.k(n int) returns uuid language sql immutable as $$
 select ('8e091000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
 begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('role','authenticated',true); end $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic cancel category school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','cancel-cat-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,3) n;
insert into public.profiles(id,org_id,display_name,status) select pg_temp.k(n),pg_temp.k(1),'Synthetic staff '||n,'active' from generate_series(2,3) n;
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher');
insert into public.classes(id,org_id,name,teacher_id,status) values(pg_temp.k(10),pg_temp.k(1),'Synthetic class',pg_temp.k(3),'active');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,pay_kind,course_levels) values
 (pg_temp.k(30),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2030-01-10 13:00+07','2030-01-10 14:30+07','regular','{python-start}'),
 (pg_temp.k(31),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2030-01-17 13:00+07','2030-01-17 14:30+07','regular','{python-start}'),
 (pg_temp.k(32),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2030-01-24 13:00+07','2030-01-24 14:30+07','regular','{python-start}');

select has_column('public','sessions','cancel_category','meetings carry a cancel category');
select throws_ok($$update public.sessions set cancel_category='holiday' where id=pg_temp.k(30)$$,'23514',null,'a scheduled meeting has no cancel category');
select throws_ok($$update public.sessions set status='cancelled',cancel_reason='x',cancel_category='weather' where id=pg_temp.k(30)$$,'23514',null,'only the four categories');

select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.cancel_session(pg_temp.k(30),'Synthetic staff reason',null)$$,'22023','Category required','the category is required');
select throws_ok($$select public.cancel_session(pg_temp.k(30),'Synthetic staff reason','weather')$$,'22023','Category required','an unknown category is refused');
select throws_ok($$select public.cancel_session(pg_temp.k(30),'','holiday')$$,'22023','Reason required','staff still give a reason');
select lives_ok($$select public.cancel_session(pg_temp.k(30),'Synthetic staff reason','holiday')$$,'an admin cancels with a category');
select is((select cancel_category from public.sessions where id=pg_temp.k(30)),'holiday','the category is stored');
select is((select cancel_reason from public.sessions where id=pg_temp.k(30)),'Synthetic staff reason','the staff reason is kept for staff');
select lives_ok($$select public.cancel_session(pg_temp.k(31),'Synthetic older caller')$$,'the two-argument cancel still works');
select ok((select status='cancelled' and cancel_category is null from public.sessions where id=pg_temp.k(31)),'and stores no category (parents see Other)');

select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.cancel_session(pg_temp.k(32),'Synthetic','other')$$,'42501','Admin required','a teacher cannot cancel this way');
reset role;
select ok(not has_function_privilege('anon','public.cancel_session(uuid,text,text)','execute'),'anonymous callers cannot cancel');
select * from finish();
rollback;

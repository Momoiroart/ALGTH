begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- Isolated rooms have no bookings: the catalog constraint, not the mixed-booking guard, is exercised.
create function pg_temp.k(n int) returns uuid language sql immutable as $$
 select ('8d160000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic catalog school'),(pg_temp.k(4),'Synthetic other catalog school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','catalog-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,3) n;
insert into public.profiles(id,org_id,display_name,status)
 select pg_temp.k(n),pg_temp.k(1),'Synthetic catalog staff '||n,'active' from generate_series(2,3) n;
insert into public.user_roles(user_id,org_id,role) values
 (pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher');
insert into public.rooms(id,org_id,name,branch,capacity,allow_shared) values
 (pg_temp.k(20),pg_temp.k(1),'SY1','Samyan',8,false),
 (pg_temp.k(21),pg_temp.k(4),'PK1','Pinklao',8,false);
select is((select count(*)::integer from public.rooms where org_id='11111111-1111-4111-8111-111111111111' and active),18,'demo school starts with 18 active rooms');
select is((select name from public.rooms where id='b1000000-0000-4000-8000-000000000003'),'PK3','Pinklao seed identity stays stable');
select is(public.school_room_branch('Z8'),'Online','Zoom room has fixed branch');
select is(public.school_room_branch('SY4'),null::text,'out-of-catalog room is rejected');
select throws_ok($$insert into public.rooms(org_id,name,branch) values(pg_temp.k(1),'SY4','Samyan')$$,'23514',null,'active room must belong to catalog');
select throws_ok($$update public.rooms set branch='Pinklao' where org_id=pg_temp.k(1) and name='SY1'$$,'23514',null,'room branch cannot drift');
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
select is((public.save_room((select id from public.rooms where org_id=public.current_org() and name='SY1'),'SY1','Samyan',8,false,false)).active,false,'admin can turn room off');
select is((public.save_room((select id from public.rooms where org_id=public.current_org() and name='SY1'),'SY1','Samyan',8,false)).active,false,'old client does not reactivate an off room');
select ok(exists(select 1 from public.audit_log where action='room.updated' and detail->'after'->>'name'='SY1' and detail->'after'->>'active'='false'),'availability change is audited');
select throws_ok($$select public.save_room(null,'SY4','Samyan',8,false,true)$$,'22023','Invalid room','RPC rejects unknown room');
select throws_ok($$select public.save_room(pg_temp.k(21),'PK1','Pinklao',8,false,false)$$,'42501','Room unavailable','other school cannot be changed');
select set_config('request.jwt.claim.sub',pg_temp.k(3)::text,true);
select throws_ok($$select public.save_room(null,'SY1','Samyan',8,false,false)$$,'42501','Admin required','teacher cannot switch rooms off');
select * from finish();
rollback;

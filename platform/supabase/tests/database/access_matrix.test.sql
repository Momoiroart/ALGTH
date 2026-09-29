-- Phase 1 gate: the PLAN access table for learner-owned data, role by role.
-- Seed people: 1 admin A, 2 teacher of class A, 3 teacher of other class, 5 ready student (other class),
-- 6 parent (verified for 4, unverified for 5), 7 frozen, 8 admin B, 9 student B, 10 parent B.
-- Plus 952: a roster_only pupil (ops-first 20260930010000) on class A's roster, with learner rows but no login.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- One row of every learner-owned table for students 4 and 5 (org A) and 9 (org B).
insert into public.items(id,name,kind) values('matrix-item','{"en":"Matrix"}','decoration');
insert into public.achievements(id,name) values('matrix-achievement','{"en":"Matrix"}');
insert into auth.users(instance_id,id,aud,role,email,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000952','authenticated','authenticated','a0000000-0000-4000-8000-000000000952@nologin.algorithmics.invalid',now(),now());
insert into public.profiles(id,org_id,display_name,status) values('00000000-0000-4000-8000-000000000952','11111111-1111-4111-8111-111111111111','Test Pupil 952','roster_only');
insert into public.student_profiles(user_id,org_id,username) values('00000000-0000-4000-8000-000000000952','11111111-1111-4111-8111-111111111111',null);
insert into public.user_roles(user_id,org_id,role) values('00000000-0000-4000-8000-000000000952','11111111-1111-4111-8111-111111111111','student');
insert into public.class_members(org_id,class_id,student_id) values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000952');
create temp table matrix_student(org_id uuid,student_id uuid,lesson_id uuid) on commit drop;
insert into matrix_student values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000004','f1000000-0000-4000-8000-000000000001'),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005','f1000000-0000-4000-8000-000000000001'),
 ('22222222-2222-4222-8222-222222222222','00000000-0000-4000-8000-000000000009','f2000000-0000-4000-8000-000000000001'),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000952','f1000000-0000-4000-8000-000000000001');
insert into public.lesson_progress(org_id,student_id,lesson_id,content_version) select org_id,student_id,lesson_id,'matrix' from matrix_student;
insert into public.predictions(org_id,student_id,lesson_id,answer) select org_id,student_id,lesson_id,'{"choice":"pass"}' from matrix_student;
insert into public.code_snapshots(org_id,student_id,lesson_id,code,content_version,result) select org_id,student_id,lesson_id,'print(1)','matrix','{}' from matrix_student;
insert into public.notebook_entries(org_id,student_id,lesson_id,body) select org_id,student_id,lesson_id,'matrix note' from matrix_student;
insert into public.activity_events(org_id,student_id,lesson_id,kind) select org_id,student_id,lesson_id,'matrix' from matrix_student;
insert into public.xp_ledger(org_id,student_id,lesson_id,amount) select org_id,student_id,lesson_id,50 from matrix_student;
insert into public.inventory(org_id,student_id,item_id,source) select org_id,student_id,'matrix-item','matrix' from matrix_student;
insert into public.world_placements(org_id,student_id,item_id,x,y,z,rotation) select org_id,student_id,'matrix-item',0,0,0,0 from matrix_student;
insert into public.student_achievements(org_id,student_id,achievement_id) select org_id,student_id,'matrix-achievement' from matrix_student;

-- Which matrix students the current caller can see in one table (runs with the caller's RLS).
create function pg_temp.visible(p_table text) returns text language plpgsql as $$
declare v text; k text := case p_table when 'student_profiles' then 'user_id' else 'student_id' end;
begin
 execute format('select coalesce(string_agg(distinct right(%1$I::text,1),'','' order by right(%1$I::text,1)),'''') from public.%2$I where %1$I in (''00000000-0000-4000-8000-000000000004'',''00000000-0000-4000-8000-000000000005'',''00000000-0000-4000-8000-000000000009'',''00000000-0000-4000-8000-000000000952'')',k,p_table) into v;
 return v;
end $$;
grant execute on function pg_temp.visible(text) to authenticated;
create temp table matrix_table(name text) on commit drop;
insert into matrix_table values('lesson_progress'),('predictions'),('code_snapshots'),('notebook_entries'),('activity_events'),('xp_ledger'),('inventory'),('world_placements'),('student_achievements'),('student_profiles');
grant select on matrix_table to authenticated;

-- Expected: the students each viewer may see, per PLAN "Access control".
create temp table matrix_viewer(id text,label text,expected text) on commit drop;
insert into matrix_viewer values
 ('5','student sees only self','5'),
 ('9','second-tenant student sees only self','9'),
 ('6','verified parent sees linked child only','4'),
 ('10','second-tenant parent sees own child only','9'),
 ('2','teacher sees own class only (with its roster_only pupil 952)','2,4'),
 ('3','other teacher sees own class only','5'),
 ('1','admin sees whole own organization (with roster_only pupil 952)','2,4,5'),
 ('8','second-tenant admin sees own organization only','9'),
 ('7','frozen account sees nobody',''),
 ('952','roster_only pupil (no login) sees nobody, not even self','');
grant select on matrix_viewer to authenticated;

create function pg_temp.check_viewer(p_id text) returns setof text language plpgsql as $$
declare t record; v record;
begin
 select * into v from matrix_viewer where id=p_id;
 for t in select name from matrix_table loop
  return next is(pg_temp.visible(t.name),v.expected,t.name||': '||v.label);
 end loop;
end $$;
grant execute on function pg_temp.check_viewer(text) to authenticated;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true); set local role authenticated; select pg_temp.check_viewer('5'); reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000009',true); set local role authenticated; select pg_temp.check_viewer('9'); reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true); set local role authenticated; select pg_temp.check_viewer('6'); reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000010',true); set local role authenticated; select pg_temp.check_viewer('10'); reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true); set local role authenticated; select pg_temp.check_viewer('2'); reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true); set local role authenticated; select pg_temp.check_viewer('3'); reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true); set local role authenticated; select pg_temp.check_viewer('1'); reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true); set local role authenticated; select pg_temp.check_viewer('8'); reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true); set local role authenticated; select pg_temp.check_viewer('7'); reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000952',true); set local role authenticated; select pg_temp.check_viewer('952'); reset role;

-- Nobody writes learner data directly: students go through RPCs, parents are read-only,
-- and teachers/admins only view. Privilege checks fail before any row is touched.
create function pg_temp.check_no_direct_write(p_label text) returns setof text language plpgsql as $$
declare t record;
begin
 for t in select name from matrix_table loop
  return next throws_ok(format('insert into public.%I default values',t.name),'42501',null,t.name||': '||p_label||' cannot insert');
  return next throws_ok(format('update public.%I set org_id=org_id',t.name),'42501',null,t.name||': '||p_label||' cannot update');
  return next throws_ok(format('delete from public.%I',t.name),'42501',null,t.name||': '||p_label||' cannot delete');
 end loop;
end $$;
grant execute on function pg_temp.check_no_direct_write(text) to authenticated;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true); set local role authenticated; select pg_temp.check_no_direct_write('student'); reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true); set local role authenticated; select pg_temp.check_no_direct_write('parent'); reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true); set local role authenticated; select pg_temp.check_no_direct_write('teacher'); reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true); set local role authenticated; select pg_temp.check_no_direct_write('admin'); reset role;

select * from finish();
rollback;

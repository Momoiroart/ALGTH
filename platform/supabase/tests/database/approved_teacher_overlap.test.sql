-- Reproducible synthetic source for Relief. GPT does not execute DB tests.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
create function pg_temp.k(n int) returns uuid language sql immutable as $$
 select ('8e101500-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
 begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('request.jwt.claim.role','authenticated',true); perform set_config('role','authenticated',true); end $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic approved overlap school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','overlap-case-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,3) n;
insert into public.profiles(id,org_id,display_name,status) select pg_temp.k(n),pg_temp.k(1),'Synthetic staff '||n,'active' from generate_series(2,3) n;
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher');
insert into public.classes(id,org_id,name,teacher_id,status) select pg_temp.k(n),pg_temp.k(1),'Synthetic class '||n,pg_temp.k(3),'active' from generate_series(10,15) n;
insert into public.rooms(id,org_id,name,branch,allow_shared) select pg_temp.k(n),pg_temp.k(1),'Room '||n,'Samyan',true from generate_series(20,25) n;
insert into public.pay_rates(org_id,pay_kind,course_level,amount,per_minutes,valid_from,confirmed_by,confirmed_at) values
 (pg_temp.k(1),'regular','python-start',600,90,'2020-01-01',pg_temp.k(2),now()),
 (pg_temp.k(1),'regular','coding-knight',500,90,'2020-01-01',pg_temp.k(2),now());
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,mixed_group_id,mixed_pay_mode) values
 (pg_temp.k(30),pg_temp.k(1),pg_temp.k(10),pg_temp.k(20),pg_temp.k(3),'2026-09-10 10:00+07','2026-09-10 11:30+07','regular','{python-start}',pg_temp.k(30),'highest'),
 (pg_temp.k(31),pg_temp.k(1),pg_temp.k(11),pg_temp.k(21),pg_temp.k(3),'2026-09-10 10:00+07','2026-09-10 11:30+07','regular','{coding-knight}',pg_temp.k(30),'highest');
create temporary table plans(label text primary key,p jsonb);
grant select,insert,update on plans to authenticated;
create function pg_temp.meetings() returns jsonb language sql as $$ select jsonb_build_array(jsonb_build_object(
 'starts_at','2026-09-10T10:45:00+07:00','minutes',90,'teacher_id',pg_temp.k(3),'room_id',pg_temp.k(22),'mixed_pay','separate')) $$;
select pg_temp.as_user(pg_temp.k(2));
insert into plans values('separate',public.preview_session_batch(pg_temp.k(12),null,pg_temp.meetings(),'weekly','regular','{coding-knight}'));
select is(jsonb_array_length((select p->'issues' from plans where label='separate')),0,'crossing beside highest group can be approved separately');
select is(jsonb_array_length((select p#>'{rows,0,mixed,members}' from plans where label='separate')),2,'preview includes both highest members');
select is(jsonb_array_length((select p->'warnings' from plans where label='separate')),2,'each overlapping teacher meeting is warned');
select lives_ok($$select public.book_session_batch(pg_temp.k(100),pg_temp.k(12),null,pg_temp.meetings(),'weekly','regular','{coding-knight}',(select p->'settings' from plans where label='separate'))$$,'checked crossing booking saves');
select ok((select teacher_overlap_ok and mixed_group_id is null from public.sessions where org_id=pg_temp.k(1) and class_id=pg_temp.k(12)),'C is approved outside the highest group');
select ok(public.preview_session_edit((select id from public.sessions where org_id=pg_temp.k(1) and class_id=pg_temp.k(12)),
 '2026-09-10 10:50+07','2026-09-10 12:20+07',pg_temp.k(22),pg_temp.k(3),false,null)->'issues' @> '[{"reason":"teacher-conflict"}]','moving C without fresh approval fails closed');
reset role;
select ok((select relrowsecurity from pg_class where oid='public.session_overlap_permits'::regclass),'internal permit table has RLS');
select ok((select relrowsecurity from pg_class where oid='public.highest_overlap_cases'::regclass),'case table has RLS');
select ok(not has_table_privilege('authenticated','public.session_overlap_permits','insert'),'admin/teacher cannot mint permits directly');
select ok(not has_table_privilege('service_role','public.session_overlap_permits','insert'),'service role cannot mint permits');
select ok(not has_function_privilege('authenticated','public.permit_session_overlap(uuid,uuid,uuid,timestamptz,timestamptz,uuid)','execute'),'permit helper is private');
select ok(not has_table_privilege('authenticated','public.highest_overlap_cases','insert'),'case records are immutable through ordinary DML');
select ok(not has_function_privilege('service_role','public.save_highest_overlap_case(uuid,text,jsonb)','execute'),'service role cannot use the audited highest writer');
select set_config('request.jwt.claim.role','service_role',true);
select throws_ok($$update public.sessions set teacher_overlap_ok=true where id=pg_temp.k(30)$$,'42501','Admin required','service JWT cannot set the flag');
select set_config('request.jwt.claim.role','authenticated',true);
select throws_ok($$update public.sessions set teacher_overlap_ok=true,mixed_group_id=null,mixed_pay_mode=null where id=pg_temp.k(30)$$,'55000',null,'directly detaching a highest member is refused');
select set_config('algth.mixed_regroup','checked-edit',true);
select throws_ok($$update public.sessions set teacher_overlap_ok=true,mixed_group_id=null,mixed_pay_mode=null where id=pg_temp.k(30)$$,'42501','Checked overlap approval required','forged GUC cannot mint overlap approval');
select set_config('algth.mixed_regroup','',true);
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,submitted_at)
 select pg_temp.k(200+row_number() over(order by s.id)::int),s.org_id,s.id,s.teacher_id,'submitted',1,1,now()
 from public.sessions s where s.org_id=pg_temp.k(1);
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.review_teaching_log(id,true,null) from public.teaching_logs where org_id=pg_temp.k(1) order by id desc$$,'reports approve with existing pay rules');
select is((select sum(pay_amount) from public.teaching_logs where org_id=pg_temp.k(1)),1100::numeric,'highest A/B is 600 plus separate crossing C 500');
insert into plans values('highest',public.preview_highest_overlap_case((select id from public.sessions where org_id=pg_temp.k(1) and class_id=pg_temp.k(12))));
select is(jsonb_array_length((select p->'meetings' from plans where label='highest')),3,'case preview includes whole highest group and C');
select is((select sum((j#>>'{after,amount}')::numeric) from plans,jsonb_array_elements(p->'pay_changes') j where label='highest'),600::numeric,'case preview allocates highest once');
select throws_ok($$select public.save_highest_overlap_case((select (p->>'anchor')::uuid from plans where label='highest'),'',(select p from plans where label='highest'))$$,'22023','A reason is required','audit reason required');
select lives_ok($$select public.save_highest_overlap_case((select (p->>'anchor')::uuid from plans where label='highest'),'Synthetic supervisor decision',(select p from plans where label='highest'))$$,'admin can convert crossing reports without moving times');
select is((select sum(pay_amount) from public.teaching_logs where org_id=pg_temp.k(1)),600::numeric,'saved case pays highest once using original calculations');
select is((select starts_at from public.sessions where org_id=pg_temp.k(1) and class_id=pg_temp.k(12)),'2026-09-10 10:45+07'::timestamptz,'C starts unchanged');
select is((select ends_at from public.sessions where org_id=pg_temp.k(1) and class_id=pg_temp.k(12)),'2026-09-10 12:15+07'::timestamptz,'C ends unchanged');
select lives_ok($$select public.save_highest_overlap_case((select (p->>'anchor')::uuid from plans where label='highest'),'Synthetic supervisor decision',(select p from plans where label='highest'))$$,'lost reply replays exact case receipt');
select is((select count(*)::int from public.highest_overlap_cases),1,'only one case exists');
select pg_temp.as_user(pg_temp.k(3));
select is((select count(*)::int from public.highest_overlap_cases),0,'teacher cannot read admin case evidence');
select throws_ok($$select public.preview_highest_overlap_case(pg_temp.k(30))$$,'42501','Admin required','teacher cannot preview a pay case');
select throws_ok($$update public.sessions set teacher_overlap_ok=true where id=pg_temp.k(30)$$,'42501',null,'teacher cannot set approval');
reset role;
select is((select count(*)::int from public.session_overlap_permits),0,'one-use permits leave no rows');
select * from finish();
rollback;

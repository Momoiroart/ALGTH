-- Phase 2 learning state and rewards. Browser check evidence is accepted per PLAN.
alter table public.lessons add column content_version text not null default 'demo-v1';
alter table public.lessons add column check_ids jsonb not null default '["demo-check"]' check(jsonb_typeof(check_ids)='array' and jsonb_array_length(check_ids)>0);
create table public.lesson_progress (
 org_id uuid not null, student_id uuid not null, lesson_id uuid not null references public.lessons(id),
 content_version text not null, status text not null default 'started' check(status in ('started','completed')),
 draft_code text not null default '' check(octet_length(draft_code)<=65536), attempts integer not null default 0 check(attempts>=0),
 hints_used integer not null default 0 check(hints_used between 0 and 3), answer_revealed boolean not null default false,
 time_spent_seconds integer not null default 0 check(time_spent_seconds>=0), last_time_at timestamptz not null default now(),
 last_run_result jsonb, completed_at timestamptz, updated_at timestamptz not null default now(),
 primary key(student_id,lesson_id), foreign key(org_id,student_id) references public.student_profiles(org_id,user_id)
);
create table public.predictions(org_id uuid not null,student_id uuid not null,lesson_id uuid not null references public.lessons(id),answer jsonb not null,locked_at timestamptz,correct boolean,primary key(student_id,lesson_id),foreign key(org_id,student_id) references public.student_profiles(org_id,user_id));
create table public.code_snapshots(id uuid primary key default gen_random_uuid(),org_id uuid not null,student_id uuid not null,lesson_id uuid not null references public.lessons(id),code text not null check(octet_length(code)<=65536),content_version text not null,result jsonb not null,created_at timestamptz not null default now(),foreign key(org_id,student_id) references public.student_profiles(org_id,user_id));
create table public.notebook_entries(org_id uuid not null,student_id uuid not null,lesson_id uuid not null references public.lessons(id),body text not null check(length(body)<=8000),updated_at timestamptz not null default now(),primary key(student_id,lesson_id),foreign key(org_id,student_id) references public.student_profiles(org_id,user_id));
create table public.activity_events(id uuid primary key default gen_random_uuid(),org_id uuid not null,student_id uuid not null,lesson_id uuid references public.lessons(id),kind text not null,payload jsonb not null default '{}',created_at timestamptz not null default now(),foreign key(org_id,student_id) references public.student_profiles(org_id,user_id));
create table public.xp_ledger(id uuid primary key default gen_random_uuid(),org_id uuid not null,student_id uuid not null,lesson_id uuid not null references public.lessons(id),amount integer not null check(amount between 0 and 80),reason text not null default 'lesson_completion' check(reason='lesson_completion'),created_at timestamptz not null default now(),unique(student_id,lesson_id,reason),foreign key(org_id,student_id) references public.student_profiles(org_id,user_id));
create table public.items(id text primary key,name jsonb not null,kind text not null check(kind in ('avatar','decoration')),rarity text not null default 'common',price integer not null default 0 check(price>=0),asset jsonb not null default '{}');
create table public.inventory(org_id uuid not null,student_id uuid not null,item_id text not null references public.items(id),acquired_at timestamptz not null default now(),source text not null,primary key(student_id,item_id),foreign key(org_id,student_id) references public.student_profiles(org_id,user_id));
create table public.world_placements(id uuid primary key default gen_random_uuid(),org_id uuid not null,student_id uuid not null,item_id text not null,x numeric not null check(x between -100 and 100),y numeric not null check(y between -100 and 100),z numeric not null check(z between -100 and 100),rotation numeric not null check(rotation between 0 and 360),foreign key(student_id,item_id) references public.inventory(student_id,item_id),foreign key(org_id,student_id) references public.student_profiles(org_id,user_id));
create table public.achievements(id text primary key,name jsonb not null,description jsonb not null default '{}');
create table public.student_achievements(org_id uuid not null,student_id uuid not null,achievement_id text not null references public.achievements(id),awarded_at timestamptz not null default now(),primary key(student_id,achievement_id),foreign key(org_id,student_id) references public.student_profiles(org_id,user_id));
create table public.compliments(id text primary key,message jsonb not null);

-- Composite tenant guards for every lesson-linked row.
alter table public.lessons add unique(org_id,id);
do $$ declare t text; begin
 foreach t in array array['lesson_progress','predictions','code_snapshots','notebook_entries','activity_events','xp_ledger'] loop
 execute format('alter table public.%I add foreign key(org_id,lesson_id) references public.lessons(org_id,id)',t);
 end loop;
 foreach t in array array['lesson_progress','predictions','code_snapshots','notebook_entries','activity_events','xp_ledger','inventory','world_placements','student_achievements'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('create policy visible_student on public.%I for select to authenticated using(org_id=public.current_org() and public.can_view_student(student_id))',t);
 execute format('revoke all on public.%I from anon,authenticated; grant select on public.%I to authenticated; grant all on public.%I to service_role',t,t,t);
 end loop;
 foreach t in array array['items','achievements','compliments'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('create policy active_catalog on public.%I for select to authenticated using(public.current_org() is not null)',t);
 execute format('revoke all on public.%I from anon,authenticated; grant select on public.%I to authenticated; grant all on public.%I to service_role',t,t,t);
 end loop;
end $$;

create function public.require_learning_lesson(p_lesson_id uuid) returns public.lessons language plpgsql stable security definer set search_path=pg_catalog as $$
declare l public.lessons; begin
 if not public.has_role('student') or not exists(select 1 from public.student_profiles where user_id=auth.uid() and not must_change_password and onboarding_complete) or not exists(select 1 from public.class_lesson_access a join public.class_members m on m.class_id=a.class_id and m.org_id=a.org_id join public.classes c on c.id=a.class_id where a.lesson_id=p_lesson_id and a.org_id=public.current_org() and m.student_id=auth.uid() and c.status='active' and a.state='open' and (a.open_at is null or a.open_at<=now())) then raise exception 'Lesson unavailable' using errcode='42501'; end if;
 select * into l from public.lessons where id=p_lesson_id and org_id=public.current_org();
 if not found then raise exception 'Lesson unavailable' using errcode='42501'; end if;
 return l; end $$;
create function public.validate_learning_result(p_lesson public.lessons,p_result jsonb) returns boolean language plpgsql stable set search_path=pg_catalog as $$
declare ids jsonb; begin
 if jsonb_typeof(p_result)<>'object' or jsonb_typeof(p_result->'checks')<>'array' or octet_length(p_result::text)>32768 then raise exception 'Invalid check result' using errcode='22023'; end if;
 if exists(select 1 from jsonb_array_elements(p_result->'checks') x where jsonb_typeof(x) is distinct from 'object' or jsonb_typeof(x->'id') is distinct from 'string' or jsonb_typeof(x->'passed') is distinct from 'boolean') then raise exception 'Invalid check values' using errcode='22023'; end if;
 select jsonb_agg(x->>'id' order by x->>'id') into ids from jsonb_array_elements(p_result->'checks') x;
 if ids is distinct from (select jsonb_agg(x#>>'{}' order by x#>>'{}') from jsonb_array_elements(p_lesson.check_ids) x) then raise exception 'Check IDs do not match lesson' using errcode='22023'; end if;
 if p_result ? 'runtimeError' and p_result->'runtimeError'<>'null'::jsonb and jsonb_typeof(p_result->'runtimeError')<>'string' then raise exception 'Invalid runtime error' using errcode='22023'; end if;
 return coalesce(p_result->>'runtimeError','')='' and not exists(select 1 from jsonb_array_elements(p_result->'checks') x where not (x->>'passed')::boolean);
 end $$;
create function public.ensure_lesson_progress(p_lesson public.lessons) returns void language plpgsql security definer set search_path=pg_catalog as $$ begin
 insert into public.lesson_progress(org_id,student_id,lesson_id,content_version) values(p_lesson.org_id,auth.uid(),p_lesson.id,p_lesson.content_version) on conflict do nothing;
 end $$;
create function public.save_lesson_draft(p_lesson_id uuid,p_code text,p_content_version text) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;r public.lesson_progress; begin l:=public.require_learning_lesson(p_lesson_id);
 if p_code is null or octet_length(p_code)>65536 or p_content_version is distinct from l.content_version then raise exception 'Invalid draft or version' using errcode='22023'; end if;
 perform public.ensure_lesson_progress(l);
 update public.lesson_progress set draft_code=p_code,updated_at=now() where student_id=auth.uid() and lesson_id=l.id returning * into r; return to_jsonb(r); end $$;
create function public.record_prediction(p_lesson_id uuid,p_answer jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;r public.predictions;n integer; begin l:=public.require_learning_lesson(p_lesson_id);
 if p_answer is null or jsonb_typeof(p_answer)<>'object' or coalesce(p_answer->>'choice','') not in ('pass','more','unsure') or octet_length(p_answer::text)>100 then raise exception 'Invalid prediction' using errcode='22023'; end if;
 perform public.ensure_lesson_progress(l); select attempts into n from public.lesson_progress where student_id=auth.uid() and lesson_id=l.id for update;
 if n>0 then raise exception 'Prediction is locked after the first run' using errcode='42501'; end if;
 insert into public.predictions(org_id,student_id,lesson_id,answer) values(l.org_id,auth.uid(),l.id,p_answer) on conflict(student_id,lesson_id) do update set answer=excluded.answer returning * into r;return to_jsonb(r);end $$;
create function public.record_lesson_run(p_lesson_id uuid,p_code text,p_result jsonb,p_content_version text) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;r public.lesson_progress;passed boolean;begin l:=public.require_learning_lesson(p_lesson_id);
 if p_code is null or octet_length(p_code)>65536 or p_content_version is distinct from l.content_version then raise exception 'Invalid code or version' using errcode='22023';end if;
 passed:=public.validate_learning_result(l,p_result);perform public.ensure_lesson_progress(l);
 select * into r from public.lesson_progress where student_id=auth.uid() and lesson_id=l.id for update;
 if r.attempts=0 then update public.predictions set locked_at=now(),correct=(answer->>'choice'=case when passed then 'pass' else 'more' end) where student_id=auth.uid() and lesson_id=l.id;end if;
 insert into public.code_snapshots(org_id,student_id,lesson_id,code,content_version,result) values(l.org_id,auth.uid(),l.id,p_code,p_content_version,p_result);
 update public.lesson_progress set attempts=attempts+1,draft_code=p_code,content_version=p_content_version,last_run_result=p_result,updated_at=now() where student_id=auth.uid() and lesson_id=l.id returning * into r;
 insert into public.activity_events(org_id,student_id,lesson_id,kind,payload) values(l.org_id,auth.uid(),l.id,'run',jsonb_build_object('passed',passed)); return to_jsonb(r);end $$;
create function public.use_lesson_hint(p_lesson_id uuid,p_hint_index integer) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;r public.lesson_progress;begin l:=public.require_learning_lesson(p_lesson_id);if p_hint_index is null or p_hint_index not between 1 and 3 then raise exception 'Invalid hint' using errcode='22023';end if;
 perform public.ensure_lesson_progress(l);update public.lesson_progress set hints_used=greatest(hints_used,p_hint_index),answer_revealed=answer_revealed or p_hint_index=3,updated_at=now() where student_id=auth.uid() and lesson_id=l.id returning * into r;return to_jsonb(r);end $$;
create function public.save_notebook(p_lesson_id uuid,p_body text) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;r public.notebook_entries;begin l:=public.require_learning_lesson(p_lesson_id);if p_body is null or length(p_body)>8000 then raise exception 'Invalid note' using errcode='22023';end if;
 insert into public.notebook_entries(org_id,student_id,lesson_id,body) values(l.org_id,auth.uid(),l.id,p_body) on conflict(student_id,lesson_id) do update set body=excluded.body,updated_at=now() returning * into r;return to_jsonb(r);end $$;
create function public.record_learning_time(p_lesson_id uuid,p_seconds integer) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;r public.lesson_progress;begin l:=public.require_learning_lesson(p_lesson_id);if p_seconds is null or p_seconds not between 1 and 120 then raise exception 'Invalid duration' using errcode='22023';end if;
 perform public.ensure_lesson_progress(l);update public.lesson_progress set time_spent_seconds=time_spent_seconds+least(p_seconds,greatest(0,floor(extract(epoch from now()-last_time_at))::integer)),last_time_at=now(),updated_at=now() where student_id=auth.uid() and lesson_id=l.id returning * into r;return to_jsonb(r);end $$;
create function public.complete_lesson(p_lesson_id uuid,p_result jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;r public.lesson_progress;award integer;total bigint;oldtotal bigint;gift text;begin l:=public.require_learning_lesson(p_lesson_id);
 -- Serialize all awards for this student so concurrent different lessons cannot miss level gifts.
 perform 1 from public.student_profiles where user_id=auth.uid() for update;
 select * into r from public.lesson_progress where student_id=auth.uid() and lesson_id=l.id for update;
 if not found or r.attempts=0 or r.content_version<>l.content_version or r.last_run_result is distinct from p_result or not public.validate_learning_result(l,p_result) then raise exception 'A recorded passing run is required' using errcode='22023';end if;
 select coalesce(sum(amount),0) into oldtotal from public.xp_ledger where student_id=auth.uid();
 if r.completed_at is not null then return jsonb_build_object('completed',true,'alreadyCompleted',true,'xpAwarded',0,'totalXp',oldtotal,'level',floor(oldtotal/200.0)+1);end if;
 award:=50+case when r.hints_used=0 and not r.answer_revealed then 20 else 0 end+case when exists(select 1 from public.predictions where student_id=auth.uid() and lesson_id=l.id and correct and locked_at is not null) then 10 else 0 end;
 insert into public.xp_ledger(org_id,student_id,lesson_id,amount) values(l.org_id,auth.uid(),l.id,award);
 update public.lesson_progress set status='completed',completed_at=now(),updated_at=now() where student_id=auth.uid() and lesson_id=l.id;
 total:=oldtotal+award;
 if floor(total/200.0)>floor(oldtotal/200.0) then select i.id into gift from public.items i where not exists(select 1 from public.inventory v where v.student_id=auth.uid() and v.item_id=i.id) order by i.id limit 1;
 if gift is not null then insert into public.inventory(org_id,student_id,item_id,source) values(l.org_id,auth.uid(),gift,'level_up') on conflict do nothing;end if;end if;
 insert into public.student_achievements(org_id,student_id,achievement_id) select l.org_id,auth.uid(),id from public.achievements where id='first-lesson' on conflict do nothing;
 insert into public.activity_events(org_id,student_id,lesson_id,kind,payload) values(l.org_id,auth.uid(),l.id,'lesson_completed',jsonb_build_object('xp',award,'level',floor(total/200.0)+1));
 return jsonb_build_object('completed',true,'alreadyCompleted',false,'xpAwarded',award,'totalXp',total,'level',floor(total/200.0)+1);end $$;

-- Internal helpers cannot be invoked directly, including by authenticated users.
revoke all on function public.require_learning_lesson(uuid),public.validate_learning_result(public.lessons,jsonb),public.ensure_lesson_progress(public.lessons) from public,anon,authenticated;
do $$ declare p record; begin
 for p in select oid::regprocedure signature from pg_proc where pronamespace='public'::regnamespace and proname in ('save_lesson_draft','record_prediction','record_lesson_run','use_lesson_hint','save_notebook','record_learning_time','complete_lesson') loop
 execute format('revoke all on function %s from public,anon',p.signature);execute format('grant execute on function %s to authenticated',p.signature);end loop;end $$;

create function public.save_world_placement(p_id uuid,p_item_id text,p_x numeric,p_y numeric,p_z numeric,p_rotation numeric) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare r public.world_placements;begin
 if not public.has_role('student') or not exists(select 1 from public.student_profiles where user_id=auth.uid() and not must_change_password and onboarding_complete) then raise exception 'Student unavailable' using errcode='42501';end if;
 if p_x is null or p_y is null or p_z is null or p_rotation is null or not(p_x between -100 and 100 and p_y between -100 and 100 and p_z between -100 and 100 and p_rotation between 0 and 360) then raise exception 'Invalid world position' using errcode='22023';end if;
 if not exists(select 1 from public.inventory where student_id=auth.uid() and item_id=p_item_id) then raise exception 'Item is not owned' using errcode='42501';end if;
 if p_id is not null and not exists(select 1 from public.world_placements where id=p_id and student_id=auth.uid()) then raise exception 'Placement unavailable' using errcode='42501';end if;
 if p_id is null and (select count(*) from public.world_placements where student_id=auth.uid())>=100 then raise exception 'World has reached its item limit' using errcode='22023';end if;
 insert into public.world_placements(id,org_id,student_id,item_id,x,y,z,rotation) values(coalesce(p_id,gen_random_uuid()),public.current_org(),auth.uid(),p_item_id,p_x,p_y,p_z,p_rotation) on conflict(id) do update set item_id=excluded.item_id,x=excluded.x,y=excluded.y,z=excluded.z,rotation=excluded.rotation returning * into r;return to_jsonb(r);end $$;
create function public.remove_world_placement(p_id uuid) returns boolean language plpgsql security definer set search_path=pg_catalog as $$ begin
 if not public.has_role('student') then raise exception 'Student unavailable' using errcode='42501';end if;
 delete from public.world_placements where id=p_id and student_id=auth.uid() and org_id=public.current_org();return found;end $$;
revoke all on function public.save_world_placement(uuid,text,numeric,numeric,numeric,numeric),public.remove_world_placement(uuid) from public,anon;
grant execute on function public.save_world_placement(uuid,text,numeric,numeric,numeric,numeric),public.remove_world_placement(uuid) to authenticated;


create function public.get_my_course_map() returns jsonb language sql stable security definer set search_path=pg_catalog as $$
 select coalesce(jsonb_agg(row_to_json(t) order by t.course_slug,t.sort_order),'[]'::jsonb) from (
 select l.id,l.slug,l.title,l.kind,l.course_id,c.slug course_slug,l.module_id,l.sort_order,l.content_version,l.check_ids,
 case when bool_or(a.state='open' and (a.open_at is null or a.open_at<=now())) then 'open' else 'locked' end access_state
 from public.lessons l join public.courses c on c.id=l.course_id join public.class_lesson_access a on a.lesson_id=l.id and a.org_id=l.org_id join public.class_members m on m.class_id=a.class_id and m.org_id=a.org_id join public.classes cl on cl.id=a.class_id join public.class_courses cc on cc.class_id=a.class_id and cc.course_id=l.course_id join public.course_versions v on v.id=cc.version_id
 where public.has_role('student') and l.org_id=public.current_org() and m.student_id=auth.uid() and cl.status='active' and c.published and v.published and a.state<>'hidden'
 group by l.id,c.slug
 ) t
$$;
revoke all on function public.get_my_course_map() from public,anon;
grant execute on function public.get_my_course_map() to authenticated;


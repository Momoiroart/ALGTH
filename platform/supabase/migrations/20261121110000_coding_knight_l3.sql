-- Coding Knight Level 3: The crab cave (11 stages, kind 'grid'). Idempotent across local and preview DBs.
do $$
declare
  v_org_id uuid;
begin
  select id into v_org_id from public.orgs order by created_at limit 1;
  if v_org_id is null then
    return;
  end if;

  insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids,completion_enabled)
  values('f1900000-0000-4000-8000-000000000103',v_org_id,'d1000000-0000-4000-8000-000000000009','e1900000-0000-4000-8000-000000000001','ck-l3','{"en":"Level 3 · The crab cave","th":"ด่านที่ 3 · ถ้ำปู"}',3,'grid',50,'ck-l3-2026-11-v1','["ck3-t1","ck3-t2","ck3-t3","ck3-t4","ck3-t5","ck3-t6","ck3-t7","ck3-t8","ck3-t9","ck3-t10","ck3-t11"]',true)
  on conflict (id) do update set org_id = excluded.org_id, title = excluded.title, content_version = excluded.content_version, check_ids = excluded.check_ids;

  if exists (select 1 from public.classes where id = 'c1000000-0000-4000-8000-000000000002') then
    insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
    values(v_org_id,'c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000009','f1900000-0000-4000-8000-000000000103','open')
    on conflict do nothing;
  end if;
end $$;

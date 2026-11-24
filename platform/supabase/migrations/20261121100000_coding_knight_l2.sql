-- Coding Knight Level 2: Bring the oasis back (12 stages, kind 'grid'). Idempotent across local and preview DBs.
do $$
declare
  v_org_id uuid;
begin
  select id into v_org_id from public.orgs order by created_at limit 1;
  if v_org_id is null then
    return;
  end if;

  insert into public.courses(id,org_id,slug,title,published)
  values('d1000000-0000-4000-8000-000000000009',v_org_id,'coding-knight','{"en":"Coding Knight","th":"อัศวินนักโค้ด"}',true)
  on conflict (id) do update set org_id = excluded.org_id;

  insert into public.course_versions(id,org_id,course_id,version,published)
  values('d1000000-0000-4000-8000-000000000109',v_org_id,'d1000000-0000-4000-8000-000000000009','ck-2026-11-v1',true)
  on conflict (id) do update set org_id = excluded.org_id;

  insert into public.modules(id,org_id,course_id,slug,title,sort_order)
  values('e1900000-0000-4000-8000-000000000001',v_org_id,'d1000000-0000-4000-8000-000000000009','ck-level-1','{"en":"Level 1","th":"ด่านที่ 1"}',1)
  on conflict (id) do update set org_id = excluded.org_id;

  insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids,completion_enabled)
  values('f1900000-0000-4000-8000-000000000102',v_org_id,'d1000000-0000-4000-8000-000000000009','e1900000-0000-4000-8000-000000000001','ck-l2','{"en":"Level 2 · Bring the oasis back","th":"ด่านที่ 2 · ชุบชีวิตโอเอซิส"}',2,'grid',50,'ck-l2-2026-11-v1','["ck2-t1","ck2-t2","ck2-t3","ck2-t4","ck2-t5","ck2-t6","ck2-t7","ck2-t8","ck2-t9","ck2-t10","ck2-t11","ck2-t12"]',true)
  on conflict (id) do update set org_id = excluded.org_id, title = excluded.title, content_version = excluded.content_version, check_ids = excluded.check_ids;

  if exists (select 1 from public.classes where id = 'c1000000-0000-4000-8000-000000000002') then
    insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
    values(v_org_id,'c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000009','f1900000-0000-4000-8000-000000000102','open')
    on conflict do nothing;
  end if;
end $$;

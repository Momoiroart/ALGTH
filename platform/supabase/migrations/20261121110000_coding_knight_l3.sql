-- Coding Knight Level 3: The crab cave (11 stages, kind 'grid'). Idempotent.
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order,kind,xp_reward,content_version,check_ids,completion_enabled)
values('f1900000-0000-4000-8000-000000000103','11111111-1111-4111-8111-111111111111','d1000000-0000-4000-8000-000000000009','e1900000-0000-4000-8000-000000000001','ck-l3','{"en":"Level 3 · The crab cave","th":"ด่านที่ 3 · ถ้ำปู"}',3,'grid',50,'ck-l3-2026-11-v1','["ck3-t1","ck3-t2","ck3-t3","ck3-t4","ck3-t5","ck3-t6","ck3-t7","ck3-t8","ck3-t9","ck3-t10","ck3-t11"]',true)
on conflict (id) do update set title = excluded.title, content_version = excluded.content_version, check_ids = excluded.check_ids;

insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
values('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000009','f1900000-0000-4000-8000-000000000103','open')
on conflict do nothing;

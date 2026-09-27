-- LOCAL DEVELOPMENT ONLY. Synthetic operations fixtures.
-- Operations (synthetic). Rates are the audited SalaryRevision values (docs/AUDIT.md 5.1).
insert into public.rooms(id,org_id,name,branch,capacity) values
 ('b1000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','PK.1','',8),
 ('b1000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','PK.2','',8),
 ('b1000000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','PK.3','',8),
 ('b1000000-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','PK.4','',8),
 ('b2000000-0000-4000-8000-000000000001','22222222-2222-4222-8222-222222222222','Demo Room B','',8) on conflict do nothing;
insert into public.pay_rates(org_id,pay_kind,course_level,amount,per_minutes,valid_from,confirmed_by,confirmed_at)
select o,k,l,a,m,'2020-01-01',adm,now() from (values
 ('regular','coding-knight',500,90),('regular','mars-academy',500,90),('regular','game-design',600,90),('regular','unity-game-design',600,90),
 ('regular','python-start',600,90),('regular','python-pro',600,90),('regular','front-end',600,90),('IL','',300,60),('CUD','',900,90)) r(k,l,a,m)
cross join (values ('11111111-1111-4111-8111-111111111111'::uuid,'00000000-0000-4000-8000-000000000001'::uuid),('22222222-2222-4222-8222-222222222222'::uuid,'00000000-0000-4000-8000-000000000008'::uuid)) o(o,adm)
on conflict do nothing;
-- Demo Class A: Saturdays 10:30 Bangkok, 90 minutes, three weeks back and three ahead.
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,course_levels)
select ('5e100000-0000-4000-8000-'||lpad(w::text,12,'0'))::uuid,'11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002',
 t,t+interval '90 minutes','{python-start}'
from generate_series(1,6) w, lateral (select ((date_trunc('week',now() at time zone 'Asia/Bangkok')+interval '5 days 10 hours 30 minutes'+(w-4)*interval '7 days') at time zone 'Asia/Bangkok') t) x
on conflict do nothing;
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,course_levels)
select ('5e100000-0000-4000-8000-'||lpad((10+w)::text,12,'0'))::uuid,'11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','b1000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000003',
 t,t+interval '90 minutes','{coding-knight}'
from generate_series(1,6) w, lateral (select ((date_trunc('week',now() at time zone 'Asia/Bangkok')+interval '5 days 10 hours 30 minutes'+(w-4)*interval '7 days') at time zone 'Asia/Bangkok') t) x
on conflict do nothing;
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at)
values('5e200000-0000-4000-8000-000000000001','22222222-2222-4222-8222-222222222222','c2000000-0000-4000-8000-000000000001','b2000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000008',now()-interval '2 days',now()-interval '2 days'+interval '90 minutes') on conflict do nothing;

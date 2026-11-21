-- LOCAL DEVELOPMENT ONLY. Synthetic operations fixtures.
-- Operations (synthetic). Rates are the audited SalaryRevision values (docs/AUDIT.md 5.1).
insert into public.rooms(id,org_id,name,branch,capacity) values
 ('b1000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','PK1','Pinklao',8),
 ('b1000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','PK2','Pinklao',8),
 ('b1000000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','PK3','Pinklao',8),
 ('b1000000-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','PK4','Pinklao',8),
 ('b1000000-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','SY1','Samyan',8),
 ('b1000000-0000-4000-8000-000000000006','11111111-1111-4111-8111-111111111111','SY2','Samyan',8),
 ('b1000000-0000-4000-8000-000000000007','11111111-1111-4111-8111-111111111111','SY3','Samyan',8),
 ('b1000000-0000-4000-8000-000000000008','11111111-1111-4111-8111-111111111111','EK1','Ekkamai',8),
 ('b1000000-0000-4000-8000-000000000009','11111111-1111-4111-8111-111111111111','EK2','Ekkamai',8),
 ('b1000000-0000-4000-8000-000000000010','11111111-1111-4111-8111-111111111111','EK3','Ekkamai',8),
 ('b1000000-0000-4000-8000-000000000011','11111111-1111-4111-8111-111111111111','Z1','Online',8),
 ('b1000000-0000-4000-8000-000000000012','11111111-1111-4111-8111-111111111111','Z2','Online',8),
 ('b1000000-0000-4000-8000-000000000013','11111111-1111-4111-8111-111111111111','Z3','Online',8),
 ('b1000000-0000-4000-8000-000000000014','11111111-1111-4111-8111-111111111111','Z4','Online',8),
 ('b1000000-0000-4000-8000-000000000015','11111111-1111-4111-8111-111111111111','Z5','Online',8),
 ('b1000000-0000-4000-8000-000000000016','11111111-1111-4111-8111-111111111111','Z6','Online',8),
 ('b1000000-0000-4000-8000-000000000017','11111111-1111-4111-8111-111111111111','Z7','Online',8),
 ('b1000000-0000-4000-8000-000000000018','11111111-1111-4111-8111-111111111111','Z8','Online',8),
 ('b2000000-0000-4000-8000-000000000001','22222222-2222-4222-8222-222222222222','PK1','Pinklao',8),
 ('b2000000-0000-4000-8000-000000000002','22222222-2222-4222-8222-222222222222','PK2','Pinklao',8),
 ('b2000000-0000-4000-8000-000000000003','22222222-2222-4222-8222-222222222222','PK3','Pinklao',8),
 ('b2000000-0000-4000-8000-000000000004','22222222-2222-4222-8222-222222222222','PK4','Pinklao',8),
 ('b2000000-0000-4000-8000-000000000005','22222222-2222-4222-8222-222222222222','SY1','Samyan',8),
 ('b2000000-0000-4000-8000-000000000006','22222222-2222-4222-8222-222222222222','SY2','Samyan',8),
 ('b2000000-0000-4000-8000-000000000007','22222222-2222-4222-8222-222222222222','SY3','Samyan',8),
 ('b2000000-0000-4000-8000-000000000008','22222222-2222-4222-8222-222222222222','EK1','Ekkamai',8),
 ('b2000000-0000-4000-8000-000000000009','22222222-2222-4222-8222-222222222222','EK2','Ekkamai',8),
 ('b2000000-0000-4000-8000-000000000010','22222222-2222-4222-8222-222222222222','EK3','Ekkamai',8),
 ('b2000000-0000-4000-8000-000000000011','22222222-2222-4222-8222-222222222222','Z1','Online',8),
 ('b2000000-0000-4000-8000-000000000012','22222222-2222-4222-8222-222222222222','Z2','Online',8),
 ('b2000000-0000-4000-8000-000000000013','22222222-2222-4222-8222-222222222222','Z3','Online',8),
 ('b2000000-0000-4000-8000-000000000014','22222222-2222-4222-8222-222222222222','Z4','Online',8),
 ('b2000000-0000-4000-8000-000000000015','22222222-2222-4222-8222-222222222222','Z5','Online',8),
 ('b2000000-0000-4000-8000-000000000016','22222222-2222-4222-8222-222222222222','Z6','Online',8),
 ('b2000000-0000-4000-8000-000000000017','22222222-2222-4222-8222-222222222222','Z7','Online',8),
 ('b2000000-0000-4000-8000-000000000018','22222222-2222-4222-8222-222222222222','Z8','Online',8) on conflict do nothing;
insert into public.pay_rates(org_id,pay_kind,course_level,amount,per_minutes,valid_from,confirmed_by,confirmed_at)
select o,k,l,a,m,'2020-01-01',adm,now() from (values
 ('regular','coding-knight',500,90),('regular','mars-academy',500,90),('regular','game-design',600,90),('regular','unity-game-design',600,90),
 ('regular','python-start',600,90),('regular','python-pro',600,90),('regular','front-end',600,90),('IL','',300,60),('CUD','',900,90)) r(k,l,a,m)
cross join (values ('11111111-1111-4111-8111-111111111111'::uuid,'00000000-0000-4000-8000-000000000001'::uuid),('22222222-2222-4222-8222-222222222222'::uuid,'00000000-0000-4000-8000-000000000008'::uuid)) o(o,adm)
on conflict do nothing;
-- T1 test course (made up, Owner 20 Nov 05:36 "Yes, add it"): one sold course so the class setup wizard's real Create
-- can be pressed locally. It teaches the published HKICO Python lesson course (seed 20), its pay is the confirmed
-- coding-knight rule above (500 per 90 minutes; no new rate) and only Demo Teacher A and Demo Teacher First may teach it.
-- 'coding-knight' here is a borrowed pay-rate key, not the course's name or level: there is no HKICO pay key, so a booking
-- of this course lists coding-knight as its pay level (P4·C item 7; Owner 21 Nov ~14:20 "Keep Coding Knight").
insert into public.operational_courses(id,org_id,name,kind,status,restrict_teachers,default_pay_kind,default_course_levels,lesson_course_id)
values ('0c100000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','HKICO Python (demo test)','local','active',true,
 'regular','{coding-knight}','d1000000-0000-4000-8000-000000000005') on conflict do nothing;
insert into public.operational_course_teachers(org_id,course_id,teacher_id)
select p.org_id,'0c100000-0000-4000-8000-000000000001',p.id from public.profiles p
where p.org_id='11111111-1111-4111-8111-111111111111' and p.display_name in ('Demo Teacher A','Demo Teacher First')
on conflict do nothing;
-- Demo Class A: Saturdays 10:30 Bangkok, 90 minutes, three weeks back and three ahead.
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,course_levels)
select ('5e100000-0000-4000-8000-'||lpad(w::text,12,'0'))::uuid,'11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002',
 t,t+interval '90 minutes','{python-start}'
from generate_series(1,6) w, lateral (select ((date_trunc('week',now() at time zone 'Asia/Bangkok')+interval '5 days 10 hours 30 minutes'+(w-4)*interval '7 days') at time zone 'Asia/Bangkok') t) x
on conflict (id) do nothing;
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,course_levels)
select ('5e100000-0000-4000-8000-'||lpad((10+w)::text,12,'0'))::uuid,'11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-000000000002','b1000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000003',
 t,t+interval '90 minutes','{coding-knight}'
from generate_series(1,6) w, lateral (select ((date_trunc('week',now() at time zone 'Asia/Bangkok')+interval '5 days 10 hours 30 minutes'+(w-4)*interval '7 days') at time zone 'Asia/Bangkok') t) x
on conflict (id) do nothing;
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at)
values('5e200000-0000-4000-8000-000000000001','22222222-2222-4222-8222-222222222222','c2000000-0000-4000-8000-000000000001','b2000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000008',now()-interval '2 days',now()-interval '2 days'+interval '90 minutes') on conflict (id) do nothing;

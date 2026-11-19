-- T2 P8 pay breakdown. Written by GPT, not run by GPT (Relief runs pgTAP).
-- Synthetic school, staff and meetings only. Rates are the SalaryRevision tiers (docs/AUDIT.md 5.1):
-- python-start 600 per 90 min (+100 when 3 or more come), IL 300 per 60 min, CUD 900 per 90 min.
-- Relief 09:31 fixes: locked period, sent-back, exact ["no-rate"], highest groups as my_pay_summary,
-- kind words, and edges. Relief 10:06: a locked highest group waiting on approval is final, and a
-- group's estimate is its greatest amount minus what is already confirmed in it (G3, G4).
-- One fixture needs a legacy imported row: the retired-import guard trigger
-- is switched off only around that one insert, inside this rolled-back transaction.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(68);
create function pg_temp.k(n int) returns uuid language sql immutable as $$
 select ('8e108000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
 begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('request.jwt.claim.role','authenticated',true); perform set_config('role','authenticated',true); end $$;
create function pg_temp.hint_of(q text) returns text language plpgsql as $$
 declare h text; begin execute q; return 'no error'; exception when others then get stacked diagnostics h=pg_exception_hint; return h; end $$;

-- k(1) school, k(8) other school; k(2) admin, k(3) teacher A, k(4) teacher B, k(5) other-school admin, k(6) staff with no role,
-- k(7) teacher C (the fix cases).
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic pay school'),(pg_temp.k(8),'Synthetic other school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','pay-breakdown-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,7) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic admin','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic teacher A','active'),
 (pg_temp.k(4),pg_temp.k(1),'Synthetic teacher B','active'),(pg_temp.k(5),pg_temp.k(8),'Synthetic other admin','active'),
 (pg_temp.k(6),pg_temp.k(1),'Synthetic staff no role','active'),(pg_temp.k(7),pg_temp.k(1),'Synthetic teacher C','active');
insert into public.user_roles(user_id,org_id,role) values
 (pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),(pg_temp.k(4),pg_temp.k(1),'teacher'),(pg_temp.k(5),pg_temp.k(8),'admin'),
 (pg_temp.k(7),pg_temp.k(1),'teacher');
insert into public.classes(id,org_id,name,teacher_id,status) values
 (pg_temp.k(10),pg_temp.k(1),'Synthetic class A',pg_temp.k(3),'active'),(pg_temp.k(11),pg_temp.k(1),'Synthetic class B',pg_temp.k(4),'active'),
 (pg_temp.k(12),pg_temp.k(1),'Synthetic class C1',pg_temp.k(7),'active'),(pg_temp.k(13),pg_temp.k(1),'Synthetic class C2',pg_temp.k(7),'active'),
 (pg_temp.k(14),pg_temp.k(1),'Synthetic class B2',pg_temp.k(4),'active');
insert into public.rooms(id,org_id,name,branch,allow_shared) values
 (pg_temp.k(26),pg_temp.k(1),'SY1','Samyan',true),(pg_temp.k(27),pg_temp.k(1),'SY2','Samyan',true);
-- Confirmed tiers, plus tiers that must never price a meeting: k(23) and k(24) were never confirmed
-- (k(24) has the same 600 per 90 as k(20), so only the confirmed rule tells them apart), and k(25)
-- is confirmed with the same 600 per 90 but belongs to another school (only the school rule stops it).
insert into public.pay_rates(id,org_id,pay_kind,course_level,amount,per_minutes,valid_from,confirmed_by,confirmed_at) values
 (pg_temp.k(20),pg_temp.k(1),'regular','python-start',600,90,'2020-01-01',pg_temp.k(2),now()),
 (pg_temp.k(21),pg_temp.k(1),'IL','',300,60,'2020-01-01',pg_temp.k(2),now()),
 (pg_temp.k(22),pg_temp.k(1),'CUD','',900,90,'2020-01-01',pg_temp.k(2),now()),
 (pg_temp.k(23),pg_temp.k(1),'regular','coding-knight',500,90,'2020-01-01',null,null),
 (pg_temp.k(24),pg_temp.k(1),'regular','python-start',600,90,'2021-01-01',null,null),
 (pg_temp.k(25),pg_temp.k(8),'regular','python-start',600,90,'2020-01-01',pg_temp.k(5),now());
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
-- Teacher A, pay period 1-15 Sep 2026: one meeting per schedule kind (weekly / group / intensive / private).
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,status,cancel_reason) values
 (pg_temp.k(30),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-02 10:00+07','2026-09-02 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(31),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-03 10:00+07','2026-09-03 11:30+07','group','CUD','{}','scheduled',null),
 (pg_temp.k(32),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-04 10:00+07','2026-09-04 11:00+07','intensive','IL','{}','scheduled',null),
 (pg_temp.k(33),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-05 10:00+07','2026-09-05 10:40+07','private','regular','{python-start}','scheduled',null),
 (pg_temp.k(34),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-06 10:00+07','2026-09-06 11:30+07','weekly','regular','{coding-knight}','scheduled',null),
 (pg_temp.k(35),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-07 10:00+07','2026-09-07 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(36),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-08 10:00+07','2026-09-08 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(37),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-09 10:00+07','2026-09-09 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(38),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-10 10:00+07','2026-09-10 11:30+07','weekly','regular','{python-start}','cancelled','Synthetic cancellation'),
 (pg_temp.k(39),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-20 10:00+07','2026-09-20 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(41),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-12 10:00+07','2026-09-12 11:30+07','weekly','regular','{python-start}','scheduled',null),
-- Teacher B's meetings; A helps as TA in k(42).
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(11),pg_temp.k(4),'2026-09-11 10:00+07','2026-09-11 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(42),pg_temp.k(1),pg_temp.k(11),pg_temp.k(4),'2026-09-13 10:00+07','2026-09-13 11:30+07','weekly','regular','{python-start}','scheduled',null);
-- Reports. Approved snapshots come from the live pay rule, exactly as review_teaching_log stores them.
create function pg_temp.snap(p_session uuid,p_present int,p_ta boolean default false) returns jsonb language sql as $$
 select public.compute_session_pay(s.org_id,s.pay_kind,s.course_levels,(extract(epoch from s.ends_at-s.starts_at)/60)::integer,
  p_present,false,p_ta,'taught',public.bangkok_date(s.starts_at),'2026-11-14') from public.sessions s where s.id=p_session $$;
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,is_ta,submitted_at,payable,pay_amount,pay_detail)
 select pg_temp.k(100+n),pg_temp.k(1),pg_temp.k(n),case when n in (40) then pg_temp.k(4) else pg_temp.k(3) end,'approved',p,p,n=42,now(),
  (pg_temp.snap(pg_temp.k(n),p,n=42)->>'eligible')::boolean,(pg_temp.snap(pg_temp.k(n),p,n=42)->>'amount')::numeric,pg_temp.snap(pg_temp.k(n),p,n=42)
 from (values(30,4),(31,2),(32,2),(33,2),(37,0),(39,4),(40,4),(41,4),(42,4)) v(n,p);
-- k(41): an approved amount whose snapshot points at the never-confirmed tier k(24) (same 600 per 90 as the confirmed one).
update public.teaching_logs set pay_detail=pay_detail||jsonb_build_object('rate_id',pg_temp.k(24)) where id=pg_temp.k(141);
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,submitted_at,review_reason) values
 (pg_temp.k(135),pg_temp.k(1),pg_temp.k(35),pg_temp.k(3),'submitted',4,4,now(),null),
 (pg_temp.k(136),pg_temp.k(1),pg_temp.k(36),pg_temp.k(3),'rejected',4,4,now(),'Synthetic send back');

-- Teacher C: the cases from Relief's 09:31 review.
-- 1-15 Sep (open period): a submitted TA report on B's meeting, two highest groups, an imported log, cancelled meetings
-- with a submitted and a draft report, a draft, coding-knight (no confirmed tier) approved/submitted with and without
-- other stop reasons, and an approved amount pointing at the other school's confirmed 600 per 90 tier.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,status,cancel_reason) values
 (pg_temp.k(50),pg_temp.k(1),pg_temp.k(11),pg_temp.k(4),'2026-09-02 14:00+07','2026-09-02 15:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(55),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-09-05 10:00+07','2026-09-05 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(56),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-09-06 10:00+07','2026-09-06 11:30+07','weekly','regular','{python-start}','cancelled','Synthetic cancellation'),
 (pg_temp.k(57),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-09-07 10:00+07','2026-09-07 11:30+07','weekly','regular','{python-start}','cancelled','Synthetic cancellation'),
 (pg_temp.k(58),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-09-08 10:00+07','2026-09-08 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(59),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-09-09 10:00+07','2026-09-09 11:30+07','weekly','regular','{coding-knight}','scheduled',null),
 (pg_temp.k(60),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-09-10 10:00+07','2026-09-10 11:30+07','weekly','regular','{coding-knight}','scheduled',null),
 (pg_temp.k(61),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-09-11 10:00+07','2026-09-11 11:30+07','weekly','regular','{coding-knight}','scheduled',null),
 (pg_temp.k(62),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-09-12 10:00+07','2026-09-12 11:30+07','weekly','regular','{coding-knight}','scheduled',null),
 (pg_temp.k(68),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-09-14 10:00+07','2026-09-14 11:30+07','weekly','regular','{python-start}','scheduled',null),
-- 16-31 Aug (locked below): no report, draft, sent back, approved, and no confirmed tier.
 (pg_temp.k(63),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-08-17 10:00+07','2026-08-17 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(64),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-08-18 10:00+07','2026-08-18 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(65),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-08-19 10:00+07','2026-08-19 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(66),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-08-20 10:00+07','2026-08-20 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(67),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-08-21 10:00+07','2026-08-21 11:30+07','weekly','regular','{coding-knight}','scheduled',null),
-- Period edges: the 1st, late on the 15th, 06:00 on the 16th (still the 15th in UTC), and late on 30 Sep.
 (pg_temp.k(70),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-10-01 10:00+07','2026-10-01 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(71),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-10-15 22:00+07','2026-10-15 23:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(72),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-10-16 06:00+07','2026-10-16 07:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(73),pg_temp.k(1),pg_temp.k(12),pg_temp.k(7),'2026-09-30 22:00+07','2026-09-30 23:30+07','weekly','regular','{python-start}','scheduled',null);
-- Highest groups (admin booking, shared Samyan rooms, two classes at the same time).
-- G1 3 Sep: k(51) approved but waiting for the group, k(52) submitted with English (800).
-- G2 4 Sep: k(53) approved and paid 700, k(54) (60 min, 400) covered by it.
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,mixed_group_id,mixed_pay_mode) values
 (pg_temp.k(51),pg_temp.k(1),pg_temp.k(12),pg_temp.k(26),pg_temp.k(7),'2026-09-03 10:00+07','2026-09-03 11:30+07','regular','{python-start}',pg_temp.k(51),'highest'),
 (pg_temp.k(52),pg_temp.k(1),pg_temp.k(13),pg_temp.k(27),pg_temp.k(7),'2026-09-03 10:00+07','2026-09-03 11:30+07','regular','{python-start}',pg_temp.k(51),'highest');
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,mixed_group_id,mixed_pay_mode) values
 (pg_temp.k(53),pg_temp.k(1),pg_temp.k(12),pg_temp.k(26),pg_temp.k(7),'2026-09-04 10:00+07','2026-09-04 11:30+07','regular','{python-start}',pg_temp.k(53),'highest'),
 (pg_temp.k(54),pg_temp.k(1),pg_temp.k(13),pg_temp.k(27),pg_temp.k(7),'2026-09-04 10:00+07','2026-09-04 11:00+07','regular','{python-start}',pg_temp.k(53),'highest');
-- G3 22 Aug (locked below): k(74) approved but waiting for the group, k(75) approved with nobody present.
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,mixed_group_id,mixed_pay_mode) values
 (pg_temp.k(74),pg_temp.k(1),pg_temp.k(12),pg_temp.k(26),pg_temp.k(7),'2026-08-22 10:00+07','2026-08-22 11:30+07','regular','{python-start}',pg_temp.k(74),'highest'),
 (pg_temp.k(75),pg_temp.k(1),pg_temp.k(13),pg_temp.k(27),pg_temp.k(7),'2026-08-22 10:00+07','2026-08-22 11:30+07','regular','{python-start}',pg_temp.k(74),'highest');
-- G4 13 Sep, teacher B's group; C helps as TA in both: k(76) approved and paid 300 (2 present),
-- k(77) submitted with 4 present and English (400). The group waits 400 - 300 = 100.
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,pay_kind,course_levels,mixed_group_id,mixed_pay_mode) values
 (pg_temp.k(76),pg_temp.k(1),pg_temp.k(11),pg_temp.k(26),pg_temp.k(4),'2026-09-13 14:00+07','2026-09-13 15:30+07','regular','{python-start}',pg_temp.k(76),'highest'),
 (pg_temp.k(77),pg_temp.k(1),pg_temp.k(14),pg_temp.k(27),pg_temp.k(4),'2026-09-13 14:00+07','2026-09-13 15:30+07','regular','{python-start}',pg_temp.k(76),'highest');
create function pg_temp.mixed(p_session int,p_present int,p_over jsonb) returns jsonb language sql as $$
 select pg_temp.snap(pg_temp.k(p_session),p_present)||jsonb_build_object('mixed_original',pg_temp.snap(pg_temp.k(p_session),p_present),
  'mixed_group_id',s.mixed_group_id,'mixed_pay_mode','highest')||p_over from public.sessions s where s.id=pg_temp.k(p_session) $$;
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,english,is_ta,submitted_at,payable,pay_amount,pay_detail,review_reason) values
 (pg_temp.k(150),pg_temp.k(1),pg_temp.k(50),pg_temp.k(7),'submitted',4,4,false,true,now(),false,null,null,null),
 (pg_temp.k(151),pg_temp.k(1),pg_temp.k(51),pg_temp.k(7),'approved',4,4,false,false,now(),false,0,
  pg_temp.mixed(51,4,'{"amount":0,"eligible":false,"reasons":["mixed-pending"]}'),null),
 (pg_temp.k(152),pg_temp.k(1),pg_temp.k(52),pg_temp.k(7),'submitted',4,4,true,false,now(),false,null,null,null),
 (pg_temp.k(153),pg_temp.k(1),pg_temp.k(53),pg_temp.k(7),'approved',4,4,false,false,now(),true,700,pg_temp.mixed(53,4,'{}'),null),
 (pg_temp.k(154),pg_temp.k(1),pg_temp.k(54),pg_temp.k(7),'approved',2,2,false,false,now(),false,0,
  pg_temp.mixed(54,2,'{"amount":0,"eligible":false,"reasons":["mixed-covered"]}'),null),
 (pg_temp.k(156),pg_temp.k(1),pg_temp.k(56),pg_temp.k(7),'submitted',4,4,false,false,now(),false,null,null,null),
 (pg_temp.k(157),pg_temp.k(1),pg_temp.k(57),pg_temp.k(7),'draft',4,4,false,false,null,false,null,null,null),
 (pg_temp.k(158),pg_temp.k(1),pg_temp.k(58),pg_temp.k(7),'draft',4,4,false,false,null,false,null,null,null),
 (pg_temp.k(159),pg_temp.k(1),pg_temp.k(59),pg_temp.k(7),'approved',4,4,false,false,now(),false,0,pg_temp.snap(pg_temp.k(59),4),null),
 (pg_temp.k(160),pg_temp.k(1),pg_temp.k(60),pg_temp.k(7),'approved',0,0,false,false,now(),false,0,pg_temp.snap(pg_temp.k(60),0),null),
 (pg_temp.k(161),pg_temp.k(1),pg_temp.k(61),pg_temp.k(7),'submitted',0,0,false,false,now(),false,null,null,null),
 (pg_temp.k(162),pg_temp.k(1),pg_temp.k(62),pg_temp.k(7),'submitted',4,4,false,false,now(),false,null,null,null),
 (pg_temp.k(168),pg_temp.k(1),pg_temp.k(68),pg_temp.k(7),'approved',4,4,false,false,now(),true,700,
  pg_temp.snap(pg_temp.k(68),4)||jsonb_build_object('rate_id',pg_temp.k(25)),null),
 (pg_temp.k(164),pg_temp.k(1),pg_temp.k(64),pg_temp.k(7),'draft',4,4,false,false,null,false,null,null,null),
 (pg_temp.k(165),pg_temp.k(1),pg_temp.k(65),pg_temp.k(7),'rejected',4,4,false,false,now(),false,null,null,'Synthetic send back'),
 (pg_temp.k(166),pg_temp.k(1),pg_temp.k(66),pg_temp.k(7),'approved',4,4,false,false,now(),true,700,pg_temp.snap(pg_temp.k(66),4),null),
 (pg_temp.k(174),pg_temp.k(1),pg_temp.k(74),pg_temp.k(7),'approved',4,4,false,false,now(),false,0,
  pg_temp.mixed(74,4,'{"amount":0,"eligible":false,"reasons":["mixed-pending"]}'),null),
 (pg_temp.k(175),pg_temp.k(1),pg_temp.k(75),pg_temp.k(7),'approved',0,0,false,false,now(),false,0,pg_temp.mixed(75,0,'{}'),null),
 (pg_temp.k(176),pg_temp.k(1),pg_temp.k(76),pg_temp.k(7),'approved',2,2,false,true,now(),true,300,
  pg_temp.snap(pg_temp.k(76),2,true)||jsonb_build_object('mixed_original',pg_temp.snap(pg_temp.k(76),2,true),
   'mixed_group_id',pg_temp.k(76),'mixed_pay_mode','highest'),null),
 (pg_temp.k(177),pg_temp.k(1),pg_temp.k(77),pg_temp.k(7),'submitted',4,4,true,true,now(),false,null,null,null);
-- A legacy imported row: new imports are refused by the guard trigger, so it is switched off for this one insert
-- only (inside this rolled-back transaction) and switched back on straight after.
alter table public.teaching_logs disable trigger guard_retired_imported_log;
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total) values
 (pg_temp.k(155),pg_temp.k(1),pg_temp.k(55),pg_temp.k(7),'imported',4,4);
alter table public.teaching_logs enable always trigger guard_retired_imported_log;

create temporary table got(label text primary key,b jsonb);
grant select,insert on got to authenticated;
create function pg_temp.row_of(p_label text,p_session int) returns jsonb language sql as $$
 select r from got,jsonb_array_elements(got.b->'rows') r where got.label=p_label and r->>'session_id'=pg_temp.k(p_session)::text $$;

-- Teacher A reads their own period.
select pg_temp.as_user(pg_temp.k(3));
select lives_ok($$insert into got values('a',public.pay_breakdown(null,'2026-09-05'))$$,'a teacher reads their own breakdown');
select lives_ok($$insert into got values('a-own-id',public.pay_breakdown(pg_temp.k(3),'2026-09-05'))$$,'a teacher may name themselves');
select is(pg_temp.hint_of($$select public.pay_breakdown(pg_temp.k(4),'2026-09-05')$$),'no-access','a teacher cannot read another teacher');
reset role;
select is((select b->'period' from got where label='a'),'{"start":"2026-09-01","end":"2026-09-15","payday":"2026-09-16"}'::jsonb,'the period is 1-15 Sep, paid on the 16th');
select is((select jsonb_array_length(b->'rows') from got where label='a'),10,'ten meetings: own meetings in the period plus the TA meeting');
select is((select count(*)::int from got,jsonb_array_elements(b->'rows') r where label='a' and r->>'session_id' in (pg_temp.k(38)::text,pg_temp.k(39)::text,pg_temp.k(40)::text)),0,
 'a cancelled meeting with no report, another period and another teacher''s meeting are not listed');
select is((select (b#>>'{totals,confirmed}')::numeric from got where label='a'),2516.67,'confirmed = 700 + 900 + 300 + 266.67 + TA 350');
select is((select (b#>>'{totals,pending}')::numeric from got where label='a'),700::numeric,'the waiting report is estimated apart: 700');
select is((select (b#>>'{totals,estimated}')::numeric from got where label='a'),3216.67,'estimated = confirmed + pending');
select ok((select b->'totals' @> '{"confirmed_count":5,"pending_count":2,"unpriced_count":2,"not_paid_count":1}' from got where label='a'),'counts by state');
select is((select sum((r->>'amount')::numeric) from got,jsonb_array_elements(b->'rows') r where label='a'),(select (b#>>'{totals,confirmed}')::numeric from got where label='a'),
 'the confirmed total is exactly the sum of row amounts');
select is((select sum((r->>'estimate')::numeric) from got,jsonb_array_elements(b->'rows') r where label='a'),(select (b#>>'{totals,pending}')::numeric from got where label='a'),
 'the pending total is exactly the sum of row estimates');
select is((select count(*)::int from got,jsonb_array_elements(b->'rows') r where label='a' and r->>'state'='confirmed'
  and not exists(select 1 from public.pay_rates p where p.id::text=r->>'rate_source' and p.id::text=r#>>'{tier,rate_id}' and p.confirmed_at is not null)),0,
 'every paid meeting names a confirmed SalaryRevision tier as its rate source');
select is((select count(*)::int from got,jsonb_array_elements(b->'rows') r where label='a' and r->>'rate_source' in (pg_temp.k(23)::text,pg_temp.k(24)::text)),0,
 'the unconfirmed tiers never price a meeting');
select ok(pg_temp.row_of('a',30) @> jsonb_build_object('state','confirmed','amount',700,'kind','weekly','hours',1.5,'minutes',90,'date','2026-09-02',
 'class_name','Synthetic class A','rate_source',pg_temp.k(20),'tier',jsonb_build_object('rate_id',pg_temp.k(20),'course_level','python-start','rate',600,'per_minutes',90)),
 'weekly meeting: date, class, hours, tier, source and amount');
select ok(pg_temp.row_of('a',31) @> jsonb_build_object('state','confirmed','amount',900,'kind','group','rate_source',pg_temp.k(22)),'one-day (group) CUD meeting: 900');
select ok(pg_temp.row_of('a',32) @> jsonb_build_object('state','confirmed','amount',300,'kind','intensive','hours',1,'rate_source',pg_temp.k(21)),'intensive IL meeting: 300 for 60 minutes');
select ok(pg_temp.row_of('a',33) @> jsonb_build_object('state','confirmed','amount',266.67,'kind','private','hours',0.67,'rate_source',pg_temp.k(20)),'flexible (private) 40 minutes: 266.67');
select ok(pg_temp.row_of('a',34) @> '{"state":"unpriced","reasons":["no-rate","no-report"],"amount":0,"estimate":0,"tier":null,"rate_source":null}','no confirmed tier: unpriced, reason given, counted 0');
select ok(pg_temp.row_of('a',41) @> '{"state":"unpriced","reasons":["no-rate-source"],"amount":0,"tier":null}',
 'an approved amount pointing at an unconfirmed tier (same 600 per 90) is not counted');
select ok(pg_temp.row_of('a',35) @> '{"state":"pending","amount":0,"estimate":700,"reasons":["waiting-approval"]}','a submitted report is pending with its estimate');
select ok(pg_temp.row_of('a',36) @> '{"state":"pending","reasons":["report-sent-back"],"amount":0,"estimate":0}',
 'open period: a sent-back report still waits (it can be fixed and sent again), estimate 0');
select ok(pg_temp.row_of('a',37) @> '{"state":"not_paid","reasons":["no-attendance"],"amount":0}','an approved meeting with nobody present keeps its reason');
select ok(pg_temp.row_of('a',42) @> '{"state":"confirmed","amount":350,"ta":true}','the TA meeting is half pay');
select is((select b->'rows' from got where label='a-own-id'),(select b->'rows' from got where label='a'),'naming yourself gives the same answer');

-- Other period and other readers.
select pg_temp.as_user(pg_temp.k(3));
select is((public.pay_breakdown(null,'2026-09-20')#>>'{totals,confirmed}')::numeric,700::numeric,'16-30 Sep holds only the 20 Sep meeting');
select pg_temp.as_user(pg_temp.k(4));
select ok(public.pay_breakdown(null,'2026-09-05')->'totals' @> '{"confirmed":700,"pending_count":4,"confirmed_count":1}',
 'teacher B: own meeting paid, the four meetings where others helped wait for B''s own report');
select pg_temp.as_user(pg_temp.k(2));
select is(public.pay_breakdown(pg_temp.k(3),'2026-09-05')->'totals',(select b->'totals' from got where label='a'),'an admin reads a teacher in their school');
select pg_temp.as_user(pg_temp.k(5));
select is(pg_temp.hint_of($$select public.pay_breakdown(pg_temp.k(3),'2026-09-05')$$),'no-access','an admin of another school cannot read');
select pg_temp.as_user(pg_temp.k(6));
select is(pg_temp.hint_of($$select public.pay_breakdown(null,'2026-09-05')$$),'no-access','staff with no teacher or admin role cannot read');
reset role;
select ok(not has_function_privilege('anon','public.pay_breakdown(uuid,date)','execute'),'signed-out visitors cannot call it');
select ok(has_function_privilege('authenticated','public.pay_breakdown(uuid,date)','execute'),'signed-in staff can call it (access checked inside)');

-- Teacher C, 1-15 Sep (open period).
select pg_temp.as_user(pg_temp.k(7));
select lives_ok($$insert into got values('c',public.pay_breakdown(null,'2026-09-05'))$$,'teacher C reads their own breakdown');
insert into got values('c-summary',public.my_pay_summary('2026-09-05'));
reset role;
select is((select jsonb_array_length(b->'rows') from got where label='c'),16,'sixteen meetings, incl. the TA meetings on B''s classes; 30 Sep is not listed');
select ok((select b->'totals' @> '{"confirmed":1000,"pending":1250,"estimated":2250,"confirmed_count":2,"pending_count":7,"unpriced_count":3,"not_paid_count":4}'
 from got where label='c'),'C totals: 700 + G4 TA 300 confirmed; 350 TA + G1 800 + G4 100 waiting');
select is((select sum((r->>'amount')::numeric) from got,jsonb_array_elements(b->'rows') r where label='c'),1000::numeric,'C: confirmed total = sum of row amounts');
select is((select sum((r->>'estimate')::numeric) from got,jsonb_array_elements(b->'rows') r where label='c'),1250::numeric,'C: pending total = sum of row estimates');
select is((select (b#>>'{totals,pending}')::numeric from got where label='c'),(select (b->>'estimated')::numeric from got where label='c-summary'),
 'the waiting amount equals my_pay_summary''s estimate (highest groups counted once)');
select ok(pg_temp.row_of('c',50) @> '{"state":"pending","ta":true,"estimate":350,"amount":0,"reasons":["waiting-approval"]}','a submitted TA report: half of 700 as the estimate');
select ok(pg_temp.row_of('c',51) @> '{"state":"pending","estimate":800,"amount":0,"reasons":["mixed-pending"]}',
 'highest group G1: its greatest amount (800) sits on one waiting row');
select ok(pg_temp.row_of('c',52) @> '{"state":"pending","estimate":0,"reasons":["waiting-approval","mixed-pending"]}','highest group G1: the other row is 0');
select is((select count(*)::int from got,jsonb_array_elements(b->'rows') r where label='c' and r->>'session_id' in (pg_temp.k(51)::text,pg_temp.k(52)::text)
 and (r->>'estimate')::numeric>0),1,'highest group G1 is estimated once');
select ok(pg_temp.row_of('c',53) @> jsonb_build_object('state','confirmed','amount',700,'estimate',0,'rate_source',pg_temp.k(20)),'highest group G2: the paid meeting is confirmed');
select ok(pg_temp.row_of('c',54) @> '{"state":"not_paid","reasons":["mixed-covered"],"amount":0,"estimate":0}','highest group G2: the covered meeting is not paid and adds no estimate');
select ok(pg_temp.row_of('c',76) @> jsonb_build_object('state','confirmed','amount',300,'estimate',0,'ta',true,'rate_source',pg_temp.k(20)),
 'highest group G4: the approved TA meeting is confirmed at 300');
select ok(pg_temp.row_of('c',77) @> '{"state":"pending","amount":0,"estimate":100,"ta":true,"reasons":["waiting-approval","mixed-pending"]}',
 'highest group G4: waits for the greatest amount (400) minus what is confirmed in it (300) = 100');
select ok(pg_temp.row_of('c',55) @> '{"state":"not_paid","reasons":["imported-history"],"amount":0}','an imported log is old history, not paid');
select ok(pg_temp.row_of('c',56) @> '{"state":"pending","estimate":0,"amount":0,"reasons":["waiting-approval","not-taught"]}',
 'a cancelled meeting with a submitted report waits (the lock waits for it) with estimate 0');
select ok(pg_temp.row_of('c',57) @> '{"state":"not_paid","reasons":["cancelled"],"report_id":null}','a cancelled meeting with a draft report is not paid');
select ok(pg_temp.row_of('c',58) @> '{"state":"pending","reasons":["no-report"],"report_id":null,"present":null,"estimate":0}','a draft report is not a report yet');
select ok(pg_temp.row_of('c',59) @> '{"state":"unpriced","reasons":["no-rate"],"tier":null,"amount":0}','an approved snapshot with only "no-rate" is unpriced');
select ok(pg_temp.row_of('c',60) @> '{"state":"not_paid","reasons":["no-attendance","no-rate"],"amount":0}',
 'an approved snapshot with "no-rate" and another stop reason is final: not paid');
select ok(pg_temp.row_of('c',61) @> '{"state":"pending","estimate":0,"reasons":["waiting-approval","no-attendance","no-rate"]}',
 'a submitted report with "no-rate" and another stop reason waits, estimate 0');
select ok(pg_temp.row_of('c',62) @> '{"state":"unpriced","reasons":["no-rate","waiting-approval"],"estimate":0}','a submitted report with only "no-rate" is unpriced');
select ok(pg_temp.row_of('c',68) @> '{"state":"unpriced","reasons":["no-rate-source"],"amount":0,"tier":null}',
 'an approved amount pointing at another school''s confirmed 600 per 90 tier is not counted');

-- Teacher C, 16-31 Aug: open, then locked.
select pg_temp.as_user(pg_temp.k(7));
insert into got values('c-aug-open',public.pay_breakdown(null,'2026-08-20'));
reset role;
select ok((select b->'totals' @> '{"confirmed":700,"pending":700,"confirmed_count":1,"pending_count":4,"unpriced_count":1,"not_paid_count":1}' from got where label='c-aug-open'),
 'open period: no report, draft, sent back and highest group G3 wait; the course with no tier is unpriced');
select ok(pg_temp.row_of('c-aug-open',74) @> '{"state":"pending","estimate":700,"reasons":["mixed-pending"]}','open period: highest group G3 waits for 700');
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_by,locked_at) values(pg_temp.k(1),'2026-08-16','2026-08-31','2026-09-01',pg_temp.k(2),now());
select pg_temp.as_user(pg_temp.k(7));
insert into got values('c-aug-closed',public.pay_breakdown(null,'2026-08-20'));
reset role;
select ok((select b->'totals' @> '{"confirmed":700,"pending":0,"estimated":700,"confirmed_count":1,"pending_count":0,"unpriced_count":0,"not_paid_count":6}'
 from got where label='c-aug-closed'),'locked period: nothing waits, so the bank file is not blocked');
select ok(pg_temp.row_of('c-aug-closed',63) @> '{"state":"not_paid","reasons":["no-report","period-closed"]}','locked: no report is final');
select ok(pg_temp.row_of('c-aug-closed',64) @> '{"state":"not_paid","reasons":["no-report","period-closed"],"report_id":null}','locked: a draft is final');
select ok(pg_temp.row_of('c-aug-closed',65) @> '{"state":"not_paid","reasons":["report-sent-back","period-closed"],"estimate":0}','locked: a sent-back report is final');
select ok(pg_temp.row_of('c-aug-closed',66) @> jsonb_build_object('state','confirmed','amount',700,'rate_source',pg_temp.k(20)),'locked: the approved meeting stays paid');
select ok(pg_temp.row_of('c-aug-closed',67) @> '{"state":"not_paid","reasons":["no-rate","no-report","period-closed"],"tier":null}',
 'locked: a meeting with no tier and no report is final, not unpriced');
select ok(pg_temp.row_of('c-aug-closed',74) @> '{"state":"not_paid","reasons":["mixed-pending","period-closed"],"amount":0,"estimate":0}',
 'locked: an approved highest group still waiting is final (refresh_mixed_pay is refused), no estimate');

-- Period edges (Bangkok dates, inclusive end).
select pg_temp.as_user(pg_temp.k(7));
insert into got values('c-oct-1',public.pay_breakdown(null,'2026-10-05')),('c-oct-2',public.pay_breakdown(null,'2026-10-20'));
reset role;
select is((select array_agg(r->>'session_id' order by r->>'starts_at') from got,jsonb_array_elements(b->'rows') r where label='c-oct-1'),
 array[pg_temp.k(70)::text,pg_temp.k(71)::text],'1-15 Oct holds the 1st and late on the 15th, not 30 Sep or 06:00 on the 16th');
select ok(pg_temp.row_of('c-oct-1',71) @> '{"date":"2026-10-15"}','late on the 15th is dated the 15th');
select ok(pg_temp.row_of('c-oct-2',72) @> '{"date":"2026-10-16"}','06:00 on the 16th (the 15th in UTC) is dated the 16th, in the next period');

-- Every answer in this file: a paid row names a confirmed tier of this school, never k(23), k(24) or k(25).
select is((select count(*)::int from got,jsonb_array_elements(b->'rows') r where r->>'state'='confirmed'
  and not exists(select 1 from public.pay_rates p where p.id::text=r->>'rate_source' and p.org_id=pg_temp.k(1) and p.confirmed_at is not null)),0,
 'every confirmed row in every answer names a confirmed tier of this school');
select * from finish();
rollback;

-- T2 P8 pay breakdown. Written by GPT, not run by GPT (Relief runs pgTAP).
-- Synthetic school, staff and meetings only. Rates are the SalaryRevision tiers (docs/AUDIT.md 5.1):
-- python-start 600 per 90 min (+100 when 3 or more come), IL 300 per 60 min, CUD 900 per 90 min.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(32);
create function pg_temp.k(n int) returns uuid language sql immutable as $$
 select ('8e108000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
 begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('request.jwt.claim.role','authenticated',true); perform set_config('role','authenticated',true); end $$;
create function pg_temp.hint_of(q text) returns text language plpgsql as $$
 declare h text; begin execute q; return 'no error'; exception when others then get stacked diagnostics h=pg_exception_hint; return h; end $$;

-- k(1) school, k(8) other school; k(2) admin, k(3) teacher A, k(4) teacher B, k(5) other-school admin, k(6) staff with no role.
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic pay school'),(pg_temp.k(8),'Synthetic other school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','pay-breakdown-'||n||'@example.test','{}','{}',now(),now() from generate_series(2,6) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic admin','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic teacher A','active'),
 (pg_temp.k(4),pg_temp.k(1),'Synthetic teacher B','active'),(pg_temp.k(5),pg_temp.k(8),'Synthetic other admin','active'),
 (pg_temp.k(6),pg_temp.k(1),'Synthetic staff no role','active');
insert into public.user_roles(user_id,org_id,role) values
 (pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),(pg_temp.k(4),pg_temp.k(1),'teacher'),(pg_temp.k(5),pg_temp.k(8),'admin');
insert into public.classes(id,org_id,name,teacher_id,status) values
 (pg_temp.k(10),pg_temp.k(1),'Synthetic class A',pg_temp.k(3),'active'),(pg_temp.k(11),pg_temp.k(1),'Synthetic class B',pg_temp.k(4),'active');
-- Confirmed tiers, plus one tier that was never confirmed (it must never price a meeting).
insert into public.pay_rates(id,org_id,pay_kind,course_level,amount,per_minutes,valid_from,confirmed_by,confirmed_at) values
 (pg_temp.k(20),pg_temp.k(1),'regular','python-start',600,90,'2020-01-01',pg_temp.k(2),now()),
 (pg_temp.k(21),pg_temp.k(1),'IL','',300,60,'2020-01-01',pg_temp.k(2),now()),
 (pg_temp.k(22),pg_temp.k(1),'CUD','',900,90,'2020-01-01',pg_temp.k(2),now()),
 (pg_temp.k(23),pg_temp.k(1),'regular','coding-knight',500,90,'2020-01-01',null,null);
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
-- Teacher A, pay period 1-15 Sep 2026: one meeting per schedule kind (P4·B weekly / oneDay=group / intensive / flexible=private).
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
-- k(41): an approved amount whose snapshot points at the never-confirmed tier.
update public.teaching_logs set pay_detail=pay_detail||jsonb_build_object('rate_id',pg_temp.k(23)) where id=pg_temp.k(141);
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,submitted_at,review_reason) values
 (pg_temp.k(135),pg_temp.k(1),pg_temp.k(35),pg_temp.k(3),'submitted',4,4,now(),null),
 (pg_temp.k(136),pg_temp.k(1),pg_temp.k(36),pg_temp.k(3),'rejected',4,4,now(),'Synthetic send back');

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
select ok((select b->'totals' @> '{"confirmed_count":5,"pending_count":1,"unpriced_count":2,"not_paid_count":2}' from got where label='a'),'counts by state');
select is((select sum((r->>'amount')::numeric) from got,jsonb_array_elements(b->'rows') r where label='a'),(select (b#>>'{totals,confirmed}')::numeric from got where label='a'),
 'the confirmed total is exactly the sum of row amounts');
select is((select sum((r->>'estimate')::numeric) from got,jsonb_array_elements(b->'rows') r where label='a'),(select (b#>>'{totals,pending}')::numeric from got where label='a'),
 'the pending total is exactly the sum of row estimates');
select is((select count(*)::int from got,jsonb_array_elements(b->'rows') r where label='a' and r->>'state'='confirmed'
  and not exists(select 1 from public.pay_rates p where p.id::text=r->>'rate_source' and p.id::text=r#>>'{tier,rate_id}' and p.confirmed_at is not null)),0,
 'every paid meeting names a confirmed SalaryRevision tier as its rate source');
select is((select count(*)::int from got,jsonb_array_elements(b->'rows') r where label='a' and r->>'rate_source'=pg_temp.k(23)::text),0,'the unconfirmed tier never prices a meeting');
select ok(pg_temp.row_of('a',30) @> jsonb_build_object('state','confirmed','amount',700,'kind','weekly','hours',1.5,'minutes',90,'date','2026-09-02',
 'class_name','Synthetic class A','rate_source',pg_temp.k(20),'tier',jsonb_build_object('rate_id',pg_temp.k(20),'course_level','python-start','rate',600,'per_minutes',90)),
 'weekly meeting: date, class, hours, tier, source and amount');
select ok(pg_temp.row_of('a',31) @> jsonb_build_object('state','confirmed','amount',900,'kind','group','rate_source',pg_temp.k(22)),'one-day (group) CUD meeting: 900');
select ok(pg_temp.row_of('a',32) @> jsonb_build_object('state','confirmed','amount',300,'kind','intensive','hours',1,'rate_source',pg_temp.k(21)),'intensive IL meeting: 300 for 60 minutes');
select ok(pg_temp.row_of('a',33) @> jsonb_build_object('state','confirmed','amount',266.67,'kind','private','hours',0.67,'rate_source',pg_temp.k(20)),'flexible (private) 40 minutes: 266.67');
select ok(pg_temp.row_of('a',34) @> '{"state":"unpriced","reasons":["no-rate","no-report"],"amount":0,"estimate":0,"tier":null,"rate_source":null}','no confirmed tier: unpriced, reason given, counted 0');
select ok(pg_temp.row_of('a',41) @> '{"state":"unpriced","reasons":["no-rate-source"],"amount":0,"tier":null}','an approved amount with no traceable confirmed tier is not counted');
select ok(pg_temp.row_of('a',35) @> '{"state":"pending","amount":0,"estimate":700,"reasons":["waiting-approval"]}','a submitted report is pending with its estimate');
select ok(pg_temp.row_of('a',36) @> '{"state":"not_paid","reasons":["report-sent-back"],"amount":0}','a sent-back report is not paid');
select ok(pg_temp.row_of('a',37) @> '{"state":"not_paid","reasons":["no-attendance"],"amount":0}','an approved meeting with nobody present keeps its reason');
select ok(pg_temp.row_of('a',42) @> '{"state":"confirmed","amount":350,"ta":true}','the TA meeting is half pay');
select is((select b->'rows' from got where label='a-own-id'),(select b->'rows' from got where label='a'),'naming yourself gives the same answer');

-- Other period and other readers.
select pg_temp.as_user(pg_temp.k(3));
select is((public.pay_breakdown(null,'2026-09-20')#>>'{totals,confirmed}')::numeric,700::numeric,'16-30 Sep holds only the 20 Sep meeting');
select pg_temp.as_user(pg_temp.k(4));
select ok(public.pay_breakdown(null,'2026-09-05')->'totals' @> '{"confirmed":700,"pending_count":1,"confirmed_count":1}','teacher B: own meeting paid, the TA meeting waits for B''s own report');
select pg_temp.as_user(pg_temp.k(2));
select is(public.pay_breakdown(pg_temp.k(3),'2026-09-05')->'totals',(select b->'totals' from got where label='a'),'an admin reads a teacher in their school');
select pg_temp.as_user(pg_temp.k(5));
select is(pg_temp.hint_of($$select public.pay_breakdown(pg_temp.k(3),'2026-09-05')$$),'no-access','an admin of another school cannot read');
select pg_temp.as_user(pg_temp.k(6));
select is(pg_temp.hint_of($$select public.pay_breakdown(null,'2026-09-05')$$),'no-access','staff with no teacher or admin role cannot read');
reset role;
select ok(not has_function_privilege('anon','public.pay_breakdown(uuid,date)','execute'),'signed-out visitors cannot call it');
select ok(has_function_privilege('authenticated','public.pay_breakdown(uuid,date)','execute'),'signed-in staff can call it (access checked inside)');
select * from finish();
rollback;

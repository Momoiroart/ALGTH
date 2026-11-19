-- T2 P12 payroll rules (no screen). Written by GPT, not run by GPT (Relief runs pgTAP).
-- Synthetic school, staff and meetings only. Rates are SalaryRevision tiers (docs/AUDIT.md 5.1):
-- python-start 600 per 90 min (+100 when 3 or more come), IL 300 per 60 min; robo-tier 700 per 90 is a
-- synthetic second confirmed tier for the multi-rate case, coding-knight 500 per 90 is never confirmed.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(119);
create function pg_temp.k(n int) returns uuid language sql immutable as $$
 select ('8e112000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
 begin perform set_config('request.jwt.claim.sub',p::text,true); perform set_config('request.jwt.claim.role','authenticated',true); perform set_config('role','authenticated',true); end $$;
create function pg_temp.hint_of(q text) returns text language plpgsql as $$
 declare h text; begin execute q; return 'no error'; exception when others then get stacked diagnostics h=pg_exception_hint; return h; end $$;

-- k(1) school, k(8) other school; k(2) admin, k(3) teacher A, k(4) teacher B, k(5) other-school admin,
-- k(6) teacher D who is also an admin (cannot answer their own question), k(7) teacher E whose only
-- meeting has a report that was never approved (0 payslip), k(9) teacher F with a highest-paid group,
-- k(16) teacher G with one scheduled meeting and no report at all (0 payslip through the meetings branch),
-- k(17) teacher H whose only meeting is cancelled (no payslip), k(28) teacher K whose 120-minute TA meeting
-- is fixed to 90 minutes as the lead (pay up, time down).
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic payroll school'),(pg_temp.k(8),'Synthetic other school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','payroll-'||n||'@example.test','{}','{}',now(),now()
 from unnest(array[2,3,4,5,6,7,9,16,17,28]) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic admin','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic teacher A','active'),
 (pg_temp.k(4),pg_temp.k(1),'Synthetic teacher B','active'),(pg_temp.k(5),pg_temp.k(8),'Synthetic other admin','active'),
 (pg_temp.k(6),pg_temp.k(1),'Synthetic teacher D','active'),(pg_temp.k(7),pg_temp.k(1),'Synthetic teacher E','active'),
 (pg_temp.k(9),pg_temp.k(1),'Synthetic teacher F','active'),(pg_temp.k(16),pg_temp.k(1),'Synthetic teacher G','active'),
 (pg_temp.k(17),pg_temp.k(1),'Synthetic teacher H','active'),(pg_temp.k(28),pg_temp.k(1),'Synthetic teacher K','active');
insert into public.user_roles(user_id,org_id,role) values
 (pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),(pg_temp.k(4),pg_temp.k(1),'teacher'),
 (pg_temp.k(5),pg_temp.k(8),'admin'),(pg_temp.k(6),pg_temp.k(1),'teacher'),(pg_temp.k(6),pg_temp.k(1),'admin'),
 (pg_temp.k(7),pg_temp.k(1),'teacher'),(pg_temp.k(9),pg_temp.k(1),'teacher'),(pg_temp.k(16),pg_temp.k(1),'teacher'),
 (pg_temp.k(17),pg_temp.k(1),'teacher'),(pg_temp.k(28),pg_temp.k(1),'teacher');
insert into public.classes(id,org_id,name,teacher_id,status) values
 (pg_temp.k(10),pg_temp.k(1),'Synthetic class A',pg_temp.k(3),'active'),(pg_temp.k(11),pg_temp.k(1),'Synthetic class B',pg_temp.k(4),'active'),
 (pg_temp.k(12),pg_temp.k(1),'Synthetic class D',pg_temp.k(6),'active'),(pg_temp.k(13),pg_temp.k(1),'Synthetic class E',pg_temp.k(7),'active'),
 (pg_temp.k(14),pg_temp.k(1),'Synthetic class F1',pg_temp.k(9),'active'),(pg_temp.k(15),pg_temp.k(1),'Synthetic class F2',pg_temp.k(9),'active'),
 (pg_temp.k(18),pg_temp.k(1),'Synthetic class G',pg_temp.k(16),'active'),(pg_temp.k(19),pg_temp.k(1),'Synthetic class H',pg_temp.k(17),'active'),
 (pg_temp.k(29),pg_temp.k(1),'Synthetic class K',pg_temp.k(28),'active');
insert into public.rooms(id,org_id,name,branch,allow_shared) values
 (pg_temp.k(26),pg_temp.k(1),'SY1','Samyan',true),(pg_temp.k(27),pg_temp.k(1),'SY2','Samyan',true);
insert into public.pay_rates(id,org_id,pay_kind,course_level,amount,per_minutes,valid_from,confirmed_by,confirmed_at) values
 (pg_temp.k(20),pg_temp.k(1),'regular','python-start',600,90,'2020-01-01',pg_temp.k(2),now()),
 (pg_temp.k(21),pg_temp.k(1),'IL','',300,60,'2020-01-01',pg_temp.k(2),now()),
 (pg_temp.k(22),pg_temp.k(1),'regular','coding-knight',500,90,'2020-01-01',null,null),
 (pg_temp.k(24),pg_temp.k(1),'regular','robo-tier',700,90,'2020-01-01',pg_temp.k(2),now());
select set_config('request.jwt.claim.sub',pg_temp.k(2)::text,true);
-- 1-15 Sep: A weekly, intensive IL (camp), two-course meeting (highest tier), no report, group, cancelled, and a
-- coding-knight meeting with no report (no confirmed tier); B and D one each; E one with a report never approved;
-- G one with no report; H one cancelled; K one of 120 minutes as a TA.
-- 16-30 Sep: A one. 1-15 Oct: B one (its payout row is wrong). 16-31 Oct: A one priced at an unconfirmed tier.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,status,cancel_reason) values
 (pg_temp.k(30),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-02 10:00+07','2026-09-02 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(31),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-03 10:00+07','2026-09-03 11:00+07','intensive','IL','{}','scheduled',null),
 (pg_temp.k(32),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-04 10:00+07','2026-09-04 11:30+07','weekly','regular','{python-start,robo-tier}','scheduled',null),
 (pg_temp.k(33),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-05 10:00+07','2026-09-05 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(34),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-06 10:00+07','2026-09-06 11:30+07','group','regular','{python-start}','scheduled',null),
 (pg_temp.k(35),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-07 10:00+07','2026-09-07 11:30+07','weekly','regular','{python-start}','cancelled','Synthetic cancellation'),
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(11),pg_temp.k(4),'2026-09-08 10:00+07','2026-09-08 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(45),pg_temp.k(1),pg_temp.k(12),pg_temp.k(6),'2026-09-09 10:00+07','2026-09-09 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(46),pg_temp.k(1),pg_temp.k(13),pg_temp.k(7),'2026-09-10 10:00+07','2026-09-10 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(38),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-11 10:00+07','2026-09-11 11:30+07','weekly','regular','{coding-knight}','scheduled',null),
 (pg_temp.k(50),pg_temp.k(1),pg_temp.k(18),pg_temp.k(16),'2026-09-13 10:00+07','2026-09-13 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(51),pg_temp.k(1),pg_temp.k(19),pg_temp.k(17),'2026-09-14 10:00+07','2026-09-14 11:30+07','weekly','regular','{python-start}','cancelled','Synthetic cancellation'),
 (pg_temp.k(52),pg_temp.k(1),pg_temp.k(29),pg_temp.k(28),'2026-09-13 10:00+07','2026-09-13 12:00+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(36),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-09-20 10:00+07','2026-09-20 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(41),pg_temp.k(1),pg_temp.k(11),pg_temp.k(4),'2026-10-05 10:00+07','2026-10-05 11:30+07','weekly','regular','{python-start}','scheduled',null),
 (pg_temp.k(37),pg_temp.k(1),pg_temp.k(10),pg_temp.k(3),'2026-10-20 10:00+07','2026-10-20 11:30+07','weekly','regular','{python-start}','scheduled',null);
-- Approved snapshots come from the live pay rule, exactly as review_teaching_log stores them.
create function pg_temp.snap(p_session uuid,p_present int) returns jsonb language sql as $$
 select public.compute_session_pay(s.org_id,s.pay_kind,s.course_levels,(extract(epoch from s.ends_at-s.starts_at)/60)::integer,
  p_present,false,false,'taught',public.bangkok_date(s.starts_at),'2026-11-14') from public.sessions s where s.id=p_session $$;
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,submitted_at,payable,pay_amount,pay_detail)
 select pg_temp.k(100+n),pg_temp.k(1),pg_temp.k(n),pg_temp.k(a),'approved',p,p,now(),
  (pg_temp.snap(pg_temp.k(n),p)->>'eligible')::boolean,(pg_temp.snap(pg_temp.k(n),p)->>'amount')::numeric,pg_temp.snap(pg_temp.k(n),p)
 from (values(30,3,4),(31,3,2),(32,3,4),(34,3,2),(40,4,4),(45,6,4),(36,3,4),(41,4,4),(37,3,4)) v(n,a,p);
-- k(137): an approved 700 whose snapshot names the never-confirmed tier k(22).
update public.teaching_logs set pay_detail=pay_detail||jsonb_build_object('rate_id',pg_temp.k(22)) where id=pg_temp.k(137);
-- k(146): E's own report of k(46), 4 present, in English, sent but never approved (so no pay line and no payout).
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,english,is_ta,submitted_at,payable,pay_amount,pay_detail) values
 (pg_temp.k(146),pg_temp.k(1),pg_temp.k(46),pg_temp.k(7),'submitted',4,4,true,false,now(),false,null,null);
-- k(152): K's approved report of k(52), 120 minutes as a TA, 4 present: (600 + 100) x 120/90 x 0.5 = 466.67.
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,english,is_ta,submitted_at,payable,pay_amount,pay_detail)
 select pg_temp.k(152),pg_temp.k(1),pg_temp.k(52),pg_temp.k(28),'approved',4,4,false,true,now(),(p->>'eligible')::boolean,(p->>'amount')::numeric,p
 from (select public.compute_session_pay(pg_temp.k(1),'regular','{python-start}',120,4,false,true,'taught','2026-09-13','2026-11-14') p) x;
-- F's highest-paid group on 12 Sep (admin booking, shared Samyan rooms): k(48) 90 min approved and paid 700,
-- k(49) 60 min covered by it (approved, not payable, 0).
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,kind,pay_kind,course_levels,status,mixed_group_id,mixed_pay_mode) values
 (pg_temp.k(48),pg_temp.k(1),pg_temp.k(14),pg_temp.k(26),pg_temp.k(9),'2026-09-12 10:00+07','2026-09-12 11:30+07','weekly','regular','{python-start}','scheduled',pg_temp.k(48),'highest'),
 (pg_temp.k(49),pg_temp.k(1),pg_temp.k(15),pg_temp.k(27),pg_temp.k(9),'2026-09-12 10:00+07','2026-09-12 11:00+07','weekly','regular','{python-start}','scheduled',pg_temp.k(48),'highest');
create function pg_temp.mixed(p_session int,p_present int,p_over jsonb) returns jsonb language sql as $$
 select pg_temp.snap(pg_temp.k(p_session),p_present)||jsonb_build_object('mixed_original',pg_temp.snap(pg_temp.k(p_session),p_present),
  'mixed_group_id',s.mixed_group_id,'mixed_pay_mode','highest')||p_over from public.sessions s where s.id=pg_temp.k(p_session) $$;
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total,english,is_ta,submitted_at,payable,pay_amount,pay_detail) values
 (pg_temp.k(148),pg_temp.k(1),pg_temp.k(48),pg_temp.k(9),'approved',4,4,false,false,now(),true,700,pg_temp.mixed(48,4,'{}')),
 (pg_temp.k(149),pg_temp.k(1),pg_temp.k(49),pg_temp.k(9),'approved',2,2,false,false,now(),false,0,
  pg_temp.mixed(49,2,'{"amount":0,"eligible":false,"reasons":["mixed-covered"]}'));
-- Locks (after the reports, as lock_pay_period does) and the payouts the lock wrote.
insert into public.pay_periods(org_id,start_date,end_date,payday,locked_by,locked_at) values
 (pg_temp.k(1),'2026-09-01','2026-09-15','2026-09-16',pg_temp.k(2),now()),(pg_temp.k(1),'2026-09-16','2026-09-30','2026-10-01',pg_temp.k(2),now()),
 (pg_temp.k(1),'2026-10-01','2026-10-15','2026-10-16',pg_temp.k(2),now()),(pg_temp.k(1),'2026-10-16','2026-10-31','2026-11-01',pg_temp.k(2),now());
insert into public.payouts(org_id,period_start,teacher_id,amount,log_count) values
 (pg_temp.k(1),'2026-09-01',pg_temp.k(3),2400,4),(pg_temp.k(1),'2026-09-01',pg_temp.k(4),700,1),(pg_temp.k(1),'2026-09-01',pg_temp.k(6),700,1),
 (pg_temp.k(1),'2026-09-01',pg_temp.k(9),700,1),(pg_temp.k(1),'2026-09-01',pg_temp.k(28),466.67,1),
 (pg_temp.k(1),'2026-09-16',pg_temp.k(3),700,1),(pg_temp.k(1),'2026-10-01',pg_temp.k(4),650,1),(pg_temp.k(1),'2026-10-16',pg_temp.k(3),700,1);

create temporary table got(label text primary key,b jsonb);
create temporary table ids(label text primary key,id uuid);
grant select,insert on got to authenticated;
grant select on ids to authenticated;
create function pg_temp.id(p text) returns uuid language sql as $$ select id from ids where label=p $$;
create function pg_temp.dis(p text) returns uuid language sql as $$ select (b#>>'{}')::uuid from got where label=p $$;

-- Locked down.
select ok((select bool_and(relrowsecurity) from pg_class where oid in ('public.payslips'::regclass,'public.payslip_lines'::regclass,
 'public.pay_disputes'::regclass,'public.pay_adjustments'::regclass)),'RLS is on for all four payroll tables');
select ok(not has_function_privilege('anon','public.issue_payslips(date)','execute'),'signed-out visitors cannot run payroll');
select ok(has_function_privilege('authenticated','public.payslip_for(uuid,date)','execute'),'signed-in staff can call payslip_for (access checked inside)');
select ok(not has_function_privilege('authenticated','public.payroll_rate_of(uuid,jsonb)','execute'),'the tier lookup is internal only');
select is((select count(*)::int from information_schema.columns where table_schema='public'
 and table_name in ('payslips','payslip_lines','pay_disputes','pay_adjustments') and column_name ~ '(bank|account)'),0,'no bank account data is stored');

-- A teacher cannot run payroll or write payslips.
select pg_temp.as_user(pg_temp.k(3));
select is(pg_temp.hint_of($$select public.issue_payslips('2026-09-10')$$),'no-access','a teacher cannot run payroll');
select ok(public.payslip_for(null,'2026-09-05') @> '{"state":"not-issued","locked":true,"period":{"start":"2026-09-01","end":"2026-09-15","payday":"2026-09-16"}}',
 'before the run: not issued, period locked');
select throws_ok($$insert into public.payslips(org_id,period_start,period_end,payday,teacher_id,issued_by)
 values(pg_temp.k(1),'2026-09-01','2026-09-15','2026-09-16',pg_temp.k(3),pg_temp.k(3))$$,'42501',null,'clients cannot write payslips directly');
reset role;

-- Other school.
select pg_temp.as_user(pg_temp.k(5));
select is(pg_temp.hint_of($$select public.issue_payslips('2026-09-10')$$),'period-open','another school has no locked period here');
select is(pg_temp.hint_of($$select public.payslip_for(pg_temp.k(3),'2026-09-05')$$),'no-access','another school''s admin cannot read our teacher');
reset role;

-- The run refuses what it cannot prove.
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.hint_of($$select public.issue_payslips('2026-08-20')$$),'period-open','an unlocked period cannot be issued');
select is(pg_temp.hint_of($$select public.issue_payslips(null)$$),'bad-date','a date is needed');
select is(pg_temp.hint_of($$select public.issue_payslips('2026-10-20')$$),'no-rate-source','a paid meeting priced at an unconfirmed tier stops the run');
select is(pg_temp.hint_of($$select public.issue_payslips('2026-10-05')$$),'payout-mismatch','payslips that do not add up to the locked payouts stop the run');
select is((select count(*)::int from public.payslips where period_start>='2026-10-01'),0,'a stopped run leaves no payslip behind');
select is(pg_temp.hint_of($$select public.payroll_bank_rows('2026-09-10')$$),'not-issued','no bank rows before the run');
select lives_ok($$insert into got values('run-sep1',public.issue_payslips('2026-09-10'))$$,'the admin issues 1-15 Sep');
select is(pg_temp.hint_of($$select public.issue_payslips('2026-09-01')$$),'already-issued','a period is issued once');
reset role;
insert into ids select 'slip-'||case p.teacher_id when pg_temp.k(3) then 'a' when pg_temp.k(4) then 'b' when pg_temp.k(6) then 'd'
 when pg_temp.k(7) then 'e' when pg_temp.k(16) then 'g' when pg_temp.k(28) then 'k' else 'f' end,p.id from public.payslips p where p.period_start='2026-09-01';
insert into ids select 'line-'||ltrim(right(x.session_id::text,12),'0'),x.id from public.payslip_lines x where x.line_kind='meeting';

select ok((select b @> '{"issued":7,"total":4966.67,"period":{"start":"2026-09-01","end":"2026-09-15","payday":"2026-09-16"}}' from got where label='run-sep1'),
 'seven payslips, 2400 + 700 + 700 + 0 (E) + 700 (F) + 0 (G) + 466.67 (K); none for H');
select is((select concat_ws(',',minutes,meeting_count,routine_amount,camp_amount,adjustment_amount,net_amount) from public.payslips where id=pg_temp.id('slip-a')),
 '330,4,2100.00,300.00,0.00,2400.00','A: 330 minutes, 4 meetings, routine 2100, camp 300, net 2400');
select is((select concat_ws(',',minutes,meeting_count,routine_amount,camp_amount,adjustment_amount,net_amount) from public.payslips where id=pg_temp.id('slip-e')),
 '0,0,0.00,0.00,0.00,0.00','E: a meeting but no approved report still gets a 0 payslip, so E can ask about it');
select is((select concat_ws(',',minutes,meeting_count,routine_amount,camp_amount,adjustment_amount,net_amount) from public.payslips where id=pg_temp.id('slip-g')),
 '0,0,0.00,0.00,0.00,0.00','G: a scheduled meeting with no report at all still gets a 0 payslip (meetings branch)');
select is((select count(*)::int from public.payslips where teacher_id=pg_temp.k(17)),0,'H: a teacher whose only meeting is cancelled gets no payslip');
select is((select count(*)::int from public.payslips p left join public.payouts o on o.org_id=p.org_id and o.period_start=p.period_start and o.teacher_id=p.teacher_id
 where p.period_start='2026-09-01' and coalesce(o.amount,0) is distinct from p.routine_amount+p.camp_amount),0,'every payslip equals its locked payout (0 when none)');
select is((select count(*)::int from public.payslip_lines x where x.line_kind='meeting' and not exists(select 1 from public.pay_rates r
 where r.id=x.rate_id and r.org_id=x.org_id and r.confirmed_at is not null and r.amount=x.rate and r.per_minutes=x.per_minutes)),0,
 'every meeting line names the confirmed SalaryRevision tier that priced it');
select ok((select rate_id=pg_temp.k(24) and rate=700 and amount=800 and bucket='routine' from public.payslip_lines where id=pg_temp.id('line-32')),
 'a two-course meeting is priced at its highest confirmed tier (700 + 100)');
select ok((select bucket='camp' and minutes=60 and amount=300 and rate_id=pg_temp.k(21) from public.payslip_lines where id=pg_temp.id('line-31')),
 'an intensive meeting is camp money: IL 300 for 60 minutes');
select is((select count(*)::int from public.payslip_lines where session_id in (pg_temp.k(33),pg_temp.k(35),pg_temp.k(36))),0,
 'no line for a meeting with no report, a cancelled meeting, or another period');
select is((select count(*)::int from public.audit_log where org_id=pg_temp.k(1) and action='payslip.issued'),7,'each payslip has an audit row');

-- A reads their own payslip.
select pg_temp.as_user(pg_temp.k(3));
select lives_ok($$insert into got values('a-sep1',public.payslip_for(null,'2026-09-05'))$$,'A reads their payslip');
select is(pg_temp.hint_of($$select public.payslip_for(pg_temp.k(4),'2026-09-05')$$),'no-access','A cannot read B''s payslip');
select is((select count(distinct teacher_id)::int from public.payslips),1,'RLS: a teacher sees only their own payslips');
select is((select count(*)::int from public.payslip_lines),4,'RLS: a teacher sees only their own lines');
select lives_ok($$insert into got values('tiers-32',public.payslip_line_tiers(pg_temp.id('line-32')))$$,'A opens the tiers of a two-course meeting');
select is(pg_temp.hint_of($$select public.payslip_line_tiers(pg_temp.id('line-40'))$$),'no-access','A cannot open B''s line');
reset role;
select ok((select b @> '{"state":"issued","locked":true,"teacher_name":"Synthetic teacher A","tiles":{"minutes":330,"hours":5.5,"meetings":4,"routine":2100,"camp":300,"adjustments":0,"net":2400}}'
 from got where label='a-sep1'),'tiles: hours 5.5, routine 2100, camp 300, net 2400');
select is((select array_agg(l->>'session_id' order by n) from got,jsonb_array_elements(b->'lines') with ordinality x(l,n) where label='a-sep1'),
 array[pg_temp.k(30)::text,pg_temp.k(31)::text,pg_temp.k(32)::text,pg_temp.k(34)::text],'lines in date order');
select ok((select b->'lines'->0 @> jsonb_build_object('class_name','Synthetic class A','schedule_kind','weekly','bucket','routine','minutes',90,'hours',1.5,
 'rate_id',pg_temp.k(20),'rate',600,'per_minutes',90,'present',4,'amount',700,'dispute',null) from got where label='a-sep1'),'a line carries class, kind, hours, tier and amount');
select ok((select jsonb_array_length(b)=2 and b->0 @> jsonb_build_object('rate_id',pg_temp.k(24),'used',true,'rate',700)
 and b->1 @> jsonb_build_object('rate_id',pg_temp.k(20),'used',false,'rate',600) from got where label='tiers-32'),
 'multi-rate view: both confirmed tiers, the one used first');

select pg_temp.as_user(pg_temp.k(4));
select is(pg_temp.hint_of($$select public.open_pay_dispute(pg_temp.id('slip-a'),'other','Synthetic question')$$),'no-access','B cannot question A''s payslip');
reset role;
select pg_temp.as_user(pg_temp.k(5));
select is((select count(*)::int from public.payslips),0,'RLS: another school sees no payslip');
reset role;

-- A asks about lines.
select pg_temp.as_user(pg_temp.k(3));
select is(pg_temp.hint_of($$select public.open_pay_dispute(pg_temp.id('slip-a'),'wrong-everything','Synthetic question',pg_temp.id('line-34'))$$),'bad-kind','an unknown kind is refused');
select is(pg_temp.hint_of($$select public.open_pay_dispute(pg_temp.id('slip-a'),'wrong-attendance','  a ',pg_temp.id('line-34'))$$),'note-missing','a question needs words');
select is(pg_temp.hint_of($$select public.open_pay_dispute(pg_temp.id('slip-a'),'wrong-attendance','Synthetic question',pg_temp.id('line-40'))$$),'not-on-payslip','a line from another payslip is refused');
select is(pg_temp.hint_of($$select public.open_pay_dispute(pg_temp.id('slip-a'),'wrong-hours','Synthetic question')$$),'not-on-payslip','wrong hours needs a line');
select is(pg_temp.hint_of($$select public.open_pay_dispute(pg_temp.id('slip-a'),'missing-meeting','Synthetic question',null,pg_temp.k(35))$$),'cancelled','a cancelled meeting is not missing pay');
select is(pg_temp.hint_of($$select public.open_pay_dispute(pg_temp.id('slip-a'),'missing-meeting','Synthetic question',null,pg_temp.k(30))$$),'already-paid','a meeting on the payslip is not missing');
select is(pg_temp.hint_of($$select public.open_pay_dispute(pg_temp.id('slip-a'),'missing-meeting','Synthetic question',null,pg_temp.k(40))$$),'not-in-period','another teacher''s meeting is refused');
select is(pg_temp.hint_of($$select public.open_pay_dispute(pg_temp.id('slip-a'),'missing-meeting','Synthetic question',null,pg_temp.k(36))$$),'not-in-period','a meeting from another period is refused');
select lives_ok($$insert into got values('d-att',to_jsonb(public.open_pay_dispute(pg_temp.id('slip-a'),'wrong-attendance','Four pupils came, not two',pg_temp.id('line-34'))))$$,'A asks about attendance');
select is(pg_temp.hint_of($$select public.open_pay_dispute(pg_temp.id('slip-a'),'wrong-hours','Synthetic question',pg_temp.id('line-34'))$$),'already-disputed','one live question per line');
select lives_ok($$insert into got values('d-miss',to_jsonb(public.open_pay_dispute(pg_temp.id('slip-a'),'missing-meeting','I taught this meeting',null,pg_temp.k(33))))$$,'A reports a missing meeting');
select lives_ok($$insert into got values('d-hours',to_jsonb(public.open_pay_dispute(pg_temp.id('slip-a'),'wrong-hours','It ran one hour',pg_temp.id('line-30'))))$$,'A asks about hours');
select lives_ok($$insert into got values('d-rate',to_jsonb(public.open_pay_dispute(pg_temp.id('slip-a'),'wrong-rate','Synthetic rate question',pg_temp.id('line-31'))))$$,'A asks about a rate');
select lives_ok($$select public.withdraw_pay_dispute(pg_temp.dis('d-rate'))$$,'A takes the rate question back');
select is(pg_temp.hint_of($$select public.withdraw_pay_dispute(pg_temp.dis('d-rate'))$$),'not-open','a withdrawn question cannot be withdrawn again');
select lives_ok($$insert into got values('d-rate2',to_jsonb(public.open_pay_dispute(pg_temp.id('slip-a'),'wrong-rate','Synthetic rate question again',pg_temp.id('line-31'))))$$,
 'after withdrawing, the line can be asked about again');
select lives_ok($$insert into got values('d-norate',to_jsonb(public.open_pay_dispute(pg_temp.id('slip-a'),'missing-meeting','I taught this coding meeting',null,pg_temp.k(38))))$$,
 'A reports a missing meeting that has no confirmed tier');
select is(pg_temp.hint_of($$select public.review_pay_dispute(pg_temp.dis('d-att'))$$),'no-access','a teacher cannot review');
select is(pg_temp.hint_of($$select public.resolve_pay_dispute(pg_temp.dis('d-att'),'corrected','Synthetic answer','{"present":4}')$$),'no-access','a teacher cannot fix their own pay');
reset role;

-- D is a teacher and an admin: another admin answers D's question.
select pg_temp.as_user(pg_temp.k(6));
select lives_ok($$insert into got values('d-own',to_jsonb(public.open_pay_dispute(pg_temp.id('slip-d'),'other','Synthetic question about my payslip')))$$,'D asks a general question');
select is(pg_temp.hint_of($$select public.review_pay_dispute(pg_temp.dis('d-own'))$$),'own-dispute','D cannot review their own question');
select is(pg_temp.hint_of($$select public.resolve_pay_dispute(pg_temp.dis('d-own'),'kept','Synthetic answer')$$),'own-dispute','D cannot answer their own question');
reset role;

-- E asks from a 0 payslip; F asks about both meetings of a highest-paid group.
select pg_temp.as_user(pg_temp.k(7));
select lives_ok($$insert into got values('d-e-miss',to_jsonb(public.open_pay_dispute(pg_temp.id('slip-e'),'missing-meeting','My report was never approved',null,pg_temp.k(46))))$$,
 'E reports the missing meeting from a 0 payslip');
reset role;
select pg_temp.as_user(pg_temp.k(16));
select lives_ok($$insert into got values('d-g-miss',to_jsonb(public.open_pay_dispute(pg_temp.id('slip-g'),'missing-meeting','I taught this meeting',null,pg_temp.k(50))))$$,
 'G reports the missing meeting from a 0 payslip (no report was ever sent)');
reset role;
select pg_temp.as_user(pg_temp.k(28));
select lives_ok($$insert into got values('d-k-hours',to_jsonb(public.open_pay_dispute(pg_temp.id('slip-k'),'wrong-hours','It ran 90 minutes and I led it',pg_temp.id('line-52'))))$$,
 'K asks about the hours and the role of a meeting');
reset role;
select pg_temp.as_user(pg_temp.k(9));
select lives_ok($$insert into got values('d-f-win',to_jsonb(public.open_pay_dispute(pg_temp.id('slip-f'),'wrong-attendance','Five pupils came',pg_temp.id('line-48'))))$$,
 'F asks about the paid meeting of the group');
select lives_ok($$insert into got values('d-f-lose',to_jsonb(public.open_pay_dispute(pg_temp.id('slip-f'),'missing-meeting','I taught this one too',null,pg_temp.k(49))))$$,
 'F reports the covered meeting as missing');
reset role;

-- The admin answers.
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.review_pay_dispute(pg_temp.dis('d-att'))$$,'the admin starts reviewing');
select lives_ok($$select public.review_pay_dispute(pg_temp.dis('d-att'))$$,'a second review call is a quiet no-op (no wrong "already answered" message)');
select is(pg_temp.hint_of($$select public.resolve_pay_dispute(pg_temp.dis('d-att'),'maybe','Synthetic answer')$$),'bad-outcome','fixed or kept only');
select is(pg_temp.hint_of($$select public.resolve_pay_dispute(pg_temp.dis('d-att'),'corrected','  ','{"present":4}')$$),'answer-missing','an answer is required');
select is(pg_temp.hint_of($$select public.resolve_pay_dispute(pg_temp.dis('d-att'),'corrected','Synthetic answer','{"present":"four"}')$$),'bad-facts','numbers must be numbers');
select is(pg_temp.hint_of($$select public.resolve_pay_dispute(pg_temp.dis('d-att'),'corrected','Synthetic answer','{"minutes":900}')$$),'bad-facts','minutes stay in range');
select is(pg_temp.hint_of($$select public.resolve_pay_dispute(pg_temp.dis('d-hours'),'corrected','Synthetic answer','{"minutes":60}')$$),'no-raise',
 'a fix that lowers pay is refused (466.67 < 700): keep it and explain');
select is(pg_temp.hint_of($$select public.resolve_pay_dispute(pg_temp.dis('d-miss'),'corrected','Synthetic answer','{"present":0}')$$),'not-payable','nobody present is not payable');
select is(pg_temp.hint_of($$select public.resolve_pay_dispute(pg_temp.dis('d-own'),'corrected','Synthetic answer')$$),'no-line','a general question cannot be re-priced');
select lives_ok($$insert into got values('r-att',public.resolve_pay_dispute(pg_temp.dis('d-att'),'corrected','The register shows four pupils','{"present":4}'))$$,'attendance fixed');
select lives_ok($$insert into got values('r-miss',public.resolve_pay_dispute(pg_temp.dis('d-miss'),'corrected','The meeting is confirmed','{"present":4}'))$$,'missing meeting fixed');
select lives_ok($$select public.resolve_pay_dispute(pg_temp.dis('d-hours'),'kept','The meeting ran the booked 90 minutes')$$,'hours kept with an answer');
select lives_ok($$select public.resolve_pay_dispute(pg_temp.dis('d-own'),'kept','Synthetic answer')$$,'another admin answers D');
select is(pg_temp.hint_of($$select public.resolve_pay_dispute(pg_temp.dis('d-att'),'kept','Synthetic answer')$$),'not-open','an answered question is closed');
-- E: no facts given, so the fix starts from E's own report (4 present, full rate), not 0 present.
select lives_ok($$insert into got values('r-e-miss',public.resolve_pay_dispute(pg_temp.dis('d-e-miss'),'corrected','Your report is confirmed'))$$,
 'E''s missing meeting fixed from E''s own report');
select is(pg_temp.hint_of($$select public.resolve_pay_dispute(pg_temp.dis('d-f-win'),'corrected','Synthetic answer','{"present":5}')$$),'mixed-group',
 'the paid meeting of a highest group cannot be re-priced alone');
select is(pg_temp.hint_of($$select public.resolve_pay_dispute(pg_temp.dis('d-f-lose'),'corrected','Synthetic answer','{"present":4}')$$),'mixed-group',
 'the covered meeting of a highest group cannot be paid alone');
select is(pg_temp.hint_of($$select public.resolve_pay_dispute(pg_temp.dis('d-norate'),'corrected','Synthetic answer','{"present":4}')$$),'no-rate',
 'a meeting with no confirmed tier cannot be priced (rates only from SalaryRevision)');
select lives_ok($$select public.resolve_pay_dispute(pg_temp.dis('d-norate'),'kept','This course has no confirmed rate yet')$$,'the no-rate question is kept with an answer');
-- K: 120 -> 90 minutes and TA -> lead: 466.67 -> 700, a raise of 233.33 with 30 minutes fewer.
select lives_ok($$insert into got values('r-k',public.resolve_pay_dispute(pg_temp.dis('d-k-hours'),'corrected','It ran 90 minutes and you led it','{"minutes":90,"ta":false}'))$$,
 'a fix that shortens a meeting but raises its pay is accepted');
reset role;
update public.sessions set status='cancelled',cancel_reason='Synthetic cancellation after the payslip' where id=pg_temp.k(31);
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.hint_of($$select public.resolve_pay_dispute(pg_temp.dis('d-rate2'),'corrected','Synthetic answer','{"present":4}')$$),'not-payable',
 'a meeting cancelled after the payslip cannot be re-priced');
reset role;
select ok((select b @> '{"status":"corrected","amount":100}' from got where label='r-att'),'attendance 2 -> 4: +100 (600 -> 700)');
select ok((select b @> '{"status":"corrected","amount":700}' from got where label='r-miss'),'the missing meeting is priced 700');
select ok((select detail @> jsonb_build_object('rate_id',pg_temp.k(20),'rate',600,'per_minutes',90,'minutes',90,'old_minutes',0,'new_minutes',90,
 'present',4,'old_amount',0,'new_amount',700) from public.pay_adjustments where dispute_id=pg_temp.dis('d-miss')),'the adjustment names the confirmed tier and the facts');
select ok((select b @> '{"status":"corrected","amount":800}' from got where label='r-e-miss'),
 'E''s missing meeting is priced from E''s report: (600 + 100 + 100 English) x 90/90 = 800, not refused as 0 present');
select ok((select detail @> '{"present":4,"english":true,"ta":false,"old_minutes":0,"new_minutes":90,"old_amount":0,"new_amount":800}'
 from public.pay_adjustments where dispute_id=pg_temp.dis('d-e-miss')),'E''s fix takes 4 present and English (not the false fallback) from E''s report');
select ok((select b @> '{"status":"corrected","amount":233.33}' from got where label='r-k'),'K''s fix pays 700 - 466.67 = 233.33');
select is((select net_amount from public.payslips where id=pg_temp.id('slip-a')),2400.00,'the issued payslip is never rewritten');
select is((select string_agg(kind||':'||status,',' order by kind,status) from public.pay_disputes where teacher_id=pg_temp.k(3)),
 'missing-meeting:corrected,missing-meeting:kept,wrong-attendance:corrected,wrong-hours:kept,wrong-rate:open,wrong-rate:withdrawn','dispute statuses');
select is((select count(*)::int from public.audit_log where org_id=pg_temp.k(1) and action like 'pay_dispute.%'),21,
 'every dispute step has an audit row (12 opened, 1 withdrawn, 1 reviewing, 4 corrected, 3 kept)');

select pg_temp.as_user(pg_temp.k(3));
select ok(public.payslip_for(null,'2026-09-05')->'disputes' @> '[{"kind":"wrong-attendance","status":"corrected","adjustment":100,"answer":"The register shows four pupils"}]',
 'A sees the answer and the amount on their payslip');
select is(pg_temp.hint_of($$select public.open_pay_dispute(pg_temp.id('slip-a'),'missing-meeting','Asking again',null,pg_temp.k(38))$$),'already-disputed',
 'a kept question stays: the same meeting cannot be asked again');
select is((select count(*)::int from public.pay_adjustments),2,'RLS: A sees their own two adjustments');
reset role;

-- The next payslip carries the fixes once.
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$insert into got values('run-sep16',public.issue_payslips('2026-09-20'))$$,'the admin issues 16-30 Sep');
reset role;
select ok((select b @> '{"issued":3,"total":2533.33}' from got where label='run-sep16'),'three payslips: A 700 + fixes 100 + 700, E fix 800, K fix 233.33');
select is((select concat_ws(',',minutes,meeting_count,routine_amount,camp_amount,adjustment_amount,net_amount) from public.payslips
 where period_start='2026-09-16' and teacher_id=pg_temp.k(3)),'180,1,700.00,0.00,800.00,1500.00',
 'fixes are their own bucket; hours count the meeting plus the 90 added minutes of the missing meeting');
select is((select concat_ws(',',minutes,meeting_count,routine_amount,camp_amount,adjustment_amount,net_amount) from public.payslips
 where period_start='2026-09-16' and teacher_id=pg_temp.k(7)),'90,0,0.00,0.00,800.00,800.00','E''s fix arrives on E''s next payslip');
select is((select concat_ws(',',minutes,meeting_count,routine_amount,camp_amount,adjustment_amount,net_amount) from public.payslips
 where period_start='2026-09-16' and teacher_id=pg_temp.k(28)),'-30,0,0.00,0.00,233.33,233.33',
 'K''s fix takes the 30 lost minutes off the hours while it adds 233.33');
select is((select array_agg(session_id order by date) from public.payslip_lines where line_kind='adjustment'),array[pg_temp.k(33),pg_temp.k(34),pg_temp.k(46),pg_temp.k(52)],
 'the four fixes appear as adjustment lines');
select is((select string_agg(concat_ws(':',ltrim(right(session_id::text,12),'0'),old_minutes,new_minutes,minutes,old_amount,new_amount,amount),',' order by date)
 from public.payslip_lines where line_kind='adjustment'),
 '33:0:90:90:0.00:700.00:700.00,34:90:90:0:600.00:700.00:100.00,46:0:90:90:0.00:800.00:800.00,52:120:90:-30:466.67:700.00:233.33',
 'each fix line shows old -> new minutes and amounts; fix minutes are new - old, so a shorter meeting takes 30 minutes off');
update public.payouts set amount=700 where org_id=pg_temp.k(1) and period_start='2026-10-01';
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$insert into got values('run-oct1',public.issue_payslips('2026-10-05'))$$,'with the payout put right, 1-15 Oct issues');
reset role;
select ok((select b @> '{"issued":1,"total":700}' from got where label='run-oct1'),'only B: fixes already paid are not carried again');

-- Bank file rows.
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$insert into got values('bank-sep1',public.payroll_bank_rows('2026-09-10'))$$,'the admin reads the bank rows');
reset role;
select pg_temp.as_user(pg_temp.k(3));
select is(pg_temp.hint_of($$select public.payroll_bank_rows('2026-09-10')$$),'no-access','a teacher cannot read the bank rows');
reset role;
select is((select array_agg(k order by k) from got,jsonb_object_keys(b->0) k where label='bank-sep1'),
 array['amount_thb','paid_meetings','payday','period_end','period_start','teacher','teacher_id'],'bank row keys = BANK_HEADERS');
select is((select array_agg(r->>'teacher' order by n) from got,jsonb_array_elements(b) with ordinality x(r,n) where label='bank-sep1'),
 array['Synthetic teacher A','Synthetic teacher B','Synthetic teacher D','Synthetic teacher F','Synthetic teacher K'],'one row per paid teacher, by name; a 0 payslip is left out');
select ok((select b->0 @> '{"amount_thb":2400,"paid_meetings":4,"payday":"2026-09-16","period_start":"2026-09-01","period_end":"2026-09-15"}' from got where label='bank-sep1'),
 'A''s bank row: 2400 for 4 meetings, paid on the 16th');

-- Table rules hold even for direct owner writes.
select throws_ok($$insert into public.payslips(org_id,period_start,period_end,payday,teacher_id,net_amount,issued_by)
 values(pg_temp.k(1),'2026-09-16','2026-09-30','2026-10-01',pg_temp.k(4),5,pg_temp.k(2))$$,'23514',null,'net must equal routine + camp + adjustments');
select throws_ok($$insert into public.pay_disputes(org_id,payslip_id,line_id,session_id,teacher_id,kind,note)
 values(pg_temp.k(1),pg_temp.id('slip-a'),pg_temp.id('line-30'),pg_temp.k(33),pg_temp.k(3),'missing-meeting','Synthetic')$$,'23514',null,
 'a missing meeting names a meeting, never a line');
select throws_ok($$insert into public.payslip_lines(org_id,payslip_id,line_kind,log_id,session_id,date,schedule_kind,bucket,minutes,pay_kind,amount)
 values(pg_temp.k(1),pg_temp.id('slip-a'),'meeting',pg_temp.k(137),pg_temp.k(37),'2026-10-20','weekly','routine',90,'regular',700)$$,'23514',null,
 'a meeting line must name its tier');
select throws_ok($$insert into public.payslip_lines(org_id,payslip_id,line_kind,log_id,session_id,date,schedule_kind,bucket,minutes,pay_kind,rate_id,rate,per_minutes,amount)
 values(pg_temp.k(1),pg_temp.id('slip-a'),'meeting',pg_temp.k(137),pg_temp.k(37),'2026-10-20','weekly','routine',-90,'regular',pg_temp.k(20),600,90,700)$$,'23514',null,
 'only a fix line may have minutes below 0, never a meeting line');

select * from finish();
rollback;

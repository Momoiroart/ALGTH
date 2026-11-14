-- Rule 41 fee records: entirely synthetic school, prices and codes, transaction rollback. Relief executes. Covers the 41
-- gate list: refusal while off, Owner-only grants, isolation, exact amounts and rounding, part and over payments,
-- repeats and concurrent duplicates, reversals, revisions, reconciliation, the slip amount match (yes, no, not checked),
-- slip removal keeping the receipt, withdrawal and the pupil purge. Every amount here is invented for the test.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(94);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('8e1b5300-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;
create temporary table ids(name text primary key, id uuid not null);
grant all on ids to authenticated, service_role;
create function pg_temp.id(p text) returns uuid language sql stable as $$ select id from ids where name=p $$;
-- One chain as the finance list shows it (call while signed in as a finance admin).
create function pg_temp.chain(p_round int, p_chain text) returns jsonb language sql as $$
 select x from jsonb_array_elements(public.list_fee_round(pg_temp.k(30),p_round)->'charges') x where x->>'chain_id'=pg_temp.id(p_chain)::text $$;

-- k(2) finance admin (record only), k(8) finance admin who may correct, k(3) teacher, k(4) parent of k(5), k(6) parent
-- of k(7), k(10) another school's finance admin, k(11) admin without a grant, k(13) frozen admin with a grant, k(14)
-- admin whose grant was revoked, k(12) roster pupil for the purge.
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic fee school'),(pg_temp.k(9),'Synthetic foreign fee school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','fee-'||n||'@example.test','{}','{}',now(),now() from unnest(array[2,3,4,5,6,7,8,10,11,12,13,14]) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic finance admin','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic teacher','active'),
 (pg_temp.k(4),pg_temp.k(1),'Synthetic parent A','active'),(pg_temp.k(5),pg_temp.k(1),'Synthetic pupil A','active'),
 (pg_temp.k(6),pg_temp.k(1),'Synthetic parent B','active'),(pg_temp.k(7),pg_temp.k(1),'Synthetic pupil B','active'),
 (pg_temp.k(8),pg_temp.k(1),'Synthetic correcting admin','active'),(pg_temp.k(10),pg_temp.k(9),'Synthetic foreign admin','active'),
 (pg_temp.k(11),pg_temp.k(1),'Synthetic plain admin','active'),(pg_temp.k(12),pg_temp.k(1),'Synthetic roster pupil','roster_only'),
 (pg_temp.k(13),pg_temp.k(1),'Synthetic frozen admin','frozen'),(pg_temp.k(14),pg_temp.k(1),'Synthetic revoked admin','active');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(4),pg_temp.k(1),'parent'),(pg_temp.k(5),pg_temp.k(1),'student'),(pg_temp.k(6),pg_temp.k(1),'parent'),(pg_temp.k(7),pg_temp.k(1),'student'),
 (pg_temp.k(8),pg_temp.k(1),'admin'),(pg_temp.k(10),pg_temp.k(9),'admin'),(pg_temp.k(11),pg_temp.k(1),'admin'),(pg_temp.k(12),pg_temp.k(1),'student'),
 (pg_temp.k(13),pg_temp.k(1),'admin'),(pg_temp.k(14),pg_temp.k(1),'admin');
insert into public.student_profiles(user_id,org_id,username) values(pg_temp.k(5),pg_temp.k(1),'synthetic.fee.a'),
 (pg_temp.k(7),pg_temp.k(1),'synthetic.fee.b'),(pg_temp.k(12),pg_temp.k(1),null);
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(pg_temp.k(1),pg_temp.k(4),pg_temp.k(5),now()),(pg_temp.k(1),pg_temp.k(6),pg_temp.k(7),now());
insert into public.operational_courses(id,org_id,name,kind) values(pg_temp.k(20),pg_temp.k(1),'Synthetic fee course','local');
insert into public.classes(id,org_id,name,teacher_id,status) values(pg_temp.k(30),pg_temp.k(1),'Synthetic fee class',pg_temp.k(3),'active');
insert into public.class_operational_courses(org_id,class_id,course_id) values(pg_temp.k(1),pg_temp.k(30),pg_temp.k(20));
insert into public.class_members(org_id,class_id,student_id) values(pg_temp.k(1),pg_temp.k(30),pg_temp.k(5)),(pg_temp.k(1),pg_temp.k(30),pg_temp.k(7));
-- Round 1 starts 7 Nov (two weekly meetings, an unlinked make-up and a catch-up: 2 booked); round 2 starts 5 Dec (1
-- booked); round 3 starts 9 Jan (three weekly meetings, one cancelled, and a replacement booked after the cancellation
-- on 30 Jan: 3 counted once the replacement is linked; O47); round 4 is one private meeting (charged per meeting); round
-- 5 has 4 weekly meetings and no 4-meeting package.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number) values
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2026-11-07 03:00Z','2026-11-07 04:30Z','weekly',1),
 (pg_temp.k(41),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2026-11-14 03:00Z','2026-11-14 04:30Z','weekly',1),
 (pg_temp.k(49),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2026-11-10 03:00Z','2026-11-10 04:00Z','makeup',1),
 (pg_temp.k(44),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2026-11-11 03:00Z','2026-11-11 04:00Z','catchup',1),
 (pg_temp.k(42),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2027-02-03 03:00Z','2027-02-03 04:00Z','private',4),
 (pg_temp.k(55),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2027-02-06 03:00Z','2027-02-06 04:30Z','weekly',5),
 (pg_temp.k(56),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2027-02-13 03:00Z','2027-02-13 04:30Z','weekly',5),
 (pg_temp.k(57),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2027-02-20 03:00Z','2027-02-20 04:30Z','weekly',5),
 (pg_temp.k(58),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2027-02-27 03:00Z','2027-02-27 04:30Z','weekly',5),
 (pg_temp.k(43),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2026-12-05 03:00Z','2026-12-05 04:30Z','weekly',2),
 (pg_temp.k(45),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2027-01-09 03:00Z','2027-01-09 04:30Z','weekly',3),
 (pg_temp.k(46),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2027-01-16 03:00Z','2027-01-16 04:30Z','weekly',3),
 (pg_temp.k(47),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2027-01-23 03:00Z','2027-01-23 04:30Z','weekly',3);
update public.sessions set status='cancelled' where id=pg_temp.k(46);
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,kind,round_number) values
 (pg_temp.k(48),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2027-01-30 03:00Z','2027-01-30 04:30Z','weekly',3);

-- Owner SQL (41i): codes, notice version, price lines (packages of 2 and 1 meetings, a newer 1-meeting package from
-- 1 Dec, and a 3-meeting package), discounts and the grants.
insert into fee_private.notice_versions(org_id,version) values(pg_temp.k(1),'v1');
insert into fee_private.codes(org_id,kind,code) values(pg_temp.k(1),'method','transfer'),(pg_temp.k(1),'reversal','entered_wrong'),
 (pg_temp.k(1),'differs','bank_mismatch');
insert into fee_private.prices(id,org_id,course_id,unit,meetings,amount,valid_from) values
 (pg_temp.k(60),pg_temp.k(1),pg_temp.k(20),'round',2,1234.50,'2026-01-01'),(pg_temp.k(61),pg_temp.k(1),pg_temp.k(20),'round',1,2000.00,'2026-12-01'),
 (pg_temp.k(63),pg_temp.k(1),pg_temp.k(20),'round',1,1500.00,'2026-01-01'),(pg_temp.k(64),pg_temp.k(1),pg_temp.k(20),'round',3,3000.00,'2026-01-01'),
 (pg_temp.k(62),pg_temp.k(1),pg_temp.k(20),'meeting',null,500.00,'2026-01-01');
insert into fee_private.discounts(id,org_id,code,kind,value,valid_from) values
 (pg_temp.k(70),pg_temp.k(1),'PCT75','percent',7.5,'2026-01-01'),(pg_temp.k(71),pg_temp.k(1),'FIX100','fixed',100,'2026-01-01'),
 (pg_temp.k(72),pg_temp.k(1),'BIG','fixed',5000,'2026-01-01');
insert into fee_private.finance_admins(org_id,admin_id,can_correct,revoked_at) values(pg_temp.k(1),pg_temp.k(2),false,null),
 (pg_temp.k(1),pg_temp.k(8),true,null),(pg_temp.k(9),pg_temp.k(10),true,null),(pg_temp.k(1),pg_temp.k(13),true,null),
 (pg_temp.k(1),pg_temp.k(14),true,now());

-- Grants and shape (41e, 41h).
select ok(not has_schema_privilege('authenticated','fee_private','usage'),'signed-in users cannot reach the fee schema');
select ok(not has_schema_privilege('service_role','fee_private','usage'),'nor can the service role');
select ok(not has_schema_privilege('anon','fee_private','usage'),'nor anon');
select ok(not has_function_privilege('anon','public.raise_fee_charge(uuid,uuid,integer,uuid,text,uuid)','execute'),'anon cannot call a fee function');
select ok(has_function_privilege('authenticated','public.raise_fee_charge(uuid,uuid,integer,uuid,text,uuid)','execute'),'signed-in users call it (it checks the grant)');
select is((select count(*)::int from pg_constraint c where c.connamespace='fee_private'::regnamespace and c.contype='f'
  and (c.confdeltype='c' or c.confrelid in ('public.profiles'::regclass,'public.student_profiles'::regclass,'auth.users'::regclass))),0,
 'no fee foreign key cascades or points at a person');
select is((select string_agg(conname,',') from pg_constraint c where c.connamespace='fee_private'::regnamespace and c.contype='f' and c.confdeltype<>'a'),
 'receipts_slip_id_fkey','the only foreign key with a delete action is the receipt''s slip link');

-- Switch off: everything refuses; the access probe says no.
select pg_temp.as_user(pg_temp.k(2));
select throws_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),1,null,null,pg_temp.k(99))$$,'55000',null,'off: a charge is refused');
select throws_ok($$select public.list_open_fee_charges()$$,'55000',null,'off: the list is refused');
select is(public.my_fee_access(),'{"finance": false, "can_correct": false}'::jsonb,'off: no access shown');
reset role;
insert into fee_private.settings(org_id,enabled) values(pg_temp.k(1),true),(pg_temp.k(9),true);

-- Rights (41e): only an active admin with a live grant; corrections need can_correct.
select pg_temp.as_user(pg_temp.k(2));
select is(public.my_fee_access(),'{"finance": true, "can_correct": false}'::jsonb,'on: the finance admin may record');
select throws_ok($$select public.revise_fee_charge(gen_random_uuid(),'void',null,gen_random_uuid())$$,'42501',null,'without can_correct a revision is refused');
select pg_temp.as_user(pg_temp.k(8));
select is(public.my_fee_access(),'{"finance": true, "can_correct": true}'::jsonb,'the correcting admin may correct');
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.list_open_fee_charges()$$,'42501',null,'a teacher is refused');
select pg_temp.as_user(pg_temp.k(4));
select throws_ok($$select public.list_open_fee_charges()$$,'42501',null,'a parent is refused');
select pg_temp.as_user(pg_temp.k(11));
select throws_ok($$select public.list_open_fee_charges()$$,'42501',null,'an admin without a grant is refused');
select pg_temp.as_user(pg_temp.k(13));
select throws_ok($$select public.list_open_fee_charges()$$,'42501',null,'a frozen admin with a grant is refused');
select pg_temp.as_user(pg_temp.k(14));
select throws_ok($$select public.list_open_fee_charges()$$,'42501',null,'a revoked grant is refused');

-- Choices (41d).
select pg_temp.as_user(pg_temp.k(2));
select is(public.record_fee_choice(pg_temp.k(5),pg_temp.k(4),true,'v1')->>'repeat','false','a linked guardian''s yes is recorded');
select is(public.record_fee_choice(pg_temp.k(5),pg_temp.k(4),true,'v1')->>'repeat','true','the same choice again is a repeat');
select throws_ok($$select public.record_fee_choice(pg_temp.k(5),pg_temp.k(4),false,'v1')$$,'40001',null,'a different current choice is a conflict');
select throws_ok($$select public.record_fee_choice(pg_temp.k(7),pg_temp.k(4),true,'v1')$$,'22023',null,'an unlinked guardian is refused');
select throws_ok($$select public.record_fee_choice(pg_temp.k(7),pg_temp.k(6),true,'v9')$$,'22023',null,'an unapproved notice version is refused');
select lives_ok($$select public.record_fee_choice(pg_temp.k(7),pg_temp.k(6),false,'v1')$$,'a guardian''s no is recorded');

-- Charges (41b): amounts worked out on the server, one current charge per round or session.
select throws_ok($$select public.raise_fee_charge(pg_temp.k(7),pg_temp.k(30),1,null,null,pg_temp.k(99))$$,'55000',null,'no charge for a pupil whose guardian said no');
select is(public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),1,null,'PCT75',pg_temp.k(100))->>'repeat','false','a round charge with a percent code');
select is(public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),1,null,'PCT75',pg_temp.k(100))->>'repeat','true','the same operation again is a repeat');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),1,null,null,pg_temp.k(98))$$,'40001',null,'a second current charge for the round is a conflict');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),1,pg_temp.k(42),null,pg_temp.k(98))$$,'22023',null,'a round and a session together are refused');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),2,null,'NOPE',pg_temp.k(98))$$,'22023',null,'an unknown discount code is refused');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),2,null,'BIG',pg_temp.k(98))$$,'22023',null,'a discount above the price is refused');
select lives_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),null,pg_temp.k(42),'FIX100',pg_temp.k(101))$$,'a private meeting charge with a fixed code');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),null,pg_temp.k(49),null,pg_temp.k(98))$$,'55000','Separate make-up charge on hold',
 'an unlinked make-up is not charged on its own (O47 card 3)');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),null,pg_temp.k(41),null,pg_temp.k(98))$$,'P0002',null,'a weekly meeting takes no meeting charge');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),null,pg_temp.k(44),null,pg_temp.k(98))$$,'P0002',null,'a catch-up takes no meeting charge (open question to the Owner)');
select lives_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),2,null,null,pg_temp.k(102))$$,'a round 2 charge without a code');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),3,null,null,pg_temp.k(103))$$,'55000','Replacement pending','round 3 has a cancelled lesson with no replacement linked: refused (O47)');
select lives_ok($$select public.link_replacement(pg_temp.k(46),pg_temp.k(48),pg_temp.k(104))$$,'the 30 Jan meeting is linked as the cancelled lesson''s replacement');
select lives_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),3,null,null,pg_temp.k(103))$$,'then the round 3 charge is raised');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),5,null,null,pg_temp.k(105))$$,'22023','No price',
 'round 5 has 4 meetings and no 4-meeting package: refused, never guessed');
select pg_temp.as_user(pg_temp.k(8));
select throws_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),1,null,'PCT75',pg_temp.k(100))$$,'40001',null,'another admin reusing an operation ID is a conflict');
reset role;
insert into ids select 'A',chain_id from fee_private.charges where operation_id=pg_temp.k(100);
insert into ids select 'S',chain_id from fee_private.charges where operation_id=pg_temp.k(101);
insert into ids select 'R2',chain_id from fee_private.charges where operation_id=pg_temp.k(102);
select is((select amount::text from fee_private.charges where operation_id=pg_temp.k(100)),'1141.91','1234.50 less 7.5% rounds half up once: 1141.91');
select is((select amount::text from fee_private.charges where operation_id=pg_temp.k(101)),'400.00','a meeting price less a fixed code (the private meeting)');
select is((select amount::text from fee_private.charges where operation_id=pg_temp.k(102)),'2000.00','the newest line for the round''s size in force on its first date is used');
select is((select price_id from fee_private.charges where operation_id=pg_temp.k(100)),pg_temp.k(60),'round 1 takes the 2-meeting package: an unlinked make-up and a catch-up do not count');
select is((select price_id from fee_private.charges where operation_id=pg_temp.k(103)),pg_temp.k(64),'round 3 takes the 3-meeting package: the cancelled lesson does not count, its replacement counts once');
select throws_ok($$insert into fee_private.prices(org_id,course_id,unit,amount,valid_from) values(pg_temp.k(1),pg_temp.k(20),'round',100,'2027-01-01')$$,'23514',null,'a round line needs its number of meetings');
select is((select count(*)::int from fee_private.charges where student_id=pg_temp.k(5)),4,'refused and repeated calls made no rows (rounds 1, 2, 3 and the private meeting)');

-- Receipts (41b/41f): part, full and over payment; repeats count once.
select pg_temp.as_user(pg_temp.k(2));
insert into ids select 'r1',(public.record_fee_receipt(pg_temp.id('A'),500.00,'2026-10-01','transfer',null,pg_temp.k(110))->>'id')::uuid;
select is(public.record_fee_receipt(pg_temp.id('A'),500.00,'2026-10-01','transfer',null,pg_temp.k(110))->>'repeat','true','a repeated receipt operation is a repeat');
select is(pg_temp.chain(1,'A')->>'received','500.00','and counts once');
select is(pg_temp.chain(1,'A')->>'state','part_paid','part paid');
select lives_ok($$select public.record_fee_receipt(pg_temp.id('A'),641.91,'2026-10-02','transfer',null,pg_temp.k(111))$$,'the rest is received');
select is(pg_temp.chain(1,'A')->>'state','paid','paid');
select throws_ok($$select public.record_fee_receipt(pg_temp.id('A'),10,'2026-10-02','cash',null,pg_temp.k(97))$$,'22023',null,'a method that is not an Owner code is refused');
select throws_ok($$select public.record_fee_receipt(pg_temp.id('A'),10,'2099-01-01','transfer',null,pg_temp.k(97))$$,'22023',null,'a future date is refused');
select throws_ok($$select public.record_fee_receipt(pg_temp.id('A'),10.005,'2026-10-02','transfer',null,pg_temp.k(97))$$,'22023',null,'an amount below the satang is refused');
insert into ids select 'r3',(public.record_fee_receipt(pg_temp.id('A'),100.00,'2026-10-03','transfer',null,pg_temp.k(112))->>'id')::uuid;
select is(pg_temp.chain(1,'A')->>'state','over_paid','over paid');

-- Reversals (41f): only with can_correct, once per receipt, never of a reversal.
select throws_ok($$select public.reverse_fee_receipt(pg_temp.id('r3'),'entered_wrong',pg_temp.k(120))$$,'42501',null,'a recording admin cannot reverse');
select pg_temp.as_user(pg_temp.k(8));
insert into ids select 'rv',(public.reverse_fee_receipt(pg_temp.id('r3'),'entered_wrong',pg_temp.k(120))->>'id')::uuid;
select is(pg_temp.chain(1,'A')->>'state','paid','the reversal takes the over payment off');
select throws_ok($$select public.reverse_fee_receipt(pg_temp.id('r3'),'entered_wrong',pg_temp.k(96))$$,'40001',null,'a receipt is reversed at most once');
select throws_ok($$select public.reverse_fee_receipt(pg_temp.id('rv'),'entered_wrong',pg_temp.k(96))$$,'22023',null,'a reversal is never reversed');
select throws_ok($$select public.reverse_fee_receipt(pg_temp.id('r1'),'oops',pg_temp.k(96))$$,'22023',null,'the reason is an Owner code');

-- Revisions (41f): a new row each time, receipts stay with the chain.
select lives_ok($$select public.revise_fee_charge(pg_temp.id('A'),'open',null,pg_temp.k(130))$$,'the code is taken off by a revision');
select is(array[pg_temp.chain(1,'A')->>'revision',pg_temp.chain(1,'A')->>'amount',pg_temp.chain(1,'A')->>'received',pg_temp.chain(1,'A')->>'due',pg_temp.chain(1,'A')->>'state'],
 array['2','1234.50','1141.91','92.59','part_paid'],'the revision keeps the receipts and the price line');
select throws_ok($$select public.revise_fee_charge(pg_temp.id('A'),'open',null,pg_temp.k(95))$$,'22023',null,'a revision that changes nothing is refused');
select lives_ok($$select public.revise_fee_charge(pg_temp.id('A'),'void',null,pg_temp.k(131))$$,'the charge is voided');
select is(pg_temp.chain(1,'A')->>'state','void','void');
select throws_ok($$select public.record_fee_receipt(pg_temp.id('A'),1,'2026-10-02','transfer',null,pg_temp.k(95))$$,'55000',null,'no receipt on a void charge');

-- Reconciliation (41b).
select lives_ok($$select public.reconcile_fee_receipt(pg_temp.id('r1'),'matched',null)$$,'a receipt is marked matched');
select throws_ok($$select public.reconcile_fee_receipt(pg_temp.id('r1'),'differs',null)$$,'22023',null,'differs needs a reason code');
select lives_ok($$select public.reconcile_fee_receipt(pg_temp.id('r1'),'differs','bank_mismatch')$$,'a newer check replaces it');
reset role;
select is((select array[count(*),count(*) filter (where is_current)]::int[] from fee_private.charges where chain_id=pg_temp.id('A')),array[3,1],'three revisions, one current');
select is((select check_result||'/'||check_reason from fee_private.receipts where id=pg_temp.id('r1')),'differs/bank_mismatch','the check fields are stored');

-- Slip amount match (39i, 41e): set by the database whatever the edge sends.
insert into slip_private.settings(org_id,enabled,qr_check) values(pg_temp.k(1),true,true);
set local role service_role;
insert into ids select 's1',(public.prepare_payment_slip(pg_temp.k(4),pg_temp.k(43),pg_temp.k(5),'image/png',1000)->>'id')::uuid;
insert into ids select 's2',(public.prepare_payment_slip(pg_temp.k(4),pg_temp.k(42),pg_temp.k(5),'image/png',1000)->>'id')::uuid;
insert into ids select 's3',(public.prepare_payment_slip(pg_temp.k(6),pg_temp.k(40),pg_temp.k(7),'image/png',1000)->>'id')::uuid;
select public.finish_payment_slip_upload(pg_temp.k(4),pg_temp.id('s1'),'image/png',1000);
select public.finish_payment_slip_upload(pg_temp.k(4),pg_temp.id('s2'),'image/png',1000);
select public.finish_payment_slip_upload(pg_temp.k(6),pg_temp.id('s3'),'image/png',1000);
select public.record_payment_slip_qr_check(pg_temp.k(4),pg_temp.id('s1'),false,'valid',null,2000,'2026-10-20 03:10Z',false,true,null);
select public.record_payment_slip_qr_check(pg_temp.k(4),pg_temp.id('s2'),false,'valid',null,999,'2026-10-20 03:10Z',null,true,null);
select public.record_payment_slip_qr_check(pg_temp.k(6),pg_temp.id('s3'),false,'valid',null,1141.91,'2026-10-20 03:10Z',null,true,null);
reset role;
select is((select amount_match from slip_private.slip_checks where slip_id=pg_temp.id('s1')),true,'the round 2 due matches (the edge''s false is overridden)');
select is((select amount_match from slip_private.slip_checks where slip_id=pg_temp.id('s2')),false,'the private meeting''s own charge is checked and differs');
select is((select amount_match from slip_private.slip_checks where slip_id=pg_temp.id('s3')),null::boolean,'the guardian said no: not checked');
update fee_private.settings set enabled=false where org_id=pg_temp.k(1);
set local role service_role;
select public.record_payment_slip_qr_check(pg_temp.k(2),pg_temp.id('s1'),true,'valid',null,2000,'2026-10-20 03:10Z',null,true,null);
reset role;
select is((select amount_match from slip_private.slip_checks where slip_id=pg_temp.id('s1')),null::boolean,'fees off: not checked');
update fee_private.settings set enabled=true where org_id=pg_temp.k(1);

-- A receipt from an accepted slip takes the check's amount and Bangkok date; one receipt per slip; removal keeps it.
select pg_temp.as_user(pg_temp.k(2));
select public.review_payment_slip(pg_temp.id('s1'),'accepted');
select lives_ok($$select public.record_fee_receipt(pg_temp.id('R2'),null,null,'transfer',pg_temp.id('s1'),pg_temp.k(140))$$,'a receipt from the accepted slip');
select is(pg_temp.chain(2,'R2')->>'state','paid','the slip pays the round');
select throws_ok($$select public.record_fee_receipt(pg_temp.id('R2'),null,null,'transfer',pg_temp.id('s1'),pg_temp.k(94))$$,'40001',null,'a slip is used once');
select throws_ok($$select public.record_fee_receipt(pg_temp.id('S'),null,null,'transfer',pg_temp.id('s2'),pg_temp.k(94))$$,'22023',null,'a slip not yet accepted is refused');
reset role;
select is((select amount::text||' '||received_on from fee_private.receipts where operation_id=pg_temp.k(140)),'2000.00 2026-10-20','the check''s amount and date');
set local role service_role;
select public.remove_payment_slip_record(pg_temp.k(2),pg_temp.id('s1'));
reset role;
select is((select coalesce(slip_id::text,'none') from fee_private.receipts where operation_id=pg_temp.k(140)),'none','removing the slip keeps the receipt and clears its link');

-- Isolation: another school's finance admin sees and touches nothing here.
select pg_temp.as_user(pg_temp.k(10));
select is(public.list_open_fee_charges(),'[]'::jsonb,'another school''s list is empty');
select throws_ok($$select public.record_fee_receipt(pg_temp.id('S'),1,'2026-10-02','transfer',null,pg_temp.k(93))$$,'P0002',null,'another school''s charge is not found');

-- Withdrawal (41d/41h): the pupil's receipts and charges go, the choice record stays.
select pg_temp.as_user(pg_temp.k(2));
select is(public.withdraw_fee_choice(pg_temp.k(5))->'deleted','{"fee_charges": 6, "fee_receipts": 5}'::jsonb,'withdrawal removes every charge row and receipt');
select throws_ok($$select public.raise_fee_charge(pg_temp.k(5),pg_temp.k(30),1,null,null,pg_temp.k(92))$$,'55000',null,'no charge after withdrawal');
select throws_ok($$select public.withdraw_fee_choice(pg_temp.k(5))$$,'P0002',null,'nothing left to withdraw');
reset role;
select is((select array[(select count(*) from fee_private.charges where student_id=pg_temp.k(5)),(select count(*) from fee_private.receipts where student_id=pg_temp.k(5)),
  (select count(*) from fee_private.choices where student_id=pg_temp.k(5) and withdrawn_at is not null)]::int[]),array[0,0,1],'only the marked choice remains');

-- Audit (41g): IDs, actions, field names and counts; never an amount, a date, a method or a code.
select is((select array_agg(distinct action order by action) from public.audit_log where org_id in (pg_temp.k(1),pg_temp.k(9)) and action like 'fee.%'),
 array['fee.charge_raised','fee.charge_revised','fee.charges_listed','fee.choice_recorded','fee.choice_withdrawn','fee.receipt_checked',
  'fee.receipt_recorded','fee.receipt_reversed','fee.round_listed'],'every fee action is audited');
-- Scoped to this file's orgs: rows other files or live runs left in a shared database must not decide these two checks.
select ok(not exists(select 1 from public.audit_log where org_id in (pg_temp.k(1),pg_temp.k(9)) and action like 'fee.%' and (detail::text ~ '(1141|1234|2000\.|400\.00|500\.00|2026-|transfer|entered_wrong|bank_mismatch|PCT75|FIX100|Synthetic)'
  or detail ? 'amount' or detail ? 'received_on' or detail ? 'method')),'audit rows carry no amount, date, method, code or name');
select is((select count(*)::int from public.audit_log where org_id in (pg_temp.k(1),pg_temp.k(9)) and action like 'fee.%' and detail::text ~ 'repeat'),0,'repeats write no audit row of their own');

-- Purge (41h): the pupil's fee rows go first, in the same audited step.
insert into fee_private.choices(org_id,student_id,guardian_id,choice,notice_version,recorded_by) values(pg_temp.k(1),pg_temp.k(12),pg_temp.k(4),true,'v1',pg_temp.k(2));
insert into fee_private.charges(id,org_id,chain_id,student_id,class_id,round_number,price_id,amount,status,revision,operation_id,recorded_by)
 values(pg_temp.k(150),pg_temp.k(1),pg_temp.k(150),pg_temp.k(12),pg_temp.k(30),1,pg_temp.k(60),1,'open',1,pg_temp.k(151),pg_temp.k(2));
insert into fee_private.receipts(id,org_id,charge_id,student_id,amount,received_on,method,operation_id,recorded_by)
 values(pg_temp.k(152),pg_temp.k(1),pg_temp.k(150),pg_temp.k(12),1,'2026-10-01','transfer',pg_temp.k(153),pg_temp.k(2));
set local role service_role;
select is((select jsonb_build_object('r',d->'fee_receipts','c',d->'fee_charges','h',d->'fee_choices') from
  (select public.purge_roster_pupil(pg_temp.k(2),pg_temp.k(12),'request','DR-2026-901')->'deleted' d) x),
 '{"r": 1, "c": 1, "h": 1}'::jsonb,'the purge removes the pupil''s receipt, charge and choice');
reset role;
select is((select count(*)::int from fee_private.choices where student_id=pg_temp.k(12))+(select count(*)::int from fee_private.charges where student_id=pg_temp.k(12)),0,
 'no fee row of the purged pupil remains');

select * from finish();
rollback;

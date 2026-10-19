-- Rule 39i slip QR check: entirely synthetic school, transaction rollback. Relief executes. No file, QR or processor is
-- involved: the edge function decodes and calls EasySlip; these tests cover the switch, the rights, the stored fields,
-- reused-slip linking, the admin list and the audit.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(50);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('8e1b5200-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;
create function pg_temp.h(c text) returns text language sql immutable as $$ select repeat(c,64) $$;

-- k(2) admin, k(3) teacher (teaches the class; staff can never be parents), k(4) parent of k(5), k(6) parent of k(7),
-- k(10) another school's admin. One session only, so the teacher has no overlapping sessions.
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic QR school'),(pg_temp.k(9),'Synthetic foreign QR school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','slipqr-'||n||'@example.test','{}','{}',now(),now() from unnest(array[2,3,4,5,6,7,10]) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic admin','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic teacher','active'),
 (pg_temp.k(4),pg_temp.k(1),'Synthetic parent A','active'),(pg_temp.k(5),pg_temp.k(1),'Synthetic pupil A','active'),
 (pg_temp.k(6),pg_temp.k(1),'Synthetic parent B','active'),(pg_temp.k(7),pg_temp.k(1),'Synthetic pupil B','active'),
 (pg_temp.k(10),pg_temp.k(9),'Synthetic foreign admin','active');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'admin'),(pg_temp.k(3),pg_temp.k(1),'teacher'),
 (pg_temp.k(4),pg_temp.k(1),'parent'),(pg_temp.k(5),pg_temp.k(1),'student'),(pg_temp.k(6),pg_temp.k(1),'parent'),(pg_temp.k(7),pg_temp.k(1),'student'),
 (pg_temp.k(10),pg_temp.k(9),'admin');
insert into public.student_profiles(user_id,org_id,username) values(pg_temp.k(5),pg_temp.k(1),'synthetic.slipqr.a'),(pg_temp.k(7),pg_temp.k(1),'synthetic.slipqr.b');
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(pg_temp.k(1),pg_temp.k(4),pg_temp.k(5),now()),(pg_temp.k(1),pg_temp.k(6),pg_temp.k(7),now());
insert into public.classes(id,org_id,name,teacher_id,status) values(pg_temp.k(30),pg_temp.k(1),'Synthetic QR class',pg_temp.k(3),'active');
insert into public.class_members(org_id,class_id,student_id) values(pg_temp.k(1),pg_temp.k(30),pg_temp.k(5)),(pg_temp.k(1),pg_temp.k(30),pg_temp.k(7));
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 (pg_temp.k(40),pg_temp.k(1),pg_temp.k(30),pg_temp.k(3),'2026-11-07 03:00Z','2026-11-07 04:30Z');
create temporary table slip_ids(name text primary key, id uuid not null);
grant all on slip_ids to authenticated, service_role;

-- Two submitted slips (a: parent A, png; b: parent B, jpeg) and a pdf one (p), with only the slips switch on.
insert into slip_private.settings(org_id,enabled) values(pg_temp.k(1),true);
set local role service_role;
insert into slip_ids select 'a', (public.prepare_payment_slip(pg_temp.k(4),pg_temp.k(40),pg_temp.k(5),'image/png',1000)->>'id')::uuid;
insert into slip_ids select 'b', (public.prepare_payment_slip(pg_temp.k(6),pg_temp.k(40),pg_temp.k(7),'image/jpeg',2000)->>'id')::uuid;
insert into slip_ids select 'p', (public.prepare_payment_slip(pg_temp.k(4),pg_temp.k(40),pg_temp.k(5),'application/pdf',3000)->>'id')::uuid;
select public.finish_payment_slip_upload(pg_temp.k(4),(select id from slip_ids where name='a'),'image/png',1000);
select public.finish_payment_slip_upload(pg_temp.k(6),(select id from slip_ids where name='b'),'image/jpeg',2000);
select public.finish_payment_slip_upload(pg_temp.k(4),(select id from slip_ids where name='p'),'application/pdf',3000);
reset role;

-- Grants.
select ok(not has_table_privilege('authenticated','slip_private.slip_checks','select'),'signed-in users cannot read checks');
select ok(not has_table_privilege('service_role','slip_private.slip_checks','select'),'the service role cannot read checks directly');
select ok(has_function_privilege('service_role','public.payment_slip_qr_start(uuid,uuid,boolean)','execute'),'the edge starts a check');
select ok(not has_function_privilege('authenticated','public.payment_slip_qr_start(uuid,uuid,boolean)','execute'),'signed-in users cannot start one directly');
select ok(has_function_privilege('service_role','public.record_payment_slip_qr_check(uuid,uuid,boolean,text,text,numeric,timestamptz,boolean,boolean,text)','execute'),'the edge records a check');
select ok(not has_function_privilege('authenticated','public.record_payment_slip_qr_check(uuid,uuid,boolean,text,text,numeric,timestamptz,boolean,boolean,text)','execute'),'signed-in users cannot record one');
select ok(not has_function_privilege('anon','public.payment_slip_qr_enabled()','execute'),'anon cannot read the switch');

-- The QR switch is its own: off by default while slips are on, and slips off stops it even when it is on.
select is((select qr_check from slip_private.settings where org_id=pg_temp.k(1)),false,'the QR check is off by default');
select pg_temp.as_user(pg_temp.k(2));
select is(public.payment_slip_qr_enabled(),false,'the admin reads it off');
reset role;
set local role service_role;
select throws_ok($$select public.payment_slip_qr_start(pg_temp.k(4),(select id from slip_ids where name='a'),false)$$,'55000',null,'QR switch off: no check starts');
select throws_ok($$select public.record_payment_slip_qr_check(pg_temp.k(4),(select id from slip_ids where name='a'),false,'not_checked','pdf',null,null,null,null,null)$$,'55000',null,'QR switch off: nothing is recorded');
reset role;
update slip_private.settings set enabled=false,qr_check=true where org_id=pg_temp.k(1);
set local role service_role;
select throws_ok($$select public.payment_slip_qr_start(pg_temp.k(4),(select id from slip_ids where name='a'),false)$$,'55000',null,'slips switch off: no check starts even with the QR switch on');
reset role;
update slip_private.settings set enabled=true where org_id=pg_temp.k(1);
select pg_temp.as_user(pg_temp.k(2));
select is(public.payment_slip_qr_enabled(),true,'both on: the admin reads it on');
select pg_temp.as_user(pg_temp.k(3));
select is(public.payment_slip_qr_enabled(),false,'a teacher never reads it on');
reset role;

-- Rights to start.
set local role service_role;
select is(public.payment_slip_qr_start(pg_temp.k(4),(select id from slip_ids where name='a'),false)->>'mime','image/png','the uploader starts the first check');
select throws_ok($$select public.payment_slip_qr_start(pg_temp.k(6),(select id from slip_ids where name='a'),false)$$,'42501',null,'another parent cannot');
select throws_ok($$select public.payment_slip_qr_start(pg_temp.k(3),(select id from slip_ids where name='a'),true)$$,'42501',null,'the class teacher cannot check again');
select throws_ok($$select public.payment_slip_qr_start(pg_temp.k(4),(select id from slip_ids where name='a'),true)$$,'42501',null,'a parent cannot check again');
select throws_ok($$select public.payment_slip_qr_start(pg_temp.k(10),(select id from slip_ids where name='a'),true)$$,'42501',null,'another school''s admin cannot check again');
select matches(public.payment_slip_qr_start(pg_temp.k(2),(select id from slip_ids where name='a'),true)->>'path','^8e1b5200-0000-4000-8000-000000000001/[0-9a-f-]{36}\.png$','the admin checks again and gets the stored path');
select throws_ok($$select public.payment_slip_qr_start(pg_temp.k(2),gen_random_uuid(),true)$$,'P0002',null,'a missing slip is not found');

-- Recording, and reuse by keyed hash.
select is(public.record_payment_slip_qr_check(pg_temp.k(4),(select id from slip_ids where name='a'),false,'valid',null,1500.004,'2026-11-07 03:15Z',null,true,pg_temp.h('a'))->>'reused_of',null,'a new hash is not a reuse');
select is(public.record_payment_slip_qr_check(pg_temp.k(6),(select id from slip_ids where name='b'),false,'valid',null,1500,'2026-11-07 03:15Z',null,true,pg_temp.h('a'))->>'reused_of',
 (select id::text from slip_ids where name='a'),'the same hash on another slip links the earlier slip');
select is(public.record_payment_slip_qr_check(pg_temp.k(2),(select id from slip_ids where name='a'),true,'valid',null,1500,'2026-11-07 03:15Z',null,true,pg_temp.h('a'))->>'reused_of',null,'checking the first slip again is not a reuse of itself');
select lives_ok($$select public.record_payment_slip_qr_check(pg_temp.k(2),(select id from slip_ids where name='b'),true,'not_checked','unreadable',null,null,null,null,null)$$,'a check that read no QR is recorded');
select lives_ok($$select public.record_payment_slip_qr_check(pg_temp.k(4),(select id from slip_ids where name='p'),false,'not_checked','pdf',null,null,null,null,null)$$,'a pdf is recorded as not checked');
select throws_ok($$select public.record_payment_slip_qr_check(pg_temp.k(2),(select id from slip_ids where name='b'),true,'not_checked','vendor_down',10,null,null,null,null)$$,'22023',null,'only a valid check keeps an amount');
select throws_ok($$select public.record_payment_slip_qr_check(pg_temp.k(2),(select id from slip_ids where name='b'),true,'valid',null,10,null,null,null,'SYNTHREF0001')$$,'22023',null,'a raw reference is never accepted as the hash');
select throws_ok($$select public.record_payment_slip_qr_check(pg_temp.k(2),(select id from slip_ids where name='b'),true,'accepted',null,null,null,null,null,null)$$,'22023',null,'the verdict set is fixed');
select throws_ok($$select public.record_payment_slip_qr_check(pg_temp.k(2),(select id from slip_ids where name='b'),true,'not_checked','Vendor said: x',null,null,null,null,null)$$,'22023',null,'the reason is a code, never text');
select throws_ok($$select public.record_payment_slip_qr_check(pg_temp.k(3),(select id from slip_ids where name='b'),true,'not_checked','pdf',null,null,null,null,null)$$,'42501',null,'a teacher cannot record');
reset role;
select is((select array[verdict,amount::text,qr_hash] from slip_private.slip_checks where slip_id=(select id from slip_ids where name='a')),
 array['valid','1500.00',pg_temp.h('a')],'the first slip keeps verdict, amount (to the satang) and hash');
select is((select array[verdict,reason,coalesce(qr_hash,'none'),reused_of::text] from slip_private.slip_checks where slip_id=(select id from slip_ids where name='b')),
 array['not_checked','unreadable','none',(select id::text from slip_ids where name='a')],'the reused slip keeps no hash and its link survives a later unreadable check');
select is((select array_agg(distinct status) from slip_private.slips where org_id=pg_temp.k(1)),array['submitted'],'checks never review a slip');

-- Lists: the admin sees the check, never the hash; the parent's own list shows none of it.
select pg_temp.as_user(pg_temp.k(2));
select is((select x->'check'->>'reused_of' from jsonb_array_elements(public.list_payment_slips(pg_temp.k(40),null)) x where x->>'id'=(select id::text from slip_ids where name='b')),
 (select id::text from slip_ids where name='a'),'the admin list links the reused slip to the earlier one');
select is((select x->'check'->>'amount' from jsonb_array_elements(public.list_payment_slips(pg_temp.k(40),null)) x where x->>'id'=(select id::text from slip_ids where name='a')),'1500.00','the admin list shows the amount');
select ok(public.list_payment_slips(pg_temp.k(40),null)::text !~ '(qr_hash|aaaaaaaaaaaaaaaa)','the hash never leaves the database');
select pg_temp.as_user(pg_temp.k(4));
select ok(not exists(select 1 from jsonb_array_elements(public.list_my_payment_slips(null)) x where x ? 'check'),'the parent''s list carries no check');
select pg_temp.as_user(pg_temp.k(3));
select throws_ok($$select public.list_payment_slips(pg_temp.k(40),null)$$,'42501',null,'the class teacher never sees checks');
reset role;

-- Audit: IDs and codes only, never the amount or the hash.
select is((select array_agg(distinct action order by action) from public.audit_log where org_id=pg_temp.k(1) and action like 'payment_slip.qr_%'),
 array['payment_slip.qr_checked','payment_slip.qr_started'],'each start and each record is audited');
select is((select count(*)::int from public.audit_log where org_id=pg_temp.k(1) and action='payment_slip.qr_checked'),5,'one audit row per recorded check');
select ok(not exists(select 1 from public.audit_log where action like 'payment_slip.qr_%' and (detail::text ~ '(aaaaaaaaaaaaaaaa|/|Synthetic)' or detail ? 'amount' or detail ? 'qr_hash')),'audit rows carry no amount, hash, path or name');

-- Removal: the check goes with its slip, and a reuse link to it is cleared.
set local role service_role;
select ok(public.remove_payment_slip_record(pg_temp.k(2),(select id from slip_ids where name='a')) like '%.png','the admin removes the first slip');
reset role;
select is((select count(*)::int from slip_private.slip_checks where slip_id=(select id from slip_ids where name='a')),0,'its check is removed with it');
select is((select reused_of from slip_private.slip_checks where slip_id=(select id from slip_ids where name='b')),null::uuid,'the reuse link to it is cleared');

-- Switch off again: no further check.
update slip_private.settings set qr_check=false where org_id=pg_temp.k(1);
set local role service_role;
select throws_ok($$select public.payment_slip_qr_start(pg_temp.k(2),(select id from slip_ids where name='b'),true)$$,'55000',null,'QR switch off again: Check again is refused');
reset role;

-- Orphan sweep (migration 20261019171000): only an admin; only unnamed files of the own school's folder; count-only audit.
set local role service_role;
select is(public.payment_slip_sweep_org(pg_temp.k(2)),pg_temp.k(1),'the admin sweeps the own school''s folder');
select throws_ok($$select public.payment_slip_sweep_org(pg_temp.k(4))$$,'42501',null,'a parent cannot sweep');
reset role; -- the owner reads the stored path of slip b inline
select is(public.payment_slip_orphan_paths(pg_temp.k(2),array[
  (select object_path from slip_private.slips where id=(select id from slip_ids where name='b')),
  pg_temp.k(1)::text||'/00000000-0000-4000-8000-00000000dead.png',
  pg_temp.k(9)::text||'/00000000-0000-4000-8000-00000000beef.png']),
 array[pg_temp.k(1)::text||'/00000000-0000-4000-8000-00000000dead.png'],'only the unnamed file of the own folder is an orphan');
select is((select detail from public.audit_log where org_id=pg_temp.k(1) and action='payment_slip.orphans_swept'),'{"count": 1}'::jsonb,'the sweep is audited with the count only');

select * from finish();
rollback;

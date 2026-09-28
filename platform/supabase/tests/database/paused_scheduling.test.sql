begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Requires reviewed class_pause core migration. Dedicated synthetic future
-- fixture; no existing named demo class is changed and all effects roll back.
insert into public.classes(id,org_id,name,teacher_id,status) values
 ('ca8a0000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Synthetic paused scheduling class','00000000-0000-4000-8000-000000000002','active');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status) values
 ('5e8a0000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ca8a0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2098-11-02 03:00Z','2098-11-02 04:00Z','scheduled');
update public.classes set status='paused' where id='ca8a0000-0000-4000-8000-000000000001';

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
-- Existing schedule_sessions requires active and raises access denial before
-- attempting any INSERT. Preserve its actual 42501 contract, not invented 22023.
select throws_ok($$select public.schedule_sessions('ca8a0000-0000-4000-8000-000000000001',null,'00000000-0000-4000-8000-000000000002','2098-11-09 03:00Z',60,2)$$,'42501','Class access denied','paused class refuses new weekly sessions');
select is((select count(*)::integer from public.sessions where class_id='ca8a0000-0000-4000-8000-000000000001'),1,'failed paused scheduling adds no sessions');
select is((select status from public.sessions where id='5e8a0000-0000-4000-8000-000000000001'),'scheduled','pause retains existing future session without cancelling');
select is((select starts_at from public.sessions where id='5e8a0000-0000-4000-8000-000000000001'),'2098-11-02 03:00Z'::timestamptz,'pause leaves existing session time unchanged');

-- No extra class-state guard is introduced for explicit admin edits/cancellation.
select lives_ok($$select public.update_session('5e8a0000-0000-4000-8000-000000000001','2098-11-02 04:00Z','2098-11-02 05:00Z',null,'00000000-0000-4000-8000-000000000002')$$,'admin may explicitly edit an existing paused-class session');
select is((select starts_at from public.sessions where id='5e8a0000-0000-4000-8000-000000000001'),'2098-11-02 04:00Z'::timestamptz,'explicit admin edit is persisted inside test transaction');
select lives_ok($$select public.cancel_session('5e8a0000-0000-4000-8000-000000000001','Synthetic explicit admin cancellation')$$,'admin may explicitly cancel an existing paused-class session');
select is((select status from public.sessions where id='5e8a0000-0000-4000-8000-000000000001'),'cancelled','cancellation occurs only after explicit admin action');
reset role;

update public.classes set status='archived' where id='ca8a0000-0000-4000-8000-000000000001';
set local role authenticated;
select throws_ok($$select public.schedule_sessions('ca8a0000-0000-4000-8000-000000000001',null,'00000000-0000-4000-8000-000000000002','2098-11-09 03:00Z',60,2)$$,'42501','Class access denied','archived class also refuses new sessions');
select is((select count(*)::integer from public.sessions where class_id='ca8a0000-0000-4000-8000-000000000001'),1,'failed archived scheduling adds no sessions');
reset role;

update public.classes set status='active' where id='ca8a0000-0000-4000-8000-000000000001';
set local role authenticated;
select lives_ok($$select public.schedule_sessions('ca8a0000-0000-4000-8000-000000000001',null,'00000000-0000-4000-8000-000000000002','2098-11-09 03:00Z',60,2)$$,'resumed active class permits new weekly sessions');
select is((select count(*)::integer from public.sessions where class_id='ca8a0000-0000-4000-8000-000000000001'),3,'resume adds the two requested weekly sessions');
select is((select count(*)::integer from public.sessions where class_id='ca8a0000-0000-4000-8000-000000000001' and status='scheduled'),2,'new resumed sessions are scheduled and historical cancellation remains');
reset role;
select * from finish();
rollback;

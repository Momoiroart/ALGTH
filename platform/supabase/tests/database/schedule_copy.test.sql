begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Setup synthetic test fixtures in transaction (rolls back)
insert into public.classes(id,org_id,name,teacher_id,status,code) values
 ('ca270000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Python Line Copy','00000000-0000-4000-8000-000000000002','active','pyline1');

-- Rooms: one approved (SY1), one unapproved (BadRoom)
insert into public.rooms(id,org_id,name,branch,active) values
 ('70000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','SY1','Samyan',true),
 ('70000000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','CustomRoom','Samyan',true);

insert into schedule_export_private.rooms(org_id,room_id,name,branch) values
 ('11111111-1111-4111-8111-111111111111','70000000-0000-4000-8000-000000000001','SY1','Samyan');

-- Sessions for round 2: 3 meetings
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,round_number,status,room_id,cancel_reason) values
 ('5e270000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ca270000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2026-11-02 03:00Z','2026-11-02 04:30Z',2,'scheduled','70000000-0000-4000-8000-000000000001',null),
 ('5e270000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','ca270000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2026-11-09 03:00Z','2026-11-09 04:30Z',2,'cancelled',null,'Teacher ill CANARY_SECRET_REASON'),
 ('5e270000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','ca270000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','2026-11-16 03:00Z','2026-11-16 04:30Z',2,'scheduled','70000000-0000-4000-8000-000000000001',null);

-- 1. Security / role enforcement
-- Teacher A
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select throws_ok($$select public.class_schedule_copy('ca270000-0000-4000-8000-000000000001',2,'en')$$,'42501','schedule_export_denied','teacher cannot export schedule');
select throws_ok($$select public.session_change_notice('5e270000-0000-4000-8000-000000000001','en')$$,'42501','schedule_export_denied','teacher cannot export change notice');
reset role;

-- Student
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
set local role authenticated;
select throws_ok($$select public.class_schedule_copy('ca270000-0000-4000-8000-000000000001',2,'en')$$,'42501','schedule_export_denied','student cannot export schedule');
select throws_ok($$select public.session_change_notice('5e270000-0000-4000-8000-000000000001','en')$$,'42501','schedule_export_denied','student cannot export change notice');
reset role;

-- Admin A with switches OFF
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.class_schedule_copy('ca270000-0000-4000-8000-000000000001',2,'en')$$,'55000','schedule_export_disabled','disabled when settings switch is off');
select throws_ok($$select public.session_change_notice('5e270000-0000-4000-8000-000000000001','en')$$,'55000','schedule_export_disabled','notice disabled when settings switch is off');
reset role;

-- Turn school switch ON, but class switch OFF
insert into schedule_export_private.settings(org_id,enabled) values ('11111111-1111-4111-8111-111111111111',true)
on conflict(org_id) do update set enabled=true;

set local role authenticated;
select throws_ok($$select public.class_schedule_copy('ca270000-0000-4000-8000-000000000001',2,'en')$$,'55000','schedule_export_disabled','disabled when class switch is off');
select throws_ok($$select public.session_change_notice('5e270000-0000-4000-8000-000000000001','en')$$,'55000','schedule_export_disabled','notice disabled when class switch is off');
reset role;

-- Turn class switch ON
insert into schedule_export_private.classes(org_id,class_id,code,enabled) values
 ('11111111-1111-4111-8111-111111111111','ca270000-0000-4000-8000-000000000001','pyline1',true);

-- 2. Test Step 3: class_schedule_copy with cancelled meeting
set local role authenticated;
select lives_ok($$select public.class_schedule_copy('ca270000-0000-4000-8000-000000000001',2,'en')$$,'admin can preview schedule copy with switches on');

-- Check output formatting in EN:
select is(
 (select (public.class_schedule_copy('ca270000-0000-4000-8000-000000000001',2,'en')->>'text')),
 'pyline1 · Round 2 · Thailand time (UTC+7)'||E'\n'||
 '1. Mon 02/11/2026 10:00–11:30 · Samyan / SY1'||E'\n'||
 'Cancelled · Mon 09/11/2026 10:00–11:30'||E'\n'||
 '2. Mon 16/11/2026 10:00–11:30 · Samyan / SY1',
 'Step 3 format: cancelled line has Cancelled · with no number, no room, no reason; next meeting is numbered 2.'
);

-- Check output formatting in TH:
select is(
 (select (public.class_schedule_copy('ca270000-0000-4000-8000-000000000001',2,'th')->>'text')),
 'pyline1 · รอบที่ 2 · เวลาไทย (UTC+7)'||E'\n'||
 '1. จ. 02/11/2026 10:00–11:30 · Samyan / SY1'||E'\n'||
 'งดเรียน · จ. 09/11/2026 10:00–11:30'||E'\n'||
 '2. จ. 16/11/2026 10:00–11:30 · Samyan / SY1',
 'Step 3 TH format: cancelled line has งดเรียน · with no number and Thai day name'
);

-- Planted canaries never leak
select ok(
 (select public.class_schedule_copy('ca270000-0000-4000-8000-000000000001',2,'en')->>'text') !~ 'CANARY|ill|teacher|Secret',
 'Canaries and cancel reasons never appear in exported schedule text'
);

-- 3. Test Step 4: session_change_notice for cancelled meeting
select is(
 (select (public.session_change_notice('5e270000-0000-4000-8000-000000000002','en')->>'text')),
 'pyline1 · Round 2 · Thailand time (UTC+7)'||E'\n'||
 'Cancelled: Mon 09/11/2026 10:00–11:30',
 'Step 4 format: cancelled notice has Cancelled: with no meeting number and no reason'
);

select is(
 (select (public.session_change_notice('5e270000-0000-4000-8000-000000000002','th')->>'text')),
 'pyline1 · รอบที่ 2 · เวลาไทย (UTC+7)'||E'\n'||
 'งดเรียน: จ. 09/11/2026 10:00–11:30',
 'Step 4 TH format: cancelled notice has งดเรียน: in Thai'
);

-- 4. Test Step 4: session_change_notice for moved meeting
-- Meeting 3 has no audit records yet -> raises empty
select throws_ok($$select public.session_change_notice('5e270000-0000-4000-8000-000000000003','en')$$,'22023','schedule_export_empty','unchanged meeting raises empty');
reset role;

-- Record an edit that moved meeting 3: originally was on 2026-11-15 03:00Z
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001','session.edited','sessions',
  '5e270000-0000-4000-8000-000000000003',
  jsonb_build_object('reason','Admin change CANARY_SECRET',
   'from',jsonb_build_object('starts_at','2026-11-15 03:00Z','ends_at','2026-11-15 04:30Z','room_id','70000000-0000-4000-8000-000000000001'),
   'to',jsonb_build_object('starts_at','2026-11-16 03:00Z','ends_at','2026-11-16 04:30Z','room_id','70000000-0000-4000-8000-000000000001')));

set local role authenticated;
select is(
 (select (public.session_change_notice('5e270000-0000-4000-8000-000000000003','en')->>'text')),
 'pyline1 · Round 2 · Thailand time (UTC+7)'||E'\n'||
 'Meeting 2 moved'||E'\n'||
 'From: Sun 15/11/2026 10:00–11:30 · Samyan / SY1'||E'\n'||
 'To: Mon 16/11/2026 10:00–11:30 · Samyan / SY1',
 'Moved notice: Meeting 2 moved (since meeting 2 was cancelled, meeting 3 is the 2nd scheduled meeting); From and To lines correct'
);

select is(
 (select (public.session_change_notice('5e270000-0000-4000-8000-000000000003','th')->>'text')),
 'pyline1 · รอบที่ 2 · เวลาไทย (UTC+7)'||E'\n'||
 'ครั้งที่ 2 เปลี่ยนเวลา'||E'\n'||
 'จาก: อา. 15/11/2026 10:00–11:30 · Samyan / SY1'||E'\n'||
 'เป็น: จ. 16/11/2026 10:00–11:30 · Samyan / SY1',
 'Moved notice in Thai: ครั้งที่ 2 เปลี่ยนเวลา, จาก:, เป็น:'
);

-- Test notice release audit record
do $$
declare v_res jsonb; v_snap text;
begin
 v_res := public.session_change_notice('5e270000-0000-4000-8000-000000000003','en','preview');
 v_snap := v_res->>'snapshot';
 perform public.session_change_notice('5e270000-0000-4000-8000-000000000003','en','copy',v_snap);
end $$;

reset role;
select ok(
 exists(select 1 from public.audit_log where action='schedule.notice_released' and entity_id='5e270000-0000-4000-8000-000000000003'),
 'audit_log records schedule.notice_released'
);

select ok(
 (select detail from public.audit_log where action='schedule.notice_released' and entity_id='5e270000-0000-4000-8000-000000000003' limit 1)::text !~ 'pyline|Meeting|CANARY|From|To',
 'notice release audit record contains IDs and hash only, no notice text or names'
);

rollback;

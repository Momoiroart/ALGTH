begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(14);

-- GPT card o28-changes (20261027160000_my_schedule_changes): a teacher reads back their own meetings someone else
-- changed in the last 7 days. Seed people: 1 admin A, 2 teacher A, 3 other teacher A, 4 pupil A, 6 parent A.
-- Synthetic: class OSC401 with planted made-up names; meetings m1 moved twice, m2 room changed, m3 given to teacher 3,
-- m4 given to teacher 2, m5 moved 8 days ago, m6 moved by teacher 2 itself, m7 cancelled, m8 teacher 3's own move,
-- m9 moved and put back. Audit rows copy the save_session_edit shape (detail.from/to = whole meeting rows).
-- Rolls back.
select ok(not has_function_privilege('anon','public.my_schedule_changes()','execute'),'anonymous callers cannot read changes');
select ok((select prosecdef and proconfig=array['search_path=pg_catalog'] from pg_proc
 where oid='public.my_schedule_changes()'::regprocedure),'runs as definer with a fixed search path');

insert into public.rooms(id,org_id,name,branch,active) values
 ('af000000-0000-4000-8000-000000000401','11111111-1111-4111-8111-111111111111','Zz Test Room One','Samyan',false),
 ('af000000-0000-4000-8000-000000000402','11111111-1111-4111-8111-111111111111','Zz Test Room Two','Samyan',false);
insert into public.classes(id,org_id,name,teacher_id,status,code) values
 ('ae000000-0000-4000-8000-000000000401','11111111-1111-4111-8111-111111111111','Test Class Zzyzx Planted-Pupil',
  '00000000-0000-4000-8000-000000000002','active','osc401');
-- i, teacher now, start now, room now, status now
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,room_id,status)
select ('ad000000-0000-4000-8000-'||lpad((400+i)::text,12,'0'))::uuid,'11111111-1111-4111-8111-111111111111'::uuid,
 'ae000000-0000-4000-8000-000000000401'::uuid,('00000000-0000-4000-8000-00000000000'||t)::uuid,at,at+interval '1 hour',room,st
from (values (1,2,'2001-03-02 03:00Z'::timestamptz,null::uuid,'scheduled'),
 (2,2,'2001-03-03 03:00Z','af000000-0000-4000-8000-000000000402','scheduled'),(3,3,'2001-03-04 03:00Z',null,'scheduled'),
 (4,2,'2001-03-05 03:00Z',null,'scheduled'),(5,2,'2001-03-06 03:00Z',null,'scheduled'),(6,2,'2001-03-07 03:00Z',null,'scheduled'),
 (7,2,'2001-03-08 03:00Z',null,'cancelled'),(8,3,'2001-03-09 03:00Z',null,'scheduled'),(9,2,'2001-03-10 03:00Z',null,'scheduled')
) v(i,t,at,room,st);
-- i, actor, hours ago, teacher before, start before, room before, teacher after, start after, room after
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,created_at,detail)
select '11111111-1111-4111-8111-111111111111',('00000000-0000-4000-8000-00000000000'||actor)::uuid,'session.edited','sessions',
 'ad000000-0000-4000-8000-'||lpad((400+i)::text,12,'0'),now()-make_interval(hours=>ago),
 jsonb_build_object('reason','Zzyzx planted reason','request_id',gen_random_uuid(),
  'from',jsonb_build_object('teacher_id','00000000-0000-4000-8000-00000000000'||t0,'starts_at',a0,'room_id',r0),
  'to',jsonb_build_object('teacher_id','00000000-0000-4000-8000-00000000000'||t1,'starts_at',a1,'room_id',r1))
from (values
 (1,1,5,2,'2001-03-01 03:00Z'::timestamptz,null::text,2,'2001-03-01 05:00Z'::timestamptz,null::text),
 (1,1,4,2,'2001-03-01 05:00Z',null,2,'2001-03-02 03:00Z',null),
 (2,1,3,2,'2001-03-03 03:00Z','af000000-0000-4000-8000-000000000401',2,'2001-03-03 03:00Z','af000000-0000-4000-8000-000000000402'),
 (3,1,2,2,'2001-03-04 03:00Z',null,3,'2001-03-04 03:00Z',null),
 (4,1,1,3,'2001-03-05 03:00Z',null,2,'2001-03-05 03:00Z',null),
 (5,1,8*24,2,'2001-03-06 01:00Z',null,2,'2001-03-06 03:00Z',null),
 (6,2,1,2,'2001-03-07 01:00Z',null,2,'2001-03-07 03:00Z',null),
 (7,1,1,2,'2001-03-08 01:00Z',null,2,'2001-03-08 03:00Z',null),
 (8,1,1,3,'2001-03-09 01:00Z',null,3,'2001-03-09 03:00Z',null),
 (9,1,6,2,'2001-03-10 03:00Z',null,2,'2001-03-10 06:00Z',null),
 (9,1,5,2,'2001-03-10 06:00Z',null,2,'2001-03-10 03:00Z',null)
) v(i,actor,ago,t0,a0,r0,t1,a1,r1);

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select is(array(select kind from public.my_schedule_changes()),array['new','given','room','moved'],
 'teacher 2 sees new, given away, room and moved, newest change first');
select ok(not exists(select 1 from public.my_schedule_changes() where session_id::text ~ '40[56789]$'),
 'not a change older than 7 days, one they made, a cancelled meeting, another teacher''s meeting, or one put back');
select is((select array[old_starts_at,new_starts_at] from public.my_schedule_changes() where kind='moved'),
 array['2001-03-01 03:00Z'::timestamptz,'2001-03-02 03:00Z'],'moved twice shows the first time before and the time now');
select is((select array[old_room,new_room] from public.my_schedule_changes() where kind='room'),
 array['Zz Test Room One','Zz Test Room Two'],'a room change shows both room names');
select is((select count(*)::integer from public.my_schedule_changes() where class_name='Test Class Zzyzx Planted-Pupil'),4,
 'each line names the class');
select ok((select string_agg(to_jsonb(t)::text,'') from public.my_schedule_changes() t)
 !~* 'planted reason|00000000-0000-4000-8000-00000000000[13]','never the reason, who changed it or the other teacher');
select is((select array_agg(k order by k) from jsonb_object_keys((select to_jsonb(t) from public.my_schedule_changes() t limit 1)) k),
 array['changed_at','class_name','kind','new_room','new_starts_at','old_room','old_starts_at','session_id'],'only these fields leave');

select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
select is(array(select session_id::text||kind from public.my_schedule_changes()),
 array['ad000000-0000-4000-8000-000000000404given','ad000000-0000-4000-8000-000000000408moved','ad000000-0000-4000-8000-000000000403new'],
 'teacher 3 sees only their side: m4 given away, their m8 moved, m3 new');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}',true);
select is((select count(*)::integer from public.my_schedule_changes()),0,'a parent gets nothing');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
select is((select count(*)::integer from public.my_schedule_changes()),0,'a pupil gets nothing');
reset role;

-- At most 50 rows.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status)
select ('ad000000-0000-4000-8000-'||lpad((500+i)::text,12,'0'))::uuid,'11111111-1111-4111-8111-111111111111',
 'ae000000-0000-4000-8000-000000000401','00000000-0000-4000-8000-000000000002',
 '2001-05-01 03:00Z'::timestamptz+make_interval(hours=>2*i),'2001-05-01 04:00Z'::timestamptz+make_interval(hours=>2*i),'scheduled'
from generate_series(1,55) i;
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
select '11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001','session.edited','sessions',
 'ad000000-0000-4000-8000-'||lpad((500+i)::text,12,'0'),
 jsonb_build_object('from',jsonb_build_object('teacher_id','00000000-0000-4000-8000-000000000002','starts_at','2001-04-01 03:00Z'),
  'to',jsonb_build_object('teacher_id','00000000-0000-4000-8000-000000000002'))
from generate_series(1,55) i;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select is((select count(*)::integer from public.my_schedule_changes()),50,'at most 50 lines');
select ok(not exists(select 1 from public.my_schedule_changes() where session_id::text ~ '40[1-4]$'),
 'the 50 are the newest changes');
reset role;

select * from finish();
rollback;

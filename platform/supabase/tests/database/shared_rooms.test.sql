begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- Dedicated teachers keep the ongoing-session check independent of whichever
-- weekday/time the rolling demo schedule happens to occupy. They cannot sign
-- in (no password/identity); these Auth/profile/role rows all roll back.
insert into auth.users(instance_id,id,aud,role,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 values('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-0000000008b1','authenticated','authenticated','demo.shared.ongoing.a@example.test',now(),'{"provider":"email","providers":["email"]}','{}',now(),now()),
 ('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-0000000008b2','authenticated','authenticated','demo.shared.ongoing.b@example.test',now(),'{"provider":"email","providers":["email"]}','{}',now(),now());
insert into public.profiles(id,org_id,display_name,status) values
 ('00000000-0000-4000-8000-0000000008b1','11111111-1111-4111-8111-111111111111','Synthetic ongoing teacher A','active'),
 ('00000000-0000-4000-8000-0000000008b2','11111111-1111-4111-8111-111111111111','Synthetic ongoing teacher B','active');
insert into public.user_roles(user_id,org_id,role) values
 ('00000000-0000-4000-8000-0000000008b1','11111111-1111-4111-8111-111111111111','teacher'),
 ('00000000-0000-4000-8000-0000000008b2','11111111-1111-4111-8111-111111111111','teacher');
insert into public.classes(id,org_id,name,teacher_id)
 values('ca8b0000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','Synthetic ongoing room class','00000000-0000-4000-8000-0000000008b1');
-- Catalog names are unique per org: retire the seeded SY2/SY3/PK1/EK1/Z8 rows (rolled back)
-- so fixed-id fixtures stay isolated from rolling demo bookings in those rooms.
update public.rooms set name='Displaced '||name||' fixture',active=false
 where org_id='11111111-1111-4111-8111-111111111111' and name in ('SY2','SY3','PK1','EK1','Z8');
insert into public.rooms(id,org_id,name,branch,capacity,allow_shared)
 values('b18b0000-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','SY3','Samyan',8,true);
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at) values
 ('5e8b0000-0000-4000-8000-000000000008','11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000003','b18b0000-0000-4000-8000-000000000004','00000000-0000-4000-8000-0000000008b1',now()-interval '15 minutes',now()+interval '45 minutes'),
 ('5e8b0000-0000-4000-8000-000000000009','11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000003','b18b0000-0000-4000-8000-000000000004','00000000-0000-4000-8000-0000000008b2',now()-interval '15 minutes',now()+interval '45 minutes');

-- Dedicated synthetic fixtures. Future dates cannot overlap the rolling seed;
-- old shared-room meetings exercise historical authorization preservation.
insert into public.classes(id,org_id,name,teacher_id) values
 ('ca8b0000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Synthetic room sharing A','00000000-0000-4000-8000-000000000002'),
 ('ca8b0000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','Synthetic room sharing B','00000000-0000-4000-8000-000000000003');
insert into public.rooms(id,org_id,name,branch,capacity,allow_shared) values
 ('b18b0000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','PK1','Pinklao',8,false),
 ('b18b0000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','SY2','Samyan',8,true),
 ('b18b0000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','EK1','Ekkamai',8,true);
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at) values
 ('5e8b0000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000001','b18b0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',date_trunc('day',now())+interval '100 years 3 hours',date_trunc('day',now())+interval '100 years 4 hours'),
 ('5e8b0000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000001','b18b0000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000002',date_trunc('day',now())+interval '100 years 5 hours',date_trunc('day',now())+interval '100 years 6 hours'),
 ('5e8b0000-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000001','b18b0000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002','2001-05-01 03:00Z','2001-05-01 04:00Z'),
 ('5e8b0000-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000002','b18b0000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000003','2001-05-01 03:00Z','2001-05-01 04:00Z'),
 ('5e8b0000-0000-4000-8000-000000000006','11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000001','b18b0000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002',date_trunc('day',now())+interval '100 years 14 hours',date_trunc('day',now())+interval '100 years 15 hours');

select ok(not has_table_privilege('authenticated','public.rooms','INSERT'),'authenticated clients cannot create rooms directly');
select ok(not has_table_privilege('authenticated','public.rooms','UPDATE'),'authenticated clients cannot change room approval directly');
select ok(has_table_privilege('authenticated','public.rooms','SELECT'),'room reads are retained');
select ok(not has_function_privilege('anon','public.save_room(uuid,text,text,integer,boolean)','EXECUTE'),'anonymous cannot call room-save RPC');
select ok(not has_function_privilege('authenticated','public.lock_room_schedule(uuid)','EXECUTE'),'clients cannot hold the internal scheduling mutex');
select ok(has_function_privilege('authenticated','public.schedule_sessions(uuid,uuid,uuid,timestamptz,integer,integer,text,text,text[])','EXECUTE'),'existing scheduling grant remains');
select ok(has_function_privilege('authenticated','public.update_session(uuid,timestamptz,timestamptz,uuid,uuid)','EXECUTE'),'existing session-edit grant remains');
select ok(has_function_privilege('authenticated','public.cancel_session(uuid,text)','EXECUTE'),'existing cancellation grant remains');

select throws_ok($$insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,room_shared)
 values('11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000002','b18b0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003',date_trunc('day',now())+interval '100 years 3 hours',date_trunc('day',now())+interval '100 years 4 hours',true)$$,'23P01',null,'forged sharing flag cannot bypass a private room conflict');
select lives_ok($$insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,room_shared)
 values('5e8b0000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000002','b18b0000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003',date_trunc('day',now())+interval '100 years 5 hours',date_trunc('day',now())+interval '100 years 6 hours',false)$$,'different teachers may overlap in an approved shared room');
select is((select room_shared from public.sessions where id='5e8b0000-0000-4000-8000-000000000003'),true,'session flag is derived from room approval, not caller input');
select throws_ok($$insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at)
 values('11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000002','b18b0000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000002',date_trunc('day',now())+interval '100 years 5 hours',date_trunc('day',now())+interval '100 years 6 hours')$$,'23P01',null,'room sharing never bypasses a teacher conflict');
select lives_ok($$insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at)
 values('11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000002','b18b0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003',date_trunc('day',now())+interval '100 years 4 hours',date_trunc('day',now())+interval '100 years 5 hours')$$,'back-to-back private bookings remain allowed');
select lives_ok($$insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at)
 values('11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',date_trunc('day',now())+interval '100 years 10 hours',date_trunc('day',now())+interval '100 years 11 hours'),
 ('11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003',date_trunc('day',now())+interval '100 years 10 hours',date_trunc('day',now())+interval '100 years 11 hours')$$,'no-room meetings may overlap for different teachers');
select lives_ok($$insert into public.sessions(org_id,class_id,room_id,teacher_id,starts_at,ends_at,status)
 values('11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000001','b18b0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',date_trunc('day',now())+interval '100 years 3 hours',date_trunc('day',now())+interval '100 years 4 hours','cancelled')$$,'cancelled private booking does not consume an occupied room or teacher slot');
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,room_shared)
 values('5e8b0000-0000-4000-8000-000000000007','11111111-1111-4111-8111-111111111111','ca8b0000-0000-4000-8000-000000000001','b18b0000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',date_trunc('day',now())+interval '100 years 12 hours',date_trunc('day',now())+interval '100 years 13 hours',true);
select is((select room_shared from public.sessions where id='5e8b0000-0000-4000-8000-000000000007'),false,'non-conflicting private insert also rejects a forged exemption');
update public.sessions set room_shared=true where id='5e8b0000-0000-4000-8000-000000000007';
select is((select room_shared from public.sessions where id='5e8b0000-0000-4000-8000-000000000007'),false,'direct flag-update attempt is rederived');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((select count(*)::integer from public.rooms where id in ('b18b0000-0000-4000-8000-000000000001','b18b0000-0000-4000-8000-000000000002','b18b0000-0000-4000-8000-000000000003')),3,'teacher retains same-org room reads');
select throws_ok($$select public.save_room(null,'Denied teacher room','Samyan',8,true)$$,'42501','Admin required','teacher cannot approve shared rooms');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
set local role authenticated;
select throws_ok($$select public.save_room(null,'Denied parent room','Samyan',8,true)$$,'42501','Admin required','parent cannot approve shared rooms');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
set local role authenticated;
select throws_ok($$select public.save_room(null,'Denied student room','Samyan',8,true)$$,'42501','Admin required','student cannot approve shared rooms');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
set local role authenticated;
select throws_ok($$select public.save_room(null,'Denied frozen room','Samyan',8,true)$$,'42501','Admin required','frozen admin cannot approve shared rooms');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select throws_ok($$select public.save_room('b18b0000-0000-4000-8000-000000000002','Denied other school','Samyan',8,false)$$,'42501','Room unavailable','another school admin cannot edit the room');
reset role;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$insert into public.rooms(org_id,name) values('11111111-1111-4111-8111-111111111111','Direct admin insert')$$,'42501',null,'admin must use room-save RPC');
select throws_ok($$update public.rooms set allow_shared=true where id='b18b0000-0000-4000-8000-000000000001'$$,'42501',null,'admin cannot bypass room-save with a direct update');
select throws_ok($$select public.save_room(null,'','Samyan',8,true)$$,'22023','Invalid room','room-save validates fields before writing');
select throws_ok($$select public.save_room(null,'SY1','Samyan',8,null)$$,'22023','Invalid room','room sharing requires an explicit boolean');
select is((public.save_room(null,'Z8','Online',24,true)).branch,'Online','active admin creates a catalog room with its catalog branch');
select is((select count(*)::integer from public.audit_log where action='room.created' and entity='rooms' and detail->'after'->>'name'='Z8'),1,'room creation is audited once');
select throws_ok($$select public.schedule_sessions('ca8b0000-0000-4000-8000-000000000001','b2000000-0000-4000-8000-000000000001',null,date_trunc('day',now())+interval '100 years 20 hours',60,1)$$,'22023','Room unavailable','scheduling still rejects another organization room');

select throws_ok($$select public.save_room('b18b0000-0000-4000-8000-000000000002','SY2','Samyan',24,false)$$,'23P01',null,'making an overlapping future shared room private is rejected atomically');
select is((select allow_shared from public.rooms where id='b18b0000-0000-4000-8000-000000000002'),true,'rejected private toggle retains room approval');
select is((select capacity from public.rooms where id='b18b0000-0000-4000-8000-000000000002'),8,'rejected toggle rolls back other room edits');
select is((select count(*)::integer from public.sessions where room_id='b18b0000-0000-4000-8000-000000000002' and room_shared),2,'rejected toggle restores both session approvals');
select is((select count(*)::integer from public.audit_log where action='room.updated' and entity_id='b18b0000-0000-4000-8000-000000000002'),0,'rejected room change leaves no success audit');
select lives_ok($$select public.cancel_session('5e8b0000-0000-4000-8000-000000000003','Synthetic overlap removed')$$,'admin can explicitly cancel the competing future booking');
select is((public.save_room('b18b0000-0000-4000-8000-000000000002','SY2','Samyan',8,false)).allow_shared,false,'private toggle succeeds once the active overlap is removed');
select is((select room_shared from public.sessions where id='5e8b0000-0000-4000-8000-000000000002'),false,'remaining future booking is revalidated as private');
select lives_ok($$select public.schedule_sessions('ca8b0000-0000-4000-8000-000000000002','b18b0000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003',date_trunc('day',now())+interval '100 years 6 hours',60,1)$$,'cancelled session does not prevent an adjacent private booking');
select throws_ok($$select public.schedule_sessions('ca8b0000-0000-4000-8000-000000000002','b18b0000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003',date_trunc('day',now())+interval '100 years 5 hours',60,1)$$,'23P01',null,'new overlaps are blocked after sharing is withdrawn');

select is((public.save_room('b18b0000-0000-4000-8000-000000000003','EK1','Ekkamai',8,false)).allow_shared,false,'finished shared overlaps do not prevent changing future room policy');
select is((select count(*)::integer from public.sessions where room_id='b18b0000-0000-4000-8000-000000000003' and ends_at<=now() and room_shared),2,'finished shared bookings retain their historical approval');
select is((select room_shared from public.sessions where id='5e8b0000-0000-4000-8000-000000000006'),false,'future booking in the historical room is revalidated');
select throws_ok($$select public.schedule_sessions('ca8b0000-0000-4000-8000-000000000002','b18b0000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000003',date_trunc('day',now())+interval '100 years 14 hours',60,1)$$,'23P01',null,'historical approval cannot exempt a new private booking');
select is((public.save_room('b18b0000-0000-4000-8000-000000000003','EK1','Ekkamai',8,true)).allow_shared,true,'admin may approve future sharing again');
select is((select room_shared from public.sessions where id='5e8b0000-0000-4000-8000-000000000006'),true,'existing future bookings receive newly approved room sharing');
select lives_ok($$select public.update_session('5e8b0000-0000-4000-8000-000000000007',null,null,'b18b0000-0000-4000-8000-000000000003',null)$$,'moving a future booking uses the existing edit RPC');
select is((select room_shared from public.sessions where id='5e8b0000-0000-4000-8000-000000000007'),true,'moving a booking derives approval from its new room');
select lives_ok($$select public.update_session('5e8b0000-0000-4000-8000-000000000007',null,null,null,null)$$,'existing edit RPC can remove a room');
select is((select room_shared from public.sessions where id='5e8b0000-0000-4000-8000-000000000007'),false,'no-room booking cannot carry a sharing exemption');
select throws_ok($$select public.save_room('b18b0000-0000-4000-8000-000000000004','SY3','Samyan',8,false)$$,'23P01',null,'ongoing overlapping classes also prevent withdrawing sharing');
select is((select allow_shared from public.rooms where id='b18b0000-0000-4000-8000-000000000004'),true,'rejected ongoing toggle keeps room approval');
select is((select count(*)::integer from public.sessions where room_id='b18b0000-0000-4000-8000-000000000004' and room_shared),2,'rejected ongoing toggle restores both booking approvals');
select lives_ok($$select public.cancel_session('5e8b0000-0000-4000-8000-000000000009','Synthetic ongoing overlap removed')$$,'admin may explicitly remove the ongoing competing booking');
select is((public.save_room('b18b0000-0000-4000-8000-000000000004','SY3','Samyan',8,false)).allow_shared,false,'ongoing private toggle succeeds after explicit conflict resolution');
select is((select room_shared from public.sessions where id='5e8b0000-0000-4000-8000-000000000008'),false,'remaining ongoing reservation is revalidated as private');
reset role;

-- Two-connection serialization/deadlock behavior needs a separate integration
-- check. This single transaction verifies contracts, not concurrency timing.
select * from finish();
rollback;

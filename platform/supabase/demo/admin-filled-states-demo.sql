-- Admin filled states demo (G9 seed gap, synthetic only). Not in config.toml sql_paths: a reset never loads it.
-- Load after a normal seed: psql "$LOCAL_DB_URL" -v ON_ERROR_STOP=1 -f platform/supabase/demo/admin-filled-states-demo.sql
-- Idempotent (fixed ids, on conflict do nothing; the audit rows check first). Local demo database only, never hosted.
-- Every person, class, email, phone and amount below is invented (DATA_RULES 24, 38, 41). Accounts are demo.* only.
-- What each admin page shows after loading:
--  Today / room board : PK1 at 16:00-17:30 Bangkok on the load day's weekday holds two classes, booked as a shared room
--                       (the database blocks an unshared overlap). Room board: "Shared room · permitted". Today stays
--                       "All clear" (a shared room is not an issue) but lists both classes. The same pair two weeks
--                       back, one back and one ahead. Dates are fixed at the first load; a rerun adds nothing.
--  Reports            : three submitted reports. R1 clean (Demo Shared Room Class 1, two weeks back); R2 flagged
--                       (Class 2, one week back: guests not marked, lesson without activity); R3 flagged (Class 1, one
--                       week back: text in the parent box). Class 2's report two weeks back stays missing.
--  Courses            : "Demo Course No Lessons" (IL) on "Demo No Lessons Class", which has no lessons: "No lessons yet".
--  Queue              : one new sign-up, one in review, and one linked pupil with no class ("Demo Pupil Waiting").
--  Imports            : one sealed upload of a header-only synthetic CSV.
--  Audit              : class, course-link and meeting rows written by the triggers (actor Demo Admin A), plus the
--                       registration.linked and import.upload_sealed rows the RPCs would have written. IDs only.
--  Fees               : code lists, a notice version, one price line, a guardian choice, two charges and one part
--                       receipt, all made-up THB values. The switch stays OFF and no finance grant is made (rule 41i:
--                       Owner SQL only). To see the fee page filled on a local demo database, Relief runs, only with
--                       the Owner's go, the two lines under "Fee page switch" in supabase/demo/README.md.
--  Office | Teaching   : demo.staff.both@example.test (Demo Staff Both) is an admin who also teaches (14b). It teaches
--                       only "Demo Staff Both Class" (PK2, 16:00-17:30 Bangkok on the load day's weekday, this week and
--                       next). In Teaching it sees that class and its own meetings only, never another teacher's class,
--                       report or pay; in Office it sees the whole school. The class has no reports, so after the load
--                       day's meeting ends it shows one missing report.
-- Not reversible except by pnpm db:reset: import batches cannot be deleted and the audit log is append-only.
begin;
-- The triggers read auth.uid(): Demo Admin A books the shared room and is the audit actor.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true),
       set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);

-- Two synthetic pupils with logins (same pattern as seed/10_core.sql; password LocalDemo!2026).
do $demo$
declare r record; uid uuid;
begin
 for r in select * from (values
  ('00000000-0000-4000-8000-00000000de01'::uuid,'demo.student.shared@students.algorithmics.invalid','Demo Pupil Shared'),
  ('00000000-0000-4000-8000-00000000de02'::uuid,'demo.student.waiting@students.algorithmics.invalid','Demo Pupil Waiting')) v(id,email,display_name)
 loop
  uid:=r.id;
  insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
  values('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',r.email,extensions.crypt('LocalDemo!2026',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}',jsonb_build_object('display_name',r.display_name),now(),now(),'','','','')
  on conflict(id) do nothing;
  insert into auth.identities(id,user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
  values(uid,uid,jsonb_build_object('sub',uid::text,'email',r.email,'email_verified',true),'email',uid::text,now(),now(),now()) on conflict(provider_id,provider) do nothing;
  insert into public.profiles(id,org_id,display_name,status,must_change_password) values(uid,'11111111-1111-4111-8111-111111111111',r.display_name,'active',false) on conflict do nothing;
  insert into public.user_roles(user_id,org_id,role) values(uid,'11111111-1111-4111-8111-111111111111','student') on conflict do nothing;
  insert into public.student_profiles(user_id,org_id,username,must_change_password,onboarding_complete,world_name)
  values(uid,'11111111-1111-4111-8111-111111111111',split_part(r.email,'@',1),false,true,'Demo Discovery') on conflict do nothing;
 end loop;
end $demo$;

-- 14b: one staff login with both the admin and the teacher role (same auth pattern as seed/10_core.sql).
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
values('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-00000000de10','authenticated','authenticated','demo.staff.both@example.test',
 extensions.crypt('LocalDemo!2026',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}',jsonb_build_object('display_name','Demo Staff Both'),now(),now(),'','','','')
on conflict(id) do nothing;
insert into auth.identities(id,user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
values('00000000-0000-4000-8000-00000000de10','00000000-0000-4000-8000-00000000de10',
 jsonb_build_object('sub','00000000-0000-4000-8000-00000000de10','email','demo.staff.both@example.test','email_verified',true),
 'email','00000000-0000-4000-8000-00000000de10',now(),now(),now())
on conflict(provider_id,provider) do nothing;
insert into public.profiles(id,org_id,display_name,status,must_change_password)
values('00000000-0000-4000-8000-00000000de10','11111111-1111-4111-8111-111111111111','Demo Staff Both','active',false) on conflict do nothing;
insert into public.user_roles(user_id,org_id,role) values
 ('00000000-0000-4000-8000-00000000de10','11111111-1111-4111-8111-111111111111','admin'),
 ('00000000-0000-4000-8000-00000000de10','11111111-1111-4111-8111-111111111111','teacher')
 on conflict do nothing;

-- Classes: two sharing PK1, one with a catalog course but no lessons, and the one Demo Staff Both teaches.
insert into public.classes(id,org_id,name,teacher_id) values
 ('c1000000-0000-4000-8000-00000000de01','11111111-1111-4111-8111-111111111111','Demo Shared Room Class 1','00000000-0000-4000-8000-000000000002'),
 ('c1000000-0000-4000-8000-00000000de02','11111111-1111-4111-8111-111111111111','Demo Shared Room Class 2','00000000-0000-4000-8000-000000000003'),
 ('c1000000-0000-4000-8000-00000000de03','11111111-1111-4111-8111-111111111111','Demo No Lessons Class','00000000-0000-4000-8000-000000000003'),
 ('c1000000-0000-4000-8000-00000000de10','11111111-1111-4111-8111-111111111111','Demo Staff Both Class','00000000-0000-4000-8000-00000000de10')
 on conflict do nothing;
insert into public.class_courses(org_id,class_id,course_id,version_id) values
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-00000000de01','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001'),
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-00000000de02','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001'),
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-00000000de10','d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001')
 on conflict do nothing;
insert into public.class_members(org_id,class_id,student_id) values
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-00000000de01','00000000-0000-4000-8000-00000000de01'),
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-00000000de10','00000000-0000-4000-8000-00000000de01')
 on conflict do nothing;
-- Conflict on id only: a same-name course under another id stops the load here, not later at the course link.
insert into public.operational_courses(id,org_id,name,kind,status,restrict_teachers,default_pay_kind,default_course_levels) values
 ('0c000000-0000-4000-8000-00000000de01','11111111-1111-4111-8111-111111111111','Demo Shared Room Course','local','active',false,'regular','{python-start}'),
 ('0c000000-0000-4000-8000-00000000de02','11111111-1111-4111-8111-111111111111','Demo Course No Lessons','local','active',false,'IL','{}')
 on conflict (id) do nothing;
-- Linked before the meetings, so Class 1's meetings take the course's pay inputs (aa_new_session_course_pay).
insert into public.class_operational_courses(org_id,class_id,course_id) values
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-00000000de01','0c000000-0000-4000-8000-00000000de01'),
 ('11111111-1111-4111-8111-111111111111','c1000000-0000-4000-8000-00000000de03','0c000000-0000-4000-8000-00000000de02')
 on conflict do nothing;

-- The shared room: PK1, 16:00-17:30 Bangkok on today's weekday, weeks -2..+1, both classes, shared on booking.
-- Ids 5ede0000-...-0000000001ww (Class 1) and ...-0000000002ww (Class 2), ww = week + 2.
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,course_levels,room_share_requested)
select ('5ede0000-0000-4000-8000-000000000'||k.n||lpad((w+2)::text,2,'0'))::uuid,'11111111-1111-4111-8111-111111111111',
 k.class_id::uuid,'b1000000-0000-4000-8000-000000000001',k.teacher_id::uuid,t,t+interval '90 minutes','{python-start}',true
from (values (1,'c1000000-0000-4000-8000-00000000de01','00000000-0000-4000-8000-000000000002'),
             (2,'c1000000-0000-4000-8000-00000000de02','00000000-0000-4000-8000-000000000003')) k(n,class_id,teacher_id),
 generate_series(-2,1) w,
 lateral (select ((date_trunc('day',now() at time zone 'Asia/Bangkok')+interval '16 hours'+w*interval '7 days') at time zone 'Asia/Bangkok') t) x
on conflict (id) do nothing;

-- 14b: Demo Staff Both's own meetings, PK2 16:00-17:30 Bangkok, this week and next (ids ...0000000003ww, ww = week + 2).
-- PK2 and this teacher are free then, so neither overlap rule is touched.
insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at,course_levels)
select ('5ede0000-0000-4000-8000-0000000003'||lpad((w+2)::text,2,'0'))::uuid,'11111111-1111-4111-8111-111111111111',
 'c1000000-0000-4000-8000-00000000de10','b1000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-00000000de10',
 t,t+interval '90 minutes','{python-start}'
from generate_series(0,1) w,
 lateral (select ((date_trunc('day',now() at time zone 'Asia/Bangkok')+interval '16 hours'+w*interval '7 days') at time zone 'Asia/Bangkok') t) x
on conflict (id) do nothing;

-- Reports in the queue, all submitted.
insert into public.teaching_logs(id,org_id,session_id,author_id,lessons,guests,present,total,status,submitted_at,parent_feedback) values
 ('de710000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','5ede0000-0000-4000-8000-000000000100',
  '00000000-0000-4000-8000-000000000002','{f1000000-0000-4000-8000-000000000001}',0,1,1,'submitted',now()-interval '13 days',''),
 ('de710000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','5ede0000-0000-4000-8000-000000000201',
  '00000000-0000-4000-8000-000000000003','{f1000000-0000-4000-8000-000000000001}',0,2,2,'submitted',now()-interval '6 days',''),
 ('de710000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','5ede0000-0000-4000-8000-000000000101',
  '00000000-0000-4000-8000-000000000002','{f1000000-0000-4000-8000-000000000001}',0,1,1,'submitted',now()-interval '6 days',
  'Synthetic family note: we would like one extra practice idea for home.')
 on conflict do nothing;
insert into public.attendance(org_id,log_id,student_id,present) values
 ('11111111-1111-4111-8111-111111111111','de710000-0000-4000-8000-000000000001','00000000-0000-4000-8000-00000000de01',true),
 ('11111111-1111-4111-8111-111111111111','de710000-0000-4000-8000-000000000003','00000000-0000-4000-8000-00000000de01',true)
 on conflict do nothing;
-- The attending pupil's lesson runs during R1 and R3, so their lessons are backed by activity.
insert into public.activity_events(id,org_id,student_id,lesson_id,kind,created_at)
select ('de7a0000-0000-4000-8000-0000000001'||lpad((w+2)::text,2,'0'))::uuid,'11111111-1111-4111-8111-111111111111',
 '00000000-0000-4000-8000-00000000de01','f1000000-0000-4000-8000-000000000001','run',s.starts_at+interval '20 minutes'
from generate_series(-2,-1) w join public.sessions s on s.id=('5ede0000-0000-4000-8000-0000000001'||lpad((w+2)::text,2,'0'))::uuid
on conflict do nothing;

-- Queue: sign-ups (rule 38; synthetic email, contact, phone and nicknames).
insert into registration_private.requests(org_id,id,created_at,status,parent_email,course_id,weekdays,time_band,consent_version,
 reviewed_by,reviewed_at,linked_parent_id,linked_at) values
 ('11111111-1111-4111-8111-111111111111','de9e0000-0000-4000-8000-000000000001',now()-interval '1 day','new','demo.parent.queue@example.test',
  '0c000000-0000-4000-8000-00000000de01','{6,7}','morning','demo-consent-v1',null,null,null,null),
 ('11111111-1111-4111-8111-111111111111','de9e0000-0000-4000-8000-000000000002',now()-interval '2 days','in_review','demo.parent.review@example.test',
  '0c000000-0000-4000-8000-00000000de02','{3}','evening','demo-consent-v1','00000000-0000-4000-8000-000000000001',now()-interval '1 day',null,null),
 ('11111111-1111-4111-8111-111111111111','de9e0000-0000-4000-8000-000000000003',now()-interval '3 days','linked','demo.parent.a@example.test',
  '0c000000-0000-4000-8000-00000000de01','{6}','afternoon','demo-consent-v1','00000000-0000-4000-8000-000000000001',now()-interval '2 days',
  '00000000-0000-4000-8000-000000000006',now()-interval '2 days')
 on conflict do nothing;
-- A linked entry keeps no contact row (link_parent_registration deletes it).
insert into registration_private.contacts(request_id,contact_name,phone,phone_key) values
 ('de9e0000-0000-4000-8000-000000000001','Demo Contact','+66000000001',encode(extensions.digest('demo-phone-1','sha256'),'hex')),
 ('de9e0000-0000-4000-8000-000000000002','Demo Contact Two','+66000000002',encode(extensions.digest('demo-phone-2','sha256'),'hex'))
 on conflict do nothing;
-- Demo Pupil Waiting has no guardian link on purpose: Parent A's family view stays as seeded.
insert into registration_private.children(request_id,position,nickname,birth_year,linked_student_id) values
 ('de9e0000-0000-4000-8000-000000000001',1,'Demo Kid',2017,null),
 ('de9e0000-0000-4000-8000-000000000002',1,'Demo Kid Two',2015,null),
 ('de9e0000-0000-4000-8000-000000000003',1,'Demo Waiting',2016,'00000000-0000-4000-8000-00000000de02')
 on conflict do nothing;

-- Imports: one sealed upload. The source is a header-only synthetic CSV; its size and fingerprint are its own.
insert into import_private.import_batches(id,org_id,created_by,upload_key,source_kind,source_name,expected_bytes,expected_source_sha256,
 received_bytes,source_bytes,chunk_count,source_sha256,status,sealed_at,revision)
select 'de1b0000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001',
 'de1b0000-0000-4000-8000-000000000002','teaching_feedback_csv','demo-teaching-feedback.csv',octet_length(b),encode(extensions.digest(b,'sha256'),'hex'),
 octet_length(b),octet_length(b),1,encode(extensions.digest(b,'sha256'),'hex'),'sealed',now()-interval '1 day',1
from (select convert_to(E'session_date,class_code,lessons,present,total\n','UTF8') b) src
on conflict do nothing;
insert into import_private.import_source_chunks(org_id,batch_id,chunk_no,bytes,chunk_sha256)
select '11111111-1111-4111-8111-111111111111','de1b0000-0000-4000-8000-000000000001',0,b,encode(extensions.digest(b,'sha256'),'hex')
from (select convert_to(E'session_date,class_code,lessons,present,total\n','UTF8') b) src
on conflict do nothing;

-- Audit rows the RPCs would have written for the two rows above (IDs, a fingerprint and counts only).
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail)
select '11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001',a.action,a.entity,a.entity_id,a.detail
from (values
 ('registration.linked','registrations','de9e0000-0000-4000-8000-000000000003',
  jsonb_build_object('parent_id','00000000-0000-4000-8000-000000000006','student_ids',jsonb_build_array('00000000-0000-4000-8000-00000000de02'))),
 ('import.upload_sealed','import_batches','de1b0000-0000-4000-8000-000000000001',
  (select jsonb_build_object('source_sha256',b.source_sha256,'source_bytes',b.source_bytes,'duplicate_of',null,'redundant_chunks_released',false)
   from import_private.import_batches b where b.id='de1b0000-0000-4000-8000-000000000001'))) a(action,entity,entity_id,detail)
where not exists(select 1 from public.audit_log l where l.org_id='11111111-1111-4111-8111-111111111111' and l.action=a.action and l.entity_id=a.entity_id);

-- Fees (rule 41): made-up values only. No settings row and no finance grant: the feature stays off.
insert into fee_private.notice_versions(org_id,version) values('11111111-1111-4111-8111-111111111111','demo-notice-v1') on conflict do nothing;
insert into fee_private.codes(org_id,kind,code) values
 ('11111111-1111-4111-8111-111111111111','method','demo_transfer'),
 ('11111111-1111-4111-8111-111111111111','reversal','demo_entered_wrong'),
 ('11111111-1111-4111-8111-111111111111','differs','demo_bank_mismatch')
 on conflict do nothing;
insert into fee_private.prices(id,org_id,course_id,unit,meetings,amount,valid_from) values
 ('defe0000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','0c000000-0000-4000-8000-00000000de01','round',4,1111.00,'2026-01-01')
 on conflict do nothing;
insert into fee_private.choices(id,org_id,student_id,guardian_id,choice,notice_version,recorded_by) values
 ('defe0000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-00000000de01',
  '00000000-0000-4000-8000-000000000006',true,'demo-notice-v1','00000000-0000-4000-8000-000000000001')
 on conflict do nothing;
insert into fee_private.charges(id,org_id,chain_id,student_id,class_id,round_number,price_id,amount,status,revision,operation_id,recorded_by) values
 ('defe0000-0000-4000-8000-000000000011','11111111-1111-4111-8111-111111111111','defe0000-0000-4000-8000-000000000011','00000000-0000-4000-8000-00000000de01',
  'c1000000-0000-4000-8000-00000000de01',1,'defe0000-0000-4000-8000-000000000001',1111.00,'open',1,'defe0000-0000-4000-8000-0000000000a1','00000000-0000-4000-8000-000000000001'),
 ('defe0000-0000-4000-8000-000000000012','11111111-1111-4111-8111-111111111111','defe0000-0000-4000-8000-000000000012','00000000-0000-4000-8000-00000000de01',
  'c1000000-0000-4000-8000-00000000de01',2,'defe0000-0000-4000-8000-000000000001',1111.00,'open',1,'defe0000-0000-4000-8000-0000000000a2','00000000-0000-4000-8000-000000000001')
 on conflict do nothing;
insert into fee_private.receipts(id,org_id,charge_id,student_id,amount,received_on,method,operation_id,recorded_by) values
 ('defe0000-0000-4000-8000-000000000021','11111111-1111-4111-8111-111111111111','defe0000-0000-4000-8000-000000000011','00000000-0000-4000-8000-00000000de01',
  555.00,current_date-3,'demo_transfer','defe0000-0000-4000-8000-0000000000a3','00000000-0000-4000-8000-000000000001')
 on conflict do nothing;
commit;

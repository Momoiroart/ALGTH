-- Card 3 attendance (child_attendance): a verified parent reads present/absent for their own child's last 12 held
-- classes, newest first; cancelled and future classes are left out; only approved reports count, so a draft or a
-- sent-back report changes nothing (Q-CARD3-1 option (a)); two reports on one class count once (present if any report
-- says so). An unverified link, another parent, the child, the teacher, an admin of the same or another
-- school read none. Entirely synthetic school; transaction rollback. Relief executes.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(26);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('c4a77e00-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;
create function pg_temp.rows_for(p uuid) returns integer language sql as $$ select count(*)::integer from public.child_attendance(p) $$;

-- School k(1): k(2) teacher, k(3) admin who also teaches, k(4) parent verified for pupil k(5), k(6) parent whose link
-- to k(5) is not verified, k(7) parent verified for pupil k(8), k(13) teaching assistant. School k(9): k(10) admin who also teaches,
-- k(11) pupil, k(12) its parent.
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic attendance school'),(pg_temp.k(9),'Synthetic other school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','attend-'||n||'@example.test','{}','{}',now(),now() from unnest(array[2,3,4,5,6,7,8,10,11,12,13]) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic teacher','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic admin','active'),
 (pg_temp.k(4),pg_temp.k(1),'Synthetic parent A','active'),(pg_temp.k(5),pg_temp.k(1),'Synthetic pupil A','active'),
 (pg_temp.k(6),pg_temp.k(1),'Synthetic parent unverified','active'),(pg_temp.k(7),pg_temp.k(1),'Synthetic parent B','active'),
 (pg_temp.k(8),pg_temp.k(1),'Synthetic pupil B','active'),(pg_temp.k(10),pg_temp.k(9),'Synthetic other admin','active'),
 (pg_temp.k(11),pg_temp.k(9),'Synthetic other pupil','active'),(pg_temp.k(12),pg_temp.k(9),'Synthetic other parent','active'),
 (pg_temp.k(13),pg_temp.k(1),'Synthetic assistant','active');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'teacher'),(pg_temp.k(3),pg_temp.k(1),'admin'),
 (pg_temp.k(3),pg_temp.k(1),'teacher'),(pg_temp.k(4),pg_temp.k(1),'parent'),(pg_temp.k(5),pg_temp.k(1),'student'),
 (pg_temp.k(6),pg_temp.k(1),'parent'),(pg_temp.k(7),pg_temp.k(1),'parent'),(pg_temp.k(8),pg_temp.k(1),'student'),
 (pg_temp.k(10),pg_temp.k(9),'admin'),(pg_temp.k(10),pg_temp.k(9),'teacher'),(pg_temp.k(11),pg_temp.k(9),'student'),(pg_temp.k(12),pg_temp.k(9),'parent'),
 (pg_temp.k(13),pg_temp.k(1),'teacher');
insert into public.student_profiles(user_id,org_id,username) values(pg_temp.k(5),pg_temp.k(1),'synthetic.attend.a'),
 (pg_temp.k(8),pg_temp.k(1),'synthetic.attend.b'),(pg_temp.k(11),pg_temp.k(9),'synthetic.attend.c');
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(pg_temp.k(1),pg_temp.k(4),pg_temp.k(5),now()),
 (pg_temp.k(1),pg_temp.k(6),pg_temp.k(5),null),(pg_temp.k(1),pg_temp.k(7),pg_temp.k(8),now()),(pg_temp.k(9),pg_temp.k(12),pg_temp.k(11),now());
insert into public.classes(id,org_id,name,teacher_id,status) values(pg_temp.k(20),pg_temp.k(1),'Synthetic attendance class',pg_temp.k(2),'active'),
 (pg_temp.k(21),pg_temp.k(9),'Synthetic other class',pg_temp.k(10),'active');
insert into public.class_members(org_id,class_id,student_id) values(pg_temp.k(1),pg_temp.k(20),pg_temp.k(5)),(pg_temp.k(1),pg_temp.k(20),pg_temp.k(8)),
 (pg_temp.k(9),pg_temp.k(21),pg_temp.k(11));

-- Fourteen weekly classes held in the past (k(101) newest .. k(114) oldest), one approved report each by the teacher.
-- Pupil A is absent from k(103) only; pupil B is present at all. Class k(102) has a second approved report by the admin:
-- the teacher's says absent, the admin's says present. A cancelled past class k(150) and a future class k(151) also carry
-- an approved mark. Reports nobody has checked: on k(103) a draft by the admin and a sent-back (rejected) report by the
-- assistant both say pupil A was present; the newer held classes k(170) and k(171) have only a draft and only a
-- sent-back report.
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at)
 select pg_temp.k(100+i),pg_temp.k(1),pg_temp.k(20),pg_temp.k(2),now()-make_interval(days=>7*i),now()-make_interval(days=>7*i)+interval '90 minutes'
 from generate_series(1,14) i;
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values
 (pg_temp.k(170),pg_temp.k(1),pg_temp.k(20),pg_temp.k(2),now()-interval '1 day',now()-interval '1 day'+interval '90 minutes'),
 (pg_temp.k(171),pg_temp.k(1),pg_temp.k(20),pg_temp.k(2),now()-interval '2 days',now()-interval '2 days'+interval '90 minutes');
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status) values
 (pg_temp.k(150),pg_temp.k(1),pg_temp.k(20),pg_temp.k(2),now()-interval '3 days',now()-interval '3 days'+interval '90 minutes','cancelled'),
 (pg_temp.k(151),pg_temp.k(1),pg_temp.k(20),pg_temp.k(2),now()+interval '3 days',now()+interval '3 days'+interval '90 minutes','scheduled'),
 (pg_temp.k(160),pg_temp.k(9),pg_temp.k(21),pg_temp.k(10),now()-interval '2 days',now()-interval '2 days'+interval '90 minutes','scheduled');
insert into public.teaching_logs(id,org_id,session_id,author_id,status)
 select pg_temp.k(200+i),pg_temp.k(1),pg_temp.k(100+i),pg_temp.k(2),'approved' from generate_series(1,14) i;
insert into public.teaching_logs(id,org_id,session_id,author_id,status) values
 (pg_temp.k(300),pg_temp.k(1),pg_temp.k(102),pg_temp.k(3),'approved'),
 (pg_temp.k(250),pg_temp.k(1),pg_temp.k(150),pg_temp.k(2),'approved'),(pg_temp.k(251),pg_temp.k(1),pg_temp.k(151),pg_temp.k(2),'approved'),
 (pg_temp.k(260),pg_temp.k(9),pg_temp.k(160),pg_temp.k(10),'approved'),
 (pg_temp.k(270),pg_temp.k(1),pg_temp.k(103),pg_temp.k(3),'draft'),(pg_temp.k(271),pg_temp.k(1),pg_temp.k(103),pg_temp.k(13),'rejected'),
 (pg_temp.k(272),pg_temp.k(1),pg_temp.k(170),pg_temp.k(2),'draft'),(pg_temp.k(273),pg_temp.k(1),pg_temp.k(171),pg_temp.k(2),'rejected');
insert into public.attendance(org_id,log_id,student_id,present,comment)
 select pg_temp.k(1),pg_temp.k(200+i),pg_temp.k(5),i not in (2,3),'Synthetic staff comment' from generate_series(1,14) i;
insert into public.attendance(org_id,log_id,student_id,present)
 select pg_temp.k(1),pg_temp.k(200+i),pg_temp.k(8),true from generate_series(1,14) i;
insert into public.attendance(org_id,log_id,student_id,present) values
 (pg_temp.k(1),pg_temp.k(300),pg_temp.k(5),true),(pg_temp.k(1),pg_temp.k(250),pg_temp.k(5),true),
 (pg_temp.k(1),pg_temp.k(251),pg_temp.k(5),true),(pg_temp.k(9),pg_temp.k(260),pg_temp.k(11),true),
 (pg_temp.k(1),pg_temp.k(270),pg_temp.k(5),true),(pg_temp.k(1),pg_temp.k(271),pg_temp.k(5),true),
 (pg_temp.k(1),pg_temp.k(272),pg_temp.k(5),true),(pg_temp.k(1),pg_temp.k(273),pg_temp.k(5),true);

-- Shape: read-only definer with a fixed search path; returns no comment, note, teacher or reason; only signed-in callers.
select has_function('public','child_attendance',array['uuid'],'child_attendance(uuid) exists');
select is((select prosecdef from pg_proc where oid='public.child_attendance(uuid)'::regprocedure),true,'runs as definer');
select is((select proconfig from pg_proc where oid='public.child_attendance(uuid)'::regprocedure),array['search_path=pg_catalog'],'search path is fixed');
select is((select provolatile::text from pg_proc where oid='public.child_attendance(uuid)'::regprocedure),'s','is stable (read-only)');
select is((select proargnames from pg_proc where oid='public.child_attendance(uuid)'::regprocedure),
 array['p_student','session_id','class_id','starts_at','present'],'returns only session, class, start and present');
select ok(not has_function_privilege('anon','public.child_attendance(uuid)','execute'),'anon cannot call it');
select ok(has_function_privilege('authenticated','public.child_attendance(uuid)','execute'),'a signed-in user can call it');

-- The verified parent.
select pg_temp.as_user(pg_temp.k(4));
select is(pg_temp.rows_for(pg_temp.k(5)),12,'the parent reads the last 12 held classes');
select is((select array_agg(session_id order by n) from public.child_attendance(pg_temp.k(5)) with ordinality t(session_id,class_id,starts_at,present,n)),
 array(select pg_temp.k(100+i) from generate_series(1,12) i),'newest first; cancelled, future and unchecked-only classes left out');
select is((select present from public.child_attendance(pg_temp.k(5)) where session_id=pg_temp.k(102)),true,'two reports on one class count once, present if any says so');
select is((select present from public.child_attendance(pg_temp.k(5)) where session_id=pg_temp.k(103)),false,'an absence stays absent though a draft and a sent-back report say present');
select is((select count(*)::integer from public.child_attendance(pg_temp.k(5)) where session_id=pg_temp.k(170)),0,'a past class with only a draft report is not shown');
select is((select count(*)::integer from public.child_attendance(pg_temp.k(5)) where session_id=pg_temp.k(171)),0,'a past class with only a sent-back report is not shown');
select is((select count(*)::integer from public.child_attendance(pg_temp.k(5)) where class_id<>pg_temp.k(20)),0,'every row names the child''s class');
select is(pg_temp.rows_for(pg_temp.k(8)),0,'the parent reads nothing for another family''s child');
select is(pg_temp.rows_for(pg_temp.k(11)),0,'the parent reads nothing for a child at another school');
reset role;

-- Everyone else reads none for pupil A.
select pg_temp.as_user(pg_temp.k(6));
select is(pg_temp.rows_for(pg_temp.k(5)),0,'a parent with an unverified link reads none');
reset role;
select pg_temp.as_user(pg_temp.k(7));
select is(pg_temp.rows_for(pg_temp.k(5)),0,'another parent reads none');
select is(pg_temp.rows_for(pg_temp.k(8)),12,'that parent reads their own child');
reset role;
select pg_temp.as_user(pg_temp.k(5));
select is(pg_temp.rows_for(pg_temp.k(5)),0,'the child reads none');
reset role;
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.rows_for(pg_temp.k(5)),0,'the teacher reads none through it');
reset role;
select pg_temp.as_user(pg_temp.k(3));
select is(pg_temp.rows_for(pg_temp.k(5)),0,'an admin of the school reads none through it');
reset role;
select pg_temp.as_user(pg_temp.k(10));
select is(pg_temp.rows_for(pg_temp.k(5)),0,'an admin of another school reads none');
reset role;
select pg_temp.as_user(pg_temp.k(12));
select is(pg_temp.rows_for(pg_temp.k(5)),0,'a parent at another school reads none');
select is(pg_temp.rows_for(pg_temp.k(11)),1,'that parent reads their own child at their own school');
reset role;

-- Removing the link closes it at once.
delete from public.guardian_links where guardian_id=pg_temp.k(4) and student_id=pg_temp.k(5);
select pg_temp.as_user(pg_temp.k(4));
select is(pg_temp.rows_for(pg_temp.k(5)),0,'after the link is removed the parent reads none');
reset role;

select * from finish();
rollback;

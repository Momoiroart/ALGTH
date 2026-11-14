-- T2 P7 Classroom Today rules (20261114020000_classroom_today.sql): one tap per pupil (present / late / absent /
-- excused), the lock, the admin change with its audit row, make-up visitors counted once, homework stars, today's list,
-- and who may call what. Every refusal is checked by its reason key (the error hint). Entirely synthetic school;
-- transaction rollback. Relief executes.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(68);
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('c1a55700-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claim.sub',p::text,true);perform set_config('request.jwt.claim.role','authenticated',true);perform set_config('role','authenticated',true);end $$;
-- The reason key of the refusal, or 'none' when the call went through. A refused call leaves nothing behind.
create function pg_temp.hint_of(q text) returns text language plpgsql as $$
declare h text;
begin
 execute q; return 'none';
exception when others then get stacked diagnostics h=pg_exception_hint; return coalesce(nullif(h,''),'no hint: '||sqlerrm);
end $$;
create function pg_temp.log_of(p_session uuid,p_author uuid) returns uuid language sql as $$
 select id from public.teaching_logs where session_id=p_session and author_id=p_author $$;

-- School k(1): k(2) teacher of class A, k(3) admin, k(4) teacher of classes B and C, k(5) and k(6) pupils of class A,
-- k(7) a pupil of class B (same course as A), k(8) a pupil of class C (another course), k(11) a parent.
-- School k(9): k(10) admin.
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic classroom school'),(pg_temp.k(9),'Synthetic other school');
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','classroom-'||n||'@example.test','{}','{}',now(),now() from unnest(array[2,3,4,5,6,7,8,10,11]) n;
insert into public.profiles(id,org_id,display_name,status) values
 (pg_temp.k(2),pg_temp.k(1),'Synthetic teacher A','active'),(pg_temp.k(3),pg_temp.k(1),'Synthetic admin','active'),
 (pg_temp.k(4),pg_temp.k(1),'Synthetic teacher B','active'),(pg_temp.k(5),pg_temp.k(1),'Synthetic pupil A','active'),
 (pg_temp.k(6),pg_temp.k(1),'Synthetic pupil B','active'),(pg_temp.k(7),pg_temp.k(1),'Synthetic pupil V','active'),
 (pg_temp.k(8),pg_temp.k(1),'Synthetic pupil W','active'),(pg_temp.k(10),pg_temp.k(9),'Synthetic other admin','active'),
 (pg_temp.k(11),pg_temp.k(1),'Synthetic parent','active');
insert into public.user_roles(user_id,org_id,role) values(pg_temp.k(2),pg_temp.k(1),'teacher'),(pg_temp.k(3),pg_temp.k(1),'admin'),
 (pg_temp.k(4),pg_temp.k(1),'teacher'),(pg_temp.k(5),pg_temp.k(1),'student'),(pg_temp.k(6),pg_temp.k(1),'student'),
 (pg_temp.k(7),pg_temp.k(1),'student'),(pg_temp.k(8),pg_temp.k(1),'student'),(pg_temp.k(10),pg_temp.k(9),'admin'),
 (pg_temp.k(11),pg_temp.k(1),'parent');
insert into public.student_profiles(user_id,org_id,username) values(pg_temp.k(5),pg_temp.k(1),'synthetic.room.a'),
 (pg_temp.k(6),pg_temp.k(1),'synthetic.room.b'),(pg_temp.k(7),pg_temp.k(1),'synthetic.room.v'),(pg_temp.k(8),pg_temp.k(1),'synthetic.room.w');
insert into public.classes(id,org_id,name,teacher_id,status) values(pg_temp.k(20),pg_temp.k(1),'Synthetic class A',pg_temp.k(2),'active'),
 (pg_temp.k(21),pg_temp.k(1),'Synthetic class B',pg_temp.k(4),'active'),(pg_temp.k(22),pg_temp.k(1),'Synthetic class C',pg_temp.k(4),'active');
insert into public.operational_courses(id,org_id,name,kind) values(pg_temp.k(25),pg_temp.k(1),'Synthetic course A','local'),
 (pg_temp.k(26),pg_temp.k(1),'Synthetic course B','local');
insert into public.class_operational_courses(org_id,class_id,course_id) values(pg_temp.k(1),pg_temp.k(20),pg_temp.k(25)),
 (pg_temp.k(1),pg_temp.k(21),pg_temp.k(25)),(pg_temp.k(1),pg_temp.k(22),pg_temp.k(26));
insert into public.class_members(org_id,class_id,student_id,joined_at) values
 (pg_temp.k(1),pg_temp.k(20),pg_temp.k(5),'2026-01-01T00:00:00Z'),(pg_temp.k(1),pg_temp.k(20),pg_temp.k(6),'2026-01-01T00:00:00Z'),
 (pg_temp.k(1),pg_temp.k(21),pg_temp.k(7),'2026-01-01T00:00:00Z'),(pg_temp.k(1),pg_temp.k(22),pg_temp.k(8),'2026-01-01T00:00:00Z');
-- Class A meetings (no two overlap for the teacher): k(30) held 3 hours ago, k(35) on now, k(31) in 2 hours,
-- k(32) cancelled, k(33) a week ago with an approved report k(43) written before the four marks existed,
-- k(36) held 6 hours ago (before a pupil joined the class, tests 63-65).
insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,status) values
 (pg_temp.k(36),pg_temp.k(1),pg_temp.k(20),pg_temp.k(2),now()-interval '6 hours',now()-interval '5 hours','scheduled'),
 (pg_temp.k(30),pg_temp.k(1),pg_temp.k(20),pg_temp.k(2),now()-interval '3 hours',now()-interval '2 hours','scheduled'),
 (pg_temp.k(35),pg_temp.k(1),pg_temp.k(20),pg_temp.k(2),now()-interval '30 minutes',now()+interval '60 minutes','scheduled'),
 (pg_temp.k(31),pg_temp.k(1),pg_temp.k(20),pg_temp.k(2),now()+interval '2 hours',now()+interval '3 hours','scheduled'),
 (pg_temp.k(32),pg_temp.k(1),pg_temp.k(20),pg_temp.k(2),now()-interval '2 days',now()-interval '2 days'+interval '1 hour','cancelled'),
 (pg_temp.k(33),pg_temp.k(1),pg_temp.k(20),pg_temp.k(2),now()-interval '7 days',now()-interval '7 days'+interval '1 hour','scheduled');
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total)
 values(pg_temp.k(43),pg_temp.k(1),pg_temp.k(33),pg_temp.k(2),'approved',1,2);

-- 1-3 Shape: the eight calls are for signed-in people only; the helpers are for nobody; the stars table has RLS.
select is((select count(*)::integer from unnest(array['public.mark_attendance(uuid,uuid,text)','public.lock_attendance(uuid)',
  'public.admin_set_attendance(uuid,uuid,text,text)','public.add_visitor(uuid,uuid)','public.remove_visitor(uuid,uuid)',
  'public.find_visitors(uuid,text)','public.set_homework_stars(uuid,uuid,text,smallint)','public.classroom_today(uuid)']) f
  where has_function_privilege('authenticated',f,'execute') and not has_function_privilege('anon',f,'execute')),8,
  'the eight classroom calls run for signed-in people and not for anon');
select is((select count(*)::integer from unnest(array['public.classroom_write_checks(uuid,timestamptz)','public.recount_teaching_log(uuid)',
  'public.classroom_session_for_marking(uuid)','public.classroom_own_open_log(public.sessions)','public.attendance_sync_status()']) f
  where has_function_privilege('authenticated',f,'execute') or has_function_privilege('anon',f,'execute')),0,
  'the internal helpers cannot be called from the browser');
select ok((select relrowsecurity from pg_class where oid='public.homework_scores'::regclass),'homework_scores has row level security');

-- 4-6 Older writers send only present: the mark follows it, and present follows a new mark.
insert into public.attendance(org_id,log_id,student_id,present) values(pg_temp.k(1),pg_temp.k(43),pg_temp.k(5),true),(pg_temp.k(1),pg_temp.k(43),pg_temp.k(6),false);
select is((select string_agg(status,',' order by student_id) from public.attendance where log_id=pg_temp.k(43)),'present,absent',
  'a row written with present only gets the matching mark');
update public.attendance set present=false where log_id=pg_temp.k(43) and student_id=pg_temp.k(5);
select is((select status from public.attendance where log_id=pg_temp.k(43) and student_id=pg_temp.k(5)),'absent','changing present alone changes the mark');
update public.attendance set status='late' where log_id=pg_temp.k(43) and student_id=pg_temp.k(5);
select is((select present from public.attendance where log_id=pg_temp.k(43) and student_id=pg_temp.k(5)),true,'late counts as here');

-- 7-20 The teacher taps marks on k(30), then locks.
select pg_temp.as_user(pg_temp.k(2));
select is((public.mark_attendance(pg_temp.k(30),pg_temp.k(5),'late')).status,'draft','the first tap makes a draft report');
select is((select present||'/'||total from public.teaching_logs where id=pg_temp.log_of(pg_temp.k(30),pg_temp.k(2))),'1/2','late counts as here: 1 of 2');
select is((public.mark_attendance(pg_temp.k(30),pg_temp.k(5),'absent')).present,0,'a second tap changes the mark and the count');
select lives_ok($$select public.mark_attendance(pg_temp.k(30),pg_temp.k(5),'late')$$,'the same tap sent again after a lost reply is safe');
select is((select count(*)::integer||':'||min(status) from public.attendance where log_id=pg_temp.log_of(pg_temp.k(30),pg_temp.k(2))),'1:late',
  'one pupil, one row, the last mark');
select is(pg_temp.hint_of($$select public.mark_attendance(pg_temp.k(30),pg_temp.k(5),'here')$$),'bad-mark','a mark outside the four is refused');
select is(pg_temp.hint_of($$select public.mark_attendance(pg_temp.k(30),pg_temp.k(8),'present')$$),'not-on-list','a pupil of another class is not on the list');
select is(pg_temp.hint_of($$select public.lock_attendance(pg_temp.k(30))$$),'unmarked','the list cannot lock while a pupil has no mark');
select lives_ok($$select public.mark_attendance(pg_temp.k(30),pg_temp.k(6),'present')$$,'the last pupil gets a mark');
select isnt((public.lock_attendance(pg_temp.k(30))).attendance_locked_at,null,'every pupil has a mark, so the list locks');
select is(pg_temp.hint_of($$select public.lock_attendance(pg_temp.k(30))$$),'none','locking again answers with the same report');
select is(pg_temp.hint_of($$select public.mark_attendance(pg_temp.k(30),pg_temp.k(6),'absent')$$),'attendance-locked','after the lock a tap is refused');
select is(pg_temp.hint_of(format($$select public.save_teaching_log(%L,'{}'::text[],%L::jsonb,0,'',false,false)$$,pg_temp.k(30),
  jsonb_build_array(jsonb_build_object('student_id',pg_temp.k(5),'present',true),jsonb_build_object('student_id',pg_temp.k(6),'present',false)))),
  'attendance-locked','after the lock the report save cannot change a mark');
select is(pg_temp.hint_of(format($$select public.save_teaching_log(%L,array['Lesson 3'],%L::jsonb,0,'Synthetic note',false,false)$$,pg_temp.k(30),
  jsonb_build_array(jsonb_build_object('student_id',pg_temp.k(5),'present',true),jsonb_build_object('student_id',pg_temp.k(6),'present',true)))),
  'none','after the lock the lessons and note still save when the marks stay');

-- 21-23 The save keeps late as late and the counts.
select is((select status from public.attendance where log_id=pg_temp.log_of(pg_temp.k(30),pg_temp.k(2)) and student_id=pg_temp.k(5)),'late',
  'a save that sends present=true keeps a late mark late');
select is((select present||'/'||total||':'||(attendance_locked_at is not null) from public.teaching_logs where id=pg_temp.log_of(pg_temp.k(30),pg_temp.k(2))),
  '2/2:true','the count is 2 of 2 and the list stays locked');
select is(pg_temp.hint_of($$select public.mark_attendance(pg_temp.k(33),pg_temp.k(5),'present')$$),'report-sent','an approved report takes no taps');

-- 24-32 Make-up visitors on the class on now, k(35).
select is((select array_agg(student_id) from public.find_visitors(pg_temp.k(35),'Synthetic')),array[pg_temp.k(7)],
  'the search finds only pupils of another class on the same course');
select is((select count(*)::integer from public.find_visitors(pg_temp.k(35),'S')),0,'one letter is too short to search');
select lives_ok($$select public.add_visitor(pg_temp.k(35),pg_temp.k(7))$$,'a pupil of class B joins as a make-up visitor');
select lives_ok($$select public.add_visitor(pg_temp.k(35),pg_temp.k(7))$$,'adding the same visitor again is safe');
select is((select count(*)::integer||':'||bool_and(visitor) from public.attendance where log_id=pg_temp.log_of(pg_temp.k(35),pg_temp.k(2)) and student_id=pg_temp.k(7)),
  '1:true','the visitor is on the list once');
select is((select present||'/'||total from public.teaching_logs where id=pg_temp.log_of(pg_temp.k(35),pg_temp.k(2))),'1/3','the visitor is counted once: 1 of 3');
select is(pg_temp.hint_of($$select public.add_visitor(pg_temp.k(35),pg_temp.k(5))$$),'already-member','a pupil of this class is not a visitor');
select is(pg_temp.hint_of($$select public.add_visitor(pg_temp.k(35),pg_temp.k(8))$$),'other-course','a pupil of another course is refused');
select is((public.mark_attendance(pg_temp.k(35),pg_temp.k(7),'late')).total,3,'a visitor takes a mark and stays counted once');

-- 33-34 Today's list: each pupil once, the visitor flagged, the caller's own report.
select is((select jsonb_array_length(x->'pupils')||':'||(x->>'own')||':'||(x->>'locked')
  ||':'||(select string_agg(p->>'visitor',',' order by p->>'display_name') from jsonb_array_elements(x->'pupils') p)
  from (select public.classroom_today(pg_temp.k(35)) x) t),'3:true:false:false,false,true','today''s list has the two pupils and the visitor once each');
select is((select p->>'status' from jsonb_array_elements(public.classroom_today(pg_temp.k(35))->'pupils') p where p->>'student_id'=pg_temp.k(7)::text),'late',
  'the list shows the visitor''s mark');

-- 35-46 Homework stars.
select is(public.set_homework_stars(pg_temp.k(35),pg_temp.k(5),'hw.1',3::smallint)->>'stars','3','three stars are saved');
select is(pg_temp.hint_of($$select public.set_homework_stars(pg_temp.k(35),pg_temp.k(5),'hw.1',4::smallint)$$),'bad-stars','four stars are refused');
select is(pg_temp.hint_of($$select public.set_homework_stars(pg_temp.k(35),pg_temp.k(5),'hw.1',0::smallint)$$),'bad-stars','zero stars are refused');
select is(pg_temp.hint_of($$select public.set_homework_stars(pg_temp.k(35),pg_temp.k(5),'HW 1',2::smallint)$$),'bad-task','a task name with spaces is refused');
select is(pg_temp.hint_of($$select public.set_homework_stars(pg_temp.k(35),pg_temp.k(8),'hw.1',2::smallint)$$),'not-on-list','a pupil not on the list gets no stars');
select is((select p->'stars'->>'hw.1' from jsonb_array_elements(public.classroom_today(pg_temp.k(35))->'pupils') p where p->>'student_id'=pg_temp.k(5)::text),'3',
  'today''s list shows the stars');
select is(public.set_homework_stars(pg_temp.k(35),pg_temp.k(5),'hw.1',null)->>'stars',null,'no stars clears the score');
select is((select count(*)::integer from public.homework_scores where session_id=pg_temp.k(35) and student_id=pg_temp.k(5)),0,'a cleared score leaves no row (not graded)');
select is((select count(*)::integer from generate_series(1,20) i, lateral public.set_homework_stars(pg_temp.k(35),pg_temp.k(6),'t'||i,1::smallint) r),20,
  'twenty homework tasks fit in one meeting');
select is(pg_temp.hint_of($$select public.set_homework_stars(pg_temp.k(35),pg_temp.k(6),'t21',1::smallint)$$),'too-many-tasks','a twenty-first task is refused');
select lives_ok($$select public.remove_visitor(pg_temp.k(35),pg_temp.k(7))$$,'the visitor is taken off today''s list');
select is((select present||'/'||total from public.teaching_logs where id=pg_temp.log_of(pg_temp.k(35),pg_temp.k(2))),'0/2','the counts drop back to the class');

-- 47-52 Who may not: another teacher, a parent, another school; future and cancelled meetings.
select pg_temp.as_user(pg_temp.k(4));
select is(pg_temp.hint_of($$select public.mark_attendance(pg_temp.k(30),pg_temp.k(5),'present')$$),'no-access','a teacher of another class cannot mark');
select is((select count(*)::integer from public.homework_scores where session_id=pg_temp.k(35)),0,'a teacher of another class reads no stars');
select pg_temp.as_user(pg_temp.k(11));
select is(pg_temp.hint_of($$select public.classroom_today(pg_temp.k(35))$$),'no-access','a parent cannot read the list');
select pg_temp.as_user(pg_temp.k(10));
select is(pg_temp.hint_of($$select public.classroom_today(pg_temp.k(35))$$),'no-access','an admin of another school cannot read the list');
select pg_temp.as_user(pg_temp.k(2));
select is(pg_temp.hint_of($$select public.mark_attendance(pg_temp.k(31),pg_temp.k(5),'present')$$)||','
  ||pg_temp.hint_of($$select public.mark_attendance(pg_temp.k(32),pg_temp.k(5),'present')$$),'not-started,cancelled',
  'a meeting more than 15 minutes away, or cancelled, takes no marks');
select is(pg_temp.hint_of(format($$select public.admin_set_attendance(%L,%L,'absent','Synthetic reason')$$,pg_temp.log_of(pg_temp.k(30),pg_temp.k(2)),pg_temp.k(6))),
  'no-access','a teacher cannot use the admin change');

-- 53-58 The admin change after the lock, with one audit row each.
select pg_temp.as_user(pg_temp.k(3));
select is((select (x->>'own')||':'||(x->>'locked') from (select public.classroom_today(pg_temp.k(30)) x) t),'false:true','the admin sees the teacher''s locked list, read only');
select is(pg_temp.hint_of(format($$select public.admin_set_attendance(%L,%L,'absent','  ')$$,pg_temp.log_of(pg_temp.k(30),pg_temp.k(2)),pg_temp.k(6))),
  'reason-missing','the admin change needs a reason');
select is((public.admin_set_attendance(pg_temp.log_of(pg_temp.k(30),pg_temp.k(2)),pg_temp.k(6),'absent','Synthetic reason')).present,1,
  'the admin changes a locked mark and the count follows');
select lives_ok(format($$select public.admin_set_attendance(%L,%L,'absent','Synthetic reason')$$,pg_temp.log_of(pg_temp.k(30),pg_temp.k(2)),pg_temp.k(6)),
  'the same change again is safe');
select is(pg_temp.hint_of(format($$select public.admin_set_attendance(%L,%L,'present','Synthetic reason')$$,pg_temp.k(43),pg_temp.k(5)))||','
  ||pg_temp.hint_of(format($$select public.admin_set_attendance(%L,%L,'excused','Synthetic reason')$$,pg_temp.k(43),pg_temp.k(5))),'none,paid-count',
  'on an approved report late may become present, but nothing that moves the paid count');
reset role;
select is((select count(*)::integer||':'||min(detail->>'before')||'>'||min(detail->>'after')||':'||min(detail->>'reason') from public.audit_log
  where action='attendance.changed' and entity_id=pg_temp.log_of(pg_temp.k(30),pg_temp.k(2))::text||':'||pg_temp.k(6)::text),'1:present>absent:Synthetic reason',
  'one audit row with before, after and the reason; the repeat wrote none');

-- 59 (Relief fix 1) An admin who wrote the report cannot change its marks after the lock.
insert into public.teaching_logs(id,org_id,session_id,author_id,status,present,total)
 values(pg_temp.k(44),pg_temp.k(1),pg_temp.k(36),pg_temp.k(3),'draft',0,0);
select pg_temp.as_user(pg_temp.k(3));
select is(pg_temp.hint_of(format($$select public.admin_set_attendance(%L,%L,'present','Synthetic reason')$$,pg_temp.k(44),pg_temp.k(5))),
  'own-report','an admin cannot change the marks of their own report');

-- 60-64 (Relief fix 2) A pupil marked, then taken out of the class: the counts and the locked save do not break.
select pg_temp.as_user(pg_temp.k(2));
select lives_ok($$select public.mark_attendance(pg_temp.k(35),pg_temp.k(6),'present')$$,'pupil B is marked present in the meeting on now');
reset role;
delete from public.class_members where org_id=pg_temp.k(1) and class_id=pg_temp.k(20) and student_id=pg_temp.k(6);
select pg_temp.as_user(pg_temp.k(2));
select is((select present||'/'||total from public.mark_attendance(pg_temp.k(35),pg_temp.k(5),'present')),'1/1',
  'once pupil B is taken out of the class, their old mark is counted on neither side');
select is(pg_temp.hint_of(format($$select public.save_teaching_log(%L,array['Lesson 3'],%L::jsonb,0,'Synthetic note',false,false)$$,pg_temp.k(30),
  jsonb_build_array(jsonb_build_object('student_id',pg_temp.k(5),'present',true)))),'none',
  'the locked list still saves with the pupils still in the class');
-- A second statement, so it reads the report after the save (one statement sees the row as it was before).
select is((select present||'/'||total from public.teaching_logs where id=pg_temp.log_of(pg_temp.k(30),pg_temp.k(2))),'1/1',
  'after that save the report counts 1 of 1');
select pg_temp.as_user(pg_temp.k(3));
select is(pg_temp.hint_of(format($$select public.admin_set_attendance(%L,%L,'present','Synthetic reason')$$,pg_temp.log_of(pg_temp.k(35),pg_temp.k(2)),pg_temp.k(6))),
  'not-on-list','an admin cannot change the old mark of a pupil taken out of the class');

-- 65-68 (Relief fix 3) Pupil B joins the class again now, after k(36) ended: they can come in to k(36) as a visitor.
reset role;
insert into public.class_members(org_id,class_id,student_id,joined_at) values(pg_temp.k(1),pg_temp.k(20),pg_temp.k(6),now());
select pg_temp.as_user(pg_temp.k(2));
select is((select array_agg(student_id) from public.find_visitors(pg_temp.k(36),'synthetic.room.b')),array[pg_temp.k(6)],
  'the search finds a pupil who joined the class after the meeting');
select lives_ok($$select public.add_visitor(pg_temp.k(36),pg_temp.k(6))$$,'they come in as a make-up visitor');
select is((select present||'/'||total from public.teaching_logs where id=pg_temp.log_of(pg_temp.k(36),pg_temp.k(2))),'1/2',
  'counted once: pupil A on the list, pupil B as the visitor here');
select is((select count(*)::integer||':'||bool_and((p->>'visitor')::boolean) from jsonb_array_elements(public.classroom_today(pg_temp.k(36))->'pupils') p
  where p->>'student_id'=pg_temp.k(6)::text),'1:true',
  'today''s list shows them once, as a visitor');

select * from finish();
rollback;

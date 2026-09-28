begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- 082000 (Owner decision): an admin may decline a teacher's urgent class with a reason. Everything rolls back.
-- Seed people: 1 admin A, 2 teacher of class A, 3 teacher of other class, 8 admin B.
select has_column('public','classes','declined_at','classes record when a class was declined');
select has_column('public','classes','decline_reason','classes record why');
select has_trigger('public','classes','guard_class_decline','decline guard exists');
select ok(not has_function_privilege('authenticated','public.decline_urgent_class_for_current_admin(uuid,text)','execute')
 and not has_function_privilege('service_role','public.decline_urgent_class_for_current_admin(uuid,text)','execute')
 and not has_function_privilege('anon','public.decline_urgent_class_for_current_admin(uuid,text)','execute'),'the decline helper is private (GPT wrapper only)');
select ok(not has_function_privilege('authenticated','public.guard_class_decline()','execute'),'the guard function is private');
select is((select count(*)::integer from public.classes where declined_at is not null),0,'no class starts declined');

create temp table ids(label text primary key, id uuid) on commit drop;
grant select on ids to authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
insert into ids values('u', public.create_urgent_class_for_current_teacher('Synthetic decline U'));
insert into ids values('v', public.create_urgent_class_for_current_teacher('Synthetic decline V'));

-- Who may decline, and with what reason.
select throws_ok($$select public.decline_urgent_class_for_current_admin((select id from ids where label='u'),'Not needed')$$,'42501','Admin required','a teacher cannot decline');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
select throws_ok($$select public.decline_urgent_class_for_current_admin((select id from ids where label='u'),'Not needed')$$,'42501','Class access denied','another school''s admin cannot decline');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select throws_ok($$select public.decline_urgent_class_for_current_admin((select id from ids where label='u'),'   ')$$,'22023','Invalid decline reason','a blank reason is refused');
select throws_ok($$select public.decline_urgent_class_for_current_admin((select id from ids where label='u'),repeat('x',501))$$,'22023','Invalid decline reason','a reason over 500 characters is refused');
select throws_ok($$select public.decline_urgent_class_for_current_admin((select id from ids where label='u'),'bad'||chr(7)||'bell')$$,'22023','Invalid decline reason','control characters are refused');
select throws_ok($$select public.decline_urgent_class_for_current_admin('c1000000-0000-4000-8000-000000000001','Not needed')$$,'55000','Class is not waiting for review','a confirmed or admin-made class cannot be declined');

-- The decline itself.
select lives_ok($$select public.decline_urgent_class_for_current_admin((select id from ids where label='u'),'  Duplicate of the Monday class.'||chr(13)||chr(10)||'Report it there.  ')$$,'an admin declines a pending urgent class');
select is((select row(status,needs_admin_review,declined_by,decline_reason)::text from public.classes where id=(select id from ids where label='u')),
 row('archived',true,'00000000-0000-4000-8000-000000000001'::uuid,'Duplicate of the Monday class.'||chr(13)||chr(10)||'Report it there.')::text,
 'declined: archived, still unconfirmed, admin and trimmed reason recorded (line breaks kept)');
select ok((select declined_at is not null from public.classes where id=(select id from ids where label='u')),'decline time recorded');
select is((select row(actor_id,detail->>'teacher_id',detail->>'status_before',detail->>'reason')::text from public.audit_log where action='class.urgent_declined' and entity_id=(select id::text from ids where label='u')),
 row('00000000-0000-4000-8000-000000000001'::uuid,'00000000-0000-4000-8000-000000000002','active','Duplicate of the Monday class.'||chr(13)||chr(10)||'Report it there.')::text,
 'one audit row names the admin, the teacher, the old status and the reason');
select is((select count(*)::integer from public.audit_log where action='class.urgent_confirmed' and entity_id=(select id::text from ids where label='u')),0,'a decline is never audited as a confirmation');
select throws_ok($$select public.decline_urgent_class_for_current_admin((select id from ids where label='u'),'Again')$$,'55000','Class already declined','a class is declined only once');

-- A declined class is closed: no confirm, reopen, re-assign or rewrite, even for an admin through RLS.
set local role authenticated;
select throws_ok($$update public.classes set needs_admin_review=false where id=(select id from ids where label='u')$$,'55000','Declined class is closed','an admin cannot confirm a declined class');
select throws_ok($$update public.classes set status='active' where id=(select id from ids where label='u')$$,'55000','Declined class is closed','an admin cannot reopen a declined class');
select throws_ok($$update public.classes set teacher_id='00000000-0000-4000-8000-000000000003' where id=(select id from ids where label='u')$$,'55000','Declined class is closed','a declined class cannot be re-assigned');
select throws_ok($$update public.classes set decline_reason='Changed' where id=(select id from ids where label='u')$$,'55000','Declined class is closed','the reason cannot be rewritten');
select lives_ok($$update public.classes set name='Synthetic decline U (renamed)' where id=(select id from ids where label='u')$$,'renaming stays possible');
-- The decline fields are written only by the helper (or owner-level wrapper), never by a plain admin update or insert.
select throws_ok($$update public.classes set status='archived',declined_at=now(),declined_by='00000000-0000-4000-8000-000000000001',decline_reason='Direct' where id=(select id from ids where label='v')$$,
 '42501','Use the decline function','a plain admin update cannot decline');
select throws_ok($$insert into public.classes(org_id,name,teacher_id,status,needs_admin_review,declined_at,declined_by,decline_reason) values('11111111-1111-4111-8111-111111111111','Synthetic pre-declined','00000000-0000-4000-8000-000000000002','archived',true,now(),'00000000-0000-4000-8000-000000000001','Direct')$$,
 '42501','Use the decline function','a class cannot be inserted already declined');
reset role;
select is((select row(status,needs_admin_review,declined_at)::text from public.classes where id=(select id from ids where label='v')),row('active',true,null::timestamptz)::text,'the other pending class is untouched');
-- Owner-level code still has to respect the state rules.
select throws_ok($$update public.classes set status='archived',declined_at=now(),declined_by='00000000-0000-4000-8000-000000000001',decline_reason='x' where id='c1000000-0000-4000-8000-000000000001'$$,
 '23514',null,'a confirmed class can never carry decline fields');

-- What the teacher sees: the declined class row (name, reason) for history, and nothing inside it.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((select decline_reason from public.classes where id=(select id from ids where label='u')),'Duplicate of the Monday class.'||chr(13)||chr(10)||'Report it there.','the class teacher reads the declined class and its reason');
select ok(not public.teaches_class((select id from ids where label='u')) and not public.teacher_manages_roster((select id from ids where label='u')),'the teacher no longer teaches or manages the declined class');
select ok(not public.can_view_class((select id from ids where label='u')),'roster, lessons and progress of the declined class stay closed');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
set local role authenticated;
select is((select count(*)::integer from public.classes where id=(select id from ids where label='u')),0,'another teacher cannot see the declined class');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is((select count(*)::integer from public.classes where id=(select id from ids where label='u')),1,'the admin still sees the declined class');
reset role;

select * from finish();
rollback;

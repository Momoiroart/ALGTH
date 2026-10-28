-- P4 synthetic setup: Relief runs this file; everything rolls back.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('87161000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic setup school'),(pg_temp.k(2),'Synthetic other school');
insert into auth.users(id,aud,role,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','setup-'||n||'@example.test',now(),'{}','{}',now(),now() from generate_series(3,8) n;
insert into public.profiles(id,org_id,display_name,status)
 select pg_temp.k(n),case when n=8 then pg_temp.k(2) else pg_temp.k(1) end,'Synthetic person '||n,case when n=7 then 'frozen' else 'active' end from generate_series(3,8) n;
insert into public.user_roles(user_id,org_id,role) values
 (pg_temp.k(3),pg_temp.k(1),'admin'),(pg_temp.k(4),pg_temp.k(1),'teacher'),(pg_temp.k(5),pg_temp.k(1),'parent'),
 (pg_temp.k(6),pg_temp.k(1),'student'),(pg_temp.k(7),pg_temp.k(1),'parent'),(pg_temp.k(8),pg_temp.k(2),'parent');
insert into public.student_profiles(user_id,org_id,username) values(pg_temp.k(6),pg_temp.k(1),'setup.existing');
create function pg_temp.cls(n int,platform text default 'ours') returns jsonb language sql as $$
 select jsonb_build_object('id',pg_temp.k(n),'setup_row_count',case when n=41 then 3 when n=71 then 0 else 1 end,'name','Synthetic class '||n,'teacher_id',pg_temp.k(4),'code','setup-'||n,'branch','Samyan','learning_platform',platform,'starts_on',null,'ends_on',null) $$;
select ok(not has_function_privilege('authenticated','public.begin_class_setup(uuid,uuid,text,uuid,jsonb)','execute'),'browser cannot claim a service setup');
select ok(not has_function_privilege('anon','public.class_setup_account(uuid,uuid,uuid,text,text,boolean)','execute'),'anonymous account lookup forbidden');
select ok(not has_table_privilege('authenticated','public.class_setup_rows','select'),'private setup ownership rows not exposed to browser');
select ok((select relrowsecurity from pg_class where oid='public.class_setup_requests'::regclass),'requests have RLS');
select ok((select relrowsecurity from pg_class where oid='public.class_setup_rows'::regclass),'rows have RLS');
select throws_ok($$select public.preflight_class_setup(pg_temp.k(4),pg_temp.k(10),repeat('a',64),pg_temp.cls(11),'[]')$$,'42501','Admin required','teacher cannot preflight');
select is(public.preflight_class_setup(pg_temp.k(3),pg_temp.k(10),repeat('a',64),pg_temp.cls(11),jsonb_build_array(jsonb_build_object('row_id',pg_temp.k(20),'email','setup-6@example.test','key','pupil:'||pg_temp.k(20)::text,'parent',false)))#>>'{rows,0,code}','username_unavailable','existing pupil identity is not adopted');
select is((select count(*) from public.class_setup_requests where org_id=pg_temp.k(1)),0::bigint,'preflight conflict creates no receipt');
select is((select count(*) from public.classes where id=pg_temp.k(11)),0::bigint,'preflight conflict creates no class');
select is(public.preflight_class_setup(pg_temp.k(3),pg_temp.k(10),repeat('a',64),pg_temp.cls(11),jsonb_build_array(jsonb_build_object('row_id',pg_temp.k(20),'email','setup-8@example.test','key','parent:any','parent',true)))#>>'{rows,0,code}','parent_unavailable','other-school parent is not exposed or adopted');
select lives_ok($$select public.begin_class_setup(pg_temp.k(3),pg_temp.k(10),repeat('a',64),pg_temp.k(12),pg_temp.cls(11))$$,'admin starts setup');
select throws_ok($$select public.begin_class_setup(pg_temp.k(3),pg_temp.k(10),repeat('a',64),pg_temp.k(13),pg_temp.cls(11))$$,'55P03','Setup busy','second worker cannot share a live lease');
select throws_ok($$select public.preflight_class_setup(pg_temp.k(3),pg_temp.k(10),repeat('b',64),pg_temp.cls(11),'[]')$$,'40001','Setup changed','changed request hash refused');
select is(public.class_setup_account(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),'setup-5@example.test','parent:any',true)->>'created','false','existing eligible parent is reusable without new credentials');
select throws_ok($$select public.class_setup_account(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),'setup-4@example.test','parent:any',true)$$,'42501','Account not eligible','staff may not become parents');
select throws_ok($$select public.class_setup_account(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),'setup-7@example.test','parent:any',true)$$,'42501','Account not eligible','frozen parent rejected');
-- Auth creation is mocked only by synthetic auth.users rows, as in existing account tests.
insert into auth.users(id,aud,role,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 values(pg_temp.k(30),'authenticated','authenticated','setup.new@students.example.test',now(),jsonb_build_object('class_setup_request',pg_temp.k(10)::text,'class_setup_actor',pg_temp.k(3)::text,'class_setup_org',pg_temp.k(1)::text,'class_setup_key','pupil:'||pg_temp.k(20)::text),'{}',now(),now());
select is(public.class_setup_account(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),'setup.new@students.example.test','pupil:'||pg_temp.k(20)::text,false)->>'user_id',pg_temp.k(30)::text,'lost Auth reply is recovered by ownership metadata');
select throws_ok($$select public.class_setup_account(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),'setup.new@students.example.test','pupil:another',false)$$,'42501','Account not eligible','email alone never establishes ownership');
-- O35 part 1: a parent link needs that family's stored tick naming this exact child.
select ok(not has_function_privilege('authenticated','public.record_class_setup_consents(uuid,uuid,uuid,text,jsonb)','execute'),'browser cannot store a family tick');
select ok(not has_table_privilege('authenticated','public.class_setup_family_consents','select'),'family ticks not exposed to browser');
select ok(not has_table_privilege('service_role','public.class_setup_family_consents','insert'),'service cannot forge a family tick directly');
select ok((select relrowsecurity from pg_class where oid='public.class_setup_family_consents'::regclass),'family ticks have RLS');
select throws_ok($$select public.finish_class_setup_row(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),pg_temp.k(20),pg_temp.k(30),'Synthetic new pupil','setup.new',pg_temp.k(5),'parent:any','synthetic-v1')$$,'22023','Consent required','no family tick, no parent link');
select is((select count(*) from public.class_members where class_id=pg_temp.k(11)),0::bigint,'refused row leaves no pupil membership');
select lives_ok($$select public.record_class_setup_consents(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),'synthetic-v1',jsonb_build_array(jsonb_build_object('parent_key','parent:other','row_ids',jsonb_build_array(pg_temp.k(21)))))$$,'tick for another child is stored');
select throws_ok($$select public.finish_class_setup_row(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),pg_temp.k(20),pg_temp.k(30),'Synthetic new pupil','setup.new',pg_temp.k(5),'parent:other','synthetic-v1')$$,'22023','Consent required','a tick for another child does not cover this child');
select throws_ok($$select public.record_class_setup_consents(pg_temp.k(4),pg_temp.k(10),pg_temp.k(12),'synthetic-v1',jsonb_build_array(jsonb_build_object('parent_key','parent:any','row_ids',jsonb_build_array(pg_temp.k(20)))))$$,'42501','Admin required','teacher cannot store a tick');
select throws_ok($$select public.record_class_setup_consents(pg_temp.k(3),pg_temp.k(10),pg_temp.k(13),'synthetic-v1',jsonb_build_array(jsonb_build_object('parent_key','parent:any','row_ids',jsonb_build_array(pg_temp.k(20)))))$$,'40001','Setup lease expired','tick needs the live setup lease');
select throws_ok($$select public.record_class_setup_consents(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),'synthetic-v1',jsonb_build_array(jsonb_build_object('parent_key','parent:any','row_ids',jsonb_build_array(pg_temp.k(20),pg_temp.k(20)))))$$,'22023','Invalid consent','duplicate child in one tick refused');
select throws_ok($$select public.record_class_setup_consents(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),'synthetic-v1',jsonb_build_array(jsonb_build_object('parent_key','someone','row_ids',jsonb_build_array(pg_temp.k(20)))))$$,'22023','Invalid consent','tick must name a parent key');
select lives_ok($$select public.record_class_setup_consents(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),'synthetic-v1',jsonb_build_array(jsonb_build_object('parent_key','parent:any','row_ids',jsonb_build_array(pg_temp.k(20)))))$$,'family tick stored under the lease');
select lives_ok($$select public.record_class_setup_consents(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),'synthetic-v1',jsonb_build_array(jsonb_build_object('parent_key','parent:any','row_ids',jsonb_build_array(pg_temp.k(20)))))$$,'same tick replays safely');
select throws_ok($$select public.record_class_setup_consents(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),'synthetic-v1',jsonb_build_array(jsonb_build_object('parent_key','parent:any','row_ids',jsonb_build_array(pg_temp.k(20),pg_temp.k(22)))))$$,'40001','Setup changed','a replay cannot widen a tick');
select throws_ok($$select public.record_class_setup_consents(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),'synthetic-v2',jsonb_build_array(jsonb_build_object('parent_key','parent:any','row_ids',jsonb_build_array(pg_temp.k(20)))))$$,'40001','Setup changed','a replay cannot change the notice version');
select is((select count(*) from public.class_setup_family_consents where request_id=pg_temp.k(10) and parent_key='parent:any'),1::bigint,'one stored tick per family');
select ok(exists(select 1 from public.class_setup_family_consents where request_id=pg_temp.k(10) and parent_key='parent:any' and row_ids=array[pg_temp.k(20)]
 and consent_version='synthetic-v1' and actor_id=pg_temp.k(3) and confirmed_at is not null),'tick records parent key, children, notice, admin and time');
select throws_ok($$select public.finish_class_setup_row(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),pg_temp.k(20),pg_temp.k(30),'Synthetic new pupil','setup.new',pg_temp.k(5),'parent:any','synthetic-v2')$$,'22023','Consent required','tick for another notice version does not count');
select lives_ok($$select public.finish_class_setup_row(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),pg_temp.k(20),pg_temp.k(30),'Synthetic new pupil','setup.new',pg_temp.k(5),'parent:any','synthetic-v1')$$,'creates pupil and links existing parent atomically');
select is((select count(*) from public.class_members where class_id=pg_temp.k(11) and student_id=pg_temp.k(30)),1::bigint,'one pupil membership');
select is((select count(*) from public.guardian_links where guardian_id=pg_temp.k(5) and student_id=pg_temp.k(30)),1::bigint,'one guardian link');
select lives_ok($$select public.finish_class_setup_row(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),pg_temp.k(20),pg_temp.k(30),'Synthetic new pupil','setup.new',pg_temp.k(5),'parent:any','synthetic-v1')$$,'same row replays without inserting duplicates');
select is((select count(*) from public.audit_log where action='parent.direct_linked' and entity_id=pg_temp.k(30)::text),1::bigint,'retry does not duplicate direct-link audit');
select is((select detail->>'consent_version' from public.audit_log where action='parent.direct_linked' and entity_id=pg_temp.k(30)::text),'synthetic-v1','approved consent version is recorded');
select public.end_class_setup(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12));
select is(public.begin_class_setup(pg_temp.k(3),pg_temp.k(10),repeat('a',64),pg_temp.k(13),pg_temp.cls(11))#>>'{rows,0,parent_status}','existing','lost complete response is replayable');
select throws_ok($$select public.class_setup_account(pg_temp.k(3),pg_temp.k(10),pg_temp.k(12),'setup-5@example.test','parent:any',true)$$,'40001','Setup lease expired','old worker loses authority after lease replacement');
-- A roster-only pupil remains banned and username-free, but can have the specifically receipted parent.
select public.begin_class_setup(pg_temp.k(3),pg_temp.k(40),repeat('c',64),pg_temp.k(42),pg_temp.cls(41,'algonova'));
insert into auth.users(id,aud,role,email,banned_until,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 values(pg_temp.k(50),'authenticated','authenticated',pg_temp.k(51)::text||'@nologin.algorithmics.invalid',now()+interval '100 years',
 jsonb_build_object('account_kind','nonlogin','class_setup_request',pg_temp.k(40)::text,'class_setup_actor',pg_temp.k(3)::text,'class_setup_org',pg_temp.k(1)::text,'class_setup_key','pupil:'||pg_temp.k(51)::text),'{}',now(),now());
insert into auth.users(id,aud,role,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 values(pg_temp.k(52),'authenticated','authenticated','setup.new.parent@example.test',now(),
 jsonb_build_object('class_setup_request',pg_temp.k(40)::text,'class_setup_actor',pg_temp.k(3)::text,'class_setup_org',pg_temp.k(1)::text,'class_setup_key','parent:new'),'{}',now(),now());
select public.record_class_setup_consents(pg_temp.k(3),pg_temp.k(40),pg_temp.k(42),'synthetic-v1',jsonb_build_array(jsonb_build_object('parent_key','parent:new','row_ids',jsonb_build_array(pg_temp.k(51)))));
select lives_ok($$select public.finish_class_setup_row(pg_temp.k(3),pg_temp.k(40),pg_temp.k(42),pg_temp.k(51),pg_temp.k(50),'Synthetic roster pupil',null,pg_temp.k(52),'parent:new','synthetic-v1')$$,'receipted no-login parent link succeeds');
select is((select must_change_password from public.profiles where id=pg_temp.k(52)),true,'new parent must change the temporary password');
select is((select must_change_password from public.profiles where id=pg_temp.k(5)),false,'existing parent password flag remains unchanged');
select is((select status from public.profiles where id=pg_temp.k(50)),'roster_only','no login is granted to the pupil');
select is((select username from public.student_profiles where user_id=pg_temp.k(50)),null::text,'no-login username remains null');
select ok(public.is_nologin_auth_user(pg_temp.k(50)),'no-login Auth ban is preserved');
select throws_ok($$insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(pg_temp.k(1),pg_temp.k(7),pg_temp.k(50),now())$$,'42501','Login not available','no-login child cannot receive an unrelated unreceipted link');
-- Parent self-service extends only eligibility. Existing staff checks/locks/rate limiting stay unchanged.
select is(public.own_password_staff_org(pg_temp.k(5)),pg_temp.k(1),'active parent eligible for own password');
select is(public.own_password_staff_org(pg_temp.k(7)),null::uuid,'frozen parent cannot change password');
select is(public.own_password_staff_org(pg_temp.k(6)),null::uuid,'student cannot use adult own-password path');
select is(public.own_password_staff_org(pg_temp.k(8)),pg_temp.k(2),'other-school parent resolves only its own school');
select is(public.own_password_staff_org(pg_temp.k(4)),pg_temp.k(1),'teacher eligibility unchanged');
select is(public.own_password_staff_org(pg_temp.k(3)),pg_temp.k(1),'admin eligibility unchanged');
-- Service code cannot forge or mutate the permission-bearing receipts.
select ok(not has_table_privilege('service_role','public.class_setup_rows','insert'),'service cannot mint setup-link receipts');
select ok(not has_table_privilege('service_role','public.class_setup_rows','update'),'service cannot alter setup-link receipts');
select ok(not has_table_privilege('service_role','public.class_setup_requests','insert'),'service cannot forge setup requests');
select ok(not has_table_privilege('service_role','public.class_setup_requests','update'),'service cannot replace setup actor/lease');
select ok(not has_function_privilege('authenticated','public.release_class_setup_orphans(uuid,uuid)','execute'),'browser cannot select recovery Auth IDs');
-- An existing verified link can have metadata updated without minting another relationship.
update public.class_setup_rows set link_txid=txid_current()-1 where student_id=pg_temp.k(50);
select lives_ok($$update public.guardian_links set verified_at=clock_timestamp() where guardian_id=pg_temp.k(52) and student_id=pg_temp.k(50)$$,'unchanged direct-link identity remains editable in a later transaction');
select throws_ok($$update public.guardian_links set guardian_id=pg_temp.k(7) where guardian_id=pg_temp.k(52) and student_id=pg_temp.k(50)$$,'42501','Login not available','metadata update exception cannot change guardian identity');
-- A historical receipt alone no longer permits another no-login link insertion.
delete from public.guardian_links where guardian_id=pg_temp.k(52) and student_id=pg_temp.k(50);
update public.class_setup_rows set link_txid=txid_current()-1 where student_id=pg_temp.k(50);
select throws_ok($$insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values(pg_temp.k(1),pg_temp.k(52),pg_temp.k(50),now())$$,'42501','Login not available','historical receipt cannot mint a link outside its finalization transaction');
-- Replacement cards for parent-only accounts share staff reset guards.
select lives_ok($$select public.mark_staff_password_temporary(pg_temp.k(3),pg_temp.k(5))$$,'admin can replace active parent card');
select is((select must_change_password from public.profiles where id=pg_temp.k(5)),true,'replacement parent card forces password change');
select lives_ok($$select public.mark_staff_password_temporary(pg_temp.k(3),pg_temp.k(7))$$,'admin can replace frozen parent card without resuming');
select is((select status from public.profiles where id=pg_temp.k(7)),'frozen','replacement card does not resume parent');
select throws_ok($$select public.mark_staff_password_temporary(pg_temp.k(3),pg_temp.k(8))$$,'42501','Account access denied','cross-school parent card denied');
select throws_ok($$select public.mark_staff_password_temporary(pg_temp.k(3),pg_temp.k(6))$$,'42501','Account access denied','student card is not an adult reset');
select lives_ok($$select public.mark_staff_password_temporary(pg_temp.k(3),pg_temp.k(4))$$,'existing teacher card reset preserved');
-- Only aged unprofiled accounts from this administrator's expired request may be released.
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','setup-orphan-'||n||'@example.test',
 jsonb_build_object('class_setup_request',pg_temp.k(40)::text,'class_setup_actor',pg_temp.k(3)::text,
 'class_setup_org',case when n=62 then pg_temp.k(2)::text else pg_temp.k(1)::text end,'class_setup_key','pupil:'||pg_temp.k(n+100)::text),
 '{}',case when n=61 then now() else now()-interval '10 minutes' end,now() from generate_series(60,62) n;
select throws_ok($$select public.release_class_setup_orphans(pg_temp.k(3),pg_temp.k(40))$$,'55P03','Setup busy','live writer is not abandoned');
select throws_ok($$select public.release_class_setup_orphans(pg_temp.k(4),pg_temp.k(40))$$,'42501','Admin required','teacher cannot release accounts');
select is(public.release_class_setup_orphans(pg_temp.k(3),pg_temp.k(999)),jsonb_build_object('user_ids','[]'::jsonb,'class_id',null,'completed_count',0,'pending_count',0),'lost call before receipt safely releases an empty recovery handle');
select public.end_class_setup(pg_temp.k(3),pg_temp.k(40),pg_temp.k(42));
create temporary table recovery_result as select public.release_class_setup_orphans(pg_temp.k(3),pg_temp.k(40)) result;
select is((select result->'user_ids' from recovery_result),jsonb_build_array(pg_temp.k(60)),'only aged exact-owned unprofiled Auth user released');
select is((select result->>'pending_count' from recovery_result),'1','young Auth account must wait for age threshold');
select is((select result->>'completed_count' from recovery_result),'1','completed pupils retained and counted');
select is((select count(*) from public.profiles where id in(pg_temp.k(50),pg_temp.k(52))),2::bigint,'completed parent and pupil retained');
select throws_ok($$select public.begin_class_setup(pg_temp.k(3),pg_temp.k(40),repeat('c',64),pg_temp.k(43),pg_temp.cls(41,'algonova'))$$,'40001','Setup abandoned','abandoned request cannot be resumed');
select throws_ok($$select public.finish_class_setup_row(pg_temp.k(3),pg_temp.k(40),pg_temp.k(42),pg_temp.k(51),pg_temp.k(50),'Synthetic roster pupil',null,pg_temp.k(52),'parent:new','synthetic-v1')$$,'40001','Setup lease expired','old worker cannot finalize after release');
select is(public.release_class_setup_orphans(pg_temp.k(3),pg_temp.k(40))->'user_ids',jsonb_build_array(pg_temp.k(60)),'lost recovery reply can be retried');
update auth.users set created_at=now()-interval '10 minutes' where id=pg_temp.k(61);
select is(public.release_class_setup_orphans(pg_temp.k(3),pg_temp.k(40))->'user_ids',jsonb_build_array(pg_temp.k(60),pg_temp.k(61)),'late Auth creation is releasable after age threshold');
select is((select count(*) from public.audit_log where action='class.setup_abandoned' and entity_id=pg_temp.k(41)::text),1::bigint,'release retry does not duplicate abandonment audit');
-- Completed setups, including class-only setups, release stale browser references without abandonment.
select is(public.release_class_setup_orphans(pg_temp.k(3),pg_temp.k(10)),jsonb_build_object('user_ids','[]'::jsonb,'class_id',pg_temp.k(11),'completed_count',1,'pending_count',0),'complete setup recovery is a harmless no-op');
select is((select abandoned_at from public.class_setup_requests where request_id=pg_temp.k(10)),null::timestamptz,'completed receipt is not tombstoned');
select is((select count(*) from public.audit_log where action='class.setup_abandoned' and entity_id=pg_temp.k(11)::text),0::bigint,'completed setup produces no abandoned audit');
select public.begin_class_setup(pg_temp.k(3),pg_temp.k(70),repeat('d',64),pg_temp.k(72),pg_temp.cls(71));
select is(public.release_class_setup_orphans(pg_temp.k(3),pg_temp.k(70))->>'completed_count','0','zero-row class-only setup is complete');
select is((select abandoned_at from public.class_setup_requests where request_id=pg_temp.k(70)),null::timestamptz,'class-only receipt is not tombstoned');
select set_config('request.jwt.claim.sub',pg_temp.k(3)::text,true);
select ok(exists(select 1 from public.staff_password_pending() where user_id=pg_temp.k(5)),'active parent with temporary card is in pending list');
select ok(exists(select 1 from public.staff_password_pending() where user_id=pg_temp.k(7)),'frozen parent with temporary card is in pending list');
select ok(not exists(select 1 from public.staff_password_pending() where user_id=pg_temp.k(8)),'other school parent absent from pending list');
select throws_ok($$select public.own_password_lock(pg_temp.k(6))$$,'42501','Adult account required','own password gate uses adult contract');
select throws_ok($$select public.own_password_refused(pg_temp.k(6))$$,'42501','Adult account required','refusal gate uses adult contract');
select lives_ok($$select public.own_password_lock(pg_temp.k(5))$$,'active parent passes adult password lock');
select lives_ok($$select public.own_password_refused(pg_temp.k(5))$$,'wrong parent password is counted by the adult refusal path');
-- O35 part 2: the admin sees which parent emails are already a family here, with the children count only.
select ok(has_function_privilege('authenticated','public.class_setup_family_matches(text[])','execute'),'admin browser can look up family matches');
select ok(not has_function_privilege('anon','public.class_setup_family_matches(text[])','execute'),'anonymous family lookup forbidden');
select is(public.class_setup_family_matches(array[' SETUP-5@example.test ','setup-7@example.test','setup-8@example.test','setup-4@example.test','setup-6@example.test','nobody@example.test','']),
 jsonb_build_array(jsonb_build_object('email','setup-5@example.test','children',1)),'only an eligible parent of this school matches; frozen, other-school, staff, pupil and unknown read as no match');
select is(public.class_setup_family_matches(array['setup.new.parent@example.test']),jsonb_build_array(jsonb_build_object('email','setup.new.parent@example.test','children',0)),'a family without linked children reads 0');
select is(public.class_setup_family_matches('{}'),'[]'::jsonb,'no emails, no matches');
select throws_ok($$select public.class_setup_family_matches(null)$$,'22023','Invalid emails','null list refused');
select throws_ok($$select public.class_setup_family_matches(array_fill('a@example.test'::text,array[26]))$$,'22023','Invalid emails','more than 25 emails refused');
select set_config('request.jwt.claim.sub',pg_temp.k(4)::text,true);
select throws_ok($$select public.class_setup_family_matches(array['setup-5@example.test'])$$,'42501','Admin required','teacher cannot look up families');
select * from finish();
rollback;

begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
-- Relief, 6 Oct 2026: 20261005150000_history_store (CLAUDE 18f40626, H0a)
-- The write-once history store, written from docs/proposals/HISTORY_FOUNDATION_H0.md revision 4 (2.2, 2.7, 3, 4.2, 4.3,
-- 5, 6, 6.1, 7, 10.1) and checked against the migration. Every fixture is owner SQL. Relief 30 Oct: the inventory and
-- section 6 now take in H0b-H0e (claude/history-h0c), which add the history writer and reads. Seed people: 1 admin A, 2 and 3 teachers A, 4 and 5 pupils A, 8 admin B. Synthetic fixtures use ...a6...
-- ids, 'Demo ...' / 'Synthetic ...' text and zzh codes. Everything rolls back.
--
-- Helpers. attempt() runs statements in a subtransaction that is ALWAYS rolled back (a savepoint) and answers 'ok',
-- 'ok <probe>' or '<SQLSTATE> <constraint name, or the message when there is none>'. put() builds one valid row of a
-- history table (fresh id and key), applies the overrides and inserts it the same way, so no case leaves a row behind.
create function pg_temp.attempt(p_stmts text[], p_probe text default null) returns text language plpgsql as $t$
declare s text; res text := 'ok'; v_state text; v_msg text; v_con text;
begin
 begin
  foreach s in array p_stmts loop execute s; end loop;
  if p_probe is not null then execute p_probe into res; res := 'ok '||coalesce(res,'<null>'); end if;
  raise exception 'rollback' using errcode='ZH0A0';
 exception when others then
  get stacked diagnostics v_state = returned_sqlstate, v_msg = message_text, v_con = constraint_name;
  if v_state<>'ZH0A0' then res := v_state||' '||coalesce(nullif(v_con,''),v_msg); end if;
 end;
 return res;
end $t$;
create temp table h_base(tbl text primary key, keycol text, prefix text, base jsonb);
create function pg_temp.put(p_tbl text, p jsonb default '{}', p_tz text default null) returns text language plpgsql as $t$
declare b h_base; v jsonb; res text := 'ok'; v_state text; v_msg text; v_con text;
begin
 select * into strict b from h_base where tbl=p_tbl;
 v := b.base;
 if p_tbl not in ('attendance','batches') then v := v||jsonb_build_object('id',gen_random_uuid()); end if;
 if b.keycol is not null then v := v||jsonb_build_object(b.keycol,b.prefix||substr(md5(gen_random_uuid()::text),1,16)); end if;
 v := v||p;
 begin
  if p_tz is not null then execute format('set local timezone=%L',p_tz); end if;
  execute format('insert into history_private.%I select * from jsonb_populate_record(null::history_private.%I,$1)',p_tbl,p_tbl) using v;
  raise exception 'rollback' using errcode='ZH0A0';
 exception when others then
  get stacked diagnostics v_state = returned_sqlstate, v_msg = message_text, v_con = constraint_name;
  if v_state<>'ZH0A0' then res := v_state||' '||coalesce(nullif(v_con,''),v_msg); end if;
 end;
 return res;
end $t$;
-- A migration_runs row (history kind by default) with overrides, kept when accepted: 'ok' or '<SQLSTATE> <constraint>'.
create function pg_temp.run_row(p jsonb) returns text language plpgsql as $t$
declare v_state text; v_msg text; v_con text;
begin
 insert into import_private.migration_runs select * from jsonb_populate_record(null::import_private.migration_runs,
  jsonb_build_object('id',gen_random_uuid(),'org_id','11111111-1111-4111-8111-111111111111','created_by','00000000-0000-4000-8000-000000000001',
   'plan_sha256',encode(sha256(gen_random_uuid()::text::bytea),'hex'),'ref_key_fingerprint','00000000000000f1',
   'files',jsonb_build_array(jsonb_build_object('role','decisions','sha256',repeat('d',64))),'go_live',null,'run_window','history',
   'status','applied','counts','{}'::jsonb,'created_at',now(),'updated_at',now(),'parent_run_id',null,'kind','history',
   'history_from','2026-04-05','history_to','2026-10-04','as_of','2026-10-05T00:00:00+07:00','parser_version','synthetic-1','mapping_version','synthetic-1')||p);
 return 'ok';
exception when others then
 get stacked diagnostics v_state = returned_sqlstate, v_msg = message_text, v_con = constraint_name;
 return v_state||' '||coalesce(nullif(v_con,''),v_msg);
end $t$;
-- The whole error of one statement (rolled back): for the K21 checks.
create function pg_temp.err(p_sql text) returns jsonb language plpgsql as $t$
declare v_state text; v_msg text; v_detail text; v_hint text; v_con text;
begin
 execute p_sql;
 return jsonb_build_object('state','none');
exception when others then
 get stacked diagnostics v_state = returned_sqlstate, v_msg = message_text, v_detail = pg_exception_detail, v_hint = pg_exception_hint, v_con = constraint_name;
 return jsonb_build_object('state',v_state,'message',v_msg,'detail',v_detail,'hint',v_hint,'constraint',v_con);
end $t$;
create function pg_temp.h_tables() returns setof text language sql immutable as $t$
 select unnest(array['history_private.people','history_private.aliases','history_private.classes','history_private.meetings',
  'history_private.reports','history_private.attendance','history_private.notes','history_private.batches','import_private.erased_refs']) $t$;
create function pg_temp.erasing(p text) returns text language sql immutable as $t$
 select format($f$select set_config('history.erasing_person',%L,true)$f$,p) $t$;
create function pg_temp.counts() returns jsonb language sql immutable as $t$
 select '{"classes":{"created":0,"existing":0},"meetings":{"created":0,"existing":0},"people":{"created":0,"linked":0,"existing":0},
  "aliases":{"created":0,"existing":0},"reports":{"created":0,"existing":0},"attendance":{"present":0,"absent":0,"unknown":0},
  "notes":{"class":0,"comment":0}}'::jsonb $t$;
-- A receipt with the given counts, as jsonb text (so a JSON null stays a jsonb value, not an SQL NULL).
create function pg_temp.receipt(p_counts text) returns text language sql as $t$
 select pg_temp.attempt(array[format($f$insert into history_private.batches(org_id,run_id,batch_no,batch_sha256,counts)
  values('11111111-1111-4111-8111-111111111111','e2a60000-0000-4000-8000-000000000001',2,repeat('b',64),%L::jsonb)$f$,p_counts)]) $t$;

-- ---------------------------------------------------------------------------------------------------------------
-- 0. A minimal valid graph, by owner SQL: run -> batch -> people -> class -> meeting -> report -> attendance -> note.
-- ---------------------------------------------------------------------------------------------------------------
-- Public rows the history links point at: a no-login pupil, a class, a room and two catalog courses (school A and B).
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,phone,banned_until,created_at,updated_at)
values('00000000-0000-0000-0000-000000000000','00000000-0000-4000-8000-000000000a61','authenticated','authenticated',
 'a0000000-0000-4000-8000-000000000a61@nologin.algorithmics.invalid','$2a$10$synthetic.hash.a61',null,null,now()+interval '100 years',now(),now());
insert into public.profiles(id,org_id,display_name,status) values('00000000-0000-4000-8000-000000000a61','11111111-1111-4111-8111-111111111111','Demo Linked Pupil A61','roster_only');
insert into public.student_profiles(user_id,org_id,username) values('00000000-0000-4000-8000-000000000a61','11111111-1111-4111-8111-111111111111',null);
insert into public.classes(id,org_id,name,teacher_id) values
 ('ca600000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Demo Class A61 history','00000000-0000-4000-8000-000000000002');
insert into public.rooms(id,org_id,name,branch,capacity,active) values
 ('b0a60000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Demo Room A61','',8,false); -- inactive legacy room: rooms_active_catalog only binds active rooms
insert into public.operational_courses(id,org_id,name,kind) values
 ('c0a60000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Synthetic history course A61','custom'),
 ('c0a60000-0000-4000-8000-000000000002','22222222-2222-4222-8222-222222222222','Synthetic history course A62','custom');

select is(pg_temp.run_row('{"id":"e2a60000-0000-4000-8000-000000000001"}'),'ok',
 'graph: a history run with all five history values, no go_live and no parent is accepted');
select is(pg_temp.run_row('{"id":"e2a60000-0000-4000-8000-000000000002","org_id":"22222222-2222-4222-8222-222222222222","created_by":"00000000-0000-4000-8000-000000000008"}'),'ok',
 'graph: a history run of the other school');
select lives_ok($$insert into history_private.batches(org_id,run_id,batch_no,batch_sha256,counts)
 values('11111111-1111-4111-8111-111111111111','e2a60000-0000-4000-8000-000000000001',1,repeat('a',64),pg_temp.counts())$$,'graph: a batch receipt');
select lives_ok($$insert into history_private.people(org_id,id,run_id,source_ref,profile_id,display_name) values
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000a1','e2a60000-0000-4000-8000-000000000001','hst:00000000000000a1',null,'Demo Former Teacher qznameq'),
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000a2','e2a60000-0000-4000-8000-000000000001','hst:00000000000000a2',null,'Demo Former Pupil'),
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000a3','e2a60000-0000-4000-8000-000000000001','reg:00000000000000a3','00000000-0000-4000-8000-000000000004',null),
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000a4','e2a60000-0000-4000-8000-000000000001',null,'00000000-0000-4000-8000-000000000a61',null),
 ('22222222-2222-4222-8222-222222222222','a6000000-0000-4000-8000-0000000000af','e2a60000-0000-4000-8000-000000000002','hst:00000000000000af',null,'Demo Former Person B')$$,
 'graph: two former people, a person linked by ref, a person linked by choice (no ref), and a former person of the other school');
select lives_ok($$insert into history_private.aliases(org_id,run_id,source_ref,person_id) values
 ('11111111-1111-4111-8111-111111111111','e2a60000-0000-4000-8000-000000000001','hst:00000000000000b1','a6000000-0000-4000-8000-0000000000a1')$$,'graph: an alias');
select lives_ok($$insert into history_private.classes(org_id,id,run_id,source_key,class_id,code,branch,course_id,starts_on,ends_on) values
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000c1','e2a60000-0000-4000-8000-000000000001','hc:00000000000000c1',null,'zzh01','Demo Branch','c0a60000-0000-4000-8000-000000000001','2026-04-05',null),
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000c2','e2a60000-0000-4000-8000-000000000001','hc:00000000000000c2','c1000000-0000-4000-8000-000000000001',null,null,null,null,null),
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000c3','e2a60000-0000-4000-8000-000000000001','hc:00000000000000c3','ca600000-0000-4000-8000-000000000001',null,null,null,null,null)$$,
 'graph: an ended class (code, branch, course, anchor) and two current classes (class link only)');
select lives_ok($$insert into history_private.meetings(org_id,id,run_id,source_key,history_class_id,starts_at,ends_at,room_id,kind) values
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000d1','e2a60000-0000-4000-8000-000000000001','hm:00000000000000d1','a6000000-0000-4000-8000-0000000000c1','2026-05-02 10:00+07','2026-05-02 11:30+07','b1000000-0000-4000-8000-000000000001','weekly'),
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000d2','e2a60000-0000-4000-8000-000000000001','hm:00000000000000d2','a6000000-0000-4000-8000-0000000000c1','2026-05-09 10:00+07','2026-05-09 11:30+07','b0a60000-0000-4000-8000-000000000001',null)$$,
 'graph: two meetings (a room and a kind, or an unknown kind)');
select lives_ok($$insert into history_private.reports(org_id,id,run_id,source_key,meeting_id,author_person_id,submitted_at,lessons,reported_present,reported_total,decision_sha256) values
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000e1','e2a60000-0000-4000-8000-000000000001','hr:00000000000000e1','a6000000-0000-4000-8000-0000000000d1','a6000000-0000-4000-8000-0000000000a1','2026-05-02 12:00:05+07','{Synthetic lesson 1,Synthetic lesson 2}',1,2,repeat('e',64)),
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000e2','e2a60000-0000-4000-8000-000000000001','hr:00000000000000e2','a6000000-0000-4000-8000-0000000000d2','a6000000-0000-4000-8000-0000000000a1',null,'{}',null,null,repeat('f',64))$$,
 'graph: two reports by the former teacher');
select lives_ok($$insert into history_private.attendance(org_id,report_id,person_id,status) values
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000e1','a6000000-0000-4000-8000-0000000000a2','present'),
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000e1','a6000000-0000-4000-8000-0000000000a3','absent')$$,'graph: attendance');
select lives_ok($$insert into history_private.notes(org_id,id,report_id,person_id,body) values
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000f1','a6000000-0000-4000-8000-0000000000e1',null,'Synthetic class note qznoteq'),
 ('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000f2','a6000000-0000-4000-8000-0000000000e1','a6000000-0000-4000-8000-0000000000a2','Synthetic comment qzcommentq')$$,
 'graph: the class note and a pupil comment');
select lives_ok($$insert into import_private.erased_refs(org_id,source_ref,request) values('11111111-1111-4111-8111-111111111111','reg:00000000000000e0','DR-2026-001')$$,
 'tombstones: the owner inserts one');
select is((select string_agg(t||'='||(xpath('/row/n/text()',query_to_xml('select count(*) n from '||t,false,true,'')))[1]::text,',' order by t) from pg_temp.h_tables() t),
 'history_private.aliases=1,history_private.attendance=2,history_private.batches=1,history_private.classes=3,history_private.meetings=2,'||
 'history_private.notes=2,history_private.people=5,history_private.reports=2,import_private.erased_refs=1','graph: every table holds its rows');

insert into h_base values
 ('people','source_ref','hst:',jsonb_build_object('org_id','11111111-1111-4111-8111-111111111111','run_id','e2a60000-0000-4000-8000-000000000001',
   'profile_id',null,'display_name','Demo Person','created_at',now())),
 ('aliases','source_ref','hst:',jsonb_build_object('org_id','11111111-1111-4111-8111-111111111111','run_id','e2a60000-0000-4000-8000-000000000001',
   'person_id','a6000000-0000-4000-8000-0000000000a1')),
 ('classes','source_key','hc:',jsonb_build_object('org_id','11111111-1111-4111-8111-111111111111','run_id','e2a60000-0000-4000-8000-000000000001',
   'class_id',null,'code','zzh99','branch',null,'course_id',null,'starts_on','2026-04-05','ends_on',null)),
 ('meetings','source_key','hm:',jsonb_build_object('org_id','11111111-1111-4111-8111-111111111111','run_id','e2a60000-0000-4000-8000-000000000001',
   'history_class_id','a6000000-0000-4000-8000-0000000000c1','starts_at','2026-05-03T10:00:00+07:00','ends_at','2026-05-03T11:00:00+07:00','room_id',null,'kind',null)),
 ('reports','source_key','hr:',jsonb_build_object('org_id','11111111-1111-4111-8111-111111111111','run_id','e2a60000-0000-4000-8000-000000000001',
   'meeting_id','a6000000-0000-4000-8000-0000000000d1','author_person_id','a6000000-0000-4000-8000-0000000000a2','author_erased',false,'submitted_at',null,
   'lessons','[]'::jsonb,'reported_present',null,'reported_total',null,'decision_sha256',repeat('9',64))),
 ('attendance',null,null,jsonb_build_object('org_id','11111111-1111-4111-8111-111111111111','report_id','a6000000-0000-4000-8000-0000000000e1',
   'person_id','a6000000-0000-4000-8000-0000000000a1','status','unknown')),
 ('notes',null,null,jsonb_build_object('org_id','11111111-1111-4111-8111-111111111111','report_id','a6000000-0000-4000-8000-0000000000e1',
   'person_id','a6000000-0000-4000-8000-0000000000a3','body','Synthetic comment')),
 ('batches',null,null,jsonb_build_object('org_id','11111111-1111-4111-8111-111111111111','run_id','e2a60000-0000-4000-8000-000000000001',
   'batch_no',2,'batch_sha256',repeat('b',64),'counts',pg_temp.counts()));
select is((select string_agg(tbl||'='||pg_temp.put(tbl),',' order by tbl) from h_base),
 'aliases=ok,attendance=ok,batches=ok,classes=ok,meetings=ok,notes=ok,people=ok,reports=ok','helper: the base row of every table is valid');
select is((select count(*)::integer from history_private.people)+(select count(*)::integer from history_private.batches),6,'helper: and leaves nothing behind');

-- ---------------------------------------------------------------------------------------------------------------
-- 1. Privileges.
-- ---------------------------------------------------------------------------------------------------------------
select is((select coalesce(string_agg(r||':'||p,',' order by r,p),'') from unnest(array['anon','authenticated','service_role']) r
 cross join unnest(array['USAGE','CREATE']) p where has_schema_privilege(r,'history_private',p)),'',
 '1 no API role has USAGE or CREATE on schema history_private');
select ok(not exists(select 1 from pg_namespace n, aclexplode(n.nspacl) a where n.nspname='history_private' and a.grantee=0),
 '1 PUBLIC holds nothing on schema history_private');
select is((select coalesce(string_agg(t||':'||r||':'||p,',' order by t,r,p),'') from pg_temp.h_tables() t
 cross join unnest(array['anon','authenticated','service_role']) r
 cross join unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) p where has_table_privilege(r,t,p)),'',
 '1 no API role holds any table privilege on the eight history tables or on import_private.erased_refs');
select is((select coalesce(string_agg(t||':'||r||':'||p,',' order by t,r,p),'') from pg_temp.h_tables() t
 cross join unnest(array['anon','authenticated','service_role']) r
 cross join unnest(array['SELECT','INSERT','UPDATE','REFERENCES']) p where has_any_column_privilege(r,t,p)),'',
 '1 and no column privilege either');
select ok(not exists(select 1 from pg_temp.h_tables() t join pg_class c on c.oid=t::regclass, aclexplode(c.relacl) a where a.grantee=0),
 '1 PUBLIC holds no privilege on any of the nine tables');
select is((select coalesce(string_agg(f||':'||r,',' order by f,r),'') from unnest(array['history_private.reject_history_change()',
  'history_private.guard_report_change()','history_private.valid_lessons(text[])','history_private.valid_counts(jsonb)',
  'import_private.reject_erased_ref_change()']) f cross join unnest(array['anon','authenticated','service_role']) r
 where has_function_privilege(r,f,'execute')),'','1 no API role may execute the new trigger and CHECK functions');
select ok(not exists(select 1 from pg_proc p, aclexplode(p.proacl) a where a.grantee=0 and p.oid in ('history_private.reject_history_change()'::regprocedure,
  'history_private.guard_report_change()'::regprocedure,'history_private.valid_lessons(text[])'::regprocedure,
  'history_private.valid_counts(jsonb)'::regprocedure,'import_private.reject_erased_ref_change()'::regprocedure))
 and not exists(select 1 from pg_proc p where p.proacl is null and (p.pronamespace='history_private'::regnamespace or p.oid='import_private.reject_erased_ref_change()'::regprocedure)),
 '1 PUBLIC holds no EXECUTE on them (no default ACL left)');
select is((select string_agg(p.proname||'('||pg_get_function_identity_arguments(p.oid)||')'||case when p.prosecdef then ' definer' else ' invoker' end||' '||array_to_string(p.proconfig,';'),
  ' | ' order by p.proname) from pg_proc p where p.pronamespace='history_private'::regnamespace),
 'apply_row(p_org uuid, p_run uuid, p_from timestamp with time zone, p_to timestamp with time zone, p_cutover timestamp with time zone, p_row jsonb) invoker search_path=pg_catalog | '||
 'bangkok_instant(p_text text) invoker search_path=pg_catalog | '||
 'check_profile(p_org uuid, p_profile uuid, p_author boolean, p_attendee boolean) invoker search_path=pg_catalog | '||
 'class_item(p_org uuid, p_class uuid) invoker search_path=pg_catalog | '||
 'exact_keys(p_object jsonb, p_keys text[]) invoker search_path=pg_catalog | '||
 'guard_report_change() invoker search_path=pg_catalog | '||
 'has_link(p_text text) invoker search_path=pg_catalog;standard_conforming_strings=on | '||
 'meeting_counts(p_org uuid, p_meeting uuid, OUT reports bigint, OUT reported_present integer, OUT reported_total integer, OUT present bigint, OUT absent bigint, OUT unknown bigint, OUT source_rows bigint, OUT class_notes bigint, OUT comments bigint) invoker search_path=pg_catalog | '||
 'meeting_item(p_org uuid, p_meeting uuid) invoker search_path=pg_catalog | '||
 'note_preview(p_note uuid, p_body text) invoker search_path=pg_catalog | '||
 'person_item(p_org uuid, p_person uuid) invoker search_path=pg_catalog | '||
 'person_meetings(p_org uuid, p_person uuid) invoker search_path=pg_catalog | '||
 'reject_history_change() invoker search_path=pg_catalog | '||
 'require_reader() definer search_path=pg_catalog | '||
 'valid_aliases(p_aliases jsonb) invoker search_path=pg_catalog | '||
 'valid_batch_rows(p_rows jsonb) invoker search_path=pg_catalog | '||
 'valid_branch(p_branch text) invoker search_path=pg_catalog | '||
 'valid_branch_filter(p_branch text) invoker search_path=pg_catalog | '||
 'valid_code(p_code text) invoker search_path=pg_catalog | '||
 'valid_counts(p_counts jsonb) invoker search_path=pg_catalog | '||
 'valid_cursor(p_cursor jsonb, p_key text) invoker search_path=pg_catalog | '||
 'valid_lessons(p_lessons text[]) invoker search_path=pg_catalog;standard_conforming_strings=on | '||
 'valid_name(p_name text) invoker search_path=pg_catalog;standard_conforming_strings=on | '||
 'valid_note(p_body text) invoker search_path=pg_catalog;standard_conforming_strings=on | '||
 'valid_query(p_q text) invoker search_path=pg_catalog | '||
 'valid_range(p_from date, p_to date) invoker search_path=pg_catalog | '||
 'wire_date(p_value jsonb) invoker search_path=pg_catalog | '||
 'wire_minute(p_value jsonb) invoker search_path=pg_catalog;standard_conforming_strings=on | '||
 'wire_second(p_value jsonb) invoker search_path=pg_catalog;standard_conforming_strings=on | '||
 'wire_text(p_value jsonb) invoker search_path=pg_catalog | '||
 'wire_total(p_value jsonb) invoker search_path=pg_catalog | '||
 'wire_uuid_or_null(p_value jsonb) invoker search_path=pg_catalog',
 '1 history_private holds exactly these 32 functions (H0a store, H0b writer, H0e reads): search_path pinned, all security invoker but require_reader, the one definer');
select is((select string_agg(t,',' order by t) from pg_temp.h_tables() t join pg_class c on c.oid=t::regclass where c.relrowsecurity),
 (select string_agg(t,',' order by t) from pg_temp.h_tables() t),'1 row level security is on for all nine tables');
select is((select count(*)::integer from pg_policy p where p.polrelid in (select t::regclass from pg_temp.h_tables() t)),0,'1 and none of them has a policy');
select is((select string_agg(c.relname,',' order by c.relname) from pg_class c where c.relnamespace='history_private'::regnamespace and c.relkind in ('r','v','m','p','f','S')),
 'aliases,attendance,batches,classes,meetings,notes,people,reports','1 history_private holds exactly the eight tables (no view, no sequence)');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok(format('select count(*) from %s',t),'42501',null,'1 a signed-in admin cannot read '||t) from pg_temp.h_tables() t;
select throws_ok($$insert into history_private.notes(org_id,report_id,body) values('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000e2','Synthetic')$$,
 '42501',null,'1 a signed-in admin cannot insert a history row');
select throws_ok($$delete from history_private.notes$$,'42501',null,'1 a signed-in admin cannot delete a history row');
select throws_ok($$select history_private.valid_lessons('{}')$$,'42501',null,'1 a signed-in admin cannot call a history_private function');
select throws_ok($$insert into import_private.erased_refs(org_id,source_ref,request) values('11111111-1111-4111-8111-111111111111','reg:00000000000000e1','DR-2026-002')$$,
 '42501',null,'1 a signed-in admin cannot write a tombstone');
reset role;
select set_config('request.jwt.claim.sub','',true);
set local role service_role;
select throws_ok(format('select count(*) from %s',t),'42501',null,'1 service_role cannot read '||t) from pg_temp.h_tables() t;
select throws_ok($$insert into history_private.notes(org_id,report_id,body) values('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000e2','Synthetic')$$,
 '42501',null,'1 service_role cannot insert a history row');
select throws_ok($$delete from history_private.notes$$,'42501',null,'1 service_role cannot delete a history row');
select throws_ok($$truncate table history_private.notes$$,'42501',null,'1 service_role cannot truncate a history table');
select throws_ok($$delete from import_private.erased_refs$$,'42501',null,'1 service_role cannot delete a tombstone');
reset role;
set local role anon;
select throws_ok(format('select count(*) from %s',t),'42501',null,'1 anon cannot read '||t) from pg_temp.h_tables() t;
reset role;

-- ---------------------------------------------------------------------------------------------------------------
-- 2. Final: UPDATE and TRUNCATE refusals.
-- ---------------------------------------------------------------------------------------------------------------
select is((select string_agg(c.relname::text||'.'||t.tgname::text||'='||t.tgenabled::text||'/'||t.tgtype::text,',' order by c.relname,t.tgname)
  from pg_trigger t join pg_class c on c.oid=t.tgrelid where not t.tgisinternal and c.relnamespace='history_private'::regnamespace),
 'aliases.aliases_final=A/19,aliases.aliases_no_truncate=O/34,attendance.attendance_final=A/19,attendance.attendance_no_truncate=O/34,'||
 'batches.batches_final=A/19,batches.batches_no_truncate=O/34,classes.classes_final=A/19,classes.classes_no_truncate=O/34,'||
 'meetings.meetings_final=A/19,meetings.meetings_no_truncate=O/34,notes.notes_final=A/19,notes.notes_no_truncate=O/34,'||
 'people.people_final=A/19,people.people_no_truncate=O/34,reports.reports_final=A/19,reports.reports_no_truncate=O/34',
 '2 every history table has exactly two triggers: BEFORE UPDATE FOR EACH ROW, ENABLE ALWAYS (A/19), and BEFORE TRUNCATE in the default mode (O/34)');
select is((select string_agg(t.tgname::text||'='||t.tgenabled::text||'/'||t.tgtype::text,',' order by t.tgname) from pg_trigger t
  where not t.tgisinternal and t.tgrelid='import_private.erased_refs'::regclass),
 'erased_refs_final=A/19,erased_refs_no_delete=A/11,erased_refs_no_truncate=O/34',
 '2 tombstones: BEFORE UPDATE and BEFORE DELETE row triggers ENABLE ALWAYS, BEFORE TRUNCATE in the default mode');
select is((select string_agg(c.relname::text||'.'||t.tgname::text,',' order by c.relname) from pg_trigger t join pg_class c on c.oid=t.tgrelid
  where t.tgname like '%\_final' and c.relnamespace='history_private'::regnamespace and t.tgfoid<>'history_private.reject_history_change()'::regprocedure),
 'reports.reports_final','2 only the reports UPDATE trigger runs another function (the author-erasure guard)');

create temp table h_updates(tbl text, kind text, stmt text);
insert into h_updates values
 ('people','no-op',$$update history_private.people set id=id$$),
 ('people','change',$$update history_private.people set display_name='Demo Changed' where id='a6000000-0000-4000-8000-0000000000a1'$$),
 ('aliases','no-op',$$update history_private.aliases set id=id$$),
 ('aliases','change',$$update history_private.aliases set source_ref='hst:00000000000000ff'$$),
 ('classes','no-op',$$update history_private.classes set id=id$$),
 ('classes','change',$$update history_private.classes set ends_on='2026-09-30' where id='a6000000-0000-4000-8000-0000000000c1'$$),
 ('meetings','no-op',$$update history_private.meetings set id=id$$),
 ('meetings','change',$$update history_private.meetings set kind='group' where id='a6000000-0000-4000-8000-0000000000d2'$$),
 ('reports','no-op',$$update history_private.reports set id=id$$),
 ('reports','change',$$update history_private.reports set reported_present=2 where id='a6000000-0000-4000-8000-0000000000e1'$$),
 ('attendance','no-op',$$update history_private.attendance set status=status$$),
 ('attendance','change',$$update history_private.attendance set status='absent' where status='present'$$),
 ('notes','no-op',$$update history_private.notes set id=id$$),
 ('notes','change',$$update history_private.notes set body='Synthetic edit' where person_id is null$$),
 ('batches','no-op',$$update history_private.batches set batch_no=batch_no$$),
 ('batches','change',$$update history_private.batches set batch_sha256=repeat('0',64)$$);
select is(pg_temp.attempt(array[stmt]),'55000 History is final','2 origin mode: a '||kind||' UPDATE of '||tbl||' is refused (55000 History is final)')
 from h_updates order by tbl,kind;
select is(pg_temp.attempt(array['set local session_replication_role=replica',stmt]),'55000 History is final',
 '2 replica mode: a '||kind||' UPDATE of '||tbl||' is refused too (ENABLE ALWAYS)') from h_updates order by tbl,kind;
select is(current_setting('session_replication_role'),'origin','2 the replica cases left the session in origin mode');

-- INSERT ... ON CONFLICT DO UPDATE re-sending a stored row, and MERGE.
select is(pg_temp.attempt(array[format('insert into history_private.%I select * from history_private.%I t %s on conflict (%s) do update set %s=excluded.%s',tbl,tbl,cond,target,col,col)]),
 '55000 History is final','2 INSERT ... ON CONFLICT DO UPDATE on '||tbl||' is refused') from (values
 ('people','','id','display_name'),('aliases','','org_id,source_ref','person_id'),('classes','','org_id,source_key','ends_on'),
 ('meetings','','org_id,source_key','kind'),('reports','','org_id,source_key','reported_present'),('attendance','','report_id,person_id','status'),
 ('notes','where t.person_id is not null','report_id,person_id','body'),('batches','','run_id,batch_no','counts')) v(tbl,cond,target,col);
select is(pg_temp.attempt(array[$$insert into history_private.batches select * from history_private.batches on conflict (run_id,batch_no) do nothing$$],
  $$select count(*)::text from history_private.batches$$),'ok 1','2 ON CONFLICT DO NOTHING changes nothing and is not an update');
select is(pg_temp.attempt(array[$$merge into history_private.notes n using (select 1) s on n.person_id is null when matched then update set body='Synthetic merge'$$]),
 '55000 History is final','2 MERGE ... WHEN MATCHED THEN UPDATE is refused');
select is((select string_agg(body,' | ' order by body) from history_private.notes),'Synthetic class note qznoteq | Synthetic comment qzcommentq','2 nothing changed');

-- TRUNCATE.
select is(pg_temp.attempt(array[format('truncate table %s cascade',t)]),'55000 History is final','2 origin mode: TRUNCATE '||t||' CASCADE is refused')
 from pg_temp.h_tables() t where t like 'history_private.%';
select is(pg_temp.attempt(array[format('truncate table %s',t)]),'55000 History is final','2 origin mode: a plain TRUNCATE of the leaf table '||t||' is refused')
 from unnest(array['history_private.notes','history_private.aliases','history_private.batches']) t;
select is(pg_temp.attempt(array['truncate table history_private.people, history_private.aliases, history_private.classes, history_private.meetings, '||
  'history_private.reports, history_private.attendance, history_private.notes, history_private.batches']),'55000 History is final',
 '2 origin mode: one TRUNCATE naming all eight tables is refused');
-- The builder's recorded gap (H0 4.2, 7; migration header item 2): the TRUNCATE triggers keep the default firing mode,
-- so a session in replica mode (database owner only) truncates history. Pinned as it is today, in a savepoint.
select is(pg_temp.attempt(array['set local session_replication_role=replica','truncate table history_private.people, history_private.aliases, '||
  'history_private.classes, history_private.meetings, history_private.reports, history_private.attendance, history_private.notes, history_private.batches'],
  $$select (select count(*) from history_private.people)+(select count(*) from history_private.reports)+(select count(*) from history_private.notes)||''$$),
 'ok 0','2 DOCUMENTED GAP: in replica mode (owner only) TRUNCATE succeeds on all eight history tables');
select is((select count(*)::integer from history_private.people),5,'2 the savepoint put the rows back');
-- Deletes are not refused by a trigger (undo, erasure and purge_history_note delete; none is built yet).
select is(pg_temp.attempt(array[$$delete from history_private.notes where person_id is not null$$],$$select count(*)::text from history_private.notes$$),'ok 1',
 '2 the owner can delete a history row (the table-level rule for undo and erasure)');

-- ---------------------------------------------------------------------------------------------------------------
-- 3. The one UPDATE that reports allow: the author erasure (H0 4.2), behind history.erasing_person.
-- ---------------------------------------------------------------------------------------------------------------
create temp table h_saved as select id, to_jsonb(r)-'author_person_id'-'author_erased' as j from history_private.reports r;
create function pg_temp.erase_sql(p_set text default 'author_person_id=null, author_erased=true') returns text language sql immutable as $t$
 select format($f$update history_private.reports set %s where id='a6000000-0000-4000-8000-0000000000e1'$f$,p_set) $t$;
create function pg_temp.erase_probe() returns text language sql immutable as $t$
 select $f$select 'author '||coalesce(r.author_person_id::text,'null')||', erased '||r.author_erased||', rest unchanged '||
  ((to_jsonb(r)-'author_person_id'-'author_erased')=(select s.j from h_saved s where s.id=r.id))
  from history_private.reports r where r.id='a6000000-0000-4000-8000-0000000000e1'$f$ $t$;
select is(coalesce(current_setting('history.erasing_person',true),''),'','3 the setting is not set to begin with');
select is(pg_temp.attempt(array[pg_temp.erase_sql()]),'55000 History is final','3 the erasure is refused without the session setting');
select is(pg_temp.attempt(array[pg_temp.erasing(''),pg_temp.erase_sql()]),'55000 History is final','3 refused with an empty setting');
select is(pg_temp.attempt(array[pg_temp.erasing('a6000000-0000-4000-8000-0000000000a2'),pg_temp.erase_sql()]),'55000 History is final',
 '3 refused with another person''s uuid in the setting');
select is(pg_temp.attempt(array[pg_temp.erasing('A6000000-0000-4000-8000-0000000000A1'),pg_temp.erase_sql()]),'55000 History is final',
 '3 refused with the author''s uuid in upper case (the comparison is exact text)');
select is(pg_temp.attempt(array[pg_temp.erasing(' a6000000-0000-4000-8000-0000000000a1'),pg_temp.erase_sql()]),'55000 History is final',
 '3 refused with a leading space before the uuid');
select is(pg_temp.attempt(array[pg_temp.erasing('not-a-uuid'),pg_temp.erase_sql()]),'55000 History is final',
 '3 a setting that is not a uuid is refused with the fixed message (no cast error)');
select is(pg_temp.attempt(array[pg_temp.erasing('a6000000-0000-4000-8000-0000000000a1'),pg_temp.erase_sql()],pg_temp.erase_probe()),
 'ok author null, erased true, rest unchanged true',
 '3 allowed with the author''s uuid in the setting: author -> NULL, erased false -> true, every other column unchanged');
select is(pg_temp.attempt(array[pg_temp.erasing('a6000000-0000-4000-8000-0000000000a1'),
  $$update history_private.reports set author_person_id=null, author_erased=true where author_person_id='a6000000-0000-4000-8000-0000000000a1'$$],
  $$select count(*)::text from history_private.reports where author_person_id is null and author_erased$$),'ok 2',
 '3 one statement erases the author from both of their reports');
select is(pg_temp.attempt(array[pg_temp.erasing('a6000000-0000-4000-8000-0000000000a1'),pg_temp.erase_sql('author_person_id=null, author_erased=true, '||v.setcol)]),
 '55000 History is final','3 refused, with the right setting, when '||v.label||' changes as well') from (values
 ('lessons','lessons=''{Synthetic other}'''),('submitted_at','submitted_at=null'),('reported_present','reported_present=0'),
 ('reported_total','reported_total=3'),('decision_sha256','decision_sha256=repeat(''0'',64)'),('source_key','source_key=''hr:00000000000000ee'''),
 ('meeting_id','meeting_id=''a6000000-0000-4000-8000-0000000000d2'''),('run_id','run_id=''e2a60000-0000-4000-8000-000000000002'''),
 ('id','id=''a6000000-0000-4000-8000-0000000000ee'''),('org_id','org_id=''22222222-2222-4222-8222-222222222222''')) v(label,setcol);
select is(pg_temp.attempt(array[pg_temp.erasing('a6000000-0000-4000-8000-0000000000a1'),pg_temp.erase_sql('author_erased=true')]),'55000 History is final',
 '3 refused: erased -> true with the author kept');
select is(pg_temp.attempt(array[pg_temp.erasing('a6000000-0000-4000-8000-0000000000a1'),pg_temp.erase_sql('author_person_id=null')]),'55000 History is final',
 '3 refused: author -> NULL with erased left false');
select is(pg_temp.attempt(array[pg_temp.erasing('a6000000-0000-4000-8000-0000000000a1'),pg_temp.erase_sql('author_person_id=''a6000000-0000-4000-8000-0000000000a2''')]),'55000 History is final',
 '3 refused: handing the report to another author');
select is(pg_temp.attempt(array[pg_temp.erasing('a6000000-0000-4000-8000-0000000000a1'),pg_temp.erase_sql('id=id')]),'55000 History is final',
 '3 refused: a no-op UPDATE with the setting on');
select is(pg_temp.attempt(array[pg_temp.erasing('a6000000-0000-4000-8000-0000000000a1'),pg_temp.erase_sql(),
  pg_temp.erase_sql('author_person_id=''a6000000-0000-4000-8000-0000000000a1'', author_erased=false')]),'55000 History is final',
 '3 refused: reversing an erased row (the setting still on)');
select is(pg_temp.attempt(array[pg_temp.erasing('a6000000-0000-4000-8000-0000000000a1'),pg_temp.erase_sql(),pg_temp.erase_sql()]),'55000 History is final',
 '3 refused: a second erasure of the same row');
select is(pg_temp.attempt(array[pg_temp.erasing('a6000000-0000-4000-8000-0000000000a1'),pg_temp.erase_sql(),pg_temp.erase_sql('reported_present=0')]),'55000 History is final',
 '3 refused: any later change of an erased row');
select is(pg_temp.attempt(array['set local session_replication_role=replica',pg_temp.erasing('a6000000-0000-4000-8000-0000000000a1'),pg_temp.erase_sql()],pg_temp.erase_probe()),
 'ok author null, erased true, rest unchanged true','3 replica mode: the erasure works with the setting');
select is(pg_temp.attempt(array['set local session_replication_role=replica',pg_temp.erase_sql()]),'55000 History is final',
 '3 replica mode: and is refused without it');
set local role service_role;
select matches(pg_temp.attempt(array[pg_temp.erasing('a6000000-0000-4000-8000-0000000000a1'),pg_temp.erase_sql()]),'^42501 ',
 '3 service_role cannot use the transition even with the setting (no table privilege)');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select matches(pg_temp.attempt(array[pg_temp.erasing('a6000000-0000-4000-8000-0000000000a1'),pg_temp.erase_sql()]),'^42501 ',
 '3 nor can a signed-in admin');
reset role;
select is(coalesce(current_setting('history.erasing_person',true),''),'','3 no case left the setting on');
select is((select string_agg(author_person_id::text||'/'||author_erased,',' order by id) from history_private.reports),
 'a6000000-0000-4000-8000-0000000000a1/false,a6000000-0000-4000-8000-0000000000a1/false','3 and both reports still have their author');

-- ---------------------------------------------------------------------------------------------------------------
-- 4. Tombstones: import_private.erased_refs.
-- ---------------------------------------------------------------------------------------------------------------
select is(pg_temp.attempt(array[stmt]),'55000 Tombstones are final','4 origin mode: '||label||' is refused (55000 Tombstones are final)') from (values
 ('a no-op UPDATE',$$update import_private.erased_refs set source_ref=source_ref$$),
 ('an UPDATE of the request',$$update import_private.erased_refs set request='DR-2026-999'$$),
 ('a DELETE',$$delete from import_private.erased_refs$$),
 ('TRUNCATE',$$truncate table import_private.erased_refs$$),
 ('INSERT ... ON CONFLICT DO UPDATE',$$insert into import_private.erased_refs(org_id,source_ref,request) values('11111111-1111-4111-8111-111111111111','reg:00000000000000e0','DR-2026-002')
   on conflict (org_id,source_ref) do update set request=excluded.request$$)) v(label,stmt);
select is(pg_temp.attempt(array['set local session_replication_role=replica',stmt]),'55000 Tombstones are final','4 replica mode: '||label||' is refused too') from (values
 ('a no-op UPDATE',$$update import_private.erased_refs set source_ref=source_ref$$),
 ('an UPDATE of the request',$$update import_private.erased_refs set request='DR-2026-999'$$),
 ('a DELETE',$$delete from import_private.erased_refs$$)) v(label,stmt);
select is(pg_temp.attempt(array['set local session_replication_role=replica','truncate table import_private.erased_refs'],$$select count(*)::text from import_private.erased_refs$$),
 'ok 0','4 DOCUMENTED GAP: in replica mode (owner only) TRUNCATE of the tombstones succeeds');
select is((select request from import_private.erased_refs where source_ref='reg:00000000000000e0'),'DR-2026-001','4 the tombstone is unchanged');
create function pg_temp.tomb(p_ref text, p_request text default 'DR-2026-001', p_org text default '11111111-1111-4111-8111-111111111111') returns text language sql as $t$
 select pg_temp.attempt(array[format('insert into import_private.erased_refs(org_id,source_ref,request) values(%L,%L,%L)',p_org,p_ref,p_request)]) $t$;
select is(pg_temp.tomb(ref),'ok','4 source_ref accepts '||ref) from unnest(array['reg:0123456789abcdef','app:0123456789abcdef','new:0123456789abcdef','hst:0123456789abcdef']) ref;
select is(pg_temp.tomb(ref),'23514 erased_refs_source_ref_check','4 source_ref refuses '||label) from (values
 ('another kind (hc:)','hc:0123456789abcdef'),('pid:','pid:0123456789abcdef'),('15 hex','reg:0123456789abcde'),('17 hex','reg:0123456789abcdef0'),
 ('upper-case hex','reg:0123456789ABCDEF'),('an upper-case kind','REG:0123456789abcdef'),('a non-hex letter','reg:0123456789abcdeg'),
 ('a leading space',' reg:0123456789abcdef'),('a trailing newline',E'reg:0123456789abcdef\n'),('the empty string','')) v(label,ref);
select matches(pg_temp.tomb(null),'^23502 ','4 source_ref refuses NULL (23502)');
select is(pg_temp.tomb('reg:0123456789abcdef',req),'23514 erased_refs_request_check','4 request refuses '||req) from unnest(array['DR-26-001','dr-2026-001','DR-2026-0001','DR-2026-01','']) req;
select is(pg_temp.tomb('reg:00000000000000e0','DR-2026-002'),'23505 erased_refs_pkey','4 a duplicate (org_id, source_ref) raises 23505');
select is(pg_temp.tomb('reg:00000000000000e0','DR-2026-002','22222222-2222-4222-8222-222222222222'),'ok','4 the same ref in another school is its own tombstone');
select is(pg_temp.tomb('reg:0123456789abcdef','DR-2026-001','33333333-3333-4333-8333-333333333333'),'23503 erased_refs_org_id_fkey','4 an unknown school raises 23503');
select ok((select erased_at is not null from import_private.erased_refs where source_ref='reg:00000000000000e0'),'4 erased_at defaults to now()');

-- ---------------------------------------------------------------------------------------------------------------
-- 5. migration_runs: kind, the history window and the versions.
-- ---------------------------------------------------------------------------------------------------------------
select is((select string_agg(conname::text||'='||convalidated,',' order by conname) from pg_constraint where conrelid='import_private.migration_runs'::regclass
  and conname in ('migration_runs_kind_check','migration_runs_parser_version_check','migration_runs_mapping_version_check','migration_run_kind_columns')),
 'migration_run_kind_columns=true,migration_runs_kind_check=true,migration_runs_mapping_version_check=true,migration_runs_parser_version_check=true',
 '5 the four new CHECKs exist and are validated (every row that existed at install time passed)');
select lives_ok($$alter table import_private.migration_runs validate constraint migration_run_kind_columns$$,'5 validate constraint passes on the rows here');
select is((select string_agg(column_name||':'||data_type||':'||is_nullable||':'||coalesce(column_default,''),',' order by ordinal_position) from information_schema.columns
  where table_schema='import_private' and table_name='migration_runs' and column_name in ('go_live','run_window','kind','history_from','history_to','as_of','parser_version','mapping_version')),
 'go_live:date:YES:,run_window:text:NO:,kind:text:NO:''load''::text,history_from:date:YES:,history_to:date:YES:,as_of:timestamp with time zone:YES:,parser_version:text:YES:,mapping_version:text:YES:',
 '5 kind defaults to load and is NOT NULL; go_live may be NULL; run_window stays NOT NULL; the five history columns are nullable');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select lives_ok($$select set_config('test.load_run',public.begin_migration_run(repeat('a',64),'[{"role":"classdb","sha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}]','2026-10-06','RD1','00000000000000f1')::text,true)$$,
 '5 an admin opens a run through the existing begin_migration_run (history runs of the school standing)');
reset role;
select is((select concat_ws('|',kind,go_live,coalesce(history_from::text,'-'),coalesce(history_to::text,'-'),coalesce(as_of::text,'-'),coalesce(parser_version,'-'),coalesce(mapping_version,'-'),coalesce(parent_run_id::text,'-'))
  from import_private.migration_runs where id=current_setting('test.load_run')::uuid),'load|2026-10-06|-|-|-|-|-|-',
 '5 a run begun by the existing function has kind load, its go_live and no history value');
select is((select concat_ws('|',kind,coalesce(go_live::text,'-'),history_from,history_to,as_of at time zone 'Asia/Bangkok',parser_version,mapping_version,run_window)
  from import_private.migration_runs where id='e2a60000-0000-4000-8000-000000000001'),'history|-|2026-04-05|2026-10-04|2026-10-05 00:00:00|synthetic-1|synthetic-1|history',
 '5 the history run keeps its window, as_of and versions, with no go_live');
select is(pg_temp.run_row(jsonb_build_object(col,null)),'23514 migration_run_kind_columns','5 a history run without '||col||' raises 23514')
 from unnest(array['history_from','history_to','as_of','parser_version','mapping_version']) col;
select is(pg_temp.run_row('{"go_live":"2026-10-06"}'),'23514 migration_run_kind_columns','5 a history run with go_live set raises 23514');
select is(pg_temp.run_row(jsonb_build_object('parent_run_id',current_setting('test.load_run'))),'23514 migration_run_kind_columns','5 a history run with a parent raises 23514');
select is(pg_temp.run_row('{"history_from":"2026-10-05","history_to":"2026-10-04"}'),'23514 migration_run_kind_columns','5 a history window with from after to raises 23514');
select is(pg_temp.run_row('{"history_from":"2026-10-04","history_to":"2026-10-04"}'),'ok','5 a one-day window (from = to) is accepted');
select is(pg_temp.run_row(jsonb_build_object('kind','load','go_live','2026-10-06','run_window','RD1','history_from',null,'history_to',null,'as_of',null,'parser_version',null,'mapping_version',null)),
 'ok','5 a load row with go_live and no history value is accepted');
select is(pg_temp.run_row(jsonb_build_object('kind','load','go_live','2026-10-06','run_window','RD1','history_from',null,'history_to',null,'as_of',null,'parser_version',null,'mapping_version',null)
  ||jsonb_build_object(v.col,v.val)),'23514 migration_run_kind_columns','5 a load row with '||v.col||' raises 23514') from (values
 ('history_from','2026-04-05'),('history_to','2026-10-04'),('as_of','2026-10-05T00:00:00+07:00'),('parser_version','synthetic-1'),('mapping_version','synthetic-1')) v(col,val);
select is(pg_temp.run_row(jsonb_build_object('kind','load','go_live',null,'run_window','RD1','history_from',null,'history_to',null,'as_of',null,'parser_version',null,'mapping_version',null)),
 '23514 migration_run_kind_columns','5 a load row without go_live raises 23514 (go_live is nullable for history runs only)');
select matches(pg_temp.run_row('{"kind":"other"}'),'^23514 (migration_runs_kind_check|migration_run_kind_columns)$','5 kind other raises 23514');
select matches(pg_temp.run_row('{"kind":null}'),'^23502 ','5 kind NULL raises 23502');
select matches(pg_temp.run_row('{"run_window":null}'),'^23502 ','5 a history run still needs run_window (23502)');
select is(pg_temp.run_row(jsonb_build_object(v.col,v.val)),'23514 migration_runs_'||v.col||'_check','5 '||v.col||' refuses '||v.label) from (values
 ('a 41-character token',repeat('v',41)),('the empty token',''),('a token with a space','v 1'),('a token with a slash','v/1'),
 ('a token with a trailing newline',E'v1\n'),('a token with a Thai letter','v'||chr(3585))) t(label,val)
 cross join unnest(array['parser_version','mapping_version']) v0(col), lateral (select v0.col, t.val, t.label) v;
select is(pg_temp.run_row(jsonb_build_object('parser_version',v,'mapping_version',v)),'ok','5 the version token accepts '||label) from (values
 ('40 characters',repeat('v',40)),('one character','v'),('letters, digits, dot, underscore and hyphen','Az09._-')) t(label,v);

-- ---------------------------------------------------------------------------------------------------------------
-- 6. ops_settings.history_enabled: owner SQL only.
-- ---------------------------------------------------------------------------------------------------------------
select is((select data_type||'|'||is_nullable||'|'||column_default from information_schema.columns where table_schema='public' and table_name='ops_settings' and column_name='history_enabled'),
 'boolean|NO|false','6 history_enabled is boolean NOT NULL DEFAULT false');
select is((select coalesce(string_agg(r||':'||p,',' order by r,p),'') from unnest(array['anon','authenticated','service_role']) r cross join unnest(array['INSERT','UPDATE']) p
 where has_column_privilege(r,'public.ops_settings','history_enabled',p)),'','6 no API role may insert or update the column');
select is((select coalesce(string_agg(n.nspname||'.'||p.proname,',' order by n.nspname,p.proname),'') from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname in ('public','import_private','history_private','account_private') and p.prosrc ~* 'history_enabled'),
 'import_private.require_history_on,public.apply_history_batch,public.begin_history_run,public.history_verify',
 '6 only the H0b/H0e readers name history_enabled (set_ops_settings does not)');
select is((select coalesce(string_agg(n.nspname||'.'||p.proname,',' order by 1),'') from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname in ('public','import_private','history_private','account_private') and p.prosrc ~* '(set\s+|,\s*)history_enabled\s*='),'',
 '6 and none of them assigns it: nothing but owner SQL writes it');
select is(pg_get_function_identity_arguments('public.set_ops_settings(timestamptz,boolean)'::regprocedure),'p_cutover_at timestamp with time zone, p_pay_locks_enabled boolean',
 '6 set_ops_settings has no argument for it');
select is((select count(*)::integer from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111'),0,'6 school A has no settings row yet');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select throws_ok($$select public.set_ops_settings(null,false)$$,'55000','Cutover has history','6 clearing the cutover over loaded history is refused (H0b 6)');
select is(public.set_ops_settings('2026-10-06 00:00+07',false)->'history_enabled','false'::jsonb,'6 set_ops_settings creates the row with history off, and its reply carries the key');
select throws_ok($$update public.ops_settings set history_enabled=true$$,'42501',null,'6 a signed-in admin cannot switch history on by UPDATE');
select throws_ok($$insert into public.ops_settings(org_id,history_enabled) values('11111111-1111-4111-8111-111111111111',true) on conflict (org_id) do update set history_enabled=true$$,
 '42501',null,'6 nor by an upsert');
reset role;
select set_config('request.jwt.claim.sub','',true);
set local role service_role;
select throws_ok($$update public.ops_settings set history_enabled=true$$,'42501',null,'6 service_role cannot switch history on');
reset role;
select is((select history_enabled from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111'),false,'6 the switch is still off');
select lives_ok($$update public.ops_settings set history_enabled = true, updated_at = now() where org_id = '11111111-1111-4111-8111-111111111111'$$,
 '6 the owner switches history on with the migration''s documented UPDATE');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is(public.set_ops_settings('2026-10-06 00:00+07',true)->'history_enabled','true'::jsonb,'6 set_ops_settings keeps history on when it changes the cutover and the pay-lock switch');
select is(public.set_ops_settings('2026-10-07 00:00+07',false)->'history_enabled','true'::jsonb,'6 and when it moves them again');
reset role;
select is((select history_enabled from public.ops_settings where org_id='11111111-1111-4111-8111-111111111111'),true,'6 the row still says on');
select lives_ok($$update public.ops_settings set history_enabled = false, updated_at = now() where org_id = '11111111-1111-4111-8111-111111111111'$$,'6 the owner switches it off again');
select throws_ok($$update public.ops_settings set history_enabled = null where org_id = '11111111-1111-4111-8111-111111111111'$$,'23502',null,'6 NULL is refused');

-- ---------------------------------------------------------------------------------------------------------------
-- 7. CHECK boundaries, keys and links.
-- ---------------------------------------------------------------------------------------------------------------
-- Structure first: every foreign key is composite on org_id and NO ACTION.
select is((select count(*)::integer from pg_constraint c where c.contype='f' and c.connamespace='history_private'::regnamespace),18,'7 the history tables hold 18 foreign keys');
select is((select coalesce(string_agg(c.conname::text,',' order by c.conname),'') from pg_constraint c where c.contype='f' and c.connamespace='history_private'::regnamespace
  and (c.confdeltype<>'a' or c.confupdtype<>'a' or c.condeferrable or cardinality(c.conkey)<2
   or (select a.attname from pg_attribute a where a.attrelid=c.conrelid and a.attnum=c.conkey[1])<>'org_id'
   or (select a.attname from pg_attribute a where a.attrelid=c.confrelid and a.attnum=c.confkey[1])<>'org_id')),'',
 '7 every one is composite, org_id first on both sides, NO ACTION on delete and update, not deferrable');
select is((select string_agg(distinct c.confrelid::regclass::text collate "C",',' order by c.confrelid::regclass::text collate "C") from pg_constraint c where c.contype='f' and c.connamespace='history_private'::regnamespace
  and c.confrelid not in (select t::regclass from pg_temp.h_tables() t)),'classes,import_private.migration_runs,operational_courses,profiles,rooms',
 '7 outside the schema they point at profiles, classes, rooms, operational_courses and migration_runs only');
select is((select string_agg(indexname,',' order by indexname) from pg_indexes where schemaname='history_private'
  and indexname in ('attendance_person','reports_author_person','aliases_person','meetings_history_class','meetings_room','classes_course')),
 'aliases_person,attendance_person,classes_course,meetings_history_class,meetings_room,reports_author_person','7 the six FK-supporting indexes exist');

-- People: display_name (2.2, 2.7). A character is a code point.
select is(pg_temp.put('people',jsonb_build_object('display_name',v)),'ok','7 display_name accepts '||label) from (values
 ('1 code point','D'),('100 code points (ASCII)',repeat('d',100)),('100 Thai code points (300 bytes)',repeat(chr(3585),100)),
 ('100 code points outside the BMP (400 bytes, 200 UTF-16 units)',repeat(chr(128512),100)),('a single space inside','Demo Former Pupil'),
 ('a precomposed (NFC) letter','Demo '||chr(233)),('Thai text with tone marks (NFC)',chr(3609)||chr(3657)||chr(3635))) t(label,v);
select is(pg_temp.put('people',jsonb_build_object('display_name',v)),'23514 people_display_name_check','7 display_name refuses '||label) from (values
 ('0 code points',''),('101 code points',repeat('d',101)),('101 code points outside the BMP',repeat(chr(128512),101)),
 ('a leading space',' Demo'),('a trailing space','Demo '),('a double space','Demo  Pupil'),('only a space',' '),
 ('a decomposed (non-NFC) letter','Demo e'||chr(769)),('a tab','Demo'||chr(9)||'Pupil'),('a line feed','Demo'||chr(10)||'Pupil'),
 ('U+0085','Demo'||chr(133)||'Pupil'),('a no-break space','Demo'||chr(160)||'Pupil'),('a soft hyphen','Demo'||chr(173)||'Pupil'),
 ('a zero-width space','Demo'||chr(8203)||'Pupil'),('a zero-width joiner','Demo'||chr(8205)||'Pupil'),('a word joiner','Demo'||chr(8288)||'Pupil'),
 ('a right-to-left override','Demo'||chr(8238)||'Pupil'),('an ideographic space','Demo'||chr(12288)||'Pupil'),('a byte-order mark',chr(65279)||'Demo'),
 ('a line separator','Demo'||chr(8232)||'Pupil'),('an Arabic letter mark','Demo'||chr(1564)||'Pupil')) t(label,v);
-- People: the two forms.
select is(pg_temp.put('people',p),want,'7 people: '||label) from (values
 ('a former person (no profile, a name, an hst: ref)','{}'::jsonb,'ok'),
 ('a former person with a reg: ref is refused','{"source_ref":"reg:00000000000000aa"}','23514 people_former_ref'),
 ('a former person with an app: ref is refused','{"source_ref":"app:00000000000000aa"}','23514 people_former_ref'),
 ('a former person without a ref is refused','{"source_ref":null}','23514 people_former_ref'),
 ('neither profile nor name is refused','{"display_name":null}','23514 people_former_or_linked'),
 ('a linked person with a reg: ref','{"profile_id":"00000000-0000-4000-8000-000000000005","display_name":null,"source_ref":"reg:00000000000000aa"}','ok'),
 ('a linked person with an app: ref','{"profile_id":"00000000-0000-4000-8000-000000000005","display_name":null,"source_ref":"app:00000000000000aa"}','ok'),
 ('a linked person with no ref (chosen by the admin)','{"profile_id":"00000000-0000-4000-8000-000000000005","display_name":null,"source_ref":null}','ok'),
 ('a linked person that kept its hst: ref','{"profile_id":"00000000-0000-4000-8000-000000000005","display_name":null}','ok'),
 ('a linked person with a second copy of the name is refused','{"profile_id":"00000000-0000-4000-8000-000000000005"}','23514 people_former_or_linked'),
 ('a new: ref is refused','{"profile_id":"00000000-0000-4000-8000-000000000005","display_name":null,"source_ref":"new:00000000000000aa"}','23514 people_source_ref_check'),
 ('an hst: ref with upper-case hex is refused','{"source_ref":"hst:00000000000000AA"}','23514 people_source_ref_check'),
 ('an hst: ref with 15 hex is refused','{"source_ref":"hst:00000000000000a"}','23514 people_source_ref_check'),
 ('an hst: ref with 17 hex is refused','{"source_ref":"hst:00000000000000aaa"}','23514 people_source_ref_check'),
 ('a second person for one profile raises 23505','{"profile_id":"00000000-0000-4000-8000-000000000004","display_name":null,"source_ref":null}','23505 people_org_id_profile_id_key'),
 ('a second person with one ref raises 23505','{"source_ref":"hst:00000000000000a1"}','23505 people_source_ref'),
 ('the same ref in another school is another person','{"org_id":"22222222-2222-4222-8222-222222222222","run_id":"e2a60000-0000-4000-8000-000000000002","source_ref":"hst:00000000000000a1"}','ok'),
 ('a profile of another school raises 23503','{"profile_id":"00000000-0000-4000-8000-000000000008","display_name":null}','23503 people_org_id_profile_id_fkey'),
 ('an unknown profile raises 23503','{"profile_id":"00000000-0000-4000-8000-0000000000ee","display_name":null}','23503 people_org_id_profile_id_fkey'),
 ('a run of another school raises 23503','{"run_id":"e2a60000-0000-4000-8000-000000000002"}','23503 people_org_id_run_id_fkey')) t(label,p,want);
select is((select count(*)::integer from information_schema.columns where table_schema='history_private' and table_name='people' and column_name ~ 'role|login|email|phone|password|username'),0,
 '7 people has no role, login or contact column');
-- Aliases.
select is(pg_temp.put('aliases',p),want,'7 aliases: '||label) from (values
 ('an hst: alias','{}'::jsonb,'ok'),
 ('a reg: alias is refused','{"source_ref":"reg:00000000000000aa"}','23514 aliases_source_ref_check'),
 ('an alias known in the school raises 23505','{"source_ref":"hst:00000000000000b1"}','23505 aliases_org_id_source_ref_key'),
 ('a person of another school raises 23503','{"person_id":"a6000000-0000-4000-8000-0000000000af"}','23503 aliases_org_id_person_id_fkey'),
 ('a run of another school raises 23503','{"run_id":"e2a60000-0000-4000-8000-000000000002"}','23503 aliases_org_id_run_id_fkey')) t(label,p,want);

-- Classes: current or ended (4.2, 4.3).
select is(pg_temp.put('classes',p),want,'7 classes: '||label) from (values
 ('an ended class: code, anchor, branch unknown (NULL), no end','{}'::jsonb,'ok'),
 ('an ended class with a branch, a course and an end date','{"branch":"Demo Branch","course_id":"c0a60000-0000-4000-8000-000000000001","ends_on":"2026-09-30"}','ok'),
 ('an ended class that ends on its anchor day','{"ends_on":"2026-04-05"}','ok'),
 ('an ended class that ends before its anchor is refused','{"ends_on":"2026-04-04"}','23514 classes_shape'),
 ('an ended class without its anchor is refused','{"starts_on":null}','23514 classes_shape'),
 ('a current class: the class link only','{"class_id":"c1000000-0000-4000-8000-000000000002","code":null,"starts_on":null}','ok'),
 ('a current class may carry a course','{"class_id":"c1000000-0000-4000-8000-000000000002","code":null,"starts_on":null,"course_id":"c0a60000-0000-4000-8000-000000000001"}','ok'),
 ('a current class with a code is refused','{"class_id":"c1000000-0000-4000-8000-000000000002","starts_on":null}','23514 classes_shape'),
 ('a current class with a branch is refused','{"class_id":"c1000000-0000-4000-8000-000000000002","code":null,"starts_on":null,"branch":"Demo Branch"}','23514 classes_shape'),
 ('a current class with starts_on is refused','{"class_id":"c1000000-0000-4000-8000-000000000002","code":null}','23514 classes_shape'),
 ('a current class with ends_on is refused','{"class_id":"c1000000-0000-4000-8000-000000000002","code":null,"starts_on":null,"ends_on":"2026-09-30"}','23514 classes_shape'),
 ('a second history class for one current class raises 23505','{"class_id":"c1000000-0000-4000-8000-000000000001","code":null,"starts_on":null}','23505 classes_current'),
 ('an upper-case code is refused','{"code":"ZZH99"}','23514 classes_code_check'),
 ('a code with a leading space is refused','{"code":" zzh99"}','23514 classes_code_check'),
 ('an empty code is refused','{"code":""}','23514 classes_code_check'),
 ('an empty branch is refused (NULL when unknown, never the empty string)','{"branch":""}','23514 classes_branch_check'),
 ('a branch with a trailing space is refused','{"branch":"Demo Branch "}','23514 classes_branch_check'),
 ('an hm: key is refused','{"source_key":"hm:00000000000000aa"}','23514 classes_source_key_check'),
 ('a key with 15 hex is refused','{"source_key":"hc:00000000000000a"}','23514 classes_source_key_check'),
 ('a known key raises 23505','{"source_key":"hc:00000000000000c1"}','23505 classes_org_id_source_key_key'),
 ('a class of another school raises 23503','{"class_id":"c2000000-0000-4000-8000-000000000001","code":null,"starts_on":null}','23503 classes_org_id_class_id_fkey'),
 ('a course of another school raises 23503','{"course_id":"c0a60000-0000-4000-8000-000000000002"}','23503 classes_org_id_course_id_fkey'),
 ('a run of another school raises 23503','{"run_id":"e2a60000-0000-4000-8000-000000000002"}','23503 classes_org_id_run_id_fkey')) t(label,p,want);
select matches(pg_temp.put('classes','{"code":null}'),'^23514 classes_(current_or_code|shape)$','7 classes: neither a class link nor a code is refused');
select is(pg_temp.put('classes',jsonb_build_object(col,v)),want,'7 classes: '||label) from (values
 ('a 60-character code','code',repeat('z',60),'ok'),('a 61-character code is refused','code',repeat('z',61),'23514 classes_code_check'),
 ('a code with a control character is refused','code','zz'||chr(9)||'h','23514 classes_code_check'),
 ('a 60-character branch','branch',repeat('b',60),'ok'),('a 61-character branch is refused','branch',repeat('b',61),'23514 classes_branch_check')) t(label,col,v,want);

-- Meetings: whole minutes, 1 to 480 minutes, in three session time zones (the CHECK must not follow the session zone).
create temp table h_meeting_cases(n integer, label text, p jsonb, want text);
insert into h_meeting_cases values
 (1,'a 60-minute meeting','{}','ok'),
 (2,'a 1-minute meeting','{"ends_at":"2026-05-03T10:01:00+07:00"}','ok'),
 (3,'a 480-minute meeting','{"ends_at":"2026-05-03T18:00:00+07:00"}','ok'),
 (4,'a 481-minute meeting is refused','{"ends_at":"2026-05-03T18:01:00+07:00"}','23514 meetings_length'),
 (5,'a zero-length meeting is refused','{"ends_at":"2026-05-03T10:00:00+07:00"}','23514 meetings_length'),
 (6,'an end before the start is refused','{"ends_at":"2026-05-03T09:00:00+07:00"}','23514 meetings_length'),
 (7,'a start with 30 seconds is refused','{"starts_at":"2026-05-03T10:00:30+07:00"}','23514 meetings_whole_minutes'),
 (8,'an end with 1 second is refused','{"ends_at":"2026-05-03T11:00:01+07:00"}','23514 meetings_whole_minutes'),
 (9,'a start with half a second is refused','{"starts_at":"2026-05-03T10:00:00.5+07:00"}','23514 meetings_whole_minutes'),
 (10,'an end with one microsecond is refused','{"ends_at":"2026-05-03T11:00:00.000001+07:00"}','23514 meetings_whole_minutes'),
 (11,'a meeting across Bangkok midnight','{"starts_at":"2026-05-03T23:30:00+07:00","ends_at":"2026-05-04T00:30:00+07:00"}','ok'),
 (12,'the same instants written in UTC','{"starts_at":"2026-05-03T03:00:00Z","ends_at":"2026-05-03T04:00:00Z"}','ok');
select is(pg_temp.put('meetings',c.p,z.tz),c.want,'7 meetings ['||z.tz||']: '||c.label) from h_meeting_cases c
 cross join unnest(array['UTC','Asia/Bangkok','Asia/Kathmandu']) z(tz) order by z.tz,c.n;
select is(current_setting('timezone'),(select setting from pg_settings where name='TimeZone'),'7 the time-zone cases left the session zone alone');
select is(pg_temp.put('meetings',p),want,'7 meetings: '||label) from (values
 ('a known kind','{"kind":"makeup"}'::jsonb,'ok'),
 ('an unknown kind word is refused','{"kind":"lecture"}','23514 meetings_kind_check'),
 ('a room of the school','{"room_id":"b1000000-0000-4000-8000-000000000002"}','ok'),
 ('a room of another school raises 23503','{"room_id":"b2000000-0000-4000-8000-000000000001"}','23503 meetings_org_id_room_id_fkey'),
 ('a second meeting of the class at the same time and room, under another key (no exclusion constraint)',
  '{"starts_at":"2026-05-02T10:00:00+07:00","ends_at":"2026-05-02T11:30:00+07:00","room_id":"b1000000-0000-4000-8000-000000000001"}','ok'),
 ('a known key raises 23505','{"source_key":"hm:00000000000000d1"}','23505 meetings_org_id_source_key_key'),
 ('an hc: key is refused','{"source_key":"hc:00000000000000aa"}','23514 meetings_source_key_check'),
 ('an unknown history class raises 23503','{"history_class_id":"a6000000-0000-4000-8000-0000000000ee"}','23503 meetings_org_id_history_class_id_fkey'),
 ('a run of another school raises 23503','{"run_id":"e2a60000-0000-4000-8000-000000000002"}','23503 meetings_org_id_run_id_fkey')) t(label,p,want);
select is((select count(*)::integer from information_schema.columns where table_schema='history_private'
  and column_name ~ 'pay|amount|rate|status|teacher|round|cancel' and not (table_name='attendance' and column_name='status')),0,
 '7 no history table has a pay, status, teacher, round or cancel column (attendance.status aside)');

-- Reports: submitted_at in whole seconds; lessons; totals; author.
select is(pg_temp.put('reports',c.p,z.tz),c.want,'7 reports ['||z.tz||']: '||c.label) from (values
 (1,'submitted_at in whole seconds','{"submitted_at":"2026-05-02T12:00:05+07:00"}'::jsonb,'ok'),
 (2,'submitted_at with half a second is refused','{"submitted_at":"2026-05-02T12:00:05.5+07:00"}','23514 reports_submitted_at_check'),
 (3,'submitted_at with one microsecond is refused','{"submitted_at":"2026-05-02T12:00:05.000001+07:00"}','23514 reports_submitted_at_check'),
 (4,'no submitted_at','{"submitted_at":null}','ok')) c(n,label,p,want)
 cross join unnest(array['UTC','Asia/Bangkok','Asia/Kathmandu']) z(tz) order by z.tz,c.n;
select is(pg_temp.put('reports',jsonb_build_object('lessons',v)),want,'7 lessons: '||label) from (values
 ('no token','[]'::jsonb,'ok'),
 ('20 tokens',(select jsonb_agg('Synthetic lesson '||g) from generate_series(1,20) g),'ok'),
 ('21 tokens are refused',(select jsonb_agg('Synthetic lesson '||g) from generate_series(1,21) g),'23514 reports_lessons_check'),
 ('a 1-character token',jsonb_build_array('L'),'ok'),
 ('an 80-character token',jsonb_build_array(repeat('L',80)),'ok'),
 ('a token of 80 code points outside the BMP',jsonb_build_array(repeat(chr(128512),80)),'ok'),
 ('an 81-character token is refused',jsonb_build_array(repeat('L',81)),'23514 reports_lessons_check'),
 ('an empty token is refused',jsonb_build_array(''),'23514 reports_lessons_check'),
 ('a NULL element is refused','["Synthetic lesson",null]','23514 reports_lessons_check'),
 ('a token with a leading space is refused',jsonb_build_array(' Synthetic lesson'),'23514 reports_lessons_check'),
 ('a token with a trailing space is refused',jsonb_build_array('Synthetic lesson '),'23514 reports_lessons_check'),
 ('a token with a trailing no-break space is refused',jsonb_build_array('Synthetic lesson'||chr(160)),'23514 reports_lessons_check'),
 ('a token with a control character is refused',jsonb_build_array('Synthetic'||chr(7)||'lesson'),'23514 reports_lessons_check'),
 ('a token with a line feed inside is refused',jsonb_build_array('Synthetic'||chr(10)||'lesson'),'23514 reports_lessons_check'),
 ('a decomposed (non-NFC) token is refused',jsonb_build_array('Synthetic e'||chr(769)),'23514 reports_lessons_check'),
 ('the same token twice (order and repeats are content)',jsonb_build_array('Synthetic lesson','Synthetic lesson'),'ok'),
 ('a token with a space inside',jsonb_build_array('Synthetic  lesson'),'ok')) t(label,v,want);
select matches(pg_temp.put('reports','{"lessons":null}'),'^23502 ','7 lessons: NULL instead of an array raises 23502');
select is(pg_temp.attempt(array[format($f$insert into history_private.reports(org_id,run_id,source_key,meeting_id,author_person_id,lessons,decision_sha256)
  values('11111111-1111-4111-8111-111111111111','e2a60000-0000-4000-8000-000000000001','hr:00000000000000aa','a6000000-0000-4000-8000-0000000000d1',
   'a6000000-0000-4000-8000-0000000000a2',%L::text[],repeat('9',64))$f$,v)]),want,'7 lessons: '||label) from (values
 ('a one-dimensional array from 1','{a,b}','ok'),
 ('a two-dimensional array is refused','{{a,b}}','23514 reports_lessons_check'),
 ('an array that starts at 0 is refused','[0:1]={a,b}','23514 reports_lessons_check'),
 ('an array that starts at 2 is refused','[2:3]={a,b}','23514 reports_lessons_check')) t(label,v,want);
select is(pg_temp.put('reports',p),want,'7 reports: '||label) from (values
 ('totals 0 and 0','{"reported_present":0,"reported_total":0}'::jsonb,'ok'),
 ('totals 200 and 200','{"reported_present":200,"reported_total":200}','ok'),
 ('present above total is kept as parsed','{"reported_present":5,"reported_total":2}','ok'),
 ('present -1 is refused','{"reported_present":-1}','23514 reports_reported_present_check'),
 ('present 201 is refused','{"reported_present":201}','23514 reports_reported_present_check'),
 ('total -1 is refused','{"reported_total":-1}','23514 reports_reported_total_check'),
 ('total 201 is refused','{"reported_total":201}','23514 reports_reported_total_check'),
 ('a 63-hex decision hash is refused','{"decision_sha256":"999999999999999999999999999999999999999999999999999999999999999"}','23514 reports_decision_sha256_check'),
 ('an upper-case decision hash is refused','{"decision_sha256":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"}','23514 reports_decision_sha256_check'),
 ('an hm: key is refused','{"source_key":"hm:00000000000000aa"}','23514 reports_source_key_check'),
 ('a known key raises 23505','{"source_key":"hr:00000000000000e1"}','23505 reports_org_id_source_key_key'),
 ('no author and not erased is refused','{"author_person_id":null}','23514 reports_author'),
 ('an author and erased true is refused','{"author_erased":true}','23514 reports_author_erased'),
 ('a second report of one author for one meeting raises 23505','{"author_person_id":"a6000000-0000-4000-8000-0000000000a1"}','23505 reports_meeting_id_author_person_id_key'),
 ('a second author for the meeting','{"author_person_id":"a6000000-0000-4000-8000-0000000000a3"}','ok'),
 ('an author of another school raises 23503','{"author_person_id":"a6000000-0000-4000-8000-0000000000af"}','23503 reports_org_id_author_person_id_fkey'),
 ('an unknown meeting raises 23503','{"meeting_id":"a6000000-0000-4000-8000-0000000000ee"}','23503 reports_org_id_meeting_id_fkey'),
 ('a run of another school raises 23503','{"run_id":"e2a60000-0000-4000-8000-000000000002"}','23503 reports_org_id_run_id_fkey')) t(label,p,want);

-- Attendance (3).
select is(pg_temp.put('attendance',p),want,'7 attendance: '||label) from (values
 ('status unknown','{}'::jsonb,'ok'),('status present','{"status":"present"}','ok'),('status absent','{"status":"absent"}','ok'),
 ('another status word is refused','{"status":"late"}','23514 attendance_status_check'),
 ('an empty status is refused','{"status":""}','23514 attendance_status_check'),
 ('one person twice in a report raises 23505','{"person_id":"a6000000-0000-4000-8000-0000000000a2"}','23505 attendance_pkey'),
 ('a person of another school raises 23503','{"person_id":"a6000000-0000-4000-8000-0000000000af"}','23503 attendance_org_id_person_id_fkey'),
 ('an unknown report raises 23503','{"report_id":"a6000000-0000-4000-8000-0000000000ee"}','23503 attendance_org_id_report_id_fkey')) t(label,p,want);
select matches(pg_temp.put('attendance','{"status":null}'),'^23502 ','7 attendance: a NULL status raises 23502 (never stored as absent)');

-- Notes (5, 6.1).
select is(pg_temp.put('notes',jsonb_build_object('body',v)),want,'7 notes: '||label) from (values
 ('1 character','S','ok'),
 ('50,000 code points',repeat('s',50000),'ok'),
 ('50,000 code points outside the BMP (200,000 bytes)',repeat(chr(128512),50000),'ok'),
 ('50,001 code points are refused',repeat('s',50001),'23514 notes_body_check'),
 ('the empty string is refused','','23514 notes_body_check'),
 ('a line feed is accepted','Synthetic line 1'||chr(10)||'Synthetic line 2','ok'),
 ('a carriage return is refused','Synthetic line 1'||chr(13)||'Synthetic line 2','23514 notes_body_check'),
 ('CRLF is refused','Synthetic line 1'||chr(13)||chr(10)||'Synthetic line 2','23514 notes_body_check'),
 ('leading and trailing spaces are kept (no trim)','  Synthetic note  ','ok'),
 ('only a space is refused',' ','23514 notes_body_check'),
 ('only line feeds and tabs are refused',chr(10)||chr(9)||chr(10),'23514 notes_body_check'),
 ('only a no-break space is refused',chr(160),'23514 notes_body_check'),
 ('only an ideographic space is refused',chr(12288),'23514 notes_body_check'),
 ('only a zero-width space is refused',chr(8203),'23514 notes_body_check'),
 ('only a word joiner is refused',chr(8288),'23514 notes_body_check'),
 ('only a byte-order mark is refused',chr(65279),'23514 notes_body_check'),
 ('spaces and zero-width characters together are refused',' '||chr(8203)||chr(10)||chr(8205)||chr(8204),'23514 notes_body_check'),
 ('a decomposed (non-NFC) letter is refused','Synthetic e'||chr(769),'23514 notes_body_check'),
 ('the precomposed (NFC) letter is accepted','Synthetic '||chr(233),'ok')) t(label,v,want);
select is(pg_temp.put('notes',p),want,'7 notes: '||label) from (values
 ('a comment about a pupil who attended','{}'::jsonb,'ok'),
 ('a second class note for the report raises 23505','{"person_id":null}','23505 notes_class_note'),
 ('a second comment about the same pupil raises 23505','{"person_id":"a6000000-0000-4000-8000-0000000000a2"}','23505 notes_report_id_person_id_key'),
 ('a comment about a person with no attendance row raises 23503','{"person_id":"a6000000-0000-4000-8000-0000000000a1"}','23503 notes_org_id_report_id_person_id_fkey'),
 ('a class note for the second report','{"report_id":"a6000000-0000-4000-8000-0000000000e2","person_id":null}','ok'),
 ('a note filed under another school raises 23503','{"org_id":"22222222-2222-4222-8222-222222222222","person_id":null,"report_id":"a6000000-0000-4000-8000-0000000000e2"}','23503 notes_org_id_report_id_fkey')) t(label,p,want);
select matches(pg_temp.put('notes','{"body":null}'),'^23502 ','7 notes: a NULL body raises 23502');

-- Batch receipts: the counts object (6.1).
select is(pg_temp.receipt(pg_temp.counts()::text),'ok','7 counts: the seven keys with zeroes are accepted');
select is(pg_temp.receipt(jsonb_set(pg_temp.counts(),'{attendance,present}','999999999')::text),'ok','7 counts: 999999999 is accepted');
select is(pg_temp.receipt(v),'23514 batches_counts_check','7 counts: a top-level '||label||' raises 23514 (not another error)') from (values
 ('number','1'),('string','"x"'),('boolean','true'),('empty array','[]'),('array holding the object','['||pg_temp.counts()::text||']'),('JSON null','null'),('empty object','{}')) t(label,v);
select is(pg_temp.receipt(v::text),'23514 batches_counts_check','7 counts: '||label||' is refused') from (values
 ('a missing key (no notes)',pg_temp.counts()-'notes'),
 ('an extra key',pg_temp.counts()||'{"sessions":{"created":0,"existing":0}}'),
 ('a missing inner key',pg_temp.counts()#-'{people,linked}'),
 ('an extra inner key',jsonb_set(pg_temp.counts(),'{classes,linked}','0')),
 ('a string value',jsonb_set(pg_temp.counts(),'{attendance,present}','"1"')),
 ('1.5',jsonb_set(pg_temp.counts(),'{attendance,present}','1.5')),
 ('-1',jsonb_set(pg_temp.counts(),'{attendance,present}','-1')),
 ('1000000000',jsonb_set(pg_temp.counts(),'{attendance,present}','1000000000')),
 ('a JSON null value',jsonb_set(pg_temp.counts(),'{attendance,present}','null')),
 ('a boolean value',jsonb_set(pg_temp.counts(),'{attendance,present}','true')),
 ('an array in place of a group',jsonb_set(pg_temp.counts(),'{notes}','[0,0]')),
 ('a number in place of a group',jsonb_set(pg_temp.counts(),'{notes}','0')),
 ('a JSON null in place of a group',jsonb_set(pg_temp.counts(),'{notes}','null')),
 ('an empty group',jsonb_set(pg_temp.counts(),'{notes}','{}'))) t(label,v);
select matches(pg_temp.attempt(array[$$insert into history_private.batches(org_id,run_id,batch_no,batch_sha256,counts)
 values('11111111-1111-4111-8111-111111111111','e2a60000-0000-4000-8000-000000000001',2,repeat('b',64),null)$$]),'^23502 ','7 counts: an SQL NULL raises 23502');
select is(pg_temp.put('batches',p),want,'7 batches: '||label) from (values
 ('batch 2 after batch 1','{}'::jsonb,'ok'),
 ('batch 0 is refused','{"batch_no":0}','23514 batches_batch_no_check'),
 ('a second receipt for batch 1 raises 23505','{"batch_no":1}','23505 batches_pkey'),
 ('an upper-case batch hash is refused','{"batch_sha256":"BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB"}','23514 batches_batch_sha256_check'),
 ('a run of another school raises 23503','{"run_id":"e2a60000-0000-4000-8000-000000000002"}','23503 batches_org_id_run_id_fkey'),
 ('an unknown run raises 23503','{"run_id":"e2a60000-0000-4000-8000-0000000000ee"}','23503 batches_org_id_run_id_fkey')) t(label,p,want);

-- Deletes of rows that history links to are refused (NO ACTION): nothing drops history without being counted.
select is(pg_temp.attempt(array[stmt]),want,'7 delete: '||label||' raises 23503') from (values
 ('the Auth user of a linked profile',$$delete from auth.users where id='00000000-0000-4000-8000-000000000a61'$$,'23503 people_org_id_profile_id_fkey'),
 ('a linked profile',$$delete from public.profiles where id='00000000-0000-4000-8000-000000000a61'$$,'23503 people_org_id_profile_id_fkey'),
 ('a class linked from history',$$delete from public.classes where id='ca600000-0000-4000-8000-000000000001'$$,'23503 classes_org_id_class_id_fkey'),
 ('a room a meeting was held in',$$delete from public.rooms where id='b0a60000-0000-4000-8000-000000000001'$$,'23503 meetings_org_id_room_id_fkey'),
 ('a course a history class carries',$$delete from public.operational_courses where id='c0a60000-0000-4000-8000-000000000001'$$,'23503 classes_org_id_course_id_fkey'),
 ('a person who attended',$$delete from history_private.people where id='a6000000-0000-4000-8000-0000000000a2'$$,'23503 attendance_org_id_person_id_fkey'),
 ('a meeting with a report',$$delete from history_private.meetings where id='a6000000-0000-4000-8000-0000000000d1'$$,'23503 reports_org_id_meeting_id_fkey'),
 ('a history class with meetings',$$delete from history_private.classes where id='a6000000-0000-4000-8000-0000000000c1'$$,'23503 meetings_org_id_history_class_id_fkey')) t(label,stmt,want);
select matches(pg_temp.attempt(array[$$delete from import_private.migration_runs where id='e2a60000-0000-4000-8000-000000000001'$$]),
 '^23503 (people|aliases|classes|meetings|reports|batches)_org_id_run_id_fkey$','7 delete: a run that holds history raises 23503');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is(pg_temp.attempt(array[$$delete from public.classes where id='ca600000-0000-4000-8000-000000000001'$$]),'23503 classes_org_id_class_id_fkey',
 '7 delete: an admin''s REST delete of a class linked from history raises 23503 (H0 7, the intended refusal)');
reset role;
select is((select count(*)::integer from public.classes where id='ca600000-0000-4000-8000-000000000001')+(select count(*)::integer from public.profiles where id='00000000-0000-4000-8000-000000000a61')
 +(select count(*)::integer from public.rooms where id='b0a60000-0000-4000-8000-000000000001'),3,'7 delete: the linked rows are all still there');

-- ---------------------------------------------------------------------------------------------------------------
-- 8. Error hygiene (K21): the MESSAGE of a refusal never carries a row value.
-- ---------------------------------------------------------------------------------------------------------------
create temp table h_err(label text primary key, marker text, e jsonb);
insert into h_err values
 ('a refused UPDATE of a note (55000)','qznoteq',pg_temp.err($$update history_private.notes set body=body||' qzeditq' where person_id is null$$)),
 ('a refused UPDATE of a person (55000)','qznameq',pg_temp.err($$update history_private.people set display_name='Demo Changed qzeditq' where id='a6000000-0000-4000-8000-0000000000a1'$$)),
 ('a display_name CHECK (23514)','qzmarkerq',pg_temp.err($$insert into history_private.people(org_id,run_id,source_ref,display_name)
   values('11111111-1111-4111-8111-111111111111','e2a60000-0000-4000-8000-000000000001','hst:00000000000000aa','Demo qzmarkerq ')$$)),
 ('a note body CHECK (23514)','qzmarkerq',pg_temp.err($$insert into history_private.notes(org_id,report_id,person_id,body)
   values('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000e1','a6000000-0000-4000-8000-0000000000a3',E'Synthetic qzmarkerq\r')$$)),
 ('a second class note (23505)','qzmarkerq',pg_temp.err($$insert into history_private.notes(org_id,report_id,person_id,body)
   values('11111111-1111-4111-8111-111111111111','a6000000-0000-4000-8000-0000000000e1',null,'Synthetic qzmarkerq')$$)),
 ('a cross-school profile link (23503)','00000000-0000-4000-8000-000000000008',pg_temp.err($$insert into history_private.people(org_id,run_id,profile_id)
   values('11111111-1111-4111-8111-111111111111','e2a60000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000008')$$));
select is((select string_agg(label||' = '||(e->>'state'),' ; ' order by label) from h_err),
 'a cross-school profile link (23503) = 23503 ; a display_name CHECK (23514) = 23514 ; a note body CHECK (23514) = 23514 ; '||
 'a refused UPDATE of a note (55000) = 55000 ; a refused UPDATE of a person (55000) = 55000 ; a second class note (23505) = 23505',
 '8 the six refusals raise their SQLSTATE');
select ok(position(marker in e->>'message')=0 and position('qzeditq' in e->>'message')=0 and position('Demo' in e->>'message')=0 and position('Synthetic' in e->>'message')=0,
 '8 MESSAGE_TEXT of '||label||' carries no row value') from h_err order by label;
select is(e->>'message','History is final','8 '||label||': the fixed message') from h_err where e->>'state'='55000' order by label;
select is(coalesce(e->>'detail','')||coalesce(e->>'hint',''),'','8 '||label||': no DETAIL and no HINT') from h_err where e->>'state'='55000' order by label;
-- Recorded, not asserted: a raw 23514 / 23505 / 23503 DETAIL is PostgreSQL's own and does print row values. The
-- contract leaves this to H0b (10.1 note: validate every value before the insert, so no DETAIL can echo one), and no
-- API role can reach these tables to see it. The lines below show today's fact.
select diag('8 NOTE (not a failure) '||label||': pg_exception_detail '||case when coalesce(e->>'detail','')='' then 'is empty'
  when position(marker in e->>'detail')>0 then 'CONTAINS the row value (for H0b to keep from callers)' else 'is set, without the marked value' end) from h_err order by label;
select pass('8 the DETAIL facts above are recorded for H0b');

select * from finish();
rollback;

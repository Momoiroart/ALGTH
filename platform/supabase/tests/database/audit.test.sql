begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
select has_table('public','audit_log','audit table exists');
select ok((select relrowsecurity from pg_class where oid='public.audit_log'::regclass),'audit RLS enabled');
select ok(not has_table_privilege('anon','public.audit_log','SELECT'),'anonymous cannot read audit');
select ok(not has_sequence_privilege('authenticated','public.audit_log_id_seq','USAGE'),'client cannot allocate audit IDs');

insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001','version-audit-test','class_course','synthetic-a','{"old_version":"v1","new_version":"v2"}'),
 ('22222222-2222-4222-8222-222222222222','00000000-0000-4000-8000-000000000008','version-audit-test','class_course','synthetic-b','{}');

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select is((select count(*) from public.audit_log where action='version-audit-test'),1::bigint,'admin A sees only own audit');
select is((select entity_id from public.audit_log where action='version-audit-test'),'synthetic-a','admin A cannot see tenant B detail');
select throws_ok($$insert into public.audit_log(org_id,action,entity,entity_id) values('11111111-1111-4111-8111-111111111111','forged','course','x')$$,'42501',null,'admin cannot forge audit event');
select throws_ok('update public.audit_log set detail=detail','42501',null,'admin cannot edit audit');
select throws_ok('delete from public.audit_log','42501',null,'admin cannot delete audit');
select throws_ok('truncate public.audit_log','42501',null,'admin cannot truncate audit');
reset role;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',true);
set local role authenticated;
select is((select count(*) from public.audit_log where action='version-audit-test'),1::bigint,'admin B sees only own audit');
select is((select entity_id from public.audit_log where action='version-audit-test'),'synthetic-b','admin B cannot see tenant A detail');
reset role;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select is((select count(*) from public.audit_log where action='version-audit-test'),0::bigint,'teacher cannot read admin audit');
select throws_ok('insert into public.audit_log default values','42501',null,'teacher cannot forge audit');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
set local role authenticated;
select is((select count(*) from public.audit_log where action='version-audit-test'),0::bigint,'student cannot read audit');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',true);
set local role authenticated;
select is((select count(*) from public.audit_log where action='version-audit-test'),0::bigint,'parent cannot read audit');
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
set local role authenticated;
select is((select count(*) from public.audit_log where action='version-audit-test'),0::bigint,'frozen admin cannot read audit');
reset role;
set local role anon;
select throws_ok('select * from public.audit_log','42501',null,'anonymous cannot query audit');
reset role;

set local role service_role;
select lives_ok($$insert into public.audit_log(org_id,action,entity,entity_id) values('11111111-1111-4111-8111-111111111111','version-audit-service-test','course','synthetic-service')$$,'server role can append');
select throws_ok('update public.audit_log set detail=detail','42501',null,'server role cannot rewrite audit');
select throws_ok('delete from public.audit_log','42501',null,'server role cannot delete audit');
reset role;
select throws_ok($$update public.audit_log set detail='{}' where action='version-audit-test'$$,'55000','Audit events are append-only','even trusted owner updates hit immutable trigger');
select throws_ok('truncate public.audit_log','55000','Audit events are append-only','even trusted owner truncate hits immutable trigger');
select throws_ok($$delete from public.audit_log where action='version-audit-test'$$,'55000','Audit events are append-only','even trusted owner deletes hit immutable trigger');
select throws_ok($$insert into public.audit_log(org_id,action,entity,entity_id,detail) values('11111111-1111-4111-8111-111111111111','x','course','x','[]')$$,'23514',null,'audit detail must be an object');
select throws_ok($$insert into public.audit_log(org_id,action,entity,entity_id) values('11111111-1111-4111-8111-111111111111','','course','x')$$,'23514',null,'audit action must identify the operation');

-- Events participate in the caller's transaction; aborted pin changes leave no event.
savepoint failed_upgrade;
insert into public.audit_log(org_id,action,entity,entity_id) values('11111111-1111-4111-8111-111111111111','version-audit-rollback-test','class_course','synthetic-upgrade');
rollback to savepoint failed_upgrade;
select is((select count(*) from public.audit_log where action='version-audit-rollback-test'),0::bigint,'rollback discards audit for aborted upgrade');
select * from finish();
rollback;

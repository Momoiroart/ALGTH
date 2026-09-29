begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();

-- 071000: legacy urgent-class backfill + audited confirmation. Everything rolls back.
select has_trigger('public','classes','audit_class_review_confirmed','confirmation trigger exists');
select ok(not has_function_privilege('authenticated','public.flag_legacy_urgent_classes()','execute'),'backfill is private');
select ok(not has_function_privilege('authenticated','public.audit_class_review_confirmed()','execute'),'trigger function is private');
-- Invariant after the migration: no audited urgent class that nobody confirmed is left unflagged.
select is((select count(*)::integer from public.classes c where not c.needs_admin_review
  and exists(select 1 from public.audit_log a where a.org_id=c.org_id and a.entity='classes' and a.entity_id=c.id::text and a.action='class.urgent_created')
  and not exists(select 1 from public.audit_log a where a.org_id=c.org_id and a.entity='classes' and a.entity_id=c.id::text and a.action='class.urgent_confirmed')),
 0,'every unconfirmed urgent class is waiting for review');

-- Backfill fixtures: a legacy urgent class (unflagged, audited as created), one already confirmed, and a normal class.
insert into public.classes(id,org_id,name,teacher_id,needs_admin_review) values
 ('ca910000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','Synthetic legacy urgent','00000000-0000-4000-8000-000000000002',false),
 ('ca910000-0000-4000-8000-000000000002','11111111-1111-4111-8111-111111111111','Synthetic confirmed urgent','00000000-0000-4000-8000-000000000002',false),
 ('ca910000-0000-4000-8000-000000000003','11111111-1111-4111-8111-111111111111','Synthetic normal class','00000000-0000-4000-8000-000000000002',false);
insert into public.audit_log(org_id,actor_id,action,entity,entity_id,detail) values
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000002','class.urgent_created','classes','ca910000-0000-4000-8000-000000000001','{}'),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000002','class.urgent_created','classes','ca910000-0000-4000-8000-000000000002','{}'),
 ('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000001','class.urgent_confirmed','classes','ca910000-0000-4000-8000-000000000002','{}');
select is(public.flag_legacy_urgent_classes(),1,'backfill flags exactly the one legacy class');
select is((select array_agg(needs_admin_review order by id) from public.classes where id::text like 'ca910000-%'),array[true,false,false],
 'legacy urgent flagged; confirmed urgent and normal class unchanged');
select is(public.flag_legacy_urgent_classes(),0,'backfill is idempotent');

-- Confirmation audit: a teacher's urgent class, confirmed by Admin A through the admin RLS path.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
create temp table ids(id uuid) on commit drop;
grant select on ids to authenticated;
insert into ids select public.create_urgent_class_for_current_teacher('Synthetic confirm audit');
-- The teacher cannot confirm it, so nothing is audited.
set local role authenticated;
update public.classes set needs_admin_review=false where id=(select id from ids);
reset role;
select is((select count(*)::integer from public.audit_log where action='class.urgent_confirmed' and entity_id=(select id::text from ids)),0,'teacher update neither confirms nor audits');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
set local role authenticated;
update public.classes set name='Synthetic confirm audit (renamed)' where id=(select id from ids);
update public.classes set needs_admin_review=false where id=(select id from ids);
update public.classes set needs_admin_review=false where id=(select id from ids);
reset role;
select is((select count(*)::integer from public.audit_log where action='class.urgent_confirmed' and entity_id=(select id::text from ids)),1,'exactly one audit row for the true -> false change');
select is((select row(org_id,actor_id,entity,detail->>'teacher_id')::text from public.audit_log where action='class.urgent_confirmed' and entity_id=(select id::text from ids)),
 row('11111111-1111-4111-8111-111111111111'::uuid,'00000000-0000-4000-8000-000000000001'::uuid,'classes','00000000-0000-4000-8000-000000000002')::text,
 'audit names the school, the confirming admin and the class teacher');

select * from finish();
rollback;

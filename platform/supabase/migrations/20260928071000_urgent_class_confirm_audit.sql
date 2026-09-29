-- Follow-up to 061000 (GPT review 20:08 + request 20:26). Claude-owned core (classes).
-- 1) Classes that GPT's 070000 wrapper created before 061000 existed were never flagged. Flag every class
--    with a 'class.urgent_created' audit row that no admin has confirmed yet. Admin-created classes and
--    existing-class urgent meetings (no such audit row) are untouched.
-- 2) Clearing needs_admin_review gives the class teacher account control over its pupils, so every
--    true -> false change is audited atomically by a trigger, also for direct admin REST updates.
--    The admin-only RLS boundary on classes is unchanged.

create function public.flag_legacy_urgent_classes() returns integer
language plpgsql security definer set search_path=pg_catalog as $$
declare n integer;
begin
 update public.classes c set needs_admin_review=true
 where not c.needs_admin_review
  and exists(select 1 from public.audit_log a where a.org_id=c.org_id and a.entity='classes'
   and a.entity_id=c.id::text and a.action='class.urgent_created')
  and not exists(select 1 from public.audit_log a where a.org_id=c.org_id and a.entity='classes'
   and a.entity_id=c.id::text and a.action='class.urgent_confirmed');
 get diagnostics n = row_count;
 return n;
end $$;
revoke all on function public.flag_legacy_urgent_classes() from public, anon, authenticated, service_role;

create function public.audit_class_review_confirmed() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (new.org_id, auth.uid(), 'class.urgent_confirmed', 'classes', new.id::text,
  jsonb_build_object('teacher_id', new.teacher_id));
 return null;
end $$;
revoke all on function public.audit_class_review_confirmed() from public, anon, authenticated, service_role;

create trigger audit_class_review_confirmed after update of needs_admin_review on public.classes
 for each row when (old.needs_admin_review and not new.needs_admin_review)
 execute function public.audit_class_review_confirmed();

-- One-time upgrade step (a no-op on a fresh database, where 070000 runs later).
select public.flag_legacy_urgent_classes();

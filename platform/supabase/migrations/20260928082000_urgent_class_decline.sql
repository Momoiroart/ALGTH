-- Owner decision (28 Sep): an admin may DECLINE a teacher's urgent class, with a reason, instead of confirming
-- it. Core part only: the class state, a private helper for GPT's decline_urgent_class wrapper (which owns
-- the scheduling mutex, sessions, logs, pay periods and their audit), and guards so a declined class can never
-- be confirmed, reopened or re-assigned. Nothing is deleted: the class row, its roster and history stay.
alter table public.classes
 add column declined_at timestamptz,
 add column declined_by uuid,
 add column decline_reason text,
 add constraint classes_declined_by_fkey foreign key (org_id, declined_by) references public.profiles(org_id, id),
 add constraint classes_decline_state_check check (
  (declined_at is null and declined_by is null and decline_reason is null)
  or (declined_at is not null and declined_by is not null and decline_reason is not null
      and needs_admin_review and status = 'archived'
      and length(btrim(decline_reason)) between 1 and 500));

-- A declined class keeps needs_admin_review = true, so it never counts as confirmed (teacher_manages_roster,
-- the account functions and 081000 lesson access all stay closed) and 071000's confirmation audit never fires.
-- Only owner-level code (this helper, or GPT's security-definer wrapper) may write the decline fields; once set,
-- status, review flag, teacher, organization and the decline fields are frozen for everyone.
-- SECURITY INVOKER on purpose: current_user must be the role running the statement (authenticated for a plain
-- admin update, the function owner inside a security-definer helper or wrapper).
create function public.guard_class_decline() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
begin
 if tg_op = 'UPDATE' and old.declined_at is not null then
  if (new.org_id, new.teacher_id, new.status, new.needs_admin_review, new.declined_at, new.declined_by, new.decline_reason)
     is distinct from (old.org_id, old.teacher_id, old.status, old.needs_admin_review, old.declined_at, old.declined_by, old.decline_reason) then
   raise exception 'Declined class is closed' using errcode = '55000'; end if;
  return new;
 end if;
 if (tg_op = 'INSERT' and (new.declined_at, new.declined_by, new.decline_reason) is distinct from (null::timestamptz, null::uuid, null::text))
    or (tg_op = 'UPDATE' and (new.declined_at, new.declined_by, new.decline_reason) is distinct from (old.declined_at, old.declined_by, old.decline_reason)) then
  if current_user not in ('postgres', 'supabase_admin') then
   raise exception 'Use the decline function' using errcode = '42501'; end if;
 end if;
 return new;
end $$;
revoke all on function public.guard_class_decline() from public, anon, authenticated, service_role;
create trigger guard_class_decline before insert or update on public.classes
 for each row execute function public.guard_class_decline();

-- Private helper for GPT's wrapper. Caller context: an active admin of the class's school (auth.uid()).
-- Locks the class row FOR UPDATE (a no-op if the wrapper already holds it), re-checks everything under the lock,
-- then records the decline and one 'class.urgent_declined' audit row. Call it inside the wrapper's single
-- transaction; any later failure (locked period, NOWAIT conflict) rolls the decline back too.
create function public.decline_urgent_class_for_current_admin(p_class uuid, p_reason text)
returns void language plpgsql volatile security definer set search_path = pg_catalog as $$
declare v_me uuid := auth.uid(); v_org uuid := public.current_org(); v_reason text := btrim(p_reason); c public.classes%rowtype;
begin
 if v_me is null or v_org is null or not public.has_role('admin', v_org) then
  raise exception 'Admin required' using errcode = '42501'; end if;
 if v_reason is null or length(v_reason) not between 1 and 500 or v_reason ~ '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]' then
  raise exception 'Invalid decline reason' using errcode = '22023'; end if;
 select * into c from public.classes where id = p_class and org_id = v_org for update;
 if c.id is null then raise exception 'Class access denied' using errcode = '42501'; end if;
 if c.declined_at is not null then raise exception 'Class already declined' using errcode = '55000'; end if;
 if not c.needs_admin_review then raise exception 'Class is not waiting for review' using errcode = '55000'; end if;
 update public.classes set status = 'archived', declined_at = now(), declined_by = v_me, decline_reason = v_reason
  where id = c.id;
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
 values (c.org_id, v_me, 'class.urgent_declined', 'classes', c.id::text,
  jsonb_build_object('teacher_id', c.teacher_id, 'status_before', c.status, 'reason', v_reason));
end $$;
revoke all on function public.decline_urgent_class_for_current_admin(uuid, text) from public, anon, authenticated, service_role;

-- The class's teacher can still read a declined class row (name, reason, time) for their history, but nothing
-- else about it: can_view_class stays false for archived classes, so roster, lessons and progress stay closed.
drop policy class_read on public.classes;
create policy class_read on public.classes for select to authenticated
 using (org_id = public.current_org() and (public.can_view_class(id)
  or (declined_at is not null and teacher_id = auth.uid() and public.has_role('teacher'))));

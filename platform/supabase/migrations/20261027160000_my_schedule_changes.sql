-- Card o28-changes (plan "go", 27 October 2026 10:10): Schedule changes on Teacher Today. Read-only: the signed-in
-- teacher's own meetings that someone else moved, gave a new room, gave to them or gave to another teacher in the last
-- 7 days. Built from the 'session.edited' audit rows (save_session_edit keeps the whole meeting before and after, and a
-- class teacher swap edits each meeting through it). Old side = the earliest change in the window; new side = the
-- meeting now, so a change put back drops off. Cancelled meetings are left out here; the page lists them from its own
-- meetings. Never returns who changed it, why, pupils or the other teacher. At most 50 rows, newest first.
create function public.my_schedule_changes()
returns table(session_id uuid, kind text, changed_at timestamptz, class_name text,
 old_starts_at timestamptz, new_starts_at timestamptz, old_room text, new_room text)
language sql stable security definer set search_path=pg_catalog as $$
 with me as (select auth.uid() as uid, public.current_org() as org where public.has_role('teacher')),
 ev as (
  select a.entity_id as sid, (array_agg(a.detail->'from' order by a.created_at,a.id))[1] as old, max(a.created_at) as changed_at
  from public.audit_log a join me on a.org_id=me.org
  where a.entity='sessions' and a.action='session.edited' and a.created_at>=now()-interval '7 days'
   and a.actor_id is distinct from me.uid
   and (a.detail#>>'{from,teacher_id}'=me.uid::text or a.detail#>>'{to,teacher_id}'=me.uid::text)
  group by a.entity_id)
 select s.id, k.kind, ev.changed_at, c.name, (ev.old->>'starts_at')::timestamptz, s.starts_at, ro.name, rn.name
 from ev cross join me
 join public.sessions s on s.org_id=me.org and s.id::text=ev.sid and s.status='scheduled'
 join public.classes c on c.org_id=s.org_id and c.id=s.class_id
 left join public.rooms ro on ro.org_id=s.org_id and ro.id::text=ev.old->>'room_id'
 left join public.rooms rn on rn.org_id=s.org_id and rn.id=s.room_id
 -- Only "=" on teacher columns (contract of 4 Oct): CASE order does the rest, so a NULL never slips into a kind.
 cross join lateral (select case
  when s.teacher_id=me.uid then case
   when ev.old->>'teacher_id'=me.uid::text then case
    when (ev.old->>'starts_at')::timestamptz is distinct from s.starts_at then 'moved'
    when ev.old->>'room_id' is distinct from s.room_id::text then 'room' end
   else 'new' end
  when ev.old->>'teacher_id'=me.uid::text then 'given'
 end as kind) k
 where k.kind is not null
 order by ev.changed_at desc, s.id
 limit 50
$$;
revoke all on function public.my_schedule_changes() from public,anon,authenticated,service_role;
grant execute on function public.my_schedule_changes() to authenticated;

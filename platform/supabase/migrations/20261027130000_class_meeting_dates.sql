-- Admin step 3 (Owner "all just go", 27 October 2026): the Classes and Register lists show each class's first, last
-- and next meeting. One read per list instead of downloading every meeting: cancelled meetings never count, and only
-- dates leave (no teacher, room or report). No new table and no stored data change.
-- Admin only: anyone else is refused (42501). Uses the sessions (org_id, class_id, starts_at) index.
create function public.class_meeting_dates()
returns table(class_id uuid, first_at timestamptz, last_at timestamptz, next_at timestamptz)
language plpgsql stable security definer set search_path=pg_catalog as $$
#variable_conflict use_column
declare v_org uuid:=public.current_org();
begin
 if auth.uid() is null or v_org is null or not public.has_role('admin',v_org) then raise exception 'Admin required' using errcode='42501'; end if;
 return query
  select s.class_id,min(s.starts_at),max(s.starts_at),min(s.starts_at) filter (where s.ends_at>now())
  from public.sessions s where s.org_id=v_org and s.status='scheduled'
  group by s.class_id;
end $$;
revoke all on function public.class_meeting_dates() from public,anon,authenticated,service_role;
grant execute on function public.class_meeting_dates() to authenticated;

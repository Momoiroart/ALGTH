-- W8: counts/status only for the admin calendar and class meeting list.
-- No author/pupil identity, comments, pay fields or write side effects.
create function public.meeting_report_summaries(p_sessions uuid[]) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare org uuid:=public.current_org(); result jsonb;
begin
 if org is null or not public.has_role('admin',org) then
  raise exception 'Reports unavailable' using errcode='42501';
 end if;
 if p_sessions is null or cardinality(p_sessions) not between 1 and 100
  or array_position(p_sessions,null) is not null
  or (select count(distinct id) from unnest(p_sessions) id)<>cardinality(p_sessions) then
  raise exception 'Invalid meetings' using errcode='22023';
 end if;
 if (select count(*) from public.sessions s where s.org_id=org and s.id=any(p_sessions))<>cardinality(p_sessions) then
  raise exception 'Reports unavailable' using errcode='42501';
 end if;
 -- Bound the whole response explicitly. Never silently drop another author's report.
 if (select count(*) from (select 1 from public.teaching_logs l
     where l.org_id=org and l.session_id=any(p_sessions) limit 501) bounded)>500 then
  raise exception 'Too many reports' using errcode='54000';
 end if;
 select jsonb_agg(jsonb_build_object('session_id',s.id,'reports',coalesce(r.reports,'[]'::jsonb)) order by s.id)
 into result from public.sessions s
 left join lateral (
  select jsonb_agg(jsonb_build_object(
   'id',l.id,'status',l.status,
   'present',case when l.status in ('submitted','approved','rejected') and l.total>=l.guests+a.n then a.yes end,
   'absent',case when l.status in ('submitted','approved','rejected') and l.total>=l.guests+a.n then a.no end,
   'unrecorded',case when l.status in ('submitted','approved','rejected') and l.total>=l.guests+a.n then l.total-l.guests-a.n end,
   'guests',case when l.status in ('submitted','approved','rejected') and l.total>=l.guests+a.n then l.guests end
  ) order by l.created_at,l.id) reports
  from public.teaching_logs l
  left join lateral (
   select count(*) n,count(*) filter(where att.present) yes,count(*) filter(where not att.present) no
   from public.attendance att where att.org_id=org and att.log_id=l.id
  ) a on true
  where l.org_id=org and l.session_id=s.id
 ) r on true where s.org_id=org and s.id=any(p_sessions);
 return result;
end $$;
revoke all on function public.meeting_report_summaries(uuid[]) from public,anon,authenticated,service_role;
grant execute on function public.meeting_report_summaries(uuid[]) to authenticated;

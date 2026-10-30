-- History reads, slice H0e (Claude; docs/proposals/HISTORY_FOUNDATION_H0.md revision 6, sections 3, 5, 7 and 9, and
-- 10.1). The only calls GPT's H3 makes for history: seven admin reads of history_private, plus the indexes they need.
-- Ordering: after 20261024130000 (H0c) and 20261024120000 (H0b: wire_text, wire_uuid_or_null, exact_keys,
-- valid_branch), and 20261005150000 (H0a: the store). It replaces no function and writes no row.
--
-- 1. Gate (H0 9), first in every read: the caller is an active admin of current_org() with an aal2 session
--    (auth.jwt()->>'aal' = 'aal2'), else 42501 'Admin access denied'. anon, service_role, students, parents, teachers,
--    frozen and roster-only profiles, aal1 admins and a missing claim all get it. The history switch is not checked:
--    reads only, and the admin may need history for an access request with the switch off.
-- 2. Arguments next: 22023 'Invalid history read' for a NULL id, a limit outside 1-100, a search over 60 characters or
--    with a control character, a branch filter that is not a canonical branch (H0b valid_branch), half a cursor (one
--    of the two cursor arguments, or a jsonb cursor without exactly its two keys, a key over 100 characters or an id
--    that is not a lowercase uuid), or a date range that is NULL, from after to, over 400 days (inclusive), or
--    outside 2000-01-01..2099-12-31.
-- 3. Then ids: an unknown id and another school's id are the same 42501 'Admin access denied'. Messages are fixed.
-- 4. Pages return {rows: [...], next}: next is the cursor of the last row when another page follows, else null.
--    Keysets are (key collate "C", id), so a page is stable under inserts. Searches are lowercase prefixes.
-- 5. Notes (H0 5): page and detail reads carry {id, preview, length} only, preview the first 160 characters
--    (history_private.note_preview). history_note is the only read that returns a full body, one note per call.
-- 6. Names: a linked person's from profiles.display_name, a former person's own; an erased author has none.
-- 7. Counts per meeting (H0 3; Claude's choices, 24 Oct 12:33 START, easy to change): reports; reported_present and
--    reported_total, each the largest over the meeting's reports; people by status, distinct per meeting, present
--    before absent before unknown when two reports disagree; source_rows, the attendance rows as stored (one per
--    report and person). history_month_counts uses the same rules and lists every month of the range, empty ones
--    with zeros; the first and last month count only the days inside the range.
-- 8. Dates are Bangkok dates: p_from 00:00+07 up to the start of the day after p_to.
-- 9. Indexes (H0 9): meetings(org_id, starts_at, id) and (org_id, history_class_id, starts_at), attendance(person_id,
--    report_id), classes(org_id, code, id). reports(meeting_id) and notes(report_id) already lead H0a's unique keys.
-- EXECUTE on the seven reads for authenticated only; no helper is executable by any API role. Every read is STABLE and
-- writes nothing, so no read is audited.

create index meetings_org_starts on history_private.meetings(org_id, starts_at, id);
create index meetings_org_class_starts on history_private.meetings(org_id, history_class_id, starts_at);
create index attendance_person_report on history_private.attendance(person_id, report_id);
create index classes_org_code on history_private.classes(org_id, code, id);

-- The gate (item 1): the school of an active admin at aal2.
create function history_private.require_reader() returns uuid
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid := public.current_org();
begin
 if (auth.uid() is not null and v_org is not null and public.has_role('admin', v_org)
     and (auth.jwt()->>'aal') collate pg_catalog."C" = 'aal2') is not true then
  raise exception 'Admin access denied' using errcode='42501'; end if;
 return v_org;
end $$;

-- A search: NULL (none), or at most 60 characters with no control character.
create function history_private.valid_query(p_q text) returns boolean
language sql immutable set search_path=pg_catalog as $$
 select p_q is null or (pg_catalog.char_length(p_q)<=60 and p_q !~ '[[:cntrl:]]')
$$;

-- A branch filter: NULL (any), or a canonical branch.
create function history_private.valid_branch_filter(p_branch text) returns boolean
language sql immutable set search_path=pg_catalog as $$
 select p_branch is null or coalesce(history_private.valid_branch(p_branch), false)
$$;

-- A Bangkok date range (item 2). No subtraction meets an infinite date.
create function history_private.valid_range(p_from date, p_to date) returns boolean
language sql immutable set search_path=pg_catalog as $$
 select case when p_from is null or p_to is null then false
  when p_from<'2000-01-01'::pg_catalog.date or p_to>'2099-12-31'::pg_catalog.date then false
  else p_from<=p_to and p_to-p_from<400 end
$$;

-- A jsonb cursor: NULL (first page), or exactly {p_key: text of at most 100 characters, id: lowercase uuid}.
create function history_private.valid_cursor(p_cursor jsonb, p_key text) returns boolean
language sql immutable set search_path=pg_catalog as $$
 select case when p_cursor is null then true
  when history_private.exact_keys(p_cursor, array[p_key, 'id']) is not true then false
  else coalesce(pg_catalog.char_length(history_private.wire_text(p_cursor->p_key))<=100, false)
   and pg_catalog.jsonb_typeof(p_cursor->'id')='string' and history_private.wire_uuid_or_null(p_cursor->'id') end
$$;

-- A note as page and detail reads show it (item 5), or NULL for no note.
create function history_private.note_preview(p_note uuid, p_body text) returns jsonb
language sql immutable set search_path=pg_catalog as $$
 select case when p_note is not null then pg_catalog.jsonb_build_object('id', p_note,
  'preview', pg_catalog.substr(p_body, 1, 160), 'length', pg_catalog.char_length(p_body)) end
$$;

-- One meeting's counts (item 7).
create function history_private.meeting_counts(p_org uuid, p_meeting uuid,
 out reports pg_catalog.int8, out reported_present pg_catalog.int4, out reported_total pg_catalog.int4,
 out present pg_catalog.int8, out absent pg_catalog.int8, out unknown pg_catalog.int8, out source_rows pg_catalog.int8,
 out class_notes pg_catalog.int8, out comments pg_catalog.int8)
language sql stable set search_path=pg_catalog as $$
 with rep as (
  select t.id, t.reported_present, t.reported_total from history_private.reports t where t.org_id=p_org and t.meeting_id=p_meeting),
 att as (
  select a.person_id, a.status from history_private.attendance a join rep on rep.id=a.report_id where a.org_id=p_org),
 ppl as (
  select att.person_id, pg_catalog.max(case att.status when 'present' then 3 when 'absent' then 2 else 1 end) as rank
  from att group by att.person_id),
 nts as (
  select n.person_id from history_private.notes n join rep on rep.id=n.report_id where n.org_id=p_org)
 select (select pg_catalog.count(*) from rep), (select pg_catalog.max(rep.reported_present) from rep),
  (select pg_catalog.max(rep.reported_total) from rep),
  (select pg_catalog.count(*) from ppl where ppl.rank=3), (select pg_catalog.count(*) from ppl where ppl.rank=2),
  (select pg_catalog.count(*) from ppl where ppl.rank=1), (select pg_catalog.count(*) from att),
  (select pg_catalog.count(*) from nts where nts.person_id is null), (select pg_catalog.count(*) from nts where nts.person_id is not null)
$$;

-- One person's meetings: attended (status by item 7's precedence) or authored, one row per meeting.
create function history_private.person_meetings(p_org uuid, p_person uuid)
returns table(meeting_id uuid, status text, authored boolean)
language sql stable set search_path=pg_catalog as $$
 select x.meeting_id,
  case pg_catalog.max(x.rank) when 3 then 'present' when 2 then 'absent' when 1 then 'unknown' end,
  pg_catalog.bool_or(x.authored)
 from (
  select t.meeting_id, case a.status when 'present' then 3 when 'absent' then 2 else 1 end as rank, false as authored
   from history_private.attendance a join history_private.reports t on t.org_id=a.org_id and t.id=a.report_id
   where a.org_id=p_org and a.person_id=p_person
  union all
  select t.meeting_id, null::pg_catalog.int4, true from history_private.reports t where t.org_id=p_org and t.author_person_id=p_person
 ) x
 group by x.meeting_id
$$;

-- A page row of history_class_page.
create function history_private.class_item(p_org uuid, p_class uuid) returns jsonb
language sql stable set search_path=pg_catalog as $$
 select pg_catalog.jsonb_build_object('id', k.id, 'code', coalesce(k.code, c.code), 'branch', coalesce(k.branch, nullif(c.branch, '')),
  'course', case when o.id is not null then pg_catalog.jsonb_build_object('id', o.id, 'name', o.name) end,
  'starts_on', k.starts_on, 'ends_on', k.ends_on, 'class_id', k.class_id, 'class_name', c.name, 'current', k.class_id is not null,
  'meetings', (select pg_catalog.count(*) from history_private.meetings m where m.org_id=k.org_id and m.history_class_id=k.id))
 from history_private.classes k
 left join public.classes c on c.org_id=k.org_id and c.id=k.class_id
 left join public.operational_courses o on o.org_id=k.org_id and o.id=k.course_id
 where k.org_id=p_org and k.id=p_class
$$;

-- A page row of history_meeting_page, and the head of history_meeting.
create function history_private.meeting_item(p_org uuid, p_meeting uuid) returns jsonb
language sql stable set search_path=pg_catalog as $$
 select pg_catalog.jsonb_build_object('id', m.id, 'starts_at', m.starts_at, 'ends_at', m.ends_at,
  'class', pg_catalog.jsonb_build_object('id', k.id, 'code', coalesce(k.code, c.code)),
  'room', case when r.id is not null then pg_catalog.jsonb_build_object('id', r.id, 'name', r.name) end,
  'kind', m.kind, 'reports', s.reports, 'reported_present', s.reported_present, 'reported_total', s.reported_total,
  'people', pg_catalog.jsonb_build_object('present', s.present, 'absent', s.absent, 'unknown', s.unknown),
  'source_rows', s.source_rows)
 from history_private.meetings m
 join history_private.classes k on k.org_id=m.org_id and k.id=m.history_class_id
 left join public.classes c on c.org_id=k.org_id and c.id=k.class_id
 left join public.rooms r on r.org_id=m.org_id and r.id=m.room_id
 cross join lateral history_private.meeting_counts(m.org_id, m.id) s
 where m.org_id=p_org and m.id=p_meeting
$$;

-- A page row of history_person_page.
create function history_private.person_item(p_org uuid, p_person uuid) returns jsonb
language sql stable set search_path=pg_catalog as $$
 select pg_catalog.jsonb_build_object('id', p.id, 'name', coalesce(p.display_name, pr.display_name),
  'kind', case when p.profile_id is null then 'former' else 'linked' end, 'profile_id', p.profile_id,
  'aliases', (select pg_catalog.count(*) from history_private.aliases a where a.org_id=p.org_id and a.person_id=p.id),
  'reports_authored', (select pg_catalog.count(*) from history_private.reports t where t.org_id=p.org_id and t.author_person_id=p.id),
  'attendance', pg_catalog.jsonb_build_object('present', x.present, 'absent', x.absent, 'unknown', x.unknown),
  'comments', (select pg_catalog.count(*) from history_private.attendance a
    join history_private.notes n on n.org_id=a.org_id and n.report_id=a.report_id and n.person_id=a.person_id
    where a.org_id=p.org_id and a.person_id=p.id),
  'first_at', x.first_at, 'last_at', x.last_at)
 from history_private.people p
 left join public.profiles pr on pr.org_id=p.org_id and pr.id=p.profile_id
 cross join lateral (
  select pg_catalog.count(*) filter (where pm.status='present') as present,
   pg_catalog.count(*) filter (where pm.status='absent') as absent,
   pg_catalog.count(*) filter (where pm.status='unknown') as unknown,
   pg_catalog.min(m.starts_at) as first_at, pg_catalog.max(m.starts_at) as last_at
  from history_private.person_meetings(p.org_id, p.id) pm
  join history_private.meetings m on m.org_id=p.org_id and m.id=pm.meeting_id) x
 where p.org_id=p_org and p.id=p_person
$$;

revoke all on function history_private.require_reader(), history_private.valid_query(text),
 history_private.valid_branch_filter(text), history_private.valid_range(date,date), history_private.valid_cursor(jsonb,text),
 history_private.note_preview(uuid,text), history_private.meeting_counts(uuid,uuid), history_private.person_meetings(uuid,uuid),
 history_private.class_item(uuid,uuid), history_private.meeting_item(uuid,uuid), history_private.person_item(uuid,uuid)
 from public, anon, authenticated, service_role;

-- History classes (H0 9): code prefix, branch; keyset on (code, id), cursor {"code","id"}. A current-linked class
-- shows the public class's code, branch and name.
create function public.history_class_page(p_q text, p_branch text, p_after jsonb, p_limit integer) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare
 v_org pg_catalog.uuid := history_private.require_reader(); v_key pg_catalog.text; v_id pg_catalog.uuid; v pg_catalog.jsonb;
begin
 if (p_limit between 1 and 100) is not true or history_private.valid_query(p_q) is not true
    or history_private.valid_branch_filter(p_branch) is not true or history_private.valid_cursor(p_after, 'code') is not true then
  raise exception 'Invalid history read' using errcode='22023'; end if;
 v_key := p_after->>'code'; v_id := (p_after->>'id')::pg_catalog.uuid;
 with page as (
  select k.id, coalesce(k.code, c.code, '') collate pg_catalog."C" as key
  from history_private.classes k
  left join public.classes c on c.org_id=k.org_id and c.id=k.class_id
  where k.org_id=v_org
   and (p_q is null or pg_catalog.starts_with(pg_catalog.lower(coalesce(k.code, c.code, '')), pg_catalog.lower(p_q)))
   and (p_branch is null or coalesce(k.branch, nullif(c.branch, ''))=p_branch)
   and (v_id is null or (coalesce(k.code, c.code, '') collate pg_catalog."C", k.id)>(v_key collate pg_catalog."C", v_id))
  order by 2, 1 limit p_limit+1),
 numbered as (select page.id, page.key, pg_catalog.row_number() over (order by page.key, page.id) as n from page)
 select pg_catalog.jsonb_build_object(
  'rows', coalesce(pg_catalog.jsonb_agg(history_private.class_item(v_org, x.id) order by x.n) filter (where x.n<=p_limit), '[]'::pg_catalog.jsonb),
  'next', case when pg_catalog.max(x.n)>p_limit
   then (pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('code', x.key, 'id', x.id)) filter (where x.n=p_limit))->0 end)
 into v from numbered x;
 return v;
end $$;

-- Meetings in a Bangkok date range (H0 9): class and branch filters; keyset on (starts_at, id).
create function public.history_meeting_page(p_from date, p_to date, p_class uuid, p_branch text, p_after_starts timestamptz,
 p_after_id uuid, p_limit integer) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare
 v_org pg_catalog.uuid := history_private.require_reader(); v_from pg_catalog.timestamptz; v_to pg_catalog.timestamptz;
 v pg_catalog.jsonb;
begin
 if (p_limit between 1 and 100) is not true or history_private.valid_range(p_from, p_to) is not true
    or history_private.valid_branch_filter(p_branch) is not true or (p_after_starts is null)<>(p_after_id is null) then
  raise exception 'Invalid history read' using errcode='22023'; end if;
 if p_class is not null and not exists(select 1 from history_private.classes k where k.org_id=v_org and k.id=p_class) then
  raise exception 'Admin access denied' using errcode='42501'; end if;
 v_from := pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, p_from::pg_catalog.timestamp);
 v_to := pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, (p_to+1)::pg_catalog.timestamp);
 with page as (
  select m.id, m.starts_at from history_private.meetings m
  where m.org_id=v_org and m.starts_at>=v_from and m.starts_at<v_to
   and (p_class is null or m.history_class_id=p_class)
   and (p_branch is null or exists(select 1 from history_private.classes k
     left join public.classes c on c.org_id=k.org_id and c.id=k.class_id
     where k.org_id=m.org_id and k.id=m.history_class_id and coalesce(k.branch, nullif(c.branch, ''))=p_branch))
   and (p_after_id is null or (m.starts_at, m.id)>(p_after_starts, p_after_id))
  order by m.starts_at, m.id limit p_limit+1),
 numbered as (select page.id, page.starts_at, pg_catalog.row_number() over (order by page.starts_at, page.id) as n from page)
 select pg_catalog.jsonb_build_object(
  'rows', coalesce(pg_catalog.jsonb_agg(history_private.meeting_item(v_org, x.id) order by x.n) filter (where x.n<=p_limit), '[]'::pg_catalog.jsonb),
  'next', case when pg_catalog.max(x.n)>p_limit
   then (pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('starts_at', x.starts_at, 'id', x.id)) filter (where x.n=p_limit))->0 end)
 into v from numbered x;
 return v;
end $$;

-- One meeting (H0 9): its counts, then its reports by submission time (unknown last) with author, lessons, totals,
-- the class note and the attendance by name, each with its comment. Previews only.
create function public.history_meeting(p_meeting uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid := history_private.require_reader(); v pg_catalog.jsonb;
begin
 if p_meeting is null then raise exception 'Invalid history read' using errcode='22023'; end if;
 select history_private.meeting_item(v_org, m.id) || pg_catalog.jsonb_build_object('reports', coalesce((
   select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', t.id, 'submitted_at', t.submitted_at,
     'author', pg_catalog.jsonb_build_object('person_id', t.author_person_id, 'name', coalesce(ap.display_name, apr.display_name),
      'kind', case when t.author_erased then 'erased' when ap.profile_id is not null then 'linked' else 'former' end),
     'lessons', pg_catalog.to_jsonb(t.lessons), 'reported_present', t.reported_present, 'reported_total', t.reported_total,
     'class_note', (select history_private.note_preview(n.id, n.body) from history_private.notes n
       where n.org_id=t.org_id and n.report_id=t.id and n.person_id is null),
     'attendance', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('person_id', a.person_id,
        'name', coalesce(p.display_name, pr.display_name), 'status', a.status, 'comment', history_private.note_preview(n.id, n.body))
        order by coalesce(p.display_name, pr.display_name) collate pg_catalog."C", a.person_id)
       from history_private.attendance a
       join history_private.people p on p.org_id=a.org_id and p.id=a.person_id
       left join public.profiles pr on pr.org_id=p.org_id and pr.id=p.profile_id
       left join history_private.notes n on n.org_id=a.org_id and n.report_id=a.report_id and n.person_id=a.person_id
       where a.org_id=t.org_id and a.report_id=t.id), '[]'::pg_catalog.jsonb))
    order by t.submitted_at asc nulls last, t.id)
   from history_private.reports t
   left join history_private.people ap on ap.org_id=t.org_id and ap.id=t.author_person_id
   left join public.profiles apr on apr.org_id=ap.org_id and apr.id=ap.profile_id
   where t.org_id=m.org_id and t.meeting_id=m.id), '[]'::pg_catalog.jsonb))
 into v from history_private.meetings m where m.org_id=v_org and m.id=p_meeting;
 if v is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 return v;
end $$;

-- One note's full text (H0 5, 9): the only read that returns a body.
create function public.history_note(p_note uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid := history_private.require_reader(); v pg_catalog.jsonb;
begin
 if p_note is null then raise exception 'Invalid history read' using errcode='22023'; end if;
 select pg_catalog.jsonb_build_object('id', n.id, 'report_id', n.report_id, 'meeting_id', t.meeting_id, 'person_id', n.person_id,
  'kind', case when n.person_id is null then 'class' else 'comment' end, 'body', n.body)
 into v from history_private.notes n join history_private.reports t on t.org_id=n.org_id and t.id=n.report_id
 where n.org_id=v_org and n.id=p_note;
 if v is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 return v;
end $$;

-- Former and linked people (H0 7, 9: erasure and access requests): name prefix; keyset on (name, id), cursor
-- {"name","id"}.
create function public.history_person_page(p_q text, p_after jsonb, p_limit integer) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare
 v_org pg_catalog.uuid := history_private.require_reader(); v_key pg_catalog.text; v_id pg_catalog.uuid; v pg_catalog.jsonb;
begin
 if (p_limit between 1 and 100) is not true or history_private.valid_query(p_q) is not true
    or history_private.valid_cursor(p_after, 'name') is not true then
  raise exception 'Invalid history read' using errcode='22023'; end if;
 v_key := p_after->>'name'; v_id := (p_after->>'id')::pg_catalog.uuid;
 with page as (
  select p.id, coalesce(p.display_name, pr.display_name, '') collate pg_catalog."C" as key
  from history_private.people p
  left join public.profiles pr on pr.org_id=p.org_id and pr.id=p.profile_id
  where p.org_id=v_org
   and (p_q is null or pg_catalog.starts_with(pg_catalog.lower(coalesce(p.display_name, pr.display_name, '')), pg_catalog.lower(p_q)))
   and (v_id is null or (coalesce(p.display_name, pr.display_name, '') collate pg_catalog."C", p.id)>(v_key collate pg_catalog."C", v_id))
  order by 2, 1 limit p_limit+1),
 numbered as (select page.id, page.key, pg_catalog.row_number() over (order by page.key, page.id) as n from page)
 select pg_catalog.jsonb_build_object(
  'rows', coalesce(pg_catalog.jsonb_agg(history_private.person_item(v_org, x.id) order by x.n) filter (where x.n<=p_limit), '[]'::pg_catalog.jsonb),
  'next', case when pg_catalog.max(x.n)>p_limit
   then (pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name', x.key, 'id', x.id)) filter (where x.n=p_limit))->0 end)
 into v from numbered x;
 return v;
end $$;

-- One person's meetings (H0 7, 9: an access copy): keyset on (starts_at, id). Each row has the person's status
-- (NULL when they only authored), whether they authored a report, and the comments about them, previews only.
create function public.history_person(p_person uuid, p_after_starts timestamptz, p_after_id uuid, p_limit integer) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare v_org pg_catalog.uuid := history_private.require_reader(); v_person pg_catalog.jsonb; v pg_catalog.jsonb;
begin
 if p_person is null or (p_limit between 1 and 100) is not true or (p_after_starts is null)<>(p_after_id is null) then
  raise exception 'Invalid history read' using errcode='22023'; end if;
 select pg_catalog.jsonb_build_object('id', p.id, 'name', coalesce(p.display_name, pr.display_name),
  'kind', case when p.profile_id is null then 'former' else 'linked' end)
 into v_person from history_private.people p
 left join public.profiles pr on pr.org_id=p.org_id and pr.id=p.profile_id
 where p.org_id=v_org and p.id=p_person;
 if v_person is null then raise exception 'Admin access denied' using errcode='42501'; end if;
 with page as (
  select pm.meeting_id, pm.status, pm.authored, m.starts_at
  from history_private.person_meetings(v_org, p_person) pm
  join history_private.meetings m on m.org_id=v_org and m.id=pm.meeting_id
  where p_after_id is null or (m.starts_at, m.id)>(p_after_starts, p_after_id)
  order by m.starts_at, m.id limit p_limit+1),
 numbered as (select page.*, pg_catalog.row_number() over (order by page.starts_at, page.meeting_id) as n from page)
 select pg_catalog.jsonb_build_object('person', v_person,
  'rows', coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('meeting_id', x.meeting_id, 'starts_at', m.starts_at,
    'ends_at', m.ends_at, 'class_code', coalesce(k.code, c.code), 'status', x.status, 'authored', x.authored,
    'comments', coalesce((select pg_catalog.jsonb_agg(history_private.note_preview(n.id, n.body) order by n.id)
      from history_private.notes n join history_private.reports t on t.org_id=n.org_id and t.id=n.report_id
      where n.org_id=v_org and n.person_id=p_person and t.meeting_id=x.meeting_id), '[]'::pg_catalog.jsonb))
   order by x.n) filter (where x.n<=p_limit), '[]'::pg_catalog.jsonb),
  'next', case when pg_catalog.max(x.n)>p_limit
   then (pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('starts_at', x.starts_at, 'id', x.meeting_id)) filter (where x.n=p_limit))->0 end)
 into v from numbered x
 join history_private.meetings m on m.org_id=v_org and m.id=x.meeting_id
 join history_private.classes k on k.org_id=m.org_id and k.id=m.history_class_id
 left join public.classes c on c.org_id=k.org_id and c.id=k.class_id;
 return v;
end $$;

-- Counts per Bangkok month (H0 9), item 7's rules, set-based.
create function public.history_month_counts(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog as $$
declare
 v_org pg_catalog.uuid := history_private.require_reader(); v_from pg_catalog.timestamptz; v_to pg_catalog.timestamptz;
 v pg_catalog.jsonb;
begin
 if history_private.valid_range(p_from, p_to) is not true then
  raise exception 'Invalid history read' using errcode='22023'; end if;
 v_from := pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, p_from::pg_catalog.timestamp);
 v_to := pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, (p_to+1)::pg_catalog.timestamp);
 with mtg as (
  select m.id, pg_catalog.to_char(pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, m.starts_at), 'YYYY-MM') as month
  from history_private.meetings m where m.org_id=v_org and m.starts_at>=v_from and m.starts_at<v_to),
 rep as (
  select t.id, mtg.month from history_private.reports t join mtg on mtg.id=t.meeting_id where t.org_id=v_org),
 att as (
  select mtg.month, t.meeting_id, a.person_id, case a.status when 'present' then 3 when 'absent' then 2 else 1 end as rank
  from history_private.attendance a join history_private.reports t on t.org_id=a.org_id and t.id=a.report_id
  join mtg on mtg.id=t.meeting_id where a.org_id=v_org),
 ppl as (
  select att.month, pg_catalog.max(att.rank) as rank from att group by att.month, att.meeting_id, att.person_id),
 months as (
  select pg_catalog.to_char(d, 'YYYY-MM') as month
  from pg_catalog.generate_series(pg_catalog.date_trunc('month', p_from::pg_catalog.timestamp), p_to::pg_catalog.timestamp,
   '1 month'::pg_catalog.interval) d)
 select pg_catalog.jsonb_build_object('rows', coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('month', g.month,
   'meetings', (select pg_catalog.count(*) from mtg where mtg.month=g.month),
   'reports', (select pg_catalog.count(*) from rep where rep.month=g.month),
   'people', (select pg_catalog.jsonb_build_object('present', pg_catalog.count(*) filter (where ppl.rank=3),
     'absent', pg_catalog.count(*) filter (where ppl.rank=2), 'unknown', pg_catalog.count(*) filter (where ppl.rank=1))
    from ppl where ppl.month=g.month),
   'source_rows', (select pg_catalog.count(*) from att where att.month=g.month),
   'notes', (select pg_catalog.jsonb_build_object('class', pg_catalog.count(*) filter (where n.person_id is null),
     'comment', pg_catalog.count(*) filter (where n.person_id is not null))
    from history_private.notes n join rep on rep.id=n.report_id where n.org_id=v_org and rep.month=g.month))
  order by g.month), '[]'::pg_catalog.jsonb))
 into v from months g;
 return v;
end $$;

revoke all on function public.history_class_page(text,text,jsonb,integer),
 public.history_meeting_page(date,date,uuid,text,timestamptz,uuid,integer), public.history_meeting(uuid),
 public.history_note(uuid), public.history_person_page(text,jsonb,integer),
 public.history_person(uuid,timestamptz,uuid,integer), public.history_month_counts(date,date)
 from public, anon, authenticated, service_role;
grant execute on function public.history_class_page(text,text,jsonb,integer),
 public.history_meeting_page(date,date,uuid,text,timestamptz,uuid,integer), public.history_meeting(uuid),
 public.history_note(uuid), public.history_person_page(text,jsonb,integer),
 public.history_person(uuid,timestamptz,uuid,integer), public.history_month_counts(date,date)
 to authenticated;

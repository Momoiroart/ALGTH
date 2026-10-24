-- Read-only check (Relief 8 Oct 23:33 P3 1): mixed groups saved before 20261009110000 and 20261009120000 that break
-- today's group rule. One row per broken group: school, group id, pay mode(s), live member count and the broken rules.
-- Ids and codes only: no class, person or room names. Run it as it is; it starts a read-only transaction and rolls back.
--   class-twice       one class has two live meetings in the group
--   apart             two live members do not overlap (a chain)
--   not-same-time     a highest group holds a crossing pair (neither equal nor one wholly inside the other)
--   modes-differ      live members carry different pay modes
--   teachers-differ   live members have different teachers
--   A group with one live member left (its partner cancelled) is by design, so it is not listed (Relief 9 Oct 00:24 P3 6).
begin transaction read only;
with live as (
 select org_id,id,class_id,teacher_id,starts_at,ends_at,mixed_group_id g,mixed_pay_mode mode
 from public.sessions where mixed_group_id is not null and status<>'cancelled'
), pairs as (
 select a.org_id,a.g,
  bool_or(a.class_id=b.class_id) class_twice,
  bool_or(not (a.starts_at<b.ends_at and b.starts_at<a.ends_at)) apart,
  bool_or((a.mode='highest' or b.mode='highest') and not ((a.starts_at<=b.starts_at and a.ends_at>=b.ends_at)
   or (b.starts_at<=a.starts_at and b.ends_at>=a.ends_at))) not_same_time
 from live a join live b on b.org_id=a.org_id and b.g=a.g and a.id<b.id
 group by a.org_id,a.g
), groups as (
 select org_id,g,count(*) members,string_agg(distinct coalesce(mode,'(none)'),',' order by coalesce(mode,'(none)')) modes,
  count(distinct coalesce(mode,'')) mode_count,count(distinct teacher_id) teacher_count
 from live group by org_id,g
)
select x.org_id school,x.g group_id,x.modes,x.members,
 concat_ws(',',case when p.class_twice then 'class-twice' end,case when p.apart then 'apart' end,
  case when p.not_same_time then 'not-same-time' end,case when x.mode_count>1 then 'modes-differ' end,
  case when x.teacher_count>1 then 'teachers-differ' end) broken
from groups x left join pairs p on p.org_id=x.org_id and p.g=x.g
where p.class_twice or p.apart or p.not_same_time or x.mode_count>1 or x.teacher_count>1
order by x.org_id,x.g;
rollback;

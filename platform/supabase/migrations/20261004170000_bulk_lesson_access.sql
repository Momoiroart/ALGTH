-- W5 foundation contract (Claude; GPT 4 Oct 12:29 REQUEST; Relief 22:38 item 3; the Owner's 09:36 ask 4 "bulk open
-- and bulk hide" and ask 7 "Algonova classes: no lesson access"). One atomic RPC that opens or hides many lessons of
-- one class's course at once, for GPT's W5 selection screen. It writes class_lesson_access only: progress, snapshots,
-- XP, rosters and classes are never touched.
--
-- Install order: after GPT's W1-W4/W6 chain (last file 20261004160000, already installed on the local demo by Relief's
-- 23:52 DB window), so it applies without --include-all, and before any GPT W5 operations file that calls it. It
-- depends only on foundation objects (class_lesson_access, classes, class_courses, lessons, audit_log,
-- teacher_manages_roster), none of which the operations chain changes.
--
-- The model it follows (foundation 010000, class_pause 006000, 081000, ops_first_core K7):
-- - state 'open' with open_at NULL or past: pupils and their parents see and start the lesson; 'open' with a future
--   open_at: not yet; 'locked': listed but not startable; 'hidden': not listed for pupils or parents. A lesson with no
--   row is 'locked' (the column default, and what the class screen shows for a missing row); this RPC treats a missing
--   row exactly as ('locked', NULL) and inserts it when it changes.
-- - Who may change it, the same rule as the single-lesson path (the access_manage policy of 081000, a direct REST
--   upsert): an active admin of the class's school, or the class's own teacher through teacher_manages_roster (an
--   active or paused class, not waiting for admin review; a NULL teacher matches no one, W3).
-- - Algonova: K7 keeps an algonova class free of class_courses and so of access rows; refused here first, with
--   provision_student_record's contract message.
-- - One addition to the single path: a declined class is refused for admins too (55000, guard_class_decline's
--   message), as the class screen already hides its lesson access. Archived (not declined) classes stay open to admins,
--   as in the single path.
--
-- Lock order, the same direction as every writer of these rows, so no cycle is possible:
--   class row FOR SHARE -> this class's bulk-access advisory key -> the class_courses row FOR SHARE
--   -> the selected lessons FOR KEY SHARE (by id) -> the existing access rows FOR UPDATE (by lesson_id) -> writes.
-- - The single-lesson upsert locks its one access row and then only takes the foreign keys' KEY SHARE on class_courses
--   and lessons, which this RPC's SHARE and KEY SHARE never block.
-- - A class UPDATE (the class form, a teacher or platform change, review confirmation, decline) holds the class row
--   first and touches no access row; it waits for this RPC, or this RPC waits for it and then re-reads the row.
-- - Deleting a class, a course link or a lesson cascades class -> class_courses -> class_lesson_access and
--   lessons -> class_lesson_access: the same direction. A version change on class_courses (FOR NO KEY UPDATE) waits.
--   One statement that deletes or re-slugs several selected lessons (a module delete) locks them in its own order, so
--   against a bulk call it may end in 40P01 for one side, which the UI shows as busy; nothing of the loser is written.
-- - No org schedule lock (lock_room_schedule) is taken: lesson access is not scheduling, so the W1 guard's try-lock and
--   the scheduling RPCs' org -> class order are never involved.
-- - The advisory key serializes bulk calls for one class only, so a double submit runs as a retry (the second call
--   sees the first's committed rows) instead of racing on rows that do not exist yet.
--
-- Retries (review, 5 Oct: the ABA case). Comparing the state alone cannot tell "not yet applied" from "applied, then
-- set back by someone else": a retry after a lost reply would re-apply over that later change. So each user action
-- carries a request id (p_request, drawn once by the screen per confirmed action and reused on its retries). The first
-- call that commits records it with its result in lesson_access_requests; a later call with the same id returns that
-- stored result and writes nothing, whatever the rows hold now. A new action needs a new id.
--
-- Check before write: every item is checked under the locks before the first write. A row a single-lesson write
-- creates or changes after the locks were taken (it was missing, so not lockable) is caught by the compare-and-set
-- update and the insert's ON CONFLICT DO NOTHING count; either raises 40001, which rolls the whole call back.
-- One row per applied request: no API role can read or write it (only this function, as its owner).
create table public.lesson_access_requests(
 org_id uuid not null,
 request_id uuid not null,
 class_id uuid not null,
 actor_id uuid not null,
 course_id uuid not null,
 version_id uuid not null,
 target text not null,
 items_hash text not null,
 result jsonb not null,
 created_at timestamptz not null default now(),
 primary key(org_id, request_id),
 foreign key(org_id, class_id) references public.classes(org_id, id) on delete cascade
);
-- The cascading key needs its own index: undo_migration_run deletes classes in bulk (Relief, 5 Oct 01:30).
create index lesson_access_requests_class on public.lesson_access_requests(org_id, class_id);
alter table public.lesson_access_requests enable row level security;
revoke all on table public.lesson_access_requests from public, anon, authenticated, service_role;

create function public.set_class_lesson_access_bulk(p_class uuid, p_course uuid, p_version uuid, p_target text, p_items jsonb, p_request uuid)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog as $$
declare
 v_me pg_catalog.uuid := auth.uid();
 v_org pg_catalog.uuid := public.current_org();
 v_item pg_catalog.jsonb;
 v_ids pg_catalog.uuid[];
 v_states pg_catalog.text[];
 v_opens pg_catalog.timestamptz[];
 c public.classes%rowtype;
 v_version pg_catalog.uuid;
 v_lessons pg_catalog.int4;
 v_unchanged pg_catalog.int4;
 v_changed pg_catalog.int4;
 v_update_ids pg_catalog.uuid[];
 v_insert_ids pg_catalog.uuid[];
 v_written pg_catalog.int4;
 v_done public.lesson_access_requests%rowtype;
 v_hash pg_catalog.text;
 v_result pg_catalog.jsonb;
begin
 -- 1. An active caller who may change this class's access at all (re-checked under the class lock in 4).
 if v_me is null or v_org is null
  or not (public.has_role('admin', v_org) or public.teacher_manages_roster(p_class)) then
  raise exception 'Class access denied' using errcode='42501'; end if;

 -- 2. Arguments. Each item is exactly {lesson_id, expected_status, expected_open_at}: the state the screen showed.
 if p_class is null or p_course is null or p_version is null or p_request is null or p_target is null or p_target not in ('open','hidden')
  -- Parenthesised: in PL/pgSQL an IF condition ends at its first THEN (Relief, 5 Oct 01:30: the bare CASE did not compile).
  or (case when pg_catalog.jsonb_typeof(p_items)='array' then pg_catalog.jsonb_array_length(p_items) not between 1 and 500
     else true end) then
  raise exception 'Invalid lesson access selection' using errcode='22023'; end if;
 for v_item in select e.value from pg_catalog.jsonb_array_elements(p_items) e loop
  if pg_catalog.jsonb_typeof(v_item) is distinct from 'object' then
   raise exception 'Invalid lesson access selection' using errcode='22023'; end if;
  if coalesce((select pg_catalog.count(*) from pg_catalog.jsonb_object_keys(v_item))<>3
   or not v_item ?& array['lesson_id','expected_status','expected_open_at']
   or pg_catalog.jsonb_typeof(v_item->'lesson_id') is distinct from 'string'
   or (v_item->>'lesson_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
   or pg_catalog.jsonb_typeof(v_item->'expected_status') is distinct from 'string'
   or (v_item->>'expected_status') not in ('hidden','locked','open')
   or pg_catalog.jsonb_typeof(v_item->'expected_open_at') not in ('null','string')
   or (pg_catalog.jsonb_typeof(v_item->'expected_open_at')='string' and (v_item->>'expected_open_at')
    !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}[T ][0-9]{2}:[0-9]{2}(:[0-9]{2}(\.[0-9]{1,6})?)?(Z|[+-][0-9]{2}(:?[0-9]{2})?)$'), true) then
   raise exception 'Invalid lesson access selection' using errcode='22023'; end if;
 end loop;
 begin
  select pg_catalog.array_agg((e.value->>'lesson_id')::pg_catalog.uuid order by e.n),
         pg_catalog.array_agg(e.value->>'expected_status' order by e.n),
         pg_catalog.array_agg((e.value->>'expected_open_at')::pg_catalog.timestamptz order by e.n)
   into v_ids, v_states, v_opens
   from pg_catalog.jsonb_array_elements(p_items) with ordinality e(value, n);
 exception when data_exception then
  raise exception 'Invalid lesson access selection' using errcode='22023';
 end;
 if (select pg_catalog.count(distinct x) from pg_catalog.unnest(v_ids) x)<>pg_catalog.cardinality(v_ids) then
  raise exception 'Invalid lesson access selection' using errcode='22023'; end if;
 -- The reads under the locks must see what the lock holders committed (as the W1 guard and the purge's undo rule).
 -- What this action is, for the replay check (5b): its items, each as normalised JSON, sorted by lesson. A retry sends
 -- the same payload, so the same hash.
 v_hash := pg_catalog.md5((select pg_catalog.string_agg(e.value::pg_catalog.text, ',' order by (e.value->>'lesson_id')::pg_catalog.uuid)
  from pg_catalog.jsonb_array_elements(p_items) e));
 if pg_catalog.current_setting('transaction_isolation') collate pg_catalog."C" is distinct from 'read committed' then
  raise exception 'Lesson access change blocked' using errcode='55000'; end if;

 -- 3. The class row FOR SHARE: its teacher, review flag, status, decline and platform cannot change until commit.
 select * into c from public.classes where id=p_class and org_id=v_org for share;
 if c.id is null then raise exception 'Class access denied' using errcode='42501'; end if;

 -- 4. Authority again, under the lock, with the single path's rule; then the class's own refusals.
 if v_org is distinct from public.current_org()
  or not (public.has_role('admin', v_org) or public.teacher_manages_roster(c.id)) then
  raise exception 'Class access denied' using errcode='42501'; end if;
 if c.declined_at is not null then raise exception 'Declined class is closed' using errcode='55000'; end if;
 if c.learning_platform<>'ours' then raise exception 'Class learns on another platform' using errcode='42501'; end if;

 -- 5. One bulk call per class at a time.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('algorithmics:lesson-access:'||c.id::pg_catalog.text,0));

 -- 5b. A request already applied: its stored result, nothing written (a retry after a lost reply). Read after the lock,
 -- so a concurrent first call with the same id has committed or rolled back. The id belongs to one class and caller.
 select * into v_done from public.lesson_access_requests r where r.org_id=v_org and r.request_id=p_request;
 if v_done.request_id is not null then
  -- The id replays only the same action: the same class, caller, course, version, target and items (Relief, 5 Oct
  -- 01:30: a reused id with other lessons would otherwise report saved and write nothing).
  if v_done.class_id<>c.id or v_done.actor_id<>v_me or v_done.course_id<>p_course or v_done.version_id<>p_version
     or v_done.target<>p_target or v_done.items_hash<>v_hash then
   raise exception 'Invalid lesson access selection' using errcode='22023'; end if;
  return v_done.result || pg_catalog.jsonb_build_object('replayed', true);
 end if;

 -- 6. The course is still on the class, at the version the screen showed.
 select cc.version_id into v_version from public.class_courses cc
  where cc.org_id=v_org and cc.class_id=c.id and cc.course_id=p_course for share;
 if v_version is null or v_version<>p_version then
  raise exception 'Lesson selection changed' using errcode='40001'; end if;

 -- 7. Every selected lesson belongs to that course (lessons are per course; the version pins which content the
 -- class uses). Locked FOR KEY SHARE so none is deleted or moved to another course before commit.
 select pg_catalog.count(*) into v_lessons from (
  select l.id from public.lessons l where l.org_id=v_org and l.course_id=p_course and l.id=any(v_ids)
  order by l.id for key share of l) x;
 if v_lessons<>pg_catalog.cardinality(v_ids) then
  raise exception 'Lesson selection changed' using errcode='40001'; end if;

 -- 8. The existing access rows, FOR UPDATE in lesson order.
 perform 1 from public.class_lesson_access a
  where a.org_id=v_org and a.class_id=c.id and a.lesson_id=any(v_ids)
  order by a.lesson_id for update;

 -- 9. Check every item before any write. Already the target with no open_at: unchanged (an identical retry, or the
 -- same change made by someone else). Still what the screen showed: change it. Anything else: refuse the whole call.
 select pg_catalog.count(*) filter (where s.done),
        pg_catalog.count(*) filter (where s.change),
        coalesce(pg_catalog.array_agg(i.lesson_id order by i.lesson_id) filter (where s.change and s.present), '{}'),
        coalesce(pg_catalog.array_agg(i.lesson_id order by i.lesson_id) filter (where s.change and not s.present), '{}')
   into v_unchanged, v_changed, v_update_ids, v_insert_ids
   from rows from (pg_catalog.unnest(v_ids), pg_catalog.unnest(v_states), pg_catalog.unnest(v_opens)) i(lesson_id, expected_status, expected_open_at)
   left join public.class_lesson_access a on a.org_id=v_org and a.class_id=c.id and a.lesson_id=i.lesson_id
   cross join lateral (select a.lesson_id is not null as present,
     coalesce(a.state,'locked')=p_target and a.open_at is null as done,
     not (coalesce(a.state,'locked')=p_target and a.open_at is null)
      and coalesce(a.state,'locked')=i.expected_status and a.open_at is not distinct from i.expected_open_at as change) s;
 if v_unchanged+v_changed<>pg_catalog.cardinality(v_ids) then
  raise exception 'Lesson access changed' using errcode='40001'; end if;

 -- 10. Writes: both targets clear open_at. Compare-and-set, so a row changed since step 9 is not overwritten.
 update public.class_lesson_access a set state=p_target, open_at=null
  from rows from (pg_catalog.unnest(v_ids), pg_catalog.unnest(v_states), pg_catalog.unnest(v_opens)) i(lesson_id, expected_status, expected_open_at)
  where a.org_id=v_org and a.class_id=c.id and a.lesson_id=i.lesson_id and a.lesson_id=any(v_update_ids)
   and a.state=i.expected_status and a.open_at is not distinct from i.expected_open_at;
 get diagnostics v_written=row_count;
 if v_written<>pg_catalog.cardinality(v_update_ids) then
  raise exception 'Lesson access changed' using errcode='40001'; end if;
 insert into public.class_lesson_access(org_id, class_id, course_id, lesson_id, state, open_at)
  select v_org, c.id, p_course, x, p_target, null from pg_catalog.unnest(v_insert_ids) x order by x
  on conflict (org_id, class_id, lesson_id) do nothing;
 get diagnostics v_written=row_count;
 if v_written<>pg_catalog.cardinality(v_insert_ids) then
  raise exception 'Lesson access changed' using errcode='40001'; end if;

 -- 11. One audit row when something changed: ids and counts only. A pure retry writes nothing.
 if v_changed>0 then
  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
  values (v_org, v_me, 'class.lesson_access_bulk_set', 'classes', c.id::pg_catalog.text,
   pg_catalog.jsonb_build_object('course_id', p_course, 'version_id', p_version, 'target', p_target,
    'lesson_ids', pg_catalog.to_jsonb(array(select x from pg_catalog.unnest(v_update_ids||v_insert_ids) x order by x)),
    'changed', v_changed, 'unchanged', v_unchanged, 'total', pg_catalog.cardinality(v_ids)));
 end if;
 v_result := pg_catalog.jsonb_build_object('class_id', c.id, 'course_id', p_course, 'version_id', p_version, 'target', p_target,
  'changed', v_changed, 'unchanged', v_unchanged, 'total', pg_catalog.cardinality(v_ids));
 -- 12. Remember the request with its result, in the same transaction as the writes.
 insert into public.lesson_access_requests(org_id, request_id, class_id, actor_id, course_id, version_id, target, items_hash, result)
  values (v_org, p_request, c.id, v_me, p_course, p_version, p_target, v_hash, v_result);
 return v_result || pg_catalog.jsonb_build_object('replayed', false);
end $$;
revoke all on function public.set_class_lesson_access_bulk(uuid, uuid, uuid, text, jsonb, uuid) from public, anon, authenticated, service_role;
grant execute on function public.set_class_lesson_access_bulk(uuid, uuid, uuid, text, jsonb, uuid) to authenticated;

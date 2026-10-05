-- A clean retry gives full practice points back (the Owner, 5 Oct 14:24: "Yes, a clean retry restores full"). In POSN,
-- after "Practise again", a pass without "Show one answer" during that retry gives the lesson back its full practice
-- points and the course map's star: mastered becomes completed and (answer_revealed false, or clean_retry_at set). The
-- XP stays as it was (no second award), past rows are not corrected (the Owner: no one-time correction), and Luau does
-- not change: a retry opens only for a written-test lesson (lessons.kind 'trace'), so nothing below acts on any other.
--
-- lesson_progress gains the retry, on the learner's own row:
--   retry_started_at  when the latest retry was opened (null: none open). Practise again opens one, and a new one each
--                     time (start_lesson_retry); nothing closes it, a clean pass included.
--   retry_attempts    attempts when that retry opened: a pass counts for the retry only after a run of the retry
--                     (attempts above it). A count under the row lock, not a time: now() is a transaction's start, so
--                     a run's time cannot order it against a retry opened in a racing transaction.
--   retry_revealed    "Show one answer" was used in that retry (use_lesson_hint index 3 after the pass).
--   clean_retry_at    the first pass of a retry with no answer shown in it. Set once and never cleared, so a later
--                     reveal or retry never takes the star back.
-- answer_revealed never changes after completion (use_lesson_hint below, as 20261005130000 made it).
--
-- The race of a reveal with a pass: use_lesson_hint and complete_lesson both read the progress row FOR UPDATE before
-- they decide (complete_lesson after the student_profiles row it already locked; use_lesson_hint and start_lesson_retry
-- take no other row lock, so no cycle and no deadlock). If the reveal commits first, the pass reads retry_revealed true
-- and is no clean retry. If the pass commits first, clean_retry_at is set, and the reveal after it sets retry_revealed
-- only, which no longer matters: the lesson stays mastered. The same row lock orders a retry being opened against a
-- run, a reveal or a pass.
--
-- Everything else is byte for byte: use_lesson_hint is 20261005130000's with the one guard line grown, and
-- complete_lesson is 20260926020000's with one more local and its repeat-pass line split in three (the clean mark, and
-- the same return with one more key, cleanRetry). The first pass, its award and every other path are unchanged.
-- Grants: create or replace keeps owner and privileges; they are stated again as the original set them (no public or
-- anon; execute for authenticated). The new RPC gets the same.
alter table public.lesson_progress
 add column retry_started_at timestamptz,
 add column retry_attempts integer check(retry_attempts>=0),
 add column retry_revealed boolean not null default false,
 add column clean_retry_at timestamptz;

create function public.start_lesson_retry(p_lesson_id uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;r public.lesson_progress;begin l:=public.require_learning_lesson(p_lesson_id);
 select * into r from public.lesson_progress where student_id=auth.uid() and lesson_id=l.id for update;
 if not found or r.completed_at is null or l.kind is distinct from 'trace' then raise exception 'A completed written-test lesson is required' using errcode='22023';end if;
 update public.lesson_progress set retry_started_at=now(),retry_attempts=r.attempts,retry_revealed=false,updated_at=now() where student_id=auth.uid() and lesson_id=l.id returning * into r;return to_jsonb(r);end $$;
revoke all on function public.start_lesson_retry(uuid) from public,anon;
grant execute on function public.start_lesson_retry(uuid) to authenticated;

create or replace function public.use_lesson_hint(p_lesson_id uuid,p_hint_index integer) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;r public.lesson_progress;begin l:=public.require_learning_lesson(p_lesson_id);if p_hint_index is null or p_hint_index not between 1 and 3 then raise exception 'Invalid hint' using errcode='22023';end if;
 perform public.ensure_lesson_progress(l);
 select * into r from public.lesson_progress where student_id=auth.uid() and lesson_id=l.id for update;
 if p_hint_index=3 and r.completed_at is not null then if r.retry_started_at is not null then update public.lesson_progress set retry_revealed=true,updated_at=now() where student_id=auth.uid() and lesson_id=l.id returning * into r;end if;return to_jsonb(r);end if;
 update public.lesson_progress set hints_used=greatest(hints_used,p_hint_index),answer_revealed=answer_revealed or p_hint_index=3,updated_at=now() where student_id=auth.uid() and lesson_id=l.id returning * into r;return to_jsonb(r);end $$;
revoke all on function public.use_lesson_hint(uuid,integer) from public,anon;
grant execute on function public.use_lesson_hint(uuid,integer) to authenticated;

create or replace function public.complete_lesson(p_lesson_id uuid,p_result jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;r public.lesson_progress;award integer;total bigint;oldtotal bigint;gift text;clean boolean;begin l:=public.require_learning_lesson(p_lesson_id);
 -- Serialize all awards for this student so concurrent different lessons cannot miss level gifts.
 perform 1 from public.student_profiles where user_id=auth.uid() for update;
 select * into r from public.lesson_progress where student_id=auth.uid() and lesson_id=l.id for update;
 if not found or r.attempts=0 or r.content_version<>l.content_version or r.last_run_result is distinct from p_result or not public.validate_learning_result(l,p_result) then raise exception 'A recorded passing run is required' using errcode='22023';end if;
 select coalesce(sum(amount),0) into oldtotal from public.xp_ledger where student_id=auth.uid();
 if r.completed_at is not null then clean:=coalesce(r.answer_revealed and r.retry_started_at is not null and not r.retry_revealed and r.attempts>r.retry_attempts,false);
 if clean and r.clean_retry_at is null then update public.lesson_progress set clean_retry_at=now(),updated_at=now() where student_id=auth.uid() and lesson_id=l.id;end if;
 return jsonb_build_object('completed',true,'alreadyCompleted',true,'xpAwarded',0,'totalXp',oldtotal,'level',floor(oldtotal/200.0)+1,'cleanRetry',clean);end if;
 award:=50+case when r.hints_used=0 and not r.answer_revealed then 20 else 0 end+case when exists(select 1 from public.predictions where student_id=auth.uid() and lesson_id=l.id and correct and locked_at is not null) then 10 else 0 end;
 insert into public.xp_ledger(org_id,student_id,lesson_id,amount) values(l.org_id,auth.uid(),l.id,award);
 update public.lesson_progress set status='completed',completed_at=now(),updated_at=now() where student_id=auth.uid() and lesson_id=l.id;
 total:=oldtotal+award;
 if floor(total/200.0)>floor(oldtotal/200.0) then select i.id into gift from public.items i where not exists(select 1 from public.inventory v where v.student_id=auth.uid() and v.item_id=i.id) order by i.id limit 1;
 if gift is not null then insert into public.inventory(org_id,student_id,item_id,source) values(l.org_id,auth.uid(),gift,'level_up') on conflict do nothing;end if;end if;
 insert into public.student_achievements(org_id,student_id,achievement_id) select l.org_id,auth.uid(),id from public.achievements where id='first-lesson' on conflict do nothing;
 insert into public.activity_events(org_id,student_id,lesson_id,kind,payload) values(l.org_id,auth.uid(),l.id,'lesson_completed',jsonb_build_object('xp',award,'level',floor(total/200.0)+1));
 return jsonb_build_object('completed',true,'alreadyCompleted',false,'xpAwarded',award,'totalXp',total,'level',floor(total/200.0)+1);end $$;
revoke all on function public.complete_lesson(uuid,jsonb) from public,anon;
grant execute on function public.complete_lesson(uuid,jsonb) to authenticated;

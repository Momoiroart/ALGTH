-- "Show one answer" after a pass is not recorded (Relief's 5 Oct 12:23 review, item 3; the Owner left the database part
-- to Relief, Relief's call: yes). The players already stop asking for it (POSN's TracePlayground showAnswer since the
-- idea 5 review; the Luau player since this change), and this makes the server agree: once a lesson is completed, a
-- call of use_lesson_hint with index 3 (the answer) changes nothing and returns the row as it is. A lesson passed on
-- one's own stays mastered (answer_revealed false), so the course map's star and the practice scorecard's full points
-- stay, however often the worked answer is opened afterwards. Before the pass, index 3 is recorded exactly as before.
--
-- Only use_lesson_hint changes. The rest of its body is the original's (20260926020000_learning.sql), byte for byte:
-- the same lesson gate, the same "Invalid hint" check, the same progress row and the same update for every other call.
-- The progress row is now read FOR UPDATE before the update (the update took that row lock anyway), so a call racing
-- complete_lesson sees either the row before the pass (and records the answer, as the pass had not happened) or after
-- it (and records nothing). complete_lesson is not changed: it already reads hints_used and answer_revealed under the
-- same row lock. Hints 1 and 2 after a pass are recorded as before (they cost nothing once the award is made).
--
-- Rows already completed with answer_revealed true from a reveal after the pass are not corrected here: Relief counts
-- them (a counts-only read) and the Owner decides whether a one-time correction is wanted.
--
-- Grants: create or replace keeps the function's owner and privileges; they are stated again exactly as the original
-- migration set them (no public or anon; execute for authenticated).
create or replace function public.use_lesson_hint(p_lesson_id uuid,p_hint_index integer) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare l public.lessons;r public.lesson_progress;begin l:=public.require_learning_lesson(p_lesson_id);if p_hint_index is null or p_hint_index not between 1 and 3 then raise exception 'Invalid hint' using errcode='22023';end if;
 perform public.ensure_lesson_progress(l);
 select * into r from public.lesson_progress where student_id=auth.uid() and lesson_id=l.id for update;
 if p_hint_index=3 and r.completed_at is not null then return to_jsonb(r);end if;
 update public.lesson_progress set hints_used=greatest(hints_used,p_hint_index),answer_revealed=answer_revealed or p_hint_index=3,updated_at=now() where student_id=auth.uid() and lesson_id=l.id returning * into r;return to_jsonb(r);end $$;
revoke all on function public.use_lesson_hint(uuid,integer) from public,anon;
grant execute on function public.use_lesson_hint(uuid,integer) to authenticated;

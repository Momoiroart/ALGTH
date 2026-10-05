#!/usr/bin/env bash
# Relief: two-session races for 20261005140000_clean_retry on scratch relief_try_20260929_44 only (committed data there).
C=supabase_db_algorithmics-thailand
DB=relief_try_20260929_44
Q1=f1300000-0000-4000-8000-000025600001
RES='{"checks":[{"id":"posn-2560-q1:0","passed":true},{"id":"posn-2560-q1:1","passed":true}]}'
AS="select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',false); set role authenticated;"
psqlq() { docker exec -i $C psql -U postgres -d $DB -q -At -v ON_ERROR_STOP=1; }

# Q1 completed at half points (answer shown first); a retry open with a passing run made in it.
setup() {
psqlq >/dev/null <<SQL
delete from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005';
delete from public.activity_events where student_id='00000000-0000-4000-8000-000000000005';
delete from public.student_achievements where student_id='00000000-0000-4000-8000-000000000005';
delete from public.inventory where student_id='00000000-0000-4000-8000-000000000005';
delete from public.predictions where student_id='00000000-0000-4000-8000-000000000005';
delete from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005';
insert into public.class_courses(org_id,class_id,course_id,version_id) select org_id,id,'d1000000-0000-4000-8000-000000000003','d1000000-0000-4000-8000-000000000103' from public.classes where id='c1000000-0000-4000-8000-000000000002' on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) select org_id,id,'d1000000-0000-4000-8000-000000000003','$Q1','open' from public.classes where id='c1000000-0000-4000-8000-000000000002' on conflict(org_id,class_id,lesson_id) do update set state='open',open_at=null;
$AS
select public.use_lesson_hint('$Q1',3);
select public.record_lesson_run('$Q1','x','$RES','posn-2026-09-v1');
select public.complete_lesson('$Q1','$RES');
select public.start_lesson_retry('$Q1');
select public.record_lesson_run('$Q1','x','$RES','posn-2026-09-v1');
SQL
}
state() { docker exec $C psql -U postgres -d $DB -At -c "select 'clean_retry_at '||(clean_retry_at is not null)||', retry_revealed '||retry_revealed||', answer_revealed '||answer_revealed||', attempts '||attempts||'/'||retry_attempts||', ledger '||(select count(*) from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005') from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005' and lesson_id='$Q1'"; }
# hold <first statement> <second statement>: the first holds its transaction 3 s; the second starts 1 s later.
hold() {
  (printf '%s\nbegin;\nselect %s;\nselect pg_sleep(3);\ncommit;\n' "$AS" "$1" | psqlq | sed 's/^/  first:  /') &
  sleep 1
  local t0=$(date +%s%N)
  printf '%s\nbegin;\nselect %s;\ncommit;\n' "$AS" "$2" | psqlq | sed 's/^/  second: /'
  echo "  second waited $(( ($(date +%s%N)-t0)/1000000 )) ms"
  wait
}
echo "Race 1: a reveal in the retry commits first, then the pass"; setup
hold "public.use_lesson_hint('$Q1',3)->>'retry_revealed'" "public.complete_lesson('$Q1','$RES')->>'cleanRetry'"; state
echo "Race 2: the pass commits first, then a reveal"; setup
hold "public.complete_lesson('$Q1','$RES')->>'cleanRetry'" "public.use_lesson_hint('$Q1',3)->>'retry_revealed'"; state
echo "Race 3: Practise again (a new retry) commits first, then the pass (no run in the new retry)"; setup
hold "public.start_lesson_retry('$Q1')->>'retry_revealed'" "public.complete_lesson('$Q1','$RES')->>'cleanRetry'"; state
echo "Race 4: the pass commits first, then Practise again"; setup
hold "public.complete_lesson('$Q1','$RES')->>'cleanRetry'" "public.start_lesson_retry('$Q1')->>'retry_revealed'"; state
echo "Race 5: two passes at once (one mark, no XP)"; setup
hold "public.complete_lesson('$Q1','$RES')->>'cleanRetry'" "public.complete_lesson('$Q1','$RES')->>'cleanRetry'"; state
# Leave the scratch learner clean.
psqlq >/dev/null <<SQL
delete from public.xp_ledger where student_id='00000000-0000-4000-8000-000000000005';
delete from public.activity_events where student_id='00000000-0000-4000-8000-000000000005';
delete from public.student_achievements where student_id='00000000-0000-4000-8000-000000000005';
delete from public.inventory where student_id='00000000-0000-4000-8000-000000000005';
delete from public.predictions where student_id='00000000-0000-4000-8000-000000000005';
delete from public.code_snapshots where student_id='00000000-0000-4000-8000-000000000005';
delete from public.lesson_progress where student_id='00000000-0000-4000-8000-000000000005';
SQL

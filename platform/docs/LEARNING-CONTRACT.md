# Learning API contract (implementation in progress)

All RPCs derive the actor from auth.uid(); no actor/student argument is accepted. Lesson arguments use database UUIDs; course packages resolve source slugs through lessons.slug. Access requires an active student, password changed, onboarding complete, and an open lesson in an active assigned class. Browser runtime checks are accepted as specified by PLAN; this prevents accidental duplicate awards and unauthorized writes, but does not prove untampered execution.

## Commands

- save_lesson_draft(p_lesson_id uuid, p_code text, p_content_version text): save current code (max 64 KiB) without an attempt or completion.
- record_lesson_run(p_lesson_id uuid, p_code text, p_result jsonb, p_content_version text): save snapshot, increment attempts, lock prediction on first run, record runtime outcome. Result shape is `{checks:[{id:string,passed:boolean}], runtimeError:string|null}`. Check IDs must exactly match the current lesson metadata, without duplicates. This does not award XP.
- record_prediction(p_lesson_id uuid, p_answer jsonb): answer shape `{choice:"pass"|"more"|"unsure"}`; editable only before first recorded run. First run with all checks passed and no runtime error makes pass correct; otherwise more is correct. Unsure earns no prediction bonus.
- use_lesson_hint(p_lesson_id uuid, p_hint_index integer): indices 1 and 2 reveal hints; 3 records answer revealed. Help history is irreversible, including across draft reset.
- save_notebook(p_lesson_id uuid, p_body text): upsert own note, max 8,000 characters.
- record_learning_time(p_lesson_id uuid, p_seconds integer): add a bounded 1..120-second interval; duplicate rapid reports cannot inflate time beyond elapsed wall time.
- complete_lesson(p_lesson_id uuid, p_result jsonb): authenticated security-definer; requires a recorded passing run for current content version and exact matching result. Transaction locks progress and awards once: 50 base +20 without hints/answer +10 correct locked prediction. Returns `{completed:true,alreadyCompleted:boolean,xpAwarded:number,totalXp:number,level:number}`. Level is floor(totalXp/200)+1.

Mutation RPCs other than completion return the saved row as JSON; clients refresh dashboard queries after completion. Failures use 42501 for access/gates and 22023 for malformed input.

## Read model

lesson_progress: org_id, student_id, lesson_id, content_version, status (started/completed), draft_code, attempts, hints_used, answer_revealed, time_spent_seconds, last_run_result, completed_at, updated_at.
predictions: org_id, student_id, lesson_id, answer, locked_at, correct.
code_snapshots: id, org_id, student_id, lesson_id, code, content_version, result, created_at.
notebook_entries: org_id, student_id, lesson_id, body, updated_at.
activity_events: append-only server events; no client inserts.
xp_ledger: append-only, one completion per student/lesson; XP is summed, never client mutable.

Own learning data is readable by the student, verified linked guardian, assigned teacher, and organization admin. No direct client table writes: RPCs enforce access and invariants. Inventory/achievement grants are server-controlled; world placement commands validate ownership and bounds. Catalog cosmetics never change learning access.

Status: contract agreed with parent; schema and integration tests not yet verified.

## Map and world commands

get_my_course_map() returns an array of safe lesson metadata: id, slug, title, course_id, course_slug, module_id, sort_order, content_version, check_ids, access_state (open/locked). Hidden access is omitted; no source code/answers are returned. The lesson table itself remains RLS restricted to open lessons for students.

save_world_placement(p_id uuid|null,p_item_id text,p_x numeric,p_y numeric,p_z numeric,p_rotation numeric) creates/updates an owned cosmetic placement; coordinates -100..100, rotation0..360, maximum100 placements. remove_world_placement(p_id uuid) deletes only the caller's placement. Both return the saved row/boolean respectively. Other users can only read authorized child world state.

Synthetic real Luau lesson IDs: f1100000-0000-4000-8000- plus order padded to12digits (1..18). Source slugs/check IDs/titles/version come directly from courses/luau/lesson-metadata.json. First lesson is open for both local School A classes; subsequent lessons are teacher-locked. Old demo fixtures remain for policy tests, distinguish kind='luau' for actual package lessons. POSN written-test (trace) lessons: course 'posn' (d1000000-0000-4000-8000-000000000003), version posn-2026-09-v1, lessons.kind='trace', ids f1300000-0000-4000-8000-0000YYYY00QQ (paper year, question) in unit e1300000-0000-4000-8000-00000000YYYY; check IDs are one per printed output line plus 'no missing or extra lines' (<slug>:0..n, from courses/posn/lesson-metadata.json, derived from the compiled trace); pinned to Demo Other Class only, locked until a teacher opens it. Unofficial or mock papers use their own range so they never collide with an official paper: lessons f1300000-0000-4000-8000-0000YYYY10QQ in unit e1300000-0000-4000-8000-0000000YYYY1 (slug posn-YYYYm). lessons.sort_order is the course's teaching order across units, and each unit's lessons are contiguous in it: the course map ('Keep building') and the teacher's class list sort by unit sort_order first, then lesson sort_order, so the learner sees exactly this order. Seeded: 13 lessons in teaching order (sort 1..13): posn-2560-q1/q2/q3/q9, posn-2562-q2, posn-2567m-q1/q7, posn-2564-q2/q6, posn-2566m-q7/q6, posn-2563-q2/q3, in units posn-2560 (10), posn-2562 (12), posn-2567m (15, 'POSN · Camp 1 · 2567 practice paper (unofficial)': a paper with no cover page or named setter), posn-2564 (20), posn-2566m (30, 'POSN · Camp 1 · 2566 midterm (unofficial translation)'), posn-2563 (40). Batch 2 renumbered the batch-1 lessons after posn-2560-q2 (posn-2564-q2 3->8, posn-2566m-q7/q6 4/5->10/11, posn-2563-q2/q3 6/7->12/13); a database seeded before batch 2 is moved to these numbers by the idempotent update at the end of the batch-2 seed block (a no-op on a fresh seed). The local live database was renumbered in the 29 Sep 11:31 window, and the Owner approved keeping 1..13 (29 Sep). The map and the teacher list sort by unit first, so their order is the same either way; only a cross-unit sort (the family page's next lesson) sees the change. Unofficial ids in use: units e1300000-0000-4000-8000-000000025661 (posn-2566m) and e1300000-0000-4000-8000-000000025671 (posn-2567m), lessons f1300000-0000-4000-8000-000025661007 (posn-2566m-q7), f1300000-0000-4000-8000-000025661006 (posn-2566m-q6), f1300000-0000-4000-8000-000025671001 (posn-2567m-q1) and f1300000-0000-4000-8000-000025671007 (posn-2567m-q7). A paper that prints its own line numbers (2567m: from 8) keeps them: courses/posn/exams/<id>.first-line and TraceLesson.firstLine, and every line number in the lesson and trace is the printed one.

Local verification:208 pgTAP assertions passed across foundation, support, learning and health; local database reset and schema lint clean. This is database-level evidence, not browser end-to-end completion. Catalog seed contains30 simple cosmetics,10 achievement definitions and3 compliments. Only first-lesson automatic achievement is implemented in the initial learning migration; remaining achievement definitions require award rules before UI claims them attainable.

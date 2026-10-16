# P6 schedule replacement

Admin-only RPCs. Bangkok calendar dates; one start time and duration on each selected weekday. Class teacher/roster access is unchanged; replacement meetings use the selected teacher. `classes.weekly_pattern` changes to the new pattern using its established ISO weekday representation. Future ordinary generation still uses the class default teacher. Existing reports, pay, past and protected meetings are not changed.

## Inputs

`preview_class_schedule_swap(p_class uuid, p_from date, p_weekdays integer[], p_time text, p_minutes integer, p_teacher uuid, p_room uuid, p_count integer, p_share_room boolean, p_mixed_pay text, p_reason text)`

All argument names are required; nullable arguments must be explicit null. Weekdays: distinct Sunday=0 through Saturday=6, 1?7 values. Time HH:mm; minutes 15?480. From must be finite, today in Bangkok or later, no later than 2090-01-01. Room may be null. Count null keeps the number of eligible old meetings; otherwise 1?500. No truncation: over 500 eligible with keep-count blocks; zero eligible with keep-count blocks, but explicit count is supported. Share room is boolean; mixed pay null/highest/separate. Cancellation reason trimmed length 1?500; UI warns against personal names.

`save_class_schedule_swap` accepts the same arguments plus `p_request uuid`, `p_expected jsonb` (the entire unchanged preview), `p_acknowledge boolean`.

## Preview

`{class_id,from,class_snapshot,cancelled,meetings,skipped,settings,issues,warnings,count,reason,weekly_pattern}`

- `cancelled`: complete original session snapshots (including id/starts_at/ends_at/teacher_id/room_id).
- `meetings`: starts_at/ends_at/minutes/teacher_id/room_id/share_room, optional mixed_pay, preserved kind/pay_kind/course_levels/round_number and base_pay estimate. Newly generated IDs are not in the preview.
- `skipped`: `{id,starts_at,reason,before}`. Reasons reported (any report including draft), past, cancelled, locked, group-protected. Full before snapshot guards stale changes. Audited crossing-highest groups are conservatively protected.
- `settings`: ordered complete existing booking helper plans, echoed unchanged with all revisions and mixed-member snapshots.
- `issues` and `warnings`: existing booking details with globally numbered 1-based row; operation-wide issues have no row. Additional issues no-eligible-meetings, too-many-meetings, insufficient-dates, class-conflict, group-protected.
- `metadata_source`: preserved or class-default; `replacement_metadata` contains kind, pay_kind, course_levels and round_number. Every old and proposed row displays those settings and its `base_pay` estimate. The estimate uses one present pupil, taught status, no English/TA bonus and no mixed-class adjustment; it is not the final payout. Nullable rate metadata is preserved unchanged.
- `count`: desired replacement count, even if class date bounds prevent enough dates (then issue blocks save).

Dates begin at max(from,class.starts_on), skip elapsed times today and stop at class.ends_on; they do not silently skip conflicts. A live protected meeting of this class overlapping a proposed time is a blocking class-conflict even with a different teacher or room. Eligible old meetings must share kind, pay_kind, course_levels and round_number. Their replacements retain these inputs, including an unassigned round. A heterogeneous-meeting-metadata issue blocks incompatible groups and asks the admin to split them. Only when no meeting is replaced do class defaults apply (weekly kind and current round). Shared-room/mixed approval uses existing booking guards. Highest grouping cannot reprice protected peers; separate approval leaves peers untouched.

Save returns `{class_id,cancelled_ids,session_ids,count}`. Request receipt is immutable, including expected-preview digest and warning acknowledgement. Retry exact request after uncertain network outcome. A stale snapshot raises 40001; conflicts 23P01; missing acknowledgement 22023; role failures 42501.

## Atomicity and stable previews

The same code cancels eligible old meetings and invokes the existing booking RPC for each new day, in chronological order. Preview rolls this all back, including receipts/audit writes. Save compares the recomputed full preview, then changes the weekly pattern last. Any failure rolls back the whole operation. Because only one fixed-time meeting occurs per day (at most 8 hours), newly inserted meetings cannot overlap each other or produce within-two-hour travel checks between adjacent days: generated random IDs never enter a later plan. Existing mixed peers retain stable identifiers. Regression source checks repeated previews and replacement rollback; Relief must execute it.

Cancellation goes through `cancel_session`, so P3 named cancellation history works when integrated, without duplicate events. The operation emits `class.schedule_replaced` with cancelled/new IDs, pattern before/after, replacement teacher and reason.

The ordinary generator retains its existing cancelled-start and moved-start skip rules: an explicitly cancelled lesson is never recreated by regeneration. P6 directly cancels and books through the atomic replacement RPC; it does not modify that generator rule. Legacy booking receipts remain 1?60; only P5 and this operation have scoped extensions.

## Verification boundary

Builder offline SQL/PL parsing only. No database reset, application, pgTAP or browser run by GPT. Relief owns execution and review.

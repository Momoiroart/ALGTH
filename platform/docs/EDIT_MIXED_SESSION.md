# Existing meeting edits: explicit mixed classes and room sharing

Feature: `gpt/edit-mixed-session`, based on local candidate `7dc0be24`. Owner screenshot exposed the legacy `update_session` edit path, which cannot accept mixed-class approval. New-booking coverage had not exercised editing an existing meeting into an overlap.

## What changed

Admin Calendar > ordinary meeting > Change this session now previews start/end, room, teacher, selected-only sharing and explicit mixed pay. Same physical branch and different classes may overlap partly or fully. Highest pays the highest eligible meeting once for the connected teacher group; separate pays each meeting. Room-sharing approval is a separate choice and never changes the room-wide policy.

`preview_session_edit` and `save_session_edit` keep the selected meeting ID. Save locks the school schedule, rechecks current settings/reports/pay periods and compares the preview snapshot. A saved request receipt makes a lost-response Retry idempotent. Constraints are deferred only during the atomic update and checked before returning; other callers remain initially immediate. The existing 7-argument mixed helper delegates to the exclude-self overload, preserving new-booking behavior.

Mixed and shared states now have distinct purple/teal borders, labelled badges and Lucide icons in Week/Day/Month lists and details. Compact time-grid blocks retain visible icons even when secondary text is clipped. Cancelled meetings keep the black cancellation treatment. All notices are Thai/English.

## Validation and evidence

- Legacy 1-assertion repro confirms the old edit refuses a partial teacher overlap. The new 39-assertion suite verifies the explicit edit, both pay totals, identity, selected sharing, stale settings, reports, locked periods, tenant/role denial and retries.
- 16 prior affected database suites rerun: 549 assertions. Combined executed DB gate: 18 suites / 589 assertions.
- Two edit races: competing stale previews serialize and the loser does not alter its meeting; concurrent replay creates only one edit audit. Two room-policy/booking races rerun successfully.
- Operations units: 78 files / 1,168 tests passed before the compact-icon refinement; 37 relevant component assertions rerun after that concrete change. Typecheck/build pass. No broad lesson-package test claim.
- Six live synthetic browser journeys: EN/TH PC/tablet/phone, nine states. Step 4 deliberately loses one real committed save response. Gallery uses dev 5181; actual all-role built checks use 5180. Pack verifier records image and served-asset hashes.
- Backup/readback `backups/20261007-0250-edit-mixed-session`; all 23 original domain fingerprints unchanged. Browser and race fixtures removed by exact ID; append-only synthetic audit and empty isolated race organization remain. No reset or private data.

## Try locally

Live: http://127.0.0.1:5180/login
Review: http://127.0.0.1:4173/2026-10-07_0312_edit-mixed-session/index.html

All passwords are `LocalDemo!2026`. Student choice: `demo.student.ready`. Parent, teacher or admin choice: `demo.parent.a@example.test`, `demo.teacher.a@example.test`, `demo.admin.a@example.test`.

Admin: refresh once, open an unreported ordinary meeting, choose sharing/mixed policy, Check changes and conflicts, inspect preview then Save checked changes. Teacher: Calendar policy/sharing indicators. Parent: linked Family calendar. Student: Schedule and preserved learning progress. Non-admin roles cannot approve edits.

## Boundaries

Owner authorized one-time local builder QA while Relief is unavailable; this is not independent Relief acceptance. Source remains unmerged and nothing is hosted. Already-grouped meetings still require cancellation/rebooking rather than moving one member out of its pay group. Submitted reports, locked pay periods, different/unknown branches and same-class overlaps remain protected. Existing rate/duration formulas are unchanged. Browser emulation is not physical-device certification.

## Reproduce

From `platform/` with an exclusive local demo QA window and fresh protected backup: use `scripts/review/edit-session-db.mjs` for validate/apply/test/preserve; the apply gate requires the exact rollback-tested migration hash. Run `scripts/review/edit-session-race.mjs` and `scripts/room-sharing-race.mjs --local-exclusive`. Capture `pnpm review edit-mixed-session.review.ts` with REVIEW_TOPIC, REVIEW_DIR and PW_PORT=5181. Run `verify-edit-session-live.mjs --pack <dated_edit-mixed-session> --url http://127.0.0.1:5180`, then `verify-edit-session-deck.mjs <pack>`. Existing installed migration must not be reapplied or demo state reset.

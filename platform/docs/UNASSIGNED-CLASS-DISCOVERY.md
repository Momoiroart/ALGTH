# Unassigned class discovery

GPT follow-up to Relief's 5 October 00:55 optional items 3–6. Branch `gpt/ops-unassigned-discovery` starts from UI polish `af53426`; neither branch contains W5 or the account gate.

- Classes → Teacher filter now includes **No teacher assigned**, in Thai and English. It combines with branch/status/text filters and the existing 25-row paging. A nonempty teacher ID whose profile is unavailable is still assigned, and is not accidentally included.
- Opening an unassigned class shows the same status in its facts, rather than an empty span.
- Round 2 (`gpt/ops-polish-round2`): the facts and Manage selector agree on this status only for an empty teacher ID. An assigned ID with an unavailable profile says “Teacher details unavailable” and remains selected, avoiding an accidental clear during another edit. The shorter removal help spans the form width.
- Removing the class teacher explains the loss of class/roster access, preservation of booked meetings, and assignment required for new bookings that use the class teacher.
- Pending-review help specifies the **requesting** teacher and warns that changing them hides the decision from them. A pending class with no teacher explicitly asks the admin to choose one before saving. The existing required selector and disabled unassigned choice are preserved.

Checks: 39 affected tests in 3 files, TypeScript and build passed with synthetic local build configuration. Tests render the actual form for TH/EN, pending/reviewed and assigned/unassigned combinations, and exercise combined browser filters. Existing build warnings remain. Browser/device behavior awaits Relief; this is not browser validation of native form requirements.

This patch changes no booking policy, database or privileges. Relief's item 7 (whether booking with per-meeting teachers on a teacherless class should warn or offer assignment) remains an Owner product decision. No new assignment action was added.

Review baseline: http://127.0.0.1:5175/login still serves Relief's earlier candidate, not this branch. Synthetic accounts, all password `LocalDemo!2026`:

| Role | Login choice | Username/email | Inspect after candidate installation |
| --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | Existing learning entry, unchanged |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | Family entry, unchanged |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | Existing own-class visibility, unchanged |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | Classes → Teacher → No teacher assigned; combine branch/search; open a result; pending class teacher requirement and guidance |

Relief owns the numbered TH/EN PC/tablet/phone deck, actual candidate build verification and all-role rechecks. No master merge, live flag change or deployment was performed by GPT.

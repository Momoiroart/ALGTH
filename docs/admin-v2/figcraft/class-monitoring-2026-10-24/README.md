# Rework row 4: class monitoring, sent-back reports, approving teaching feedback

Sketch round 1 for the Owner's rework row 4 (GPT 22 Oct 16:20 item 4, approved 24 Oct 07:54). Admins and teachers monitor classes, admins send reports back with a reason, teachers fix and send again, and admins approve teaching feedback. Native static drawings only. Synthetic classes, teachers and pupils. No application, permission or browser evidence.

## Screens

30 frames, EN and TH, PC 1440x900, tablet 820x1180, phone 390x844.

- **A. Class monitor** (`a-monitor-admin-*`, `a-monitor-teacher-*`). One shared screen. Admin sees every class with Branch, Teacher and "Needs action only" filters. Teacher sees only their own classes, with a sent-back banner on top. Four count tiles, a state legend, then one row per class with a 56x44 cell per October meeting, plus the next step for that class. Phone uses cards.
- **B. Teacher: sent back to you** (`b-teacher-sent-back-*`, `b2-teacher-fix-phone-*`). Each card quotes the admin's reason with author and time. The fix form shows lesson, attendance (was 6, now 7), changed pupil rows, an optional "Reply to admin", **Send again** and **Save draft**. PC and tablet put the form beside the list. On phone it is the next screen, drawn as a full-length scroll capture (390x1300).
- **C. Admin: approve reports** (`c-admin-approve-*`). Reports waiting for review, grouped by class. Clean reports (matching the schedule and class list) are preselected for one **Approve 3** action. Flagged reports ("Check: no lesson") are never preselected. A resent report is tagged "Resent · round 2".
- **D. Resent report detail** (`d-admin-resent-detail-tablet-*`, `-phone-*`, and the right side of C on PC). Shows the admin's previous reason, the teacher's reply, what changed and the evidence check, then **Approve** or **Send back**. A send-back reason is required. Quick picks fill it in: attendance doesn't match, lesson missing, comment needed, other.

## Report states

There is one state per meeting, and each state has its own icon, so colour is never the only signal:

| State | When |
|---|---|
| Not written | Nothing has been written yet. |
| Draft | The teacher saved but did not send. |
| Waiting review | `submitted` |
| Sent back | `rejected`, with a reason |
| Approved | Approved by an admin. |
| Upcoming | The meeting date is still in the future. |

These map to the existing `teaching_logs.status` values: none, draft, submitted, rejected, approved.

## GPT recommendation for the build (easy to change)

The Owner pick is still open. GPT will build on this unless the Owner says otherwise.

1. **Keep the full history.** Add a small append-only `teaching_log_reviews` table with one row per send-back, approval and resend. Each row holds the round, the actor, the reason or reply, and the time. Today `submit_teaching_log` clears `review_reason`, so the history is lost. The teacher's optional reply (1000 characters at most, like the reason) is saved by a separate `reply_teaching_log` call, so the pinned `submit_teaching_log(uuid)` signature stays as it is. It is a forward migration only (`20261024090000_teaching_log_reviews.sql`). GPT writes the SQL and the pgTAP plan. Relief runs it.
2. **Approving several reports at once is only for clean reports.** Clean means the attendance count matches the class list and there is a lesson. The server still checks each report one by one.
3. **Sending back always needs a reason.** This replaces today's `window.prompt` with an inline form and quick picks.
4. **One monitor component** for admin (all classes) and teacher (own classes only, enforced by RLS, not by hiding).

Build r1 differences from the drawings (easy to change): the monitor sits at the top of the Reports page (`/admin/logs`, `/teach/logs`), not on a separate Classes page. It shows the current month only. The Branch, Teacher and "Needs action only" filters are not built yet. The approve list stays one card per report: "Approve clean reports (N)" sits above it, and there are no checkboxes.

## Interaction contract

- Meeting cells and rows are links of at least 44x44 px, with visible focus. Each cell's accessible name includes the date and the state ("17 Oct, sent back").
- Filters keep their state in the URL (`?branch=&teacher=&action=1`) so links can be shared and the back button works.
- Send again is disabled while the request is in flight. After it succeeds, the card moves to "Waiting review" and focus goes back to the list.
- Approve N re-reads the list first. If something changed in the meantime, it shows the new count instead of approving reports that are out of date.
- The Thai text floor is 14px at 160% line height. There are no hover-only actions and no horizontal swipe. The phone tab bar never covers content.

## Not included

Real names, comments or school records. Pay or fee effects. Notifications to teachers (a later pick). Editing after approval.

## Reproduce and check

```powershell
python docs/admin-v2/figcraft/class-monitoring-2026-10-24/generate.py --out D:/prototype1/review/2026-10-24_class-monitoring-figcraft
python docs/admin-v2/figcraft/class-monitoring-2026-10-24/verify.py D:/prototype1/review/2026-10-24_class-monitoring-figcraft
```

These use the installed FigCraft CLI, Inter and Leelawadee UI. They need no dependency, server, browser or database. `verify.py` re-runs every frame with `node.get` and fails on any of the following: text overlapping text, text past its box, text off the frame, or text crossing the phone tab bar. Result for this round: 0 problems over 30 frames. The output has native files, commands, PNGs and a manifest with SHA-256 hashes.

## Handoff access

These drawings have no live candidate URL or working role flow. Accounts, for later builds: student **Student**, `demo.student.ready`. Parent, teacher and admin use **Parent, teacher or admin**: `demo.parent.a@example.test`, `demo.teacher.a@example.test` and `demo.admin.a@example.test`. The password for all is `LocalDemo!2026`. They are not acceptance evidence for this pack.

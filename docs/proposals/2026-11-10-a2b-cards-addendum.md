# A2b addendum — Owner cards 1, 2, 3a and 4

**r2 · 10 November 2026 · GPT Builder · cards 1a, 3a and 4c built; card 2 waits for the Owner's card 2b**

- **Baseline:** `5fe40431` on `gpt/sleep1109-a2b-o47` (A2b r2.5). r1 of this addendum is `a89877a0`. This addendum adds to `2026-11-09-a2b-o47-contract.md` (called "the contract" below). Where the two differ, this addendum wins for cards 1, 3 and 4.
- **r2 follows Relief's review** (TEAM_CHAT 10 November 00:53: CHANGES on `a89877a0`) and the 00:58 r2.5 live CHANGES. The fix list is in section 9.
- **Where the Owner's answers come from:** the Owner's card answers, relayed by Relief at 00:14 as OWNER APPROVAL 1/3 (TEAM_CHAT):
  - Card 1: "1a Wait for the replacement date; any admin who can cancel a lesson may also close it".
  - Card 2: "2c Per-pupil makeup; may join another class or group".
  - Card 3: "3a Named finance admins confirm each one; old rows are never billed automatically".
  - Card 4: "4c (c) Finance admin decides each time".
- **What is built:** cards 1a, 3a and 4c, plus the r2.5 major and minor fixes, in **one gated commit** on `gpt/sleep1109-a2b-o47`. The new migration is `20261110010000_o47_cards_close_decisions.sql`. `20261109220000_o47_replacement_contract.sql` is not edited; the functions it changes are re-created in the new file. The commit merges into Sleep1109 only after Relief's PASS.
- **What waits (card 2):** Relief judged two parts of card 2 to be billing policy, not engineering (M1). They go to the Owner as **card 2b** on the roadmap deck:
  - E2: does a pupil's closed leave lower their own round count to N−1?
  - Does the per-pupil "Make-up pending" hold stop that pupil's round charge?

  Card 2 is built only after the 2b answer. Section 2 keeps the r1 design with Relief's notes, marked **not built**.
- **Not included:** master, push, fetch, cloud, paid services, real data, a destructive shared DB reset, the parent/student schedule (Claude's area) and a credit-note screen (card 5's later plan).

## 0. Summary in plain words

| Card | What the Owner chose | What changed (built) |
|---|---|---|
| 1 | Wait for the replacement date. Any admin who can cancel a lesson may also close it. | The "Replacement pending" refusal stays. `close_replacement` now works for any admin. A closed lesson counts 0 in its round. The admin calendar gets a "Replacement" section on a cancelled lesson: link, unlink, close and reopen. |
| 2 | Per-pupil make-up. The pupil may join another class or group. | **Not built.** It waits for card 2b. |
| 3 | Named finance admins confirm each one. Old rows are never billed automatically. | A finance-only decision record. A named finance admin confirms an unlinked make-up as a separate paid class, one meeting at a time. No existing row gets a decision. |
| 4 | The finance admin decides each time. | The same record. For each teacher-added meeting, a finance admin chooses "Charge as a separate class" or "Keep in the round, no extra charge". Until then the meeting stays on hold, as before. |

**ไทย (สรุป)**
- **การ์ด 1 (สร้างแล้ว):** ต้องรอนัดชดเชยก่อน จึงจะเรียกเก็บเงินของรอบได้ แอดมินที่ยกเลิกคาบได้ ก็ปิดคาบนั้นโดยไม่มีนัดชดเชยได้ คาบที่ปิดแล้วไม่นับในรอบ ในปฏิทินของแอดมิน คาบที่ยกเลิกจะมีส่วน "นัดชดเชย" ให้เชื่อม ยกเลิกการเชื่อม ปิด และเปิดอีกครั้ง
- **การ์ด 2 (ยังไม่สร้าง):** รอคำตอบการ์ด 2b ของเจ้าของ
- **การ์ด 3 (สร้างแล้ว):** แอดมินฝ่ายการเงินที่มีชื่อในระบบยืนยันทีละนัดว่าเรียนชดเชยนัดนั้นเป็นคาบเรียนแยกที่เก็บเงิน นัดเก่าจะไม่ถูกเรียกเก็บเงินโดยอัตโนมัติ
- **การ์ด 4 (สร้างแล้ว):** สำหรับนัดที่ครูเพิ่มเอง แอดมินฝ่ายการเงินเลือกทีละนัดว่า "เก็บเงินเป็นคาบเรียนแยก" หรือ "รวมในรอบ ไม่เก็บเพิ่ม" ระหว่างที่ยังไม่ได้เลือก นัดนั้นยังพักการเรียกเก็บไว้เหมือนเดิม

## 1. Card 1 — wait, and any admin may close (built)

### 1.1 What stays
- A round with a **pending** cancelled lesson still refuses a new round charge with "Replacement pending" (`o47_round_pending`, contract section 3.3). That is the "wait for the replacement date" answer. No outstanding-entitlement record is added.

### 1.2 What changed
`close_replacement(original, operation)` is now a real command.

| Step | Rule |
|---|---|
| Who | `has_role('admin')`, the same right `cancel_session` checks. It needs no finance grant, guardian choice or fee switch, because closing is a scheduling fact. |
| Lock order | Admin check, then `lock_room_schedule(org)`, then the admin recheck, then ledger replay (`session_replacement_operations`, action `close`), then the original `for update`. This is the same order as `reopen_replacement`. |
| What can be closed | A **linkable** original (contract invariant 2): cancelled, not `unscheduled`, of a class round, kind neither `makeup` nor `catchup`, and not itself a successor. It must have no successor and must not already be closed. |
| Refusals | "Only a cancelled lesson can be replaced" (a row that cannot be linked); "This lesson already has a replacement. Unlink it first."; "This lesson is already closed"; "Round already charged" (E1). |
| Writes | One row in `session_replacement_closures`, one ledger row, and one audit row `session.replacement_closed` holding IDs only (`session_id`, `operation_id`). |
| Effect | The original counts 0, as it already did because it is cancelled. The round is no longer pending for this lesson. The round price follows the exact-count rule: the N−1 line, or "No price" when no line matches. |
| Undo | `reopen_replacement` is unchanged: it is refused while any current round chain exists, open or void ("Round already charged"). |

`link_replacement` gains one check: a make-up confirmed as a separate paid class cannot be linked ("Confirmed as a separate paid class. Withdraw that first.").

### 1.3 E1 (Relief accepted) — known limit
- **Close is refused while any current round chain exists for that class round, open or void: "Round already charged".** This mirrors reopen (contract D3).
- **Why:** a lesson can be cancelled after some pupils' round charges were raised. Those pupils were priced at N. If close were allowed, the next pupil would be priced at N−1 in the same round.
- **Known limit (dead end):** once a round is charged, a cancelled lesson in it can only be resolved by linking a replacement. If the school never replaces it, the lesson stays pending. The pupils already charged keep their charges, and the pupils not yet charged in that round wait. This is the same fail-closed state as before. Card 5's later credit-note plan is the way out. The calendar says so in words: the close refusal reads "The round is already charged, so its count of lessons cannot change. Nothing was saved."

### 1.4 Admin read (built, card 1 part of section 2.9)
`list_class_replacements(class)` is admin only (`has_role('admin')`). It holds no fee data and returns `{links: [{original_id, successor_id, owed}], closures: [original_id]}` for one class. A lesson is **pending** when it can be linked and is neither linked nor closed; the screen works that out (`replacementModel.replacementState`). The leave list and the "marked present" flag belong to card 2 and are not built.

## 2. Card 2 — per-pupil leave and make-up (NOT BUILT; waits for card 2b)

The r1 design below stays as the plan. Before anything is built, the Owner answers card 2b:
- **2b-1 (was E2):** after a pupil's leave is closed with no make-up, is that pupil's round counted N−1 (one meeting less to pay), or N (an absence is not refunded)?
- **2b-2:** while a pupil's make-up is not booked, is only that pupil's round charge held ("Make-up pending for this pupil")?

Relief's notes, to be applied when card 2 is built:
- **`student_id`:** `pupil_leaves.student_id` refers to `student_profiles` with `on delete restrict`. The pupil purge deletes the leaves first, in the same audited step as the fee deletes. A cascade is not used, so nothing is removed silently.
- **E4:** the host may not be another pupil's private meeting. A `private` or `intro` meeting can host only its own pupil, so it is refused as a host.
- **L6 is split** into L6a, a "Make-up visitors" line in the calendar panel of the host meeting, and L6b, the "Count visitors in Guests" hint in the teaching log. Both wait for card 2.
- **L3** (the pupil tag "Make-up pending") and **L5** (the "Pupil leave and make-up" section) wait for card 2.

The r1 tables, states, commands, host rules, guard additions, fee changes and teacher view (r1 sections 2.1–2.8, in `a89877a0`) are unchanged and are not repeated here.

## 3. Cards 3a and 4c — finance decisions per meeting (built)

### 3.1 Data (new, finance-private)
`fee_private.meeting_decisions`

| Column | Rule |
|---|---|
| `org_id`, `session_id` | Primary key, and a composite foreign key → `sessions` with no cascade, so a decided meeting cannot be deleted. |
| `decision` | `'separate'` (charge as a separate paid class) or `'included'` (in the round at no extra charge) |
| `decided_by`, `decided_at`, `operation_id` | The named finance admin, the time and the operation |

- `fee_private.meeting_decision_operations` is the replay ledger, with action `decide` or `withdraw`.
- **Grants.** Row security is on for both tables. There is no policy and no client grant. Teachers, parents and students never see a decision.
- **Backfill: none.** Every existing make-up and teacher-added meeting starts with no decision. That is the "never billed automatically" answer.

### 3.2 Commands
- `decide_meeting_charge(p_session, p_decision, p_operation)` and `withdraw_meeting_decision(p_session, p_operation)`.
- **Who.** `fee_private.finance_org(false)`: a **named finance admin** with a live grant and the admin role, with fees switched on. These are the same rules as raising a charge.
- **Lock order.** Finance check, then `lock_room_schedule(org)`, then the finance recheck, then ledger replay, then the session `for update`, then the decision row.
- **Audit (IDs only).** The actions are `fee.meeting_confirmed_separate`, `fee.meeting_marked_included` and `fee.meeting_decision_withdrawn`. `detail` holds `session_id` and `operation_id`.

| Meeting | `'separate'` | `'included'` |
|---|---|---|
| Timetabled `makeup` of a class round, scheduled, not linked (card 3a) | Allowed | Refused: "Link it as a replacement in Calendar instead" (r2.7: card 2's per-pupil make-up is no longer named) |
| Teacher-added (`unscheduled`) private, make-up or intro (card 4c) | Allowed | Allowed |
| Teacher-added of another kind (group, weekly, intensive, catch-up) | Refused: "Only a private, make-up or intro meeting can be charged separately" | Allowed |
| Anything else (an ordinary meeting, a linked successor, a cancelled meeting, or a meeting with no class round) | Refused: "No decision is needed for this meeting" | Same |

More refusals:
- A meeting that already has a decision: "Already decided. Withdraw it first." An exact retry replays the first result.
- Withdrawing with no decision recorded: "No decision is recorded for this meeting".
- Withdrawing while the meeting has a current charge of its own, open or void: "Meeting already charged".
- **The guard** (`a1_o47_decision_guard`, a new trigger that runs after `a0_o47_replacement_guard`) refuses a change of school, class, kind or `unscheduled` on a decided meeting. Its message is neutral, **"Locked by a fee record. Ask a finance admin."**, because teachers and admins outside finance hit it too and must not learn the decision.

### 3.3 `raise_fee_charge` session branch (as built)
1. Not found or wrong kind: unchanged.
2. `unscheduled`: with no decision → "Teacher-added meeting on hold" (unchanged); with `'included'` → **"Included in the round at no extra charge"**; with `'separate'` → continue.
3. A linked successor → "Already included in the round" (unchanged).
4. A `makeup` with `'separate'` → continue; otherwise "Separate make-up charge on hold" (unchanged).
5. Price: the existing per-meeting line (`unit = 'meeting'`). The price is never guessed.

`'included'` never changes the round count, because teacher-added meetings never count (Rule 41).

`list_fee_round` also returns `decisions: [{session_id, decision}]` and `linked: [successor_id]` for the round, so the fee screen can show the held meetings without a second read.

## 4. Locks and retries
- Every new or changed command checks the caller first, takes `lock_room_schedule(org)`, checks the caller again, replays from its ledger, then locks the session row `for update`, then writes its own rows. Fee rows are read plainly, as in contract section 5.3.
- `raise_fee_charge` already takes the scheduling lock before it reads links, closures or decisions, so a close, link or decide cannot slip between its check and its insert.
- An exact raise replay still returns before the lock.
- Corrections (revise, void and receipts) are unchanged.

## 5. Screens and the Look-change list

All parts use the existing admin-v2 and calendar styles, the existing tokens and lucide icons, and no new shared components. Each part is listed with what it replaces, so Relief's deck can show an **Old | New** switch per part (Owner rule, 10 November 00:22).

### 5.1 Fixture for the pictures (Relief runs it and removes it, like A2a)
Every value is made up (rule 41g). Use one synthetic course and class, with `demo.teacher.a` as teacher and the A2a synthetic pupil as member.
- **Fee setup (as A2a `ownerSetup`):**
  - fees on;
  - a finance grant for `demo.admin.a`;
  - the pupil's guardian fee choice set to yes;
  - the A2a codes and notice version.
- **Price lines (made up):**
  - round lines for 4 meetings (4,000) and **3 meetings (3,000, the N−1 line)**;
  - a per-meeting line (500);
  - no 5-meeting line.
- **Round 1 (pending and link):**
  - 4 weekly lessons, one of them cancelled → **pending**;
  - one `makeup` in round 1, booked after the cancel → the link candidate.
- **Round 2 (N−1):**
  - 4 weekly lessons, one cancelled;
  - the admin closes it in the shoot → round 2 counts 3, and the round charge uses the **3-meeting line** (check the `price_id`).
- **Round 3 ("No price"):**
  - 6 weekly lessons, one cancelled;
  - closed in the shoot → 5, and there is no 5-meeting line → **"No price"**.
- **Held meetings (round 1):**
  - one more timetabled `makeup`, not linked (card 3a);
  - a teacher-added `private` meeting and a teacher-added `weekly` meeting (`unscheduled`, created by `demo.teacher.a`; card 4c).
- **Type lock:**
  - after "Charge as a separate class" on the held make-up, open it in Calendar and change its type → the fee-lock alert (L9).
- **Removal** (an extension of A2a `clearFees`), in this order:
  1. the fee rows (receipts, charges, choices, prices, codes, notice version, grant, settings);
  2. `fee_private.meeting_decisions` and `fee_private.meeting_decision_operations` for the fixture sessions;
  3. `session_replacement_closures`, `session_replacements` and `session_replacement_operations` for the fixture sessions;
  4. the sessions, members, class and course.

  The decision and closure foreign keys have no cascade, so this order matters. Audit rows stay, as in A2a.

### 5.2 Look-change list (with an Old | New switch)

| # | Part (EN) | ส่วนที่เปลี่ยน (TH) | Old | New | Account and fixture to shoot it |
|---|---|---|---|---|---|
| L1 | Fee screen: "Meetings waiting for a finance decision" box | หน้าค่าเรียน: กล่อง "นัดที่รอฝ่ายการเงินตัดสิน" | Nothing. A held meeting was not listed at all. It showed only as a refusal after "Raise meeting charge". | A box above the pupils lists the round's make-ups and teacher-added meetings. Each row shows the time, the kind, where the meeting came from ("Make-up on the timetable" or "Added by a teacher") and a state chip: "Waiting for a decision", "Separate paid class", "In the round, no extra charge" or "Replaces a cancelled lesson: in the round". An empty round shows "No meeting in this round waits for a decision." | `demo.admin.a` with the finance grant, Fees tab, class and round 1 of the fixture |
| L2 | Fee screen: decision buttons and the confirm inside the row | หน้าค่าเรียน: ปุ่มตัดสินและการยืนยันในแถว | Nothing. | "Charge as a separate class" (both cards), "Keep in the round, no extra charge" (teacher-added only) and "Withdraw decision" (shown in the danger style). Each asks once, inside its own row, then shows "Decision recorded." A charged meeting shows "Charged, so this decision stays." | The same account, round 1: the held make-up, the teacher-added private meeting and the teacher-added weekly meeting |
| L4 | Calendar meeting panel, cancelled lesson: "Replacement" section | แผงรายละเอียดนัด (คาบที่ยกเลิก): ส่วน "นัดชดเชย" | Only the note "No edit tools here: this meeting is cancelled." (`calendarCopy.editLockedCancelled`, `CalendarTab.tsx`). The note stays. | A "Replacement" section under that note. It shows a state ("Waiting for a replacement", "Replaced by …", the owed note, or "Closed without a replacement"). It has a "Replacement meeting" list with "Link replacement", plus "Unlink replacement", "Close without a replacement" (asks first) and "Reopen". With no candidate it says how to book one. | `demo.admin.a`, Calendar: the cancelled lesson in round 1 (pending, then linked) and round 2 (closed) |
| L7 | Fee screen: the round-charge refusal area | หน้าค่าเรียน: ข้อความปฏิเสธเมื่อออกยอดของรอบ | The same alert said "Linking a replacement is not on any screen yet. Choose another round for now." | The same alert now points to the real place: "In Calendar, open the cancelled lesson and use its Replacement section…". There is no layout change, only the words (see 5.3). It is shot so the gate sees where the words appear. | `demo.admin.a` with the grant, round 1 while it is pending → "Raise round charge" |
| L8 | Teacher calendar panel, cancelled lesson | แผงรายละเอียดนัดของครู (คาบที่ยกเลิก) | The cancelled meeting panel with no admin tools | **Unchanged on purpose.** The teacher gets no "Replacement" section and no fee or decision data. The picture proves this. | `demo.teacher.a`, Calendar: the same cancelled lesson in round 1 |
| L9 | Calendar type panel: the fee-lock alert | แผงเปลี่ยนประเภทคาบ: ข้อความล็อกโดยบันทึกค่าเรียน | The general save error | "This meeting is locked by a fee record, so its type cannot change. Ask a finance admin. Nothing was saved." The panel stays open and focus moves to the alert (r2.5 fix). | `demo.admin.a`, Calendar: the make-up confirmed as separate → Change type → Save |
| L10 | Fee screen: the "Charge for" list in Raise | หน้าค่าเรียน: รายการ "เรียกเก็บสำหรับ" | Private and intro meetings only. Make-up and teacher-added meetings were never listed. | The list also offers a make-up or teacher-added meeting **once it is confirmed separate**. A linked replacement or an "included" meeting is never offered. The help text changes (see 5.3). | The same account, round 1, before and after "Charge as a separate class" |
| L11 | Room board: the row label beside a branch name (r2.5 live fix; r2.7 narrowed) | กระดานห้อง: ชื่อแถวข้างชื่อสาขา | r2.6: the rule hit the first row of every branch; "Unassigned branch" broke mid-word; a long one-word teacher name ran out of the 112px gutter | r2.7: only a row that carries both a branch name and a plain label ("Room not assigned") stacks the branch above the label (`data-stacked`). Room rows keep their r2.5 look. Both words wrap by word, and a long teacher name breaks inside the 112px gutter | `demo.admin.a`, Calendar, Rooms view, a branch with an unassigned meeting, at tablet width; Teachers view with a long teacher name |
| L1b (r2.7) | Fee screen: the held box when nothing waits | หน้าค่าเรียน: กล่องนัดที่รอตัดสินเมื่อไม่มีนัดรอ | r2.6: no box at all (the empty state never showed) | The box stays, with its title and "No meeting in this round waits for a decision." / "รอบนี้ไม่มีนัดที่รอการตัดสิน" | `demo.admin.a` with the grant, Fees tab, round 2 of the fixture |
| L4a (r2.7) | Calendar meeting panel: the "No edit tools here" note on a cancelled or closed lesson | แผงรายละเอียดนัด: ข้อความ "ไม่มีเครื่องมือแก้ไข" บนคาบที่ยกเลิกหรือปิดแล้ว | r2.6: the note never showed on a cancelled lesson (it waited for a report that is never read for cancelled meetings) | "No edit tools here: this meeting is cancelled." / "ไม่มีเครื่องมือแก้ไข: คาบนี้ถูกยกเลิกแล้ว" above the Replacement section; the report and started notes are unchanged | `demo.admin.a`, Calendar: the cancelled lessons of rounds 1 and 2 |
| L4b (r2.7) | Calendar meeting panel: the success line of Link, Unlink, Close and Reopen | แผงรายละเอียดนัด: ข้อความสำเร็จของเชื่อม เลิกเชื่อม ปิด และเปิดใหม่ | r2.6: the success text went to the page message behind the open dialog | A green-bordered line inside the Replacement section says the same success text (a status line, so screen readers hear it). A new attempt clears it. The page message is unchanged | `demo.admin.a`, Calendar: round 2's closed lesson → Reopen |

Removed from r1's list (card 2, not built): L3, L5, L6a and L6b.

### 5.3 Text only, no switch (Old → New, EN and TH)

| Key (file:line) | Old | New |
|---|---|---|
| `errors.replacementPending` (`fees.i18n.ts` EN 81 / TH 171) | EN: "…so the round cannot be charged yet. Linking a replacement is not on any screen yet. Choose another round for now. Nothing was charged." · TH: "…ตอนนี้ยังไม่มีหน้าจอสำหรับเชื่อมนัดเรียนชดเชย โปรดเลือกรอบอื่นไปก่อน ยังไม่มีการเรียกเก็บเงิน" | EN: "…so the round cannot be charged yet. In Calendar, open the cancelled lesson and use its Replacement section to link a replacement or close it without one. Nothing was charged." · TH: "…ในปฏิทิน ให้เปิดนัดที่ยกเลิกแล้วใช้ส่วน "นัดชดเชย" เพื่อเชื่อมนัดชดเชย หรือปิดโดยไม่มีนัดชดเชย ยังไม่มีการเรียกเก็บเงิน" |
| `errors.teacherAddedHold` (EN 83 / TH 173) | EN: "A meeting a teacher added is on hold until the school decides how it is paid for. Choose another meeting or the round. Nothing was charged." · TH: "นัดที่ครูเพิ่มเองยังพักการเรียกเก็บไว้ จนกว่าโรงเรียนจะตัดสินว่าจะคิดค่าเรียนอย่างไร…" | EN: "A meeting a teacher added waits for a finance decision. Decide it under "Meetings waiting for a finance decision" above, then try again. Nothing was charged." · TH: "นัดที่ครูเพิ่มเองรอฝ่ายการเงินตัดสิน โปรดตัดสินในส่วน "นัดที่รอฝ่ายการเงินตัดสิน" ด้านบนแล้วลองอีกครั้ง ยังไม่มีการเรียกเก็บเงิน" |
| `errors.makeupHold` (EN 84 / TH 174) | EN: "Separate make-up charge on hold. This meeting is now a make-up, and a make-up is not charged on its own. It counts in the round charge once it is linked…" · TH: "พักการเรียกเก็บค่าเรียนชดเชยแยก นัดนี้เปลี่ยนเป็นเรียนชดเชยแล้ว…" | EN: "Separate make-up charge on hold. This make-up waits for a finance decision. Decide it under "Meetings waiting for a finance decision" above, or link it as a replacement in Calendar. Nothing was charged." · TH: "พักการเรียกเก็บค่าเรียนชดเชยแยก เรียนชดเชยนี้รอฝ่ายการเงินตัดสิน โปรดตัดสินในส่วน "นัดที่รอฝ่ายการเงินตัดสิน" ด้านบน หรือเชื่อมเป็นนัดชดเชยในปฏิทิน ยังไม่มีการเรียกเก็บเงิน" |
| `meetingHelp` (EN 21 / TH 113) | EN: "Choose a round or one private/intro meeting. Meetings without a round and make-up lessons are not available here." · TH: "เลือกรอบหรือเลือกนัดเรียนเดี่ยว/ทดลองเรียนหนึ่งครั้ง หน้านี้ยังไม่รองรับนัดที่ไม่มีรอบและเรียนชดเชย" | EN: "Choose a round or one meeting: a private or intro meeting, or a meeting a finance admin confirmed as a separate paid class. Meetings without a round are not available here." · TH: "เลือกรอบหรือนัดหนึ่งครั้ง: นัดเรียนเดี่ยว/ทดลองเรียน หรือนัดที่แอดมินฝ่ายการเงินยืนยันเป็นคาบเรียนแยกแล้ว หน้านี้ยังไม่รองรับนัดที่ไม่มีรอบ" |
| `noMeetings` (EN 22 / TH 114) | EN: "No uncharged private or intro meetings are available in this round." | EN: "No uncharged meeting is available in this round." · TH: "ไม่มีนัดที่ยังไม่ได้ออกยอดเรียกเก็บในรอบนี้" |
| `changeReasonHelp` (`session-edit.en.ts:2`, `.th.ts:3`; r2.5 minor) | EN: "Shown in meeting history. Up to 500 characters." · TH: "แสดงในประวัติคาบเรียน ไม่เกิน 500 ตัวอักษร" | EN: "Shown in meeting history." · TH: "แสดงในประวัติคาบเรียน" (the field's own limit already stops the typing) |

| r2.7: `errors.invalidDecision`, `noDecisionNeeded`, `separateKinds`, `alreadyDecided`, `noDecision`, `meetingCharged` (`fees.i18n.ts` EN 86-92 / TH) | The same sentences without an ending | Each now ends with " Nothing was charged." / " ยังไม่มีการเรียกเก็บเงิน" (addendum 5.3 promise; unit-tested for all 12 O47 fee refusals) |
| r2.7: `errors.linkInstead` | EN: "…link it as the replacement of a cancelled lesson, or book a pupil's make-up instead." · TH: "…ให้เชื่อมเป็นนัดชดเชยของนัดที่ยกเลิก หรือจองเรียนชดเชยรายคนแทน" | EN: "A make-up on the timetable cannot be kept in the round from here. In Calendar, link it as the replacement of a cancelled lesson. Nothing was charged." · TH: "เรียนชดเชยในตารางรวมในรอบจากหน้านี้ไม่ได้ ในปฏิทิน ให้เชื่อมเป็นนัดชดเชยของนัดที่ยกเลิก ยังไม่มีการเรียกเก็บเงิน" (card 2 is not built) |

New keys (no old text): the held* and decide* keys in `fees.i18n.ts`, the new `errors` keys (`includedNoCharge`, `invalidDecision`, `noDecisionNeeded`, `separateKinds`, `linkInstead`, `alreadyDecided`, `noDecision`, `meetingCharged`), `typeFeeLocked` in `calendar.en.ts`/`calendar.th.ts`, and `replacement.i18n.ts`. Every replacement error ends with "Nothing was saved." / "ระบบยังไม่ได้บันทึก", and every fee refusal ends with "Nothing was charged." / "ยังไม่มีการเรียกเก็บเงิน" (unit-tested).

The Thai keeps the screen's own words: นัด (meeting), เรียนชดเชย (make-up), เรียกเก็บ (charge), เชื่อม (link) and ทดลองเรียน (intro). The English says "intro", never "trial".

### 5.4 Logic only, no switch
- `close_replacement` now works, with E1.
- The decision checks in `raise_fee_charge`, and the decision guard.
- `link_replacement` refuses a make-up confirmed as separate.
- `list_fee_round` returns decisions and linked IDs, and `list_class_replacements` is new.
- `useOps` reads `sessions.cancelled_at`, already granted to signed-in users, so the link list offers only meetings booked after the cancel.
- `feeErrorKey` and `replacementErrorKey` map only their own keys, so a message such as "toString" falls back to the general text.
- The mobile room-board agenda button carries `data-session` (r2.5, for the gate spec). The type panel stays open after a refusal (r2.5, shown in L9).
- r2.7: every confirmed decide or withdraw sends a fresh operation UUID, so a retry after a lost answer is a new request, never a silent replay that says "Decision recorded"; the server's per-meeting lock and state checks stop a double record.
- r2.7: the server message for a timetabled make-up marked "included" is now "Link it as a replacement in Calendar instead" (migration 20261110010000 edited in place, not yet merged; Relief needs a db reset). `feeModel` maps the new text to `linkInstead`.
- r2.7: `editLockedReason` in `calendarModel.ts` decides the note: a cancelled meeting never waits for its report.

## 6. Engineering decisions (Relief's verdict at 00:53)

| # | Decision | Status |
|---|---|---|
| E1 | Closing a whole lesson is refused while the round has any current chain, open or void (1.3) | ACCEPT; posted as a known limit |
| E2 | A pupil's closed leave sets their own count to N−1 | **Moved to the Owner as card 2b** (billing policy) |
| E3 | Closing or reopening a pupil leave is refused while that pupil has a current round chain | ACCEPT (card 2, not built) |
| E4 | Host rules; also bar another pupil's private meeting as a host | ACCEPT with the addition (card 2, not built) |
| E5 | Visitor attendance V1: the guests count plus a visitor line | ACCEPT (card 2, not built) |
| E6 | Decisions are finance-private, need fees on and are never backfilled; `'included'` only for teacher-added meetings | ACCEPT (built) |
| E7 | A leave on a lesson later cancelled for everyone is superseded | ACCEPT (card 2, not built) |
| E8 | The pupil and parent schedules do not show the visit in this slice (Claude's area) | ACCEPT (card 2, not built) |

## 7. Tests (GPT wrote them; Relief runs the pgTAP, e2e and deck)

- **New pgTAP:** `o47_cards.test.sql` with `plan(101)` (r2.7; was 94). It covers:
  - **Card 1:**
    - close works for an admin with fees off, and is refused for a teacher or another school;
    - it is refused on a row that cannot be linked, on a linked original, on a closed original, and when the round is charged (open and void);
    - replay and conflict;
    - a closed round prices at the N−1 line by `price_id`, or "No price";
    - reopen after close, and link after reopen;
    - one IDs-only audit row each.
  - **Cards 3a and 4c:**
    - decide is refused for a non-finance admin, a revoked grant and fees off;
    - `'separate'` lets a make-up and a teacher-added private meeting be charged at the meeting line;
    - `'included'` refuses with the new message;
    - `'included'` on a make-up is refused, and `'separate'` on a teacher-added weekly meeting is refused;
    - "No decision is needed" for an ordinary, linked, cancelled or round-less meeting;
    - "Already decided", "No decision is recorded", and withdraw refused once charged (open and void);
    - linking a `'separate'` make-up is refused;
    - the guard refuses a change of type, `unscheduled` or class while decided, with the neutral message;
    - replay and conflict for decide and withdraw;
    - no decision exists for any existing row after the migration;
    - no client access to either `fee_private` table;
    - IDs-only audit rows.
- **Existing pgTAP changed:** `o47_replacements.test.sql:317`. The old assertion "close is refused: 'Closing without a replacement is not available yet' (closing waits for the Owner)" becomes "a linked lesson cannot be closed: 'This lesson already has a replacement. Unlink it first.'". The card 1 cases live in `o47_cards.test.sql`. The plan count is unchanged.
- **Units (GPT ran them):**
  - `feeModel.test.ts`: new refusal keys, "toString" and "constructor", the separate-only offer, and held-meeting actions;
  - `AdminFees.test.ts`: the held box, asking inside the row in EN and TH, the decide and withdraw RPC arguments, refusal wording, and the RaiseForm target list;
  - `calendarModel.test.ts`: the fee-lock alert, EN and TH, and the fallback;
  - new `replacementModel.test.ts`: eligibility, candidates, states, read tolerance, error keys and endings;
  - new `ReplacementPanel.test.ts`: loading, pending in EN and TH, none, linked, owed, closed, and a cancelled successor.

  Result (r2.7): 163 files and 1920 tests pass. `pnpm typecheck` passes, and the web build passes, including the postbuild check.
- **Relief's deck:** L1, L2, L4 and L7–L11 with an Old | New switch where the look changed, in EN and TH at PC, tablet and phone sizes, using the fixture in 5.1.

## 8. Accounts for the gate (local synthetic only)

| Role | Login choice | Username or email | Password | What to inspect |
|---|---|---|---|---|
| Student | Student, then Sign in now | demo.qa.all | LocalDemo!2026 | Learning is unchanged. No fee, replacement or decision data. |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | LocalDemo!2026 | The child's schedule is unchanged. No fee or decision data. |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | LocalDemo!2026 | L8: a cancelled lesson has no Replacement section. No fee data. |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | LocalDemo!2026 | L4, L9 and L11 in Calendar. With the fixture's finance grant: L1, L2, L7 and L10 on the Fees tab. |

- **URL:** `http://127.0.0.1:5178/login` (Relief's gate server).
- `demo.teacher.new@example.test` is not seeded.
- **Not verified by GPT:** the live screens, pgTAP and e2e. Relief runs them.

## 9. r2 fix list (Relief 00:53)

| Item | Where in r2 |
|---|---|
| M1: E2 and the per-pupil hold go to card 2b | Header, section 2, E2 in section 6 |
| M2: changed strings as text-only rows | 5.3 (`replacementPending`, `teacherAddedHold`, `makeupHold` and `meetingHelp`, plus `noMeetings` and `changeReasonHelp`) |
| M3: account and fixture per Look row; L6 split; round-refusal area; teacher calendar panel; L4's real old component and copy | 5.1, 5.2 (L7, L8), section 2 (L6a and L6b) |
| Lock order: admin, lock_room_schedule, recheck, ledger | 1.2, 3.2, section 4 |
| Neutral refusal for admins outside finance | 3.2 (guard), L9 |
| `student_id` cascade or restrict | Section 2 (restrict, card 2) |
| Name the new migration; 20261109220000 untouched | Header |
| EN "intro", not "trial" | 3.2 table, 5.3 |
| TH ยังไม่มีการเรียกเก็บเงิน, ลบรายการลา, เชื่อม | 5.3. ลบรายการลา is for card 2's "withdraw leave" and is used when card 2 is built. |
| E1 known limit; E4 also bars another pupil's private meeting | 1.3; section 2 |
## 10. r2.7 fix list (Relief 02:32, on 00136777)

| # | Relief's minor | r2.7 fix | Shown as |
|---|---|---|---|
| 1 | `AdminFees.tsx:97` returns null, so the held box's empty state never shows | The box always renders; with nothing held it says `heldNone` | L1b (Old/New) |
| 2 | `:112` keeps a stale operation UUID after a lost answer, so a retry replays and still says "Decision recorded" | A fresh UUID per confirmed attempt (unit: two attempts send two different `p_operation`) | 5.4 (logic) |
| 3 | The L4 note never shows on a cancelled or closed lesson | `editLockedReason`: a cancelled meeting is "cancelled" at once, without waiting for a report | L4a (Old/New) |
| 4 | Replacement success text sits behind the modal | A status line inside the Replacement section repeats it; a new attempt clears it | L4b (Old/New) |
| 5 | 7 new refusals lack "Nothing was charged." | Added in EN and TH; one unit checks all 12 O47 fee refusals | 5.3 (text) |
| 6 | `linkInstead` names the unbuilt card 2 make-up | Dropped in EN, TH and the server message | 5.3, 3.2 row, 5.4 |
| 7 | The L11 rule hits the first row of every branch | Only a row with both a branch name and a plain label stacks (`data-stacked`) | L11 (Old/New) |
| 8 | "Unassigned branch" breaks mid-word | The branch name and label wrap by word (`overflow-wrap: break-word`) | L11 |
| 9 | A long one-word teacher name overflows the 112px gutter | The label is `flex: 1 1 0; min-width: 0; max-width: 100%`, so it breaks inside the gutter | L11 |
| 10 | pgTAP t37 reads `fee_private.charges` as the user, so t38 is vacuous | The chain ID is read as postgres into a setting, then voided as the admin | 7 |
| 11 | Missing pgTAP: void-withdraw, withdraw operation conflict, link after reopen, round-less decide | Added: closed lesson refuses link; link after reopen; round-less make-up "No decision is needed" (both choices); a voided meeting charge keeps its decision; a withdraw operation reused on another meeting is a conflict. `plan(101)` | 7 |
| 12 | Addendum | This section, the 3.2 row, 5.2-5.4 and section 7 | — |

Relief: the migration message changed in place, so `pnpm db:reset` before pgTAP.

# A2b addendum — Owner cards 1, 2, 3a and 4

**10 November 2026 · GPT Builder · docs only, not built**

- **Baseline:** `5fe40431` on `gpt/sleep1109-a2b-o47` (A2b r2.5). This addendum adds to `2026-11-09-a2b-o47-contract.md` (called "the contract" below). Where they differ, this addendum wins for cards 1, 2, 3 and 4.
- **Source of the answers:** the Owner's card answers, relayed by Relief at 00:14 as OWNER APPROVAL 1/3 (TEAM_CHAT):
  - Card 1: "1a Wait for the replacement date; any admin who can cancel a lesson may also close it".
  - Card 2: "2c Per-pupil makeup; may join another class or group".
  - Card 3: "3a Named finance admins confirm each one; old rows are never billed automatically".
  - Card 4: "4c (c) Finance admin decides each time".
- **Build rule:** the build waits for Relief's A2b r2.5 live verdict. Any fixes from that verdict go first. Then the build is **one gated commit** on `gpt/sleep1109-a2b-o47`, gated by Relief, and merged only into Sleep1109.
- **Not included:** master, push, fetch, cloud, paid services, real data, a destructive shared DB reset, the parent/student schedule (Claude's area) and a credit-note screen (card 5's later plan).

## 0. Summary in plain words

| Card | What the Owner chose | What changes |
|---|---|---|
| 1 | Wait for the replacement date. Any admin who can cancel a lesson may also close it. | The "Replacement pending" refusal stays as built. `close_replacement` now works for any admin, with the same locks, retry and audit rules as link. A closed lesson counts 0 in its round. |
| 2 | Per-pupil make-up. The pupil may join another class or group. | New per-pupil leave record. An admin records one pupil's leave from one lesson, then books a host meeting: another class's meeting, or a make-up meeting in the pupil's own class. Only that pupil's round charge waits while their make-up is not booked. |
| 3 | Named finance admins confirm each one. Old rows are never billed automatically. | New finance-only decision record. A named finance admin can confirm an unlinked make-up as a separate paid class, one meeting at a time. No existing row gets a decision automatically. |
| 4 | The finance admin decides each time. | The same decision record. For each teacher-added meeting, a finance admin chooses "charge separately" or "included in the round at no extra charge". Until then, it stays on hold, as today. |

**ไทย (สรุป)**
- **การ์ด 1:** รอให้นัดสอนชดเชยก่อนจึงออกยอดรอบได้ ผู้ดูแลที่ยกเลิกคาบได้ ก็ปิดรายการโดยไม่สอนชดเชยได้ คาบที่ปิดไม่นับเป็นครั้งเรียนในรอบ
- **การ์ด 2:** การลาและเรียนชดเชยเป็นรายคน นักเรียนไปเรียนกับห้องหรือกลุ่มอื่นได้ ระหว่างที่ยังไม่ได้นัดชดเชย ระบบจะรอออกยอดรอบของนักเรียนคนนั้นคนเดียว
- **การ์ด 3:** ผู้ดูแลการเงินที่มีชื่อในระบบยืนยันทีละนัดว่านัดชดเชยนั้นเป็นคาบเรียนแยกที่ต้องชำระเงิน นัดเก่าจะไม่ถูกเรียกเก็บเงินโดยอัตโนมัติ
- **การ์ด 4:** สำหรับนัดที่ครูเพิ่มเอง ผู้ดูแลการเงินเลือกทีละนัดว่า "เก็บค่าเรียนแยก" หรือ "รวมในรอบ ไม่คิดเพิ่ม" ระหว่างที่ยังไม่ได้เลือก นัดนั้นยังพักการเรียกเก็บไว้เหมือนเดิม

## 1. Card 1 — wait, and any admin may close

### 1.1 What stays
- A round with a **pending** cancelled lesson still refuses a new round charge with "Replacement pending" (`o47_round_pending`, contract section 3.3). That is the "wait for the replacement date" answer. No outstanding-entitlement record is added.

### 1.2 What changes
`close_replacement(original, operation)` is no longer always refused. It becomes a real command:

| Step | Rule |
|---|---|
| Who | `has_role('admin')`, the same right `cancel_session` checks. No finance grant, guardian choice or fee switch needed. Closing is a scheduling fact. |
| Lock and replay | Admin check, then the replay ledger (`session_replacement_operations`, action `close`), then `lock_room_schedule(org)`, then the original `for update`. This is the same order as `link_replacement`. |
| What can be closed | A **linkable** original (contract invariant 2): cancelled, not `unscheduled`, kind neither `makeup` nor `catchup`, and not itself a successor. It must have no active successor and must not already be closed. |
| Refusals (new wording in bold) | "Only a cancelled lesson can be replaced" (same as link, for a non-linkable row); "This lesson already has a replacement. Unlink it first."; **"This lesson is already closed"**; **"Round already charged"** (E1 below). |
| Writes | One row in `session_replacement_closures` (school, original, admin, time, operation). One ledger row. One audit row `session.replacement_closed`, IDs only (`session_id`, `operation_id`). |
| Effect | The original counts 0 (it already does, because it is cancelled). The round is no longer pending for this lesson. The round price follows the exact-count rule: N−1 meetings, or "No price" when no line matches. |
| Undo | `reopen_replacement` stays as built: refused while any current round chain exists, open or void ("Round already charged"). |

### 1.3 Engineering decision E1 (for Relief to accept or send back)
- **Close is refused while any current round chain exists for that class round, open or void: "Round already charged".** This is the mirror of reopen (contract D3).
- **Why.** A lesson can be cancelled after some pupils' round charges were raised. Those pupils were priced at N. If close were allowed then, the next pupil would be priced at N−1 in the same round, the M5 problem again.
- **Cost.** After a round is charged, a cancelled lesson can only be resolved by linking a replacement. If the school will never replace it, it stays pending. Pupils already charged keep their charges. Pupils not yet charged in that round wait. That is the same fail-closed state as today. A credit for already-charged pupils belongs to card 5's later credit-note plan.
- **Alternative (not proposed).** Allow close after a charge and mark the round "owed" for charged pupils, like card 5. That needs the credit-note plan first.

## 2. Card 2 — per-pupil leave and make-up

### 2.1 Meaning
- One pupil misses one lesson that still runs for the rest of the class.
- The pupil keeps that lesson in their round. They get one make-up visit: a seat in a **host meeting**.
- The host may be another class's or group's meeting, or a make-up meeting in the pupil's own class.
- Nothing is cancelled for the other pupils, and nobody else's count changes.

### 2.2 Data (new, public schema, commands only)

`public.pupil_leaves`

| Column | Rule |
|---|---|
| `id` | uuid primary key |
| `org_id` | school |
| `student_id` | the pupil; foreign key to `student_profiles`, like `attendance` |
| `original_id` | the missed lesson; composite foreign key `(org_id, original_id)` → `sessions`, no cascade |
| `host_id` | nullable; the booked host meeting; composite foreign key → `sessions`, no cascade |
| `recorded_by`, `recorded_at` | admin and time |
| `booked_by`, `booked_at` | set with `host_id` |
| `closed_by`, `closed_at` | set when closed without a make-up |
| unique | `(org_id, student_id, original_id)`: one leave per pupil per lesson |
| check | `host_id <> original_id`; not both `host_id` and `closed_at` set |

`public.pupil_leave_operations`: the replay ledger, the same shape as `session_replacement_operations`. Its action is one of `record`, `withdraw`, `book`, `unbook`, `close`, `reopen`.

- **Row security** is on for both tables, with no policy and no client grant. Only the commands and reads below touch them.
- **Lifecycle.** `purge_roster_pupil` gains the pupil's `pupil_leaves` delete, next to the fee deletes (same audited step). Session deletes stay refused by the foreign keys, as the contract's tables already do.

### 2.3 States (derived, except closed)

| State | When | Counts for this pupil's round | This pupil's new round charge |
|---|---|---:|---|
| **Pending** | No live host and not closed. A host that was later cancelled counts as no host. | 1 (the lesson is still owed) | **Refused:** "Make-up pending for this pupil" (`55000`) |
| **Booked** | `host_id` is set and the host is scheduled | 1 | Allowed (other rules permitting) |
| **Closed** | `closed_at` set, no make-up will happen | 0 → the pupil's count is N−1 (E2) | Allowed; exact-count price, or "No price" |
| **Superseded** | The original was later cancelled for the whole class | Ignored; the whole-lesson path (card 1) governs | Not blocked by this leave |

Pupil count = the round's count from `priced()` − the pupil's **closed** leaves whose original still counts (scheduled, timetabled, not make-up or catch-up).

### 2.4 Commands (all admin-only, `has_role('admin')`, fees on or off)
Each command follows the contract's pattern: admin check, ledger replay (an exact retry returns `repeat: true`; any other reuse is `40001`), `lock_room_schedule(org)`, then the session rows `for update` in session-ID order, then one ledger row and one IDs-only audit row.

| Command | Rules | Audit action |
|---|---|---|
| `record_pupil_leave(student, original, operation)` | The original is scheduled, timetabled, kind neither `makeup` nor `catchup`, and has a round. The pupil is a member of its class (`joined_at <= ends_at`). There is no leave for this pupil and lesson yet. The pupil is not marked present in a saved log of that lesson ("Marked present in this lesson"). | `session.pupil_leave_recorded` |
| `withdraw_pupil_leave(leave, operation)` | Removes a leave recorded in error. Refused when the leave is closed ("Reopen it first"). | `session.pupil_leave_withdrawn` |
| `book_pupil_makeup(leave, host, operation)` | See the host rules (2.5). Replaces an earlier host. Refused when the leave is closed. | `session.pupil_makeup_booked` |
| `unbook_pupil_makeup(leave, operation)` | Clears the host; the leave is pending again. | `session.pupil_makeup_unbooked` |
| `close_pupil_leave(leave, operation)` | No make-up will happen. Refused while booked ("Unbook the make-up first"). Refused while the pupil has a current round chain for that class round, open or void ("Round already charged"; E3). | `session.pupil_leave_closed` |
| `reopen_pupil_leave(leave, operation)` | Back to pending. Refused while the pupil has a current round chain for that round ("Round already charged"; E3). | `session.pupil_leave_reopened` |

Audit `detail` holds only IDs: `leave_id`, `student_id`, `session_id` (the original), `host_id` (book and unbook) and `operation_id`. It holds no dates, names, reasons or amounts. `entity_id` is the original session ID.

### 2.5 Host rules (E4)
- The host is in the same school, `scheduled`, timetabled (not `unscheduled`), not a `catchup`, and not the original.
- **Another class:** allowed when the pupil is **not** a member of that class. That is the "may join another class or group" answer.
- **The pupil's own class:** the host must be a `makeup` meeting that is not linked as a replacement and has no finance decision (section 3).
- One host may carry several visitors. A leave has at most one host.
- The host may be before or after the missed lesson. There is no room-capacity check, because the visitor is one seat. Room and teacher conflict rules are unchanged, because no session row changes.
- No fee switch, guardian choice or finance grant is needed to book.

### 2.6 Guard additions (`a0_o47_replacement_guard`)
- **An original with a leave** (any state but superseded) cannot move to another class, round or `unscheduled` state. It also cannot be retyped across the make-up/catch-up line. Message: "A pupil has leave for this lesson. Withdraw it first." Cancelling it is allowed: the leave becomes superseded.
- **A host with a booked visitor** cannot move to `unscheduled` or become a `catchup`. An own-class host cannot leave `makeup`. Message: "A pupil's make-up is booked in this meeting. Unbook it first." Moving its time, or cancelling it, is allowed. A cancelled host makes the leave pending again; that is derived, with no extra write.

### 2.7 Fees
- `fee_private.priced` gains a final `p_student uuid default null`. It is dropped and re-created with the same body, grants (none) and comment, plus the closed-leave subtraction. `raise_fee_charge` passes `p_student`. `revise_fee_charge` keeps its price line, so it needs no change.
- In `raise_fee_charge`'s round branch, after "Replacement pending": a pending leave for this pupil in this class round is refused with "Make-up pending for this pupil".
- In the session branch, a make-up meeting that hosts this pupil's visit is refused with "Already included in the round". A visitor from another class cannot be charged on the host at all, because the existing class-member check refuses them ("Not found").
- Teacher pay is unchanged (Rule 41). The host teacher's log and pay work as today.

### 2.8 Teacher view and attendance (E5)
- **New read** `list_session_visitors(session)`. It is open to the host meeting's teacher (or a teaching assistant of that class) and to admins. It returns `student_id` and `display_name` only, with no class, fee or leave data.
- **Attendance, first slice (V1).** The teacher sees a "Make-up visitors" line on the host meeting and counts the visitor in the existing **guests** number. There is no per-pupil attendance row for a visitor from another class: `save_teaching_log` only accepts class members (`20260930020000_ops_settings_switches.sql:85–86`), and this slice does not change it. A booked leave stays "booked" whether or not the pupil came.
- **Later (V2, not in this slice).** Let `save_teaching_log` accept booked visitors as named attendance rows. That touches the teacher log, parent report feedback (its roster rule) and Claude's family report, so it needs its own plan.
- **Gap to note.** A teacher may mark a pupil present in a lesson **after** the admin recorded their leave. This slice does not block that (it would change `save_teaching_log`). The admin read shows it, and the admin can withdraw the leave.

### 2.9 Admin read
New `list_class_replacements(class)`, admin only (`has_role('admin')`), no fee data. It returns, per round:
- the links (original, successor, owed);
- the closures;
- the pending originals;
- the leaves: id, `student_id`, `display_name`, original, host, state, and a "marked present" flag.

This feeds the calendar sections in section 5.

## 3. Cards 3a and 4c — finance decisions per meeting

### 3.1 Data (new, finance-private)

`fee_private.meeting_decisions`

| Column | Rule |
|---|---|
| `org_id`, `session_id` | primary key; composite foreign key → `sessions`, no cascade |
| `decision` | `'separate'` (charge as a separate paid class) or `'included'` (in the round at no extra charge) |
| `decided_by`, `decided_at`, `operation_id` | named finance admin, time, operation |

`fee_private.meeting_decision_operations`: the replay ledger, with action `decide` or `withdraw`.

- **Grants.** Row security is on, with no client grant. Teachers, parents and students never see a decision.
- **Backfill.** **None.** Every existing make-up and teacher-added meeting starts with no decision. That is the "never billed automatically" answer.
- **Lifecycle.** Session deletes stay refused by the foreign key. The pupil purge is not affected, because a decision is per meeting, not per pupil.

### 3.2 Commands
- `decide_meeting_charge(session, decision, operation)` and `withdraw_meeting_decision(session, operation)`.
- **Who.** `fee_private.finance_org(false)`: a **named finance admin** with a live grant, the admin role, and fees switched on. These are the same rules as raising a charge.
- **Order.** Finance check, then ledger replay, then `lock_room_schedule(org)`, then the session `for update`, then the decision row.
- **Audit**, IDs only: `fee.meeting_confirmed_separate`, `fee.meeting_marked_included`, `fee.meeting_decision_withdrawn`. `detail` holds `session_id` and `operation_id`.

| Meeting | `'separate'` | `'included'` |
|---|---|---|
| Timetabled `makeup`, not linked, not hosting a visit (card 3a) | Allowed | Refused: "Link it as a replacement or book a pupil's make-up instead" |
| Teacher-added (`unscheduled`) private, make-up or intro (card 4c) | Allowed | Allowed |
| Teacher-added of another kind (group, weekly, intensive) | Refused: "Only a private, make-up or trial meeting can be charged separately" | Allowed |
| Anything else (ordinary, linked, hosting, cancelled, catch-up) | Refused: "No decision is needed for this meeting" | Same |

More refusals:
- An existing decision: "Already decided. Withdraw it first." An exact retry replays.
- `withdraw_meeting_decision` is refused while the meeting has a current charge of its own, open or void: "Meeting already charged".
- `link_replacement` and `book_pupil_makeup` refuse a meeting with a `'separate'` decision: "Confirmed as a separate paid class. Withdraw that first."
- The guard refuses a retype or an `unscheduled` change while a decision exists: "A finance decision is recorded for this meeting".

### 3.3 `raise_fee_charge` session branch (new order)
1. Not found or wrong kind: unchanged.
2. `unscheduled`: no decision → "Teacher-added meeting on hold" (unchanged); `'included'` → **"Included in the round at no extra charge"**; `'separate'` → continue.
3. Linked successor → "Already included in the round" (unchanged).
4. A make-up hosting this pupil's visit → "Already included in the round".
5. `makeup` with `'separate'` → continue; otherwise "Separate make-up charge on hold" (unchanged).
6. Price: the existing per-meeting line (`unit = 'meeting'`), never guessed.

`'included'` never changes the round count, because teacher-added meetings never count (Rule 41).

## 4. Locks and retries (unchanged order)
- Every new command takes `lock_room_schedule(org)` first, then session rows `for update` in ID order, then its own rows. Fee rows are read plainly, as in contract section 5.3.
- `raise_fee_charge` already takes the scheduling lock before it reads links, closures, leaves or decisions, so a book, close or decide cannot slip between its check and its insert.
- An exact raise replay still returns before the lock.
- Corrections (`revise`, void, receipts) are unchanged.

## 5. Screens and the Look change list

These are the planned screens. They are drawn in the existing admin-v2 and calendar style, with existing tokens and lucide icons and no new shared components. Each one is listed with what it replaces, so Relief's deck can show an **Old | New** switch per part (Owner rule, 10 November 00:22).

### 5.1 Look change list

| # | Part (EN) | ส่วนที่เปลี่ยน (TH) | Replaces | Who sees it |
|---|---|---|---|---|
| L1 | Fee screen: meeting list with state tags | หน้าค่าเรียน: รายการนัดพร้อมป้ายสถานะ | The list that shows **private and intro meetings only** (`feeModel.ts:37`). New: it also lists make-ups and teacher-added meetings, each tagged "On hold", "Included in the round", "Confirmed separate" or "Hosts a pupil's make-up". | Named finance admins |
| L2 | Fee screen: "Decide" control per held meeting | หน้าค่าเรียน: ปุ่ม "ตัดสินใจ" ของนัดที่พักไว้ | Nothing today: a held meeting only gets the refusal message after "Raise". New: "Confirm as a separate paid class" (both cards) and "Included in the round, no extra charge" (card 4 only), each with an armed confirm and "Withdraw decision". | Named finance admins |
| L3 | Fee screen: pupil tag "Make-up pending" | หน้าค่าเรียน: ป้ายนักเรียน "รอนัดเรียนชดเชย" | Nothing today: the round button only refuses. New: a tag on the pupil row before the admin tries to raise. | Named finance admins |
| L4 | Calendar meeting panel, cancelled lesson: "Replacement" section | แผงรายละเอียดนัด (คาบที่ยกเลิก): ส่วน "การสอนชดเชย" | Today only the "edit locked: cancelled" note shows. New section under the cancellation details: state (Pending, Linked, Closed, Owed), "Link a booked meeting" (a list of eligible meetings), "Unlink", "Close without replacement" (armed confirm) and "Reopen". | Admins |
| L5 | Calendar meeting panel, scheduled lesson: "Pupil leave and make-up" section | แผงรายละเอียดนัด (คาบปกติ): ส่วน "การลาและเรียนชดเชยรายคน" | Nothing today. New section: pick a pupil from the class list and record a leave, then for each leave "Book a make-up" (a list of eligible host meetings across classes), "Unbook", "Close without make-up", "Reopen" and "Withdraw". It shows a "Marked present" warning. | Admins |
| L6 | Calendar meeting panel, host meeting: "Make-up visitors" line | แผงรายละเอียดนัด (นัดที่รับนักเรียนมาเรียนชดเชย): บรรทัด "นักเรียนมาเรียนชดเชย" | Nothing today. New: the visitors' display names, plus the hint "Count visitors in Guests" in the teaching log. | The host teacher and admins |

**Text only, no switch:**
- New EN/TH refusal messages (section 5.2) in `fees.i18n.ts` and the calendar i18n.
- The hint line under "Teacher-added meeting on hold" changes from "nothing to do now" to "a finance admin can decide this meeting".

**Logic only, no switch:**
- The per-pupil price count.
- The working close command.
- The new guard rules.
- The decision checks in `raise_fee_charge`.

### 5.2 New messages (EN / TH)

| Server message | EN on screen | TH on screen |
|---|---|---|
| Make-up pending for this pupil | Make-up pending for this pupil. Book or close their make-up first. Nothing was charged. | นักเรียนคนนี้ยังรอนัดเรียนชดเชย ให้นัดหรือปิดรายการเรียนชดเชยก่อน ยังไม่ได้เรียกเก็บเงิน |
| Included in the round at no extra charge | Included in the round at no extra charge. Nothing was charged. | นัดนี้รวมอยู่ในรอบแล้ว ไม่คิดค่าเรียนเพิ่ม ยังไม่ได้เรียกเก็บเงิน |
| This lesson is already closed | This lesson is already closed without a replacement. | คาบนี้ปิดรายการโดยไม่สอนชดเชยแล้ว |
| Marked present in this lesson | This pupil is marked present in this lesson, so no leave was recorded. | นักเรียนคนนี้ถูกบันทึกว่ามาเรียนคาบนี้แล้ว จึงไม่ได้บันทึกการลา |
| A pupil has leave for this lesson. Withdraw it first. | A pupil has leave for this lesson. Withdraw the leave before this change. | มีนักเรียนลาคาบนี้อยู่ ให้ถอนการลาก่อนเปลี่ยนแปลง |
| A pupil's make-up is booked in this meeting. Unbook it first. | A pupil's make-up is booked in this meeting. Unbook it before this change. | นัดนี้มีนักเรียนจองเรียนชดเชยไว้ ให้ยกเลิกการจองก่อนเปลี่ยนแปลง |
| Confirmed as a separate paid class. Withdraw that first. | This meeting is confirmed as a separate paid class. Withdraw that decision first. | นัดนี้ยืนยันเป็นคาบเรียนแยกที่ต้องชำระเงินแล้ว ให้ถอนการยืนยันก่อน |
| Only a private, make-up or trial meeting can be charged separately | Only a private, make-up or trial meeting can be charged separately. | เก็บค่าเรียนแยกได้เฉพาะนัดเรียนเดี่ยว นัดเรียนชดเชย หรือนัดทดลองเรียน |
| No decision is needed for this meeting | This meeting does not need a fee decision. | นัดนี้ไม่ต้องตัดสินใจเรื่องค่าเรียน |
| Already decided. Withdraw it first. | A decision is already recorded. Withdraw it first to change it. | บันทึกการตัดสินใจไว้แล้ว ให้ถอนก่อนหากต้องการเปลี่ยน |
| Meeting already charged | This meeting already has a charge, so the decision stays. | นัดนี้ออกยอดเรียกเก็บแล้ว จึงคงการตัดสินใจไว้ |
| A finance decision is recorded for this meeting | A fee decision is recorded for this meeting. A finance admin must withdraw it first. | นัดนี้มีการตัดสินใจเรื่องค่าเรียนแล้ว ผู้ดูแลการเงินต้องถอนก่อน |

The Thai keeps the screen's existing words: นัด (meeting), เรียนชดเชย (make-up) and เรียกเก็บ (charge). Relief checks EN and TH plain wording in the gate (lesson wording rule).

## 6. Engineering decisions for Relief

Accept each one or send it back. None of them changes an Owner answer.

| # | Decision | Alternative |
|---|---|---|
| E1 | Close a whole lesson is refused while the round has any current chain, open or void (1.3) | Allow close and mark it owed. That needs card 5's credit plan. |
| E2 | A pupil's **closed** leave makes their own round count N−1. This is the O47 rule ("taught meetings count") seen from the pupil. | The pupil keeps N (absence not refunded). **If Relief judges this to be billing policy, not engineering, it becomes a decision card on the deck. The build does not start until it is answered.** |
| E3 | Close or reopen of a pupil leave is refused while that pupil has a current round chain, open or void | none |
| E4 | Host rules in 2.5: timetabled, not catch-up; own class only through an undecided, unlinked make-up | Allow teacher-added hosts later |
| E5 | Visitor attendance V1: guests count plus a visitor line; no per-pupil row (2.8) | V2 later, with its own plan |
| E6 | Decisions are finance-private, need fees switched on, and are never backfilled; `'included'` is only for teacher-added meetings | none |
| E7 | A leave on a lesson later cancelled for everyone is superseded and ignored | Refuse the cancel. Rejected: it would block the school's cancel. |
| E8 | The pupil and parent schedules do not show the visit in this slice (Claude's area); this is posted to Claude as a later item | none |

## 7. Tests (written by GPT in the build; Relief runs pgTAP, e2e and the deck)

- **New pgTAP** `o47_cards.test.sql`:
  - **Card 1:** close allowed for an admin with fees off; refused for a teacher or another school; refused on a non-linkable row, a linked original or a closed original, and when the round is charged (open and void); replay and conflict; the closed round prices N−1 by price ID, or "No price"; reopen after close; one IDs-only audit row each.
  - **Card 2:**
    - record is refused for a non-member, a marked-present pupil, a make-up or catch-up original, and a duplicate;
    - pending refuses only that pupil's round charge, and a classmate is charged at N;
    - booking another class is allowed, and booking a class the pupil belongs to is refused;
    - an own-class host must be an undecided, unlinked make-up;
    - a cancelled host makes the leave pending again;
    - close prices that pupil at N−1 by price ID;
    - close and reopen are refused with the pupil's chain;
    - the original's move and retype are refused, and a cancel supersedes the leave;
    - the host retype is refused;
    - a host make-up charge for the visitor is refused;
    - the purge deletes the leaves;
    - `list_session_visitors` works for the host teacher, is refused for another teacher, and returns no fee data;
    - replay, conflict and IDs-only audit.
  - **Cards 3a and 4c:**
    - deciding is refused for a non-finance admin, a revoked grant and fees off;
    - `'separate'` lets a make-up and a teacher-added private meeting be charged at the meeting line;
    - `'included'` refuses with the new message;
    - `'included'` on a make-up is refused, and a group-kind teacher-added `'separate'` is refused;
    - withdraw is refused once charged;
    - linking or hosting a `'separate'` make-up is refused;
    - the guard refuses a retype while decided;
    - no existing row has a decision after the migration;
    - the grants: no client access to `fee_private.meeting_decisions`.
- **Existing pgTAP extended:** `o47_replacements.test.sql` (the close refusal becomes the card 1 cases; its "close refused" assertion is replaced and named in the commit message); `fee_records.test.sql` (the `priced` signature).
- **Units (GPT runs them):** `feeModel.test.ts` (new message keys, the list with state tags), `AdminFees.test.ts` (decide, armed confirm, withdraw, pupil tag), `calendarModel.test.ts` (new refusals) and new tests for the replacement, leave and visitor sections; then typecheck and build.
- **Relief's deck:** L1–L6 with the Old | New switch per part, EN and TH, at PC, tablet and phone sizes.

## 8. Accounts for the gate (local synthetic only)

| Role | Login choice | Username or email | Password | What to inspect once built |
|---|---|---|---|---|
| Student | Student, then Sign in now | demo.qa.all | LocalDemo!2026 | Learning unchanged; no fee, leave or decision data |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | LocalDemo!2026 | Child schedule unchanged; no fee, leave or decision data |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | LocalDemo!2026 | L6 visitor line on a host meeting only; no fee data |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | LocalDemo!2026 | L4 and L5 calendar sections; with a finance grant, L1–L3 on the fee screen |

- **URL:** `http://127.0.0.1:5178/login` (Relief's gate server).
- **This addendum is docs only.** Nothing in it is built or verified yet. `demo.teacher.new@example.test` is not seeded.

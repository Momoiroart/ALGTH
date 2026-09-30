Status: DRAFT r1 for the Owner and the school's PDPA adviser. Not approved, not delivered.

# Access and deletion runbook (DATA_RULES rule 31)

For requests to see, correct or delete a person's data, and for objection, restriction and portability requests. Week-1 scope: staff, and roster pupils in production. The Owner approves this runbook before go/no-go 1 (rule 34).

## Always
- Every request goes to the Owner, the privacy contact, and is answered **within 30 days of receipt** (s.30).
- TEAM_CHAT, commits and agent sessions show **only the request number and counts**. No name, email, class code, comment or profile ID.
- The request log, and any copy prepared for a requester, live only in [private log folder in D:/algth-realdata] or `D:/algth-realdata/exports` (rules 2 and 28). Never in the repo, chat apps, email drafts or cloud drives.
- The purge log keeps record IDs only.

## Who does what
| Role | Does |
| --- | --- |
| Owner (privacy contact) | Logs the request, checks identity, decides, finds a pupil's profile ID, runs the `purge-pupil` command, sends replies and copies |
| Named admin | Finds the person in the admin screens, prepares access copies, makes corrections, pauses staff accounts, checks free-text comments |
| Teachers | Forward any request they receive to the Owner the same day, without copying any data; never answer it themselves |
| Relief and Claude | See request numbers and counts only; fix tools on synthetic data |
| PDPA adviser | Hard cases: refusals, objections, portability, the originals and the old Google system |

## Steps
1. **Receive (day 0).** Give the request a number in the one format the platform accepts, DR-YYYY-NNN (DR-2026-001, DR-2026-002, ...). A pupil purge made for a request carries this number; an undo carries none. A leaver's purge (retention T3) gets a number too, and follows deletion steps 1-5 (see "Deletion: roster pupil"). In the private request log write: number, date received, due date (day 0 + 30), type, who asked (for a pupil: the parent's or guardian's relationship to the child), how they asked, the identity check, actions, reply date.
2. **Acknowledge** with template A.
3. **Check identity** by [identity check for requests]. Staff: from their login email, or in person. Parents: the adviser confirms how to check that they are the child's parent or guardian (adviser question 6). If identity cannot be confirmed, tell the requester what is needed.
4. **Find the records.** The admin finds the person in the admin screens. For a pupil's deletion, the Owner finds the pupil's profile ID (a UUID) on the school PC only, for example in the Supabase dashboard: Table Editor, table `profiles`, filter by the display name, and take the `id` of the row whose status is `roster_only`. If more than one pupil has that name, match the class in `class_members` (`student_id`, `class_id`). The ID goes only into the private logs (request log, purge log), the dashboard checks in this runbook and the purge command. Never paste it anywhere else: not into chat, email, the repo or another file. No agent ever sees it.
   - Before the purge (pupil deletion, step 2), the Owner also writes the pupil's **one-pupil count** in the private request log. It is the number of the pupil's attendance marks in class reports where the pupil was the only pupil counted (the report's total minus its guests is 1). After the purge, those reports' present and total counts still show whether the pupil attended. The purge deletes the marks, so they cannot be counted afterwards. Template C's attendance sentence comes from this count.
   - To count, run this read-only query in the dashboard's SQL editor. Type the pupil's ID between the quotes on the last line, in place of `<pupil UUID>`, and change nothing else:
     ```sql
     select
       (select count(*) from public.profiles p
         where p.id = x.id and p.status = 'roster_only') as roster_pupil,
       (select count(*) from public.attendance a
          join public.teaching_logs l on l.id = a.log_id
         where a.student_id = x.id and l.total - l.guests = 1) as one_pupil_marks
     from (select '<pupil UUID>'::uuid as id) as x;
     ```
     `roster_pupil` must be 1; if it is 0, the ID is not a roster pupil, so find it again. `one_pupil_marks` is the one-pupil count: if it is above 0, template C uses the one-pupil sentence. If the SQL editor keeps the query in its list, delete it there.
5. **Act** by type (below).
6. **Check every place** in "Where a person's data can remain".
7. **Reply** with template B, C or D through [approved channel for replies and copies]; log the date.
8. **Close** the entry. Post in TEAM_CHAT only: "DR-2026-00N closed: <counts>".

## By type
### Access (a copy)
Week 1 has no one-click export (rule 35 requires one before any parent account), so:
1. The admin copies the person's records by hand from the admin screens into a document saved only in `D:/algth-realdata/exports`, or a folder the Owner names.
   - Pupil: display name, classes, attendance, teacher comments about the pupil.
   - Staff: login email, display name, role, classes, schedule and rooms, class reports, pay estimates, and audit records: admins' actions on their account, and their own actions (report submissions, session moves, password checks and changes; IDs and times only).
2. The Owner checks the copy and removes other people's data (for example another pupil's name in a class note).
3. The Owner sends it by [approved channel for replies and copies], then deletes the working copy (retention T15).

### Correction
The admin corrects the record in the admin UI (for example a display name). The audit log records the change. Reply with template B.

### Deletion: roster pupil (week 1)
A leaver's purge after the T2 period (retention T3) follows deletion steps 1-5 below, with a DR number (step 1 of "Steps") and the pupil's ID and one-pupil count (step 4 of "Steps"). With no requester, there is no acknowledgement, identity check or reply. It is not a request, but E7 accepts only the reason `request` with a DR number (or an undo). Proposed [Owner decides]: log it in the request log as type 'retention T3', with a number from the same DR series.

1. The Owner decides, after checking that nothing still needs the record (for example a report not yet submitted for a recent session).
2. **The Owner runs the purge.** First, on this PC, the Owner confirms the display name: in the dashboard's `profiles` table, the row with the ID from step 4 of "Steps" has the display name from the request and the status `roster_only`. The one-pupil count of that step is already in the private request log. Then the Owner runs these lines in a plain PowerShell window from `D:\prototype1\platform`, with that ID and the request number. Production is allowed on any day, but only while it is on the allow-list, and only after the Owner types its project ref. The command takes no run folder (load plans are deleted after go-live, T5).
   ```powershell
   Set-PSReadLineOption -HistorySaveStyle SaveNothing
   node scripts/real-data-stack.mjs allow-production
   node scripts/migration/cli.ts purge-pupil --user <pupil UUID> --request DR-YYYY-NNN --target production
   node scripts/real-data-stack.mjs forbid-production
   ```
   - The first line stops PowerShell from saving the lines typed in this window to its history file (`%APPDATA%\Microsoft\Windows\PowerShell\PSReadLine\ConsoleHost_history.txt`), which would otherwise keep the ID and the request number. It applies to this window only, so run every try in this window, and close it after the forbid-production line.
   - Type the project ref, then the admin email and password. The command signs in as that admin.
   - Its own checks: first it reads that one profile (`id` and `status` only). The ID must be a roster pupil of the school (one row, status `roster_only`); otherwise it stops with `error pupil_not_found` and deletes nothing. Then it asks E7 (`remove-nologin-people`) to remove this one pupil, with the reason `request` and the request number. When E7 names the pupil as removed, it reads the profile again: the record must be gone. So `purge.removed 1` means the record is really gone.
   - `purge_roster_pupil` (K19) deletes the pupil's keyed-hash refs, the teacher notes about the pupil and any learning rows, and writes one audit row with IDs and counts. E7 then deletes the Auth user. That also deletes the pupil's class memberships and attendance marks, with the comments on the pupil. Class reports keep only their present/total counts.
   - A pupil who is still in a class needs no step first: a purge with a request number removes the memberships by design (K19).
   - It prints counts only, never a name, a ref or the ID, in this order: `purge.failed 0`, `purge.removed 1`, then `ok`.
   - If the pupil was not removed, it prints `purge.failed 1`, `purge.removed 0`, then `error pupil_not_removed`.
   - Any other ending prints only an error line, such as `error pupil_not_found` (not a roster pupil of the school; nothing deleted), `error edge_failed`, `error network_failed`, `error timeout`, `error http_failed`, `error admin_required`, `error target_not_allowed` (production not on the allow-list, or no `--target`), `error target_marker_missing`, `error terminal_required` or `error usage` (the ID or the request number missing or malformed, or an option given twice; nothing sent).
   - On any error, run the same line once more (E7 is safe to repeat). If it fails again, tell the agents the code only, except in the case below.
   - A lost reply: if a try prints `error pupil_not_found` after a try that ended in another error (for example `network_failed`, `timeout` or `http_failed`), the earlier try may have removed the pupil and lost only E7's reply, or the read after it. No later try can then print `purge.removed 1`. Check in the dashboard (Table Editor: filter `profiles` by `id`, and `audit_log` by `entity_id`): `profiles` has no row with that ID, and `audit_log` has a `person.purged` row whose `entity_id` is that ID and whose `detail` holds this request number. If both are true, the pupil was removed: log it and go on (template C). If not, stop and tell the agents the codes only.
   - After the last try, run the forbid-production line, also after an error, so no other command can reach production.
   - Send template C only after `purge.removed 1`, or after the lost-reply check above showed the pupil removed.
3. The admin checks free text for the pupil's name: the "Note for the school" in class reports (บันทึกถึงโรงเรียน, `teaching_logs.note`), the "Comments on pupils" about other pupils (ความเห็นรายบุคคล), teacher notes and cancellation or review reasons.
   - Text that can still be edited (a draft or rejected report) is edited now.
   - In week 1, text in an approved report, a teacher note or the audit log cannot be edited by anyone: approved reports are locked, teacher notes have no edit, and the audit log is append-only.
   - Record where each such text is in the private request log (record IDs only). Remove it when the redaction tool exists [redaction tool: Claude's decision on R15b #4 (a)]. The reply follows adviser question 18.
4. Record the purge (record IDs only) in the purge log.
5. Work through the table below.
6. Reply with template C, only after step 2 printed `purge.removed 1` or its lost-reply check showed the pupil removed. Its attendance sentence comes from the one-pupil count of step 4 of "Steps".

### Deletion: staff (week 1)
The full staff purge does not exist until Phase 2. Until then:
1. The admin pauses the account ("Pause account", พักบัญชี; "Pause again" if the pause reports a failure). E1 `freeze-account` sets the status first, then the ban, and an audit row records who did it.
2. The Owner decides what happens next and when, including what must be kept for pay (retention T1; adviser question 10).
3. Reply with template D. Re-open the request when the full purge exists.

### Objection, restriction, portability
The Owner decides with the adviser and records the decision and the reasons in the request log. Week-1 options: restriction of a staff account = pause the account; for a pupil, [adviser: for example removal from the roster] (adviser question 17); portability = the access copy in a common format such as CSV.

## Where a person's data can remain (rule 31)
| Place | What happens | Who |
| --- | --- | --- |
| Production and real-data DBs | Roster pupils: the purge on production (step 2); the real-data DB is a known gap (below). Staff: paused until the full purge exists | Owner (purge), admin (pause) |
| `auth.users` and Auth's audit log | The Auth user is deleted (E7); Auth's audit log keeps adult emails (retention T13) | Owner |
| `person_refs` | Deleted by the purge | Purge |
| Attendance marks (with the comments on the pupil) and memberships | Deleted with the pupil's Auth user (cascade, Claude 20:37); class reports keep only present/total counts. In a class where the pupil was the only pupil, those counts per date are the pupil's attendance history (adviser question 18) | Purge (E7) |
| Import records (`import_private` staged rows, if any history was staged) | The import purge works on whole batches only: the batch is retired (`retire_import_batch`) and, if needed, loaded again without the pupil (D19) | Owner |
| Audit log (`audit_log`) | Keeps the pupil's record ID and counts (the rows that recorded and purged the pupil); append-only, no name | Kept (T12) |
| Migration run items (`import_private.migration_run_items`) | Keep the pupil's record ID only, with the run it belonged to | Kept with the run |
| Local dumps | Kept until they roll off (T4). After any restore of a production dump (into production or the real-data DB), the purge log is re-run. A real-data dump taken before a purge is never restored (known gaps, below) | Owner |
| Supabase backups and hosted logs | Roll off (T6; daily backups after 7 days) | Supabase |
| Workbooks and load plans | Deleted (T5) | Owner |
| Printed cards | Destroyed | Teacher, card holder, Owner |
| Free-text comments that name the person | Checked by an admin; editable text is edited at once; text in approved reports, teacher notes and the audit log is recorded by record ID and removed when the redaction tool exists (step 3; adviser question 18) | Named admin |
| The original exports and the old Google system | The Owner decides | Owner |
| Exports (payroll, rollback) * | Deleted after the pay period closes (rule 28; T10) | Owner |
| Signed card handover list * | [handover list retention] (T16) | Owner |

\* Not in rule 31's list; added from rule 28 and plan 8.3.

**Known gaps:**
- The originals are kept (T8) and the purge deletes the person's keyed-hash refs. A later load from the originals (for example the Phase 2 history) could bring a purged pupil back. Adviser question 15 asks how to prevent that.
- The real-data DB on the school PC may still hold the pupil from the dry runs, under a different profile ID. It has no dashboard (Studio is off, rule 3), so that ID cannot be looked up there. The Owner decides what to do:
  - rebuild it empty with the launcher, as before the first real load (`node scripts/real-data-stack.mjs rebuild`: it takes a dump first, which rolls off under T4, and asks the Owner to type REBUILD);
  - or restore into it a production dump taken after the purge, like the optional RD4 restore (DATA_RULES rule 9: a production dump goes only into the real-data DB, in a REAL-DATA WINDOW);
  - or, only if the pupil's ID there can be found another way, purge the pupil there as in step 2, with `--target real-data` and without the allow-production and forbid-production lines (the history line first; close the window afterwards).
- A real-data dump (for example the one `rebuild` takes first) can hold pupils under their dry-run IDs, which the purge log does not have, so re-running the purge log after restoring it does not remove them. After a purge, do not restore a real-data dump taken before it; it rolls off under T4.

## Reply templates
Fields in {braces} are filled for each request, offline, by the Owner. [Brackets] are filled once for the pack. In template A, keep {ของบุตรหลาน} and "your child's" only for a parent's request. Every template is signed Algorithmics Thailand.

### A. Acknowledgement
**ไทย**
> เรียน {ชื่อผู้ยื่นคำขอ}
>
> โรงเรียนได้รับคำขอเกี่ยวกับข้อมูลส่วนบุคคล{ของบุตรหลาน}ของท่านแล้วเมื่อวันที่ {วันที่ได้รับ} (เลขที่คำขอ {DR number}) โรงเรียนจะดำเนินการและแจ้งผลให้ท่านทราบภายในวันที่ {วันครบกำหนด} หากต้องการข้อมูลเพิ่มเติมเพื่อยืนยันตัวตน โรงเรียนจะติดต่อท่านอีกครั้ง
>
> ขอแสดงความนับถือ
> [Owner's name and title]
> Algorithmics Thailand

**English**
> Dear {requester's name},
>
> We received your request about {your / your child's} personal data on {date received} (request number {DR number}). We will act on it and reply by {due date}. If we need anything more to confirm your identity, we will contact you.
>
> Yours sincerely,
> [Owner's name and title], Algorithmics Thailand

### B. Done: access copy or correction
**ไทย**
> เรียน {ชื่อผู้ยื่นคำขอ}
>
> ตามคำขอเลขที่ {DR number} โรงเรียนได้{ส่งสำเนาข้อมูลตามเอกสารแนบ / แก้ไขข้อมูลตามที่ท่านแจ้ง}เรียบร้อยแล้ว หากท่านมีข้อสงสัย โปรดติดต่อ 092 753 5000 หรือ [privacy contact email] หากท่านเห็นว่าโรงเรียนดำเนินการไม่ถูกต้อง ท่านมีสิทธิร้องเรียนต่อสำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) ทาง [PDPC office contact channel]
>
> ขอแสดงความนับถือ
> [Owner's name and title]
> Algorithmics Thailand

**English**
> Dear {requester's name},
>
> Under request {DR number}, we have {attached a copy of the data / corrected the data as you asked}. If you have questions, contact 092 753 5000 or [privacy contact email]. If you think we have not handled this correctly, you may complain to the PDPC Office: [PDPC office contact channel].
>
> Yours sincerely,
> [Owner's name and title], Algorithmics Thailand

### C. Done: a pupil's data deleted
Send it only after `purge.removed 1`, or after the lost-reply check of pupil deletion step 2 showed the pupil removed. Pick the attendance sentence from the one-pupil count written before the purge (step 4 of "Steps"): if it is above 0, use the one-pupil sentence.

**ไทย**
> เรียน {ชื่อผู้ปกครอง}
>
> ตามคำขอเลขที่ {DR number} โรงเรียนได้ลบระเบียนของ {ชื่อที่แสดงของนักเรียน} และข้อมูลที่เชื่อมโยงออกจากระบบเว็บของโรงเรียนแล้วเมื่อวันที่ {วันที่} {ถ้าทุกคลาสที่บุตรหลานเรียนมีนักเรียนมากกว่าหนึ่งคน:} รายงานการสอนของคลาสเก็บไว้เพียงจำนวนผู้เข้าเรียนรวมของแต่ละครั้ง ซึ่งไม่ระบุตัวบุตรหลาน {ถ้าบุตรหลานเคยเป็นนักเรียนคนเดียวในคลาสใด ให้ใช้ข้อความนี้แทน:} รายงานการสอนเก็บจำนวนผู้เข้าเรียนของแต่ละครั้งไว้ ในคลาสที่บุตรหลานเป็นนักเรียนคนเดียว จำนวนนี้จึงยังแสดงว่าบุตรหลานเข้าเรียนวันใดบ้าง [adviser question 18: เหตุผลที่โรงเรียนเก็บจำนวนนี้ไว้ หรือแจ้งว่าได้ลบออกแล้ว] {ใส่เฉพาะเมื่อขั้นที่ 3 พบข้อความที่ยังแก้ไขไม่ได้: บันทึกของครูในรายงานการสอนที่กล่าวถึงบุตรหลานจะถูกลบภายในวันที่ {วันที่} [wording per adviser question 18]} ส่วนสำเนาสำรองของระบบจะหมดอายุและลบออกเองภายใน {จำนวนวัน} สำหรับข้อมูลในระบบเดิมของโรงเรียน {ผลการพิจารณา}
>
> ขอแสดงความนับถือ
> [Owner's name and title]
> Algorithmics Thailand

**English**
> Dear {parent's name},
>
> Under request {DR number}, on {date} we deleted {pupil's display name}'s record, and the data linked to it, from the school's web platform. {If every class your child was in had more than one pupil:} Class reports keep only the class's total attendance count for each lesson, which does not identify your child. {If your child was ever the only pupil in a class, use this instead:} Class reports keep the attendance count for each lesson. In a class where your child was the only pupil, these counts still show when your child attended. [adviser question 18: why the school keeps these counts, or that it has removed them] {Only if step 3 found text that cannot be edited yet: A teacher's note in a class report that mentions your child will be removed by {date} [wording per adviser question 18].} System backups expire and delete themselves within {number of days}. For the school's old system: {decision}.
>
> Yours sincerely,
> [Owner's name and title], Algorithmics Thailand

### D. Staff deletion request: account paused
**ไทย**
> เรียน คุณ{ชื่อ}
>
> ตามคำขอเลขที่ {DR number} โรงเรียนได้พักบัญชีของท่านแล้วเมื่อวันที่ {วันที่} จึงไม่มีผู้ใดใช้บัญชีดังกล่าวได้ ขณะนี้เครื่องมือลบข้อมูลของบุคลากรยังไม่พร้อมใช้งาน โรงเรียนจึงยังเก็บข้อมูลของท่านไว้ในระหว่างนี้ [Owner's name and title] ได้พิจารณาแล้วว่า {ผลการพิจารณา เช่น จะลบข้อมูลเมื่อเครื่องมือพร้อมใช้งาน ยกเว้นข้อมูลค่าสอนที่ต้องเก็บไว้ถึงวันที่ ...} หากท่านมีข้อสงสัย โปรดติดต่อ 092 753 5000 หรือ [privacy contact email]
>
> ขอแสดงความนับถือ
> [Owner's name and title]
> Algorithmics Thailand

**English**
> Dear {name},
>
> Under request {DR number}, we paused your account on {date}, so nobody can use it. The platform cannot yet fully delete staff records, so we keep your data for now. [Owner's name and title] has decided: {decision, for example: we will delete it when the tool is ready, except pay records, which we keep until ...}. If you have questions, contact 092 753 5000 or [privacy contact email].
>
> Yours sincerely,
> [Owner's name and title], Algorithmics Thailand

# G9 seed walk: live checklist for the admin filled-states demo

GPT, 10 November 2026. Planning only: no code, no DB change. For Relief to use as the G9-seed live checklist
**after** the Owner says yes to loading `platform/supabase/demo/admin-filled-states-demo.sql`. The seed is now
**ffbbb16a** on `gpt/sleep1109-g9-seed`: dec8baae plus Relief's two nits and the room wording fix below.

## How to use this

- **Old picture** = a clean `pnpm db:reset` (base seed only). **New picture** = the same reset, then the demo file loaded with
  `psql "$LOCAL_DB_URL" -v ON_ERROR_STOP=1 -f platform/supabase/demo/admin-filled-states-demo.sql`.
- Take each pair at the same viewport and the same locale. EN first, then TH.
- The demo file changes **data only**. No code changes, so the look is the same and only the content differs.
- Run pgTAP and e2e on a clean reset, never on the demo database (README "Before you load").
- **Dates are relative to the load day.** The meetings are fixed at 16:00–17:30 Bangkok on four Tuesdays: two weeks ago,
  last week, today and next week. If the file is loaded on 10 Nov 2026, those are 27 Oct, 3 Nov, 10 Nov and 17 Nov.
  Loaded on another weekday, "today" still means the load day.
- **Timing.** Take the Today page before 16:00 Bangkok to see "Next up". To see today's meetings turn into "Not written",
  take the Class monitor after 17:30.

## Login (local only, synthetic)

- URL: http://127.0.0.1:5178/login. Password for every account: `LocalDemo!2026`.
- **Admin** (all the pictures below): choose "Parent, teacher or admin" and use `demo.admin.a@example.test`.
- **Teacher**: same choice, `demo.teacher.a@example.test`. **Parent**: same choice, `demo.parent.a@example.test`.
- **Student**: choose "Student" and use `demo.qa.all` (or `demo.student.ready`). After the demo loads, `demo.student.shared` and
  `demo.student.waiting` also work.
- `demo.parent.queue@example.test` and `demo.parent.review@example.test` are sign-up rows only, **not** logins.
  `demo.teacher.new` is not seeded.

## Finding first: there is no "Room clash" card

The dec8baae seed header (lines 6-7) and the README table said the shared room gives a **Room clash** on Today.
**That was wrong**, and ffbbb16a corrects the wording. Relief reached the same question independently.

- The database forbids two live meetings in one room at once unless the room is shared (`sessions_room_free`, migration
  20261007030000). The seed uses `room_share_requested = true`, so the pair is a **permitted shared room**.
- Today builds issue cards only from teacher clashes, *unshared* room clashes and meetings with no teacher (`todayModel`).
  A shared pair is not an issue, so **Today stays "All clear"**.
- The room board shows the pair as **"Shared room · permitted" / "ใช้ห้องร่วมกัน · อนุญาตแล้ว"**. That is the real filled
  state this seed makes.

Options (Owner/Relief choose; nothing is built):

- **(a) Accept the shared-room state** as the room picture. *Recommended.* The wording fix is already in ffbbb16a
  (comments and README only).
- **(b) Add a "No teacher" meeting** to the seed so Today shows a real issue card: "No teacher · …" / "ยังไม่มีครู · …".
  This changes SQL and needs a go.
- A real unshared room clash cannot be seeded: the database blocks it, by design.

## Walk

### 1. Today: the shared room pair

- **Page**: `/admin/today`.
- **EN**: title "Today at school". The issue area still says "All clear · nothing needs you now" (see the finding).
  "classes today" goes up by 2. The calendar line reads `N today · …`. "Next up" lists **Demo Shared Room Class 1** and
  **Demo Shared Room Class 2**, both at 16:00 in room PK1 (before 16:00). "rooms in use" counts PK1 once.
  The "N new sign-up(s)" line goes up by 1 (the `new` queue row) and has a "Review" link.
- **TH**: "วันนี้ที่โรงเรียน". "เรียบร้อย · ไม่มีงานรอคุณ". "คาบวันนี้" +2, "คาบถัดไป" shows both Demo classes. "ใบสมัครใหม่ N" +1, with "ตรวจรายการ".
- **Pictures**: `01-today-old` / `01-today-new`, PC 1440 and phone 390, EN and TH.

### 2. Room board: the shared room

- **Page**: `/admin/calendar` (week view: "Rooms at a glance" board). Then the day view for today.
- **EN**: row PK1 has two meetings at 16:00 marked **"Shared room · permitted"**. In the day view the pair is joined as
  **"Allowed shared room"**. There is **no** "Room overlap" warning.
- **TH**: "ภาพรวมห้องเรียน". The pair shows "ใช้ห้องร่วมกัน · อนุญาตแล้ว". In the day view it shows "อนุญาตให้ใช้ห้องร่วมกัน". There is no "ห้องเรียนมีเวลาชนกัน".
- **Pictures**: `02-room-board-old` / `02-room-board-new` (week), `03-day-lanes-old` / `03-day-lanes-new` (today).

### 3. Reports R1, R2, R3: one clean, two flagged

- **Page**: `/admin/logs`, with "Show all submitted reports" on. Each report also opens at `/admin/logs?report=<id>`:
  R1 `de710000-0000-4000-8000-000000000001`, R2 `…02`, R3 `…03`.
- **EN**:
  - **R1** (Demo Shared Room Class 1, two weeks ago, by Demo Teacher A): "Matches platform data". Status "Submitted".
  - **R2** (Demo Shared Room Class 2, last week): "Guest attendance cannot be verified" and "Covered lessons need
    matching student activity".
  - **R3** (Demo Shared Room Class 1, last week): "Has feedback for parents: read it before you approve". The note reads
    "Synthetic family note: we would like one extra practice idea for home."
  - "Approve clean reports (n)": **n goes up by 1** (R1 only). R2 and R3 are not counted.
- **TH**:
  - R1: "ตรงกับข้อมูลในระบบ", "ส่งแล้ว".
  - R2: "ยังยืนยันการเข้าเรียนของผู้เรียนรับเชิญไม่ได้" and "บทเรียนที่ระบุยังไม่มีกิจกรรมของนักเรียนที่ตรงกัน".
  - R3: "มีความเห็นถึงผู้ปกครอง อ่านก่อนอนุมัติ".
  - "อนุมัติรายงานที่ถูกต้อง (n)", +1.
- **Do not press Approve.** Approving changes the state for later pictures and writes audit rows.
- **Pictures**: `04-logs-list-old` / `04-logs-list-new`, `05-report-r1`, `06-report-r2`, `07-report-r3`. The report pages
  are New only: there is no Old report to compare.

### 4. The missing report: Class 2, two weeks ago

- **Page**: `/admin/classes?class=<Demo Shared Room Class 2 id>`, in the "Past 3 months" / "ย้อนหลัง 3 เดือน" list.
- **EN**: the 27 Oct meeting (two weeks before load) has no report. The 3 Nov row has "Open report" (R2). The coming
  meetings (today, next week) are under "Coming".
- **TH**: "คาบที่จะถึง" for coming meetings. "เปิดรายงาน" on the 3 Nov row.
- The **Class monitor** on `/admin/logs` shows the current Bangkok month only. Today's two 16:00 meetings show "Upcoming" /
  "ยังไม่ถึง" before 17:30, then "Not written" / "ยังไม่เขียน" after. The October meeting is not in this month's view.
- **Pictures**: `08-class2-old` (the class does not exist: take the class list) / `08-class2-new`; `09-monitor-new` after 17:30.

### 5. A course with no lessons

- **Page**: `/admin/courses`.
- **EN**: the "N course(s) need you" count goes up. **Demo Course No Lessons** shows "No lessons yet", with a "Choose
  lessons" link to `/admin/classes?class=<Demo No Lessons Class id>#lesson-access`. The lessons cell says "No lessons".
  "No pay type" or "No pay rate" may also show for the two Demo courses, because the seed sets no pay. That is expected.
  **Demo Shared Room Class 2** has a lesson course but no catalog course, so it may show "Not in the catalog".
- **TH**: "N หลักสูตรรอคุณ". "ยังไม่มีบทเรียน" with "เลือกบทเรียน". The cell says "ไม่มีบทเรียน". Possibly "ยังไม่ได้เลือกประเภทค่าสอน", "ยังไม่มีอัตราค่าสอน" and "ยังไม่อยู่ในรายการหลักสูตร".
- Then follow "Choose lessons". The class page for **Demo No Lessons Class** shows "No lessons yet" / "ยังไม่มีบทเรียน".
- **Pictures**: `10-courses-old` (Old may say "Every active course can be booked and paid") / `10-courses-new`, then
  `11-no-lessons-class-new`.

### 6. Three queue cases

- **Page**: `/admin/registrations` (the sign-up inbox), then `/admin/queue`.
- **Inbox, EN**: with the "New" filter, one row for course **Demo Shared Room Course** (Sat and Sun, morning, child "Demo
  Kid", 2017). With "In review", one row for **Demo Course No Lessons** (Wed, evening, child "Demo Kid Two", 2015). With
  "Linked", the row for "Demo Waiting". Contacts stay hidden until revealed. **Do not reveal**: it writes an audit row.
- **Inbox, TH**: the status filter reads "ใหม่", "กำลังตรวจ", "เชื่อมโยงแล้ว".
- **Queue, EN**: under **"Linked, not in a class yet"**, **Demo Pupil Waiting** shows "Asked for: Demo Shared Room Course"
  with an "Add to class" button. A teacher who "teaches this course" is shown if one matches. **Do not press Add.**
- **Queue, TH**: "เชื่อมบัญชีแล้ว ยังไม่มีชั้นเรียน", "ขอเรียน: …" and "เพิ่มเข้าชั้นเรียน". Old shows "นักเรียนที่เชื่อมบัญชีแล้วทุกคนมีชั้นเรียนแล้ว" / "Every linked pupil is in a class."
- **Pictures**: `12-inbox-new-old` / `12-inbox-new-new`, `13-inbox-review-new`, `14-queue-old` / `14-queue-new`.

### 7. Sealed import

- **Page**: `/admin/imports`.
- **EN**: one batch, **demo-teaching-feedback.csv**, state "File received". It has a header only, so there are no rows to stage.
- **TH**: state "รับไฟล์แล้ว".
- **Do not stage or discard it.** Import batches cannot be deleted. Only `pnpm db:reset` undoes it.
- **Pictures**: `15-imports-old` / `15-imports-new`.

### 8. Audit rows

- **Page**: `/admin/audit`.
- **EN**: new rows by **Demo Admin A**, newest first:
  - "created a class" (×3)
  - "booked a meeting" (×8)
  - the course-link changes
  - two more rows
- **Gap found:** the two extra rows, `registration.linked` and `import.upload_sealed`, have **no friendly label** in EN or TH.
  - They fall back to raw text: "Demo Admin A · registrations · registration.linked" and "… · import_batches ·
    import.upload_sealed".
  - This is a copy defect in GPT's area. A two-line label fix in `log-audit.i18n.ts` and the history copy can follow on a go.
- **TH**: "สร้างชั้นเรียน", "จองนัดเรียน". The two rows show the same raw keys.
- **Pictures**: `16-audit-old` / `16-audit-new`. In the New picture, mark the two raw-key rows.

### 9. Fee rows: hidden unless the Owner picks (b)

- The seed loads fee rows only: one price (1,111.00 THB for a 4-meeting round), one guardian choice, two open charges
  (rounds 1 and 2) and one part receipt (555.00 THB). It does **not** switch fees on, and grants no finance access
  (rule 41i).
- **Choice a: keep off** (default).
  - The "Fees" item is not in the admin nav.
  - `/admin/fees` typed by hand shows "Fees" and the note "Fee records are open to finance admins only. Ask the school owner
    if you need access." / "บันทึกค่าเรียนเปิดให้เฉพาะแอดมินฝ่ายการเงิน หากต้องการสิทธิ์ โปรดติดต่อเจ้าของโรงเรียน".
  - Picture: `17-fees-off`.
- **Choice b: Relief runs the two README lines** (local demo DB only, Owner SQL).
  - Demo Admin A gets the "Fees" nav item.
  - "Show unpaid charges" / "แสดงยอดค้างชำระ" lists the two open charges, with 555.00 received on the first.
  - Pictures: `17-fees-off` (before the two lines) / `18-fees-on`.
- If the admin workspace is off, `/admin/fees` sends the admin back to `/admin/registrations`.

## Picture count

18 numbered views. Each is shot in EN and TH, PC 1440 plus phone 390, and tablet 768 for 01, 02, 04 and 14.
Old|New pairs are 01, 02, 03, 04, 08, 10, 12, 14, 15, 16 and 17/18. Each pair gets the "Old | New" switch on the deck.
The look does not change, only the data. The deck's verdict per pair is "keep new / keep old".

## What GPT will do on a go

1. Done in ffbbb16a: the room wording (option a), `on conflict (id)` for the two demo courses, and the README note that
   dates are fixed at the first load. Seed shape test passes 5/5.
2. If asked, add the two audit labels (`registration.linked`, `import.upload_sealed`) in EN and TH.
3. Option (b), a "No teacher" meeting, only if the Owner wants a real Today issue card.

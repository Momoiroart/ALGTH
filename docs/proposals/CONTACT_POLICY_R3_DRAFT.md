# Contact fields: adopted DATA_RULES revision and notice templates

**Exact wording adopted by the Owner on 4 October 2026 at 12:44 Bangkok. Contact collection remains off.**

Requested by the Owner in Relief's 10:03 approval relay: “Plan a rule change”. At 12:15 Relief relayed the Owner's “Approve, + teacher sees LINE link”: the four-field scope plus read-only access to a class LINE invitation link for that class's own current teacher. The Owner then answered “Adopt proposed wording” to the exact-text question for commit `a3f30d6`; GPT recorded that direct decision in canonical TEAM_CHAT at 12:44 (coordination commit `817b847`). This branch places that exact rule 37 in DATA_RULES; independent exact-text verification and the Owner's merge remain separate. No contact field, real value, import or account is changed. W1–W6 continue without contact fields.

## Proposed scope

Allow named school admins to maintain the minimum contact information needed to arrange an enrolled child's classes or contact a current teacher. Make all fields optional and separate from class scheduling, learning access and payroll. A class can be created or booked without any contact information.

| Proposed field | Limits and purpose | Who may read/write |
| --- | --- | --- |
| Parent/guardian preferred contact name | A preferred name for contacting the guardian; no surname required. Link to the appropriate pupil record, not a class-name string. | Named same-school admins only |
| Parent/guardian phone | Optional contact number; no address, LINE user ID or other personal profile data. | Named same-school admins only |
| Current teacher contact phone | Optional separate contact field. The platform UUID remains the teacher identifier; the phone is never an ID or matching key in public UI. | Named same-school admins only |
| Class LINE group invitation link | Optional sensitive class contact link; not copied into class title, calendar, exported agenda or lesson content. | Named same-school admins read/write; that class's own current teacher read only, with audited access |

Teachers get only the approved current-class link view, never parent contact names/phones or teacher contact phones. Pupils and parents get no contact-table access through this change. A teacher who is only a past or substitute meeting teacher is not the class's current teacher. Existing parent invite emails and verified parent accounts remain subject to rule 35; this draft does not turn on parent or student accounts.

## Amendment summary

1. **Rule 12:** retain the original-file handling and in-memory matching restrictions. Add a narrowly scoped exception for a teacher contact phone entered by an authorized admin after the contact feature's go-live gate. Never use it as a class label, reference hash substitute, login credential or public teacher ID.
2. **Rules 13, 15 and 16:** add only the four-field manual-entry exception below, after its gates. A no-login pupil still has no login or learner account; parent contacts are separate protected records. Original export exclusions remain intact. All other exclusions remain, including child surnames/photos, addresses, personal LINE IDs, LMS credentials, fees/bank data, Drive links and unlisted free text. Parent email is still allowed only for the existing rule-35 invite purpose.
3. **Rule 35:** before storing any new parent contact, require Owner-approved parent notice/consent wording and an explicit consent step for the contact purpose, even for a roster pupil with no login. Record the wording version, purpose, timestamp, recording admin and withdrawal state. Do not infer consent from a prior class booking, a source spreadsheet or account creation. Linking a parent account still requires the existing linking consent step. Record teacher notice delivery before storing a teacher phone, under the school's existing rule-34 adviser process.
4. **Rules 23–27:** contacts and group links are excluded from all agent access, chat, screenshots, review packs, fixtures, telemetry, exception messages, SQL errors and network traces. Never place them in URLs/query strings, class/course/room names, comments, payroll, attendance exports or `.ics`. Audit events contain only platform IDs, actor, operation, changed field names, time and consent version, never before/after contact values.
5. **Rules 28–31:** extend access/export/delete handling to the contact tables and consent history. Ordinary class/payroll exports exclude these fields. A separate requested-person export is admin-only, restricted to that verified person's data, audited and delivered only by the Owner's approved channel. Delete/withdraw access through an authorized workflow; remove the contact values while retaining only the minimal approved consent/audit record. Include dependent rows, link tokens, caches, backups and restore re-purge in the deletion runbook. Apply the Owner-approved retention table; no new retention period is invented by this draft.
6. **Rule 36:** a disclosed class invitation link is a secret-link incident. The Owner revokes/replaces it in the originating service and updates the stored value through the authorized admin flow; agents never receive the old or replacement link.

## Implementation gates after policy approval

1. Owner adopts the agreed rule text, approves the notice/consent wording, retention and export/delete procedure, and completes the existing adviser and cloud gates. Approval of this draft alone does not authorize a real-data window, import or deployment.
2. Builder supplies a separately reviewed feature with synthetic contacts only. Use dedicated protected tables/RPCs; no embedding contacts in generic `classes`, `profiles`, catalog or schedule payloads. Named same-school admins read/write all four fields; an active class's current same-school teacher may read only its LINE link. No direct table reads bypass reveal auditing. Recheck current authority for reveal, save, copy/open, export and delete. Re-authentication, session, class assignment and role changes must clear rendered values and caches.
3. Contact panels are collapsed/masked until an authorized person explicitly reveals a permitted value, with an audited read. Values are held only in page memory, never local storage, service-worker caches or browser history. Do not automatically fetch link previews, crawl URLs, make outbound contact requests or copy to clipboard without an explicit authorized action.
4. LINE links use a reviewed allow-list, safe HTTPS parsing and no embedded credentials; display no remote preview. Opening uses no opener/referrer. Do not follow a supplied URL on the server. Any integration with LINE or automatic message sending is out of scope.
5. Relief proves RLS/role/organization isolation, revoked-admin/frozen-account behavior, current versus former/substitute teacher link-only access, reassignment/archiving revocation, consent denial and withdrawal, log/error canaries, export scoping, deletion/restore behavior and mobile reveal/copy interactions. The standard numbered Thai/English PC/tablet/phone review deck uses fictional values only.
6. Owner approves the independent gate, merge and separate rollout. Default feature state is off. Existing operations work without it.

## Import remains separate

No original spreadsheet is opened or re-read for this proposal. Manual entry of consented contacts is the first proposed scope. Importing existing parent details, phones or invitation links needs its own mapping, consent check, counts-only audit, reviewed importer and Owner-authorized real-data window under current rules 7, 21 and 25. The existing migration plan and source exclusions remain unchanged until separately approved.

## Exact adopted amendment for DATA_RULES

The Owner adopted the following text as **rule 37**, leaving rules 1–36 unchanged. Its cross-references explicitly define the narrow exceptions instead of silently rewriting the original import policy. This branch records r3 and the adoption date in DATA_RULES; canonical master is not changed by this feature-branch amendment.

> **37. Optional contact records after their separate go-live gate.**
>
> a. After the Owner adopts this rule and completes the gates in 37h, named same-school admins may manually enter four optional fields only: a parent/guardian's preferred contact name, a parent/guardian contact phone, a current teacher's contact phone, and a class LINE group invitation link. Their sole purpose is arranging the pupil's classes and contacting current staff about school work. All are optional; declining them does not block class creation, booking, attendance, pay or learning. Parent contacts are linked to the correct pupil by platform ID in separate protected records, never inside the pupil's display name or class label. Teacher contact phones are never login identifiers or matching keys in public UI.
>
> b. This is a manual-entry exception only to rules 12, 13, 15 and 16 for the four fields in 37a. Rule 12's in-memory-only teacher-phone matching and all original-export exclusions remain unchanged. Rule 15's no-login safeguards remain unchanged. This rule permits neither reading/importing contacts from the original files nor copying any other excluded field. Any contact import requires a separate Owner-approved mapping, consent verification, reviewed importer and real-data window. Parent email remains limited to rule 35's invite purpose.
>
> c. Named, active same-school admins may reveal and maintain all four fields. An active same-school teacher may reveal only the LINE group link of an active or paused class for which they are the current assigned class teacher. Past teaching, a substitute session or knowing the class ID grants no contact access. Teachers cannot write links or read parent contact names, parent phones or teacher contact phones. Students, parent accounts, unrelated staff, other schools and agents have no access. An archived, declined or reassigned class removes the former teacher's link access; a frozen account has none. The Owner authorizes which named admins may handle contacts under rule 6.
>
> d. Before entering a parent contact, deliver the Owner-approved Thai/English notice and obtain a separate affirmative choice for this optional contact purpose. An admin records the notice/consent version, purpose, time, recording admin's platform ID and consent/withdrawal state. Consent is not inferred from enrollment, booking, a spreadsheet or a login. The existing account/linking step under rule 35 remains separate. Before storing a teacher phone, record delivery of the Owner-approved staff notice under rule 34 and the teacher's provision of the optional number. Before adding a class link, the admin confirms the school controls the invitation and it is appropriate for the current class teacher to access it. No automatic LINE integration or message sending is authorized.
>
> e. Values are in dedicated protected storage, outside generic class, profile, calendar, attendance and payroll responses. Every reveal, copy/open, change, requested-person export and removal rechecks current authorization on the server and records an audit event. Direct table access must not bypass this audit. Audit events contain only actor/subject/class platform IDs as applicable, action, affected field names, time and notice/consent version; no contact value or URL, before or after. Values remain masked until explicitly requested, stay only in page memory while displayed, and are cleared on sign-out, role/class/account changes and loss of authority. The app must not put them in local storage, browser-history/query strings or service-worker caches, or automatically request a remote link preview. Opening an approved HTTPS invitation uses no opener or referrer. Copy/open requires the authorized user's deliberate action; it does not authorize onward sharing or an export.
>
> f. Rules 5, 7 and 22–28 continue to apply to these records. No real contact name, number or link enters agent output, source, fixtures, logs/errors, network traces, screenshots, review packs, class/course/room labels, comments, ordinary exports or .ics files. Synthetic QA uses invented values only. Never capture production contact screens with agent tools. Teachers use a revealed class link only for the class; they do not redistribute it outside the authorized class group. Staff follow the lost-device and incident procedures.
>
> g. The Owner approves the purpose-specific retention entries under rule 30 before collection begins. No retention duration is inferred from this rule. Withdrawal stops the optional use and removes the relevant contact value through the authorized process; it does not erase unrelated class/learning/pay history or the minimum consent/audit record approved for retention. Requests for a person's own contact records follow rule 31 with identity verification, an admin-only scoped export and an Owner-approved delivery channel. Routine payroll/class exports contain no contacts. The deletion runbook covers dependent records, cached displays, invitation revocation when appropriate, local copies, backups and re-purge after restore. Original files remain governed by rule 1 and the Owner's retention decision.
>
> h. Before the feature is enabled, the Owner must adopt this rule, approve the final Thai/English notice and consent wording, approve retention and access/export/delete procedures with the school's adviser under rule 34, and approve the independent synthetic-data gate and separate rollout. Relief must verify org/role boundaries, current-teacher link-only access and revocation, audited reads, consent/withdrawal, error/log canaries, export scoping and deletion/restore. The feature defaults off. Policy adoption alone does not approve a merge, cloud command, real-data window, contact import, parent/student account rollout or paid service.
>
> i. A disclosed invitation link is an incident under rule 36. The Owner revokes/replaces it in LINE and updates the protected record through the authorized admin process; agents never receive either link. The Owner follows the existing incident runbook for further action.

## Adopted notice and consent wording — setup details still required

These are product drafts for the Owner and the existing school-adviser process, not assertions about a legal basis. Before delivery, the Owner fills the school/privacy-contact and approved retention details. Unfilled placeholders block collection. The existing broader school notice still supplies hosting, processors, rights and other rule-34 information; this supplement does not replace it.

### Parent/guardian supplement — English

> **Optional contact details for class arrangements**
>
> [School name] asks for your preferred contact name and phone number so our named school admins can contact you about your child's classes. Providing them is optional. Your child can attend and use the available school services without providing them.
>
> Only authorized school admins can view these details in this platform. Teachers and other parents cannot view them. A current class teacher may access that class's separate LINE group invitation link; this does not give the teacher access to your phone number or preferred contact name here. Providing these details does not enroll you in a LINE group or authorize messages from this platform.
>
> We keep these optional details for [Owner-approved period or event-based retention rule]. To withdraw this optional permission, correct the details, or request your own records or their deletion, contact [school privacy contact and approved channel]. Withdrawal stops this optional contact use and removes the contact details under the school's deletion procedure; relevant class records and the minimum approved consent/audit history follow their own retention rules.
>
> Read this supplement together with [school privacy notice title/version and approved location].

Unchecked affirmative choice, separate from login/account-linking and other school processing:

> I have read the optional-contact notice [version]. I agree that [school name]'s authorized admins may store and use the preferred contact name and phone number I provide for arranging my child's classes. I understand this is optional and I can withdraw through the privacy contact.

Offer **“Agree and provide details”** and **“Continue without contact details”** with equal access to the class workflow. Record only a real affirmative choice; no prechecked box or inferred consent. An admin recording a guardian's choice must first deliver the notice and record the choice actually given, not accept on their behalf.

### Parent/guardian supplement — Thai

> **ข้อมูลติดต่อเพิ่มเติมสำหรับประสานงานชั้นเรียน (ไม่บังคับ)**
>
> [ชื่อโรงเรียน] ขอชื่อที่ท่านต้องการให้เรียกและหมายเลขโทรศัพท์ เพื่อให้ผู้ดูแลโรงเรียนที่ได้รับอนุญาตติดต่อท่านเรื่องชั้นเรียนของบุตรหลาน การให้ข้อมูลนี้เป็นทางเลือก บุตรหลานยังเข้าเรียนและใช้บริการที่โรงเรียนเปิดให้ได้แม้ไม่ให้ข้อมูลนี้
>
> เฉพาะผู้ดูแลโรงเรียนที่ได้รับอนุญาตเท่านั้นที่ดูข้อมูลนี้ในแพลตฟอร์มได้ ครูและผู้ปกครองคนอื่นดูไม่ได้ ครูประจำชั้นเรียนคนปัจจุบันอาจเปิดลิงก์เชิญเข้ากลุ่ม LINE ของชั้นเรียนนั้นได้ แต่สิทธิ์นี้ไม่ทำให้ครูเห็นชื่อผู้ติดต่อหรือเบอร์โทรของท่านในระบบ การให้ข้อมูลนี้ไม่ใช่การสมัครเข้ากลุ่ม LINE หรืออนุญาตให้แพลตฟอร์มส่งข้อความ
>
> เราเก็บข้อมูลติดต่อเพิ่มเติมนี้ตาม [ระยะเวลาหรือเงื่อนไขการเก็บรักษาที่เจ้าของโรงเรียนอนุมัติ] หากต้องการถอนความยินยอมสำหรับวัตถุประสงค์นี้ แก้ไขข้อมูล ขอสำเนาข้อมูลของตนเอง หรือขอลบข้อมูล โปรดติดต่อ [ผู้ติดต่อด้านความเป็นส่วนตัวและช่องทางที่โรงเรียนอนุมัติ] เมื่อถอนความยินยอม เราจะหยุดใช้ข้อมูลเพื่อการติดต่อเพิ่มเติมนี้และนำข้อมูลติดต่อออกตามขั้นตอนการลบของโรงเรียน ส่วนข้อมูลชั้นเรียนและประวัติความยินยอม/การเข้าถึงขั้นต่ำที่ได้รับอนุมัติให้เก็บจะเป็นไปตามกฎการเก็บรักษาของข้อมูลแต่ละประเภท
>
> โปรดอ่านเอกสารนี้ร่วมกับ [ชื่อ รุ่น และแหล่งเผยแพร่ประกาศความเป็นส่วนตัวของโรงเรียน]

ช่องยืนยันที่ไม่เลือกไว้ล่วงหน้า และแยกจากการสร้าง/เชื่อมบัญชี:

> ข้าพเจ้าได้อ่านประกาศเรื่องข้อมูลติดต่อเพิ่มเติม [รุ่น] และยินยอมให้ผู้ดูแลที่ได้รับอนุญาตของ [ชื่อโรงเรียน] เก็บและใช้ชื่อผู้ติดต่อและหมายเลขโทรศัพท์ที่ข้าพเจ้าให้ เพื่อประสานงานชั้นเรียนของบุตรหลาน ข้าพเจ้าเข้าใจว่าไม่จำเป็นต้องให้ข้อมูลนี้ และถอนความยินยอมผ่านผู้ติดต่อด้านความเป็นส่วนตัวได้

ใช้ตัวเลือก **“ยินยอมและให้ข้อมูล”** และ **“ดำเนินการต่อโดยไม่ให้ข้อมูลติดต่อ”** โดยทั้งสองทางยังใช้งานชั้นเรียนได้ ผู้ดูแลต้องส่งประกาศและบันทึกคำตอบที่ผู้ปกครองให้จริง ห้ามยืนยันแทนหรือถือว่าการลงทะเบียนเรียนเป็นความยินยอมนี้

### Staff supplement — English / Thai

> **Optional work contact phone.** If you choose to provide a phone number, [school name]'s authorized admins will use it to contact you about current school work. Other teachers, pupils and parents cannot view it in this platform. We retain it under [approved staff-contact retention rule]. Contact [privacy contact] to correct or remove it, or request your records. This supplement is delivered with [staff notice title/version]; it does not change the other purposes or terms in that notice.

> **เบอร์โทรติดต่อเรื่องงาน (ไม่บังคับ)** หากท่านเลือกให้หมายเลขโทรศัพท์ ผู้ดูแลที่ได้รับอนุญาตของ [ชื่อโรงเรียน] จะใช้เพื่อติดต่อเรื่องงานปัจจุบันของโรงเรียน ครูคนอื่น นักเรียน และผู้ปกครองดูเบอร์นี้ในแพลตฟอร์มไม่ได้ เราเก็บข้อมูลตาม [กฎการเก็บข้อมูลติดต่อบุคลากรที่อนุมัติ] ติดต่อ [ผู้ติดต่อด้านความเป็นส่วนตัว] เพื่อแก้ไข นำข้อมูลออก หรือขอสำเนาข้อมูลของท่าน เอกสารนี้ส่งพร้อม [ชื่อและรุ่นประกาศสำหรับบุคลากร] และไม่เปลี่ยนวัตถุประสงค์หรือเงื่อนไขอื่นในประกาศนั้น

### Class-link handling acknowledgement — English / Thai

Admin, before saving: **“I confirm the school controls this invitation, it is for this class, and the current class teacher may access it. I will replace or remove it when its access changes.”**

ผู้ดูแลก่อนบันทึก: **“ข้าพเจ้ายืนยันว่าโรงเรียนควบคุมลิงก์เชิญนี้ ลิงก์ใช้สำหรับชั้นเรียนนี้ และครูประจำชั้นเรียนคนปัจจุบันมีสิทธิ์เปิดได้ ข้าพเจ้าจะเปลี่ยนหรือนำลิงก์ออกเมื่อสิทธิ์เข้าถึงเปลี่ยน”**

Teacher, beside Reveal/Open: **“For your assigned class only. Do not share outside the authorized class group. Report an exposed link or lost device to the school admin.”**

ข้อความข้างปุ่มแสดง/เปิดของครู: **“ใช้สำหรับชั้นเรียนที่ท่านได้รับมอบหมายเท่านั้น ห้ามส่งต่อนอกกลุ่มชั้นเรียนที่ได้รับอนุญาต หากลิงก์รั่วไหลหรืออุปกรณ์หาย ให้แจ้งผู้ดูแลโรงเรียน”**

## Adoption complete; prerequisites still needed

The scope and exact rule/notice wording are adopted; do not ask for the same approval again. Before collection, the Owner still supplies the school/privacy-contact placeholders, approved retention entries and adviser/process confirmation. Rule 37h also requires reviewed access/export/delete procedures, independent synthetic verification and a separate rollout decision. Contact/link fields remain unimplemented and off. The policy branch still needs Relief's exact-text verification and the Owner's merge; adoption alone is not a merge or cloud/real-data rollout approval.

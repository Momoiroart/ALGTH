Status: DRAFT r1 for the Owner and the school's PDPA adviser. Not approved, not delivered.

# Breach runbook (DATA_RULES rule 36)

The Owner approves this runbook before go/no-go 1 (rule 34). It applies from the first real-data file onward, not only after go-live.

## What counts as an incident
A real value where it should not be, or a leaked credential (rule 36). For example:
- a real value in git, TEAM_CHAT or another chat, a screenshot, a log, a test or fixture, or a review pack;
- a real value in an agent's tool output or transcript: the value has reached an AI provider abroad;
- a lost or stolen phone, PC or sign-in card; a card seen or photographed by someone else;
- a roster, comment or export sent to the wrong person or LINE group;
- a leaked password, key or CLI token;
- a breach on Supabase's side (under the DPA, Supabase must tell the school) or on Netlify's side.

When unsure, treat it as an incident and tell the Owner.

## First hour
1. **Stop.** Do not repeat the value: do not forward, screenshot, quote or paste it anywhere, including into an agent session.
2. **Tell the Owner at once:** 092 753 5000. An agent posts a one-line alert in TEAM_CHAT with no value, then stops the task.
3. **Remove it** (containment table below).
4. **Start the incident log.** Note the time the school learned of it: the 72-hour period runs from then (adviser question 11).

## Incident log
Kept by the Owner in [private log folder in D:/algth-realdata], never in the repo or chat. It describes values; it never copies them.

| Field | What to write |
| --- | --- |
| Number | INC-2026-001, INC-2026-002, ... |
| Time | When it happened (if known); when it was found; when the Owner was told; the 72-hour deadline |
| What | Kind of data and counts only, for example "display names of 1 class, <5 pupils". No values |
| Where | Git, chat, screenshot, log, test, transcript, device, card, credential, provider |
| Who | Who found it; who may have seen it; who handled it |
| Containment | What was removed, reset, frozen or rotated, and when |
| Decision | PDPC office notified or not; people affected told or not; the reasons; who decided and when |
| Follow-up | What changes so it does not happen again; date closed |

## Containment by kind
| Kind | Do now | Who |
| --- | --- | --- |
| Real value in git | Remove it from the working tree and from any commit that can still be changed. If it is in history, record the commit; the Owner decides how to clean it (no git remote exists; history is cleaned before any remote is added, rule 34) | Owner, agent |
| In TEAM_CHAT or a chat app | Delete or unsend the message; ask the recipients to delete it (template 4) | Sender, Owner |
| Screenshot or photo | Delete it from the device, its cloud photo backup and every chat it went to | The person, Owner |
| Log, test, fixture, review pack | Delete the file or the lines; re-run the canary test where one exists | Agent, Owner |
| Agent tool output or transcript | Delete the local transcript (`~/.claude/projects/...`, Codex session files) and log the incident | Owner |
| Lost phone or PC | An admin freezes the account the same day and signs out its sessions; the Owner decides about a remote wipe | Admin, Owner |
| Lost card, or card seen by others | Reset the password and make a new card in person; shred the old card if it turns up | Admin |
| Original or derived export leaked | Reset every LINE and LMS group invite link it holds | Owner, admins |
| Leaked password, key or token | See "Link and credential resets" | Owner, admin |
| Breach at Supabase or Netlify | Get the provider's details (under the DPA or terms); log it; make the 72-hour decision | Owner |

After go-live (6-19 Oct), if platform data leaked, the Owner also considers rollback, and staff access is frozen (MIGRATION_PLAN section 9).

## Link and credential resets
| What leaked | Reset | Who |
| --- | --- | --- |
| LINE or LMS group invite links (in an original or a derived export) | Reset every link the file holds; note the count | Owner, group admins |
| A teacher's password or card | Freeze the account or reset it; sign out its sessions; hand over a new card in person | Admin |
| An admin's password or MFA device | Change the password (16+ characters from a password manager); re-enrol MFA; sign out sessions; review the audit log since the leak | Owner |
| Production keys (for example the service-role key) | Freeze the affected accounts, sign out their sessions and rotate the keys. The key never lives on the school PC, in env files or on Netlify | Owner only |
| Supabase or Netlify CLI token | `supabase logout`, `netlify logout`, revoke the token in the dashboard, check that `supabase projects list` fails | Owner only |
| The hashing key for `person_refs` | Tell the Owner; plan a re-key with a reviewed script [open] | Owner, Claude, Relief |

## The 72-hour decision (s.37(4))
Within 72 hours of learning of the incident, the Owner decides, with the adviser where possible:

| Outcome | When | Action |
| --- | --- | --- |
| Log only | The incident is unlikely to put anyone's rights at risk [threshold: adviser question 11] | Record the reasons in the log |
| Notify the PDPC office | There is a risk to people's rights | File via [PDPC filing route and form]; template 1 |
| Also tell the people affected | The risk is high | Template 2 (parents) and template 3 (staff) |

Points to weigh: what data; how many people; whether children are involved; who received it; whether it could be misused; whether and how fast it was contained. Record the decision and its time. If the notice is late, record why.

## Afterwards
- Close the log entry with the follow-up.
- Fixes are reproduced on synthetic demo data, reviewed, and deployed by the Owner (MIGRATION_PLAN 8.6).
- TEAM_CHAT gets the incident number, the kind and counts only.

## Templates
Fields in {braces} are filled for each incident, offline, by the Owner; [brackets] once for the pack. The PDPC office may require its own form: the adviser confirms the current form and filing route; template 1 gathers the facts it will ask for.

### Template 1. Notification to the PDPC office
**ไทย**
> **เรื่อง** แจ้งเหตุการละเมิดข้อมูลส่วนบุคคล
> **เรียน** สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล
>
> Algorithmics Thailand ในฐานะผู้ควบคุมข้อมูลส่วนบุคคล ขอแจ้งเหตุการละเมิดข้อมูลส่วนบุคคลตามมาตรา 37 (4) แห่งพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 โดยมีรายละเอียดดังนี้
>
> 1. ผู้ควบคุมข้อมูลส่วนบุคคล: Algorithmics Thailand ที่อยู่ แอมพาร์ค จุฬา (I'm Park Chula) 353 Soi Chula 9 แขวงวังใหม่ เขตปทุมวัน กรุงเทพมหานคร 10330
> 2. ผู้ประสานงาน: [Owner's name and title] โทรศัพท์ 092 753 5000 อีเมล [privacy contact email]
> 3. เจ้าหน้าที่คุ้มครองข้อมูลส่วนบุคคล: [DPO]
> 4. วันและเวลาที่เกิดเหตุ: {วันเวลา หรือช่วงเวลาที่คาดว่าเกิดเหตุ}
> 5. วันและเวลาที่โรงเรียนทราบเหตุ: {วันเวลา}
> 6. ลักษณะของเหตุ: {สรุปสิ่งที่เกิดขึ้น เช่น ส่งข้อมูลผิดกลุ่ม อุปกรณ์สูญหาย หรือรหัสผ่านรั่วไหล}
> 7. ข้อมูลส่วนบุคคลที่เกี่ยวข้อง: {ประเภทข้อมูล เช่น ชื่อที่แสดงของนักเรียน คลาสที่เรียน การเข้าเรียน ความเห็นของครู อีเมลเข้าสู่ระบบของครู}
> 8. จำนวนเจ้าของข้อมูลที่ได้รับผลกระทบโดยประมาณ: ครูและเจ้าหน้าที่ {จำนวน} คน นักเรียนซึ่งเป็นผู้เยาว์ {จำนวน} คน
> 9. ผลกระทบที่อาจเกิดขึ้นต่อเจ้าของข้อมูล: {ความเสี่ยง}
> 10. มาตรการที่ดำเนินการแล้วเพื่อระงับหรือลดผลกระทบ: {สิ่งที่ลบ รีเซ็ต ระงับ หรือเปลี่ยนกุญแจ พร้อมวันเวลา}
> 11. มาตรการที่จะดำเนินการต่อไป รวมถึงการแจ้งเจ้าของข้อมูล: {รายละเอียด}
> 12. ผู้ประมวลผลข้อมูลส่วนบุคคลที่เกี่ยวข้อง (ถ้ามี): {ชื่อผู้ให้บริการ}
> 13. เหตุผลกรณีแจ้งเกินกว่า 72 ชั่วโมงนับแต่ทราบเหตุ (ถ้ามี): {เหตุผล}
>
> จึงเรียนมาเพื่อโปรดทราบ
>
> ขอแสดงความนับถือ
> [Owner's name and title]
> Algorithmics Thailand
> {วันที่}

**English**
> **Subject:** Notification of a personal data breach
> **To:** Office of the Personal Data Protection Committee
>
> Algorithmics Thailand, as data controller, notifies a personal data breach under s.37(4) of the Personal Data Protection Act B.E. 2562:
>
> 1. Controller: Algorithmics Thailand, I'm Park Chula, 353 Soi Chula 9, Wang Mai, Pathum Wan, Bangkok 10330
> 2. Contact: [Owner's name and title], 092 753 5000, [privacy contact email]
> 3. Data protection officer: [DPO]
> 4. Date and time of the incident: {date and time, or the likely period}
> 5. Date and time the school learned of it: {date and time}
> 6. What happened: {short summary, for example data sent to the wrong group, a lost device, a leaked password}
> 7. Personal data involved: {categories, for example pupils' display names, classes, attendance, teacher comments, teachers' login emails}
> 8. Approximate number of people affected: staff {number}; pupils, who are minors, {number}
> 9. Likely effect on them: {risk}
> 10. Steps already taken to stop or limit it: {what was removed, reset, frozen or rotated, with times}
> 11. Next steps, including telling the people affected: {details}
> 12. Processor involved, if any: {provider}
> 13. If notified more than 72 hours after the school learned of it, the reason: {reason}
>
> Yours faithfully,
> [Owner's name and title], Algorithmics Thailand
> {date}

### Template 2. People affected: parents
**ไทย**
> **เรื่อง** แจ้งเหตุเกี่ยวกับข้อมูลส่วนบุคคลของบุตรหลาน
> **เรียน** ท่านผู้ปกครอง
>
> โรงเรียนขอเรียนแจ้งด้วยความเสียใจว่า เมื่อวันที่ {วันที่} ได้เกิดเหตุ {อธิบายเหตุการณ์ด้วยภาษาที่เข้าใจง่าย} ซึ่งเกี่ยวข้องกับข้อมูลของบุตรหลานของท่าน ได้แก่ {ประเภทข้อมูล}
>
> ทันทีที่ทราบเหตุ โรงเรียนได้{สิ่งที่ดำเนินการแล้ว} และจะ{สิ่งที่จะดำเนินการต่อ} เพื่อป้องกันไม่ให้เกิดเหตุเช่นนี้อีก {ใส่เฉพาะเมื่อเป็นความจริง: ข้อมูลที่เกี่ยวข้องไม่มีนามสกุล ที่อยู่ เบอร์โทรศัพท์ หรือข้อมูลการชำระเงิน}
>
> ท่านอาจพิจารณา{สิ่งที่ผู้ปกครองทำได้ เช่น ระมัดระวังข้อความหรือการติดต่อที่อ้างชื่อโรงเรียนหรือชื่อบุตรหลานของท่าน}
>
> โรงเรียนขออภัยเป็นอย่างยิ่งในเหตุที่เกิดขึ้น หากท่านมีข้อสงสัยหรือประสงค์จะใช้สิทธิเกี่ยวกับข้อมูลของบุตรหลาน โปรดติดต่อ [Owner's name and title] โทรศัพท์ 092 753 5000 อีเมล [privacy contact email] ทั้งนี้ ท่านมีสิทธิร้องเรียนต่อสำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) ทาง [PDPC office contact channel]
>
> ขอแสดงความนับถือ
> Algorithmics Thailand
> {วันที่}

**English**
> **Subject:** An incident involving your child's personal data
>
> Dear parents,
>
> We are sorry to tell you that on {date} {plain description of what happened}. It involved your child's {categories of data}.
>
> As soon as we learned of it, we {what was done}, and we will {next steps} so that it does not happen again. {Only if true: The data involved did not include surnames, addresses, phone numbers or payment details.}
>
> You may wish to {what parents can do, for example be careful with messages or calls that use the school's or your child's name}.
>
> We apologise. For questions, or to use your rights over your child's data, contact [Owner's name and title]: 092 753 5000, [privacy contact email]. You may also complain to the PDPC Office: [PDPC office contact channel].
>
> Yours sincerely,
> Algorithmics Thailand
> {date}

### Template 3. People affected: staff
**ไทย**
> **เรื่อง** แจ้งเหตุเกี่ยวกับข้อมูลส่วนบุคคลของท่าน
> **เรียน** {ชื่อที่แสดง}
>
> โรงเรียนขอเรียนแจ้งว่า เมื่อวันที่ {วันที่} ได้เกิดเหตุ {อธิบายเหตุการณ์} ซึ่งเกี่ยวข้องกับข้อมูลของท่าน ได้แก่ {ประเภทข้อมูล}
>
> โรงเรียนได้{สิ่งที่ดำเนินการแล้ว เช่น ระงับบัญชีชั่วคราว ให้ออกจากระบบทุกอุปกรณ์ หรือรีเซ็ตรหัสผ่าน} และจะ{สิ่งที่จะดำเนินการต่อ}
>
> สิ่งที่ขอให้ท่านดำเนินการ: {เช่น รับบัตรเข้าระบบใบใหม่ด้วยตนเองที่สาขา แล้วตั้งรหัสผ่านใหม่ และหากท่านใช้รหัสผ่านเดียวกันกับบริการอื่น โปรดเปลี่ยนรหัสผ่านของบริการนั้นด้วย}
>
> โรงเรียนขออภัยในเหตุที่เกิดขึ้น หากมีข้อสงสัย โปรดติดต่อ [Owner's name and title] โทรศัพท์ 092 753 5000 อีเมล [privacy contact email] ทั้งนี้ ท่านมีสิทธิร้องเรียนต่อสำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) ทาง [PDPC office contact channel]
>
> ขอแสดงความนับถือ
> Algorithmics Thailand
> {วันที่}

**English**
> **Subject:** An incident involving your personal data
>
> Dear {display name},
>
> On {date} {what happened}. It involved your {categories of data}.
>
> We have {what was done, for example frozen the account for now, signed it out on every device, reset the password}, and we will {next steps}.
>
> Please {what the person should do, for example collect a new sign-in card in person at your branch and set a new password; if you used the same password elsewhere, change it there too}.
>
> We apologise. For questions, contact [Owner's name and title]: 092 753 5000, [privacy contact email]. You may also complain to the PDPC Office: [PDPC office contact channel].
>
> Yours sincerely,
> Algorithmics Thailand
> {date}

### Template 4. Request to delete a misdirected message
**ไทย**
> เรียนทุกท่าน
>
> {ข้อความ / ภาพ} ที่ส่งเข้ามาในกลุ่มนี้เมื่อ {วันเวลา} เป็นการส่งผิดโดยไม่ได้ตั้งใจ และมีข้อมูลส่วนบุคคลของผู้อื่น ขอความกรุณาทุกท่านลบ{ข้อความ / ภาพ}ดังกล่าวออกจากเครื่องของท่าน รวมถึงอัลบั้มภาพและแชตที่อาจส่งต่อไปแล้ว และงดส่งต่อ ขอขอบพระคุณที่ให้ความร่วมมือ
>
> Algorithmics Thailand

**English**
> Dear all,
>
> The {message / image} posted in this group at {date and time} was sent by mistake and contains other people's personal data. Please delete it from your device, including your photo album and any chat you may have forwarded it to, and do not share it further. Thank you for your help.
>
> Algorithmics Thailand

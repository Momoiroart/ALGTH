# R19 acceptance preparation / เตรียมการตรวจรับ R19

**1 October 2026 — fictional preparation only; real acceptance pending.**
**1 ตุลาคม 2569 — เตรียมด้วยข้อมูลสมมติเท่านั้น ยังไม่ผ่านการตรวจรับข้อมูลจริง**

This document defines the comparison to agree before any real reconciliation. It provides fictional examples and an empty Owner worksheet. It does not implement a parser, reconciliation CLI, calculation engine, import or payroll switch.

เอกสารนี้กำหนดข้อตกลงที่ต้องยืนยันก่อนเทียบข้อมูลจริง พร้อมตัวอย่างสมมติและแบบตรวจรับเปล่าสำหรับ Owner ยังไม่มีตัวอ่านไฟล์ เครื่องมือกระทบยอด เครื่องคำนวณ การนำเข้าข้อมูล หรือการเปิดจ่ายเงินจริง

## 1. Keep the two tracks separate / แยกงานสองส่วน

| Track / งาน | Source and purpose / แหล่งข้อมูลและเป้าหมาย | Acceptance / การตรวจรับ |
| --- | --- | --- |
| **R19 — September 2026 (2569)** | Owner-held old/Classbook per-teacher reference totals versus an agreed historical calculation for the same teachers and period. / ยอดอ้างอิงรายครูเดือนกันยายนจากระบบเดิมที่ Owner เก็บไว้ เทียบกับการคำนวณย้อนหลังตามครูและงวดเดียวกัน | Private facts, mapping, rules and real comparison remain pending. / ยังรอข้อมูลจริง การจับคู่ กติกา และผลเทียบจริง |
| **R18 — post-cutover export** | Approved platform logs, stored approval amounts and payable flags, filtered by Bangkok teaching date. / บันทึกที่อนุมัติแล้ว ยอดและสิทธิการจ่ายที่บันทึกตอนอนุมัติ กรองตามวันที่สอนเวลาไทย | Export implementation exists; actual payroll-person handover and acceptance remain pending. / มีระบบส่งออกแล้ว ยังรอส่งมอบและตรวจรับกับผู้ทำเงินเดือนจริง |

R18 excludes imported-history sessions and never recalculates an approval snapshot from current rates. History import is deferred, so the R18 export cannot supply the September R19 baseline. An R19 comparison must not require importing history into payable platform records.

R18 ไม่รวมคาบที่นำเข้าจากประวัติเดิม และไม่คำนวณยอดที่อนุมัติใหม่ด้วยอัตราปัจจุบัน งานนำเข้าประวัติยังเลื่อนไว้ จึงใช้ไฟล์ R18 เป็นฐานเดือนกันยายนของ R19 ไม่ได้ และไม่ควรนำเข้าประวัติเป็นรายการที่จ่ายซ้ำเพื่อทำ R19

R18 selects only approved logs; imported log statuses and imported sessions are excluded. Selection uses the Bangkok date of the session start. A selected date range must fit one existing half-month pay period; a partial range retains that full period's start/end/payday metadata.

R18 เลือกเฉพาะบันทึกที่อนุมัติแล้ว ไม่รวมบันทึกหรือคาบที่นำเข้าจากประวัติ เลือกตามวันที่เริ่มคาบในเวลาไทย ช่วงวันที่เลือกต้องอยู่ภายในงวดครึ่งเดือนเดียว แม้เลือกเพียงบางวัน ข้อมูลงวดและวันจ่ายยังเป็นงวดเต็มตามระบบเดิม

The accepted launch plan is conditional **14 October, operations first**. This preparation changes no payroll deadline. The old 9 October export / 12 October handover belongs to the historical 6 October launch schedule; revised handover dates need the Owner's decision. Do not silently change the existing 16 October payday or 27 October 23:59 late-form cutoff. The existing library's half-month metadata is not approval of a revised operational schedule.

แผนที่รับแล้วคือเริ่มงานฝ่ายปฏิบัติการวันที่ **14 ตุลาคมโดยมีเงื่อนไข** เอกสารนี้ไม่เปลี่ยนกำหนดเงินเดือน วันส่งออก 9 ตุลาคมและส่งมอบ 12 ตุลาคมอยู่ในแผนเดิมที่เริ่ม 6 ตุลาคม วันส่งมอบใหม่ต้องให้ Owner ตัดสินใจ ห้ามเปลี่ยนวันจ่าย 16 ตุลาคมหรือกำหนดส่งฟอร์มย้อนหลัง 27 ตุลาคม 23:59 โดยอัตโนมัติ ข้อมูลงวดครึ่งเดือนในไลบรารีไม่ใช่การอนุมัติตารางปฏิบัติงานใหม่

## 2. Comparison contract / ข้อตกลงการเทียบ

| Requirement / ข้อกำหนด | Proposed preparation contract / ข้อตกลงสำหรับเตรียมงาน |
| --- | --- |
| Identity / ครู | Owner approves the old-teacher-to-platform mapping privately. Never match by fuzzy names, email similarity or row order. / Owner ยืนยันการจับคู่ครูระบบเดิมกับครูในแพลตฟอร์มแบบส่วนตัว ไม่จับคู่จากชื่อคล้าย อีเมลคล้าย หรือลำดับแถว |
| Period / งวด | Confirm whether September references are monthly or half-monthly before comparison. Compare the same explicit start/end dates. Never divide a monthly total into two equal halves. / ยืนยันก่อนว่ายอดกันยายนเป็นทั้งเดือนหรือครึ่งเดือน แล้วเทียบวันเริ่มและสิ้นสุดเดียวกัน ห้ามแบ่งยอดเดือนเป็นสองครึ่งเท่า ๆ กัน |
| Teaching date / วันที่สอน | Use teaching time in Asia/Bangkok (UTC+7), not submission or approval time. An unreadable date is a blocker. / ใช้เวลาสอนใน Asia/Bangkok (UTC+7) ไม่ใช่เวลาส่งหรืออนุมัติ วันที่อ่านไม่ได้ต้องหยุดตรวจรับ |
| Amount / จำนวนเงิน | Fictional examples use integer cents (100 cents = ฿1). Real source precision, rounding order and tolerance remain Owner decisions. / ตัวอย่างสมมติใช้หน่วยหนึ่งในร้อยบาท (100 หน่วย = ฿1) ความละเอียด ลำดับการปัด และค่าคลาดเคลื่อนของข้อมูลจริงยังรอ Owner |
| Historical rules / กติกาย้อนหลัง | Confirm rate coverage, effective dates, duration, attendance, English/TA/mixed-course handling and class/pay kind interpretation. An unpriced record differs from an amount whose rule is unconfirmed. / ยืนยันอัตรา วันที่มีผล ระยะเวลา ผู้มาเรียน ภาษาอังกฤษ TA คอร์สผสม และชนิดคลาส/ชนิดค่าตอบแทน รายการไม่มีราคาแยกจากรายการมียอดแต่กติกายังไม่ยืนยัน |
| Completeness / ความครบถ้วน | Every compared teacher and period must be mapped, unique, priced and governed by confirmed rules. Missing, duplicate or incompatible records block the comparison; unavailable totals are **null**, never zero. / ครูและงวดต้องจับคู่ได้ ไม่ซ้ำ มีราคา และมีกติกายืนยัน รายการขาด ซ้ำ หรืองวดไม่ตรงต้องหยุดเทียบ ยอดที่เทียบไม่ได้เป็น **null** ไม่ใช่ศูนย์ |
| Per-teacher result / ผลรายครู | Compare each agreed teacher separately. A zero school-wide net difference does not pass when teachers differ. / เทียบแยกรายครู ยอดต่างรวมทั้งโรงเรียนเป็นศูนย์ไม่ถือว่าผ่านหากยอดรายครูต่าง |
| R18 snapshot / ยอด R18 | Use stored approved amounts and eligibility; never substitute the historical calculation or current rates. A positive nonpayable snapshot contributes zero to the payable total. / ใช้ยอดและสิทธิที่บันทึกตอนอนุมัติ ไม่แทนด้วยการคำนวณย้อนหลังหรืออัตราปัจจุบัน ยอดบวกที่ไม่มีสิทธิจ่ายไม่รวมยอดที่จ่ายได้ |
| Acceptance / การตรวจรับ | Real R19 requires Owner/payroll-person review, resolved differences and complete confirmed rates. This document and every fixture keep `readyForOfficialPay: false`; shadow pay and unlocked periods remain. / R19 จริงต้องมี Owner และผู้ทำเงินเดือนตรวจ แก้ข้อแตกต่าง และยืนยันอัตราครบ เอกสารและทุกกรณีสมมติคง `readyForOfficialPay: false` ยังใช้ยอดเงาและไม่ล็อกงวด |

The [pay library](../../platform/packages/pay/src/index.ts) records observed, **provisional** SalaryRevision rules. Its `computeSessionPay`, `periodTotal` and `payPeriodFor` provide existing contracts, not proof that all courses or historical dates have confirmed rates. `sessions.kind` and `pay_kind` have different meanings and must not be mapped blindly. No rate or policy is invented here.

[ไลบรารีค่าตอบแทน](../../platform/packages/pay/src/index.ts) บันทึกกติกาที่พบใน SalaryRevision ซึ่งยังเป็น **กติกาชั่วคราว** ฟังก์ชัน `computeSessionPay`, `periodTotal` และ `payPeriodFor` เป็นข้อตกลงของระบบปัจจุบัน ไม่ได้พิสูจน์ว่าอัตราทุกคอร์สหรือทุกช่วงอดีตยืนยันแล้ว `sessions.kind` และ `pay_kind` มีความหมายต่างกัน ห้ามจับคู่โดยเดา เอกสารนี้ไม่สร้างอัตราหรือนโยบายใหม่

The current engine rounds each computed session amount to two decimals, then `periodTotal` sums eligible session amounts and rounds the total. The integer-cent examples below do not change that implementation or adopt it as the historical reference's rounding policy.

เครื่องคำนวณปัจจุบันปัดยอดแต่ละคาบเป็นสองตำแหน่ง แล้ว `periodTotal` รวมเฉพาะคาบที่เข้าเกณฑ์และปัดยอดรวม ตัวอย่างจำนวนเต็มหน่วยย่อยด้านล่างไม่เปลี่ยนวิธีนี้ และไม่ได้ยืนยันว่าเป็นกติกาปัดยอดของข้อมูลอ้างอิงย้อนหลัง

## 3. Fictional fixture contract / ข้อตกลงชุดข้อมูลสมมติ

Tracked input: [r19-preparation.json](../../platform/tests/review/fixtures/r19-preparation.json). It contains **eight cases, only fictional labels and stored/example amounts**, with no real identity, rate, source file, contact or credential. These are not payroll rates and are not calculations from SalaryRevision.

ไฟล์ที่เก็บใน git: [r19-preparation.json](../../platform/tests/review/fixtures/r19-preparation.json) มี **แปดกรณี ใช้รหัสสมมติและยอดตัวอย่างเท่านั้น** ไม่มีตัวตนจริง อัตราจริง ไฟล์จริง ช่องทางติดต่อ หรือรหัสผ่าน ยอดเหล่านี้ไม่ใช่อัตราค่าตอบแทนและไม่ได้คำนวณจาก SalaryRevision

The fixed schema is `schemaVersion: 1`, `scope: fictional-preparation-only`, `currency: THB`, `amountUnit: integer-cents`, with `readyForOfficialPay: false` globally and per case. Each case includes bilingual copy, one track, a stated example period/policy, fictional records and independently checkable expected codes/counts.

รูปแบบตายตัวคือ `schemaVersion: 1`, `scope: fictional-preparation-only`, `currency: THB`, `amountUnit: integer-cents` และ `readyForOfficialPay: false` ทั้งชุดและทุกกรณี แต่ละกรณีมีข้อความสองภาษา ประเภทงาน งวดและกติกาตัวอย่าง แถวสมมติ พร้อมรหัสผลและจำนวนที่ตรวจซ้ำได้

| Field / ฟิลด์ | Meaning / ความหมาย |
| --- | --- |
| `rowKey`, teacher keys | Fictional comparison labels only; a repeated `rowKey` is a duplicate beyond its first occurrence. / รหัสสมมติเท่านั้น `rowKey` ที่ซ้ำหลังครั้งแรกนับเป็นรายการซ้ำ |
| `referenceCents` | Fictional historical reference; R18 has no historical reference. / ยอดอ้างอิงย้อนหลังสมมติ R18 ไม่มียอดอ้างอิงย้อนหลัง |
| `calculatedCents` | Fictional R19 candidate result supplied for comparison, not calculated by this fixture. Must be null on the R18 track. / ผลคำนวณ R19 สมมติที่ให้มาเพื่อเทียบ ชุดนี้ไม่ได้คำนวณเอง ต้องเป็น null ในงาน R18 |
| `storedCents` | Fictional R18 approved snapshot. Must be null on the R19 track. / ยอด R18 สมมติที่บันทึกตอนอนุมัติ ต้องเป็น null ในงาน R19 |
| `confirmedRules` | Confirmation flag for the fictional case only; never confirmation of a real rate. / สถานะยืนยันในกรณีสมมติเท่านั้น ไม่ใช่การยืนยันอัตราจริง |
| `comparisonPeriodStart/End` | Candidate record's period, checked against the case's reference period. / งวดของแถวยอดคำนวณหรือยอดบันทึก เทียบกับงวดอ้างอิงของกรณี |
| `unpricedRecords` / `unconfirmedRuleRecords` | Missing candidate amount versus unconfirmed governing rule; distinct counts. / จำนวนแถวไม่มียอด เทียบกับแถวที่กติกายังไม่ยืนยัน แยกนับ |
| `referenceCents`, `calculatedCents`, `differenceCents` in `expected` | Comparable R19 totals only; null when incomplete or on the R18 track. Difference = calculated minus reference. / ยอดรวม R19 ที่เทียบได้เท่านั้น เป็น null เมื่อข้อมูลไม่ครบหรือเป็นงาน R18 ผลต่าง = ยอดคำนวณลบยอดอ้างอิง |
| `snapshotPayableCents` | R18-only sum of payable stored amounts; null for R19. / ยอดรวมที่จ่ายได้จากยอดบันทึก R18 เท่านั้น เป็น null สำหรับ R19 |
| `comparedTeachers` / `matchedTeachers` / `mismatchedTeachers` | Unique mapped teacher pairs after all completeness checks; all zero for a blocked incomplete case, not evidence of a match. / จำนวนคู่ครูไม่ซ้ำหลังผ่านการตรวจความครบ เมื่อข้อมูลไม่ครบทั้งหมดเป็นศูนย์ ไม่ได้หมายถึงยอดตรงกัน |
| `casePass` | True only for a complete matching fictional R19 comparison under the stated **example-only zero-tolerance policy**. False for an R18-only case because no R19 comparison applies. / true เฉพาะ R19 สมมติที่ครบและตรงภายใต้ **กติกาตัวอย่างที่ไม่ยอมรับผลต่าง** กรณี R18 เป็น false เพราะไม่มีการเทียบ R19 |

Missing maps, duplicate rows, missing amounts, unconfirmed rules or incompatible periods make all R19 comparison totals unavailable. The offset case has complete inputs, so its aggregate difference is legitimately zero while two teachers still mismatch. `payableRecords`/`nonpayableRecords` count flags, not amount completeness. A missing amount is never converted to zero.

การจับคู่ขาด แถวซ้ำ ไม่มียอด กติกาไม่ยืนยัน หรืองวดไม่ตรง ทำให้ยอดรวม R19 เทียบไม่ได้ทั้งหมด ส่วนกรณีผลต่างหักล้างกันมีข้อมูลครบ จึงได้ผลต่างรวมศูนย์จริงแต่ยังมีครูสองคนยอดต่าง `payableRecords`/`nonpayableRecords` นับตามสถานะสิทธิจ่าย ไม่ใช่ความครบของยอด ห้ามแปลงยอดที่ขาดเป็นศูนย์

| Case / กรณี | Fixed expected code(s) / รหัสผล | Key expectation / ผลที่ต้องเห็น |
| --- | --- | --- |
| `exact-match` / ยอดตรง | `matched` | One mapped teacher, 12,535 cents each, fictional comparison passes. / ครูหนึ่งคู่ ยอดฝ่ายละ 12,535 หน่วย กรณีสมมติผ่าน |
| `offset-net-zero` / ผลต่างหักล้าง | `teacher-amount-mismatch`, `net-zero-not-a-pass` | Two teachers differ by +100 and -100 cents; aggregate difference 0, comparison fails. / ครูสองคนต่าง +100 และ -100 หน่วย ผลต่างรวม 0 แต่ไม่ผ่าน |
| `missing-map` / จับคู่ไม่ครบ | `teacher-map-missing` | One unmapped record; totals null and zero compared teachers. / หนึ่งแถวจับคู่ไม่ได้ ยอดรวม null ยังไม่มีคู่ที่เทียบ |
| `duplicate-row` / แถวซ้ำ | `duplicate-record` | One duplicate beyond the first; totals null. / ซ้ำหนึ่งแถวหลังครั้งแรก ยอดรวม null |
| `unpriced-and-unconfirmed` / ไม่มีราคาและยังไม่ยืนยัน | `amount-unavailable`, `rule-unconfirmed` | One missing amount and one separately unconfirmed rule; totals null. / ไม่มียอดหนึ่งแถวและกติกาไม่ยืนยันอีกหนึ่งแถว ยอดรวม null |
| `exact-cents` / รวมหน่วยย่อยตรง | `matched` | 10 + 20 cents = 30 cents for one teacher; no floating point amount calculation. / 10 + 20 หน่วย = 30 หน่วยสำหรับครูหนึ่งคน ไม่คำนวณจำนวนเงินด้วยทศนิยมลอยตัว |
| `bangkok-half-month-boundary` / รอยต่องวดเวลาไทย | `period-mismatch` | 15 Sep 17:30 UTC is 16 Sep 00:30 Bangkok: second half, payday 1 Oct in the existing contract. It cannot be compared with a first-half reference. / 15 ก.ย. 17:30 UTC คือ 16 ก.ย. 00:30 ไทย อยู่ครึ่งหลัง วันจ่ายตามข้อตกลงเดิมคือ 1 ต.ค. เทียบกับอ้างอิงครึ่งแรกไม่ได้ |
| `r18-positive-nonpayable` / R18 ยอดบวกที่ไม่มีสิทธิจ่าย | `r18-positive-nonpayable-excluded` | Stored 4,200 cents marked nonpayable is excluded; one payable 12,535-cent snapshot produces 12,535 cents. No September comparison. / ยอดบันทึก 4,200 หน่วยที่ไม่จ่ายต้องไม่รวม ยอดที่จ่ายได้ 12,535 หน่วยรวมเป็น 12,535 หน่วย ไม่ได้เทียบกันยายน |

## 4. Blank Owner acceptance worksheet / แบบตรวจรับเปล่าสำหรับ Owner

**Do not fill this tracked copy with real values.** Complete a private copy outside the repository under [DATA_RULES](../DATA_RULES.md). Only the Owner/named admin sees real totals, teacher identities, mappings and source files. Agent handoffs carry permitted aggregate counts and fixed problem codes only, without per-person amounts or identifiers; apply the rules' small-count suppression. Never send completed worksheets, source rows or production screenshots into chat or review packs.

**ห้ามกรอกข้อมูลจริงในสำเนาที่อยู่ใน git นี้** ให้กรอกสำเนาส่วนตัวนอกโครงการตาม [DATA_RULES](../DATA_RULES.md) มีเพียง Owner/ผู้ดูแลที่ระบุชื่อเท่านั้นที่เห็นยอดจริง ตัวตนครู การจับคู่ และไฟล์ต้นทาง ส่งให้ agent ได้เฉพาะจำนวนรวมและรหัสปัญหาที่อนุญาต ไม่แยกยอดหรือรหัสรายคน และปิดบังจำนวนย่อยตามกฎ ห้ามส่งแบบที่กรอกแล้ว แถวต้นทาง หรือภาพ production เข้าแชตหรือชุดรีวิว

| Owner decision / สิ่งที่ Owner ต้องยืนยัน | Private answer / คำตอบส่วนตัว | Status / สถานะ |
| --- | --- | --- |
| Reference source, version, provenance and whole-file checksum / แหล่งอ้างอิง รุ่น ที่มา และ checksum ทั้งไฟล์ | ____________________ | Pending / รอ |
| September monthly or half-month basis; exact start/end / กันยายนทั้งเดือนหรือครึ่งเดือน วันเริ่ม/สิ้นสุด | ____________________ | Pending / รอ |
| Approved identity map and reviewer / การจับคู่ตัวตนที่ยืนยันและผู้ตรวจ | ____________________ | Pending / รอ |
| Historical rate coverage/effective dates and missing-course decisions / อัตราย้อนหลัง วันที่มีผล และคอร์สที่ยังขาด | ____________________ | Pending / รอ |
| Duration, attendance, language, TA, mixed-course and kind interpretation / การตีความระยะเวลา ผู้มาเรียน ภาษา TA คอร์สผสม และชนิด | ____________________ | Pending / รอ |
| Source precision, rounding order and tolerance / ความละเอียดต้นทาง ลำดับการปัด และผลต่างที่ยอมรับ | ____________________ | Pending / รอ |
| Comparable teachers/records and unresolved discrepancy counts / จำนวนครูและแถวที่เทียบได้และปัญหาที่ยังไม่แก้ | ____________________ | Pending / รอ |
| Private per-teacher reference/candidate/difference report reviewed / ตรวจรายงานยอดอ้างอิง ยอดคำนวณ และผลต่างรายครูแบบส่วนตัว | ____________________ | Pending / รอ |
| Payroll person and approved delivery channel / ผู้ทำเงินเดือนและช่องทางส่งที่อนุมัติ | ____________________ | Pending / รอ |
| R18 period, export/handover dates and actual receipt / งวด R18 วันส่งออก/ส่งมอบ และการรับจริง | ____________________ | Pending / รอ |
| Payday, late-form cutoff and handling of late/unpriced reports / วันจ่าย กำหนดฟอร์มย้อนหลัง และวิธีจัดการรายงานช้า/ไม่มีราคา | ____________________ | Pending / รอ |
| Owner R19 acceptance decision, date and payroll-person acknowledgement / การตัดสินใจตรวจรับ R19 วันที่ และการรับทราบของผู้ทำเงินเดือน | ____________________ | Pending / รอ |
| Separate approval for any later official-pay/period-lock change / อนุมัติแยกก่อนเปลี่ยนไปจ่ายจริงหรือล็อกงวด | ____________________ | Not requested / ยังไม่ได้ขอ |

**Current status: preparation only; R18 handover pending; real R19 pending; shadow pay retained; periods unlocked.** Completing the fictional examples does not fill this worksheet or authorize a payment, lock, rate update, history import or cloud operation. Privacy/legal/purge work remains paused by the Owner; applicable prerequisites are not waived or reopened here.

**สถานะปัจจุบัน: เตรียมงานเท่านั้น ยังรอส่งมอบ R18 และตรวจ R19 จริง ใช้ยอดเงาและไม่ล็อกงวด** ตัวอย่างสมมติที่ผ่านไม่ได้กรอกแบบนี้แทน และไม่อนุมัติการจ่าย ล็อก เปลี่ยนอัตรา นำเข้าประวัติ หรือดำเนินการ cloud งาน privacy/กฎหมาย/purge ยังพักตาม Owner ข้อกำหนดที่เกี่ยวข้องไม่ได้ยกเว้นและเอกสารนี้ไม่ได้เริ่มงานนั้นใหม่

## 5. Four review steps / จุดตรวจสี่ขั้น

These are review-only panels, not a new platform feature. The root capture task uses the existing review harness and [review-deck standard](../REVIEW_DECK_STANDARD.md): numbered steps, TH/EN and PC/tablet/phone images, pack-specific accounts and verified source/build evidence. Capture and artifact checks are pending until reported; screenshots do not prove actual reconciliation.

เป็นแผงสำหรับรีวิวเท่านั้น ไม่ใช่ฟังก์ชันใหม่ในแพลตฟอร์ม งานจับภาพของ root ใช้ระบบรีวิวเดิมและ [มาตรฐานชุดรีวิว](../REVIEW_DECK_STANDARD.md): ขั้นที่มีหมายเลข ภาษาไทย/อังกฤษ ภาพ PC/tablet/phone บัญชีในชุดนั้น และหลักฐาน source/build ที่ตรวจแล้ว การจับภาพและตรวจ artifact ยังรอรายงาน ภาพไม่พิสูจน์การกระทบยอดจริง

1. **Scope and period / ขอบเขตและงวด:** see September R19 beside post-cutover R18. Expect clearly separate inputs and pending real acceptance. / เห็น R19 กันยายนคู่กับ R18 หลังเริ่มระบบ แยกข้อมูลและระบุรอการตรวจรับจริงชัดเจน
2. **Exact fictional examples / ตัวอย่างสมมติที่ตรง:** inspect one matched teacher, 12,535 cents and exact 10 + 20 = 30 cents. Expect the fictional policy label and official readiness false. / ตรวจครูหนึ่งคู่ยอดตรง 12,535 หน่วย และ 10 + 20 = 30 หน่วย มีป้ายกติกาสมมติและยังไม่พร้อมจ่ายจริง
3. **Blocking cases / กรณีที่ต้องหยุด:** inspect zero net difference with two teacher mismatches, unavailable totals on incomplete inputs and the Bangkok boundary. Expect separate counts; full fixed codes and null fields are in `preparation.json`. R18 nonpayable exclusion appears in step 2. / ตรวจผลต่างรวมศูนย์แต่ครูสองคนยอดต่าง ยอดที่เทียบไม่ได้เมื่อข้อมูลไม่ครบ และรอยต่องวดเวลาไทย จำนวนปัญหาแยกกัน รหัสเต็มและช่อง null อยู่ใน `preparation.json` ส่วนยอด R18 ที่ไม่จ่ายอยู่ขั้น 2
4. **Owner worksheet / แบบตรวจรับ Owner:** inspect empty fields and pending real decisions. Expect shadow pay and unlocked periods to remain; no completed or official-pay claim. / ตรวจช่องว่างและการตัดสินใจจริงที่ยังรอ ยังคงยอดเงาและไม่ล็อกงวด ไม่อ้างว่าเสร็จหรือจ่ายจริงแล้ว

## 6. Local review access / เข้าดูระบบทดสอบในเครื่อง

Live app: <http://127.0.0.1:5175/login>. All accounts below are **public local synthetic accounts**, password `LocalDemo!2026`. Availability/sign-in evidence must be explicitly dated by the delivered pack; this document records no new sign-in. Hosted accounts and real payroll acceptance are unavailable/unverified here. Never use these passwords in cloud or production.

แอปในเครื่อง: <http://127.0.0.1:5175/login> บัญชีด้านล่างเป็น **บัญชีสมมติในเครื่องที่เปิดเผยได้** รหัสผ่าน `LocalDemo!2026` ชุดรีวิวที่ส่งต้องระบุวันที่ตรวจบัญชี เอกสารนี้ไม่ได้ตรวจลงชื่อเข้าใช้ใหม่ บัญชี hosted และการตรวจรับเงินเดือนจริงยังไม่มีหลักฐานในงานนี้ ห้ามใช้รหัสนี้ใน cloud หรือ production

| Role / บทบาท | Login choice / ตัวเลือก | Username/email / บัญชี | Inspect / สิ่งที่ดู |
| --- | --- | --- | --- |
| Student / นักเรียน | Student / นักเรียน | `demo.student.ready` | Home/map / หน้าหลักและแผนที่บทเรียน |
| Parent / ผู้ปกครอง | Parent, teacher or admin / ผู้ปกครอง ครู หรือผู้ดูแล | `demo.parent.a@example.test` | Linked child/calendar / นักเรียนที่เชื่อมและปฏิทิน |
| Teacher / ครู | Parent, teacher or admin / ผู้ปกครอง ครู หรือผู้ดูแล | `demo.teacher.a@example.test` | Classes/reports/income; no admin export / คลาส รายงาน รายได้ ไม่มีส่งออกผู้ดูแล |
| Admin / ผู้ดูแล | Parent, teacher or admin / ผู้ปกครอง ครู หรือผู้ดูแล | `demo.admin.a@example.test` | Classes/Income & pay, R18 export / คลาส รายได้และค่าสอน ส่งออก R18 |

## Sources / เอกสารและโค้ดอ้างอิง

- [Migration plan](../MIGRATION_PLAN.md): R18/R19, D9 shadow/official-pay gate and historical payroll dates. / R18/R19 ประตู D9 และกำหนดเดิม
- [Owner checklist](../OWNER_TODO.md): private facts and pending payroll-person acceptance. / ข้อมูลส่วนตัวและการตรวจรับผู้ทำเงินเดือนที่ยังรอ
- [Data rules](../DATA_RULES.md): private files, counts-only reporting and Owner-run cloud requirements. / ไฟล์ส่วนตัว การรายงานจำนวนรวม และ cloud โดย Owner
- [Pay rules and periods](../../platform/packages/pay/src/index.ts) and [regression tests](../../platform/packages/pay/src/regression.test.ts): existing provisional calculation/period contracts. / ข้อตกลงคำนวณและงวดชั่วคราวปัจจุบัน
- [R18 export model](../../platform/apps/web/src/features/operations/payrollExportModel.ts) and [tests](../../platform/apps/web/src/features/operations/payrollExportModel.test.ts): 27 columns, stored snapshots, cents, teaching dates and imported-history exclusion. / 27 คอลัมน์ ยอดบันทึก หน่วยย่อย วันที่สอน และไม่รวมประวัตินำเข้า

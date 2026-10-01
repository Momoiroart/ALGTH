# Operations manual update · 1 October 2026

This is the bilingual source for `platform/scripts/review/build-launch-manual.py`.
The generator reads each `##` section and its `### th | title` / `### en | title` pair.
Illustrations are reused from the reviewed class-browser 0217 and merged-build payroll 0844 packs.
The original 49-card manual and its dated pictures remain unchanged.

Reproduce from this task checkout; the root assistant runs this after review:

```powershell
python platform/scripts/review/build-launch-manual.py --repo D:/prototype1 --out D:/prototype1/review/YYYY-MM-DD_HHMM_user-manual-update
```

The output is a supplement with guide/progress views, an account page, image/source verification and print styling. It does not replace either numbered review deck. Browser rendering, link checks and the merged live-build verification belong to the root assistant.

## overview
### th | คู่มือและเส้นทางเปิดใช้งาน: ชั้นเรียนและค่าแรง
ปรับปรุง 1 ตุลาคม 2569 หลังเจ้าของอนุมัติแผนเปิดงานครูและผู้ดูแลแบบมีเงื่อนไขในวันที่ 14 ตุลาคม คู่มืออธิบายการค้นหาชั้นเรียนตามสาขาและการส่งออก CSV ตามวันที่สอนในเดโมภายในเครื่อง เลือก **ความคืบหน้า / Progress** ด้านบนเพื่อดูสถานะปัจจุบัน สิ่งที่ยังทำได้บางส่วน และเป้าหมายถัดไป

[เปิดเดโมหลังรวมโค้ด](http://127.0.0.1:5175/login) แล้วดูวิธีใช้ด้านล่าง ลิงก์ localhost เปิดได้บนเครื่องนี้ ยังไม่ใช่เว็บไซต์โรงเรียนบนคลาวด์

[คู่มือเดิมครบ 49 การใช้งาน](http://127.0.0.1:5181/2026-09-30_2215_user-manual/index.html) ยังคงครอบคลุมการเข้าสู่ระบบ นักเรียน ผู้ปกครอง ครู บัญชี ตารางเรียน และเครื่องมือเดิม ภาพเดิมมีวันที่และชนิดหลักฐานกำกับ ส่วนคู่มือฉบับนี้เป็นส่วนเพิ่มเติมสำหรับหน้าที่เปลี่ยน

### en | Manual and launch roadmap: classes and payroll
Updated 1 October 2026 after Owner adoption of the conditional 14 October teacher/admin operations launch. This supplement explains browsing classes by branch and exporting payroll CSV by teaching date in the local demo. Choose **Progress** above for current functionality, partial features and the next milestones.

[Open the merged local demo](http://127.0.0.1:5175/login), then follow the steps below. Localhost opens on this PC; it is not the hosted school site.

The [original manual with 49 function cards](http://127.0.0.1:5181/2026-09-30_2215_user-manual/index.html) still covers sign-in, student, parent, teacher, accounts, calendar and earlier tools. Its pictures retain their dates and evidence labels. This edition supplements the changed screens.

## quickstart
### th | เริ่มทดลองแยกตามบทบาท
ใช้บัญชีเดโมสมมติเหล่านี้เท่านั้น เมื่อต้องการเปลี่ยนบทบาท ให้ออกจากระบบก่อน หรือใช้หน้าต่างเบราว์เซอร์คนละเซสชัน อย่าเปลี่ยนรหัสผ่านหรือความคืบหน้าของบัญชีร่วม

- **นักเรียน:** เลือก Student / นักเรียน; ชื่อผู้ใช้ `demo.student.ready`; รหัสผ่าน `LocalDemo!2026` ดูหน้าแรกและแผนที่บทเรียน รักษาความคืบหน้าเดิม บัญชีนี้ไม่ได้รับรองว่า POSN เปิดให้เรียนแล้ว
- **ผู้ปกครอง:** เลือกผู้ปกครอง ครู หรือผู้ดูแล / Parent, teacher or admin; อีเมล `demo.parent.a@example.test`; รหัสผ่าน `LocalDemo!2026` ดูภาพรวมเด็กที่เชื่อมแล้วและปฏิทิน ไม่ต้องส่งรหัสเชิญใหม่
- **ครู:** เลือกผู้ปกครอง ครู หรือผู้ดูแล / Parent, teacher or admin; อีเมล `demo.teacher.a@example.test`; รหัสผ่าน `LocalDemo!2026` ดูชั้นเรียน รายงาน และรายได้ แผงส่งออกค่าแรงสำหรับผู้ดูแลจะไม่ปรากฏ
- **ผู้ดูแล:** เลือกผู้ปกครอง ครู หรือผู้ดูแล / Parent, teacher or admin; อีเมล `demo.admin.a@example.test`; รหัสผ่าน `LocalDemo!2026` เปิดชั้นเรียนเพื่อค้นหาและย้อนกลับ แล้วเปิดรายได้และค่าสอนเพื่อเลือกวันที่และตรวจไฟล์ CSV

### en | Quickstart for every role
Use these synthetic local demo accounts only. Sign out before changing roles, or use separate browser sessions. Preserve the shared passwords and learning progress.

- **Student:** choose Student; username `demo.student.ready`; password `LocalDemo!2026`. Inspect home and the course map. Retained progress stays unchanged; unlocked POSN access is not promised.
- **Parent:** choose Parent, teacher or admin; email `demo.parent.a@example.test`; password `LocalDemo!2026`. Inspect the linked child and calendar. Do not submit a new invitation.
- **Teacher:** choose Parent, teacher or admin; email `demo.teacher.a@example.test`; password `LocalDemo!2026`. Inspect classes, reports and income. The administrator payroll-export panel is absent.
- **Admin:** choose Parent, teacher or admin; email `demo.admin.a@example.test`; password `LocalDemo!2026`. Open Classes to browse/open/return, then Income & pay to choose teaching dates and inspect the CSV.

## class-branches
### th | 01 · เลือกสาขาก่อนค้นหาชั้นเรียน
**ตำแหน่ง:** ผู้ดูแล → ชั้นเรียน → ภาพรวมชั้นเรียน

1. เลือกทุกสาขา หรือเลือกสาขาที่ต้องการจากปุ่มชื่อสาขาและจำนวนชั้นเรียน
2. ดูจำนวนของแต่ละสาขาเพื่อเลือกขอบเขตงาน จำนวนสาขายังอยู่เมื่อใช้คำค้นหาหรือตัวกรอง
3. อ่านสถานะ ครู และสถานที่เรียน ก่อนเปิดเครื่องมือจัดการของชั้นเรียนนั้น

**ผลที่ควรเห็น:** รายการเปลี่ยนตามสาขาที่เลือก ไม่จำเป็นต้องเปิดทีละชั้นเรียนเพื่อหาเบื้องต้น

**หลักฐานภาพ:** ชุด 1 ต.ค. 2569 เวลา 02:17 ใช้ชั้นเรียนเดโมชั่วคราว 361 ชั้นเรียน: Samyan, Pinklao และ Ekkamai สาขาละ 120 และหนึ่งชั้นเรียนที่ยังไม่มีสาขา ตัวอย่าง Online มี 0 ชั้นเรียน ข้อมูลเหล่านี้ถูกลบหลังตรวจ เดโมที่เปิดอยู่มีข้อมูลสมมติเดิมจำนวนน้อยกว่า ภาพไม่ได้รับรองกำลังรองรับผู้ใช้จริง

### en | 01 · Choose a branch before finding a class
**Location:** Admin → Classes → Class overview.

1. Choose all branches or a branch using its name and class count.
2. Use the totals to choose your work area. Branch totals remain visible when applying search or filters.
3. Scan status, teacher and learning location before opening a class's management tools.

**Expected:** the list changes to the selected branch; you can find a class without opening every class first.

**Picture evidence:** 1 Oct 2026, 02:17. Temporary synthetic scale fixture: 361 classes, with 120 each at Samyan, Pinklao and Ekkamai, plus one without a branch; Online has zero in this example. Fixtures were removed afterward. The running demo has a smaller retained synthetic dataset. This is not a concurrent-capacity certification.

## class-rows
### th | 02 · อ่านรายการและเปลี่ยนหน้า
**ตำแหน่ง:** ผู้ดูแล → ชั้นเรียน → ผลการค้นหาชั้นเรียน

1. อ่านรหัส ชื่อ ครู เวลาเรียนรายสัปดาห์ จำนวนนักเรียน และสถานะจากแต่ละแถว
2. ใช้หน้าก่อนหน้าและหน้าถัดไปเมื่อผลลัพธ์มากกว่าหนึ่งหน้า หนึ่งหน้ามีได้สูงสุด 25 ชั้นเรียน
3. บนโทรศัพท์ ข้อมูลจะเรียงลงด้านล่างในแถวเดียวกัน ตรวจครูและเวลาใต้สถานะ แล้วกดเปิดชั้นเรียนที่ถูกต้อง

**ผลที่ควรเห็น:** เลขหน้าและช่วงรายการช่วยบอกตำแหน่งที่กำลังดู การแบ่งหน้าช่วยอ่านหน้าจอ แต่ไม่ได้รับรองความเร็วของฐานข้อมูลหรือจำนวนผู้ใช้พร้อมกัน

**หลักฐานภาพ:** ภาพหน้าจอจริงของการตรวจเดโมสมมติ 02:17 ทั้ง PC แท็บเล็ต และโทรศัพท์จำลอง ไม่ใช่ภาพโทรศัพท์ต่อยาว

### en | 02 · Read rows and move between pages
**Location:** Admin → Classes → Class results.

1. Read the code, name, teacher, weekly time, pupil count and status in each row.
2. Use Previous page and Next page when results span several pages. Each page contains at most 25 classes.
3. On phone, fields stack within the same row. Check the teacher and time below the status, then open the correct class.

**Expected:** the page number and result range show your place. Screen pagination improves reading; it does not establish database speed or simultaneous-user capacity.

**Picture evidence:** actual viewport captures of the synthetic 02:17 review, on PC, tablet and emulated phone. Phone images are not stitched pages.

## class-search
### th | 03 · ค้นหารหัส ชื่อชั้นเรียน หรือครู
**ตำแหน่ง:** ผู้ดูแล → ชั้นเรียน → ช่องรหัสคลาส ชื่อคลาส หรือครู

1. พิมพ์รหัส ชื่อ หรือชื่อครูที่ต้องการ แล้วอ่านผลลัพธ์ที่ตรงกับคำค้นหา
2. ใช้ตัวกรองสถานะ ครู หรือแพลตฟอร์มร่วมกับสาขาเมื่อจำเป็น
3. หากไม่พบรายการ ลองสาขาอื่นหรือล้างตัวกรอง แล้วค้นหาใหม่

**ผลที่ควรเห็น:** ชื่อยาวอยู่ภายในแถวโดยไม่ทำให้หน้าจอเลื่อนออกด้านข้าง เมื่อล้างคำค้นหา โฟกัสกลับไปที่ช่องค้นหา

**หลักฐานภาพ:** ตัวอย่างรหัสและชื่อยาวเป็นข้อมูลเดโมสมมติของชุด 02:17 ไม่ใช่ข้อมูลนักเรียนจริง

### en | 03 · Search by code, class name or teacher
**Location:** Admin → Classes → Class code, name or teacher field.

1. Type a code, name or teacher name, then inspect matching results.
2. Combine status, teacher or platform filters with the branch when needed.
3. If no results appear, try another branch or clear the filters, then search again.

**Expected:** long names wrap inside the row without widening the page. Clearing the search returns focus to the search field.

**Picture evidence:** the code and deliberately long name are synthetic examples from the 02:17 pack; no real pupil data is shown.

## class-open-back
### th | 04 · เปิดชั้นเรียนและกลับมาที่เดิม
**ตำแหน่ง:** ผู้ดูแล → ชั้นเรียน → เปิดชื่อชั้นเรียน → กลับไปที่รายการชั้นเรียน

1. กดเปิดชั้นเรียนที่ต้องการ รายชื่อและเครื่องมือเดิมจะแสดงในพื้นที่รายละเอียด
2. ตรวจชื่อและรหัสก่อนใช้เครื่องมือบัญชี การมอบหมายคอร์ส หรือเครื่องมือของชั้นเรียน
3. กดกลับไปที่รายการชั้นเรียนด้านบน เพื่อกลับมาที่สาขา คำค้นหา และหน้าที่เคยดู

**ผลที่ควรเห็น:** ตำแหน่งและโฟกัสกลับไปที่แถวที่เปิด หรือช่องค้นหาเมื่อแถวนั้นไม่อยู่ในผลลัพธ์แล้ว เครื่องมือครูและบัญชีเดิมยังแยกสิทธิ์ตามบทบาท

**หลักฐานภาพ:** หน้ารายละเอียดเดโมสมมติของชุด 02:17 ไม่มีการบันทึกแบบฟอร์มในชุดภาพนี้ การเปิดหน้าไม่ได้แปลว่ามีการเปลี่ยนบัญชี

### en | 04 · Open a class and return to your place
**Location:** Admin → Classes → Open class name → Back to class list.

1. Open the intended class. Its roster and existing tools appear in the detail area.
2. Check the name and code before using account, course-assignment or other class tools.
3. Use Back to class list at the top to return to the branch, search and page you were viewing.

**Expected:** focus returns to the opened row, or the search field if that row no longer matches. Existing teacher and account permissions remain role-specific.

**Picture evidence:** synthetic class details from the 02:17 pack. No form was saved in this capture; opening a page is not an account change.

## payroll-dates
### th | 05 · เลือกวันที่สอนในรอบเดียว
**ตำแหน่ง:** ผู้ดูแล → รายได้และค่าสอน → ส่งออกไฟล์ค่าแรงครู

1. ตรวจวันที่สอนตั้งแต่และวันที่สอนถึง ค่าเริ่มต้นคือรอบปัจจุบันตามเวลาประเทศไทย
2. เลือกวันจริงภายในรอบ 1–15 หรือ 16–สิ้นเดือน โดยวันเริ่มไม่เกินวันสิ้นสุด สำหรับรอบที่เริ่มกลางทาง ให้ใช้วันที่ย้ายระบบจริงที่เจ้าของยืนยัน
3. ตรวจรอบค่าแรงและวันจ่ายที่แสดง วันจ่ายคือวันที่ 16 สำหรับครึ่งแรก และวันที่ 1 เดือนถัดไปสำหรับครึ่งหลัง

**ผลที่ควรเห็น:** คัดเลือกรายงานด้วยวันที่เริ่มสอนตามเวลาประเทศไทย ไม่ใช่วันที่ส่งหรืออนุมัติ แม้อนุมัติภายหลังก็ยังอยู่กับวันที่สอนเดิม ตัวกรองรายงานด้านล่างไม่เปลี่ยนไฟล์ส่งออกทุกชั้นเรียน

**หลักฐานภาพ:** ชุดแอปที่รวมแล้ว 1 ต.ค. 2569 เวลา 08:44 เข้าสู่ระบบบัญชีเดโมจริง แต่ข้อมูลการดำเนินงานถูกจำลองในเบราว์เซอร์แบบอ่านอย่างเดียว ไม่ใช่หลักฐานของ RLS หรือข้อมูลเงินเดือนจริง

### en | 05 · Choose teaching dates within one period
**Location:** Admin → Income & pay → Payroll export.

1. Check Teaching dates: from and Teaching dates: to. Defaults use the current period in Thai time.
2. Choose valid dates within 1–15 or 16–month end, with start on or before end. For a partial cutover period, use the actual cutover date confirmed by the Owner.
3. Check the displayed period and payday: the 16th for the first half, or the 1st of the next month for the second half.

**Expected:** selection uses the teaching start date in Bangkok, not submission or approval time. A late approval still belongs to its original teaching date. Report filters below do not narrow this all-class export.

**Picture evidence:** merged-build pack, 1 Oct 2026, 08:44. Sign-in uses a real local demo account; operation rows are read-only browser mocks. These pictures do not establish RLS or real payroll data.

## payroll-summary
### th | 06 · ตรวจจำนวนและยอดก่อนดาวน์โหลด
**ตำแหน่ง:** ผู้ดูแล → รายได้และค่าสอน → สรุปในแผงส่งออก

1. อ่านจำนวนรายงานที่อนุมัติแล้ว จำนวนที่ไม่เข้าเกณฑ์จ่าย และจำนวนที่ยังไม่มีอัตราค่าสอน
2. ตรวจยอดที่จ่ายได้ ใช้ยอดที่บันทึกตอนอนุมัติ ไม่คำนวณใหม่จากอัตราปัจจุบัน
3. ตรวจเหตุผลของรายการที่ไม่เข้าเกณฑ์ก่อนส่งให้ผู้ทำเงินเดือน รายการนำเข้าและรายงานที่ยังไม่อนุมัติไม่รวมในไฟล์นี้

**ผลที่ควรเห็นในภาพตัวอย่าง:** 3 รายงานที่อนุมัติแล้ว; 2 ไม่เข้าเกณฑ์จ่าย; 1 ยังไม่มีอัตราค่าสอน; ยอดที่จ่ายได้ 125.35 บาท รายการยกเลิกที่เก็บยอด 42 บาทไม่รวมในยอดที่จ่ายได้

**หลักฐานภาพ:** จำนวนและยอดนี้เป็นข้อมูลจำลองของชุด 08:44 ไม่ใช่ยอดโรงเรียนจริง แผงนี้มีสรุปสามค่า รายละเอียดรายงานอยู่เป็นกลุ่มชั้นเรียนด้านล่าง ครูดูรายได้และรายงานของตน แต่ไม่มีแผงส่งออกสำหรับผู้ดูแล

### en | 06 · Check counts and payable total
**Location:** Admin → Income & pay → Export-panel summary.

1. Read Approved reports, Not payable and Unpriced.
2. Check Payable total. It uses amounts recorded at approval; it does not recalculate using today's rate.
3. Review reasons for nonpayable reports before payroll handover. Imported history and reports not yet approved are excluded.

**Expected in this example:** 3 approved reports; 2 not payable; 1 unpriced; payable total 125.35 THB. A cancelled report's stored amount of 42 is excluded from the payable total.

**Picture evidence:** these counts and amounts are browser mocks in the 08:44 merged-build pack, not the school's real totals. The panel shows three summary metrics; detailed reports remain grouped by class below. Teachers keep their own income/reports page without the administrator export panel.

## payroll-empty-invalid
### th | 07 · อ่านข้อความเมื่อยังดาวน์โหลดไม่ได้
**ตำแหน่ง:** ผู้ดูแล → รายได้และค่าสอน → วันที่สอนและข้อความใต้ช่องวันที่

1. ถ้าไม่มีรายงานที่อนุมัติแล้วในวันที่เลือก จะมีคำอธิบายว่าไม่มีไฟล์ให้ส่งออก และปุ่มดาวน์โหลดจะปิดไว้
2. ถ้าวันที่ไม่ถูกต้อง ข้ามสองรอบ หรือวันเริ่มอยู่หลังวันสิ้นสุด ให้แก้วันที่ตามข้อความแจ้ง
3. ถ้าข้อมูลคาบเรียนหรือยอดที่อนุมัติไม่ครบหรือไม่ถูกต้อง ให้โหลดใหม่และตรวจข้อมูลก่อนส่งออก ระบบจะไม่สร้างไฟล์ที่มีปัญหานั้น

**ผลที่ควรเห็น:** แก้วันที่ให้ถูกต้องและมีรายงานที่อนุมัติครบถ้วนก่อนปุ่มจะใช้ได้ เดโมข้อมูลเดิมอาจไม่มีรายงาน จึงไม่ควรสร้างรายงานใหม่เพียงเพื่อให้ปุ่มเปิด

**หลักฐานภาพ:** ภาพ 08:44 แสดงกรณีวันที่ 15–16 ตุลาคมข้ามรอบ พร้อมข้อความผิดพลาด กรณีช่วงว่างตรวจผ่านก่อนภาพนี้ แต่ไม่ได้แสดงในภาพเดียวกัน

### en | 07 · Understand disabled-download feedback
**Location:** Admin → Income & pay → Teaching dates and the explanation below them.

1. If no approved reports fall within the dates, an empty explanation appears and download is disabled.
2. If dates are invalid, cross two periods or put start after end, correct them using the message.
3. If approved meeting/payment data is missing or invalid, reload and inspect it before exporting. The affected file is blocked.

**Expected:** download becomes available only with valid dates and complete approved reports. The retained demo may be empty; do not create a report just to enable the button.

**Picture evidence:** the 08:44 image shows 15–16 October crossing two periods and its error. The empty-range state was checked before this shot; it is not pictured simultaneously.

## payroll-download
### th | 08 · ตรวจ CSV และส่งต่ออย่างถูกต้อง
**ตำแหน่ง:** ผู้ดูแล → รายได้และค่าสอน → ดาวน์โหลดไฟล์ค่าแรง CSV

1. กดดาวน์โหลดไฟล์ค่าแรง CSV แล้วเปิดไฟล์ที่ดาวน์โหลดจริงในโปรแกรมตารางคำนวณ
2. ชื่อไฟล์บอกวันที่ที่เลือก เช่น `payroll-2026-10-01_to_2026-10-15.csv` มี UTF-8 BOM เพื่อช่วยเปิดภาษาไทย และมี 27 คอลัมน์ รวมวันสอน เวลาเริ่ม/จบ ระยะเวลา รหัสรายงาน ครู ชั้นเรียน สถานะ ยอด เหตุผล และเวลาที่อนุมัติ
3. เมื่อตัดเลือกบางวัน ชื่อไฟล์และแถวใช้วันที่ย่อยที่เลือก แต่ `period_start`, `period_end`, `payday` ยังคงเป็นรอบ 1–15 หรือ 16–สิ้นเดือนเต็มรอบ คาบที่ข้ามเที่ยงคืนใช้วันเริ่มสอน และระยะเวลาจริง
4. รวมยอดเฉพาะแถว `payable=true` แถวที่ไม่เข้าเกณฑ์อาจมีจำนวนเงินบันทึกไว้หรือช่องว่าง อย่ารวมทุกแถวเป็นยอดจ่าย ไฟล์ไม่รวมชื่อนักเรียน ความเห็นเด็ก โน้ตส่วนตัว หรืออีเมล
5. เก็บในโฟลเดอร์ที่เจ้าของอนุมัติ ส่งผ่านช่องทางที่อนุมัติเท่านั้น และลบไฟล์เมื่อปิดรอบ การส่งออกไม่ล็อกรอบ ไม่ยืนยันการจ่าย และยังต้องผ่านผู้ทำเงินเดือน

**ผลที่ควรเห็นในหลักฐาน:** ตรวจไฟล์ที่ดาวน์โหลดจริงแล้ว: BOM, 27 คอลัมน์, 3 แถว, ยอดที่จ่ายได้ 125.35 บาท ชื่อที่อาจถูกอ่านเป็นสูตรถูกป้องกันใน CSV

**หลักฐานภาพ:** กรอบเส้นประเป็นคำอธิบายที่เพิ่มเฉพาะหน้าตรวจ เพื่อแสดงผลตรวจไฟล์จริงจากข้อมูลจำลอง ไม่ใช่ข้อความสำเร็จของผลิตภัณฑ์ และไม่ใช่หลักฐานการจ่ายค่าแรงจริง

### en | 08 · Inspect the CSV and hand it over
**Location:** Admin → Income & pay → Download payroll CSV.

1. Download the file, then open the actual downloaded CSV in a spreadsheet application.
2. Its name records the selected dates, for example `payroll-2026-10-01_to_2026-10-15.csv`. It has a UTF-8 BOM for Thai text and 27 columns including teaching date, start/end, duration, report IDs, teacher, class, status, amount, reasons and approval time.
3. For a partial range, the filename and rows use selected teaching dates, while `period_start`, `period_end`, `payday` retain the full canonical 1–15 or 16–month-end period. A cross-midnight meeting uses its start teaching day and actual duration.
4. Sum only `payable=true` rows. Nonpayable rows may retain an amount or a blank; do not sum every row as payment. Pupil names, pupil comments, private notes and email addresses are excluded.
5. Save in the Owner-approved payroll folder, send only through the approved channel, then delete the export after the period closes. Export neither locks the period nor confirms payment; payroll-person acceptance is still required.

**Expected evidence:** actual downloaded bytes passed BOM, 27 columns, 3 rows and payable total 125.35 THB. Formula-like names were guarded in the CSV.

**Picture evidence:** the dashed box is a review-only annotation added to the test page to expose actual-file checks on mocked rows. It is not a shipped success message or evidence of real payment.

## launch-status
### th | แผนที่อนุมัติแล้ว: เปิดงานครูและผู้ดูแลก่อน
**เป้าหมาย 14 ตุลาคม 2569 แบบมีเงื่อนไข:** เจ้าของรับแผน operations-first แล้ว ขอบเขตคือชั้นเรียนที่กำลังดำเนินงานและยืนยันแล้วในทั้งสี่สาขา สำหรับงานครูและผู้ดูแล ไม่ได้เปิดใช้นักเรียน ผู้ปกครอง หรือค่าแรงจริงโดยอัตโนมัติ วันเริ่มยังขึ้นอยู่กับการผ่านเกณฑ์เปิดจริงทั้งสองครั้ง

**พร้อมในเครื่อง แต่ยังไม่เปิดบนคลาวด์:** ชั้นเรียน ตาราง รายงาน การอนุมัติ บัญชี และ CSV ใช้ตรวจเดโมได้ URL โรงเรียน บัญชีโฮสต์ TEST/R17 และการใช้งานจริงยังรอการตรวจรับ

**ลำดับที่เจ้าของอนุมัติก่อน 22:00 วันนี้:** ปรับคู่มือและการนำเสนอนี้ให้เสร็จก่อน แล้วรวมและตรึง R17 ที่รีวิวแล้ว จากนั้นทำเครื่องมือวัดงานดำเนินการด้วยข้อมูลสมมติในเครื่อง หากเหลือเวลาจึงเตรียมสัญญาเปรียบเทียบ ข้อมูลทดสอบ และใบตรวจรับ R19 ไม่ใช่การกระทบยอดจริง

**R17 พร้อมรวมหลังคู่มือ:** ซอร์ส `c94939e` ผ่านการรีวิวและ 330 การตรวจที่เกี่ยวข้อง เจ้าของอนุมัติการรวมแล้ว แต่ยังไม่รวม ณ จุดบันทึกนี้ ภาพข้อมูล ณ วันที่ 11 ตุลาคมเป็นขอบเขตวันที่แบบไม่รวมวันนั้น จึงรวม feedback ถึง 10 ตุลาคม ไม่ใช่หลักฐานตรึงข้อมูลจริงเวลา 18:00 ผลคาดการณ์ 729 คาบเป็นผล offline บนเป้าหมายว่าง ไม่ใช่จำนวนที่โหลดขึ้นคลาวด์แล้ว

**ค่าแรงยังเป็น shadow:** R18 ส่งออกได้ในเดโม แต่การตรวจรับโดยผู้ทำเงินเดือนและ R19 กระทบยอดกันยายนยังค้างอยู่ การดาวน์โหลดไม่ยืนยันยอดจริง ไม่จ่ายเงิน และไม่เปิดล็อกรอบ

[ดูเป้าหมายและหลักฐานที่ต้องผ่าน](#milestones) และ [งานที่ยังรอเจ้าของ](#owner-gates) ข้อเสนอเดิมเก็บไว้เป็น [เอกสารตามวันที่ก่อนรับแผน (ต้นฉบับภาษาอังกฤษ)](../reviews/2026-10-01-first-launch-plan.md) ให้ใช้สถานะปัจจุบันในหน้านี้สำหรับการนำเสนอ

### en | Adopted plan: teacher/admin operations first
**Conditional 14 October 2026 target:** the Owner has adopted operations-first for all confirmed running classes across the four branches. This is teacher/admin scope; student/parent rollout and official payroll do not switch on automatically. Launch still depends on both go/no-go gates passing.

**Locally ready; hosted launch pending:** classes, calendars, reports, approvals, accounts and CSV can be inspected in the demo. The school URL, hosted accounts, TEST/R17 and production operation still need acceptance.

**Owner-approved order before 22:00 today:** finish this manual/presentation first; integrate and freeze the reviewed R17 source; then prepare a bounded local measurement harness using synthetic data. Only if time remains, prepare the R19 comparison contract, synthetic fixtures and acceptance worksheet. That is preparation, not real reconciliation.

**R17 ready to integrate after the manual:** source `c94939e` has independent review and 330 affected checks. Its merge is approved but not yet performed at this checkpoint. The 11 October date-only snapshot excludes that date, so feedback runs through 10 October; it is not evidence of a real 18:00 freeze. The 729-session empty-target prediction is offline, not a completed hosted load.

**Payroll remains shadow:** R18 export works locally; payroll-person acceptance and R19 September reconciliation remain open. Download does not confirm real totals, pay anyone or activate period locks.

See [milestones and completion evidence](#milestones) and [remaining Owner gates](#owner-gates). The [earlier dated proposal](../reviews/2026-10-01-first-launch-plan.md) is preserved as historical source. Use this page's current status for presentations.

## current-platform
### th | ใช้อะไรได้แล้วในเดโม
- **นักเรียน — ทำงานในเครื่องแล้ว:** ตัวละคร ธีม หน้าแรก แผนที่บทเรียน Luau/POSN บันทึกโค้ด คำตอบก่อนรัน คำใบ้ สมุดโน้ต เวลาเรียน และจบบทเรียน มี XP เลเวล ดาว แบดจ์แรก และข้อความชม POSN มี 20 บทจากชุดที่อนุมัติแล้ว การเปิดบทขึ้นกับชั้นเรียนของบัญชี
- **ผู้ปกครอง — ทำงานในเครื่องแล้ว:** เด็กที่เชื่อมยืนยันแล้ว เลือกเด็ก ความก้าวหน้าคอร์ส บทถัดไป บทที่จบและจำนวนรันในเจ็ดวันที่ผ่านมา ความสำเร็จ โน้ตที่ครูแชร์ และปฏิทิน เวลาที่แสดงเป็นเวลารวมสะสม ไม่ใช่เวลาของสัปดาห์นี้
- **ครู/ผู้ดูแล — ทำงานในเครื่องแล้ว:** ชั้นเรียน รายชื่อ เปิดบทเรียน ตาราง/ห้อง รายงาน อนุมัติ บัญชี รหัสผ่านเจ้าหน้าที่ บันทึกตรวจสอบ ค้นหาตามสาขา และ CSV ตามวันสอน
- **อุปกรณ์ — มีหน้าเว็บตอบสนองแล้ว:** PC แท็บเล็ต และโทรศัพท์จำลองผ่านหลักฐานตามวันที่ ยังไม่ได้รับรองการใช้จริงบน Safari/iPhone/iPad/Android หรือการติดตั้ง PWA

**หลักฐานที่นำมาใช้ต่อ:** ชุดแอปที่รวมแล้วเวลา 08:44 ตรวจบัญชีจริงแยกแปดกรณี PC/โทรศัพท์ และบันทึก JS `index-CWfpH5Ld.js` / CSS `index-Bh_tLKaI.css` ผลรวมเดิม 1700 unit checks กับหนึ่ง Windows skip, Luau 27, Robotics 35, typecheck/build ผ่าน ไม่ได้รันใหม่จากคู่มือนี้ ตัวเลขเหล่านี้ไม่ใช่ผลตรวจคลาวด์

### en | What works in the local demo
- **Student — implemented locally:** explorer/theme, home, course map, Luau/POSN lessons, saved code, predictions, hints, notebook, learning time and completion. XP, levels, stars, the first-lesson badge and compliments exist. POSN has 20 lessons from approved batches; each account's class controls access.
- **Parent — implemented locally:** verified linked children, child switching, course progress/next lesson, completed lessons and runs over the last seven days, achievements, shared teacher notes and calendar. Displayed minutes are lifetime totals, not this week's minutes.
- **Teacher/admin — implemented locally:** classes, rosters, lesson access, calendars/rooms, reports, approvals, accounts, staff passwords, audit, branch browsing and teaching-date CSV.
- **Devices — responsive online web app exists:** dated PC/tablet/emulated-phone evidence is available. Actual Safari/iPhone/iPad/Android and PWA installation are not certified.

**Reused build evidence:** the merged 08:44 pack records eight actual role checks on PC/phone and JS `index-CWfpH5Ld.js` / CSS `index-Bh_tLKaI.css`. Prior merged checks passed: 1700 units plus one Windows skip, Luau 27, Robotics 35, typecheck/build. This manual does not rerun them; none establishes hosted acceptance.

## milestones
### th | เจ็ดเป้าหมายพร้อมหลักฐานจบงาน
วันที่ด้านล่างเป็นช่วงวางแผน ต้องจองรอบจริงและผ่านหลักฐานก่อนเดินต่อ ไม่ใช่คำยืนยันว่าเปิดใช้งานแล้ว

1. **ตรึงรุ่นที่รีวิวแล้ว — วางแผน 1–2 ต.ค.:** รวม R17 หลังคู่มือ กำหนด SHA เต็มเดียวกันสำหรับเว็บ migration functions และเครื่องมือ แล้วตรวจตัวตนรุ่นที่จะใช้จริง
2. **พิสูจน์รุ่นบน hosted TEST — วางแผน 2–5 ต.ค.:** เจ้าของรันกับข้อมูลสมมติเต็มปริมาณ ตรวจความปลอดภัย/ยังล็อกอินไม่ได้ อ่านคืน backup และ undo เก็บเวลารอบ R17 ตามเกณฑ์น้อยกว่าสองชั่วโมง และวัดความเร็วหน้า/การบันทึก จำนวนผู้ใช้พร้อมกันที่ตกลงเป็นเกณฑ์รับ ไม่ใช่จำนวนผู้ใช้ต่อวัน
3. **ซ้อมงานจริง — วางแผน 6–10 ต.ค.:** ยืนยันชั้นเรียน ครู เวลา วันหยุดและห้องร่วม ซ้อมข้อมูลส่วนตัวสองรอบเมื่อข้อกำหนดอนุญาต ตรวจมือถือครูจริง คู่มือ/ผู้ช่วย และ CSV กับผู้ทำเงินเดือน
4. **เปิดงานครู/ผู้ดูแล — เป้าหมายมีเงื่อนไข 14 ต.ค.:** ผ่าน go/no-go ทั้งสองครั้ง ข้อกำหนดข้อมูลที่เกี่ยวข้อง จำนวนหลังโหลด การสุ่มห้าชั้นเรียน และผู้ดูแลพร้อมครูอย่างน้อยสามคนบนมือถือจริง ต้องพร้อมย้อนกลับและแก้วันโหลด 12/13 ต.ค. ก่อน
5. **ทำให้การใช้งานนิ่ง — เสนอช่วง 14–27 ต.ค. หลังเปิดผ่านเกณฑ์:** ตารางและรายงานถูกต้อง อนุมัติทันเวลา ตรวจสุขภาพเช้า/เย็น ครอบคลุมวันหยุดสุดสัปดาห์ที่มีงานมาก และตรวจค่าแรง shadow กันยายนยังเป็นงานกระทบยอดแยก
6. **นำร่องการเรียน — งานถัดไปนอกขอบเขต operations-first:** ใช้ Foundations ห้าบทที่มีแล้วกับหนึ่งชั้นเรียน ครูสองคนและผู้ปกครอง ยืนยันจบบท/กลับมาเรียนต่อ สิทธิ์เปิดบท XP ไม่ซ้ำ เด็กใช้งานได้จริง และอุปกรณ์ iPhone/iPad/Android/Windows ผ่าน ข้อกำหนดบัญชีเด็กและการเชื่อมผู้ปกครองต้องครบก่อนเพิ่มบัญชี
7. **ขยายแบบวัดผล — หลังรับรุ่นและกลุ่มนำร่อง:** ตกลง peak พร้อมกัน วัด read/write และความถูกต้องบน staging ปรับการอ่าน/โหลดใหม่ตามผลจริง แล้วค่อยขยายกลุ่มบัญชีผู้เรียนจากชั้นเรียนไปสาขา งานครู/ผู้ดูแลตอนเปิดแรกครอบคลุมชั้นเรียนที่ยืนยันในทั้งสี่สาขาอยู่แล้ว

### en | Seven milestones with completion evidence
Dates below are planning windows. Actual sessions and evidence are required before moving on; these are not completed launch claims.

1. **Freeze the reviewed release — planning window 1–2 Oct:** integrate R17 after the manual, identify one full SHA for web, migrations, functions and tools, and verify the release identity.
2. **Prove hosted TEST — planning window 2–5 Oct:** Owner-run full-volume synthetic load, security/no-login checks, backup readback and undo; finish the R17 timed run in under two hours and measure page/save performance. Agree the simultaneous peak used for acceptance; daily users are a different measure.
3. **Rehearse real operations — planning window 6–10 Oct:** confirm classes, teacher matches, times, closures and shared rooms; complete two permitted private rehearsals, actual teacher-phone trials, guides/support and payroll-person CSV acceptance.
4. **Launch teacher/admin operations — conditional target 14 Oct:** pass both go/no-go gates and applicable data prerequisites; verify production counts, five-class spot checks, admin plus at least three actual teacher-phone checks and rollback readiness. Resolve the 12/13 Oct load-date conflict first.
5. **Stabilize operations — proposed 14–27 Oct after a passed launch:** correct calendars/reports, timely approvals, morning/evening health checks, a covered busy weekend and shadow-pay review. September reconciliation remains a separate payroll track.
6. **Pilot learning — later scope outside operations-first:** use the existing five-lesson Foundations with one class, two teachers and parents. Accept completion/resume, lesson access, once-only XP, child usability and actual iPhone/iPad/Android/Windows. Resolve applicable child-account and parent-link prerequisites before adding accounts.
7. **Expand in measured batches — after release/pilot acceptance:** agree simultaneous peak, measure staging reads/writes and correctness, improve queries/refetches when evidence requires it, then expand learner/account batches from selected classes to branches. The initial operations launch already covers confirmed running classes across all four branches.

## learner-roadmap
### th | ทำได้บางส่วนและงานผลิตภัณฑ์ในอนาคต
**นำร่องเล็กก่อน:** คอร์สพื้นฐานที่จบได้จริง การบันทึก/สิทธิ์ถูกต้อง ผู้ปกครองเห็นเด็กถูกคน และอุปกรณ์จริงใช้งานได้ ไม่ต้องรอโลกสามมิติเต็มรูปแบบ ของรางวัลทุกชิ้น หรือหุ่นยนต์จริงเพื่อเริ่มนำร่องที่อนุมัติแยก

- **รางวัล/โลก — ทำได้บางส่วน:** XP และเลเวลทำงาน มีข้อมูล inventory/ตำแหน่งของในฐานข้อมูล แต่ My World ตอนนี้เป็นตัวละครกับชื่อโลก ยังไม่มีหน้าเปิดกล่องของขวัญ สวมของ/wardrobe ตัวแก้ไขโลกที่แชร์ข้ามคอร์ส หรือกฎความสำเร็จครบตามแผน
- **ผู้ปกครอง — สรุปสัปดาห์ทำได้บางส่วน:** บทที่จบและรันในเจ็ดวันที่ผ่านมามีแล้ว ยังไม่มีนาที/คำใบ้/streak รายสัปดาห์และภาพ snapshot โลก จัดลำดับส่วนที่จำเป็นต่อกลุ่มนำร่องก่อน ไม่ถือว่าหน้าปัจจุบันไม่มีสรุปเลย
- **PWA — ยังไม่ได้ทำ:** หน้าเว็บออนไลน์ตอบสนองแล้ว แต่ยังไม่มี manifest, service worker, การติดตั้งหรือบทเรียน offline โค้ด draft ที่สำรองในเครื่องไม่ใช่ระบบเรียน offline/sync
- **Robotics — แพ็กเกจมีแล้ว แต่ยังไม่เชื่อมครบ:** มี simulator/Python และแบบทดสอบความรู้ ยังไม่มีตัวเล่นในแพลตฟอร์มที่บันทึกและให้รางวัลร่วม ส่วนหุ่นยนต์จริงเป็นคัดลอก/ดาวน์โหลดโค้ดไป Walnut ไม่ใช่อัปโหลดตรง ต้องรีวิวเนื้อหาภาษาไทยและตรวจอุปกรณ์จริงตามขอบเขตที่อนุมัติ
- **ประวัติ/ค่าแรงจริง — งานภายหลังแยกเกณฑ์:** เครื่องมือ import/reconciliation มีบางส่วน ไม่ได้แปลว่านำประวัติหรือ Google Calendar จริงเข้าแล้ว การจ่ายจริง ล็อกรอบ และ R19 ต้องผ่านอัตรา ขอบเขต รอบเวลา และการรับมอบกับผู้ทำเงินเดือน

### en | Partial features and future product work
**Start with a small pilot:** one complete beginner course, correct saves/access, the right linked child for each parent and usable actual devices. Full world editing, every reward item and robot hardware need not precede a separately approved beginner pilot.

- **Rewards/world — partial:** XP and levels work; inventory/placement backend exists. My World currently shows the explorer and world name. Gift-opening/equipping/wardrobe UI, the shared world editor and the complete planned achievement rules remain unfinished.
- **Parent weekly summary — partial:** seven-day completions and runs already exist. Weekly minutes/hints/streak and a world snapshot are missing. Prioritize the pilot's needed summary details; the existing dashboard is not empty of weekly information.
- **PWA — not started:** responsive online layouts exist, but no manifest, service worker, installation or offline lessons. Local draft recovery is not offline learning/sync.
- **Robotics — package exists; host integration incomplete:** simulator/Python and knowledge quiz exist, but no platform player saves progress and awards into the shared reward flow. Hardware guidance is copy/download to Walnut, not direct upload. Thai curriculum and actual devices need review/acceptance for the chosen scope.
- **History/official payroll — later separate gates:** partial import/reconciliation tooling does not mean real history or Google Calendar has been loaded. Official pay, period locks and R19 need accepted rates, scope, cutoffs and payroll-person handover.

## owner-gates
### th | สิ่งที่ยังรอเจ้าของและหลักฐานเพิ่มเติม
- **รอบ cloud:** หลังรวม R17 ต้องระบุ SHA เต็มและจองเวลาทำ TEST แบบไม่ซ้อนงานสามชั่วโมงในช่วง 3–5 ต.ค. การอนุมัติแผนและรวมโค้ดไม่ใช่หลักฐานว่ารัน cloud แล้ว
- **วันโหลด/ข้อมูล:** แผนโหลด 12 ต.ค. ยังขัดกับ guard ที่ยอมให้เริ่ม 13 ต.ค. ต้องตัดสินแยก งาน legal/privacy/purge ยังพักไว้ ข้อกำหนดข้อมูลที่เกี่ยวข้องไม่ได้ถูกยกเว้น ต้องแก้ก่อนนำข้อมูลจริงขึ้น cloud รวมทั้งบัญชีเด็กในรอบภายหลัง
- **การตรวจรับ:** ข้อมูลส่วนตัวที่จำเป็น อุปกรณ์เจ้าหน้าที่จริง จำนวน peak/เกณฑ์ความเร็ว รอบจ่าย/late form ผู้ทำเงินเดือน R18/R19 และ go/no-go ยังต้องมีคำตอบและหลักฐาน ขยายผู้ใช้วันละ 100–1000 คนยังไม่ผ่านการรับรอง การแบ่งหน้า 25 ชั้นเรียนไม่ได้ลดการอ่านตารางทั้งหมดจาก backend

**หลักฐานภาพตามวันที่:** คู่มือนี้นำ 48 ภาพที่รีวิวแล้วจาก 02:17/08:44 มาใช้ซ้ำ ไม่จับภาพผลิตภัณฑ์ใหม่ ภาพชั้นเรียนใช้ fixture สมมติชั่วคราว ภาพค่าแรงใช้ read mocks ในเบราว์เซอร์ บัญชีจริงที่ตรวจใน 08:44 เป็นคนละหลักฐานกับยอดจำลอง ไม่รับรอง hosted RLS อุปกรณ์จริง หุ่นยนต์ ยอดจริง หรือ capacity

### en | Remaining Owner inputs and acceptance
- **Cloud session:** after R17 integration, name the full merged SHA and reserve an exclusive three-hour Owner TEST slot within 3–5 Oct. Plan/source approval is not evidence that cloud execution happened.
- **Load date/data:** proposed 12 Oct loading conflicts with the current earliest-13-Oct guard; resolve it separately. Legal/privacy/purge work remains paused. Applicable data prerequisites are not waived; resolve them before real cloud processing, including later child accounts.
- **Acceptance:** required private facts, actual staff devices, simultaneous peak/performance targets, payroll/late-form cutoffs, R18 payroll-person acceptance, R19 and both go/no-go gates still require inputs and evidence. Readiness for 100–1000 daily users is not certified. The 25-row class UI still reads full backend tables.

**Dated picture scope:** 48 reviewed images are reused from 02:17/08:44; this manual makes no new product captures. Classes use temporary synthetic fixtures; payroll rows use browser read mocks. Actual role checks in 08:44 are separate evidence from mock amounts. Hosted RLS, physical devices/robots, real totals and capacity are not certified.

## evidence-links
### th | อ่านคู่มือเดิมและหลักฐานตามวันที่
- [คู่มือเดิม 49 การใช้งาน](http://127.0.0.1:5181/2026-09-30_2215_user-manual/index.html): ใช้ต่อสำหรับงานเดิม ภาพมีวันที่และบริบทกำกับ
- [ภาพปัจจุบันหลัง W4 เวลา 00:32](http://127.0.0.1:5181/2026-10-01_0032_current-build/index.html): 56 การตรวจ 168 ภาพ PC/โทรศัพท์ ไม่ใช่ภาพชั้นเรียน/ค่าแรงใหม่ทั้งหมด
- [ชุดค้นหาชั้นเรียนเวลา 02:17](http://127.0.0.1:5181/2026-10-01_0217_class-browser/index.html): 24 ภาพจากชั้นเรียนเดโมชั่วคราว
- [ชุดค่าแรงหลังรวมเวลา 08:44](http://127.0.0.1:5181/2026-10-01_0844_payroll-export/index.html): 24 ภาพข้อมูลจำลอง และแปดการตรวจบัญชีจริง PC/โทรศัพท์บนแอปที่รวมแล้ว
- [บัตรบัญชีของชุด 08:44](http://127.0.0.1:5181/2026-10-01_0844_payroll-export/accounts.html): URL 5175 บทบาทและบันทึกตรวจรุ่นตามวันที่ ไม่อ้างว่าล็อกอินใหม่จากคู่มือนี้
- [การเตรียม R17 เวลา 09:56](http://127.0.0.1:5181/2026-10-01_0956_r17-scenario/index.html): วันที่ ข้อมูลสมมติ/ผลคาดการณ์ การตรวจและรอบ Owner TEST ไม่ใช่ผล cloud
- [คู่มือส่วนเพิ่มเดิม 08:50](http://127.0.0.1:5181/2026-10-01_0850_user-manual-update/index.html): เก็บไว้ตามวันที่ สถานะแผนเพื่อเสนอในนั้นถูกแทนด้วยสถานะที่รับแผนแล้วในฉบับนี้
- [ชุดค่าแรง candidate 07:55](http://127.0.0.1:5181/2026-10-01_0755_payroll-export/index.html): บริบทเก่าก่อนตรวจแอปที่รวมแล้ว ไม่ใช่ชุดอ้างอิงปัจจุบัน

### en | Read the earlier manual and dated evidence
- [Original 49-card manual](http://127.0.0.1:5181/2026-09-30_2215_user-manual/index.html): retained guidance for existing work, with dated contextual pictures.
- [00:32 post-W4 current-build pack](http://127.0.0.1:5181/2026-10-01_0032_current-build/index.html): 56 checks and 168 PC/phone images; it predates the complete new class/payroll capture.
- [02:17 class-browser pack](http://127.0.0.1:5181/2026-10-01_0217_class-browser/index.html): 24 images using temporary synthetic class fixtures.
- [08:44 merged payroll pack](http://127.0.0.1:5181/2026-10-01_0844_payroll-export/index.html): 24 mock-row images plus eight separate actual PC/phone role checks on the merged app.
- [08:44 pack-specific account card](http://127.0.0.1:5181/2026-10-01_0844_payroll-export/accounts.html): 5175 URL, roles and dated build verification; no fresh sign-in is claimed by this manual.
- [09:56 R17 preparation](http://127.0.0.1:5181/2026-10-01_0956_r17-scenario/index.html): dates, synthetic/offline predictions, executed checks and the Owner TEST gate, not cloud results.
- [Earlier 08:50 supplement](http://127.0.0.1:5181/2026-10-01_0850_user-manual-update/index.html): preserved as dated context; its proposal-status wording is superseded by this edition's adopted plan status.
- [07:55 payroll candidate pack](http://127.0.0.1:5181/2026-10-01_0755_payroll-export/index.html): historical candidate context before merged-build proof, not the current evidence pack.

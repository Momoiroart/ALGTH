# Operations manual update · 1 October 2026

This is the bilingual source for `platform/scripts/review/build-launch-manual.py`.
The generator reads each `##` section and its `### th | title` / `### en | title` pair.
Illustrations are reused from the reviewed class-browser 0217 and payroll 0755 packs.
The original 49-card manual and its dated pictures remain unchanged.

Reproduce from this task checkout; the root assistant runs this after review:

```powershell
python platform/scripts/review/build-launch-manual.py --repo D:/prototype1 --out D:/prototype1/review/YYYY-MM-DD_HHMM_user-manual-update
```

The output is a supplement with guide/progress views, an account page, image/source verification and print styling. It does not replace either numbered review deck. Browser rendering, link checks and the merged live-build verification belong to the root assistant.

## overview
### th | คู่มือเพิ่มเติม: ค้นหาชั้นเรียนและส่งออกค่าแรง
ฉบับ 1 ตุลาคม 2569 สำหรับผู้ดูแลโรงเรียน ครู และผู้ที่จะนำเสนอความคืบหน้า คู่มือนี้อธิบายเครื่องมือใหม่สองส่วนในเดโมภายในเครื่อง: การค้นหาชั้นเรียนตามสาขา และการส่งออก CSV ค่าแรงตามวันที่สอน

[เปิดเดโมหลังรวมโค้ด](http://127.0.0.1:5175/login) แล้วดูวิธีใช้ด้านล่าง ลิงก์ localhost เปิดได้บนเครื่องนี้ ยังไม่ใช่เว็บไซต์โรงเรียนบนคลาวด์

[คู่มือเดิมครบ 49 การใช้งาน](http://127.0.0.1:5181/2026-09-30_2215_user-manual/index.html) ยังคงครอบคลุมการเข้าสู่ระบบ นักเรียน ผู้ปกครอง ครู บัญชี ตารางเรียน และเครื่องมือเดิม ภาพเดิมมีวันที่และชนิดหลักฐานกำกับ ส่วนคู่มือฉบับนี้เป็นส่วนเพิ่มเติมสำหรับหน้าที่เปลี่ยน

### en | Manual update: find classes and export payroll
Edition 1 October 2026, for school administrators, teachers and progress presentations. This supplement explains two additions to the local demo: browsing classes by branch and exporting a payroll CSV by teaching date.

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

**หลักฐานภาพ:** ชุด 1 ต.ค. 2569 เวลา 07:55 เข้าสู่ระบบบัญชีเดโมจริง แต่ข้อมูลการดำเนินงานถูกจำลองในเบราว์เซอร์แบบอ่านอย่างเดียว ไม่ใช่หลักฐานของ RLS หรือข้อมูลเงินเดือนจริง

### en | 05 · Choose teaching dates within one period
**Location:** Admin → Income & pay → Payroll export.

1. Check Teaching dates: from and Teaching dates: to. Defaults use the current period in Thai time.
2. Choose valid dates within 1–15 or 16–month end, with start on or before end. For a partial cutover period, use the actual cutover date confirmed by the Owner.
3. Check the displayed period and payday: the 16th for the first half, or the 1st of the next month for the second half.

**Expected:** selection uses the teaching start date in Bangkok, not submission or approval time. A late approval still belongs to its original teaching date. Report filters below do not narrow this all-class export.

**Picture evidence:** 1 Oct 2026, 07:55. Sign-in uses a real local demo account; operation rows are read-only browser mocks. These pictures do not establish RLS or real payroll data.

## payroll-summary
### th | 06 · ตรวจจำนวนและยอดก่อนดาวน์โหลด
**ตำแหน่ง:** ผู้ดูแล → รายได้และค่าสอน → สรุปในแผงส่งออก

1. อ่านจำนวนรายงานที่อนุมัติแล้ว จำนวนที่ไม่เข้าเกณฑ์จ่าย และจำนวนที่ยังไม่มีอัตราค่าสอน
2. ตรวจยอดที่จ่ายได้ ใช้ยอดที่บันทึกตอนอนุมัติ ไม่คำนวณใหม่จากอัตราปัจจุบัน
3. ตรวจเหตุผลของรายการที่ไม่เข้าเกณฑ์ก่อนส่งให้ผู้ทำเงินเดือน รายการนำเข้าและรายงานที่ยังไม่อนุมัติไม่รวมในไฟล์นี้

**ผลที่ควรเห็นในภาพตัวอย่าง:** 3 รายงานที่อนุมัติแล้ว; 2 ไม่เข้าเกณฑ์จ่าย; 1 ยังไม่มีอัตราค่าสอน; ยอดที่จ่ายได้ 125.35 บาท รายการยกเลิกที่เก็บยอด 42 บาทไม่รวมในยอดที่จ่ายได้

**หลักฐานภาพ:** จำนวนและยอดนี้เป็นข้อมูลจำลองของชุด 07:55 ไม่ใช่ยอดโรงเรียนจริง แผงนี้มีสรุปสามค่า รายละเอียดรายงานอยู่เป็นกลุ่มชั้นเรียนด้านล่าง ครูดูรายได้และรายงานของตน แต่ไม่มีแผงส่งออกสำหรับผู้ดูแล

### en | 06 · Check counts and payable total
**Location:** Admin → Income & pay → Export-panel summary.

1. Read Approved reports, Not payable and Unpriced.
2. Check Payable total. It uses amounts recorded at approval; it does not recalculate using today's rate.
3. Review reasons for nonpayable reports before payroll handover. Imported history and reports not yet approved are excluded.

**Expected in this example:** 3 approved reports; 2 not payable; 1 unpriced; payable total 125.35 THB. A cancelled report's stored amount of 42 is excluded from the payable total.

**Picture evidence:** these counts and amounts are browser mocks in the 07:55 pack, not the school's real totals. The panel shows three summary metrics; detailed reports remain grouped by class below. Teachers keep their own income/reports page without the administrator export panel.

## payroll-empty-invalid
### th | 07 · อ่านข้อความเมื่อยังดาวน์โหลดไม่ได้
**ตำแหน่ง:** ผู้ดูแล → รายได้และค่าสอน → วันที่สอนและข้อความใต้ช่องวันที่

1. ถ้าไม่มีรายงานที่อนุมัติแล้วในวันที่เลือก จะมีคำอธิบายว่าไม่มีไฟล์ให้ส่งออก และปุ่มดาวน์โหลดจะปิดไว้
2. ถ้าวันที่ไม่ถูกต้อง ข้ามสองรอบ หรือวันเริ่มอยู่หลังวันสิ้นสุด ให้แก้วันที่ตามข้อความแจ้ง
3. ถ้าข้อมูลคาบเรียนหรือยอดที่อนุมัติไม่ครบหรือไม่ถูกต้อง ให้โหลดใหม่และตรวจข้อมูลก่อนส่งออก ระบบจะไม่สร้างไฟล์ที่มีปัญหานั้น

**ผลที่ควรเห็น:** แก้วันที่ให้ถูกต้องและมีรายงานที่อนุมัติครบถ้วนก่อนปุ่มจะใช้ได้ เดโมข้อมูลเดิมอาจไม่มีรายงาน จึงไม่ควรสร้างรายงานใหม่เพียงเพื่อให้ปุ่มเปิด

**หลักฐานภาพ:** ภาพ 07:55 แสดงกรณีวันที่ 15–16 ตุลาคมข้ามรอบ พร้อมข้อความผิดพลาด กรณีช่วงว่างตรวจผ่านก่อนภาพนี้ แต่ไม่ได้แสดงในภาพเดียวกัน

### en | 07 · Understand disabled-download feedback
**Location:** Admin → Income & pay → Teaching dates and the explanation below them.

1. If no approved reports fall within the dates, an empty explanation appears and download is disabled.
2. If dates are invalid, cross two periods or put start after end, correct them using the message.
3. If approved meeting/payment data is missing or invalid, reload and inspect it before exporting. The affected file is blocked.

**Expected:** download becomes available only with valid dates and complete approved reports. The retained demo may be empty; do not create a report just to enable the button.

**Picture evidence:** the 07:55 image shows 15–16 October crossing two periods and its error. The empty-range state was checked before this shot; it is not pictured simultaneously.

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
### th | ความคืบหน้าสำหรับการนำเสนอ
**พร้อมในเดโมภายในเครื่อง:** โค้ดค้นหาชั้นเรียน ส่งออกช่วงวันที่และระยะเวลา และคำแนะนำก่อนทดสอบคลาวด์ผ่านการรีวิวและได้รับอนุมัติรวมโค้ด คู่มือและชุดภาพช่วยให้ทดลองขั้นตอนจริงได้

**ยังไม่ได้เปิดบนคลาวด์:** URL โรงเรียน บัญชีโฮสต์ และการใช้งานจริงยังไม่ผ่านการรับรอง TEST/R17 และการเปิดใช้งานต้องเป็นรอบที่เจ้าของอนุมัติ

**ค่าแรงยังเป็น shadow:** เครื่องมือ R18 พร้อมในเดโม แต่การส่งมอบให้ผู้ทำเงินเดือนและ R19 กระทบยอดเดือนกันยายนยังค้างอยู่ ไม่ถือว่ายอดจริงหรือการจ่ายผ่านแล้ว

**ก่อนเปิดจริง:** เจ้าของต้องเลือกขอบเขต วันและรอบทำงาน ยืนยันข้อมูลส่วนตัวที่จำเป็น ผ่านการทดสอบโฮสต์/ปริมาณผู้ใช้ ให้ครูทดลองอุปกรณ์จริง และตัดสินข้อกำหนดข้อมูลที่ยังพักไว้ก่อนนำข้อมูลจริงขึ้นคลาวด์ ข้อเสนอ 14 ตุลาคมเป็นเพียงแผนเพื่ออนุมัติหรือปรับ ยังไม่ใช่วันเปิดที่ยืนยันแล้ว

[อ่านข้อเสนอเปิดใช้งานครั้งแรกเพื่ออนุมัติหรือปรับ (ต้นฉบับภาษาอังกฤษ)](../reviews/2026-10-01-first-launch-plan.md) แยกจากการอนุมัติรวมโค้ดที่เสร็จแล้ว

**ขอบเขตหลักฐาน:** นำภาพประกอบที่รีวิวแล้ว 48 ไฟล์จากสองชุดมาใช้ซ้ำ ภาษาไทย/อังกฤษ PC/แท็บเล็ต/โทรศัพท์จำลอง ไม่มีการจับภาพใหม่ในคู่มือนี้ ไม่มีการรับรอง iPhone/iPad/Android จริง หุ่นยนต์ หรือความสามารถรองรับผู้ใช้วันละ 100–1000 คน ภาพแบ่งหน้าชั้นเรียนไม่ได้พิสูจน์การรับโหลดพร้อมกัน

### en | Progress for the presentation
**Locally ready:** reviewed class browsing, period/duration payroll export and TEST-preflight guidance have Owner-approved source merges. This manual and the numbered decks make the local workflows inspectable.

**Hosted launch pending:** the school URL, hosted accounts and production operation remain unverified. TEST/R17 and deployment require an Owner-approved session.

**Payroll stays shadow:** R18 tooling is locally ready; payroll-person handover and R19 September reconciliation remain open. Real totals and payment acceptance have not passed.

**Before first launch:** the Owner chooses scope, date and windows; supplies required private facts; completes hosted/load checks and staff trials on real devices; and resolves the parked applicable data prerequisite before any real cloud load. A proposed 14 October start is for approval or revision, not an adopted launch date.

Read the [first-launch proposal for approval or revision (English source)](../reviews/2026-10-01-first-launch-plan.md), separately from the completed source-merge approval.

**Evidence limits:** 48 reused reviewed illustrations from two packs, Thai/English on PC/tablet/emulated phone. This manual makes no new captures. Physical iPhone/iPad/Android, robotics and capacity for 100–1000 daily users are unproven. Class-list pagination is not a simultaneous-load result.

## evidence-links
### th | อ่านคู่มือเดิมและหลักฐานตามวันที่
- [คู่มือเดิม 49 การใช้งาน](http://127.0.0.1:5181/2026-09-30_2215_user-manual/index.html): ใช้ต่อสำหรับงานเดิม ภาพมีวันที่และบริบทกำกับ
- [ภาพปัจจุบันหลัง W4 เวลา 00:32](http://127.0.0.1:5181/2026-10-01_0032_current-build/index.html): 56 การตรวจ 168 ภาพ PC/โทรศัพท์ ไม่ใช่ภาพชั้นเรียน/ค่าแรงใหม่ทั้งหมด
- [ชุดค้นหาชั้นเรียนเวลา 02:17](http://127.0.0.1:5181/2026-10-01_0217_class-browser/index.html): 24 ภาพจากชั้นเรียนเดโมชั่วคราว
- [ชุดส่งออกค่าแรงเวลา 07:55](http://127.0.0.1:5181/2026-10-01_0755_payroll-export/index.html): 24 ภาพจากข้อมูลการดำเนินงานจำลอง และตรวจบัญชีจริงแยกไว้

### en | Read the earlier manual and dated evidence
- [Original 49-card manual](http://127.0.0.1:5181/2026-09-30_2215_user-manual/index.html): retained guidance for existing work, with dated contextual pictures.
- [00:32 post-W4 current-build pack](http://127.0.0.1:5181/2026-10-01_0032_current-build/index.html): 56 checks and 168 PC/phone images; it predates the complete new class/payroll capture.
- [02:17 class-browser pack](http://127.0.0.1:5181/2026-10-01_0217_class-browser/index.html): 24 images using temporary synthetic class fixtures.
- [07:55 payroll-export pack](http://127.0.0.1:5181/2026-10-01_0755_payroll-export/index.html): 24 browser-mocked operation images, with separate actual-role login verification.

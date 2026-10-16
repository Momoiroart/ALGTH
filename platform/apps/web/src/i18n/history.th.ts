import type { historyEn } from './history.en';
export const historyTh: typeof historyEn = {
  meetingUnavailable: 'ไม่มีรายละเอียดคาบเรียนนี้แล้ว', reference: 'เลขอ้างอิงรายการ',
  noNames: 'อย่าใส่ชื่อเด็กหรือชื่อบุคคลใด ๆ เหตุผลนี้จะถูกเก็บไว้ในประวัติการเปลี่ยนแปลง',
  reasonLimit: 'ไม่เกิน 500 ตัวอักษร',
  entities: { sessions: 'คาบเรียน', classes: 'ชั้นเรียน', teaching_logs: 'รายงานการสอน', rooms: 'ห้อง', pay_rates: 'อัตราค่าสอน', pay_periods: 'รอบค่าสอน', profiles: 'บัญชี', class_lesson_access: 'สิทธิ์เข้าบทเรียน' },
  title: 'ประวัติการเปลี่ยนแปลง', help: 'กรองรายการที่บันทึกไว้ทั้งหมด แสดงเวลาประเทศไทย (UTC+7)',
  action: 'ประเภทการเปลี่ยนแปลง', all: 'ทุกประเภท', actor: 'ผู้เปลี่ยนแปลง', everyone: 'ทุกคน', from: 'ตั้งแต่วันที่', to: 'ถึงวันที่',
  apply: 'ใช้ตัวกรอง', clear: 'ล้างตัวกรอง', loading: 'กำลังโหลดประวัติ…', error: 'โหลดประวัติไม่ได้ โปรดลองอีกครั้ง', retry: 'ลองอีกครั้ง',
  empty: 'ไม่มีรายการเปลี่ยนแปลงที่ไม่ซ้ำในหน้านี้ ลองหน้าอื่นหรือล้างตัวกรอง', previous: 'ก่อนหน้า', next: 'ถัดไป', page: n => `หน้า ${n}`,
  meeting: 'ประวัติของคาบนี้', invalid: 'ลิงก์คาบเรียนหรือช่วงวันที่ไม่ถูกต้อง กรุณาล้างตัวกรองแล้วลองใหม่',
  when: 'เวลา', who: 'ผู้เปลี่ยนแปลง', what: 'การเปลี่ยนแปลง', system: 'ระบบ', unknown: 'ไม่ได้บันทึก', reason: 'เหตุผล',
  before: 'ก่อนเปลี่ยน', after: 'หลังเปลี่ยน', details: 'รายละเอียดทางเทคนิคที่บันทึกไว้', legacy: 'ไม่ได้บันทึกเหตุผลไว้',
  fields: { starts_at: 'เริ่ม', ends_at: 'สิ้นสุด', teacher_id: 'ครู', room_id: 'ห้อง', status: 'สถานะ', room_share_requested: 'ใช้ห้องร่วมสำหรับคาบนี้', teacher_overlap_ok: 'อนุญาตให้ครูสอนคาบซ้อนกัน', mixed_pay_mode: 'ค่าสอนคลาสผสม' },
  yes: 'ใช่', no: 'ไม่', statuses: { scheduled: 'จัดตารางแล้ว', cancelled: 'ยกเลิก', completed: 'เสร็จสิ้น', draft: 'ฉบับร่าง', submitted: 'ส่งแล้ว', approved: 'อนุมัติแล้ว', rejected: 'ส่งคืน', active: 'ใช้งาน', suspended: 'ระงับ' },
  modes: { highest: 'จ่ายคาบที่ค่าสอนสูงสุดครั้งเดียว', separate: 'จ่ายแยกคาบ' },
  actions: { 'session.edited': 'แก้ไขคาบเรียน', 'session.rescheduled': 'ย้ายคาบเรียน', 'session.cancelled': 'ยกเลิกคาบเรียน', 'session.created': 'จองคาบเรียน', 'class.updated': 'แก้ไขชั้นเรียน', 'class.created': 'สร้างชั้นเรียน', 'room.updated': 'แก้ไขห้อง', 'teaching_log.approved': 'อนุมัติรายงาน', 'teaching_log.rejected': 'ส่งรายงานคืน' },
};

export const queueEn = {
  title: 'Queue', intro: 'New sign-ups, pupils to place in a class, and slips waiting for a decision.',
  placeTitle: 'Linked, not in a class yet',
  placeHelp: 'Pupils from linked sign-ups who are in no active class. Adding a pupil here is the same as adding them in the class roster.',
  placeEmpty: 'Every linked pupil is in a class.', asked: (course: string) => `Asked for: ${course}`, anyCourse: 'No course chosen',
  classLabel: 'Class', matching: 'teaches this course', add: 'Add to class', added: 'Added to the class.', noClasses: 'No active class to add to.',
  slipsTitle: 'Slips waiting', slipsEmpty: 'No slips are waiting.',
  slipsHelp: 'Shows submitted slips from every active class. Each time the list loads, one audit entry is recorded per class.',
  loadSlips: 'Show waiting slips', loading: 'Loading…', loadError: 'The linked sign-ups could not be loaded.', retry: 'Try again',
};
export const queueTh: typeof queueEn = {
  title: 'คิวงาน', intro: 'คำขอสมัครใหม่ นักเรียนที่ยังไม่มีชั้นเรียน และสลิปที่รอตรวจ',
  placeTitle: 'เชื่อมบัญชีแล้ว ยังไม่มีชั้นเรียน',
  placeHelp: 'นักเรียนจากคำขอที่เชื่อมบัญชีแล้วแต่ยังไม่อยู่ในชั้นเรียนที่เปิดอยู่ การเพิ่มที่นี่เหมือนกับการเพิ่มในรายชื่อชั้นเรียน',
  placeEmpty: 'นักเรียนที่เชื่อมบัญชีแล้วทุกคนมีชั้นเรียนแล้ว', asked: (course: string) => `ขอเรียน: ${course}`, anyCourse: 'ไม่ได้เลือกคอร์ส',
  classLabel: 'ชั้นเรียน', matching: 'สอนคอร์สนี้', add: 'เพิ่มเข้าชั้นเรียน', added: 'เพิ่มเข้าชั้นเรียนแล้ว', noClasses: 'ไม่มีชั้นเรียนที่เปิดอยู่ให้เพิ่ม',
  slipsTitle: 'สลิปรอตรวจ', slipsEmpty: 'ไม่มีสลิปที่รอตรวจ',
  slipsHelp: 'แสดงสลิปที่ส่งมาจากทุกชั้นเรียนที่เปิดอยู่ ทุกครั้งที่โหลดรายการ ระบบบันทึกประวัติหนึ่งรายการต่อชั้นเรียน',
  loadSlips: 'แสดงสลิปรอตรวจ', loading: 'กำลังโหลด…', loadError: 'โหลดคำขอที่เชื่อมบัญชีแล้วไม่สำเร็จ', retry: 'ลองอีกครั้ง',
};

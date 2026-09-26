import type { StudentCopy } from './student.en';

export const studentTh: StudentCopy = {
  loading: 'กำลังเปิดพื้นที่ของเธอ…', loadError: 'ยังเปิดข้อมูลไม่ได้ ลองอีกครั้งนะ', tryAgain: 'ลองอีกครั้ง',
  explorer: 'นักสำรวจของเธอ', nextDiscovery: 'การค้นพบครั้งต่อไป', hello: (name: string) => `สวัสดี ${name}`,
  letsLearn: 'ไปเรียนกัน', myWorld: 'โลกของฉัน', myLessons: 'บทเรียนของฉัน', explore: 'เริ่มสำรวจ',
  noLessons: 'คุณครูจะเปิดบทเรียนให้ชั้นเรียนของเธอเร็ว ๆ นี้', makeItYours: 'ออกแบบในสไตล์เธอ',
  onboardingTitles: ['สร้างนักสำรวจของเธอ', 'เลือกหน้าตาที่ชอบ', 'เลือกชุดของเธอ', 'สีโปรดของเธอ', 'ตั้งชื่อโลกของเธอ'],
  yourSpace: 'พื้นที่นี้เป็นของเธอ', step: (current: number, total: number) => `ขั้นที่ ${current} จาก ${total}`,
  preview: 'ตัวอย่างนักสำรวจของเธอ', shape: 'รูปร่าง', bodies: ['คลาสสิก', 'กลม'], skinTone: 'สีผิว',
  faces: ['ยิ้ม', 'ร่าเริง', 'แว่นตา'], hairs: ['ปัดข้าง', 'ผมตั้ง', 'ผมหยิก'],
  colors: ['ม่วง', 'ทะเล', 'เบอร์รี', 'ป่าไม้', 'แสงแดด'], ownColor: 'เลือกสีของตัวเอง',
  worldQuestion: 'โลกของเธอชื่ออะไรดี?', worldPlaceholder: 'สวนมหัศจรรย์ของฉัน',
  saveFailed: 'ยังบันทึกไม่ได้ ลองอีกครั้งนะ', back: 'กลับ', next: 'ต่อไป', saving: 'กำลังบันทึก…', finish: 'ไปสำรวจกัน',
};

import { useAuth } from '../auth/AuthProvider';

// Rule 39. Parent copy names no person and uses no pronouns.
export const slipEn = {
  title: 'Payment slip', upload: 'Upload payment slip', another: 'Upload another slip',
  help: 'JPEG, PNG, WebP or PDF, up to 5 MB. Only the school office can see the slip.',
  uploading: 'Step 1 of 2: sending the file…', checking: 'Step 2 of 2: checking the file…', done: 'Slip sent. The office will check it.',
  statuses: { submitted: 'Waiting for the office', accepted: 'Accepted', rejected: 'Not accepted, a new slip can be sent' },
  sent: (date: string) => `Sent ${date}`, view: 'Show slip', open: 'Open slip (link works for 1 minute)', remove: 'Remove',
  removeConfirm: 'Remove this slip? This cannot be undone.', removed: 'Slip removed.', loading: 'Loading slips…', loadError: 'Slips could not be loaded.', retry: 'Retry',
  errors: { type: 'This file type cannot be sent. Choose a JPEG, PNG, WebP or PDF file.', size: 'This file is over 5 MB. Choose a smaller file.',
    off: 'Slip upload is not open yet.', denied: 'This slip cannot be opened or changed from this account.', reviewed: 'The office has already checked this slip, so it can no longer be removed.',
    badFile: 'The file did not match its type. Choose the original slip file.', limit: 'Too many uploads today. Please try again tomorrow.',
    missing: 'This slip is no longer there.', upload_failed: 'The file could not be sent. Please try again.', failed: 'Something went wrong. Please try again.' },
  // Admin
  adminTitle: 'Payment slips', adminEmpty: 'No slips for this session.', pupil: 'Pupil', uploader: 'Sent by', accept: 'Accept', reject: 'Reject',
  reviewed: 'Review saved.', adminNote: 'Teachers never see slips. Each view and review is recorded in the audit history.',
};
export type SlipCopy = typeof slipEn;
export const slipTh: SlipCopy = {
  title: 'สลิปการโอน', upload: 'ส่งสลิปการโอน', another: 'ส่งสลิปอีกใบ',
  help: 'ไฟล์ JPEG, PNG, WebP หรือ PDF ไม่เกิน 5 MB สลิปจะเห็นได้เฉพาะเจ้าหน้าที่ของโรงเรียน',
  uploading: 'ขั้นที่ 1 จาก 2: กำลังส่งไฟล์…', checking: 'ขั้นที่ 2 จาก 2: กำลังตรวจไฟล์…', done: 'ส่งสลิปแล้ว เจ้าหน้าที่จะตรวจสอบ',
  statuses: { submitted: 'รอเจ้าหน้าที่ตรวจ', accepted: 'ตรวจแล้ว ถูกต้อง', rejected: 'ไม่ผ่านการตรวจ ส่งสลิปใหม่ได้' },
  sent: (date: string) => `ส่งเมื่อ ${date}`, view: 'ดูสลิป', open: 'เปิดสลิป (ลิงก์ใช้ได้ 1 นาที)', remove: 'ลบ',
  removeConfirm: 'ลบสลิปนี้หรือไม่ การลบย้อนกลับไม่ได้', removed: 'ลบสลิปแล้ว', loading: 'กำลังโหลดสลิป…', loadError: 'โหลดสลิปไม่สำเร็จ', retry: 'ลองอีกครั้ง',
  errors: { type: 'ส่งไฟล์ประเภทนี้ไม่ได้ เลือกไฟล์ JPEG, PNG, WebP หรือ PDF', size: 'ไฟล์ใหญ่เกิน 5 MB เลือกไฟล์ที่เล็กลง',
    off: 'ยังไม่เปิดให้ส่งสลิป', denied: 'บัญชีนี้เปิดหรือแก้ไขสลิปนี้ไม่ได้', reviewed: 'เจ้าหน้าที่ตรวจสลิปนี้แล้ว จึงลบไม่ได้',
    badFile: 'ไฟล์ไม่ตรงกับประเภทของไฟล์ เลือกไฟล์สลิปต้นฉบับ', limit: 'วันนี้ส่งหลายครั้งเกินไป ลองใหม่พรุ่งนี้',
    missing: 'ไม่พบสลิปนี้แล้ว', upload_failed: 'ส่งไฟล์ไม่สำเร็จ ลองอีกครั้ง', failed: 'เกิดข้อผิดพลาด กรุณาลองอีกครั้ง' },
  adminTitle: 'สลิปการโอน', adminEmpty: 'ไม่มีสลิปสำหรับคาบนี้', pupil: 'นักเรียน', uploader: 'ส่งโดย', accept: 'ผ่าน', reject: 'ไม่ผ่าน',
  reviewed: 'บันทึกผลการตรวจแล้ว', adminNote: 'ครูไม่เห็นสลิป ทุกครั้งที่เปิดดูหรือตรวจ ระบบจะบันทึกในประวัติการเปลี่ยนแปลง',
};

export const useSlipCopy = () => useAuth().locale === 'en' ? slipEn : slipTh;
export const slipDate = (value: string, locale: 'th' | 'en') => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(value));

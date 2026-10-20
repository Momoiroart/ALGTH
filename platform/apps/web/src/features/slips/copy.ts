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
    off: 'Slip upload is not open yet.', qrOff: 'The automatic QR check is off.', denied: 'This slip cannot be opened or changed from this account.', reviewed: 'The office has already checked this slip, so it can no longer be removed.',
    badFile: 'The file did not match its type. Choose the original slip file.', limit: 'Too many uploads today. Please try again tomorrow.',
    missing: 'This slip is no longer there.', upload_failed: 'The file could not be sent. Please try again.', failed: 'Something went wrong. Please try again.' },
  // Admin
  adminTitle: 'Payment slips', adminEmpty: 'No slips for this session.', pupil: 'Pupil', uploader: 'Sent by', accept: 'Accept', reject: 'Reject',
  reviewed: 'Review saved.', adminNote: 'Teachers never see slips. Each view and review is recorded in the audit history.',
  // Rule 39i, admin only: the automatic QR check advises; the admin still accepts or rejects.
  check: {
    verdicts: { valid: 'QR check: found at the bank', invalid: 'QR check: not a valid slip', not_found: 'QR check: not found at the bank', not_checked: 'QR check: not checked', reused: 'Reused slip: this transfer was sent before' },
    reasons: { incomplete: 'the check did not finish', pdf: 'PDF slips are checked by eye', unsupported_format: 'WebP slips are checked by eye',
      unreadable: 'the QR could not be read', unsupported_qr: 'no bank slip QR was found', bad_checksum: 'the QR failed its own checksum', file_missing: 'the file was not found',
      quota: 'the check limit for this plan is used up', rate_limited: 'too many checks just now', vendor_auth: 'the check service key was not accepted',
      vendor_down: 'the check service did not answer', timeout: 'the check service took too long', vendor_rejected: 'the check service did not accept the QR',
      vendor_error: 'the check service gave an unexpected answer' } as Record<string, string>,
    amount: (value: string) => `${value} THB`, transferred: (date: string) => `transferred ${date}`, checked: (date: string) => `Checked ${date}`,
    receiver: 'Receiving account', amountMatch: 'Amount vs fee', yes: 'matches', no: 'does not match', unknown: 'not known', notCompared: 'not compared (no fee set)',
    earlier: 'Show earlier slip', again: 'Check again', done: 'Check finished.', advisory: 'The QR check only advises. Accept or reject stays with the admin.',
  },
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
    off: 'ยังไม่เปิดให้ส่งสลิป', qrOff: 'การตรวจ QR อัตโนมัติปิดอยู่', denied: 'บัญชีนี้เปิดหรือแก้ไขสลิปนี้ไม่ได้', reviewed: 'เจ้าหน้าที่ตรวจสลิปนี้แล้ว จึงลบไม่ได้',
    badFile: 'ไฟล์ไม่ตรงกับประเภทของไฟล์ เลือกไฟล์สลิปต้นฉบับ', limit: 'วันนี้ส่งหลายครั้งเกินไป ลองใหม่พรุ่งนี้',
    missing: 'ไม่พบสลิปนี้แล้ว', upload_failed: 'ส่งไฟล์ไม่สำเร็จ ลองอีกครั้ง', failed: 'เกิดข้อผิดพลาด กรุณาลองอีกครั้ง' },
  adminTitle: 'สลิปการโอน', adminEmpty: 'ไม่มีสลิปสำหรับคาบนี้', pupil: 'นักเรียน', uploader: 'ส่งโดย', accept: 'ผ่าน', reject: 'ไม่ผ่าน',
  reviewed: 'บันทึกผลการตรวจแล้ว', adminNote: 'ครูไม่เห็นสลิป ทุกครั้งที่เปิดดูหรือตรวจ ระบบจะบันทึกในประวัติการเปลี่ยนแปลง',
  check: {
    verdicts: { valid: 'ตรวจ QR: พบรายการที่ธนาคาร', invalid: 'ตรวจ QR: ไม่ใช่สลิปที่ถูกต้อง', not_found: 'ตรวจ QR: ไม่พบรายการที่ธนาคาร', not_checked: 'ตรวจ QR: ยังไม่ได้ตรวจ', reused: 'สลิปซ้ำ: รายการโอนนี้เคยส่งมาแล้ว' },
    reasons: { incomplete: 'การตรวจไม่เสร็จ', pdf: 'สลิป PDF ต้องตรวจด้วยตา', unsupported_format: 'สลิป WebP ต้องตรวจด้วยตา',
      unreadable: 'อ่าน QR ไม่ได้', unsupported_qr: 'ไม่พบ QR ของสลิปธนาคาร', bad_checksum: 'QR ไม่ผ่านการตรวจผลรวม', file_missing: 'ไม่พบไฟล์',
      quota: 'ใช้สิทธิ์ตรวจของแพ็กเกจครบแล้ว', rate_limited: 'ตรวจถี่เกินไปในขณะนี้', vendor_auth: 'บริการตรวจไม่รับคีย์',
      vendor_down: 'บริการตรวจไม่ตอบ', timeout: 'บริการตรวจใช้เวลานานเกินไป', vendor_rejected: 'บริการตรวจไม่รับ QR นี้',
      vendor_error: 'บริการตรวจตอบกลับผิดปกติ' },
    amount: (value: string) => `${value} บาท`, transferred: (date: string) => `โอนเมื่อ ${date}`, checked: (date: string) => `ตรวจเมื่อ ${date}`,
    receiver: 'บัญชีผู้รับ', amountMatch: 'ยอดเทียบค่าเรียน', yes: 'ตรงกัน', no: 'ไม่ตรงกัน', unknown: 'ไม่ทราบ', notCompared: 'ไม่ได้เทียบ (ยังไม่มีค่าเรียนในระบบ)',
    earlier: 'ดูสลิปที่ส่งก่อนหน้า', again: 'ตรวจอีกครั้ง', done: 'ตรวจเสร็จแล้ว', advisory: 'ผลตรวจ QR เป็นเพียงข้อมูลประกอบ ผู้ดูแลเป็นผู้ตัดสินว่าผ่านหรือไม่ผ่าน',
  },
};

export const useSlipCopy = () => useAuth().locale === 'en' ? slipEn : slipTh;
export const slipDate = (value: string, locale: 'th' | 'en') => Number.isFinite(Date.parse(value))
  ? new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
  : (locale === 'en' ? slipEn : slipTh).check.unknown;

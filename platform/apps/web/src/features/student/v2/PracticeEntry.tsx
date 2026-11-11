import { useState } from 'react';
import { HkicoExamRunner } from './HkicoExamRunner';

/** Optional rehearsal only. Mounts inside LessonPage AFTER its RLS-backed lesson lookup.
 * Deliberately receives no onRun/onComplete callbacks: replaying an answer cannot earn XP.
 */
export function PracticeEntry({ studentId, locale }: { studentId: string; locale: 'en' | 'th' }) {
  const [open, setOpen] = useState(false);
  return <section className="practice-entry" aria-label={locale === 'th' ? 'แบบฝึกเสริม' : 'Optional practice'}>
    <p>{locale === 'th'
      ? 'ตัวอย่างอ่านโค้ดที่แต่งขึ้น ไม่ใช่ข้อสอบ HKICO ที่ตรวจสอบแล้ว บันทึกเฉพาะอุปกรณ์นี้ ไม่ให้ XP หรือปลดล็อกบทเรียน ทำแบบฝึกจริงด้านล่างเพื่อบันทึกผลกับระบบ'
      : 'Authored trace examples, not verified HKICO questions. Walkthrough history stays on this device; no XP or lesson unlocks. Use the lesson below for server-recorded work.'}</p>
    <button type="button" className="trace-btn" style={{ minHeight: 44 }} aria-expanded={open} onClick={() => setOpen(value => !value)}>
      {locale === 'th' ? (open ? 'ปิดแบบฝึกเสริม' : 'เปิดตัวอย่างอ่านโค้ด') : (open ? 'Close optional practice' : 'Open trace walkthrough')}
    </button>
    {open && <HkicoExamRunner embedded studentId={studentId} locale={locale} onExit={() => setOpen(false)}/>}
  </section>;
}

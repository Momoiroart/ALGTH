import { useState } from 'react';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import { HkicoExamRunner } from './HkicoExamRunner';

export interface PracticeEntryProps {
  studentId: string;
  locale: 'en' | 'th';
  initialOpen?: boolean;
}

/** Optional rehearsal only. Mounts inside LessonPage AFTER its RLS-backed lesson lookup.
 * Deliberately receives no onRun/onComplete callbacks: replaying an answer cannot earn XP.
 */
export function PracticeEntry({ studentId, locale, initialOpen = false }: PracticeEntryProps) {
  const [open, setOpen] = useState(initialOpen);
  const t = (locale === 'en' ? studentEn : studentTh).v2.practice;
  return <section className="practice-entry" aria-label={t.label}>
    <p>{t.note}</p>
    <button type="button" className="trace-btn" style={{ minHeight: 44 }} aria-expanded={open} onClick={() => setOpen(value => !value)}>
      {open ? t.close : t.open}
    </button>
    {open && <HkicoExamRunner embedded studentId={studentId} locale={locale} onExit={() => setOpen(false)}/>}
  </section>;
}

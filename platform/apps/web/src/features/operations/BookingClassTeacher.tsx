import { useEffect, useId, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import { bookingClassTeacherEn } from '../../i18n/booking-class-teacher.en';
import { bookingClassTeacherTh } from '../../i18n/booking-class-teacher.th';
import { friendlyError, useOpsCopy, type Row } from './useOps';
import { readBookingClassTeacher, saveBookingClassTeacher, type ClassTeacherResult } from './bookingClassTeacherModel';
import './booking-class-teacher.css';

/** Mounted with an org/user/class key. Separate from per-meeting teacher inputs. */
export function BookingClassTeacher({ row, teachers, disabled, onBlocked }: {
  row: Row; teachers: Row[]; disabled: boolean; onBlocked: (blocked: boolean) => void;
}) {
  const auth = useAuth(), query = useQueryClient(), ops = useOpsCopy(), id = useId();
  const copy = auth.locale === 'en' ? bookingClassTeacherEn : bookingClassTeacherTh;
  const [choice, setChoice] = useState(''), [busy, setBusy] = useState(false), [unknown, setUnknown] = useState(false);
  const [error, setError] = useState(''), [notice, setNotice] = useState<'saved' | 'other' | 'empty' | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const guard = useRef(false), mounted = useRef(false), feedback = useRef<HTMLParagraphElement>(null);
  const needsTeacher = !row.teacher_id && !confirmed;
  const blocked = busy || unknown || (needsTeacher && !!choice);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; onBlocked(false); }; }, [onBlocked]);
  useEffect(() => { onBlocked(blocked); }, [blocked, onBlocked]);
  useEffect(() => { if (!busy && (error || notice)) feedback.current?.focus(); }, [busy, error, notice]);
  const apply = (r: ClassTeacherResult) => {
    setUnknown(false); setChoice(''); setConfirmed(!!r.teacherId);
    setNotice(r.saved ? 'saved' : r.teacherId ? 'other' : 'empty');
    for (const key of ['calendar-metadata', 'operations']) void query.invalidateQueries({ queryKey: [key] }).catch(() => {});
  };
  const save = async (readOnly: boolean) => {
    if (guard.current || disabled || (!readOnly && (!choice || !needsTeacher || unknown))) return;
    guard.current = true; onBlocked(true); setBusy(true); setError(''); setNotice(null);
    try {
      const db = await getSupabaseClient();
      const result = await (readOnly ? readBookingClassTeacher : saveBookingClassTeacher)(db, auth.profile?.org_id ?? '', row.id, choice);
      if (mounted.current) apply(result);
    } catch (reason) {
      if (mounted.current) { const uncertain = (reason as { code?: string })?.code === 'assignment_unknown';
        setUnknown(uncertain); setError(uncertain ? copy.unknown : friendlyError(reason, ops)); }
    } finally { guard.current = false; if (mounted.current) setBusy(false); }
  };
  if (!needsTeacher && !notice && !unknown && !busy) return null;
  return <section className="booking-class-teacher" aria-labelledby={`${id}-title`} aria-busy={busy}>
    <h4 id={`${id}-title`}>{copy.label}</h4>
    {needsTeacher && <><strong>{copy.warning}</strong><p id={`${id}-help`}>{copy.help}</p></>}
    {needsTeacher && <div className="booking-class-teacher-actions">
      <label className="ops-field">{copy.label}<select disabled={disabled || busy || unknown} value={choice}
        aria-describedby={`${id}-help${error ? ` ${id}-feedback` : ''}`} aria-invalid={!!error}
        onChange={e => { setChoice(e.target.value); setError(''); setNotice(null); onBlocked(!!e.target.value); }}>
        <option value="">{copy.choose}</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.display_name}</option>)}
      </select></label>
      <button type="button" disabled={disabled || busy || unknown || !choice} onClick={() => void save(false)}>{busy ? copy.saving : copy.save}</button>
    </div>}
    {needsTeacher && !teachers.length && <p>{copy.noTeachers}</p>}
    {!!choice && !error && !busy && <p>{copy.selected}</p>}
    {(error || notice) && <p ref={feedback} id={`${id}-feedback`} tabIndex={-1} role={error ? 'alert' : 'status'}>{error || (notice && copy[notice])}</p>}
    {unknown && <button type="button" disabled={disabled || busy} onClick={() => void save(true)}>{copy.retry}</button>}
  </section>;
}

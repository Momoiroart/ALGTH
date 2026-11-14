import { useAuth } from '../../auth/AuthProvider';
import { guidedSetupReviewEn, guidedSetupReviewTh } from '../../../i18n/guided-setup-review';
import type { SetupPupil } from '../classSetup';
import './guided-setup-review.css';
import { useEffect, useRef } from 'react';

export type SetupReviewDetails = {
  name: string; code: string; branch: string; teacher: string; platform: string;
  starts: string; ends: string; meetings: number; time: string; minutes: number; room: string;
  modeLabel?: string;
  estimatedPay?: { amount: number; perMinutes: number; total: number; confirmed: boolean } | null;
};

/** A confirmation of this request only; later course/booking stages are never implied saved. */
export function GuidedSetupReview({ details, pupils, joined = [], chosenDates, onEdit, disabled }: {
  details: SetupReviewDetails; pupils: SetupPupil[]; joined?: string[]; chosenDates: boolean;
  onEdit: (step: number) => void; disabled: boolean;
}) {
  const { locale } = useAuth();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const t = locale === 'en' ? guidedSetupReviewEn : guidedSetupReviewTh;
  const date = (value: string) => value ? new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium', timeZone: 'Asia/Bangkok',
  }).format(new Date(`${value}T12:00:00+07:00`)) : t.empty;
  const edit = (step: number, label: string) => <button type="button" disabled={disabled} onClick={() => onEdit(step)}>{label}</button>;
  const booking = chosenDates && details.meetings > 0;
  return <section className="guided-setup-review" aria-label={t.title}>
    <header><h3 ref={heading} tabIndex={-1}>{t.title}</h3></header>
    <div className="guided-setup-review-section"><h4>{t.steps[0]}</h4>{edit(0, t.editCourse)}</div>
    <dl>
      <dt>{t.class}</dt><dd>{details.name}{details.code && ` · ${details.code}`}{details.branch && ` · ${details.branch}`}</dd>
      <dt>{t.teacher}</dt><dd>{details.teacher || t.empty}</dd>
      <dt>{t.platform}</dt><dd>{details.platform}</dd>
    </dl>
    <div className="guided-setup-review-section"><h4>{t.steps[1]}</h4>{edit(1, t.editSchedule)}</div>
    {booking ? <dl>
      {details.modeLabel && <><dt>{t.schedulePattern}</dt><dd>{details.modeLabel}</dd></>}
      <dt>{t.dates}</dt><dd>{date(details.starts)} — {date(details.ends)}</dd>
      <dt>{t.meetings}</dt><dd>{t.meetingLine(details.meetings, details.time, details.minutes, details.room || t.roomLater)}</dd>
      {details.estimatedPay && <><dt>{t.payEstimate}</dt><dd><strong>{t.payRateLine(details.estimatedPay.amount, details.estimatedPay.perMinutes, details.estimatedPay.total)}</strong></dd></>}
    </dl> : <p>{t.noBookings}</p>}
    <div className="guided-setup-review-section"><h4>{t.pupils}</h4>{edit(2, t.editPupils)}</div>
    {pupils.length ? <ul>{pupils.map(pupil => <li key={pupil.row_id}>
      <strong>{pupil.display_name}</strong>{pupil.username && <span>{pupil.username}</span>}
      {pupil.parent_email && <span>{pupil.parent_email}</span>}
    </li>)}</ul> : <p>{t.noPupils}</p>}
    {joined.map(email => <p key={email}>{t.joinedFamily(email)}</p>)}
    <h4>{t.stages}</h4><ol><li>{t.saveClass}</li>{!!pupils.length && <li>{t.savePupils}</li>}{booking && <li>{t.bookDates(details.meetings)}</li>}</ol>
  </section>;
}

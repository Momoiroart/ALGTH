import { irregularBookingEn } from '../../i18n/irregular-booking.en';
import { irregularBookingTh } from '../../i18n/irregular-booking.th';
import { formatBangkok } from './domain';
import type { BatchWarning } from './irregularBookingModel';
import type { OpsData } from './useOps';

export function bookingWarningText(w: BatchWarning, data: Pick<OpsData, 'classes' | 'profiles'>, locale: 'en' | 'th') {
  const t = locale === 'en' ? irregularBookingEn : irregularBookingTh;
  if (w.reason === 'branch-unknown') return t.travelUnknown;
  const time = `${formatBangkok(w.starts_at, locale)} – ${formatBangkok(w.ends_at, locale)}`;
  if (w.reason === 'travel') return `${t.travelWarning(w.branch, w.other_branch, Math.floor(w.gap_minutes))} ${time}`;
  const cls = data.classes.find(c => c.id === w.class_id);
  return t.overlapWarning(data.profiles.find(p => p.id === w.teacher_id)?.display_name ?? w.teacher_id, cls?.code ?? cls?.name ?? w.class_id, time);
}

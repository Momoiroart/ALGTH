// Pure helpers for the operations pages. Pay rules live in @algorithmics/pay.
export { bangkokToday, computeSessionPay, payPeriodFor, COURSE_RATES } from '../../../../../packages/pay/src/index';

const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const escapeIcs = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

/** Calendar snapshot with one reminder at 08:00 Bangkok on the day before each class. */
export function exportICS(sessions: { id: string; starts_at: string; ends_at: string; name: string; room: string }[]) {
  const events = sessions.flatMap((s) => {
    const start = new Date(s.starts_at);
    const localDate = new Date(start.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
    const alarm = new Date(new Date(localDate + 'T01:00:00Z').getTime() - 86_400_000);
    return [
      'BEGIN:VEVENT',
      `UID:${s.id}@algorithmics.invalid`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(new Date(s.ends_at))}`,
      `SUMMARY:${escapeIcs(s.name)}`,
      `LOCATION:${escapeIcs(s.room)}`,
      'BEGIN:VALARM',
      `TRIGGER;VALUE=DATE-TIME:${stamp(alarm)}`,
      'ACTION:DISPLAY',
      'DESCRIPTION:Class tomorrow',
      'END:VALARM',
      'END:VEVENT',
    ];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Algorithmics Thailand//School Calendar//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}

/** RFC 4180 CSV. Cells starting with = + - @ are prefixed so spreadsheets do not run them as formulas. */
export function toCSV(rows: (string | number | boolean | null | undefined)[][]) {
  const cell = (v: string | number | boolean | null | undefined) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s) && typeof v === 'string') s = "'" + s;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

/** Value from <input type="datetime-local">, read as Bangkok time, to an ISO instant. */
export function bangkokInputToIso(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw new Error('Expected YYYY-MM-DDTHH:mm');
  return new Date(value + ':00+07:00').toISOString();
}

export function formatBangkok(iso: string, locale: 'th' | 'en') {
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH', {
    timeZone: 'Asia/Bangkok', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso));
}

export function downloadText(name: string, content: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

import { useId, useState } from 'react';
import { validRange } from './historyModel';
import { historyEn, historyTh } from './history.i18n';

/**
 * Native pickers follow the browser/OS locale (a Thai admin may see mm/dd/yyyy), so the line under each input always
 * says the chosen day in words in the app language, and says "No date chosen" while it is empty. The line is always
 * rendered, so From and To keep the same height (A1-D1) and the words settle which day a numeric date means (A1-D2).
 */
export function HistoryDateField({ name, label, initialValue, locale, helpId }: {
  name: 'from' | 'to'; label: string; initialValue: string; locale: 'en' | 'th'; helpId: string;
}) {
  const id = useId(), [value, setValue] = useState(initialValue), copy = locale === 'th' ? historyTh : historyEn;
  const caption = validRange(value, value) ? new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', {
    timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric',
  }).format(new Date(`${value}T00:00:00Z`)) : '';
  return <div className="admin-history-date">
    <label htmlFor={id}>{label}</label>
    <input id={id} type="date" name={name} required min="2000-01-01" max="2099-12-31" lang={locale === 'th' ? 'th-TH' : 'en-GB'}
      value={value} onChange={event => setValue(event.target.value)} aria-describedby={`${helpId} ${id}-date`} />
    <p id={`${id}-date`} className="admin-history-date-words">
      {caption ? <>{copy.dateChosen} <time dateTime={value}>{caption}</time></> : copy.noDate}
    </p>
  </div>;
}

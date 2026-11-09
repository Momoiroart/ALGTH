import { useId, useState } from 'react';
import { validRange } from './historyModel';

/** Native pickers follow the browser/OS locale; the adjacent caption follows the app language. */
export function HistoryDateField({ name, label, initialValue, locale, helpId }: {
  name: 'from' | 'to'; label: string; initialValue: string; locale: 'en' | 'th'; helpId: string;
}) {
  const id = useId(), [value, setValue] = useState(initialValue);
  const caption = validRange(value, value) ? new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', {
    timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric',
  }).format(new Date(`${value}T00:00:00Z`)) : '';
  return <div className="admin-history-date">
    <label htmlFor={id}>{label}</label>
    <input id={id} type="date" name={name} required min="2000-01-01" max="2099-12-31" lang={locale === 'th' ? 'th-TH' : 'en-GB'}
      value={value} onChange={event => setValue(event.target.value)} aria-describedby={`${helpId}${caption ? ` ${id}-date` : ''}`} />
    {caption && <time id={`${id}-date`} dateTime={value}>{caption}</time>}
  </div>;
}

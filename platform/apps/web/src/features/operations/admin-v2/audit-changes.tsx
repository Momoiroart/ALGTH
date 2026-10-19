import { historyEn } from '../../../i18n/history.en';
import { historyTh } from '../../../i18n/history.th';
import { auditChangesEn, auditChangesTh } from './audit-changes.i18n';
import './audit-changes.css';

/** Presentation of the already-localized values supplied by readableAuditEvent. */
export function AuditChanges({ changes, locale, contextName }: {
  changes: readonly { label: string; before: string; after: string }[];
  locale: 'en' | 'th';
  contextName?: string;
}) {
  const copy = locale === 'en' ? auditChangesEn : auditChangesTh;
  const history = locale === 'en' ? historyEn : historyTh;
  const title = contextName ? `${copy.title}: ${contextName}` : copy.title;
  if (!changes.length) return null;
  return <div className="admin-audit-changes" role="region" aria-label={title} tabIndex={0}>
    <table role="table" aria-label={title}>
      <caption>{copy.title}</caption>
      <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">{copy.field}</th><th role="columnheader" scope="col">{history.before}</th><th role="columnheader" scope="col">{history.after}</th></tr></thead>
      <tbody role="rowgroup">{changes.map((change, index) => <tr role="row" key={`${change.label}:${index}`}>
        <th role="rowheader" scope="row">{change.label}</th><td role="cell" data-label={history.before}>{change.before}</td><td role="cell" data-label={history.after}>{change.after}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}

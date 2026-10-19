import { historyEn } from '../../../i18n/history.en';
import { historyTh } from '../../../i18n/history.th';
import { auditChangesEn, auditChangesTh } from './audit-changes.i18n';
import './audit-changes.css';

/** Presentation of the already-localized values supplied by readableAuditEvent. */
export function AuditChanges({ changes, locale }: {
  changes: readonly { label: string; before: string; after: string }[];
  locale: 'en' | 'th';
}) {
  const copy = locale === 'en' ? auditChangesEn : auditChangesTh;
  const history = locale === 'en' ? historyEn : historyTh;
  if (!changes.length) return null;
  return <div className="admin-audit-changes" role="region" aria-label={copy.title} tabIndex={0}>
    <table>
      <caption>{copy.title}</caption>
      <thead><tr><th scope="col">{copy.field}</th><th scope="col">{history.before}</th><th scope="col">{history.after}</th></tr></thead>
      <tbody>{changes.map((change, index) => <tr key={`${change.label}:${index}`}>
        <th scope="row">{change.label}</th><td>{change.before}</td><td>{change.after}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}

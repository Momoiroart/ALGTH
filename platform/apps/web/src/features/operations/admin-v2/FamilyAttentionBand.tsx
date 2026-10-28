import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router';
import { daysOpen, familyAttentionCounts, familyFix, type FamilyAttention, type FamilyIssue } from './familyAttention';
import { familyRecordEn, familyRecordTh } from './family-record.i18n';
import './school-today.css';

/** Card a7-families: "N families need you", oldest first, one fix each. Invites are sent from the child's class, so the
 * invite and child-with-no-parent fixes open that class; the parent fixes open the parent's family record. */
export function FamilyAttentionBand({ attention, failed, locale, id, now, onParent, retry }: {
  attention: FamilyAttention | undefined; failed: boolean; locale: 'en' | 'th'; id: string; now: Date;
  onParent: (parent: string, trigger: HTMLButtonElement) => void; retry: () => void;
}) {
  const copy = locale === 'th' ? familyRecordTh : familyRecordEn;
  if (failed) return <div className="school-today"><section className="school-today-band" data-state="error" aria-labelledby={`${id}-band`}>
    <h2 id={`${id}-band`}>{copy.bandError}</h2><button type="button" onClick={retry}>{copy.retry}</button>
  </section></div>;
  if (!attention) return <div className="school-today"><section className="school-today-band" data-state="loading" aria-busy="true">
    <p role="status">{copy.bandLoading}</p>
  </section></div>;
  const signedIn = new Set(attention.signed_in);
  const issue = (item: FamilyIssue, index: number) => {
    const child = item.student_name ?? copy.unknownName, parent = item.parent_name ?? copy.unknownName;
    const title = item.kind === 'invite' ? copy.inviteOpen(daysOpen(item.since, now)) : item.kind === 'no_parent' ? copy.noParent
      : item.kind === 'no_child' ? copy.noChild : copy.unchecked;
    const detail = item.kind === 'no_child' ? `${parent} · ${item.parent_id && signedIn.has(item.parent_id) ? copy.seesNothing : copy.neverSignedIn}`
      : item.kind === 'unchecked' ? copy.pair(parent, child) : `${child} · ${item.class_name ?? copy.noClass}`;
    const label = item.kind === 'invite' ? copy.openClass : item.kind === 'no_parent' ? copy.linkParent : item.kind === 'no_child' ? copy.linkChild : copy.checkLink;
    const name = item.kind === 'no_child' || item.kind === 'unchecked' ? parent : child, fix = familyFix(item);
    return <li key={`${item.kind}:${item.parent_id ?? ''}:${item.student_id ?? ''}:${index}`} className="school-today-issue" data-kind={item.kind}>
      <strong><AlertTriangle size={18} aria-hidden="true" />{title}</strong><span>{detail}</span>
      {fix && 'to' in fix ? <Link to={fix.to} aria-label={copy.fixFor(label, name)}>{label}</Link>
        : fix ? <button type="button" aria-label={copy.fixFor(label, name)} onClick={event => onParent(fix.parent, event.currentTarget)}>{label}</button> : null}
    </li>;
  };
  const { items, total } = attention;
  const counts = familyAttentionCounts(items);
  const allIdentified = total === items.length && items.every(item => item.parent_id);
  return <div className="school-today">
    {total ? <section className="school-today-band" data-state="issues" aria-labelledby={`${id}-band`}>
      <h2 id={`${id}-band`}>{allIdentified ? copy.needYou(counts.families) : copy.issuesNeedYou(total)}</h2>
      <p>{copy.oldestFirst}{total > items.length ? ` · ${copy.showingOldest(items.length)}` : ''}</p>
      {!allIdentified && <p>{copy.identifiedScope(counts.families, counts.children)}</p>}
      <ul className="school-today-issues">{items.slice(0, 4).map(issue)}</ul>
      {items.length > 4 && <details><summary>{copy.moreIssues(items.length - 4)}</summary><ul className="school-today-issues">{items.slice(4).map((item, index) => issue(item, index + 4))}</ul></details>}
    </section> : <section className="school-today-band" data-state="clear" aria-labelledby={`${id}-band`}>
      <h2 id={`${id}-band`}><CheckCircle2 size={22} aria-hidden="true" />{copy.allClear}</h2><p>{copy.allClearHint}</p>
    </section>}
  </div>;
}

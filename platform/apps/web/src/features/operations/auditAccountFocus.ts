/** Reveal only an already-rendered account. Never selects or fetches a different role's data. */
export function focusAuditAccount(id: string, doc: Pick<Document, 'getElementById'> = document): boolean {
  const row = doc.getElementById(`account-${id}`);
  if (!row) return false;
  for (let parent: HTMLElement | null = row; parent; parent = parent.parentElement) {
    if (parent.hidden) return false;
  }
  for (let parent = row.parentElement; parent; parent = parent.parentElement) {
    if (parent.tagName === 'DETAILS') parent.setAttribute('open', '');
  }
  row.focus();
  row.scrollIntoView?.({ block: 'nearest' });
  return true;
}

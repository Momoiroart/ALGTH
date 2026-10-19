import type { Row } from './useOps';
/** Presentation only. Never archives or changes the stored lifecycle. */
export function archiveMonth(row: Row, today: string): string | null {
  const ended = typeof row.ends_on === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.ends_on) && row.ends_on < today;
  if (!ended && row.status !== 'archived' && !row.declined_at) return null;
  if (ended) return row.ends_on.slice(0,7);
  // No end date is invented for archived classes.
  return 'unknown';
}
export function archiveOrder(rows: Row[], today: string) {
  return [...rows].sort((a,b) => {
    const x=archiveMonth(a,today),y=archiveMonth(b,today);
    if(x===y) return 0;
    if(x===null) return -1;
    if(y===null) return 1;
    if(x==='unknown') return 1;
    if(y==='unknown') return -1;
    return y.localeCompare(x);
  });
}
export function archiveGroups(rows: Row[], today: string) {
  const current:Row[]=[], years=new Map<string,Map<string,Row[]>>();
  for(const row of archiveOrder(rows,today)) {
    const month=archiveMonth(row,today);
    if(month===null) { current.push(row); continue; }
    const year=month==='unknown' ? 'unknown' : month.slice(0,4);
    if(!years.has(year)) years.set(year,new Map());
    const months=years.get(year)!;
    months.set(month,[...(months.get(month) ?? []),row]);
  }
  return {current,years};
}

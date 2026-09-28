// Display-only helpers for the pay summary visuals. Amounts are never recalculated here: they come from
// my_pay_summary / approved logs, which follow the confirmed school pay rules.

const dayIndex = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000);

/** Where "today" sits in the pay period (0–1), and whole days until payday (negative once paid). */
export function periodTimeline(start: string, end: string, payday: string, today: string) {
  const length = dayIndex(end) - dayIndex(start) + 1;
  const elapsed = Math.min(Math.max(dayIndex(today) - dayIndex(start) + 1, 0), length);
  return { progress: length > 0 ? elapsed / length : 0, daysToPayday: dayIndex(payday) - dayIndex(today) };
}

/** Percent widths for a stacked bar; an empty total gives an empty bar rather than NaN. */
export function shares(values: number[]) {
  const total = values.reduce((sum, v) => sum + Math.max(v, 0), 0);
  return values.map(v => (total > 0 ? (Math.max(v, 0) / total) * 100 : 0));
}

export const reportStatusOrder = ['approved', 'submitted', 'rejected', 'draft', 'imported'] as const;

/** Report counts per status, in a fixed display order. */
export function statusCounts(logs: { status?: string }[]) {
  const order: readonly string[] = logs.some(log => log.status === 'cancelled-history') ? [...reportStatusOrder, 'cancelled-history'] : reportStatusOrder;
  return order.map(status => ({ status, count: logs.filter(l => l.status === status).length }));
}

import type { Row } from './useOps';

/** Mirror current RPC eligibility; older sessions have no arbitrary lookback cutoff. */
export function reportableSessions(sessions: Row[], logs: Row[], teacherId: string | undefined, now = Date.now()) {
  return sessions.filter(s => s.teacher_id === teacherId && s.status === 'scheduled' && new Date(s.starts_at).getTime() <= now)
    .filter(s => !logs.some(l => l.session_id === s.id && l.author_id === teacherId && l.status !== 'draft' && l.status !== 'rejected'))
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at));
}

/** Keep every report status visible, including imported history; no client pay recalculation. */
export function groupReports(logs: Row[], sessions: Row[], classes: Row[]) {
  const groups = new Map<string, { id: string; name: string; reports: { log: Row; session: Row | undefined }[] }>();
  for (const log of logs) {
    const session = sessions.find(s => s.id === log.session_id);
    const id = session?.class_id ?? '';
    if (!groups.has(id)) groups.set(id, { id, name: classes.find(c => c.id === id)?.name ?? '', reports: [] });
    groups.get(id)!.reports.push({ log, session });
  }
  return [...groups.values()].map(g => ({ ...g, reports: g.reports.sort((a, b) => (b.session?.starts_at ?? b.log.created_at ?? '').localeCompare(a.session?.starts_at ?? a.log.created_at ?? '')) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

import { type DenseDayInput, type DenseDayEntry } from '../denseDayModel';
import { buildSafeDay, dayRelations } from '../dayLanesModel';
type Row = Record<string, any>;
export function indexCoverWorkload(input: DenseDayInput) {
  const dates = new Map<string, Row[]>();
  for (const row of input.sessions) {
    if (row.status !== 'scheduled' || !row.teacher_id || !Number.isFinite(Date.parse(row.starts_at))) continue;
    const day = new Date(Date.parse(row.starts_at) + 7 * 3600000).toISOString().slice(0,10);
    const rows = dates.get(day) ?? []; rows.push(row); dates.set(day, rows);
  }
  const teachers = new Map<string, DenseDayEntry[]>();
  for (const [selectedDate, sessions] of dates) for (const entry of buildSafeDay({...input, selectedDate, sessions})) {
    const rows = teachers.get(entry.teacherId) ?? []; rows.push(entry); teachers.set(entry.teacherId, rows);
  }
  for (const rows of teachers.values()) rows.sort((a,b)=>Date.parse(a.session.starts_at)-Date.parse(b.session.starts_at));
  return teachers;
}
export function coverWorkload(input: DenseDayInput, session: Row | null | undefined, teachers: Row[], index = indexCoverWorkload(input)) {
  if (!session || !Number.isFinite(Date.parse(session.starts_at)) || !Number.isFinite(Date.parse(session.ends_at))) return [];
  const template = buildSafeDay({...input, sessions:[session]})[0];
  if (!template) return [];
  return teachers.filter(teacher => teacher.status === 'active').map(teacher => {
    const candidate = {...template,teacherId:teacher.id,session:{...template.session,teacher_id:teacher.id}};
    const peers = (index.get(teacher.id) ?? []).filter(entry=>entry.session.id!==session.id);
    const busy = peers.filter(entry => Date.parse(entry.session.starts_at) < Date.parse(session.ends_at) && Date.parse(entry.session.ends_at) > Date.parse(session.starts_at));
    // Compare only this candidate with this teacher's bookings, never all peer pairs.
    const travel = peers.flatMap(entry => (dayRelations([candidate,entry]).get(session.id)?.travel ?? []).map(link=>({...link,entry})));
    return { teacher, busy, travel };
  }).sort((a,b) => a.busy.length - b.busy.length || String(a.teacher.display_name).localeCompare(String(b.teacher.display_name)));
}

import { buildDenseDay, type DenseDayInput } from '../denseDayModel';
import { dayRelations } from '../dayLanesModel';
type Row = Record<string, any>;
export function coverWorkload(input: DenseDayInput, session: Row, teachers: Row[]) {
  const entries = input.sessions.filter(row => row.id !== session.id && row.status === 'scheduled').flatMap(row => {
    if (!Number.isFinite(Date.parse(row.starts_at))) return [];
    return buildDenseDay({ ...input, sessions:[row], selectedDate:new Date(Date.parse(row.starts_at) + 7 * 3600000).toISOString().slice(0,10) });
  });
  return teachers.filter(teacher => teacher.status === 'active').map(teacher => {
    const candidate = buildDenseDay({ ...input, sessions:[{...session,teacher_id:teacher.id}] })[0];
    const busy = entries.filter(entry => entry.teacherId === teacher.id && Date.parse(entry.session.starts_at) < Date.parse(session.ends_at) && Date.parse(entry.session.ends_at) > Date.parse(session.starts_at));
    const travel = candidate ? dayRelations([candidate,...entries]).get(session.id)?.travel ?? [] : [];
    return { teacher, busy, travel:travel.map(link => ({...link,entry:entries.find(entry => entry.session.id === link.id)!})) };
  }).sort((a,b) => a.busy.length - b.busy.length || String(a.teacher.display_name).localeCompare(String(b.teacher.display_name)));
}

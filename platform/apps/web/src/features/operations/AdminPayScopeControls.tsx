import { adminPayEn } from '../../i18n/adminPay.en';
import { adminPayTh } from '../../i18n/adminPay.th';
import { UNASSIGNED_BRANCH, type AdminPayFilters } from './adminPayScope';
import './admin-pay-scope.css';

export type { AdminPayFilters } from './adminPayScope';
type Choice = { id: string; name: string };
type Props = {
  filters: AdminPayFilters; branches: string[]; teachers: Choice[]; classes: Choice[]; locale: 'en' | 'th';
  invalidFilter: boolean; invalidDates?: boolean; onChange: (patch: Partial<AdminPayFilters>) => void; onReset: () => void;
};

/** A single visible scope for report totals and the controlled payroll export beneath it. */
export function AdminPayScopeControls({ filters, branches, teachers, classes, locale, invalidFilter, invalidDates = false, onChange, onReset }: Props) {
  const copy = locale === 'en' ? adminPayEn : adminPayTh;
  const branchChoices = [...new Set(branches.map(branch => branch.trim() ? branch : UNASSIGNED_BRANCH))];
  const branchName = (branch: string) => branch === UNASSIGNED_BRANCH ? copy.unassigned : branch;
  const teacherName = (teacher: Choice) => teacher.name.trim() || `${copy.teacher} · ${teacher.id}`;
  const className = (group: Choice) => group.name.trim() || `${copy.classLabel} · ${group.id}`;
  const missingBranch = !!filters.branch && !branchChoices.includes(filters.branch);
  const chosenTeacher = teachers.find(teacher => teacher.id === filters.teacherId);
  const missingTeacher = !!filters.teacherId && !chosenTeacher;
  const chosenClass = classes.find(group => group.id === filters.classId);
  const missingClass = !!filters.classId && !chosenClass;
  const unavailable = (value: string) => `${copy.unavailable}: ${value}`;
  const branchText = !filters.branch ? copy.allBranches : missingBranch ? unavailable(branchName(filters.branch)) : branchName(filters.branch);
  const teacherText = !filters.teacherId ? copy.allTeachers : chosenTeacher ? teacherName(chosenTeacher) : unavailable(filters.teacherId);
  const classText = !filters.classId ? copy.allClasses : chosenClass ? className(chosenClass) : unavailable(filters.classId);
  const dateText = (value: string) => {
    const parsed = new Date(`${value}T12:00:00Z`);
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
      ? new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(parsed)
      : value ? unavailable(value) : copy.unavailable;
  };
  const invalid = invalidFilter || missingBranch || missingTeacher || missingClass;
  const invalidProps = (missing: boolean) => ({ 'aria-invalid': missing || undefined, 'aria-describedby': missing ? 'admin-pay-filter-error' : undefined });

  return <section className="admin-pay-controls" aria-labelledby="admin-pay-filters-title" aria-describedby="admin-pay-scope-help">
    <header><div><h2 id="admin-pay-filters-title">{copy.title}</h2><p id="admin-pay-scope-help">{copy.scopeHelp}</p></div>
      <button type="button" className="admin-pay-reset" onClick={onReset}>{copy.reset}</button></header>
    <div className="admin-pay-filter-fields">
      <label htmlFor="payroll-start" className="admin-pay-date">{copy.from}<input id="payroll-start" type="date" value={filters.start}
        aria-describedby="payroll-date-help payroll-error" aria-invalid={invalidDates || undefined} onChange={event => onChange({ start: event.target.value })} /></label>
      <label htmlFor="payroll-end" className="admin-pay-date">{copy.to}<input id="payroll-end" type="date" value={filters.end}
        aria-describedby="payroll-date-help payroll-error" aria-invalid={invalidDates || undefined} onChange={event => onChange({ end: event.target.value })} /></label>
      <label htmlFor="admin-pay-branch">{copy.branch}<select id="admin-pay-branch" value={filters.branch} onChange={event => onChange({ branch: event.target.value })} {...invalidProps(missingBranch)}>
        <option value="">{copy.allBranches}</option>
        {missingBranch && <option value={filters.branch}>{unavailable(branchName(filters.branch))}</option>}
        {branchChoices.map(branch => <option key={branch} value={branch}>{branchName(branch)}</option>)}
      </select></label>
      <label htmlFor="admin-pay-teacher">{copy.teacher}<select id="admin-pay-teacher" value={filters.teacherId} onChange={event => onChange({ teacherId: event.target.value })} {...invalidProps(missingTeacher)}>
        <option value="">{copy.allTeachers}</option>
        {missingTeacher && <option value={filters.teacherId}>{unavailable(filters.teacherId)}</option>}
        {teachers.map(teacher => <option key={teacher.id} value={teacher.id}>{teacherName(teacher)}</option>)}
      </select></label>
      <label htmlFor="admin-pay-class">{copy.classLabel}<select id="admin-pay-class" value={filters.classId ?? ''} onChange={event => onChange({ classId: event.target.value })} {...invalidProps(missingClass)}>
        <option value="">{copy.allClasses}</option>
        {missingClass && <option value={filters.classId}>{unavailable(filters.classId!)}</option>}
        {classes.map(group => <option key={group.id} value={group.id}>{className(group)}</option>)}
      </select></label>
    </div>
    <p id="payroll-date-help" className="ops-muted">{copy.datesHelp}</p>
    {invalid && <p id="admin-pay-filter-error" className="ops-flag" role="alert">{copy.invalidFilter}</p>}
    <dl className="admin-pay-scope-values">
      {[[copy.from, dateText(filters.start)], [copy.to, dateText(filters.end)], [copy.branch, branchText], [copy.teacher, teacherText], [copy.classLabel, classText]].map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  </section>;
}

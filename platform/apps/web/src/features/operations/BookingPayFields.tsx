import { useId } from 'react';
import { useCoursePayCopy, CourseRateSummary } from './CoursePayEditor';
import { COURSE_PAY_KEYS, confirmedCourseRate, inheritedCoursePay, validRateDay, type BookingPayChoice, type CoursePayKind } from './coursePayDefaults';
import { useOpsCopy, type Row } from './useOps';
import type { OperationalCourse } from './operationalCourses';

export function BookingPayFields({ choice, onChange, onReset, course, rates, day }: {
  choice: BookingPayChoice; onChange: (value: BookingPayChoice) => void; onReset: () => void;
  course?: OperationalCourse; rates?: Row[]; day: string;
}) {
  const copy = useCoursePayCopy(), ops = useOpsCopy(), id = useId();
  const draft = { courseId: course?.id ?? '', revision: course?.revision ?? 0, kind: choice.kind, levels: choice.levels };
  return <fieldset className="ops-workspace booking-pay-fields">
    <legend>{copy.kind}</legend>
    {course && <p className="course-inherited-pay"><strong>{course.name}</strong> · {choice.useCourse ? copy.inherited : copy.manualChoice}</p>}
    <label className="ops-field">{ops.payKind}<select name="payKind" value={choice.kind} onChange={e => onChange({ ...choice, kind: e.target.value as CoursePayKind, useCourse: false })}>
      {Object.entries(ops.payKinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select></label>
    {choice.kind === 'regular' && <fieldset className="course-teachers"><legend>{copy.levels}</legend>
      {[...new Set([...COURSE_PAY_KEYS, ...choice.levels])].map(key => <label key={key} className="ops-check"><input type="checkbox" name="level" value={key} checked={choice.levels.includes(key)} disabled={!choice.levels.includes(key) && choice.levels.length >= 4}
        onChange={e => onChange({ ...choice, useCourse: false, levels: e.target.checked ? [...choice.levels, key] : choice.levels.filter(value => value !== key) })} /><span>{copy.keyNames[key as keyof typeof copy.keyNames] ?? key}</span></label>)}
    </fieldset>}
    {inheritedCoursePay(course) && !choice.useCourse && <button type="button" onClick={onReset}>{copy.useDefaults}</button>}
    <p className="ops-muted">{copy.inheritedHelp}</p>
    {rates === undefined ? <p className="ops-muted">{copy.ratesElsewhere}</p> : <>
      <p><CourseRateSummary draft={draft} rates={rates} day={day} /></p>
      {!confirmedCourseRate(draft, rates, day) && <p>{validRateDay(day) ? copy.noRate : copy.chooseDate}</p>}
    </>}
    {choice.kind === 'IL' && <p id={`${id}-il`}>{copy.il}</p>}
  </fieldset>;
}

import { useEffect, useMemo, useState } from 'react';
import type { StudentCopy } from '../../../i18n/student.en';
import type { MapLesson, MapModule } from '../courseMapModel';
import { CourseChart } from './CourseChart';
import { ChartChanges, chartUnits, type MapChange } from './model';
import { moduleLook } from './islandLooks';

const changes = new ChartChanges();
/** Non-HKICO modules keep their original living sea, now with the same kit signs, bar and cards as the overview. */
export function ModuleSea({ modules, lessons, classId, courseId, learner, locale, friend, t, kind }: {
  modules: MapModule[]; lessons: MapLesson[]; classId: string; courseId: string; learner: string; locale: string;
  friend: 'wun' | 'tumtum' | 'tao'; t: StudentCopy; kind?: (courseId: string) => string | undefined;
}) {
  const [change, setChange] = useState<MapChange>({ completed: [], opened: [] });
  useEffect(() => { setChange(changes.observe(learner, classId, lessons)); }, [learner, classId, lessons]);
  const units = useMemo(() => chartUnits(modules, lessons).map((unit, index) => {
    const { models, tint, flag } = moduleLook(unit.scene, unit.id, index);
    return { ...unit, cluster: models, tint, flag };
  }), [modules, lessons]);
  const destinations = useMemo(() => {
    const knightModules = new Set(units.filter(unit => unit.scene === 'knight').map(unit => unit.id));
    return modules.map(module => ({ id: module.id, slug: knightModules.has(module.id) ? 'coding-knight' : '', title: module.title }));
  }, [modules, units]);
  return <>
    <CourseChart courses={destinations} lessons={lessons} classId={classId} locale={locale} t={t} kind={kind}
      moduleMap={{ units, courseId, friend }}/>
    <p className="chart-change" role="status">{change.completed.length ? t.chartCompleted(change.completed.length) : change.opened.length ? t.chartOpened(change.opened.length) : ''}</p>
  </>;
}

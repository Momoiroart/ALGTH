import { useEffect, useMemo, useState } from 'react';
import type { StudentCopy } from '../../../i18n/student.en';
import type { MapLesson, MapModule } from '../courseMapModel';
import { CourseChart } from './CourseChart';
import { ChartChanges, chartUnits, type MapChange } from './model';
import { moduleLook } from './islandLooks';

const changes = new ChartChanges();
const KNIGHT_WORLD_TITLES = [
  { en: 'World 1 · Linear Algorithms (Lantern Isles)', th: 'โลกที่ 1 · อัลกอริทึมเชิงเส้น (เกาะโคมไฟ)' },
  { en: 'World 2 · Loops (Frost Peak)', th: 'โลกที่ 2 · ลูปและทำซ้ำ (ยอดเขาหิมะ)' },
  { en: 'World 3 · ScratchJr Adventure', th: 'โลกที่ 3 · ผจญภัย ScratchJr' },
] as const;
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
    const knightModules = units.filter(unit => unit.scene === 'knight').map(unit => unit.id);
    // Owner 1 Dec: the Coding Knight worlds' own names. The database may still hold legacy titles such as
    // "Module 3 · Code Worksheets", so Worlds 1-3 are named here by module order (presentation only, no data change).
    return modules.map(module => {
      const world = knightModules.indexOf(module.id);
      return { id: module.id, slug: world >= 0 ? 'coding-knight' : '', title: world >= 0 && KNIGHT_WORLD_TITLES[world] ? KNIGHT_WORLD_TITLES[world]! : module.title };
    });
  }, [modules, units]);
  return <>
    <CourseChart courses={destinations} lessons={lessons} classId={classId} locale={locale} t={t} kind={kind}
      moduleMap={{ units, courseId, friend }}/>
    <p className="chart-change" role="status">{change.completed.length ? t.chartCompleted(change.completed.length) : change.opened.length ? t.chartOpened(change.opened.length) : ''}</p>
  </>;
}

import { expect, it } from 'vitest';
import { traceLessons } from '../../../../../../courses/posn/src/lessons';
import { posnModules } from '../../../../../../courses/posn/src/modules';
import type { CourseMap, MapLesson } from '../courseMapModel';
import { courseUnits } from './CourseChart';
import { chartUnits } from './model';
it('propagates only exact canonical completed modules and never borrows another course completion',()=>{
  const module=posnModules[0]!;
  const lessons=traceLessons.filter(lesson=>lesson.module===module.slug).map(lesson=>({id:lesson.id,slug:lesson.id,moduleId:module.id,courseId:'posn',state:'completed',sortOrder:0,title:{en:lesson.id}})) as MapLesson[];
  const courses=[{id:'posn',slug:'posn'},{id:'other',slug:'posn'}] as CourseMap['courses'];
  expect(courseUnits(courses,lessons).map(unit=>unit.earned)).toEqual([['wun'],[]]);
  expect(courseUnits(courses,lessons.slice(1))[0]!.earned).toEqual([]);
  const unknown=lessons.map(row=>({...row,moduleId:'unrecognized'}));
  expect(courseUnits(courses,unknown)[0]!.earned).toEqual([]);
  const units=[{id:module.id,courseId:'posn',sortOrder:0,title:{en:'Loops'}}];
  expect(chartUnits(units,lessons)[0]!.earned).toEqual(['wun']);
  expect(chartUnits(units,lessons.slice(1))[0]!.earned).toEqual([]);
});

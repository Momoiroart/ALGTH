import { describe,expect,it } from 'vitest';
import { buildCatalogCourseTitles } from './catalogCourseTitles';
import type { OperationalCourse } from '../operationalCourses';
const operational:OperationalCourse={id:'ops',org_id:'org',name:'Web Design: Creative Studio',kind:'custom',status:'active',restrict_teachers:false,revision:1};
const data={courses:[{id:'course',title:{en:'Python Foundations — Level 2',th:'พื้นฐานไพธอน ระดับ 2'},slug:'python-foundations'}],class_courses:[{class_id:'class',course_id:'course'}],operational_courses:[operational],class_operational_courses:[{class_id:'ops-class',course_id:'ops'}]};
describe('catalog-backed school board course titles',()=>{
 it('preserves real catalog titles beyond the legacy allowlist',()=>{
  const titles=buildCatalogCourseTitles(data,'en');
  expect(titles.get('class')).toBe('Python Foundations — Level 2');
  expect(titles.get('ops-class')).toBe('Web Design: Creative Studio');
 });
 it('localizes published catalog titles with existing fallback rules',()=>{
  expect(buildCatalogCourseTitles(data,'th').get('class')).toBe('พื้นฐานไพธอน ระดับ 2');
  expect(buildCatalogCourseTitles({...data,courses:[{id:'course',title:{en:'English catalog title'}}]},'th').get('class')).toBe('English catalog title');
 });
 it('never falls back to raw class/session name or course_name metadata',()=>{
  const titles=buildCatalogCourseTitles({...data,class_courses:[],class_operational_courses:[],classes:[{id:'class',name:'CANARY CHILD',course_name:'CANARY CHILD'}],sessions:[{class_id:'class',course_name:'CANARY CHILD'}]} as typeof data,'en');
  expect(titles.size).toBe(0);
 });
 it('ignores broken links and uses operational precedence without inventing a title',()=>{
  expect(buildCatalogCourseTitles({...data,class_operational_courses:[{class_id:'class',course_id:'ops'}]},'en').get('class')).toBe(operational.name);
  expect(buildCatalogCourseTitles({...data,courses:[],operational_courses:[]},'en').size).toBe(0);
 });
});

import { courseNameFor, type OperationalLabels } from '../operationalCourses';
type Row=Record<string,any>;
type Catalog=OperationalLabels & {courses:Row[];class_courses:Row[]};
/** Course labels come only from linked catalog records, never session/class text. */
export function buildCatalogCourseTitles(data:Catalog,locale:'en'|'th'):ReadonlyMap<string,string> {
  const classIds=new Set([...data.class_courses,...(data.class_operational_courses??[])].map(link=>link.class_id).filter((id):id is string=>typeof id==='string' && !!id));
  const titles=new Map<string,string>();
  for(const id of classIds){
    const value=courseNameFor(data,id,locale);
    if(typeof value==='string' && value.trim())titles.set(id,value.trim());
  }
  return titles;
}

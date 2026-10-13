import type { Friend } from '@algorithmics/lantern-art';
import type { CourseMap } from '../courseMapModel';

/** A known selected class must use its own unlocks; unknown identifiers never become link context. */
export function lobbyScope(map: CourseMap, picked: string) {
  const classId = map.classes.length > 1 && map.classes.some(item => item.id === picked) ? picked : '';
  if (!classId) return { map, classId };
  const courses = map.classes.find(item => item.id === classId)!.courseIds;
  return { classId, map: { ...map, lessons: map.byClass.get(classId) ?? [], courses: map.courses.filter(item => courses.includes(item.id)), modules: map.modules.filter(item => courses.includes(item.courseId)) } };
}
export function dockFriend(slug = '', module = ''): Extract<Friend, 'wun' | 'tumtum' | 'tao'> {
  return slug === 'posn' ? module.includes('2564') ? 'tao' : 'tumtum' : 'wun';
}
export function playerKind(map: CourseMap, courseId: string) {
  const slug = map.courses.find(item => item.id === courseId)?.slug;
  return slug === 'luau' ? 'luau' : slug === 'posn' ? 'trace' : undefined;
}

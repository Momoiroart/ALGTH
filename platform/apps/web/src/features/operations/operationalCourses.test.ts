import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { calendarCourseCatalog, courseDraft, courseDraftError, courseNameFor, courseSaveArgs, loadOperationalLabels, type OperationalCourse } from './operationalCourses';
import { filterBrowserClasses, NO_BROWSER_FILTER } from './classBrowserModel';
import { filterCalendarSessions } from './calendarModel';
import { loadCourseCatalog } from './CourseCatalogWorkspace';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const course: OperationalCourse = { id: uuid(1), org_id: uuid(2), name: 'Synthetic Algonova', kind: 'algonova', status: 'active', restrict_teachers: false, revision: 3 };
const headers = { 'Content-Type': 'application/json' };
const clientWith = (fetch: typeof globalThis.fetch) => createClient('https://synthetic.example.test', 'synthetic-publishable-key', {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch },
});

describe('operational labels over current RLS-authorized metadata', () => {
  const data = { operational_courses: [course], class_operational_courses: [{ class_id: uuid(4), course_id: course.id }],
    courses: [{ id: course.id, title: { en: 'Local learning', th: 'บทเรียนในระบบ' } }], class_courses: [{ class_id: uuid(5), course_id: course.id }] };
  it('labels Algonova without attaching any published version or lesson', () => {
    expect(courseNameFor(data, uuid(4), 'th')).toBe('Synthetic Algonova');
    expect(courseNameFor(data, uuid(5), 'th')).toBe('บทเรียนในระบบ');
    expect(courseNameFor(data, uuid(6), 'en')).toBe('');
    expect(data.class_courses).toHaveLength(1);
  });
  it('keeps operational and published course filtering distinct, even with the same uuid', () => {
    const catalog = calendarCourseCatalog(data);
    const sessions = [{ id: uuid(11), class_id: uuid(4) }, { id: uuid(12), class_id: uuid(5) }];
    const filters = { classId: '', courseId: `ops:${course.id}`, teacherId: '', sessionStatus: '', classStatus: '' };
    expect(filterCalendarSessions(sessions, [], catalog.links, filters)).toEqual([sessions[0]]);
    expect(filterCalendarSessions(sessions, [], catalog.links, { ...filters, courseId: course.id })).toEqual([sessions[1]]);
    expect(catalog.courses).toHaveLength(2);
  });
  it('finds a class by its operational course within the active branch/teacher filters', () => {
    const classes = [{ id: uuid(4), name: 'A', branch: 'Samyan', teacher_id: uuid(7) }, { id: uuid(5), name: 'B', branch: 'Pinklao', teacher_id: uuid(8) }];
    const names = new Map([[uuid(4), course.name], [uuid(5), course.name]]);
    expect(filterBrowserClasses(classes, [], { ...NO_BROWSER_FILTER, query: 'algonova', branch: 'Samyan' }, names)).toEqual([classes[0]]);
    expect(filterBrowserClasses(classes, [], { ...NO_BROWSER_FILTER, query: 'algonova', teacher: uuid(8) }, names)).toEqual([classes[1]]);
  });
});

describe('catalog reads: old backend compatibility, bounded teacher data', () => {
  it('reads labels and class mappings using their full keysets past an API cap', async () => {
    const calls: URL[] = [];
    const client = clientWith(async input => {
      const url = new URL(String(input)); calls.push(url);
      const rows = url.searchParams.has('or') ? [] : url.pathname.endsWith('/operational_courses') ? [course] : [{ org_id: uuid(2), class_id: uuid(4), course_id: course.id }];
      return new Response(JSON.stringify(rows), { headers });
    });
    const result = await loadOperationalLabels(client);
    expect(result.operational_courses).toEqual([course]);
    expect(result.class_operational_courses).toHaveLength(1);
    expect(calls.filter(c => c.pathname.endsWith('/operational_courses')).map(c => c.searchParams.get('order'))).toEqual(['id.asc', 'id.asc']);
    expect(calls.filter(c => c.pathname.endsWith('/class_operational_courses')).map(c => c.searchParams.get('order'))).toEqual(['org_id.asc,class_id.asc', 'org_id.asc,class_id.asc']);
  });
  it.each(['PGRST205', '42P01'])('marks a missing migration unavailable (%s)', async code => {
    const client = clientWith(async () => new Response(JSON.stringify({ code, message: 'synthetic' }), { status: 404, headers }));
    expect(await loadOperationalLabels(client)).toEqual({ operational_courses: null, class_operational_courses: [] });
  });
  it('does not swallow a permission failure behind another missing-table response', async () => {
    const client = clientWith(async input => new Response(JSON.stringify({ code: String(input).includes('/class_operational_courses') ? '42501' : 'PGRST205' }), { status: 403, headers }));
    await expect(loadOperationalLabels(client)).rejects.toThrow();
  });
  it('fails closed on read failure instead of treating a course as unassigned', async () => {
    const client = clientWith(async () => new Response(JSON.stringify({ code: '57014' }), { status: 500, headers }));
    await expect(loadOperationalLabels(client)).rejects.toThrow();
  });
  it('loads only teacher profiles and retained selections, including paused former teachers', async () => {
    const requests: URL[] = [];
    const client = clientWith(async input => {
      const url = new URL(String(input)); requests.push(url);
      let rows: unknown[] = [];
      if (!url.searchParams.has('or')) {
        if (url.pathname.endsWith('/operational_courses')) rows = [course];
        if (url.pathname.endsWith('/user_roles')) rows = url.searchParams.get('role') === 'eq.admin'
          // uuid(9) is an admin who does not teach: never loaded as a teacher.
          ? [{ org_id: uuid(2), user_id: uuid(7), role: 'admin' }, { org_id: uuid(2), user_id: uuid(9), role: 'admin' }]
          : [{ org_id: uuid(2), user_id: uuid(7), role: 'teacher' }];
        if (url.pathname.endsWith('/operational_course_teachers')) rows = [{ org_id: uuid(2), course_id: course.id, teacher_id: uuid(8) }];
        if (url.pathname.endsWith('/profiles')) rows = [{ id: uuid(7), display_name: 'Synthetic active teacher', status: 'active' }, { id: uuid(8), display_name: 'Synthetic former teacher', status: 'frozen' }];
      }
      return new Response(JSON.stringify(rows), { headers });
    });
    const catalog = await loadCourseCatalog(client);
    expect(catalog.teachers.map(t => [t.id, t.available, t.admin])).toEqual([[uuid(7), true, true], [uuid(8), false, false]]);
    expect(requests.filter(r => r.pathname.endsWith('/profiles')).every(r => r.searchParams.get('id') === `in.(${uuid(7)},${uuid(8)})`)).toBe(true);
    expect([...new Set(requests.filter(r => r.pathname.endsWith('/user_roles')).map(r => r.searchParams.get('role')))].sort()).toEqual(['eq.admin', 'eq.teacher']);
  });
  it('drops archived and declined classes from course use, so they never raise a problem', async () => {
    const [running, archived, declined] = [uuid(11), uuid(12), uuid(13)], every = [running, archived, declined];
    const client = clientWith(async input => {
      const url = new URL(String(input));
      let rows: unknown[] = [];
      if (!url.searchParams.has('or')) {
        if (url.pathname.endsWith('/operational_courses')) rows = [course];
        if (url.pathname.endsWith('/class_operational_courses')) rows = every.map(class_id => ({ org_id: uuid(2), class_id, course_id: course.id }));
        if (url.pathname.endsWith('/class_courses')) rows = every.map(class_id => ({ org_id: uuid(2), class_id, course_id: uuid(20) }));
        if (url.pathname.endsWith('/classes')) rows = [{ id: running, status: 'active', declined_at: null }, { id: archived, status: 'archived', declined_at: null }, { id: declined, status: 'active', declined_at: '2026-10-01T00:00:00Z' }];
      }
      return new Response(JSON.stringify(rows), { headers });
    });
    const catalog = await loadCourseCatalog(client);
    expect(catalog.classLinks.map(row => row.class_id)).toEqual([running]);
    expect(catalog.classCourses.map(row => row.class_id)).toEqual([running]);
  });
});

describe('course save contract', () => {
  it('uses a stable id and revision for retries and ignores hidden teacher selections in all-teacher mode', () => {
    const draft = courseDraft(course, [{ course_id: course.id, teacher_id: uuid(7) }], uuid(99));
    const args = courseSaveArgs(draft);
    expect(args).toEqual({ p_id: course.id, p_revision: 3, p_name: course.name, p_kind: 'algonova', p_status: 'active', p_restrict: false, p_teachers: [] });
    expect(courseSaveArgs(draft)).toEqual(args);
    expect(courseDraft(undefined, [], uuid(99)).revision).toBe(0);
    expect(courseDraft(undefined, [], uuid(99)).id).toBe(uuid(99));
  });
  it('requires a teacher only for restricted courses and rejects control characters in names', () => {
    const draft = courseDraft(course, [], course.id);
    expect(courseDraftError(draft)).toBeNull();
    expect(courseDraftError({ ...draft, restricted: true })).toBe('teachers');
    expect(courseDraftError({ ...draft, restricted: true, teachers: [uuid(7)] })).toBeNull();
    for (const name of ['', ' ', 'Name\nline', 'name\u0000', 'x'.repeat(121)]) expect(courseDraftError({ ...draft, name })).toBe('name');
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { POSN_CONTENT_VERSION } from './catalog.ts';
import { traceLessons } from './lessons.ts';

// The boss preview's learning-access script (supabase/bootstrap/preview-learning.sql, B2). It must pin exactly the
// versions content.sql loads and this build plays, write an access row for every lesson (the course map shows only
// lessons that have one), refuse a real-data or production database, and touch nothing but the class's course pins
// and lesson access.
const root = new URL('../../../supabase/', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8').replace(/\r\n/g, '\n');
const script = read('bootstrap/preview-learning.sql');
const content = read('bootstrap/content.sql');
const luauVersion = (JSON.parse(readFileSync(new URL('../../luau/lesson-metadata.json', import.meta.url), 'utf8')) as { contentVersion: string }[])[0]!.contentVersion;
const statements = script.split('\n').filter(line => !line.trim().startsWith('--'));
const code = statements.join('\n');

describe('preview-learning.sql', () => {
  it('pins the versions content.sql loads and this build ships', () => {
    expect(code).toContain(`v.version = '${luauVersion}'`);
    expect(code).toContain(`v.version = '${POSN_CONTENT_VERSION}'`);
    expect(content).toContain(`'${luauVersion}',true)`);
    expect(content).toContain(`'${POSN_CONTENT_VERSION}',true)`);
    expect(code).toContain(`l.content_version in ('${luauVersion}', '${POSN_CONTENT_VERSION}')`);
    expect(code).toMatch(/v\.published and c\.published/);
  });
  it('writes an access row for every lesson: Luau 1-5 open, Luau 6-18 locked, every POSN lesson open', () => {
    expect(code).toContain("case when c.slug = 'posn' then 'open' when l.sort_order between 1 and 5 then 'open' else 'locked' end");
    expect(code).toContain("c.slug in ('luau', 'posn')");
    expect(code).not.toMatch(/'hidden'/); // hidden lessons drop out of the map: never used here
    // Every POSN lesson in the database, however many: the script selects them by course and version (P3 adds lessons).
    expect(traceLessons.length).toBeGreaterThanOrEqual(20);
    // Luau module 1 is exactly lessons 1-5 in the content the script opens.
    const luauModule1 = content.split('\n').filter(line => line.includes("'e1000000-0000-4000-8000-000000000001','") && line.includes("insert into public.lessons"));
    expect(luauModule1.map(line => Number(line.match(/',(\d+),'luau',/)?.[1]))).toEqual([1, 2, 3, 4, 5]);
  });
  it('re-runs safely: both inserts update on their primary key', () => {
    expect(code).toContain('on conflict (org_id, class_id, course_id) do update set version_id = excluded.version_id');
    expect(code).toContain('on conflict (org_id, class_id, lesson_id) do update set state = excluded.state, open_at = null');
  });
  it('guards: the typed preview confirmation first, one school, never a marked database, the class on our platform and active, the content loaded', () => {
    // Relief's 23:26 P3 #4: the TEST project is unmarked too, so the run must say 'preview' (the same setting as content.sql).
    const lines = statements.filter(line => line.trim());
    const begin = lines.indexOf('begin');
    expect(lines.slice(begin + 1, begin + 3)).toEqual([
      " if coalesce(current_setting('algth.preview_target', true), '') <> 'preview' then",
      "  raise exception 'Not confirmed for the preview' using errcode = '22023'; end if;",
    ]);
    expect(content).toContain(" if coalesce(current_setting('algth.preview_target', true), '') <> 'preview' then");
    for (const guard of ["'Not confirmed for the preview'", "'Expected one school'", "'Not a preview database'", "'Invalid class code'", "'No such class on this platform'", "'Content not loaded'"]) {
      expect(code).toContain(`raise exception ${guard}`);
    }
    // Every guard comes before the first write.
    expect(code.lastIndexOf('raise exception')).toBeLessThan(code.indexOf('insert into'));
    expect(code).toContain('s.real_data_marker is not null');
    expect(code).toContain("c.learning_platform = 'ours' and c.status in ('active', 'paused')");
    expect(code).toContain("current_setting('algth.class_code', true)");
    expect(code.match(/do \$preview\$/g)).toHaveLength(1);
  });
  it('touches only the class\'s course pins and lesson access: no accounts, members, progress or deletes', () => {
    const writes = [...code.matchAll(/insert into public\.(\w+)/g)].map(match => match[1]);
    expect(writes).toEqual(['class_courses', 'class_lesson_access']);
    for (const banned of ['auth.', 'profiles', 'user_roles', 'class_members', 'guardian_links', 'lesson_progress', 'xp_ledger', 'delete from', 'truncate']) {
      expect(code, banned).not.toContain(banned);
    }
    expect(code).not.toMatch(/raise notice/i);
  });
});

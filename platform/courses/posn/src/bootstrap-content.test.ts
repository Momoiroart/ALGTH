import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { POSN_CONTENT_VERSION, lessonSlugs } from './catalog.ts';
import { traceLessons } from './lessons.ts';

// The hosted content script (supabase/bootstrap/content.sql, boss preview B1-B4) must carry every POSN
// lesson exactly as the local seed proves it: same ids, module, title, final teaching order, kind 'trace',
// version and check_ids — with only the org id parameterized. trace-data.test.ts already holds the seed to
// the compiled-C evidence, so holding the script to the seed inherits that chain.
const root = new URL('../../../supabase/', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8').replace(/\r\n/g, '\n');
const content = read('bootstrap/content.sql');
const seed = read('seed/20_learning.sql');
const ORG = "'11111111-1111-4111-8111-111111111111'";
const metadata = JSON.parse(readFileSync(new URL('../lesson-metadata.json', import.meta.url), 'utf8')) as
  { id: string; courseId: string; contentVersion: string; checkIds: string[] }[];

const contentLines = content.split('\n');
const seedLines = seed.split('\n');
const reorg = (line: string) => ` ${line.replace(ORG, 'v_org')}`;

describe('content.sql carries every POSN lesson verbatim from the seed', () => {
  it('all 20 rows, identical to the seed with only the org parameterized, and nothing extra', () => {
    const seedRows = seedLines.filter(line => line.startsWith('insert into public.lessons') && line.includes(",'trace',"));
    expect(seedRows).toHaveLength(20);
    for (const line of seedRows) expect(contentLines).toContain(reorg(line));
    expect(contentLines.filter(line => line.trim().startsWith('insert into public.lessons') && line.includes(",'trace',"))).toHaveLength(20);
  });
  it('the course, published version and all seven paper units, identical to the seed', () => {
    const course = seedLines.find(line => line.startsWith('insert into public.courses') && line.includes("'posn'"))!;
    expect(contentLines).toContain(reorg(course));
    const version = seedLines.find(line => line.startsWith('insert into public.course_versions') && line.includes(`'${POSN_CONTENT_VERSION}'`))!;
    expect(contentLines).toContain(reorg(version));
    const units = seedLines.filter(line => line.startsWith('insert into public.modules') && line.includes("'posn-"));
    expect(units).toHaveLength(7);
    for (const line of units) expect(contentLines).toContain(reorg(line));
  });
  for (const lesson of traceLessons) {
    it(`${lesson.id}: final order ${lesson.order}, version and check ids pinned`, () => {
      const meta = metadata.find(row => row.id === lesson.id)!;
      const row = contentLines.find(line => line.trim().startsWith('insert into public.lessons') && line.includes(`'${lesson.id}','{`))!;
      expect(row, lesson.id).toBeDefined();
      expect(row).toContain(`'${JSON.stringify(meta.checkIds)}'`);
      expect(row).toContain(`'${meta.contentVersion}'`);
      expect(row).toContain(JSON.stringify(lesson.title));
      expect(Number(row.match(new RegExp(`,(\\d+),'trace',\\d+,'${meta.contentVersion}'`))?.[1])).toBe(lesson.order);
      expect(lessonSlugs.has(lesson.id)).toBe(true);
    });
  }
  it('a fresh database needs no renumbering: the script has no update statement', () => {
    expect(content).not.toMatch(/update public\.lessons/);
  });
});

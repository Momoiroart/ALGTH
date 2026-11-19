import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { POSN_CONTENT_VERSION, lessonSlugs } from './catalog.ts';
import { traceLessons } from './lessons.ts';
import { pyStepLessons } from './pysteps/lessons.ts';
import { paperUnits } from './modules.ts';

// The hosted content script (supabase/bootstrap/content.sql, boss preview B1-B4) must carry every POSN lesson exactly
// as the local seed proves it: same ids, slug, title, kind 'trace', version and check_ids, with only the org id
// parameterized. content.sql stays as it was run, with the seven paper units; P2 moved the lessons into topic modules,
// so the seed now inserts them there, and the hosted add-on posn-topic-modules.sql gives a content.sql database the
// seed's modules and numbers (bootstrap-topics.test.ts). Each content.sql row therefore equals its seed row except the
// module id and sort_order. trace-data.test.ts holds the seed to the compiled-C evidence, so holding the script to the
// seed inherits that chain.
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
const isTraceRow = (line: string) => line.trim().startsWith('insert into public.lessons') && line.includes(",'trace',");
/** A lesson row with its module id and sort_order blanked: what content.sql and the seed must share. */
const shared = (line: string) => line.replace(/'e13[01]0000-0000-4000-8000-[0-9a-f]{12}'/, "'MODULE'").replace(/,\d+,'trace',/, ",ORDER,'trace',");
const moduleOf = (line: string) => /'(e13[01]0000-0000-4000-8000-[0-9a-f]{12})'/.exec(line)?.[1];

describe('content.sql carries every POSN lesson from the seed', () => {
  it('content.sql is frozen: byte for byte what the Owner ran (the sha256 of its LF text)', () => {
    // A change here would not reach a database that has already run it; new content goes into a new add-on.
    expect(createHash('sha256').update(content).digest('hex')).toBe('c73fb0dc44620bd170004501a923275277827f615f80a08589396495a716ca37');
  });
  it('the seed inserts every shipped lesson once: content.sql’s 20, then the lessons the add-ons bring', () => {
    // The supplied Scratch papers (course d1...08, Owner 17 Nov) are unpublished seed-only sessions, not shipped lessons;
    // suppliedCatalog.test.ts holds their two rows.
    const supplied = "'d1000000-0000-4000-8000-000000000008'";
    const slugs = seedLines.filter(line => isTraceRow(line) && !line.includes(supplied)).map(line => /,'((?:posn|hkico)-[0-9a-z-]+)','\{/.exec(line)?.[1]);
    // fastx phase 1: the Python step lessons are trace rows too (lessons.kind 'trace', format py-steps).
    expect(slugs).toHaveLength(traceLessons.length + pyStepLessons.length);
    expect([...slugs].sort()).toEqual([...traceLessons, ...pyStepLessons].map(lesson => lesson.id).sort());
  });
  it('its 20 rows: each the seed’s, with only the org parameterized and the module and number as content.sql ran them', () => {
    // Lessons added after content.sql was run (P3 onwards) are in the seed only; their hosted add-ons bring them.
    const contentRows = contentLines.filter(isTraceRow);
    expect(contentRows).toHaveLength(20);
    const seedRows = seedLines.filter(isTraceRow).map(line => shared(reorg(line)));
    for (const line of contentRows) expect(seedRows).toContain(shared(line));
  });
  it('the course and published version identical to the seed; the seven paper units are exactly the ones P2 retires', () => {
    const course = seedLines.find(line => line.startsWith('insert into public.courses') && line.includes("'posn'"))!;
    expect(contentLines).toContain(reorg(course));
    const version = seedLines.find(line => line.startsWith('insert into public.course_versions') && line.includes(`'${POSN_CONTENT_VERSION}'`))!;
    expect(contentLines).toContain(reorg(version));
    const units = contentLines.filter(line => line.trim().startsWith('insert into public.modules') && line.includes("'posn-"));
    expect(units.map(line => [moduleOf(line), /'(posn-[0-9m]+)'/.exec(line)?.[1]])).toEqual(paperUnits.map(unit => [unit.id, unit.slug]));
    // The seed no longer creates them: a fresh local database starts with the topic modules.
    expect(seedLines.filter(line => line.startsWith('insert into public.modules') && line.includes("'e1300000-"))).toEqual([]);
  });
  for (const lesson of traceLessons.filter(entry => contentLines.some(line => isTraceRow(line) && line.includes(`'${entry.id}','{`)))) {
    it(`${lesson.id}: in a paper unit in content.sql, with its version, check ids and title`, () => {
      const meta = metadata.find(row => row.id === lesson.id)!;
      const row = contentLines.find(line => isTraceRow(line) && line.includes(`'${lesson.id}','{`))!;
      expect(row, lesson.id).toBeDefined();
      expect(row).toContain(`'${JSON.stringify(meta.checkIds)}'`);
      expect(row).toContain(`'${meta.contentVersion}'`);
      expect(row).toContain(JSON.stringify(lesson.title));
      expect(paperUnits.map(unit => unit.id)).toContain(moduleOf(row));
      expect(lessonSlugs.has(lesson.id)).toBe(true);
    });
  }
  it('content.sql moves nothing itself: it has no update statement (the P2 add-on does the moving)', () => {
    expect(content).not.toMatch(/update public\.lessons/);
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { items, topics, type Topic } from './coverage.ts';
import { moduleItems } from './coverage-doc.ts';
import { pyStepLessons } from './pysteps/lessons.ts';
import { traceLessons } from './lessons.ts';
import { paperUnits, POSN_PYTHON_COURSE_ID, posnModules } from './modules.ts';

// POSN P2 (2 Oct 2026): the course's units are topic modules. The teaching order is the P1 ledger's module lineup, so
// it is derived here from coverage.ts, never typed twice; the seed must agree row for row.
const seed = readFileSync(new URL('../../../supabase/seed/20_learning.sql', import.meta.url), 'utf8').replace(/\r\n/g, '\n').split('\n');
const COURSE = 'd1000000-0000-4000-8000-000000000003';
const THAI = /[฀-๿]/;

const cLessons = traceLessons.filter(lesson => !lesson.language);

describe('POSN topic modules', () => {
  it('follow the scheme: id e1310000-…-00000000000N and sort_order 100 + 10 × N for topic N, named after the topic in both languages', () => {
    // The C modules, then the POSN Python course's (the Owner 16 Oct: its own course): e1400000-…-N, sort_order 200 + 10 × N, "POSN Python · …".
    const c = posnModules.filter(module => !module.language); const python = posnModules.filter(module => module.language === 'python');
    expect(posnModules).toEqual([...c, ...python]);
    for (const group of [c, python]) expect(group.map(module => module.topic)).toEqual([...group.map(module => module.topic)].sort((a, b) => a - b));
    expect(new Set(posnModules.map(module => module.slug)).size).toBe(posnModules.length);
    for (const module of posnModules) {
      const py = module.language === 'python';
      expect(module.id).toBe(`${py ? 'e1400000' : 'e1310000'}-0000-4000-8000-${String(module.topic).padStart(12, '0')}`);
      const ownSort: Partial<Record<Topic | 10, number>> = { 8: 245 }; // loop patterns sit right after while loops (M4 checkpoint)
      expect(module.sortOrder).toBe((py && ownSort[module.topic]) || (py ? 200 : 100) + 10 * module.topic);
      expect(module.slug).toMatch(py ? /^posn-py-[a-z-]+$/ : /^posn-[a-z-]+$/);
      // POSN Python module 1 holds topics 1 and 2 since CP-C (the Owner's pick A: module 2 merged into it); topic 3 is
      // named Decisions for the learner (the M2 content checkpoint, 18 Oct), topic 4 while loops (M3, 19 Oct) and topic 8
      // Loop patterns (M4, 19 Oct; topics[7] is the C ledger's 'Reusable code and modules') and topics 5 Nested loops, 6 Lists, 7 Strings, 9 Functions and toolkit and 10 Think like an algorithm (M5 to M9 and PY-R, 24 Oct; 10 has no C ledger topic).
      const pyTitle: Partial<Record<Topic | 10, string>> = { 1: 'Variables, input/output and operators', 3: 'Decisions', 4: 'while loops', 5: 'Nested loops', 6: 'Lists', 7: 'Strings', 8: 'Loop patterns', 9: 'Functions and toolkit', 10: 'Think like an algorithm' };
      expect(module.title.en).toBe(`POSN${py ? ' Python' : ''} · ${(py && pyTitle[module.topic]) || topics[module.topic - 1]}`);
      expect(module.title.th).toMatch(py ? /^สอวน\. Python · / : /^สอวน\. · /);
      expect(module.title.th).toMatch(THAI);
    }
  });
  it('sort after every Luau unit, so the course map still shows Luau’s units first', () => {
    const luau = seed.filter(line => line.startsWith('insert into public.modules') && line.includes("'luau-module-")).map(line => Number(/,(\d+)\) on conflict/.exec(line)?.[1]));
    expect(luau.length).toBeGreaterThan(0);
    expect(Math.max(...luau)).toBeLessThan(Math.min(...posnModules.map(module => module.sortOrder)));
  });
  it('every lesson sits in the module of its ledger topic, and every module has a lesson', () => {
    // The ledger covers the C camp papers; a Python lesson sits in a Python module of its own (the fastxpson inventory).
    for (const lesson of traceLessons.filter(each => !each.language)) {
      const item = items.find(entry => entry.lesson === lesson.id)!;
      expect(item, lesson.id).toBeDefined();
      expect(posnModules.find(module => module.slug === lesson.module)?.topic, lesson.id).toBe(item.topic);
    }
    for (const module of posnModules) expect([...traceLessons, ...pyStepLessons].some(lesson => lesson.module === module.slug), module.slug).toBe(true);
    for (const lesson of traceLessons.filter(each => each.language === 'python')) expect(posnModules.find(module => module.slug === lesson.module)?.language, lesson.id).toBe('python');
  });
  it('the teaching order is the ledger’s lineup: module by module, each easy to hard', () => {
    // A question's parts are one lesson (2566m Q4: 4.1-4.3), listed once, where its parts stand.
    const lineup = [...new Set(topics.flatMap((_, i) => [...moduleItems((i + 1) as Topic, 'read'), ...moduleItems((i + 1) as Topic, 'write')])
      .filter(item => item.review === 'shipped').map(item => item.lesson))];
    // The C lessons follow the ledger; the Python section comes after every C lesson.
    expect(traceLessons.filter(lesson => !lesson.language).map(lesson => lesson.id)).toEqual(lineup);
    expect(traceLessons.map(lesson => lesson.language ?? 'c')).toEqual([...traceLessons.filter(lesson => !lesson.language), ...traceLessons.filter(lesson => lesson.language)].map(lesson => lesson.language ?? 'c'));
    // POSN C numbers its lessons 1, 2, 3, …; a POSN Python lesson's number is 100 × its module's topic + its place.
    expect(cLessons.map(lesson => lesson.order)).toEqual(cLessons.map((_, i) => i + 1));
    for (const lesson of traceLessons.filter(each => each.language === 'python')) expect(Math.floor(lesson.order / 100), lesson.id).toBe(posnModules.find(module => module.slug === lesson.module)!.topic);
  });
  it('the paper units are retired for good: no lesson or module uses their ids or slugs again', () => {
    expect(paperUnits).toHaveLength(7);
    for (const unit of paperUnits) {
      expect(posnModules.map(module => module.id)).not.toContain(unit.id);
      expect(posnModules.map(module => module.slug)).not.toContain(unit.slug);
      expect(traceLessons.map(lesson => lesson.module)).not.toContain(unit.slug);
    }
  });
});

describe('the seed (supabase/seed/20_learning.sql)', () => {
  it('inserts exactly these modules for POSN C and for POSN Python, and no paper unit', () => {
    for (const [course, python] of [[COURSE, false], [POSN_PYTHON_COURSE_ID, true]] as const) {
      const rows = seed.filter(line => line.startsWith('insert into public.modules') && line.includes(`'${course}'`));
      expect(rows).toEqual(posnModules.filter(module => (module.language === 'python') === python).map(module =>
        `insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('${module.id}','11111111-1111-4111-8111-111111111111','${course}','${module.slug}','${JSON.stringify(module.title)}',${module.sortOrder}) on conflict do nothing;`));
    }
  });
  it('its P2 move lists every lesson once, in teaching order, with its module and number; then the empty paper units go', () => {
    // The C lessons; the POSN Python course has its own move block (its lessons left POSN C on 16 Oct).
    const traceLessons = cLessons;
    const at = seed.indexOf('update public.lessons set module_id=v.module_id, sort_order=v.sort_order from (values');
    const moves = seed.slice(at + 1, at + 1 + traceLessons.length).map(line => /^ {2}\('(f1300000-[^']+)'::uuid,'([^']+)','([^']+)'::uuid,(\d+)\),?$/.exec(line));
    expect(moves.every(Boolean)).toBe(true);
    expect(moves.map(match => [match![2], match![3], Number(match![4])])).toEqual(
      traceLessons.map(lesson => [lesson.id, posnModules.find(module => module.slug === lesson.module)!.id, lesson.order]));
    // Each move names the lesson's own id, as its insert row does.
    for (const match of moves) expect(seed.some(line => line.startsWith(`insert into public.lessons(`) && line.includes(`values('${match![1]}',`) && line.includes(`,'${match![2]}',`))).toBe(true);
    expect(seed[at + 1 + traceLessons.length]).toBe(') as v(id,slug,module_id,sort_order) where lessons.id=v.id and lessons.slug=v.slug and (lessons.module_id<>v.module_id or lessons.sort_order<>v.sort_order);');
    const del = seed.indexOf(`delete from public.modules m where m.course_id='${COURSE}' and m.id in (`);
    expect(del).toBe(at + 2 + traceLessons.length);
    expect(seed.slice(del + 1, del + 1 + paperUnits.length)).toEqual(paperUnits.map((unit, i) => `  '${unit.id}'${i < paperUnits.length - 1 ? ',' : ''}`));
    expect(seed[del + 1 + paperUnits.length]).toBe(') and not exists (select 1 from public.lessons l where l.module_id=m.id);');
  });
});

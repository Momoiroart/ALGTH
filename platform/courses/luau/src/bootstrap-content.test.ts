import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONTENT_VERSION, lessonSlugs } from './catalog.ts';

// The hosted content script (supabase/bootstrap/content.sql, boss preview B1-B4) must load exactly the
// Luau world the local demo proves: the same course, version, module and lesson rows as the local seed,
// with only the org id parameterized. This file also holds the script's shared structure: rewards rows
// verbatim, guards present, and no account, class, access or personal-data writes of any kind.
const root = new URL('../../../supabase/', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8').replace(/\r\n/g, '\n');
const content = read('bootstrap/content.sql');
const seed = read('seed/20_learning.sql');
const ORG = "'11111111-1111-4111-8111-111111111111'";
const metadata = JSON.parse(readFileSync(new URL('../lesson-metadata.json', import.meta.url), 'utf8')) as
  { id: string; courseId: string; module: number; order: number; contentVersion: string; checkIds: string[] }[];

const seedLines = seed.split('\n');
const contentLines = content.split('\n');
// A seed statement, reorganized the way the generator writes it into the script's do-block.
const reorg = (line: string) => ` ${line.replace(ORG, 'v_org')}`;

describe('content.sql carries the Luau world verbatim from the seed', () => {
  const luauLesson = (line: string) => line.startsWith('insert into public.lessons') && line.includes(",'luau',");
  const seedLessons = seedLines.filter(luauLesson);
  it('all 18 lesson rows, identical to the seed with only the org parameterized', () => {
    expect(seedLessons).toHaveLength(18);
    for (const line of seedLessons) expect(contentLines).toContain(reorg(line));
    expect(contentLines.filter(line => line.trim().startsWith('insert into public.lessons') && line.includes(",'luau',"))).toHaveLength(18);
  });
  it('the five module rows and the published version row, identical to the seed', () => {
    const modules = seedLines.filter(line => line.startsWith('insert into public.modules') && line.includes("'luau-module-"));
    expect(modules).toHaveLength(5);
    for (const line of modules) expect(contentLines).toContain(reorg(line));
    const version = seedLines.find(line => line.startsWith('insert into public.course_versions') && line.includes(`'${CONTENT_VERSION}'`))!;
    expect(contentLines).toContain(reorg(version));
  });
  it('the course row keeps the local title and stays published', () => {
    const course = contentLines.find(line => line.includes("'luau','{\"en\":\"Luau Lab\",\"th\":\"Luau Lab\"}',true"))!;
    expect(course).toBeDefined();
    expect(course).toContain("'d1000000-0000-4000-8000-000000000001',v_org");
  });
  it('every catalog slug is in the script with its metadata check ids and version; no placeholder lessons', () => {
    expect(metadata).toHaveLength(18);
    for (const row of metadata) {
      expect(lessonSlugs.has(row.id)).toBe(true);
      const line = contentLines.find(l => l.includes(`'${row.id}','{`))!;
      expect(line, row.id).toBeDefined();
      expect(line).toContain(`'${JSON.stringify(row.checkIds)}'`);
      expect(line).toContain(`'${row.contentVersion}'`);
      expect(line).toContain(`,${row.order},'luau',`);
    }
    // The local demo's placeholder rows never reach a hosted school.
    for (const stub of ["'demo-1'", "'robot-demo'", "'demo-b'", "'demo-v1'", "'robotics'", 'Demo School']) {
      expect(content).not.toContain(stub);
    }
  });
});

describe('content.sql shared structure', () => {
  it('rewards catalog statements are verbatim from the seed', () => {
    const start = seedLines.findIndex(line => line.startsWith('-- Initial cosmetic catalog'));
    const rewards = seedLines.slice(start).filter(line => line && !line.startsWith('--'));
    expect(rewards).toHaveLength(19); // items 2×2 lines, achievements 1+10, compliments 1+3
    for (const line of rewards) expect(contentLines).toContain(` ${line}`);
  });
  it('guards: one school, nothing loaded twice, one do-block, nothing printed', () => {
    expect(content).toContain("raise exception 'Expected one school'");
    expect(content).toContain("raise exception 'Content already loaded'");
    for (const table of ['public.courses', 'public.modules', 'public.lessons', 'public.items', 'public.achievements', 'public.compliments']) {
      expect(content).toContain(`exists (select 1 from ${table})`);
    }
    expect(content.match(/do \$content\$/g)).toHaveLength(1);
    expect(content).not.toMatch(/raise notice|\bselect\s+\*/i);
  });
  // Relief's 23:26 review (P2, P3 #1, #2, #4): every line of the block is allow-listed, so a weakened guard, an extra
  // row, a grant or a statement in between fails here. The guards come first, in this order, before any insert.
  const GUARDS = [
    'do $content$',
    'declare',
    ' v_org uuid;',
    'begin',
    " if coalesce(current_setting('algth.preview_target', true), '') <> 'preview' then",
    "  raise exception 'Not confirmed for the preview' using errcode = '22023'; end if;",
    ' if (select count(*) from public.orgs) <> 1 then',
    "  raise exception 'Expected one school' using errcode = '55000'; end if;",
    ' select o.id into v_org from public.orgs o join public.ops_settings s on s.org_id = o.id;',
    ' if v_org is null then',
    "  raise exception 'The school has no settings' using errcode = '55000'; end if;",
    ' if exists (select 1 from public.ops_settings s where s.org_id = v_org and s.real_data_marker is not null) then',
    "  raise exception 'Not a preview database' using errcode = '55000'; end if;",
    ' if exists (select 1 from public.courses) or exists (select 1 from public.modules) or exists (select 1 from public.lessons)',
    '  or exists (select 1 from public.items) or exists (select 1 from public.achievements) or exists (select 1 from public.compliments) then',
    "  raise exception 'Content already loaded' using errcode = '55000'; end if;",
  ];
  const SELF_CHECK = [
    ' if (select count(*) from public.courses where org_id = v_org) <> 2 or (select count(*) from public.course_versions where org_id = v_org) <> 2',
    '  or (select count(*) from public.modules where org_id = v_org) <> 12 or (select count(*) from public.lessons where org_id = v_org) <> 38',
    '  or (select count(*) from public.items) <> 30 or (select count(*) from public.achievements) <> 10 or (select count(*) from public.compliments) <> 3 then',
    "  raise exception 'Content incomplete' using errcode = '55000'; end if;",
    'end $content$;',
  ];
  it('the block is exactly: the guards, then the seed\'s data lines, then the count self-check (nothing else)', () => {
    const start = contentLines.indexOf('do $content$');
    const end = contentLines.indexOf('end $content$;');
    expect(start).toBeGreaterThan(-1);
    expect(contentLines.slice(end + 1).filter(line => line.trim()), 'nothing after the block').toEqual([]);
    expect(contentLines.slice(0, start).every(line => line.startsWith('--')), 'only comments before the block').toBe(true);
    const body = contentLines.slice(start, end + 1).filter(line => line.trim() && !line.trim().startsWith('--'));
    expect(body.slice(0, GUARDS.length), 'the guards, first and in order').toEqual(GUARDS);
    expect(body.slice(-SELF_CHECK.length), 'the self-check, last').toEqual(SELF_CHECK);
    // The middle: the 54 org-scoped rows (org parameterized) and the seed's 19 rewards lines, each once.
    const middle = body.slice(GUARDS.length, body.length - SELF_CHECK.length);
    // POSN P2 (2 Oct 2026): content.sql keeps the 7 POSN paper units and 20 lesson rows it was run with, while the seed
    // now puts the lessons in topic modules; courses/posn/src/bootstrap-content.test.ts holds those 27 rows to the seed
    // and bootstrap-topics.test.ts the hosted add-on that moves them. Every other org-scoped row is the seed's.
    const posnUnitOrLesson = (line: string) => /^ ?insert into public\.(modules|lessons)\(/.test(line) && line.includes("'d1000000-0000-4000-8000-000000000003'");
    // 20_learning.sql: the version, module and lesson rows of both courses and the POSN course row; the Luau course row
    // comes from 10_core.sql (whose placeholder lessons and courses stay out), written the same way.
    const orgRows = [
      // The POSN Python course (the Owner 16 Oct) and the HKICO Python course (19 Oct) came after content.sql: each has
      // its own add-on, posn-python-course.sql and hkico-python-course.sql. The HKICO Blockly and Scratch courses (25 Oct)
      // have theirs too, hkico-blockly-course.sql and hkico-scratch-course.sql (31 Oct). Robotics in v2 (RB1, 24 Oct) is local-only.
      // The supplied Scratch papers course (d1...08, Owner 17 Nov) is unpublished and seed-only; it is not in content.sql.
      // Coding Knight (d1...09, Owner 20 Nov) came after content.sql too; its hosted rows wait for its own add-on.
      ...seedLines.filter(line => /^insert into public\.(courses|course_versions|modules|lessons)\(/.test(line) && !posnUnitOrLesson(line)
        && !['2', '4', '5', '6', '7', '8', '9'].some(n => line.includes(`'d1000000-0000-4000-8000-00000000000${n}'`))).map(reorg),
      " insert into public.courses(id,org_id,slug,title,published) values('d1000000-0000-4000-8000-000000000001',v_org,'luau','{\"en\":\"Luau Lab\",\"th\":\"Luau Lab\"}',true) on conflict do nothing;",
    ];
    expect(orgRows).toHaveLength(27);
    const posnRows = middle.filter(posnUnitOrLesson);
    expect(posnRows).toHaveLength(27);
    const rewardStart = seedLines.findIndex(line => line.startsWith('-- Initial cosmetic catalog'));
    const rewards = seedLines.slice(rewardStart).filter(line => line && !line.startsWith('--')).map(line => ` ${line}`);
    const expected = [...orgRows, ...posnRows, ...rewards];
    expect(middle).toHaveLength(73);
    expect([...middle].sort()).toEqual([...expected].sort());
  });
  it('writes no accounts, classes, access rows, personal data or passwords', () => {
    for (const banned of ['auth.users', 'auth.identities', 'public.profiles', 'student_profiles', 'user_roles',
      'public.classes', 'class_members', 'class_courses', 'class_lesson_access', 'guardian_links', 'parent_invites',
      'public.sessions', 'lesson_progress', 'xp_ledger', 'LocalDemo', 'example.test', '@students.', 'crypt(']) {
      expect(content, banned).not.toContain(banned);
    }
    // No update or delete statement; the word inside a lesson title ("Safely update a score") is fine.
    for (const line of contentLines) expect(line.trim(), line).not.toMatch(/^(update|delete)\s/i);
  });
  it('every org-bearing insert uses the parameter, never a literal org id', () => {
    expect(content).not.toContain(ORG.slice(1, -1));
    const inserts = contentLines.filter(line => line.trim().startsWith('insert into'));
    expect(inserts).toHaveLength(58); // 2 courses + 2 versions + 12 modules + 38 lessons + 2 items + achievements + compliments
    const orgTables = inserts.filter(line => /public\.(courses|course_versions|modules|lessons)\(/.test(line));
    expect(orgTables).toHaveLength(54); // the org-scoped statements: 2 + 2 + 12 + 38
    for (const line of orgTables) expect(line).toContain(',v_org,');
  });
});

// Contract check (light, no DB): the CP3 lesson row in the additive migration and its pgTAP test must agree with the
// lesson code. This is what keeps CP3 self-contained when the DB suite cannot run (no local Supabase/Docker in the
// light pass): the check_ids, content version, slug, kind and sort order in SQL are compared to m1l2.ts / m1l1.ts.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { marsCheckIds, MARS_M1_VERSION, marsLessons } from './m1l1.ts';
import { m1l2Missions } from './m1l2.ts';

const read = (relative: string) => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');
const migration = read('../../../../supabase/migrations/20261207100000_mars_m1l2_loops.sql');
const pgtap = read('../../../../supabase/tests/database/mars_m1l2_open_access.test.sql');
const cp2Pgtap = read('../../../../supabase/tests/database/mars_open_access.test.sql');

describe('Mars M1L2 migration contract', () => {
  it('the additive migration ships the lesson code\'s slug, kind, version and mission checks', () => {
    expect(migration).toContain("'mars-m1l2'");
    expect(migration).toContain("'mars'");
    expect(migration).toContain(MARS_M1_VERSION);
    expect(migration).toContain(JSON.stringify(marsCheckIds('mars-m1l2')));
    expect(marsCheckIds('mars-m1l2')).toEqual(m1l2Missions.map(m => m.id));
  });

  it('the lesson row is open at its own content version and sorts after M1L1', () => {
    const row = /'mars-m1l2',\s*'\{[^}]*\}',\s*(\d+),\s*'mars',\s*\d+,\s*'([^']+)',\s*'(\[[^\]]*\])',\s*true,\s*'([^']+)'/.exec(migration);
    expect(row, 'the M1L2 insert row is present').not.toBeNull();
    const [, sortOrder, contentVersion, checkIds, openVersion] = row!;
    expect(Number(sortOrder)).toBe(2);
    expect(contentVersion).toBe(MARS_M1_VERSION);
    expect(openVersion).toBe(contentVersion); // lesson_open_to_org needs the flag to equal the content version
    expect(JSON.parse(checkIds!)).toEqual(marsCheckIds('mars-m1l2'));
  });

  it('the two Mars lessons use distinct ids so the seed stays idempotent', () => {
    expect(migration).toContain('f3000000-0000-4000-8000-000000000002');
    expect(migration).not.toContain('f3000000-0000-4000-8000-000000000001,\'');
  });

  it('the migration is additive: it never rewrites the CP2 lesson or the open-access functions', () => {
    expect(migration).not.toMatch(/update\s+public\.lessons\s+set/i);
    expect(migration).not.toMatch(/create\s+or\s+replace\s+function/i);
    expect(migration).not.toContain("'mars-m1l1'");
  });

  it('the pgTAP test and the CP2 test both name the M1L2 mission checks', () => {
    expect(pgtap).toContain(JSON.stringify(marsCheckIds('mars-m1l2')));
    expect(cp2Pgtap).toContain(JSON.stringify(marsCheckIds('mars-m1l2')));
    // The CP2 test's "no other open lesson" list grows with each later lesson (CP3 m1l2, CP4 m1l3, CP5 m1l4).
    expect(cp2Pgtap).toMatch(/slug not in \('mars-m1l1','mars-m1l2'(?:,'mars-m1l3')?(?:,'mars-m1l4')?\)/);
    expect(marsLessons['mars-m1l2'].missions).toHaveLength(m1l2Missions.length);
  });
});

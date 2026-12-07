// Contract check (light, no DB): the CP4 lesson row in the additive migration and its pgTAP test must agree with the
// lesson code, exactly as the CP3 contract test does for M1L2.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { marsCheckIds, MARS_M1_VERSION, marsLessons } from './m1l1.ts';
import { m1l3Missions } from './m1l3.ts';

const read = (relative: string) => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');
const migration = read('../../../../supabase/migrations/20261207110000_mars_m1l3_arrangement.sql');
const pgtap = read('../../../../supabase/tests/database/mars_m1l3_open_access.test.sql');
const cp2Pgtap = read('../../../../supabase/tests/database/mars_open_access.test.sql');

describe('Mars M1L3 migration contract', () => {
  it('the additive migration ships the lesson code\'s slug, kind, version and mission checks', () => {
    expect(migration).toContain("'mars-m1l3'");
    expect(migration).toContain("'mars'");
    expect(migration).toContain(MARS_M1_VERSION);
    expect(migration).toContain(JSON.stringify(marsCheckIds('mars-m1l3')));
    expect(marsCheckIds('mars-m1l3')).toEqual(m1l3Missions.map(m => m.id));
  });

  it('the lesson row is open at its own content version and sorts third', () => {
    const row = /'mars-m1l3',\s*'\{[^}]*\}',\s*(\d+),\s*'mars',\s*\d+,\s*'([^']+)',\s*'(\[[^\]]*\])',\s*true,\s*'([^']+)'/.exec(migration);
    expect(row, 'the M1L3 insert row is present').not.toBeNull();
    const [, sortOrder, contentVersion, checkIds, openVersion] = row!;
    expect(Number(sortOrder)).toBe(3);
    expect(contentVersion).toBe(MARS_M1_VERSION);
    expect(openVersion).toBe(contentVersion);
    expect(JSON.parse(checkIds!)).toEqual(marsCheckIds('mars-m1l3'));
  });

  it('the migration is additive: no lesson UPDATE, no function rewrite, no CP2/CP3 lesson ids', () => {
    expect(migration).not.toMatch(/update\s+public\.lessons\s+set/i);
    expect(migration).not.toMatch(/create\s+or\s+replace\s+function/i);
    expect(migration).not.toContain("'mars-m1l1'");
    expect(migration).not.toContain("'mars-m1l2'");
    expect(migration).toContain('f3000000-0000-4000-8000-000000000003');
  });

  it('the pgTAP tests name the M1L3 mission checks and the lesson count is now four', () => {
    expect(pgtap).toContain(JSON.stringify(marsCheckIds('mars-m1l3')));
    expect(cp2Pgtap).toContain(JSON.stringify(marsCheckIds('mars-m1l3')));
    // The CP2 test's "no other open lesson" list grows with each later lesson (CP3 m1l2, CP4 m1l3, CP5 m1l4).
    expect(cp2Pgtap).toMatch(/slug not in \('mars-m1l1','mars-m1l2'(?:,'mars-m1l3')?(?:,'mars-m1l4')?\)/);
    expect(marsLessons['mars-m1l3'].missions).toHaveLength(m1l3Missions.length);
  });
});

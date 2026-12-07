// Contract check (light, no DB): the CP5 lesson row in the additive migration and its pgTAP test must agree with the
// lesson code, as the CP3/CP4 contract tests do for M1L2 and M1L3.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { marsCheckIds, MARS_M1_VERSION, marsLessons } from './m1l1.ts';
import { m1l4Missions } from './m1l4.ts';

const read = (relative: string) => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');
const migration = read('../../../../supabase/migrations/20261207120000_mars_m1l4_events.sql');
const pgtap = read('../../../../supabase/tests/database/mars_m1l4_open_access.test.sql');
const cp2Pgtap = read('../../../../supabase/tests/database/mars_open_access.test.sql');

describe('Mars M1L4 migration contract', () => {
  it('the additive migration ships the lesson code\'s slug, kind, version and mission checks', () => {
    expect(migration).toContain("'mars-m1l4'");
    expect(migration).toContain("'mars'");
    expect(migration).toContain(MARS_M1_VERSION);
    expect(migration).toContain(JSON.stringify(marsCheckIds('mars-m1l4')));
    expect(marsCheckIds('mars-m1l4')).toEqual(m1l4Missions.map(m => m.id));
  });

  it('the lesson row is open at its own content version and sorts fourth', () => {
    const row = /'mars-m1l4',\s*'\{[^}]*\}',\s*(\d+),\s*'mars',\s*\d+,\s*'([^']+)',\s*'(\[[^\]]*\])',\s*true,\s*'([^']+)'/.exec(migration);
    expect(row, 'the M1L4 insert row is present').not.toBeNull();
    const [, sortOrder, contentVersion, checkIds, openVersion] = row!;
    expect(Number(sortOrder)).toBe(4);
    expect(contentVersion).toBe(MARS_M1_VERSION);
    expect(openVersion).toBe(contentVersion);
    expect(JSON.parse(checkIds!)).toEqual(marsCheckIds('mars-m1l4'));
  });

  it('the migration is additive: no lesson UPDATE, no function rewrite, no earlier lesson ids', () => {
    expect(migration).not.toMatch(/update\s+public\.lessons\s+set/i);
    expect(migration).not.toMatch(/create\s+or\s+replace\s+function/i);
    for (const earlier of ["'mars-m1l1'", "'mars-m1l2'", "'mars-m1l3'"]) expect(migration).not.toContain(earlier);
    expect(migration).toContain('f3000000-0000-4000-8000-000000000004');
  });

  it('the pgTAP tests name the M1L4 mission checks and close their dollar quotes', () => {
    expect(pgtap).toContain(JSON.stringify(marsCheckIds('mars-m1l4')));
    expect(cp2Pgtap).toContain(JSON.stringify(marsCheckIds('mars-m1l4')));
    // A lives_ok string must close with $$; the CP2 defect was a lone $ before the comma.
    for (const file of [pgtap, cp2Pgtap, migration]) expect(file).not.toMatch(/\)\$,/);
  });

  it('the CP2 open-access list names all four lessons', () => {
    expect(cp2Pgtap).toContain("slug not in ('mars-m1l1','mars-m1l2','mars-m1l3','mars-m1l4')");
    expect(marsLessons['mars-m1l4'].missions).toHaveLength(m1l4Missions.length);
  });
});

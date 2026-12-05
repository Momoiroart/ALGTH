// Engineer 13:24 / QA 1315 trace: ck-l7's player sent ck-l7-2026-11-v2 while the lesson row and the course map say v1,
// so record_lesson_run refused every castle run (22023). Every grid lesson's player version must equal its row.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isPlayable } from '../courseMapModel';
import { gridLessonVersions } from './grid';

const migrations = join(__dirname, '../../../../../../supabase/migrations');
/** The last version a migration gives each Coding Knight lesson slug (files in name order, later wins). */
function rowVersions() {
  const found = new Map<string, string>();
  const row = /'(ck-l\d+)',\s*'\{[^']*\}',\s*\d+,\s*'[a-z]+',\s*\d+,\s*'([^']+)'/g;
  for (const file of readdirSync(migrations).filter(name => name.endsWith('.sql')).sort())
    for (const match of readFileSync(join(migrations, file), 'utf8').matchAll(row)) found.set(match[1]!, match[2]!);
  return found;
}

describe('grid lesson versions', () => {
  const rows = rowVersions();
  for (const [slug, version] of Object.entries(gridLessonVersions)) {
    it(`${slug} sends the version its lesson row and the course map carry`, () => {
      expect(isPlayable({ course_slug: 'coding-knight', slug, content_version: version })).toBe(true);
      if (rows.has(slug)) expect(version).toBe(rows.get(slug));
    });
  }
  it('reads the castle row from the migrations', () => expect(rows.get('ck-l7')).toBe('ck-l7-2026-11-v1'));
});

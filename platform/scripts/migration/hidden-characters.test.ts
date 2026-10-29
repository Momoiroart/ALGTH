import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Guard after Relief's step 2 finding (27 October 2026, TEAM_CHAT 23:33): a zero width joiner typed inside "declined_at"
// broke the course catalog read, and the unit test's fake rows carried the same hidden character, so it still passed.
// Web source and its tests may not hold invisible characters; a test that needs one writes it as an escape (​).
const source = new URL('../../apps/web/src/', import.meta.url);
const HIDDEN = /[​‌‍⁠­]/;
const walk = (dir: URL): URL[] => readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? walk(new URL(`${entry.name}/`, dir)) : /\.(ts|tsx)$/.test(entry.name) ? [new URL(entry.name, dir)] : []);

describe('web source has no hidden characters', () => {
  it('no zero width space, joiner, non-joiner, word joiner or soft hyphen in apps/web/src', () => {
    const files = walk(source);
    expect(files.length).toBeGreaterThan(100);
    const found = files.flatMap(file => readFileSync(file, 'utf8').split('\n').flatMap((line, index) =>
      HIDDEN.test(line) ? [`${file.pathname.split('/apps/web/src/')[1]}:${index + 1}`] : []));
    expect(found).toEqual([]);
  }, 30_000); // reads about 630 files: 1.4 s alone, over the 5 s default beside the rest of the suite
});

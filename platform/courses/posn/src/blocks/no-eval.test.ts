import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// HOTFIX-E guard: the site's content security policy (script-src 'self' 'wasm-unsafe-eval') refuses code compiled while
// the page runs, so no course or web app source may compile code from text. The pattern is split so this file passes.
const BANNED = new RegExp(['\\bnew\\s+Fun', 'ction\\s*\\(|\\bev', 'al\\s*\\('].join(''));
const platform = fileURLToPath(new URL('../../../../', import.meta.url));
const courses = join(platform, 'courses');
const roots = [
  ...readdirSync(courses, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => join(courses, entry.name, 'src')),
  join(platform, 'apps', 'web', 'src'),
];

function sources(dir: string): string[] {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries.flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sources(path);
    return /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry.name) ? [path] : [];
  });
}

describe('no source compiles code from text (the hosted CSP refuses it)', () => {
  it('reads the course and web app sources', () => {
    expect(roots.some(root => root.endsWith(join('posn', 'src')))).toBe(true);
    expect(sources(join(platform, 'apps', 'web', 'src')).length).toBeGreaterThan(10);
  });

  it('finds no compile-from-text call in courses/*/src or apps/web/src', () => {
    const found = roots.flatMap(sources).filter(path => BANNED.test(readFileSync(path, 'utf8')));
    expect(found.map(path => path.slice(platform.length))).toEqual([]);
  }, 60_000);

  it('would catch one', () => {
    for (const code of ['run = new ' + 'Function("return 1")', 'x = ev' + 'al ("1")', 'window.ev' + 'al(code)']) expect(BANNED.test(code), code).toBe(true);
    for (const code of ['interpret(js, { window })', 'retrieval(1)', 'medieval (x)', 'newFunction()', 'a.function']) expect(BANNED.test(code), code).toBe(false);
  });
});

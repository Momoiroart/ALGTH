// Production download check for lesson players (run after `pnpm build`): node scripts/check-lesson-chunks.mjs
// A written-test (trace) lesson loads the main entry, the LessonPage chunk and the trace player chunk. Follow
// every STATIC import from those files (dynamic import() stays lazy) and fail if anything reachable is the
// Luau player or contains three.js / CodeMirror / the Luau runtime.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = new URL('../apps/web/dist/assets/', import.meta.url);
const files = readdirSync(dir).filter(name => name.endsWith('.js'));
const pick = prefix => { const found = files.filter(name => name.startsWith(`${prefix}-`)); assert.equal(found.length, 1, `expected one ${prefix}-*.js chunk, found ${found.length}`); return found[0]; };
const heavyNames = /^(luau|LessonPlayground)-/;
const heavyCode = [['three.js', 'WebGLRenderer'], ['CodeMirror', 'EditorView'], ['Luau runtime', 'luau-web']];

const staticImports = source => [
  ...source.matchAll(/\bfrom\s*["']\.\/([^"']+\.js)["']/g),
  ...source.matchAll(/\bimport\s*["']\.\/([^"']+\.js)["']/g),
].map(match => match[1]);

const entries = ['index', 'LessonPage', 'trace'].map(pick);
const seen = new Set(); const queue = [...entries];
while (queue.length) {
  const name = queue.shift();
  if (seen.has(name)) continue;
  seen.add(name);
  assert.ok(!heavyNames.test(name), `${name} is statically reachable from the written-test lesson`);
  const source = readFileSync(join(dir.pathname.replace(/^\/(\w:)/, '$1'), name), 'utf8');
  for (const [label, marker] of heavyCode) assert.ok(!source.includes(marker), `${name} (reachable from the written-test lesson) contains ${label}`);
  queue.push(...staticImports(source));
}
// The Luau player must still exist as its own lazy chunk (the check above would be meaningless otherwise).
const luau = pick('luau');
assert.ok(readFileSync(join(dir.pathname.replace(/^\/(\w:)/, '$1'), luau), 'utf8').includes('EditorView'), 'the Luau chunk should contain the code editor');
console.log(`OK written-test lesson reaches ${seen.size} chunks (${[...seen].join(', ')}); none is ${luau} and none contains three.js, CodeMirror or the Luau runtime.`);

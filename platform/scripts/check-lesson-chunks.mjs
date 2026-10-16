// Production download check for lesson players (run after `pnpm build`): node scripts/check-lesson-chunks.mjs
// A written-test (trace) lesson loads the main entry, the LessonPage chunk and the trace player chunk. Follow
// every STATIC import from those files (dynamic import() stays lazy) and fail if anything reachable is the
// Luau player or contains three.js / CodeMirror / the Luau runtime.
// Replay budget (POSN E7): each lesson's compiled trace is its own lazy chunk (posn-<id>.trace-<hash>.js); none may
// be over 640 KB (the trace JSON itself is capped at 600 000 bytes by trace-build and trace-data.test).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dir = new URL('../apps/web/dist/assets/', import.meta.url);
const files = readdirSync(dir).filter(name => name.endsWith('.js'));
const asset = name => join(dir.pathname.replace(/^\/(\w:)/, '$1'), name);
const pick = prefix => { const found = files.filter(name => name.startsWith(`${prefix}-`)); assert.equal(found.length, 1, `expected one ${prefix}-*.js chunk, found ${found.length}`); return found[0]; };
const heavyNames = /^(luau|LessonPlayground)-/;
const heavyCode = [['three.js', 'WebGLRenderer'], ['CodeMirror', 'EditorView'], ['Luau runtime', 'luau-web'], ['Pyodide', 'loadPyodide']];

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
  const source = readFileSync(asset(name), 'utf8');
  for (const [label, marker] of heavyCode) assert.ok(!source.includes(marker), `${name} (reachable from the written-test lesson) contains ${label}`);
  queue.push(...staticImports(source));
}
// The Luau player must still exist as its own lazy chunk (the check above would be meaningless otherwise).
const luau = pick('luau');
assert.ok(readFileSync(asset(luau), 'utf8').includes('EditorView'), 'the Luau chunk should contain the code editor');
const TRACE_CHUNK_MAX = 640 * 1024;
const traces = files.filter(name => /^posn-.+\.trace-[\w-]+\.js$/.test(name)).map(name => ({ name, size: statSync(asset(name)).size }));
// Exactly one per written-test lesson, so a renamed or merged trace chunk cannot slip past the size check.
const traceLessons = JSON.parse(readFileSync(new URL('../courses/posn/lesson-metadata.json', import.meta.url), 'utf8')).length;
assert.equal(traces.length, traceLessons, `expected one posn-*.trace-*.js chunk per written-test lesson (${traceLessons}), found ${traces.length}`);
for (const { name, size } of traces) assert.ok(size <= TRACE_CHUNK_MAX, `${name} is ${size} bytes, over the replay budget of 640 KB: shorten the program or split the question`);
const largest = traces.reduce((a, b) => (b.size > a.size ? b : a));
console.log(`OK written-test lesson reaches ${seen.size} chunks (${[...seen].join(', ')}); none is ${luau} and none contains three.js, CodeMirror or the Luau runtime.`);
console.log(`OK ${traces.length} POSN trace chunks are each within 640 KB (largest ${largest.name}, ${Math.round(largest.size / 1024)} KB).`);

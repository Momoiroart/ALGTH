// Production download check for lesson players (run after `pnpm build`): node scripts/check-lesson-chunks.mjs
// A written-test (trace) lesson loads the main entry, the LessonPage chunk and the trace player chunk. Follow
// every STATIC import from those files (dynamic import() stays lazy) and fail if anything reachable is the
// Luau or Python coding player or contains three.js / CodeMirror / the Luau runtime / Pyodide.
// Replay budget (POSN E7): each lesson's compiled trace is its own lazy chunk (posn-<id>.trace-<hash>.js); none may
// be over 640 KB (the trace JSON itself is capped at 600 000 bytes by trace-build and trace-data.test).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dir = new URL('../apps/web/dist/assets/', import.meta.url);
const files = readdirSync(dir).filter(name => name.endsWith('.js'));
const asset = name => join(dir.pathname.replace(/^\/(\w:)/, '$1'), name);
const pick = prefix => { const found = files.filter(name => name.startsWith(`${prefix}-`)); assert.equal(found.length, 1, `expected one ${prefix}-*.js chunk, found ${found.length}`); return found[0]; };
const heavyNames = /^(luau|LessonPlayground|pycode)-/;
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
// What a lazy player chunk loads with it: the chunk and its static imports (Rollup puts CodeMirror, shared by the Luau
// and the Python players, in a chunk of its own that both import).
const loads = name => { const out = new Set(); const todo = [name]; while (todo.length) { const next = todo.shift(); if (out.has(next)) continue; out.add(next); todo.push(...staticImports(readFileSync(asset(next), 'utf8'))); } return [...out]; };
const holds = (name, marker) => loads(name).some(file => readFileSync(asset(file), 'utf8').includes(marker));
// The Luau player must still exist as its own lazy chunk (the check above would be meaningless otherwise).
const luau = pick('luau');
assert.ok(holds(luau, 'EditorView'), 'the Luau chunk should load the code editor');
// The Python coding player (B2) is its own lazy chunk too, emitted through the players registry's dynamic import even
// while no lesson uses it yet: it loads the editor and starts the Pyodide worker; the walk above proves neither is reached.
const pycode = pick('pycode');
assert.ok(holds(pycode, 'EditorView'), 'the pycode chunk should load the code editor');
const pyWorker = files.filter(name => /^worker-/.test(name) && readFileSync(asset(name), 'utf8').includes('loadPyodide'));
assert.equal(pyWorker.length, 1, `expected one Pyodide worker chunk, found ${pyWorker.length}`);
assert.ok(holds(pycode, pyWorker[0]), `the pycode chunk should start ${pyWorker[0]}`);
assert.ok(!seen.has(pycode), `${pycode} is statically reachable from the written-test lesson`);
const TRACE_CHUNK_MAX = 640 * 1024;
const traces = files.filter(name => /^posn-.+\.trace-[\w-]+\.js$/.test(name)).map(name => ({ name, size: statSync(asset(name)).size }));
// Exactly one per written-test lesson, so a renamed or merged trace chunk cannot slip past the size check.
const traceLessons = JSON.parse(readFileSync(new URL('../courses/posn/lesson-metadata.json', import.meta.url), 'utf8')).length;
assert.equal(traces.length, traceLessons, `expected one posn-*.trace-*.js chunk per written-test lesson (${traceLessons}), found ${traces.length}`);
for (const { name, size } of traces) assert.ok(size <= TRACE_CHUNK_MAX, `${name} is ${size} bytes, over the replay budget of 640 KB: shorten the program or split the question`);
const largest = traces.reduce((a, b) => (b.size > a.size ? b : a));
console.log(`OK written-test lesson reaches ${seen.size} chunks (${[...seen].join(', ')}); none is ${luau} or ${pycode} and none contains three.js, CodeMirror, the Luau runtime or Pyodide.`);
console.log(`OK ${pycode} (${Math.round(statSync(asset(pycode)).size / 1024)} KB) loads ${loads(pycode).slice(1).join(', ')} with the editor and starts the Pyodide worker ${pyWorker[0]}.`);
console.log(`OK ${traces.length} POSN trace chunks are each within 640 KB (largest ${largest.name}, ${Math.round(largest.size / 1024)} KB).`);

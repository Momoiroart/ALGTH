// Join actual image observations to verified capture hashes; never infer a visual PASS.
// Usage: node scripts/review/assemble-sleep1109-a1-ledger.mjs <pack> <observation-file> [...]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const platform = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [pack, ...sources] = process.argv.slice(2);
assert(/^\d{4}-\d{2}-\d{2}_\d{4}_sleep1109-admin-a1-[a-z0-9-]+$/.test(pack || ''));
assert(sources.length > 0);
const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: platform, encoding: 'utf8' }).trim();
const root = join(dirname(common), 'review');
const dir = join(root, pack);
assert(lstatSync(dir).isDirectory() && !lstatSync(dir).isSymbolicLink());
assert.equal(dirname(realpathSync(dir)), realpathSync(root));
const read = name => {
  assert(/^[a-z0-9-]+\.(json|jsonl)$/.test(name));
  const file = join(dir, name);
  assert(lstatSync(file).isFile() && !lstatSync(file).isSymbolicLink());
  return readFileSync(file, 'utf8');
};
const lines = text => text.split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
const verification = JSON.parse(read('verification.json'));
const byPath = new Map(verification.imageChecks.map(row => [row.path, row]));
const rows = new Map();
const ledger = join(dir, 'inspection-ledger.jsonl');
if (existsSync(ledger)) for (const row of lines(read('inspection-ledger.jsonl'))) rows.set(row.path, row);
for (const source of sources) {
  const text = read(source);
  const document = source.endsWith('.jsonl') ? null : JSON.parse(text);
  const observations = document ? document.images : lines(text);
  assert(Array.isArray(observations));
  for (const observation of observations) {
    const capture = byPath.get(observation.path);
    assert(capture, `Unknown capture: ${observation.path}`);
    assert(/^(desktop|wide|tablet|phone|school-laptop)\/[a-z0-9-]+\.png$/.test(capture.path));
    const file = join(dir, capture.path);
    assert(!lstatSync(file).isSymbolicLink());
    assert.equal(dirname(realpathSync(file)), realpathSync(join(dir, capture.path.split('/')[0])));
    assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'), capture.sha256, 'Capture changed since verification');
    assert.equal(observation.candidate ?? document?.candidate, capture.candidate);
    if (observation.sha256) assert.equal(observation.sha256, capture.sha256);
    for (const field of ['state', 'language', 'theme']) if (observation[field]) assert.equal(observation[field], capture[field]);
    if (observation.viewport) assert.deepEqual(observation.viewport, capture.viewport);
    assert(['PASS', 'DEFECT'].includes(observation.result));
    assert(typeof observation.observation === 'string' && observation.observation.length > 20);
    const reviewer = observation.reviewer ?? document?.reviewer;
    const limitations = observation.limitations ?? document?.limitations;
    assert(reviewer && limitations);
    const row = { ...capture, reviewer, observation: observation.observation, result: observation.result, limitations, observationSource: source };
    const prior = rows.get(row.path);
    if (prior) assert.deepEqual(prior, row, 'Conflicting inspection: reconcile explicitly, do not silently overwrite');
    rows.set(row.path, row);
  }
}
const result = [...rows.values()].sort((a, b) => a.path.localeCompare(b.path));
writeFileSync(ledger, result.map(row => JSON.stringify(row)).join('\n') + '\n', 'utf8');
console.log(JSON.stringify({ observations: result.length, reviewers: [...new Set(result.map(row => row.reviewer))], gate: 'HOLD', note: 'Actual observations joined; not a gate decision.' }));

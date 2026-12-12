// No browser or build unless Lead grants the slot and the caller specifies --slot.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { freemem } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../..');
const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
const [mode, target, root] = process.argv.slice(2);
assert(['--plan', '--slot'].includes(mode) && /^[a-f0-9]{8,40}$/.test(target) && isAbsolute(root),
  'one-shot.mjs --plan|--slot <team SHA> <absolute external evidence root>');
const sha = git('rev-parse', 'HEAD');
const team = git('rev-parse', target + '^{commit}');
assert(!git('status', '--porcelain', '--untracked-files=no'), 'tracked workspace changes');
const paths = ['platform/apps/web/src/features/student/players/mars', 'platform/apps/web/src/features/student/intro',
  'platform/apps/web/src/lantern.css', 'platform/apps/web/src/features/student/harbor/assets/mars-basecamp-cover.webp', 'platform/courses/posn/src/mars', 'platform/courses/posn/src/blocks',
  'platform/packages/course-sdk', 'platform/packages/stage3d', 'platform/packages/ui/src/tokens.css',
  'platform/pnpm-lock.yaml', 'platform/apps/web/public', ':(exclude)platform/apps/web/public/ck8-kit'];
assert(!git('diff', '--name-only', team, sha, '--', ...paths), 'team/lane input mismatch');
const out = join(root, team.slice(0, 8) + '-' + sha.slice(0, 8));
assert(isAbsolute(relative(repo, out)) || relative(repo, out).startsWith('..'), 'evidence must be outside worktree');
const env = { ...process.env, MARS_CP5_SHA: sha.slice(0, 8), MARS_CP5_OUT: out };
const run = (file, args = [], vars = env) => {
  const job = spawnSync(process.execPath, [join(here, file), ...args], { cwd: repo, env: vars, stdio: 'inherit' });
  if (job.error) throw job.error;
  assert.equal(job.status, 0, file + ' failed');
};
console.log({ sha, team, out, mode });
run('preflight.mjs');
if (mode === '--plan') {
  run('capture.mjs', ['--plan']);
  process.exit(0);
}
assert(!existsSync(out), 'evidence exists, choose a fresh directory');
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'revision.json'), JSON.stringify({ sha, team, paths }, null, 2));
try {
  run('build-harness.mjs', [], { ...env, MARS_CP5_OUT: join(out, 'harness-dist') });
  assert(freemem() >= 8 * 1024**3, 'less than 8 GiB free after build, return slot');
  run('capture.mjs');
  const rows = readFileSync(join(out, 'verify-' + env.MARS_CP5_SHA + '.log'), 'utf8').trim().split('\n').map(s => JSON.parse(s));
  for (const kind of ['ok', 'callback-proof']) assert.equal(new Set(rows.filter(r => r.kind === kind).map(r => r.where)).size, 32);
  assert.equal(readdirSync(out).filter(f => f.endsWith('.png')).length, 220);
} finally {
  const hashes = readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => {
    const file = join(f.parentPath, f.name);
    return createHash('sha256').update(readFileSync(file)).digest('hex') + '  ' + relative(out, file);
  }).sort();
  writeFileSync(join(out, 'SHA256SUMS.txt'), hashes.join('\n') + '\n');
}

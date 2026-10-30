#!/usr/bin/env node
// R3–R7 (Owner go, TEAM_CHAT 26 Oct 15:44): one read of the Owner's real sheet into the mirror of the private
// real-data stack, run by the Owner on this PC. Usage (from scripts/sheet-sync):
//   node rehearse-real-sheet.mjs check    --settings D:/algth-secrets/sheet-settings.json
//   node rehearse-real-sheet.mjs setup    --settings <file> --real-data   (writes the sources and turns the switches on)
//   node rehearse-real-sheet.mjs run      --settings <file> --real-data   (one read of each source)
//   node rehearse-real-sheet.mjs status
//   node rehearse-real-sheet.mjs stop                                     (kill switch: everything off)
//   node rehearse-real-sheet.mjs rollback --settings <file> --source <id> --real-data
// It prints fixed text, codes and counts only: never a cell, header, tab name, file id, URL, key or token.
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createColumnReader } from './column-reader.mjs';
import { readDriveVersion } from './drive-version.mjs';
import { authTransport, createFetchTransport, readerTransport } from './fetch-transport.mjs';
import { recordRead } from './mirror-bridge.mjs';
import { createOfficialAuth } from './official-auth.mjs';
import { loadPrivateSettings, loadServiceAccount } from './private-settings.mjs';
import { createRealMirrorDb } from './real-mirror-db.mjs';

const COMMANDS = ['check', 'setup', 'run', 'status', 'stop', 'rollback'];
const WRITES = new Set(['setup', 'run', 'rollback']);
// The kill switch and the status need no settings file, so a broken file can never block a stop.
const NO_SETTINGS = new Set(['status', 'stop']);
const CODE = /^[A-Z][A-Z0-9_]{1,59}$/;
const RUN_MS = 120_000;
const usage = () => Object.assign(new Error('USAGE'), { code: 'USAGE' });

/** Everything injectable, so the tests drive it with fakes: no Google, Docker or file access. */
export async function main(argv, io = {}) {
  const { log = console.log, loadSettings = loadPrivateSettings, loadKey = loadServiceAccount, db = createRealMirrorDb(),
    auth: makeAuth = credentials => createOfficialAuth({ credentials }), transport = readerTransport(createFetchTransport()),
    now = () => new Date() } = io;
  let parsed;
  try {
    parsed = parseArgs({ args: argv, allowPositionals: true, strict: true,
      options: { settings: { type: 'string' }, source: { type: 'string' }, 'real-data': { type: 'boolean', default: false } } });
  } catch { throw usage(); }
  const [command, ...rest] = parsed.positionals;
  const { settings: settingsPath, source, 'real-data': realData } = parsed.values;
  if (!COMMANDS.includes(command) || rest.length || NO_SETTINGS.has(command) === (settingsPath !== undefined)
    || (command === 'rollback') !== (source !== undefined)) throw usage();
  // The Owner's own word for this window (rule: real data), typed every time a command reads the sheet or writes.
  if (WRITES.has(command) && !realData) throw Object.assign(new Error('REAL_DATA_FLAG'), { code: 'REAL_DATA_FLAG' });
  const proof = await db.guard();
  log(`guard.containers ${proof.containers}`);
  log(`guard.schools ${proof.schools}`);
  log('guard.ok 1');

  if (command === 'status') {
    for (const row of await db.status()) {
      for (const key of ['enabled', 'last_code', 'last_row', 'last_column', 'high_water', 'live_rows', 'held', 'runs']) {
        log(`status.${row.source}.${key} ${row[key] ?? '-'}`);
      }
    }
    return;
  }
  if (command === 'stop') { await db.stop(); log('stop.ok 1'); return; }
  const settings = loadSettings(settingsPath);
  log(`settings.sources ${settings.sources.length}`);
  if (command === 'rollback') {
    if (!settings.sources.some(s => s.sourceId === source)) throw usage();
    log(`rollback.${source}.removed ${await db.rollback(source)}`);
    log(`rollback.${source}.enabled 0`);
    return;
  }
  if (command === 'setup') { log(`setup.sources ${await db.setup(settings.sources)}`); return; }

  const auth = makeAuth(loadKey(settings.keyFile));
  const signal = AbortSignal.timeout(RUN_MS);
  if (command === 'check') {
    // Read-only: a token and each file's Drive version; no values are read.
    const token = await auth.getToken({ signal });
    log('check.token 1');
    for (const s of settings.sources) {
      await readDriveVersion({ transport, auth, token, fileId: s.fileId, signal });
      log(`check.${s.sourceId}.version 1`);
    }
    return;
  }
  const reader = createColumnReader({ sources: settings.sources, auth, transport });
  let failed = 0;
  for (const s of settings.sources) {
    let counts = null, revision = null;
    const readSource = async (id, options) => {
      const result = await reader.readSource(id, options);
      ({ counts, revision } = result);
      return result;
    };
    const result = await recordRead({ rpc: db.rpc, readSource, sourceId: s.sourceId, kind: 'manual', mappingVersion: s.mappingVersion, now, signal });
    if (counts) {
      log(`run.${s.sourceId}.rows ${counts.rows}`);
      log(`run.${s.sourceId}.blank ${counts.blank}`);
      log(`run.${s.sourceId}.version ${revision}`);
    }
    log(`run.${s.sourceId}.state ${result.ok ? result.state : 'not-recorded'}`);
    log(`run.${s.sourceId}.code ${CODE.test(result.code ?? '') ? result.code : '-'}`);
    if (result.ok) log(`run.${s.sourceId}.changed ${result.changed ? 1 : 0}`);
    if (!result.ok || result.state !== 'published') failed++;
  }
  if (failed) throw Object.assign(new Error('RUN_NOT_PUBLISHED'), { code: 'RUN_NOT_PUBLISHED' });
}

/** The one line printed on failure: a code, a database SQLSTATE as DB_<state>, and for a settings problem its place. */
export function failureLine(error) {
  const code = typeof error?.code === 'string' ? error.code : '';
  if (/^(?=.*\d)[0-9A-Z]{5}$/.test(code)) return `failed DB_${code}`; // a SQLSTATE always has a digit; QUOTA does not
  if (CODE.test(code)) return `failed ${code}${typeof error.at === 'string' && /^[A-Za-z0-9_.[\]]{1,80}$/.test(error.at) ? ` at ${error.at}` : ''}`;
  return 'failed UNEXPECTED';
}

// Node resolves module URLs through junctions; argv keeps the launch spelling (profile-sheet.mjs, 20 October).
const canonicalPath = path => { try { return realpathSync(path); } catch { return null; } };
const entryPath = process.argv[1] ? canonicalPath(resolve(process.argv[1])) : null;
if (entryPath !== null && entryPath === canonicalPath(fileURLToPath(import.meta.url))) {
  delete process.env.GOOGLE_SDK_NODE_LOGGING; // the library logs requests when this is set
  main(process.argv.slice(2)).then(() => console.log('done.ok 1'), error => {
    console.error(failureLine(error));
    process.exitCode = 1;
  });
}

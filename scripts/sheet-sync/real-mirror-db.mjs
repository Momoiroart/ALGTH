import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { assertLoopbackPorts, parseLocalStatus } from '../../platform/scripts/local-config.mjs';

// R7: the mirror in the private real-data stack only (Relief R2, platform/scripts/real-data-stack.mjs), through psql
// in its database container as postgres, so no Supabase key is ever needed (rule 40f). Before anything else it proves
// the target: the real-data containers bind to loopback only, the school's marker is 'real-data' and there is one
// school. The demo stack and the cloud are never reached. Rows go in on stdin; only codes and counts come back.
const SUFFIX = '_algth-realdata';
const CONTAINER = `supabase_db${SUFFIX}`;
const literal = value => `'${String(value).replaceAll("'", "''")}'`;
const failure = code => Object.assign(new Error(code), { code });

const env = { ...process.env };
if (process.platform === 'win32') {
  const docker = join(env.ProgramFiles ?? 'C:\\Program Files', 'Docker', 'Docker', 'resources', 'bin');
  if (existsSync(join(docker, 'docker.exe'))) env.PATH = `${docker}${delimiter}${env.PATH ?? ''}`;
}
/** Runs a program with optional stdin; resolves { code, stdout, stderr } and never prints. */
export function execute(file, args, { input } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, { env, windowsHide: true, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'] });
    let stdout = '', stderr = '';
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', code => resolve({ code, stdout, stderr }));
    if (input !== undefined) child.stdin.end(input);
  });
}

/** A JSON value as a dollar-quoted SQL literal whose tag cannot occur in it. */
export function jsonLiteral(value) {
  const text = JSON.stringify(value);
  let tag;
  do tag = `$j${randomBytes(8).toString('hex')}$`; while (text.includes(tag));
  return `${tag}${text}${tag}::jsonb`;
}

export function createRealMirrorDb({ exec = execute } = {}) {
  let school = null;
  async function psql(sql, single = false) {
    const result = await exec('docker', ['exec', '-i', CONTAINER, 'psql', '-U', 'postgres', '-d', 'postgres', '-X', '-qAt',
      '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=sqlstate', ...(single ? ['-1', '-f', '-'] : [])], { input: sql }); // -1 acts on -f only
    // VERBOSITY=sqlstate: an error line is "ERROR:  <SQLSTATE>" and nothing else.
    if (result.code !== 0) throw failure(/ERROR:\s+([0-9A-Z]{5})/.exec(result.stderr)?.[1] ?? 'DB_UNAVAILABLE');
    return result.stdout.trim();
  }
  async function scalar(sql) {
    try { return await psql(sql); } catch { throw failure('DB_UNAVAILABLE'); }
  }

  /** The proof of target; returns the counts it printed nothing from. Every write below calls it first. */
  async function guard() {
    const list = await exec('docker', ['ps', '--format', '{{.Names}}']);
    if (list.code !== 0) throw failure('DOCKER_UNAVAILABLE');
    const names = list.stdout.split(/\r?\n/).filter(name => name.startsWith('supabase_') && name.endsWith(SUFFIX));
    if (!names.includes(CONTAINER)) throw failure('REAL_STACK_DOWN');
    const ports = await exec('docker', ['inspect', ...names, '--format', '{{json .NetworkSettings.Ports}}']);
    if (ports.code !== 0) throw failure('DOCKER_UNAVAILABLE');
    try { for (const line of ports.stdout.trim().split(/\r?\n/)) assertLoopbackPorts(parseLocalStatus(line)); } catch { throw failure('REAL_STACK_EXPOSED'); }
    if (await scalar("select coalesce(string_agg(coalesce(real_data_marker,'none'),','),'') from public.ops_settings;") !== 'real-data')
      throw failure('REAL_STACK_MARKER');
    const orgs = (await scalar('select id from public.orgs;')).split(/\r?\n/).filter(Boolean);
    if (orgs.length !== 1 || !/^[0-9a-f-]{36}$/.test(orgs[0])) throw failure('REAL_STACK_SCHOOLS');
    if (await scalar("select to_regclass('sheet_private.sources') is not null;") !== 't') throw failure('MIRROR_MISSING');
    school = orgs[0];
    return { containers: names.length, schools: 1 };
  }
  const proven = () => { if (!school) throw failure('GUARD_FIRST'); return school; };

  /** rpc(name, args) in the supabase-js shape mirror-bridge.mjs expects: { data } or { error: { code } }. */
  async function rpc(name, a) {
    proven();
    if (name !== 'ingest_sheet_snapshot') throw failure('RPC_UNKNOWN');
    const sql = `select public.ingest_sheet_snapshot(a->>'p_source', a->>'p_kind', (a->>'p_started_at')::timestamptz,
 (a->>'p_mapping_version')::integer, (a->>'p_revision')::bigint, (a->>'p_input_count')::integer, a->'p_rows', a->>'p_code',
 (a->>'p_row')::integer, (a->>'p_column')::integer, case when jsonb_typeof(a->'p_row_numbers')='array' then
 (select array_agg(x::integer order by n) from jsonb_array_elements_text(a->'p_row_numbers') with ordinality as r(x,n)) end)
 from (select ${jsonLiteral(a)} as a) s;`;
    try { return { data: JSON.parse(await psql(sql)) }; } catch (error) { return { error: { code: error.code } }; }
  }

  /** Owner-run: write the approved field list and limits of each source, then turn the school and the sources on. */
  async function setup(sources) {
    const org = proven();
    const rows = sources.map(s => `(${literal(s.sourceId)}, ${literal(org)}::uuid, array[${s.columns.map(c => literal(c.field)).join(',')}]::text[],
 ${literal(s.keyField)}, ${s.mappingVersion}, ${s.maxRows}, true)`).join(',\n');
    await psql(`insert into sheet_private.sources(id, org_id, fields, key_field, mapping_version, max_rows, enabled) values ${rows}
 on conflict (id) do update set fields=excluded.fields, key_field=excluded.key_field, mapping_version=excluded.mapping_version,
 max_rows=excluded.max_rows, enabled=true where sheet_private.sources.org_id=excluded.org_id;
insert into sheet_private.settings(org_id, enabled) values (${literal(org)}, true)
 on conflict (org_id) do update set enabled=true, updated_at=now();`, true);
    return sources.length;
  }

  /** The kill switch: the school's sync off, and every source off. Only setup turns them on again. */
  async function stop() {
    const org = proven();
    await psql(`update sheet_private.settings set enabled=false, updated_at=now() where org_id=${literal(org)};
update sheet_private.sources set enabled=false where org_id=${literal(org)};`, true);
  }

  /** Points one source back at the copy that was live before the current one (the run history, 30-day window), turns the
   * source off and records the run and an audit entry, in one transaction. Returns the number of rows that left the live
   * copy. A rollback straight after a rollback returns to the copy the first one left. */
  async function rollback(sourceId) {
    const org = proven();
    const id = literal(sourceId);
    // Every run records from_snapshot (live before) and to_snapshot (live after); held, failed and unchanged runs have both equal.
    const out = await psql(`do $$ declare v_src sheet_private.sources; v_to uuid; v_gone integer; begin
 select * into v_src from sheet_private.sources t where t.id=${id} and t.org_id=${literal(org)} for update;
 if v_src.id is null or v_src.published_id is null then raise exception 'Not found' using errcode='P0002'; end if;
 select r.from_snapshot into v_to from sheet_private.runs r where r.source_id=v_src.id and r.to_snapshot=v_src.published_id
  and r.from_snapshot is distinct from r.to_snapshot order by r.ended_at desc limit 1;
 if not exists(select 1 from sheet_private.snapshots t where t.id=v_to and t.source_id=v_src.id and t.state='published'
  and t.expires_at>now()) then v_to:=null; end if;
 if v_to is null then raise exception 'Snapshot unavailable' using errcode='P0002'; end if;
 v_gone:=sheet_private.repoint(v_src.id, v_to);
 update sheet_private.sources set enabled=false where id=v_src.id;
 insert into sheet_private.runs(org_id, source_id, kind, started_at, mapping_version, input_count, valid_count, published_count,
   removed_count, from_snapshot, to_snapshot)
  values(v_src.org_id, v_src.id, 'rollback', now(), v_src.mapping_version, 0, 0,
   (select t.row_count from sheet_private.snapshots t where t.id=v_to), v_gone, v_src.published_id, v_to);
 insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)
  values(v_src.org_id, null, 'sheet.rolled_back', 'sheet_sources', v_src.id,
   jsonb_build_object('from_snapshot', v_src.published_id, 'to_snapshot', v_to, 'removed', v_gone, 'by', 'owner-cli'));
end $$;
select r.removed_count from sheet_private.runs r where r.source_id=${id} and r.kind='rollback' order by r.ended_at desc limit 1;`, true);
    return Number(out);
  }

  /** Per source: switch, last code and position, live row count, holds, and the Drive version reached. */
  async function status() {
    const org = proven();
    const out = await psql(`select coalesce(jsonb_agg(jsonb_build_object('source', s.id,
  'enabled', s.enabled and coalesce((select g.enabled from sheet_private.settings g where g.org_id=s.org_id), false),
  'last_code', s.last_code, 'last_row', s.last_row, 'last_column', s.last_column, 'high_water', s.high_water,
  'live_rows', (select t.row_count from sheet_private.snapshots t where t.id=s.published_id),
  'held', (select count(*) from sheet_private.snapshots t where t.source_id=s.id and t.state='held' and t.based_on is not distinct from s.published_id),
  'runs', (select count(*) from sheet_private.runs r where r.source_id=s.id)) order by s.id), '[]'::jsonb)
 from sheet_private.sources s where s.org_id=${literal(org)};`);
    return JSON.parse(out);
  }

  return { guard, rpc, setup, stop, rollback, status };
}

import { Buffer } from 'node:buffer';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Builder source contract for history runs and apply, slice H0b (20261024120000; docs/proposals/HISTORY_FOUNDATION_H0.md
// revision 5, sections 2.4, 4.2, 4.3, 5, 6, 6.1, 9 and 10.1, and Relief's 6 Oct 04:54 P3s 1-5). It does not execute SQL:
// Relief owns the pgTAP cases (every refusal and replay, the fixture's link examples evaluated in PostgreSQL, the H1
// vectors applied end to end, aal1 and switch-off callers, history against load and top-up runs) and the races. It pins
// the signatures, privileges and check order, every refusal text with its SQLSTATE, that no error carries a value, the
// link patterns against the shared fixture, the 6.1 wire keys against GPT's frozen H1 vectors, and every redefined
// Phase 1 function as its previous body plus exactly the documented change.
const directory = new URL('../../supabase/migrations/', import.meta.url);
// Checkouts with core.autocrlf write CRLF; the contract is about the SQL, not the line ends.
const read = (name: string) => readFileSync(new URL(name, directory), 'utf8').replace(/\r\n/g, '\n');
const strip = (text: string) => text.replace(/--[^\n]*/g, '');
/** Comments and the blank lines they leave removed, so a body compares by its code. */
const code = (text: string) => strip(text).split('\n').filter(line => line.trim() !== '').join('\n');
const files = readdirSync(directory).filter(name => name.endsWith('.sql')).sort();
const NAME = '20261024120000_history_apply.sql';
const before = code(files.slice(0, files.indexOf(NAME)).map(read).join('\n'));
const all = strip(files.map(read).join('\n'));
const migration = code(read(NAME));
const fixture = (name: string) => JSON.parse(readFileSync(new URL(`./history/fixtures/${name}`, import.meta.url), 'utf8'));
const links = fixture('note-links-v1.json') as { version: number; prepare: { steps: string[]; postgresql: string };
  dialect: { postgresql_flags: string }; patterns: { name: string; regex: string }[] };
const vectors = fixture('history-v1.json') as { version: number; wire: Record<string, unknown>; aliased_wire: Record<string, unknown>;
  wire_keys: Record<string, string[]> };

/** One definition in a given source (schema-qualified name), up to its closing "end $$;" or "$$;". */
const definition = (source: string, name: string) => {
  const found = [...source.matchAll(new RegExp(`create (?:or replace )?function ${name.replace('.', '\\.')}\\([\\s\\S]*?(?:end )?\\$\\$;`, 'g'))].at(-1)?.[0];
  if (!found) throw new Error(`Function missing: ${name}`);
  return found;
};
const fn = (name: string) => definition(migration, name);
/** Each step is found after the end of the previous one. */
const ordered = (source: string, steps: string[]) => {
  let from = 0;
  for (const step of steps) {
    const at = source.indexOf(step, from);
    expect(at, `not found in order: ${step}`).toBeGreaterThanOrEqual(0);
    from = at + step.length;
  }
};
/** Applies exact, single-occurrence replacements (each must be found exactly once). */
const edit = (source: string, changes: [string, string][]) => changes.reduce((text, [from, to]) => {
  expect(text.split(from).length - 1, `exactly once: ${from}`).toBe(1);
  return text.replace(from, () => to);
}, source);
const raises = (source: string) => [...source.matchAll(/raise exception ([^;]*);/g)].map(match => match[1]);
const r = (message: string, state: string) => `'${message}' using errcode='${state}'`;
const BS = '\\';
const u = (hex: string) => `${BS}u${hex}`;

const PUBLIC = ['public.begin_history_run(text,text,jsonb,date,date,timestamptz,text,text)', 'public.apply_history_batch(uuid,integer,text,jsonb)',
  'public.history_verify(uuid)'];
const HELPERS = ['import_private.valid_step_result(jsonb)', 'import_private.require_history_admin()', 'import_private.require_history_on(uuid)',
  'history_private.wire_text(jsonb)', 'history_private.wire_uuid_or_null(jsonb)', 'history_private.wire_total(jsonb)',
  'history_private.bangkok_instant(text)', 'history_private.wire_minute(jsonb)', 'history_private.wire_second(jsonb)',
  'history_private.wire_date(jsonb)', 'history_private.valid_code(text)', 'history_private.valid_branch(text)', 'history_private.valid_name(text)',
  'history_private.valid_note(text)', 'history_private.has_link(text)', 'history_private.exact_keys(jsonb,text[])',
  'history_private.valid_aliases(jsonb)', 'history_private.valid_batch_rows(jsonb)', 'history_private.check_profile(uuid,uuid,boolean,boolean)',
  'history_private.apply_row(uuid,uuid,timestamptz,timestamptz,timestamptz,jsonb)'];
// The per-row texts 6.1 reports as "reason" (with 2.4's 'Account access denied'), each with its own SQLSTATE.
const ROW_REASONS = "case when (v_state='22023' and v_message in ('Invalid history row','Meeting outside window','Class changed','Meeting changed',\n"
  + "        'Person changed','Person unknown','Person not eligible','Decision changed'))\n"
  + "       or (v_state='55000' and v_message='Meeting is live')\n"
  + "       or (v_state='42501' and v_message in ('Person removed','Account access denied')) then v_message end";

// Review S2: at most 1,000 person locks per call (distinct reg:/app: refs plus distinct profiles), checked before any lock.
const LOCK_CAP = " if (select pg_catalog.count(distinct p.value->>'ref') filter (where (history_private.wire_text(p.value->'ref') ~ '^(reg|app):[0-9a-f]{16}$') is true)\n"
  + "      + pg_catalog.count(distinct p.value->>'profile_id') filter (where history_private.wire_uuid_or_null(p.value->'profile_id')\n"
  + "       and pg_catalog.jsonb_typeof(p.value->'profile_id')='string')\n"
  + '     from pg_catalog.jsonb_array_elements(p_rows) x\n'
  + "     cross join lateral pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(x.value->'people')='array'\n"
  + "      then x.value->'people' else '[]'::pg_catalog.jsonb end) p)>1000 then\n"
  + "  raise exception 'Invalid history batch' using errcode='22023'; end if;";
// Review S1: a transient error in a row fails the whole call under this fixed text with its own SQLSTATE.
const RETRY = "'History batch retry' using errcode=v_state";
const TRANSIENT = '   exception when serialization_failure or deadlock_detected or lock_not_available or insufficient_resources then\n'
  + '    get stacked diagnostics v_state = returned_sqlstate;\n'
  + `    raise exception ${RETRY};\n`
  + '   when others then\n';

const apply = fn('public.apply_history_batch');
const begin = fn('public.begin_history_run');
const verify = fn('public.history_verify');
const row = fn('history_private.apply_row');

// Review F2: apply's value rules as JavaScript, each built from this migration's SQL text. A rule's body shape is pinned
// below with its literals masked, and its regex literals run here as they are, with the u flag (they use only syntax
// that PostgreSQL's ARE and JavaScript read alike: classes, \uXXXX, \r, \., \+, anchors, (?:) and bounds).
/** PostgreSQL's "C" collation: the byte order of the UTF-8 encodings, which is code point order. */
const byteOrder = (a: string, b: string) => Buffer.compare(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
const ascending = (list: string[]) => list.every((value, i) => i === 0 || byteOrder(list[i - 1], value) < 0);
/** A body with every string literal masked as '?', and its literals in order. */
const masked = (body: string) => ({ shape: body.replace(/'[^']*'/g, "'?'"), values: [...body.matchAll(/'([^']*)'/g)].map(match => match[1]) });
/** The literal that follows `<at> ~ ` exactly once in a body. */
const after = (body: string, at: string) => {
  const found = [...body.matchAll(new RegExp(`${at.replace(/[()[\]|.*+?^$\\{}]/g, '\\$&')} ~ '([^']*)'`, 'g'))];
  if (found.length !== 1) throw new Error(`Expected one pattern after: ${at}`);
  return found[0][1];
};
/** The quoted list of `<at> in (...)` in a body. */
const listAfter = (body: string, at: string) => [...body.match(new RegExp(`${at.replace(/[()[\]|.*+?^$\\{}]/g, '\\$&')} in \\(([^)]*)\\)`))![1]
  .matchAll(/'([^']*)'/g)].map(match => match[1]);
const sqlRegex = (source: string) => new RegExp(source, 'u');
const points = (text: string) => [...text].length;
const isNfc = (text: string) => text.normalize('NFC') === text;
const NAME_SQL = masked(fn('history_private.valid_name'));
const NOTE_SQL = masked(fn('history_private.valid_note'));
const LESSONS_SQL = masked(fn('history_private.valid_lessons'));
const TOTAL_SQL = masked(fn('history_private.wire_total'));
const LINK_SOURCES = [...fn('history_private.has_link').matchAll(/v\.t ~ '([^']*)'/g)].map(match => match[1]);
const LINK_SQL = LINK_SOURCES.map(sqlRegex);
const validName = (text: unknown) => typeof text === 'string' && points(text) >= 1 && points(text) <= 100 && isNfc(text)
  && !sqlRegex(NAME_SQL.values[0]).test(text) && !sqlRegex(NAME_SQL.values[1]).test(text);
const validNote = (text: unknown) => typeof text === 'string' && points(text) >= 1 && points(text) <= 50000 && isNfc(text)
  && !sqlRegex(NOTE_SQL.values[0]).test(text) && sqlRegex(NOTE_SQL.values[1]).test(text);
const validLessons = (tokens: unknown) => Array.isArray(tokens) && tokens.length <= 20 && tokens.every(token => typeof token === 'string'
  && points(token) >= 1 && points(token) <= 80 && isNfc(token) && !sqlRegex(LESSONS_SQL.values[0]).test(token)
  && !sqlRegex(LESSONS_SQL.values[1]).test(token) && !sqlRegex(LESSONS_SQL.values[2]).test(token) && sqlRegex(LESSONS_SQL.values[3]).test(token));
// jsonb prints a whole number as JSON does, so the SQL's text test runs on JSON.stringify.
const wireTotal = (value: unknown) => value === null
  || (typeof value === 'number' && sqlRegex(TOTAL_SQL.values[3]).test(JSON.stringify(value)) && value <= 200);
const hasLink = (text: string) => LINK_SQL.some(pattern => pattern.test(text.replace(/[A-Z]/g, letter => letter.toLowerCase())));
const UUID = sqlRegex(after(fn('history_private.wire_uuid_or_null'), 'history_private.wire_text(p_value)'));
const uuidOrNull = (value: unknown) => value === null || (typeof value === 'string' && UUID.test(value));
const MINUTE = sqlRegex(after(fn('history_private.wire_minute'), 'history_private.wire_text(p_value)'));
const SECOND = sqlRegex(after(fn('history_private.wire_second'), 'history_private.wire_text(p_value)'));
/** bangkok_instant: the instant of a +07:00 wall time that round-trips exactly, or null. */
const bangkok = (text: string) => {
  const at = Date.parse(text);
  return !Number.isNaN(at) && `${new Date(at + 7 * 3600e3).toISOString().slice(0, 19)}+07:00` === text ? at : null;
};
const wireDate = (value: unknown) => typeof value === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)
  && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
const KEY = {
  hc: sqlRegex(after(row, "history_private.wire_text(v_class->'source_key')")),
  hm: sqlRegex(after(row, "history_private.wire_text(v_meeting->'source_key')")),
  hr: sqlRegex(after(row, "history_private.wire_text(v_report->'source_key')")),
  decision: sqlRegex(after(row, "history_private.wire_text(v_report->'decision_sha256')")),
  hst: sqlRegex(row.match(/\n {2}if \(v_ref ~ '([^']*)'\) is true then\n {3}if \(case when v_profile is null then /)![1]),
  linked: sqlRegex(after(row, " or v_ref")),
  alias: sqlRegex(after(fn('history_private.valid_aliases'), '(history_private.wire_text(x.value)')),
};
const KINDS = listAfter(row, "history_private.wire_text(v_meeting->'kind')");
const STATUSES = listAfter(row, "history_private.wire_text(v_mark.value->'status')");
type WirePerson = { ref: string | null; profile_id: string | null; display_name: string | null; aliases: string[] };
type WireReport = { source_key: string; author: string; submitted_at: string | null; lessons: string[]; reported_present: number | null;
  reported_total: number | null; class_note: string | null; attendance: { person: string; status: string; comment: string | null }[];
  decision_sha256: string };
type WireRow = { class: Record<string, string | null>; meeting: Record<string, string | null>; people: WirePerson[]; reports: WireReport[] };
const noteOk = (text: string | null) => text === null || (validNote(text) && !hasLink(text));
/** Every rule of apply_row's shape step (and the class-date check) that a row breaks; [] when all pass. */
const rowProblems = (w: WireRow) => {
  const problems: string[] = [];
  const check = (ok: boolean, rule: string) => { if (!ok) problems.push(rule); };
  const c = w.class;
  check(typeof c.source_key === 'string' && KEY.hc.test(c.source_key), 'class key');
  check(uuidOrNull(c.class_id) && uuidOrNull(c.course_id), 'class ids');
  if (typeof c.class_id === 'string') {
    check(c.code === null && c.branch === null && c.starts_on === null && c.ends_on === null, 'current class fields');
  } else {
    check(typeof c.code === 'string' && c.code === c.code.replace(/^ +| +$/g, '') && c.code === c.code.toLowerCase() && points(c.code) >= 1
      && points(c.code) <= 60 && !/\p{Cc}/u.test(c.code) && isNfc(c.code), 'code');
    check(c.branch === null || (c.branch === c.branch.replace(/^ +| +$/g, '') && points(c.branch) >= 1 && points(c.branch) <= 60 && isNfc(c.branch)), 'branch');
    check(wireDate(c.starts_on) && (c.ends_on === null || (wireDate(c.ends_on) && c.ends_on >= c.starts_on!)), 'class dates');
  }
  const m = w.meeting;
  const starts = typeof m.starts_at === 'string' && MINUTE.test(m.starts_at) ? bangkok(m.starts_at) : null;
  const ends = typeof m.ends_at === 'string' && MINUTE.test(m.ends_at) ? bangkok(m.ends_at) : null;
  check(typeof m.source_key === 'string' && KEY.hm.test(m.source_key), 'meeting key');
  check(starts !== null && ends !== null && ends > starts && ends - starts <= 8 * 3600e3, 'meeting times');
  check(uuidOrNull(m.room_id) && (m.kind === null || KINDS.includes(m.kind!)), 'room and kind');
  // An ended class's meeting: its Bangkok date (the wall time's date) within the class dates.
  if (c.class_id === null && starts !== null) {
    const day = m.starts_at!.slice(0, 10);
    check(day >= c.starts_on! && (c.ends_on === null || day <= c.ends_on), 'meeting within the class dates');
  }
  check(w.people.length >= 1 && w.people.length <= 100 && w.reports.length >= 1 && w.reports.length <= 20, 'list lengths');
  const keys = w.people.map(p => {
    check(Array.isArray(p.aliases) && p.aliases.length <= 20 && p.aliases.every(alias => KEY.alias.test(alias)) && ascending(p.aliases), 'aliases');
    check(uuidOrNull(p.profile_id), 'profile id');
    if (typeof p.ref === 'string' && KEY.hst.test(p.ref)) {
      check(p.profile_id === null ? validName(p.display_name) : p.display_name === null, 'former or history-linked');
      return p.ref;
    }
    check(p.profile_id !== null && p.display_name === null && p.aliases.length === 0 && (p.ref === null || KEY.linked.test(p.ref)),
      'linked by ref or by choice');
    return `pid:${p.profile_id}`;
  });
  check(ascending(keys), 'people in key order, each once');
  const named = new Set<string>();
  check(ascending(w.reports.map(report => report.source_key)), 'reports in key order');
  for (const report of w.reports) {
    check(KEY.hr.test(report.source_key) && KEY.decision.test(report.decision_sha256), 'report keys');
    check(keys.includes(report.author), 'author in people');
    check(report.submitted_at === null || (SECOND.test(report.submitted_at) && bangkok(report.submitted_at) !== null), 'submitted_at');
    check(wireTotal(report.reported_present) && wireTotal(report.reported_total), 'totals');
    check(noteOk(report.class_note), 'class note');
    check(validLessons(report.lessons) && report.lessons.every(token => !hasLink(token)), 'lessons');
    check(report.attendance.length <= 60 && ascending(report.attendance.map(mark => mark.person)), 'attendance in key order, each once');
    for (const mark of report.attendance) {
      check(keys.includes(mark.person) && STATUSES.includes(mark.status) && noteOk(mark.comment), 'attendance');
      named.add(mark.person);
    }
    named.add(report.author);
  }
  check(keys.every(key => named.has(key)), 'every person named by a report');
  return problems;
};
/** valid_batch_rows: 1-50 objects, row k at index k-1, ascending by (starts_at, source_key) in "C", no meeting key twice. */
const validBatchRows = (rows: unknown[]) => rows.length >= 1 && rows.length <= 50
  && rows.every((value, i) => typeof value === 'object' && value !== null && !Array.isArray(value)
    && typeof (value as { row?: unknown }).row === 'number' && JSON.stringify((value as { row: number }).row) === String(i + 1))
  && rows.every((value, i) => {
    if (i === 0) return true;
    const [a, b] = [(rows[i - 1] as WireRow).meeting, (value as WireRow).meeting];
    return byteOrder(a.starts_at!, b.starts_at!) < 0 || (a.starts_at === b.starts_at && byteOrder(a.source_key!, b.source_key!) < 0);
  })
  && new Set(rows.map(value => (value as WireRow).meeting.source_key)).size === rows.length;
// Test-only synthetic rows (no real data) in the two linked forms of the 6.1 Person union, shaped as H1's Person and
// PlanRow types (gpt/history-projection types.ts): a current class, a former pupil (hst:), a pupil linked by ref (reg:
// with the resolved profile) and an author linked by choice (no ref). Person keys: hst: sorts before pid:.
const LINKED: WireRow = {
  class: { source_key: 'hc:00000000000000c1', class_id: '00000000-0000-4000-8000-0000000000c1', code: null, branch: null, course_id: null,
    starts_on: null, ends_on: null },
  meeting: { source_key: 'hm:00000000000000d1', starts_at: '2026-04-06T16:00:00+07:00', ends_at: '2026-04-06T17:30:00+07:00',
    room_id: '00000000-0000-4000-8000-0000000000e1', kind: 'group' },
  people: [
    { ref: 'hst:00000000000000a1', profile_id: null, display_name: 'Demo pupil 2', aliases: [] },
    { ref: 'reg:00000000000000b1', profile_id: '00000000-0000-4000-8000-0000000000b1', display_name: null, aliases: [] },
    { ref: null, profile_id: '00000000-0000-4000-8000-0000000000b2', display_name: null, aliases: [] },
  ],
  reports: [{
    source_key: 'hr:00000000000000f1', author: 'pid:00000000-0000-4000-8000-0000000000b2', submitted_at: '2026-04-06T18:05:09+07:00',
    lessons: ['M1L2', 'M1L3'], reported_present: 1, reported_total: 2, class_note: null,
    attendance: [
      { person: 'hst:00000000000000a1', status: 'absent', comment: null },
      { person: 'pid:00000000-0000-4000-8000-0000000000b1', status: 'present', comment: 'Synthetic linked pupil comment' },
    ],
    decision_sha256: '0f'.repeat(32),
  }],
};

describe('history runs and apply, H0b (static contract, not DB evidence)', () => {
  it('sorts after the store, the run metadata and the retired-log migrations, alone at its timestamp, in ASCII', () => {
    for (const earlier of ['20260930020000_ops_settings_switches.sql', '20260930030000_migration_runs.sql', '20261005120000_import_run_metadata.sql',
      '20261005150000_history_store.sql', '20261005174500_retire_imported_teaching_logs.sql']) {
      expect(files.indexOf(earlier), earlier).toBeGreaterThan(-1);
      expect(files.indexOf(NAME)).toBeGreaterThan(files.indexOf(earlier));
    }
    expect(files.filter(name => name.startsWith('20261024120000'))).toEqual([NAME]);
    // The demo and the Owner's real copy already hold the candidate's migrations up to 20261009120000, and
    // `supabase migration up` without include-all refuses an older name (Relief 8 Oct 23:40 P2).
    expect(NAME > '20261009120000_candidate_round2.sql').toBe(true);
    // The same holds for sleeping/2026-10-23's migrations up to 20261024090000 (renamed 24 Oct).
    expect(NAME > '20261024090000_teaching_log_reviews.sql').toBe(true);
    expect(read(NAME)).toMatch(/^[\x09\x0a\x0d\x20-\x7e]*$/);
    expect(migration).not.toMatch(/\[\[:space:\]\]|\\s/);
  });

  it('defines the three history RPCs with the contract signatures, as definers on pg_catalog, for authenticated only', () => {
    expect(begin.split('\n').slice(0, 3).join('\n')).toBe('create function public.begin_history_run(p_plan_sha256 text, p_key_fingerprint text, p_files jsonb, p_from date, p_to date,\n'
      + ' p_as_of timestamptz, p_parser text, p_mapping text) returns uuid\nlanguage plpgsql security definer set search_path=pg_catalog as $$');
    expect(apply.split('\n').slice(0, 2).join('\n')).toBe('create function public.apply_history_batch(p_run uuid, p_batch integer, p_batch_sha256 text, p_rows jsonb) returns jsonb\n'
      + 'language plpgsql security definer set search_path=pg_catalog as $$');
    expect(verify.split('\n').slice(0, 2).join('\n')).toBe('create function public.history_verify(p_run uuid) returns jsonb\n'
      + 'language plpgsql stable security definer set search_path=pg_catalog as $$');
    expect(migration).toContain(`revoke all on function ${PUBLIC[0]},\n ${PUBLIC[1]}, ${PUBLIC[2]}\n from public, anon, authenticated, service_role;`);
    expect(migration).toContain(`grant execute on function ${PUBLIC[0]},\n ${PUBLIC[1]}, ${PUBLIC[2]}\n to authenticated;`);
    // The only grant in the file; every helper is revoked from every API role, and the new private opener too.
    expect([...migration.matchAll(/\bgrant\b/g)]).toHaveLength(1);
    const revoked = migration.match(/revoke all on function import_private\.valid_step_result[\s\S]*?from public, anon, authenticated, service_role;/)?.[0] ?? '';
    for (const helper of HELPERS) expect(revoked.replace(/\s+/g, ' '), helper).toContain(helper);
    expect(migration).toContain('revoke all on function import_private.open_run_any_kind(uuid,uuid) from public, anon, authenticated, service_role;');
    // Every function of the file sets search_path=pg_catalog; only the RPCs, the two run gates and the opener are definers.
    const created = [...migration.matchAll(/create (?:or replace )?function ([a-z_.]+)\([^$]*?\n(language [^\n]*)/g)];
    expect(created.length).toBe(32);
    for (const [, name, language] of created) expect(language, name).toMatch(/ set search_path=pg_catalog(?: set standard_conforming_strings=on)? as \$\$$/);
    // Review F10: every function whose body has a backslash (the regex escapes) reads its literals with
    // standard_conforming_strings on, whatever the session sets; no other function sets it.
    const escaped = created.filter(([, name]) => fn(name).split('$$')[1].includes(BS)).map(([, name]) => name);
    expect(escaped).toEqual(['history_private.valid_lessons', 'history_private.wire_minute', 'history_private.wire_second',
      'history_private.valid_name', 'history_private.valid_note', 'history_private.has_link']);
    expect(created.filter(([, , language]) => language.includes('standard_conforming_strings')).map(([, name]) => name)).toEqual(escaped);
    for (const name of escaped) expect(fn(name).split('\n')[1], name).toMatch(/^language sql (?:immutable|stable) set search_path=pg_catalog set standard_conforming_strings=on as \$\$$/);
    expect(created.filter(([, , language]) => language.includes('security definer')).map(([, name]) => name)).toEqual([
      'import_private.open_run_any_kind', 'import_private.open_run_or_topup', 'public.begin_migration_run', 'public.begin_migration_topup',
      'public.close_migration_run', 'public.migration_verify', 'public.undo_migration_run', 'public.set_ops_settings',
      'import_private.require_history_admin', 'import_private.require_history_on', 'public.begin_history_run', 'public.apply_history_batch',
      'public.history_verify']);
  });

  it('checks the admin and aal2 first, then the switch, before any argument (verify: aal2, never the switch)', () => {
    expect(fn('import_private.require_history_admin')).toBe('create function import_private.require_history_admin() returns uuid\n'
      + 'language plpgsql stable security definer set search_path=pg_catalog as $$\n'
      + 'declare v_org pg_catalog.uuid := import_private.require_admin();\nbegin\n'
      + ` if (auth.jwt()->>'aal') collate pg_catalog."C" is distinct from 'aal2' then\n  raise exception ${r('Import unavailable', '42501')}; end if;\n`
      + ' return v_org;\nend $$;');
    expect(fn('import_private.require_history_on')).toContain(' if (select s.history_enabled from public.ops_settings s where s.org_id=p_org) is not true then\n'
      + `  raise exception ${r('History off', '55000')}; end if;`);
    for (const [name, body] of [['begin', begin], ['apply', apply]]) {
      expect(body, name).toMatch(/\ndeclare\n v_org pg_catalog\.uuid := import_private\.require_history_admin\(\);/);
      expect(body.split('\nbegin\n')[1].split('\n')[0], name).toBe(' perform import_private.require_history_on(v_org);');
    }
    expect(verify).toMatch(/\ndeclare\n v_org pg_catalog\.uuid := import_private\.require_history_admin\(\);/);
    expect(verify).not.toContain('require_history_on');
    // The switch is read again under the settings lock, where begin and apply also need the cutover.
    for (const body of [begin, apply]) {
      ordered(body, [' select * into v_settings from public.ops_settings s where s.org_id=v_org for share;',
        ` if v_settings.history_enabled is not true then raise exception ${r('History off', '55000')}; end if;`,
        ` if v_settings.cutover_at is null then raise exception ${r('Cutover not set', '55000')}; end if;`]);
    }
  });

  it('refuses with exactly the documented texts and SQLSTATEs, in order, and no error carries a value', () => {
    expect(raises(begin)).toEqual([r('Invalid run', '22023'), r('Ref key changed', '22023'), r('Run open', '55000'), r('History off', '55000'),
      r('Cutover not set', '55000'), r('Load run pending', '55000'), r('Invalid run', '22023'), r('Invalid run', '22023')]);
    expect(raises(apply)).toEqual([r('Invalid history batch', '22023'), r('Batch too large', '22023'), r('Invalid history batch', '22023'),
      r('Invalid history batch', '22023'), r('Run unavailable', '42501'), r('Load run', '55000'), r('History off', '55000'),
      r('Cutover not set', '55000'), r('Batch changed', '22023'), r('Batch out of order', '22023'), RETRY, r('History batch refused', 'HB001'),
      r('Invalid history batch', '22023')]);
    expect(raises(verify)).toEqual([r('Run unavailable', '42501'), r('Load run', '55000')]);
    expect(raises(fn('history_private.check_profile'))).toEqual([r('Account access denied', '42501'), r('Person removed', '42501'),
      r('Person not eligible', '22023')]);
    expect(raises(row)).toEqual([...Array(15).fill(r('Invalid history row', '22023')), r('Meeting outside window', '22023'),
      r('Meeting is live', '55000'), r('Invalid history row', '22023'), r('Class changed', '22023'), r('Class changed', '22023'),
      r('Meeting changed', '22023'), r('Person removed', '42501'), r('Person changed', '22023'), r('Person changed', '22023'),
      r('Person changed', '22023'), r('Person unknown', '22023'), r('Person changed', '22023'), r('Person changed', '22023'), r('Person changed', '22023'),
      r('Person changed', '22023'), r('Person unknown', '22023'), r('Person changed', '22023'), r('Person changed', '22023'),
      r('Person changed', '22023'), r('Decision changed', '22023'), r('Decision changed', '22023')]);
    // Every RAISE of the file is a fixed literal with an explicit SQLSTATE: no %, no DETAIL, HINT or MESSAGE option. The
    // one exception is the retry (review S1), which keeps the transient error's own SQLSTATE under a fixed text.
    expect(raises(migration).filter(raise => raise === RETRY)).toHaveLength(1);
    for (const raise of raises(migration).filter(raise => raise !== RETRY)) expect(raise).toMatch(/^'[A-Za-z -]+' using errcode='[0-9A-Z]{5}'$/);
    expect(migration).not.toMatch(/\braise (?:notice|warning|info|log|debug)\b|\bdetail\s*=|\bhint\s*=/);
    // The per-row error: row, SQLSTATE, a fixed reason or null, the constraint name; never the message of another error.
    expect(apply).toContain("    get stacked diagnostics v_state = returned_sqlstate, v_constraint = constraint_name, v_message = message_text;\n");
    expect(apply).toContain(`    v_errors := v_errors||pg_catalog.jsonb_build_object('row', v_item.n, 'sqlstate', v_state,\n     'reason', ${ROW_REASONS},\n`
      + "     'constraint', nullif(v_constraint, ''));");
    expect([...apply.matchAll(/v_message/g)]).toHaveLength(6);
  });

  it('applies whole-call checks in the documented order: arguments, size, shape, run lock, run, settings, numbering, then locks', () => {
    ordered(apply, [
      ` if p_run is null or p_batch is null or (p_batch_sha256 ~ '^[0-9a-f]{64}$') is not true or p_rows is null then`,
      ` if pg_catalog.octet_length(p_rows::pg_catalog.text)>2097152 then\n  raise exception ${r('Batch too large', '22023')}; end if;`,
      ` if history_private.valid_batch_rows(p_rows) is not true then`,
      LOCK_CAP,
      " perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_org::pg_catalog.text||':migration-run', 0));",
      ' select * into r from import_private.migration_runs m where m.id=p_run and m.org_id=v_org for update;',
      ` if r.id is null or r.status<>'open' then raise exception ${r('Run unavailable', '42501')}; end if;`,
      ` if r.kind<>'history' then raise exception ${r('Load run', '55000')}; end if;`,
      ' select * into v_done from history_private.batches b where b.run_id=p_run and b.batch_no=p_batch;',
      ` if v_done.batch_sha256<>p_batch_sha256 collate pg_catalog."C" then raise exception ${r('Batch changed', '22023')}; end if;`,
      "  return pg_catalog.jsonb_build_object('outcome', 'replayed', 'run_id', p_run, 'batch', p_batch, 'counts', v_done.counts,",
      ' select pg_catalog.max(b.batch_no) into v_last from history_private.batches b where b.run_id=p_run;',
      ` if p_batch<>coalesce(v_last, 0)+1 then raise exception ${r('Batch out of order', '22023')}; end if;`,
      "   where (history_private.wire_text(p.value->'ref') ~ '^(reg|app):[0-9a-f]{16}$') is true order by 1 loop",
      "  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('person-ref:'||v_org::pg_catalog.text||':'||v_ref, 0));",
      "   where history_private.wire_uuid_or_null(p.value->'profile_id') and pg_catalog.jsonb_typeof(p.value->'profile_id')='string' order by 1 loop",
      '  perform public.lock_account_roles(v_profile);',
      " v_from := pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, r.history_from::pg_catalog.timestamp);",
      " v_to := pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, (r.history_to+1)::pg_catalog.timestamp);",
      '    v_delta := history_private.apply_row(v_org, p_run, v_from, v_to, v_settings.cutover_at, v_item.value);',
      `    for v_i in 1..16 loop v_sum[v_i] := v_sum[v_i]+v_delta[v_i]; end loop;\n${TRANSIENT}`
        + '    get stacked diagnostics v_state = returned_sqlstate, v_constraint = constraint_name, v_message = message_text;',
      `  if pg_catalog.jsonb_array_length(v_errors)>0 then raise exception ${r('History batch refused', 'HB001')}; end if;`,
      '   insert into history_private.batches(org_id, run_id, batch_no, batch_sha256, counts) values (v_org, p_run, p_batch, p_batch_sha256, v_counts);',
      "  values (v_org, auth.uid(), 'history.batch_applied', 'migration_runs', p_run::pg_catalog.text,\n"
        + "   pg_catalog.jsonb_build_object('batch', p_batch, 'rows', pg_catalog.jsonb_array_length(p_rows), 'counts', v_counts));",
      " exception when sqlstate 'HB001' then\n  v_counts := null;\n end;",
      " return pg_catalog.jsonb_build_object('outcome', case when pg_catalog.jsonb_array_length(v_errors)>0 then 'refused' else 'applied' end,\n"
        + "  'run_id', p_run, 'batch', p_batch, 'counts', v_counts, 'errors', v_errors);",
    ]);
    // The run lock is the key begin_migration_run takes; the ref lock the key of link_person_ref.
    expect(definition(all, 'public.begin_migration_run')).toContain("perform pg_advisory_xact_lock(hashtextextended(v_org::text||':migration-run', 0));");
    expect(definition(all, 'public.link_person_ref')).toContain("perform pg_advisory_xact_lock(hashtextextended('person-ref:'||v_org::text||':'||p_ref, 0));");
    // The sentinel catches only itself; the receipt insert re-raises a fixed text. Inside a row, the transient errors
    // (40001, 40P01, 55P03 and class 53, by its category name) are re-raised before "others" turns an error into a row
    // error, and the sentinel's handler does not catch them, so the whole call fails (review S1).
    expect([...apply.matchAll(/exception when /g)].map(match => apply.slice(match.index).split('\n')[0])).toEqual([
      'exception when serialization_failure or deadlock_detected or lock_not_available or insufficient_resources then',
      'exception when integrity_constraint_violation then', "exception when sqlstate 'HB001' then"]);
    expect(apply.split(TRANSIENT)).toHaveLength(2);
    expect([...apply.matchAll(/\bwhen others\b/g)]).toHaveLength(1);
    expect(apply).toContain('  exception when integrity_constraint_violation then\n   raise exception '
      + `${r('Invalid history batch', '22023')};\n  end;`);
  });

  it('pins the whole-call shape of p_rows: 1-50 objects, row k at index k-1, ordered and unique meetings in "C"', () => {
    const rows = fn('history_private.valid_batch_rows');
    expect(rows).toContain("case when pg_catalog.jsonb_typeof(p_rows)='array' and pg_catalog.jsonb_array_length(p_rows) between 1 and 50 then");
    expect(rows).toContain("    where pg_catalog.jsonb_typeof(x.value) is distinct from 'object' or pg_catalog.jsonb_typeof(x.value->'row') is distinct from 'number'\n"
      + "     or (x.value->>'row') is distinct from x.n::pg_catalog.text)");
    expect(rows).toContain('    where o.prev_starts is not null and (o.prev_starts collate pg_catalog."C" < o.starts collate pg_catalog."C"\n'
      + '     or (o.prev_starts collate pg_catalog."C" = o.starts collate pg_catalog."C" and o.prev_key collate pg_catalog."C" < o.skey collate pg_catalog."C")) is not true)');
    expect(rows).toContain('   and (select pg_catalog.count(k.skey)=pg_catalog.count(distinct k.skey collate pg_catalog."C")');
    expect(rows).toContain('  else false end');
  });

  it('reads exactly the 6.1 wire keys, the same keys GPT\'s frozen H1 vectors carry', () => {
    expect(vectors.version).toBe(1);
    const found = Object.fromEntries([...row.matchAll(/history_private\.exact_keys\(([a-z_.]+), array\[([^\]]*)\]\)/g)]
      .map(match => [match[1], match[2].replace(/\s+/g, '').split(',').map(key => key.replace(/'/g, '')).sort()]));
    const names: Record<string, string> = { p_row: 'row', v_class: 'class', v_meeting: 'meeting', v_person: 'person', v_report: 'report',
      'v_mark.value': 'attendance' };
    expect(Object.keys(found).sort()).toEqual(Object.keys(names).sort());
    for (const [variable, kind] of Object.entries(names)) {
      const expected = kind === 'row' ? [...vectors.wire_keys.row, 'row'].sort() : vectors.wire_keys[kind];
      expect(found[variable], kind).toEqual(expected);
    }
    // The vectors' own objects carry those keys, and their values pass apply's forms (the SQL patterns run here as JS).
    for (const wire of [vectors.wire, vectors.aliased_wire]) {
      const w = wire as { class: Record<string, string | null>; meeting: Record<string, string | null>; people: Record<string, unknown>[];
        reports: (Record<string, unknown> & { attendance: Record<string, unknown>[] })[] };
      expect(Object.keys(w.class).sort()).toEqual(vectors.wire_keys.class);
      expect(Object.keys(w.meeting).sort()).toEqual(vectors.wire_keys.meeting);
      for (const person of w.people) expect(Object.keys(person).sort()).toEqual(vectors.wire_keys.person);
      for (const report of w.reports) {
        expect(Object.keys(report).sort()).toEqual(vectors.wire_keys.report);
        for (const mark of report.attendance) expect(Object.keys(mark).sort()).toEqual(vectors.wire_keys.attendance);
      }
      const pattern = (source: string, at: string) => new RegExp(source.match(new RegExp(`${at.replace(/[()[\]|.*+?^$\\]/g, '\\$&')} ~ '([^']*)'`))![1]);
      expect(w.class.source_key).toMatch(pattern(row, "history_private.wire_text(v_class->'source_key')"));
      expect(w.meeting.source_key).toMatch(pattern(row, "history_private.wire_text(v_meeting->'source_key')"));
      expect(w.meeting.starts_at).toMatch(pattern(fn('history_private.wire_minute'), 'history_private.wire_text(p_value)'));
      expect(w.meeting.ends_at).toMatch(pattern(fn('history_private.wire_minute'), 'history_private.wire_text(p_value)'));
      for (const report of w.reports) {
        expect(report.source_key).toMatch(pattern(row, "history_private.wire_text(v_report->'source_key')"));
        expect(report.submitted_at).toMatch(pattern(fn('history_private.wire_second'), 'history_private.wire_text(p_value)'));
        expect(report.decision_sha256).toMatch(pattern(row, "history_private.wire_text(v_report->'decision_sha256')"));
        expect(w.people.map(person => person.ref)).toContain(report.author);
      }
      for (const person of w.people) expect(person.ref).toMatch(/^hst:[0-9a-f]{16}$/);
    }
  });

  it('reads a link exactly as the shared fixture defines it: its six patterns, its preparation, no flag', () => {
    expect(links.version).toBe(1);
    expect(links.prepare.steps).toEqual(['ascii_lowercase']);
    expect(links.dialect.postgresql_flags).toBe('');
    const has = fn('history_private.has_link');
    expect([...has.matchAll(/v\.t ~ '([^']*)'/g)].map(match => match[1])).toEqual(links.patterns.map(pattern => pattern.regex));
    expect(has).not.toMatch(/~\*|\(\?[a-z]|\bilike\b|\blower\(/);
    expect(links.prepare.postgresql).toBe("translate(text, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz')");
    expect(has).toContain(" from (select pg_catalog.translate(p_text, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz') as t) v\n$$;");
    expect([...has.matchAll(/\n  or v\.t ~ /g)]).toHaveLength(5);
    // Every class note, pupil comment and lesson token goes through it.
    expect(row).toContain("        and not history_private.has_link(history_private.wire_text(v_report->'class_note'))))");
    expect(row).toContain("         and not history_private.has_link(history_private.wire_text(v_mark.value->'comment'))))");
    expect(row).toContain('      and not exists(select 1 from pg_catalog.unnest(v_lessons) l(token) where history_private.has_link(l.token))) is not true then');
  });

  it('repeats every H0a CHECK it relies on before inserting (names, notes, codes, branches, lessons)', () => {
    const store = strip(read('20261005150000_history_store.sql'));
    const people = store.match(/ display_name text check \(([\s\S]*?)\),\n created_at/)![1];
    expect(fn('history_private.valid_name')).toContain(people.replace(/display_name/g, 'p_name')
      .replace('char_length(p_name)', 'pg_catalog.char_length(p_name)'));
    const notes = store.match(/ body text not null check \(([\s\S]*?)\),\n unique \(org_id, id\)/)![1];
    expect(fn('history_private.valid_note')).toContain(notes.replace(/\bbody\b/g, 'p_body').replace('char_length(p_body)', 'pg_catalog.char_length(p_body)'));
    expect(store).toContain(" code text check (code=btrim(code) and code=lower(code) and length(code) between 1 and 60 and code !~ '[[:cntrl:]]'),");
    expect(fn('history_private.valid_code')).toContain(" select p_code is not null and p_code=pg_catalog.btrim(p_code) and p_code=pg_catalog.lower(p_code) and pg_catalog.length(p_code) between 1 and 60\n"
      + "  and p_code !~ '[[:cntrl:]]' and p_code is nfc normalized");
    expect(store).toContain(' branch text check (branch=btrim(branch) and length(branch) between 1 and 60),');
    expect(fn('history_private.valid_branch')).toContain(' select p_branch is not null and p_branch=pg_catalog.btrim(p_branch) and pg_catalog.length(p_branch) between 1 and 60\n'
      + '  and p_branch is nfc normalized');
    // The other columns are checked where the row is read: times, lengths, kinds, keys, totals and statuses.
    for (const step of [
      "history_private.wire_text(v_class->'source_key') ~ '^hc:[0-9a-f]{16}$'",
      "     and v_ends>v_starts and v_ends-v_starts<='8 hours'::pg_catalog.interval and history_private.wire_uuid_or_null(v_meeting->'room_id')",
      "      or history_private.wire_text(v_meeting->'kind') in ('private','group','weekly','intensive','intro','makeup','catchup'))) is not true then",
      "       and history_private.wire_text(v_mark.value->'status') in ('present','absent','unknown')",
      "      and history_private.wire_total(v_report->'reported_present') and history_private.wire_total(v_report->'reported_total')",
      "  if (history_private.valid_lessons(v_lessons)",
    ]) expect(row).toContain(step);
    expect(fn('history_private.wire_total')).toContain("  when pg_catalog.jsonb_typeof(p_value)='number' and (p_value#>>'{}') ~ '^(0|[1-9][0-9]{0,2})$' then (p_value#>>'{}')::pg_catalog.int4<=200");
    expect(fn('history_private.wire_minute')).toContain("'^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:00\\+07:00$'");
    expect(fn('history_private.wire_second')).toContain("'^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\\+07:00$'");
    expect(fn('history_private.bangkok_instant')).toContain(" if (pg_catalog.to_char(pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, v_at), 'YYYY-MM-DD\"T\"HH24:MI:SS')||'+07:00'\n"
      + '     = p_text collate pg_catalog."C") is not true then');
    expect(fn('history_private.wire_date')).toContain(" if (pg_catalog.to_char(v_day, 'YYYY-MM-DD') = v_text collate pg_catalog.\"C\") is not true then return null; end if;");
    expect(fn('history_private.wire_uuid_or_null')).toContain("'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'");
    expect(fn('history_private.valid_aliases')).toContain("   where (history_private.wire_text(x.value) ~ '^hst:[0-9a-f]{16}$') is not true\n"
      + '    or (x.prev is not null and (x.prev collate pg_catalog."C" < (x.value#>>\'{}\') collate pg_catalog."C") is not true))');
    expect(fn('history_private.valid_aliases')).toContain("pg_catalog.jsonb_array_length(p_aliases)<=20");
  });

  it('applies a row in the 6.1 work order: shape, window, cutover, class, meeting, people, reports', () => {
    ordered(row, [
      "history_private.exact_keys(p_row, array['row','class','meeting','people','reports'])",
      "pg_catalog.jsonb_array_length(p_row->'people') between 1 and 100 and pg_catalog.jsonb_array_length(p_row->'reports') between 1 and 20",
      " v_class_id := history_private.wire_text(v_class->'class_id')::pg_catalog.uuid;",
      " v_room := history_private.wire_text(v_meeting->'room_id')::pg_catalog.uuid;",
      ' if v_class_id is null and (v_day>=v_starts_on and (v_ends_on is null or v_day<=v_ends_on)) is not true then',
      "  if v_prev is not null and (v_prev collate pg_catalog.\"C\" < v_key collate pg_catalog.\"C\") is not true then",
      "  if v_prev is not null and (v_prev collate pg_catalog.\"C\" < (v_report->>'source_key') collate pg_catalog.\"C\") is not true then",
      "pg_catalog.jsonb_array_length(v_report->'lessons')<=20 and pg_catalog.jsonb_array_length(v_report->'attendance')<=60",
      "       and (v_prev_mark is null or v_prev_mark collate pg_catalog.\"C\" < (v_mark.value->>'person') collate pg_catalog.\"C\")) is not true then",
      " if exists(select 1 from pg_catalog.unnest(v_keys) k(key) where k.key collate pg_catalog.\"C\" <> all(v_authors)\n    and k.key collate pg_catalog.\"C\" <> all(v_attendees)) then",
      ` if (v_starts>=p_from and v_starts<p_to) is not true then\n  raise exception ${r('Meeting outside window', '22023')}; end if;`,
      ` if (v_starts<p_cutover) is not true then\n  raise exception ${r('Meeting is live', '55000')}; end if;`,
      " select * into v_hc from history_private.classes h where h.org_id=p_org and h.source_key=history_private.wire_text(v_class->'source_key');",
      '  if (v_hc.class_id is not distinct from v_class_id and v_hc.code is not distinct from v_code and v_hc.branch is not distinct from v_branch\n'
        + '      and v_hc.course_id is not distinct from v_course and v_hc.starts_on is not distinct from v_starts_on\n'
        + `      and v_hc.ends_on is not distinct from v_ends_on) is not true then\n   raise exception ${r('Class changed', '22023')}; end if;`,
      " select * into v_hm from history_private.meetings m where m.org_id=p_org and m.source_key=history_private.wire_text(v_meeting->'source_key');",
      '  if (v_hm.history_class_id=v_hc.id and v_hm.starts_at=v_starts and v_hm.ends_at=v_ends and v_hm.room_id is not distinct from v_room\n'
        + "      and v_hm.kind is not distinct from history_private.wire_text(v_meeting->'kind')) is not true then\n"
        + `   raise exception ${r('Meeting changed', '22023')}; end if;`,
      '    join import_private.erased_refs e on e.org_id=p_org and e.source_ref=t.ref) then',
      " select * into v_hr from history_private.reports r where r.org_id=p_org and r.source_key=v_report->>'source_key';",
      ' return c;',
    ]);
    // The counts, in the receipt's order (6.1 Result), each from exactly one place.
    const increments = [...row.matchAll(/c\[(\d+)\] := c\[\1\]\+1;/g)].map(match => Number(match[1]));
    expect(increments).toEqual([2, 1, 4, 3, 5, 7, 7, 8, 9, 7, 6, 11, 10, 15, 12, 13, 14, 16]);
    expect(row).toContain(' c pg_catalog.int4[] := pg_catalog.array_fill(0, array[16]);');
    expect(apply).toContain("   'classes', pg_catalog.jsonb_build_object('created', v_sum[1], 'existing', v_sum[2]),\n"
      + "   'meetings', pg_catalog.jsonb_build_object('created', v_sum[3], 'existing', v_sum[4]),\n"
      + "   'people', pg_catalog.jsonb_build_object('created', v_sum[5], 'linked', v_sum[6], 'existing', v_sum[7]),\n"
      + "   'aliases', pg_catalog.jsonb_build_object('created', v_sum[8], 'existing', v_sum[9]),\n"
      + "   'reports', pg_catalog.jsonb_build_object('created', v_sum[10], 'existing', v_sum[11]),\n"
      + "   'attendance', pg_catalog.jsonb_build_object('present', v_sum[12], 'absent', v_sum[13], 'unknown', v_sum[14]),\n"
      + "   'notes', pg_catalog.jsonb_build_object('class', v_sum[15], 'comment', v_sum[16]));");
    expect(apply).toContain('    for v_i in 1..16 loop v_sum[v_i] := v_sum[v_i]+v_delta[v_i]; end loop;');
  });

  it('resolves people by 2.4 and 6.1 known keys: tombstones first, the four forms, aliases, eligibility', () => {
    ordered(row, [
      "    cross join lateral (select history_private.wire_text(x.value->'ref') as ref\n"
        + "     union all select a.value#>>'{}' from pg_catalog.jsonb_array_elements(x.value->'aliases') a\n"
        + '     union all select pr.source_ref from public.person_refs pr\n'
        + "      where pr.org_id=p_org and pr.person_id=history_private.wire_text(x.value->'profile_id')::pg_catalog.uuid) t",
      "     if exists(select 1 from history_private.aliases a where a.org_id=p_org and a.source_ref=v_ref) then\n"
        + `      raise exception ${r('Person changed', '22023')}; end if;`,
      '    elsif (v_hp.profile_id is null and v_hp.display_name = history_private.wire_text(v_person->\'display_name\') collate pg_catalog."C") is not true then',
      // Review F6: in the history-linked form an alias in ref is 'Person changed', as in the former form; 'Person
      // unknown' only for a ref that is neither a primary ref nor an alias.
      '    if v_hp.id is null then\n'
        + "     if exists(select 1 from history_private.aliases a where a.org_id=p_org and a.source_ref=v_ref) then\n"
        + `      raise exception ${r('Person changed', '22023')}; end if;\n`
        + `     raise exception ${r('Person unknown', '22023')};\n    end if;\n`
        + `    if v_hp.profile_id is distinct from v_profile then raise exception ${r('Person changed', '22023')}; end if;`,
      '    perform history_private.check_profile(p_org, v_profile, v_key collate pg_catalog."C" = any(v_authors), v_key collate pg_catalog."C" = any(v_attendees));',
      '    if exists(select 1 from history_private.people p where p.org_id=p_org and p.source_ref=v_alias) then',
      '    elsif v_found<>v_hp.id then',
      '   if (select pg_catalog.count(*) from history_private.aliases a where a.org_id=p_org and a.person_id=v_hp.id)>20 then',
      `    if v_found is null then raise exception ${r('Person unknown', '22023')}; end if;\n`
        + `    if v_found<>v_profile then raise exception ${r('Person changed', '22023')}; end if;`,
      '   perform history_private.check_profile(p_org, v_profile, v_key collate pg_catalog."C" = any(v_authors), v_key collate pg_catalog."C" = any(v_attendees));',
      `    if (v_hp.source_ref ~ '^hst:') is true then raise exception ${r('Person changed', '22023')}; end if;`,
      "    if v_ref is not null and exists(select 1 from history_private.people p where p.org_id=p_org and p.source_ref=v_ref) then",
      '  v_ids := v_ids||pg_catalog.jsonb_build_object(v_key, v_hp.id);',
    ]);
    // The forms: former and history-linked carry an hst: ref; linked by ref or choice a profile, no name and no alias.
    expect(row).toContain("   if (case when v_profile is null then history_private.valid_name(history_private.wire_text(v_person->'display_name'))\n"
      + "       else pg_catalog.jsonb_typeof(v_person->'display_name')='null' end) is not true then");
    expect(row).toContain("  elsif (v_profile is not null and pg_catalog.jsonb_typeof(v_person->'display_name')='null' and v_person->'aliases'='[]'::pg_catalog.jsonb\n"
      + "      and (pg_catalog.jsonb_typeof(v_person->'ref')='null' or v_ref ~ '^(reg|app):[0-9a-f]{16}$')) is true then");
    expect(row).toContain("   v_key := 'pid:'||v_profile::pg_catalog.text;");
    const profile = fn('history_private.check_profile');
    ordered(profile, [
      ' if not exists(select 1 from public.profiles p where p.id=p_profile and p.org_id=p_org) then',
      " if exists(select 1 from public.audit_log a where a.org_id=p_org and a.action collate pg_catalog.\"C\"='person.purged'\n"
        + "    and a.entity collate pg_catalog.\"C\"='profiles' and a.entity_id collate pg_catalog.\"C\"=p_profile::pg_catalog.text) then",
      ' if (p_attendee is not false and not exists(select 1 from public.student_profiles s where s.user_id=p_profile and s.org_id=p_org))\n'
        + "    or (p_author is not false and not exists(select 1 from public.user_roles r where r.user_id=p_profile and r.org_id=p_org and r.role='teacher')) then",
    ]);
  });

  it('compares a known report column by column and writes a new one never erased, with its notes and attendance', () => {
    expect(row).toContain("   if (v_hr.decision_sha256 = (v_report->>'decision_sha256') collate pg_catalog.\"C\" and v_hr.meeting_id=v_hm.id\n"
      + '       and v_hr.author_person_id is not distinct from v_author and not v_hr.author_erased\n'
      + '       and v_hr.submitted_at is not distinct from v_submitted and v_hr.lessons is not distinct from v_lessons\n'
      + "       and v_hr.reported_present is not distinct from (v_report->>'reported_present')::pg_catalog.int4\n"
      + "       and v_hr.reported_total is not distinct from (v_report->>'reported_total')::pg_catalog.int4) is not true then\n"
      + `    raise exception ${r('Decision changed', '22023')}; end if;`);
    expect(row).toContain('   if exists(select 1 from history_private.reports r where r.org_id=p_org and r.meeting_id=v_hm.id and r.author_person_id=v_author) then');
    expect(row).toContain("   values (p_org, p_run, v_report->>'source_key', v_hm.id, v_author, false, v_submitted, v_lessons,");
    // Writes only history_private, and never an update or delete; only apply writes the receipt and an audit row.
    const writes = (source: string) => [...source.matchAll(/\b(insert into|update|delete from)\s+([a-z_]+\.[a-z_]+)/g)].map(match => `${match[1]} ${match[2]}`);
    expect(writes(row)).toEqual(['insert into history_private.classes', 'insert into history_private.meetings', 'insert into history_private.people',
      'insert into history_private.aliases', 'insert into history_private.people', 'insert into history_private.reports',
      'insert into history_private.notes', 'insert into history_private.attendance', 'insert into history_private.notes']);
    expect(writes(apply)).toEqual(['insert into history_private.batches', 'insert into public.audit_log']);
    expect(writes(begin)).toEqual(['insert into import_private.migration_runs', 'insert into public.audit_log']);
    expect(writes(verify)).toEqual([]);
    for (const helper of HELPERS.filter(name => !name.includes('apply_row'))) {
      expect(writes(fn(helper.split('(')[0])), helper).toEqual([]);
    }
    expect(migration).not.toMatch(/\b(?:update|delete from|truncate)\s+(?:only\s+)?history_private\./);
  });

  it('begins a history run per section 6: window, versions, one open run, the cutover and an applied load run', () => {
    ordered(begin, [
      " if (p_plan_sha256 ~ '^[0-9a-f]{64}$' and p_key_fingerprint ~ '^[0-9a-f]{16}$'",
      "        and history_private.wire_text(f.value->'role') ~ '^[a-z]{1,20}$'",
      "     and pg_catalog.isfinite(p_from) and pg_catalog.isfinite(p_to) and p_from<=p_to and pg_catalog.isfinite(p_as_of)\n"
        + "     and p_parser ~ '^[A-Za-z0-9._-]{1,40}$' and p_mapping ~ '^[A-Za-z0-9._-]{1,40}$') is not true then",
      " perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_org::pg_catalog.text||':migration-run', 0));",
      " if exists(select 1 from import_private.migration_runs m where m.org_id=v_org and m.status<>'undone' and m.ref_key_fingerprint<>p_key_fingerprint) then",
      "  if (v_open.kind='history' and v_open.plan_sha256=p_plan_sha256 collate pg_catalog.\"C\" and v_open.history_from=p_from\n"
        + "      and v_open.history_to=p_to and v_open.parser_version=p_parser collate pg_catalog.\"C\"\n"
        + "      and v_open.mapping_version=p_mapping collate pg_catalog.\"C\") is true then\n   return v_open.id; end if;",
      ` raise exception ${r('Run open', '55000')}; end if;`.slice(1),
      " perform 1 from import_private.migration_runs m where m.org_id=v_org and m.kind='load' and m.status in ('applied','failed') order by m.id for share;",
      " if not exists(select 1 from import_private.migration_runs m where m.org_id=v_org and m.kind='load' and m.parent_run_id is null\n    and m.status='applied') then",
      " if (pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, (p_to+1)::pg_catalog.timestamp)<=v_settings.cutover_at) is not true then",
      "  values (v_org, auth.uid(), p_plan_sha256, p_key_fingerprint, p_files, null, 'history', 'history',\n   p_from, p_to, p_as_of, p_parser, p_mapping)",
      ` exception when integrity_constraint_violation then\n  raise exception ${r('Invalid run', '22023')};\n end;`,
      "  pg_catalog.jsonb_build_object('history_from', p_from, 'history_to', p_to, 'files', pg_catalog.jsonb_array_length(p_files)));",
    ]);
  });

  it('verifies with counts only: the run\'s rows, batches, switch, cutover and the safety totals of section 6', () => {
    expect([...verify.matchAll(/'([a-z_]+)', \(select pg_catalog\.count\(\*\) from public\.([a-z_]+) x where x\.org_id=v_org/g)]
      .map(match => match[1])).toEqual(['sessions', 'teaching_logs', 'teaching_logs_imported', 'teaching_logs_payable', 'attendance', 'payouts',
      'pay_periods_locked', 'class_members', 'user_roles', 'student_profiles_with_username', 'guardian_links', 'parent_invites', 'nologin_profiles',
      'xp_ledger', 'lesson_progress']);
    for (const step of ["x.org_id=v_org and x.status='imported'),", 'x.org_id=v_org and x.payable),', 'x.org_id=v_org and x.locked_at is not null),',
      'x.org_id=v_org and x.username is not null),', "x.org_id=v_org and x.status='roster_only'),",
      "'auth_users', (select pg_catalog.count(*) from auth.users u where exists(select 1 from public.profiles p where p.id=u.id and p.org_id=v_org))",
      "'batches', (select pg_catalog.jsonb_build_object('count', pg_catalog.count(*), 'last', pg_catalog.max(b.batch_no))",
      "'history_enabled', coalesce(v_settings.history_enabled, false),", "'cutover_at', v_settings.cutover_at,",
      "and p.profile_id is null),", "and p.profile_id is not null)),"]) expect(verify).toContain(step);
    expect(verify).not.toMatch(/\b(?:display_name|source_ref|body|code|lessons)\b/);
  });

  it('teaches every Phase 1 run function the kind: one opener refuses a history run, close accepts both', () => {
    const latest = (name: string) => definition(all, name);
    for (const name of ['import_rooms', 'import_link_teachers', 'import_classes', 'import_class_sessions']) {
      expect(latest(`public.${name}`), name).toContain('import_private.open_run(v_org, p_run)');
    }
    expect(latest('public.record_migration_run_items')).toContain('import_private.open_run(v_org, p_run)');
    for (const name of ['import_operational_courses', 'import_class_metadata']) {
      expect(latest(`public.${name}`), name).toContain('import_private.open_run_or_topup(v_org, p_run)');
    }
    expect(latest('import_private.open_run')).toContain('select * into r from import_private.open_run_or_topup(p_org, p_run);');
    expect(latest('import_private.open_run_or_topup')).toBe(fn('import_private.open_run_or_topup'));
    // The people preflight's text (20261009130000 on its branch) is the same 55000 'History run'.
    expect(raises(fn('import_private.open_run_or_topup'))).toEqual([r('Run unavailable', '42501'), r('History run', '55000'),
      r('Parent run unavailable', '55000')]);
    expect(fn('public.close_migration_run')).not.toContain('open_run_or_topup');
  });

  it('changes each redefined function by exactly the documented lines, keeping the rest of its latest body', () => {
    const prior = (name: string) => definition(before, name);
    const kind = (variable: string) => ` if ${variable}.kind<>'load' then raise exception ${r('History run', '55000')}; end if;`;
    const unavailable = ` if r.id is null then raise exception ${r('Run unavailable', '42501')}; end if;`;
    expect(fn('import_private.open_run_or_topup')).toBe(edit(prior('import_private.open_run_or_topup'), [
      ['create function', 'create or replace function'],
      [` raise exception ${r('Run unavailable', '42501')}; end if;`, ` raise exception ${r('Run unavailable', '42501')}; end if;\n${kind('r')}`]]));
    expect(fn('import_private.open_run_any_kind')).toBe(edit(prior('import_private.open_run_or_topup'), [
      ['import_private.open_run_or_topup(', 'import_private.open_run_any_kind(']]));
    expect(fn('public.begin_migration_run')).toBe(edit(prior('public.begin_migration_run'), [
      ['create function', 'create or replace function'],
      ["plan_sha256=p_plan_sha256 and status='open';", "plan_sha256=p_plan_sha256 and status='open' and parent_run_id is null and kind='load';"]]));
    expect(fn('public.begin_migration_topup')).toBe(edit(prior('public.begin_migration_topup'), [
      ['create function', 'create or replace function'],
      [` if v_parent.id is null then raise exception ${r('Run unavailable', '42501')}; end if;`,
        ` if v_parent.id is null then raise exception ${r('Run unavailable', '42501')}; end if;\n${kind('v_parent')}`]]));
    // Review S3: the kind (never updated) is read without a lock and aal2 checked before the run is locked or its status
    // read. Review F5: a history run closes 'applied' only with a receipt, read under the run lock.
    expect(fn('public.close_migration_run')).toBe(edit(prior('public.close_migration_run'), [
      ['declare v_org uuid := import_private.require_admin();',
        'declare v_org uuid := import_private.require_admin(); r import_private.migration_runs; v_kind pg_catalog.text;'],
      [' perform import_private.open_run_or_topup(v_org, p_run);',
        ' select m.kind into v_kind from import_private.migration_runs m where m.id=p_run and m.org_id=v_org;\n'
        + ` if v_kind='history' and (auth.jwt()->>'aal') collate pg_catalog."C" is distinct from 'aal2' then\n  raise exception ${r('Import unavailable', '42501')}; end if;\n`
        + ' select * into r from import_private.open_run_any_kind(v_org, p_run);\n'
        + " if p_status='applied' and r.kind='history' and not exists(select 1 from history_private.batches b where b.org_id=v_org and b.run_id=p_run) then\n"
        + `  raise exception ${r('History run empty', '55000')}; end if;`],
      [" if p_status='applied' and exists(", " if p_status='applied' and r.kind='load' and exists("]]));
    expect(raises(fn('public.close_migration_run'))).toEqual([r('Invalid run', '22023'), r('Import unavailable', '42501'),
      r('History run empty', '55000'), r('Mapping pending', '55000')]);
    // The new text is not any other refusal of the migrations, and 'History run' stays the people preflight's text.
    expect([...all.matchAll(/'History run empty'/g)]).toHaveLength(1);
    expect(fn('public.migration_verify')).toBe(edit(prior('public.migration_verify'), [
      ['create function', 'create or replace function'], [unavailable, `${unavailable}\n${kind('r')}`]]));
    expect(fn('public.undo_migration_run')).toBe(edit(prior('public.undo_migration_run'), [
      [unavailable, `${unavailable}\n${kind('r')}\n`
        + " if exists(select 1 from import_private.migration_runs h where h.org_id=v_org and h.kind='history' and h.status<>'undone') then\n"
        + `  raise exception ${r('Run has history', '55000')}; end if;`],
      ['m.created_at>=v_step.created_at) then', "m.created_at>=v_step.created_at-'5 minutes'::pg_catalog.interval) then"]]));
    expect(fn('public.set_ops_settings')).toBe(edit(prior('public.set_ops_settings'), [
      ['create function', 'create or replace function'],
      [` if p_pay_locks_enabled is null then raise exception ${r('Invalid settings', '22023')}; end if;`,
        ` if p_pay_locks_enabled is null then raise exception ${r('Invalid settings', '22023')}; end if;\n`
        + ' perform 1 from public.ops_settings o where o.org_id=v_org for update;\n'
        + ' if exists(select 1 from history_private.meetings m join import_private.migration_runs h on h.id=m.run_id and h.org_id=m.org_id\n'
        + "    where m.org_id=v_org and h.kind='history' and h.status<>'undone' and (p_cutover_at is null or m.starts_at>=p_cutover_at)) then\n"
        + `  raise exception ${r('Cutover has history', '55000')}; end if;`]]));
    expect(fn('public.set_ops_settings')).not.toContain('history_enabled');
    const whitespaceEnd = `${u('3000')}${u('feff')}]$')`;
    const content = [u('0009'), '-', u('000d'), u('0020'), u('00a0'), u('1680'), u('2000'), '-', u('200d'), u('2028'), u('2029'), u('202f'),
      u('205f'), u('2060'), u('3000'), u('feff')].join('');
    expect(fn('history_private.valid_lessons')).toBe(edit(prior('history_private.valid_lessons'), [
      ['create function', 'create or replace function'],
      ['set search_path=pg_catalog as $$', 'set search_path=pg_catalog set standard_conforming_strings=on as $$'],
      [whitespaceEnd, `${whitespaceEnd.slice(0, -1)}\n    or t.token !~ '[^${content}]')`]]));
    // The note body's content class is the same one (a lesson token now needs content as a note does).
    expect(fn('history_private.valid_note')).toContain(`p_body ~ '[^${content}]'`);
    // Each of these was the latest definition before this file (no later migration on this branch replaced them).
    for (const [name, file] of [['import_private.open_run_or_topup', '20261005120000_import_run_metadata.sql'],
      ['public.begin_migration_run', '20260930030000_migration_runs.sql'], ['public.begin_migration_topup', '20261005120000_import_run_metadata.sql'],
      ['public.close_migration_run', '20261005120000_import_run_metadata.sql'], ['public.migration_verify', '20260930030000_migration_runs.sql'],
      ['public.undo_migration_run', '20261005120000_import_run_metadata.sql'], ['public.set_ops_settings', '20260930020000_ops_settings_switches.sql'],
      ['history_private.valid_lessons', '20261005150000_history_store.sql']]) {
      expect(prior(name), name).toBe(definition(code(read(file)), name));
    }
  });

  it('closes Relief\'s 04:54 P3s: the run_window shape, the receipt values, the kept_dependent margin, zero-width tokens', () => {
    const store = code(read('20261005150000_history_store.sql'));
    const old = store.match(/ add constraint migration_run_kind_columns check \(\n[\s\S]*?\)\);/)![0];
    expect(migration).toContain(`alter table import_private.migration_runs drop constraint migration_run_kind_columns,\n${old
      .replace('mapping_version is not null));', "mapping_version is not null\n   and run_window='history'));")}`);
    expect(migration).toContain('alter table import_private.migration_run_steps add constraint migration_run_steps_result_values\n'
      + ' check (import_private.valid_step_result(result));');
    const result = fn('import_private.valid_step_result');
    for (const step of [
      "    when e.key in ('course_before','course_after','room_before','room_after') then pg_catalog.jsonb_typeof(e.value)='null'\n"
        + "     or (pg_catalog.jsonb_typeof(e.value)='string' and (e.value#>>'{}') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')",
      "    when e.key in ('revision_before','revision_after') then pg_catalog.jsonb_typeof(e.value)='number'\n     and (e.value#>>'{}') ~ '^(0|[1-9][0-9]{0,18})$'",
      "    when e.key in ('round_before','round_after') then pg_catalog.jsonb_typeof(e.value)='null'\n"
        + "     or (pg_catalog.jsonb_typeof(e.value)='number' and (e.value#>>'{}') ~ '^[1-9][0-9]{0,3}$')",
      "    when e.key in ('colour_before','colour_after') then pg_catalog.jsonb_typeof(e.value)='null'\n"
        + "     or (pg_catalog.jsonb_typeof(e.value)='string' and (e.value#>>'{}') ~ '^#[0-9a-f]{6}$')",
      '    else false end) is not true)\n  else false end',
    ]) expect(result).toContain(step);
    // The ten receipt keys of 20261005120000 are exactly the keys the value check knows.
    const keys = [...result.matchAll(/'([a-z]+_(?:before|after))'/g)].map(match => match[1]).sort();
    expect(keys).toEqual(['colour_after', 'colour_before', 'course_after', 'course_before', 'revision_after', 'revision_before', 'room_after',
      'room_before', 'round_after', 'round_before']);
    expect(read(NAME).split('\n\n')[0]).toContain('-- 5. kept_dependent (Relief P3 3): undo keeps a receipt\'s value when a meeting of the class was inserted from five');
  });

  it('keeps the cutover and the switch out of every admin path', () => {
    // No migration assigns history_enabled; set_ops_settings names its columns.
    expect(all).not.toMatch(/\bset\b[^;]*\bhistory_enabled\s*=|insert into public\.ops_settings\s*\([^)]*history_enabled/);
    expect(migration).not.toMatch(/\bupdate public\.ops_settings\b/);
    // Begin and apply read the cutover under the settings lock and compare as instants; NULL never passes.
    expect(row).not.toMatch(/v_starts>=p_cutover|p_cutover is null/);
  });

  it('pins the helper bodies the frozen vectors rely on: exact keys, wire text, order windows, time handlers (review F2)', () => {
    expect(fn('history_private.exact_keys')).toBe('create function history_private.exact_keys(p_object jsonb, p_keys text[]) returns boolean\n'
      + 'language sql immutable set search_path=pg_catalog as $$\n'
      + " select case when pg_catalog.jsonb_typeof(p_object)='object'\n"
      + "  then p_object ?& p_keys and p_object-p_keys='{}'::pg_catalog.jsonb else false end\n$$;");
    expect(fn('history_private.wire_text')).toBe('create function history_private.wire_text(p_value jsonb) returns text\n'
      + 'language sql immutable set search_path=pg_catalog as $$\n'
      + " select case when pg_catalog.jsonb_typeof(p_value)='string' then p_value#>>'{}' end\n$$;");
    expect(fn('history_private.valid_batch_rows')).toBe('create function history_private.valid_batch_rows(p_rows jsonb) returns boolean\n'
      + 'language sql immutable set search_path=pg_catalog as $$\n'
      + " select case when pg_catalog.jsonb_typeof(p_rows)='array' and pg_catalog.jsonb_array_length(p_rows) between 1 and 50 then\n"
      + '   not exists(select 1 from pg_catalog.jsonb_array_elements(p_rows) with ordinality x(value, n)\n'
      + "    where pg_catalog.jsonb_typeof(x.value) is distinct from 'object' or pg_catalog.jsonb_typeof(x.value->'row') is distinct from 'number'\n"
      + "     or (x.value->>'row') is distinct from x.n::pg_catalog.text)\n"
      + '   and not exists(select 1 from (select m.starts, m.skey, pg_catalog.lag(m.starts) over (order by m.n) as prev_starts,\n'
      + '      pg_catalog.lag(m.skey) over (order by m.n) as prev_key\n'
      + "     from (select x.n, history_private.wire_text(x.value->'meeting'->'starts_at') as starts,\n"
      + "       history_private.wire_text(x.value->'meeting'->'source_key') as skey\n"
      + '      from pg_catalog.jsonb_array_elements(p_rows) with ordinality x(value, n)) m\n'
      + '     where m.starts is not null and m.skey is not null) o\n'
      + '    where o.prev_starts is not null and (o.prev_starts collate pg_catalog."C" < o.starts collate pg_catalog."C"\n'
      + '     or (o.prev_starts collate pg_catalog."C" = o.starts collate pg_catalog."C" and o.prev_key collate pg_catalog."C" < o.skey collate pg_catalog."C")) is not true)\n'
      + '   and (select pg_catalog.count(k.skey)=pg_catalog.count(distinct k.skey collate pg_catalog."C")\n'
      + "     from (select history_private.wire_text(x.value->'meeting'->'source_key') as skey from pg_catalog.jsonb_array_elements(p_rows) x) k)\n"
      + '  else false end\n$$;');
    expect(fn('history_private.valid_aliases')).toContain("pg_catalog.lag(a.value#>>'{}') over (order by a.n) as prev\n"
      + '    from pg_catalog.jsonb_array_elements(p_aliases) with ordinality a(value, n)) x');
    // The lists inside a row are read in array order too.
    expect([...row.matchAll(/ with ordinality x\(value, n\) order by x\.n loop/g)]).toHaveLength(6);
    expect([...row.matchAll(/ with ordinality a\(value, n\) order by a\.n loop/g)]).toHaveLength(1);
    expect([...row.matchAll(/pg_catalog\.array_agg\(t\.value#>>'\{\}' order by t\.n\)[^\n]*\n {3}from pg_catalog\.jsonb_array_elements\(v_report->'lessons'\) with ordinality t\(value, n\);/g)]).toHaveLength(2);    expect(fn('history_private.bangkok_instant')).toContain(' begin\n  v_at := p_text::pg_catalog.timestamptz;\n'
      + ' exception when data_exception then\n  return null;\n end;\n');
    expect(fn('history_private.wire_date')).toContain(' begin\n  v_day := v_text::pg_catalog.date;\n'
      + ' exception when data_exception then\n  return null;\n end;\n');
    expect(fn('history_private.bangkok_instant')).toContain('language plpgsql stable set search_path=pg_catalog as $$');
  });

  it('runs the SQL value rules, as JavaScript built from the SQL text, on the frozen vectors and linked rows (review F2)', () => {
    // The shapes the JavaScript rules follow (literals masked); the literals themselves feed the rules.
    expect(NAME_SQL.shape).toBe('create function history_private.valid_name(p_name text) returns boolean\n'
      + 'language sql immutable set search_path=pg_catalog set standard_conforming_strings=on as $$\n'
      + ' select p_name is not null and pg_catalog.char_length(p_name) between 1 and 100 and p_name is nfc normalized\n'
      + "  and p_name !~ '?'\n  and p_name !~ '?'\n$$;");
    expect(NOTE_SQL.shape).toBe('create function history_private.valid_note(p_body text) returns boolean\n'
      + 'language sql immutable set search_path=pg_catalog set standard_conforming_strings=on as $$\n'
      + " select p_body is not null and pg_catalog.char_length(p_body) between 1 and 50000 and p_body is nfc normalized and p_body !~ '?'\n"
      + "  and p_body ~ '?'\n$$;");
    expect(LESSONS_SQL.shape).toBe('create or replace function history_private.valid_lessons(p_lessons text[]) returns boolean\n'
      + 'language sql immutable set search_path=pg_catalog set standard_conforming_strings=on as $$\n'
      + ' select p_lessons is not null and pg_catalog.cardinality(p_lessons)<=20\n'
      + '  and (pg_catalog.cardinality(p_lessons)=0\n'
      + '   or (pg_catalog.array_ndims(p_lessons)=1 and pg_catalog.array_lower(p_lessons, 1)=1))\n'
      + '  and not exists(select 1 from pg_catalog.unnest(p_lessons) t(token)\n'
      + '   where t.token is null or pg_catalog.char_length(t.token) not between 1 and 80 or t.token is not nfc normalized\n'
      + "    or t.token ~ '?'\n    or t.token ~ '?'\n    or t.token ~ '?'\n    or t.token !~ '?')\n$$;");
    expect(TOTAL_SQL.shape).toBe('create function history_private.wire_total(p_value jsonb) returns boolean\n'
      + 'language sql immutable set search_path=pg_catalog as $$\n'
      + " select case when pg_catalog.jsonb_typeof(p_value)='?' then true\n"
      + "  when pg_catalog.jsonb_typeof(p_value)='?' and (p_value#>>'?') ~ '?' then (p_value#>>'?')::pg_catalog.int4<=200\n"
      + '  else false end\n$$;');
    expect(TOTAL_SQL.values).toEqual(['null', 'number', '{}', '^(0|[1-9][0-9]{0,2})$', '{}']);
    expect(LINK_SOURCES).toEqual(links.patterns.map(pattern => pattern.regex));
    expect(KINDS).toEqual(['private', 'group', 'weekly', 'intensive', 'intro', 'makeup', 'catchup']);
    expect(STATUSES).toEqual(['present', 'absent', 'unknown']);
    expect(KEY.hst.source).toBe('^hst:[0-9a-f]{16}$');
    expect(KEY.linked.source).toBe('^(reg|app):[0-9a-f]{16}$');

    const wires = [vectors.wire, vectors.aliased_wire].map(wire => wire as unknown as WireRow);
    for (const [i, w] of [...wires, LINKED].entries()) {
      expect(rowProblems(w), `row ${i}`).toEqual([]);
      // As a batch of one, numbered 1, the row passes the whole-call shape.
      expect(validBatchRows([{ ...w, row: 1 }]), `batch ${i}`).toBe(true);
    }
    // Every string the vectors carry passes the note rule and holds no link, with the SQL's own patterns.
    const strings: string[] = [];
    const walk = (value: unknown): void => {
      if (typeof value === 'string') strings.push(value);
      else if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === 'object') Object.values(value).forEach(walk);
    };
    walk([vectors.wire, vectors.aliased_wire, LINKED]);
    expect(strings.length).toBeGreaterThan(60);
    for (const text of strings) {
      expect(validNote(text), text).toBe(true);
      expect(hasLink(text), text).toBe(false);
    }
    // The person keys, in "C": former and history-linked keys are hst:, linked keys pid: (h < p), each once.
    expect(LINKED.people.map(p => p.ref ?? null)).toEqual(['hst:00000000000000a1', 'reg:00000000000000b1', null]);
    expect(byteOrder('hst:ffffffffffffffff', 'pid:00000000-0000-0000-0000-000000000000')).toBeLessThan(0);
    // Two rows in one batch: ascending meetings pass, the reverse order, a repeat and a wrong number do not.
    expect(validBatchRows([{ ...wires[0], row: 1 }, { ...LINKED, row: 2 }])).toBe(true);
    expect(validBatchRows([{ ...LINKED, row: 1 }, { ...wires[0], row: 2 }])).toBe(false);
    expect(validBatchRows([{ ...wires[0], row: 1 }, { ...wires[1], row: 2 }])).toBe(false);
    expect(validBatchRows([{ ...wires[0], row: 2 }])).toBe(false);

    // The JavaScript rules are not vacuous: each changed copy breaks the named rule.
    const changed = (base: WireRow, change: (w: WireRow) => void) => {
      const copy = structuredClone(base);
      change(copy);
      return rowProblems(copy);
    };
    expect(changed(wires[0], w => w.people.reverse())).toContain('people in key order, each once');
    expect(changed(LINKED, w => w.people.reverse())).toContain('people in key order, each once');
    expect(changed(LINKED, w => { w.people[2].profile_id = w.people[1].profile_id; })).toContain('people in key order, each once');
    expect(changed(wires[0], w => w.reports[0].attendance.reverse())).toContain('attendance in key order, each once');
    expect(changed(wires[0], w => { w.reports[0].lessons = ['​⁠']; })).toContain('lessons');
    expect(changed(wires[0], w => { w.reports[0].lessons = [' M1L1']; })).toContain('lessons');
    expect(changed(wires[0], w => { w.reports[0].reported_total = 201; })).toContain('totals');
    expect(changed(wires[0], w => { w.reports[0].reported_present = 1.5; })).toContain('totals');
    expect(changed(wires[0], w => { w.people[1].display_name = 'Demo  pupil'; })).toContain('former or history-linked');
    expect(changed(wires[0], w => { w.people[1].display_name = 'Demo​pupil'; })).toContain('former or history-linked');
    expect(changed(wires[0], w => { w.reports[0].class_note = 'See WWW.example.test'; })).toContain('class note');
    expect(changed(wires[0], w => { w.reports[0].class_note = '​ ⁠'; })).toContain('class note');
    expect(changed(wires[0], w => { w.reports[0].class_note = 'a\r\nb'; })).toContain('class note');
    expect(changed(wires[0], w => { w.reports[0].attendance.pop(); })).toContain('every person named by a report');
    expect(changed(wires[0], w => { w.class.starts_on = '2026-04-06'; })).toContain('meeting within the class dates');
    expect(changed(wires[0], w => { w.class.ends_on = '2026-03-31'; })).toContain('class dates');
    expect(changed(wires[0], w => { w.class.ends_on = '2026-04-04'; })).toContain('meeting within the class dates');
    expect(changed(wires[0], w => { w.meeting.starts_at = '2026-04-05T03:00:00Z'; })).toContain('meeting times');
    expect(changed(wires[0], w => { w.meeting.ends_at = '2026-04-05T18:01:00+07:00'; })).toContain('meeting times');
    expect(changed(wires[0], w => { w.reports[0].submitted_at = '2026-02-30T10:00:00+07:00'; })).toContain('submitted_at');
    expect(changed(LINKED, w => { w.people[1].profile_id = w.people[1].profile_id!.toUpperCase(); })).toContain('profile id');
    expect(changed(LINKED, w => { w.people[1].aliases = ['hst:00000000000000a9']; })).toContain('linked by ref or by choice');
    expect(changed(LINKED, w => { w.people[1].ref = 'new:00000000000000b1'; })).toContain('linked by ref or by choice');
    expect(changed(LINKED, w => { w.class.code = 'a000'; })).toContain('current class fields');
    expect(changed(wires[1], w => { w.people[0].aliases = ['hst:ffffffffffffffff', 'hst:0000000000000000']; })).toContain('aliases');
  });

  it('reports every history_verify key, in order (review F2)', () => {
    expect([...verify.matchAll(/'([a-z_]+)', /g)].map(match => match[1])).toEqual(['run_id', 'status', 'counts', 'people', 'created', 'linked',
      'aliases', 'classes', 'meetings', 'reports', 'attendance', 'present', 'absent', 'unknown', 'notes', 'class', 'comment', 'batches', 'count',
      'last', 'history_enabled', 'cutover_at', 'safety', 'sessions', 'teaching_logs', 'teaching_logs_imported', 'teaching_logs_payable',
      'attendance', 'payouts', 'pay_periods_locked', 'class_members', 'user_roles', 'student_profiles_with_username', 'guardian_links',
      'parent_invites', 'auth_users', 'nologin_profiles', 'xp_ledger', 'lesson_progress']);
    expect([...verify.matchAll(/jsonb_build_object\(/g)]).toHaveLength(7);
  });

  it('pins the review fixes: lock cap, close order, empty close, alias reason, file cap, sequencing (review S2, S3, F5, F6, F8, F9)', () => {
    // S2: the cap counts exactly what the two lock loops lock, and comes before the run lock.
    expect(apply).toContain(LOCK_CAP);
    expect(apply.indexOf(LOCK_CAP)).toBeLessThan(apply.indexOf("':migration-run'"));
    expect(LOCK_CAP).toContain(" filter (where (history_private.wire_text(p.value->'ref') ~ '^(reg|app):[0-9a-f]{16}$') is true)");
    expect(apply).toContain("   where (history_private.wire_text(p.value->'ref') ~ '^(reg|app):[0-9a-f]{16}$') is true order by 1 loop");
    expect(LOCK_CAP).toContain("history_private.wire_uuid_or_null(p.value->'profile_id')\n       and pg_catalog.jsonb_typeof(p.value->'profile_id')='string')");
    expect(apply).toContain("   where history_private.wire_uuid_or_null(p.value->'profile_id') and pg_catalog.jsonb_typeof(p.value->'profile_id')='string' order by 1 loop");
    // S3: aal2 for a history run before the run row is locked or its status read.
    ordered(fn('public.close_migration_run'), [
      ' select m.kind into v_kind from import_private.migration_runs m where m.id=p_run and m.org_id=v_org;',
      ` if v_kind='history' and (auth.jwt()->>'aal') collate pg_catalog."C" is distinct from 'aal2' then\n  raise exception ${r('Import unavailable', '42501')}; end if;`,
      ' select * into r from import_private.open_run_any_kind(v_org, p_run);',
      ` raise exception ${r('History run empty', '55000')}; end if;`.slice(1),
      ` raise exception ${r('Mapping pending', '55000')}; end if;`.slice(1),
      ' update import_private.migration_runs set status=p_status',
    ]);
    expect(fn('public.close_migration_run').match(/ for update| for share/g)).toBeNull();
    // F9: begin keeps Phase 1's cap of 8 file entries (H2 folds more exports into one entry, H0 6).
    expect(begin).toContain('pg_catalog.jsonb_array_length(p_files) between 1 and 8');
    // F8: until H0c exists the switch stays off; the header says so.
    const header = read(NAME).split('\n\n')[0].replace(/\n-- ?/g, ' ');
    expect(header).toContain('history_enabled therefore stays off (owner SQL only) until H0c is merged, or H0b and H0c ship together.');
    expect(header).toContain("8. Review fixes (H0b 2; H0 revision 6):");
  });

  it('holds exactly the expected statements', () => {
    const found: string[] = [];
    let current = '';
    let body = false;
    for (const part of migration.split(/(\$\$|;)/)) {
      if (part === '$$') body = !body;
      if (part === ';' && !body) { found.push(current.trim()); current = ''; } else current += part;
    }
    const kinds: Record<string, number> = {};
    for (const statement of found) {
      const kind = statement.match(/^[a-z]+ (?:or replace )?[a-z]+/)?.[0] ?? statement.slice(0, 40);
      kinds[kind] = (kinds[kind] ?? 0) + 1;
    }
    expect(kinds).toEqual({ 'alter table': 2, 'create function': 24, 'create or replace function': 8, 'revoke all': 3, 'grant execute': 1 });
  });
});

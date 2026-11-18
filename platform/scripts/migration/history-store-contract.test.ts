import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Builder source contract for the history store, slice H0a (20261005150000; docs/proposals/HISTORY_FOUNDATION_H0.md
// revision 4, sections 2.2, 3, 4.2, 5, 6, 7 and 10.1). It does not execute SQL: Relief owns the pgTAP cases (API roles
// denied on every table and on the schema, the CHECKs, the final refusals in origin and replica mode and the one
// author-erasure transition, a cross-school id in each link column, the purge FK pin 15 -> 16). Every CREATE TABLE body
// and both CHECK helpers are pinned whole, and the migration's statements are counted by kind, so a dropped NOT NULL or
// key, an added column or an appended statement fails here.
const directory = new URL('../../supabase/migrations/', import.meta.url);
// Checkouts with core.autocrlf write CRLF; the contract is about the SQL, not the line ends.
const read = (name: string) => readFileSync(new URL(name, directory), 'utf8').replace(/\r\n/g, '\n');
const strip = (text: string) => text.replace(/--[^\n]*/g, '');
const files = readdirSync(directory).filter(name => name.endsWith('.sql')).sort();
const all = strip(files.map(read).join('\n'));
const NAME = '20261005150000_history_store.sql';
const migration = strip(read(NAME));
/** One definition in a given source (schema-qualified name), up to its closing "end $$;" or "$$;". */
const definition = (source: string, name: string) => {
  const found = [...source.matchAll(new RegExp(`create (?:or replace )?function ${name.replace('.', '\\.')}\\([\\s\\S]*?(?:end )?\\$\\$;`, 'g'))].at(-1)?.[0];
  if (!found) throw new Error(`Function missing: ${name}`);
  return found;
};
const bodyOf = (fn: string) => fn.match(/as \$\$\n([\s\S]*)end \$\$;$/)?.[1] ?? '';
/** The body of one CREATE TABLE, without its closing parenthesis. */
const table = (name: string) => {
  const found = migration.match(new RegExp(`create table ${name.replace('.', '\\.')} \\(\\n([\\s\\S]*?)\\n\\);`))?.[1];
  if (found === undefined) throw new Error(`Table missing: ${name}`);
  return found;
};
const KEYWORDS = new Set(['unique', 'primary', 'constraint', 'foreign', 'check', 'exclude', 'like']);
/** Column names of a table, in order: every line that starts with one space and a name, whatever follows, except a
 *  table constraint. Continuation lines start with two spaces. */
const columns = (name: string) => table(name).split('\n')
  .map(line => line.match(/^ ([a-z_0-9"]+)/)?.[1])
  .filter((column): column is string => column !== undefined && !KEYWORDS.has(column));
/** Every FOREIGN KEY clause of a table, as "table(cols)->target(cols)/action". */
const foreignKeys = (name: string) => [...table(name).matchAll(/foreign key \(([^)]*)\) references ([a-z_.]+)\(([^)]*)\)([^,\n]*)/g)]
  .map(match => `${name}(${match[1]})->${match[2]}(${match[3]})${match[4].trim() ? `/${match[4].trim()}` : ''}`);
/** The top-level statements of a source, without their ";". A ";" inside a dollar-quoted body or a string is kept. */
const statements = (source: string) => {
  const found: string[] = [];
  let current = '';
  let body = false;
  let quoted = false;
  for (const part of source.split(/(\$\$|'|;)/)) {
    if (part === '$$' && !quoted) body = !body;
    if (part === "'" && !body) quoted = !quoted;
    if (part === ';' && !body && !quoted) {
      found.push(current.trim());
      current = '';
    } else current += part;
  }
  if (current.trim()) found.push(current.trim());
  return found;
};
const BS = '\\';
const u = (hex: string) => `${BS}u${hex}`;
// The ECMAScript whitespace set (H0 2.7), spelled as regex escapes.
const WHITESPACE = [u('0009'), '-', u('000d'), u('0020'), u('00a0'), u('1680'), u('2000'), '-', u('200a'), u('2028'), u('2029'),
  u('202f'), u('205f'), u('3000'), u('feff')].join('');
// What a note body must hold one character outside of: whitespace and the zero-width set U+200B-200D and U+2060.
const NOT_CONTENT = [u('0009'), '-', u('000d'), u('0020'), u('00a0'), u('1680'), u('2000'), '-', u('200d'), u('2028'), u('2029'),
  u('202f'), u('205f'), u('2060'), u('3000'), u('feff')].join('');
// What a display name may not hold: control, non-space whitespace, zero-width and format characters (U+00AD, U+061C,
// U+180E, U+200E, U+200F, U+202A-202E, U+2061-2064, U+2066-206F).
const NAME_FORBIDDEN = [u('0001'), '-', u('001f'), u('007f'), '-', u('009f'), u('00a0'), u('00ad'), u('061c'), u('1680'), u('180e'),
  u('2000'), '-', u('200f'), u('2028'), '-', u('202f'), u('205f'), u('2060'), '-', u('2064'), u('2066'), '-', u('206f'), u('3000'),
  u('feff')].join('');
const CONTROL = [u('0001'), '-', u('001f'), u('007f'), '-', u('009f')].join('');
const SEVEN = "array['classes','meetings','people','aliases','reports','attendance','notes']";

const HISTORY_TABLES = ['people', 'aliases', 'classes', 'meetings', 'reports', 'attendance', 'notes', 'batches'];
const COLUMNS: Record<string, string[]> = {
  people: ['org_id', 'id', 'run_id', 'source_ref', 'profile_id', 'display_name', 'created_at'],
  aliases: ['org_id', 'id', 'run_id', 'source_ref', 'person_id'],
  classes: ['org_id', 'id', 'run_id', 'source_key', 'class_id', 'code', 'branch', 'course_id', 'starts_on', 'ends_on'],
  meetings: ['org_id', 'id', 'run_id', 'source_key', 'history_class_id', 'starts_at', 'ends_at', 'room_id', 'kind'],
  reports: ['org_id', 'id', 'run_id', 'source_key', 'meeting_id', 'author_person_id', 'author_erased', 'submitted_at', 'lessons',
    'reported_present', 'reported_total', 'decision_sha256'],
  attendance: ['org_id', 'report_id', 'person_id', 'status'],
  notes: ['org_id', 'id', 'report_id', 'person_id', 'body'],
  batches: ['org_id', 'run_id', 'batch_no', 'batch_sha256', 'counts'],
};
const RUNS = 'import_private.migration_runs(org_id, id)';
const FOREIGN_KEYS = [
  `history_private.people(org_id, run_id)->${RUNS}`, 'history_private.people(org_id, profile_id)->public.profiles(org_id, id)',
  `history_private.aliases(org_id, run_id)->${RUNS}`, 'history_private.aliases(org_id, person_id)->history_private.people(org_id, id)',
  `history_private.classes(org_id, run_id)->${RUNS}`, 'history_private.classes(org_id, class_id)->public.classes(org_id, id)',
  'history_private.classes(org_id, course_id)->public.operational_courses(org_id, id)',
  `history_private.meetings(org_id, run_id)->${RUNS}`, 'history_private.meetings(org_id, history_class_id)->history_private.classes(org_id, id)',
  'history_private.meetings(org_id, room_id)->public.rooms(org_id, id)',
  `history_private.reports(org_id, run_id)->${RUNS}`, 'history_private.reports(org_id, meeting_id)->history_private.meetings(org_id, id)',
  'history_private.reports(org_id, author_person_id)->history_private.people(org_id, id)',
  'history_private.attendance(org_id, report_id)->history_private.reports(org_id, id)',
  'history_private.attendance(org_id, person_id)->history_private.people(org_id, id)',
  'history_private.notes(org_id, report_id)->history_private.reports(org_id, id)',
  'history_private.notes(org_id, report_id, person_id)->history_private.attendance(org_id, report_id, person_id)',
  `history_private.batches(org_id, run_id)->${RUNS}`,
];
// Every CREATE TABLE body, whole, as the migration reads once its comments are stripped (a stripped comment line inside a
// body leaves one space).
const BODIES: Record<string, string[]> = {
  people: [
    ' org_id uuid not null,',
    ' id uuid primary key default gen_random_uuid(),',
    ' run_id uuid not null,',
    " source_ref text check (source_ref ~ '^(reg|app|hst):[0-9a-f]{16}$'),",
    ' profile_id uuid,',
    ' display_name text check (char_length(display_name) between 1 and 100 and display_name is nfc normalized',
    `  and display_name !~ '[${NAME_FORBIDDEN}]'`,
    "  and display_name !~ '^ | $|  '),",
    ' created_at timestamptz not null default now(),',
    ' unique (org_id, id),',
    ' unique (org_id, profile_id),',
    ' constraint people_former_or_linked check ((profile_id is null) = (display_name is not null)),',
    ' ',
    " constraint people_former_ref check (profile_id is not null or (source_ref is not null and source_ref ~ '^hst:')),",
    ' foreign key (org_id, run_id) references import_private.migration_runs(org_id, id),',
    ' foreign key (org_id, profile_id) references public.profiles(org_id, id)',
  ],
  aliases: [
    ' org_id uuid not null,',
    ' id uuid primary key default gen_random_uuid(),',
    ' run_id uuid not null,',
    " source_ref text not null check (source_ref ~ '^hst:[0-9a-f]{16}$'),",
    ' person_id uuid not null,',
    ' unique (org_id, id),',
    ' unique (org_id, source_ref),',
    ' foreign key (org_id, run_id) references import_private.migration_runs(org_id, id),',
    ' foreign key (org_id, person_id) references history_private.people(org_id, id)',
  ],
  classes: [
    ' org_id uuid not null,',
    ' id uuid primary key default gen_random_uuid(),',
    ' run_id uuid not null,',
    " source_key text not null check (source_key ~ '^hc:[0-9a-f]{16}$'),",
    ' class_id uuid,',
    " code text check (code=btrim(code) and code=lower(code) and length(code) between 1 and 60 and code !~ '[[:cntrl:]]'),",
    ' branch text check (branch=btrim(branch) and length(branch) between 1 and 60),',
    ' course_id uuid,',
    ' starts_on date,',
    ' ends_on date,',
    ' unique (org_id, id),',
    ' unique (org_id, source_key),',
    ' constraint classes_current_or_code check (class_id is not null or code is not null),',
    ' constraint classes_shape check ((class_id is not null and code is null and branch is null and starts_on is null and ends_on is null)',
    '  or (class_id is null and code is not null and starts_on is not null and (ends_on is null or ends_on>=starts_on))),',
    ' foreign key (org_id, run_id) references import_private.migration_runs(org_id, id),',
    ' foreign key (org_id, class_id) references public.classes(org_id, id),',
    ' foreign key (org_id, course_id) references public.operational_courses(org_id, id)',
  ],
  meetings: [
    ' org_id uuid not null,',
    ' id uuid primary key default gen_random_uuid(),',
    ' run_id uuid not null,',
    " source_key text not null check (source_key ~ '^hm:[0-9a-f]{16}$'),",
    ' history_class_id uuid not null,',
    ' starts_at timestamptz not null,',
    ' ends_at timestamptz not null,',
    ' room_id uuid,',
    " kind text check (kind in ('private','group','weekly','intensive','intro','makeup','catchup')),",
    ' unique (org_id, id),',
    ' unique (org_id, source_key),',
    " constraint meetings_length check (ends_at>starts_at and ends_at-starts_at<=interval '8 hours'),",
    " constraint meetings_whole_minutes check (date_trunc('minute', starts_at, 'UTC')=starts_at and date_trunc('minute', ends_at, 'UTC')=ends_at),",
    ' foreign key (org_id, run_id) references import_private.migration_runs(org_id, id),',
    ' foreign key (org_id, history_class_id) references history_private.classes(org_id, id),',
    ' foreign key (org_id, room_id) references public.rooms(org_id, id)',
  ],
  reports: [
    ' org_id uuid not null,',
    ' id uuid primary key default gen_random_uuid(),',
    ' run_id uuid not null,',
    " source_key text not null check (source_key ~ '^hr:[0-9a-f]{16}$'),",
    ' meeting_id uuid not null,',
    ' author_person_id uuid,',
    ' author_erased boolean not null default false,',
    " submitted_at timestamptz check (date_trunc('second', submitted_at, 'UTC')=submitted_at),",
    ' lessons text[] not null check (history_private.valid_lessons(lessons)),',
    ' reported_present integer check (reported_present between 0 and 200),',
    ' reported_total integer check (reported_total between 0 and 200),',
    " decision_sha256 text not null check (decision_sha256 ~ '^[0-9a-f]{64}$'),",
    ' unique (org_id, id),',
    ' unique (org_id, source_key),',
    ' unique (meeting_id, author_person_id),',
    ' constraint reports_author check (author_person_id is not null or author_erased),',
    ' constraint reports_author_erased check (author_person_id is null or not author_erased),',
    ' foreign key (org_id, run_id) references import_private.migration_runs(org_id, id),',
    ' foreign key (org_id, meeting_id) references history_private.meetings(org_id, id),',
    ' foreign key (org_id, author_person_id) references history_private.people(org_id, id)',
  ],
  attendance: [
    ' org_id uuid not null,',
    ' report_id uuid not null,',
    ' person_id uuid not null,',
    " status text not null check (status in ('present','absent','unknown')),",
    ' primary key (report_id, person_id),',
    ' unique (org_id, report_id, person_id),',
    ' foreign key (org_id, report_id) references history_private.reports(org_id, id),',
    ' foreign key (org_id, person_id) references history_private.people(org_id, id)',
  ],
  notes: [
    ' org_id uuid not null,',
    ' id uuid primary key default gen_random_uuid(),',
    ' report_id uuid not null,',
    ' person_id uuid,',
    " body text not null check (char_length(body) between 1 and 50000 and body is nfc normalized and body !~ '\\r'",
    `  and body ~ '[^${NOT_CONTENT}]'),`,
    ' unique (org_id, id),',
    ' unique (report_id, person_id),',
    ' foreign key (org_id, report_id) references history_private.reports(org_id, id),',
    ' foreign key (org_id, report_id, person_id) references history_private.attendance(org_id, report_id, person_id)',
  ],
  batches: [
    ' org_id uuid not null,',
    ' run_id uuid not null,',
    ' batch_no integer not null check (batch_no>=1),',
    " batch_sha256 text not null check (batch_sha256 ~ '^[0-9a-f]{64}$'),",
    " counts jsonb not null check (jsonb_typeof(counts)='object' and octet_length(counts::text)<=2048",
    `  and counts ?& ${SEVEN}`,
    `  and counts-${SEVEN}='{}'::jsonb`,
    '  and history_private.valid_counts(counts)),',
    ' primary key (run_id, batch_no),',
    ' foreign key (org_id, run_id) references import_private.migration_runs(org_id, id)',
  ],
};
const VALID_LESSONS = [
  'create function history_private.valid_lessons(p_lessons text[]) returns boolean',
  'language sql immutable set search_path=pg_catalog as $$',
  ' select p_lessons is not null and pg_catalog.cardinality(p_lessons)<=20',
  '  and (pg_catalog.cardinality(p_lessons)=0',
  '   or (pg_catalog.array_ndims(p_lessons)=1 and pg_catalog.array_lower(p_lessons, 1)=1))',
  '  and not exists(select 1 from pg_catalog.unnest(p_lessons) t(token)',
  '   where t.token is null or pg_catalog.char_length(t.token) not between 1 and 80 or t.token is not nfc normalized',
  `    or t.token ~ '[${CONTROL}]'`,
  `    or t.token ~ '^[${WHITESPACE}]'`,
  `    or t.token ~ '[${WHITESPACE}]$')`,
  '$$;',
];
const VALID_COUNTS = [
  'create function history_private.valid_counts(p_counts jsonb) returns boolean',
  'language sql immutable set search_path=pg_catalog as $$',
  ' select p_counts is not null and not exists(select 1 from (values',
  "    ('classes', array['created','existing']), ('meetings', array['created','existing']),",
  "    ('people', array['created','linked','existing']), ('aliases', array['created','existing']),",
  "    ('reports', array['created','existing']), ('attendance', array['present','absent','unknown']),",
  "    ('notes', array['class','comment'])) g(name, keys)",
  "   where case when pg_catalog.jsonb_typeof(p_counts)='object' and pg_catalog.jsonb_typeof(p_counts->g.name)='object'",
  "    then (p_counts->g.name)-g.keys<>'{}'::pg_catalog.jsonb",
  '     or exists(select 1 from pg_catalog.unnest(g.keys) k(key)',
  "      where pg_catalog.jsonb_typeof((p_counts->g.name)->k.key) is distinct from 'number'",
  "       or ((p_counts->g.name)->>k.key) !~ '^(0|[1-9][0-9]{0,8})$')",
  '    else true end)',
  '$$;',
];
// Every ALTER statement of the migration but the one on migration_runs (pinned whole in its own case), in file order.
const ALTERS = [
  ...HISTORY_TABLES.map(name => `alter table history_private.${name} enable row level security`),
  ...HISTORY_TABLES.map(name => `alter table history_private.${name} enable always trigger ${name}_final`),
  'alter table import_private.erased_refs enable row level security',
  'alter table import_private.erased_refs enable always trigger erased_refs_final',
  'alter table import_private.erased_refs enable always trigger erased_refs_no_delete',
  'alter table public.ops_settings add column history_enabled boolean not null default false',
];
const INDEXES = [
  'create unique index people_source_ref on history_private.people(org_id, source_ref) where source_ref is not null',
  'create unique index classes_current on history_private.classes(org_id, class_id) where class_id is not null',
  'create unique index notes_class_note on history_private.notes(report_id) where person_id is null',
  'create index attendance_person on history_private.attendance(person_id)',
  'create index reports_author_person on history_private.reports(author_person_id) where author_person_id is not null',
  'create index aliases_person on history_private.aliases(person_id)',
  'create index meetings_history_class on history_private.meetings(history_class_id)',
  'create index meetings_room on history_private.meetings(room_id) where room_id is not null',
  'create index classes_course on history_private.classes(course_id) where course_id is not null',
];

describe('history store migration, H0a (static contract, not DB evidence)', () => {
  it('sorts after the run, settings, purge and import run metadata migrations, alone at its timestamp', () => {
    for (const before of ['20260930020000_ops_settings_switches.sql', '20260930030000_migration_runs.sql',
      '20260930040000_roster_pupil_purge.sql', '20261004101500_operational_courses.sql', '20261005120000_import_run_metadata.sql']) {
      expect(files.indexOf(before), before).toBeGreaterThan(-1);
      expect(files.indexOf(NAME)).toBeGreaterThan(files.indexOf(before));
    }
    expect(files.filter(name => name.startsWith('20261005150000'))).toEqual([NAME]);
    // The header names the one migration it needs and claims no order against the learning or teaching-log migrations.
    const header = read(NAME).split('\n\n')[0];
    expect(header).toContain('Ordering: it needs 20261005120000_import_run_metadata installed first');
    expect(header).toContain('It is independent of 20261005130000 and 20261005140000');
    expect(header).not.toMatch(/after 2026100513|after 2026100514|and 20261005140000 \(clean retry/);
  });

  it('creates a schema no API role may use, with exactly the eight history tables, RLS on, no policy and no grant', () => {
    expect(migration).toContain('create schema history_private;\nrevoke all on schema history_private from public, anon, authenticated, service_role;');
    expect([...migration.matchAll(/create table (history_private\.[a-z_]+) \(/g)].map(match => match[1]))
      .toEqual(HISTORY_TABLES.map(name => `history_private.${name}`));
    for (const name of HISTORY_TABLES) {
      expect(migration, name).toContain(`alter table history_private.${name} enable row level security;`);
    }
    expect(migration).toContain('revoke all on history_private.people, history_private.aliases, history_private.classes, history_private.meetings,\n'
      + ' history_private.reports, history_private.attendance, history_private.notes, history_private.batches\n'
      + ' from public, anon, authenticated, service_role;');
    // Nothing anywhere grants on, or writes a policy for, the schema or its tables.
    expect(all).not.toMatch(/grant [^;]*history_private|create policy [^;]* on history_private\.|alter default privileges[^;]*history_private/);
    expect(migration).not.toMatch(/\bgrant\b|create policy|security definer/);
  });

  it('gives every table exactly the columns of the document, and no pay, status, teacher or exclusion column', () => {
    for (const name of HISTORY_TABLES) expect(columns(`history_private.${name}`), name).toEqual(COLUMNS[name]);
    for (const name of HISTORY_TABLES) {
      expect(table(`history_private.${name}`), name).not.toMatch(/\b(?:pay|payout|rate|teacher_id|round|cancel|xp)\w*\b|exclude using/);
    }
    // Every table but attendance and batches (which have no id) has a school-scoped id key.
    for (const name of ['people', 'aliases', 'classes', 'meetings', 'reports', 'notes']) {
      expect(table(`history_private.${name}`), name).toContain(' id uuid primary key default gen_random_uuid(),');
      expect(table(`history_private.${name}`), name).toContain(' unique (org_id, id),');
    }
    expect(table('history_private.attendance')).toContain(' primary key (report_id, person_id),\n unique (org_id, report_id, person_id),');
    expect(table('history_private.batches')).toContain(' primary key (run_id, batch_no),');
    // The logical keys: one class, meeting and report per school and source key.
    for (const name of ['classes', 'meetings', 'reports']) {
      expect(table(`history_private.${name}`), name).toContain(' unique (org_id, source_key),');
    }
  });

  it('pins every CREATE TABLE body whole: each NOT NULL, key, CHECK and reference, and nothing else', () => {
    for (const name of HISTORY_TABLES) expect(table(`history_private.${name}`), name).toBe(BODIES[name].join('\n'));
    // No table is changed after it is created, except RLS on and the always-on final trigger (next case).
    expect([...migration.matchAll(/create table ([a-z_.]+) \(/g)].map(match => match[1]))
      .toEqual([...HISTORY_TABLES.map(name => `history_private.${name}`), 'import_private.erased_refs']);
    expect(migration).not.toMatch(/create table (?:if not exists|[a-z_.]+ (?:as|of|partition)\b)|\binherits\b|\blike\b/);
  });

  it('holds exactly the expected statements: no later ALTER, DROP, DISABLE or cascading reference', () => {
    const found = statements(migration);
    const kinds: Record<string, number> = {};
    for (const statement of found) {
      const kind = statement.match(/^[a-z]+ (?:or replace )?(?:unique )?[a-z]+/)?.[0] ?? statement.slice(0, 40);
      kinds[kind] = (kinds[kind] ?? 0) + 1;
    }
    expect(kinds).toEqual({ 'create schema': 1, 'revoke all': 5, 'create table': 9, 'create unique index': 3, 'create index': 6,
      'create function': 5, 'alter table': ALTERS.length + 1, 'create trigger': 19, 'comment on': 1 });
    const alters = found.filter(statement => /^alter\b/.test(statement));
    expect(alters.filter(statement => !statement.startsWith('alter table import_private.migration_runs\n'))).toEqual(ALTERS);
    expect(alters.filter(statement => statement.startsWith('alter table import_private.migration_runs\n'))).toHaveLength(1);
    // "alter" appears nowhere else but in "alter column go_live drop not null" (inside the migration_runs statement).
    expect(migration.match(/\balter\b/g)).toHaveLength(ALTERS.length + 2);
    expect(found.filter(statement => /^create (?:unique )?index\b/.test(statement))).toEqual(INDEXES);
    expect(migration).not.toMatch(/disable row level security|no force row level security|disable (?:always |replica )?(?:trigger|rule)/);
    expect(migration).not.toMatch(/\bdrop (?:trigger|policy|constraint|table|index|function|schema|column|owned|rule)\b|\btruncate table\b/);
    expect(migration.match(/\bdrop\b/g)).toHaveLength(1);
    expect(migration).not.toMatch(/\bon delete\b|\bon update\b|\bcascade\b|\bset null\b|\bset default\b|\bnot valid\b|\bdeferrable\b/);
    expect(migration).not.toMatch(/\bdo \$\$|session_replication_role|\bset (?:local |session )?role\b/);
  });

  it('links every row through composite (org_id, x) foreign keys, NO ACTION, and no other reference', () => {
    const keys = HISTORY_TABLES.flatMap(name => foreignKeys(`history_private.${name}`));
    expect(keys).toEqual(FOREIGN_KEYS);
    for (const key of keys) expect(key, key).toMatch(/^[a-z_.]+\(org_id, [a-z_, ]+\)->[a-z_.]+\(org_id, [a-z_, ]+\)$/);
    // No column-level REFERENCES (that would be single-column) and no ON DELETE/UPDATE action in a history table.
    for (const name of HISTORY_TABLES) {
      expect(table(`history_private.${name}`).replace(/foreign key \([^)]*\) references [a-z_.]+\([^)]*\)/g, ''), name).not.toMatch(/references|on delete|on update/);
    }
    // Every reference in the file is one of those, or the tombstones' org: none is added by a later statement.
    expect(migration.match(/\breferences\b/g)).toHaveLength(FOREIGN_KEYS.length + 1);
    // The one new FK to profiles; none to student_profiles or auth.users.
    expect(migration.match(/references public\.profiles\b/g)).toHaveLength(1);
    expect(migration).not.toMatch(/references (?:public\.student_profiles|auth\.users)\b/);
  });

  it('indexes the link columns whose parent rows the later slices delete', () => {
    for (const index of INDEXES) expect(migration, index).toContain(`${index};`);
    // Each of the six sits on a column that a foreign key of its table names.
    for (const [name, column] of [['attendance', 'person_id'], ['reports', 'author_person_id'], ['aliases', 'person_id'],
      ['meetings', 'history_class_id'], ['meetings', 'room_id'], ['classes', 'course_id']]) {
      expect(table(`history_private.${name}`), `${name}.${column}`).toContain(` foreign key (org_id, ${column}) references `);
      expect(INDEXES.filter(index => index.includes(` on history_private.${name}(${column})`)), `${name}.${column}`).toHaveLength(1);
    }
  });

  it('grows the purge allow-list of blocking FKs to profiles from 15 to 16 with exactly history_private.people(org_id,profile_id)', () => {
    const pgtap = readFileSync(new URL('../../supabase/tests/database/roster_pupil_purge.test.sql', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const pin = pgtap.match(/where x not in \(([\s\S]*?)\)\),\n '','pin: no FK on profiles blocks a delete except the known staff columns'\);/)?.[1];
    expect(pin, 'pin 2 of roster_pupil_purge.test.sql').toBeDefined();
    const pinned = [...(pin ?? '').matchAll(/'([^']+)'/g)].map(match => match[1]);
    const added = 'history_private.people(org_id,profile_id)';
    // H0a adds one entry to the original 15; subsequent migrations add these fifteen staff references (the last nine
    // are T2 P7/P11/P12: stars, meeting lock, payslips, pay questions and pay corrections).
    const later = ['class_setup_requests(actor_id)', 'classes(org_id,previous_teacher_id)', 'slip_private.slips(org_id,reviewed_by)',
      'teaching_log_reviews(org_id,reviewer_id)', 'report_asks(org_id,asked_by)', 'class_setup_family_consents(actor_id)',
      'homework_scores(scored_by)', 'sessions(org_id,locked_by)', 'payslips(org_id,teacher_id)', 'payslips(org_id,issued_by)',
      'pay_disputes(org_id,teacher_id)', 'pay_disputes(org_id,reviewed_by)', 'pay_disputes(org_id,resolved_by)',
      'pay_adjustments(org_id,teacher_id)', 'pay_adjustments(org_id,created_by)'];
    for (const entry of later) expect(pinned).toContain(entry);
    expect(pinned.filter(entry => entry !== added && !later.includes(entry))).toHaveLength(15);
    expect(new Set([...pinned, added]).size).toBe(16 + later.length);
    // purge_roster_pupil reads every non-cascading FK to profiles from the catalog at call time, so it covers the new one
    // unchanged: this migration does not redefine it.
    expect(migration).not.toMatch(/function public\.purge_roster_pupil\(/);
    expect(strip(read('20260930040000_roster_pupil_purge.sql'))).toContain(
      "where c.contype='f' and c.confrelid='public.profiles'::pg_catalog.regclass and c.confdeltype<>'c'");
  });

  it('keeps every history table final: update and truncate refused with 55000 History is final, one author-erasure exception', () => {
    for (const name of HISTORY_TABLES) {
      const rowFunction = name === 'reports' ? 'history_private.guard_report_change' : 'history_private.reject_history_change';
      expect(migration, name).toContain(`create trigger ${name}_final before update on history_private.${name}\n for each row execute function ${rowFunction}();`);
      expect(migration, name).toContain(`create trigger ${name}_no_truncate before truncate on history_private.${name}\n for each statement execute function history_private.reject_history_change();`);
    }
    // No other trigger: insert and delete stay open to the later definer slices only (no API role holds a privilege).
    // The tombstones alone refuse a delete too.
    expect([...migration.matchAll(/create trigger ([a-z_]+) /g)].map(match => match[1]).sort()).toEqual(
      [...HISTORY_TABLES.flatMap(name => [`${name}_final`, `${name}_no_truncate`]), 'erased_refs_final', 'erased_refs_no_delete',
        'erased_refs_no_truncate'].sort());
    expect(migration).not.toMatch(/create (?:or replace |constraint )trigger|\binstead of\b|\bafter (?:insert|update|delete|truncate)\b/);
    expect(bodyOf(definition(migration, 'history_private.reject_history_change'))).toBe("begin\n raise exception 'History is final' using errcode='55000';\n");
    // The one transition: author non-NULL -> NULL with author_erased false -> true, every other column unchanged, only
    // while history.erasing_person names the old author. Anything else raises.
    expect(bodyOf(definition(migration, 'history_private.guard_report_change'))).toBe('begin\n'
      + ' \n \n'
      + ' if old.author_person_id is not null and new.author_person_id is null and not old.author_erased and new.author_erased\n'
      + "    and pg_catalog.to_jsonb(new)-'author_person_id'::pg_catalog.text-'author_erased'::pg_catalog.text\n"
      + "     = pg_catalog.to_jsonb(old)-'author_person_id'::pg_catalog.text-'author_erased'::pg_catalog.text\n"
      + "    and pg_catalog.current_setting('history.erasing_person', true) collate pg_catalog.\"C\" = old.author_person_id::pg_catalog.text then\n"
      + '  return new;\n'
      + ' end if;\n'
      + " raise exception 'History is final' using errcode='55000';\n");
    expect(table('history_private.reports')).toContain(' constraint reports_author check (author_person_id is not null or author_erased),\n'
      + ' constraint reports_author_erased check (author_person_id is null or not author_erased),');
    // Nothing anywhere sets the erasure setting yet (purge_history_person is H0d), and no function updates history.
    expect(all).not.toMatch(/set_config\(\s*'history\.erasing_person'/);
    expect(all).not.toMatch(/(?:update|truncate)\s+(?:only\s+)?history_private\./);
  });

  it('makes every UPDATE refusal fire in replica mode too (ENABLE ALWAYS), after its trigger exists; TRUNCATE refusals keep the default', () => {
    for (const name of HISTORY_TABLES) {
      const always = `alter table history_private.${name} enable always trigger ${name}_final;`;
      expect(migration, name).toContain(always);
      expect(migration.indexOf(always), name).toBeGreaterThan(migration.indexOf(`create trigger ${name}_final before update on history_private.${name}\n`));
    }
    for (const trigger of ['erased_refs_final', 'erased_refs_no_delete']) {
      const always = `alter table import_private.erased_refs enable always trigger ${trigger};`;
      expect(migration, trigger).toContain(always);
      expect(migration.indexOf(always), trigger).toBeGreaterThan(migration.indexOf(`create trigger ${trigger} before `));
    }
    // Exactly those ten, each naming one row trigger: never ALL or USER, never a truncate trigger, never REPLICA.
    expect([...migration.matchAll(/enable (always|replica)? ?trigger ([a-z_]+)/g)].map(match => `${match[1]} ${match[2]}`).sort()).toEqual(
      [...HISTORY_TABLES.map(name => `always ${name}_final`), 'always erased_refs_final', 'always erased_refs_no_delete'].sort());
    expect(migration.match(/\btrigger\b/g)).toHaveLength(19 + 10 + 3); // 19 created, ten enabled, three RETURNS TRIGGER
  });

  it('runs every function on a fixed path, never as definer, and executable by no API role', () => {
    expect([...migration.matchAll(/create (?:or replace )?function ([a-z_]+\.[a-z_]+)\(/g)].map(match => match[1])).toEqual([
      'history_private.valid_lessons', 'history_private.valid_counts', 'history_private.reject_history_change',
      'history_private.guard_report_change', 'import_private.reject_erased_ref_change']);
    for (const name of ['history_private.reject_history_change', 'history_private.guard_report_change', 'import_private.reject_erased_ref_change']) {
      expect(definition(migration, name)).toContain('returns trigger\nlanguage plpgsql set search_path=pg_catalog as $$');
    }
    expect(definition(migration, 'history_private.valid_lessons')).toContain('returns boolean\nlanguage sql immutable set search_path=pg_catalog as $$');
    expect(definition(migration, 'history_private.valid_counts')).toContain('returns boolean\nlanguage sql immutable set search_path=pg_catalog as $$');
    expect(migration).toContain('revoke all on function history_private.valid_lessons(text[]), history_private.valid_counts(jsonb),\n'
      + ' history_private.reject_history_change(), history_private.guard_report_change()\n'
      + ' from public, anon, authenticated, service_role;');
    expect(migration).toContain('revoke all on function import_private.reject_erased_ref_change() from public, anon, authenticated, service_role;');
    expect(migration).not.toMatch(/\bcurrent_user\b|session_user/);
  });

  it('writes no row: no DML at all, and on public only the history switch column and its comment', () => {
    expect(migration).not.toMatch(/\b(?:insert into|update|delete from|truncate)\s+(?:only\s+)?[a-z_]+\.[a-z_]+/);
    expect(migration).not.toMatch(/\bperform\b|\bexecute\s+format|copy\s/);
    expect([...migration.matchAll(/\b(?:alter table|comment on column|create (?:or replace )?(?:function|view|table|trigger \w+ \w+ \w+ on)) (public\.[a-z_.]+)/g)]
      .map(match => match[0])).toEqual(['alter table public.ops_settings', 'comment on column public.ops_settings.history_enabled']);
    const raises = [...migration.matchAll(/raise exception ([^;]*);/g)].map(match => match[1]);
    expect(raises).toEqual(["'History is final' using errcode='55000'", "'History is final' using errcode='55000'",
      "'Tombstones are final' using errcode='55000'"]);
  });

  it('adds the history switch off by default, for owner SQL only: no function or grant can set it', () => {
    expect(migration).toContain('alter table public.ops_settings add column history_enabled boolean not null default false;');
    // No migration assigns or inserts it, and set_ops_settings (the only admin writer of the row) names its own columns.
    expect(all).not.toMatch(/\bset\b[^;]*\bhistory_enabled\s*=|insert into public\.ops_settings\s*\([^)]*history_enabled/);
    const settings = definition(all, 'public.set_ops_settings');
    expect(settings).toContain(' insert into public.ops_settings(org_id,cutover_at,pay_locks_enabled,updated_by,updated_at)');
    expect(settings).toContain(' on conflict(org_id) do update set cutover_at=excluded.cutover_at,pay_locks_enabled=excluded.pay_locks_enabled,\n'
      + '  updated_by=excluded.updated_by,updated_at=excluded.updated_at');
    expect(settings).not.toContain('history_enabled');
    // The table stays SELECT-only for authenticated, and nothing grants a write on it.
    expect(all).toContain('grant select on public.ops_settings to authenticated;');
    expect(all).not.toMatch(/grant (?:all|[a-z, ]*(?:insert|update|delete))[a-z, ]* on (?:table )?public\.ops_settings/);
  });

  it('adds the run kind, window, as-of and version columns with their CHECKs, keeping 030000 and 120000 as they are', () => {
    expect(migration).toContain('alter table import_private.migration_runs\n'
      + " add column kind text not null default 'load' constraint migration_runs_kind_check check (kind in ('load','history')),\n"
      + ' add column history_from date,\n add column history_to date,\n add column as_of timestamptz,\n'
      + " add column parser_version text constraint migration_runs_parser_version_check check (parser_version ~ '^[A-Za-z0-9._-]{1,40}$'),\n"
      + " add column mapping_version text constraint migration_runs_mapping_version_check check (mapping_version ~ '^[A-Za-z0-9._-]{1,40}$'),\n"
      + ' alter column go_live drop not null,\n'
      + ' add constraint migration_run_kind_columns check (\n'
      + "  (kind='load' and go_live is not null and history_from is null and history_to is null and as_of is null\n"
      + '   and parser_version is null and mapping_version is null)\n'
      + "  or (kind='history' and go_live is null and parent_run_id is null and history_from is not null and history_to is not null\n"
      + '   and history_from<=history_to and as_of is not null and parser_version is not null and mapping_version is not null));');
    // Nothing of 030000 or 120000 is dropped or replaced; run_window stays NOT NULL.
    expect(migration).not.toMatch(/drop constraint|drop column|alter column (?!go_live drop not null)|create or replace function/);
    expect(strip(read('20261005120000_import_run_metadata.sql'))).toContain('alter table import_private.migration_runs add column parent_run_id uuid,');
    expect(strip(read('20260930030000_migration_runs.sql'))).toContain(" run_window text not null check (run_window ~ '^[A-Za-z0-9 _.:-]{1,40}$'),");
    // The Phase 1 inserts name no kind, so every run they open stays 'load'; the one insert that names it is H0b's
    // begin_history_run (20261024120000).
    expect([...all.matchAll(/insert into import_private\.migration_runs\([^)]*\bkind\b[^)]*\)/g)].map(match => match[0])).toEqual([
      'insert into import_private.migration_runs(org_id, created_by, plan_sha256, ref_key_fingerprint, files, go_live, run_window, kind,\n'
        + '   history_from, history_to, as_of, parser_version, mapping_version)']);
  });

  it('creates the tombstones private and final (no update, delete or truncate), keyed per school by the keyed ref', () => {
    expect(table('import_private.erased_refs')).toBe(' org_id uuid not null references public.orgs(id),\n'
      + " source_ref text not null check (source_ref ~ '^(reg|app|new|hst):[0-9a-f]{16}$'),\n"
      + " request text not null check (request ~ '^DR-[0-9]{4}-[0-9]{3}$'),\n"
      + ' erased_at timestamptz not null default now(),\n'
      + ' primary key (org_id, source_ref)');
    expect(migration).toContain('alter table import_private.erased_refs enable row level security;\n'
      + 'revoke all on import_private.erased_refs from public, anon, authenticated, service_role;');
    // One refusal function, the same fixed message, for all three: update and delete by row, truncate by statement.
    expect([...migration.matchAll(/create trigger ([a-z_]+) before ([a-z]+) on import_private\.erased_refs\n for each ([a-z]+) execute function ([a-z_.]+)\(\);/g)]
      .map(match => match.slice(1, 5).join(' '))).toEqual([
      'erased_refs_final update row import_private.reject_erased_ref_change',
      'erased_refs_no_delete delete row import_private.reject_erased_ref_change',
      'erased_refs_no_truncate truncate statement import_private.reject_erased_ref_change']);
    expect(migration.match(/ on import_private\.erased_refs\b/g)).toHaveLength(3 + 1);
    expect(bodyOf(definition(migration, 'import_private.reject_erased_ref_change'))).toBe("begin\n raise exception 'Tombstones are final' using errcode='55000';\n");
    // Nothing anywhere deletes, updates or truncates a tombstone.
    expect(all).not.toMatch(/(?:delete from|update|truncate)\s+(?:only\s+)?import_private\.erased_refs\b/);
  });

  it('pins both CHECK helpers whole: lesson tokens and the receipt counts', () => {
    expect(definition(migration, 'history_private.valid_lessons')).toBe(VALID_LESSONS.join('\n'));
    expect(definition(migration, 'history_private.valid_counts')).toBe(VALID_COUNTS.join('\n'));
    // Each helper is used by exactly one CHECK and never redefined.
    expect(migration.match(/history_private\.valid_lessons\(/g)).toHaveLength(3);
    expect(migration.match(/history_private\.valid_counts\(/g)).toHaveLength(3);
    // The counts keys of the document (6.1): seven groups, each with exactly its own keys.
    const groups = [...VALID_COUNTS.join('\n').matchAll(/\('([a-z]+)', array\[([^\]]*)\]\)/g)]
      .map(match => `${match[1]}: ${match[2].replace(/'/g, '').replace(/,/g, ' ')}`);
    expect(groups).toEqual(['classes: created existing', 'meetings: created existing', 'people: created linked existing',
      'aliases: created existing', 'reports: created existing', 'attendance: present absent unknown', 'notes: class comment']);
    expect(groups.map(group => group.split(':')[0])).toEqual([...SEVEN.matchAll(/'([a-z]+)'/g)].map(match => match[1]));
  });

  it('pins the people, class, meeting, report, attendance, note and receipt CHECKs of the document', () => {
    const people = table('history_private.people');
    expect(people).toContain(" source_ref text check (source_ref ~ '^(reg|app|hst):[0-9a-f]{16}$'),");
    expect(people).toContain(' constraint people_former_or_linked check ((profile_id is null) = (display_name is not null)),');
    expect(people).toContain(" constraint people_former_ref check (profile_id is not null or (source_ref is not null and source_ref ~ '^hst:')),");
    expect(people).toContain(' unique (org_id, profile_id),');
    expect(migration).toContain('create unique index people_source_ref on history_private.people(org_id, source_ref) where source_ref is not null;');
    // A normalised display name (2.7): code points, NFC, no control, zero-width, format or non-space whitespace
    // character, single spaces.
    expect(people).toContain(' display_name text check (char_length(display_name) between 1 and 100 and display_name is nfc normalized\n'
      + `  and display_name !~ '[${NAME_FORBIDDEN}]'\n`
      + "  and display_name !~ '^ | $|  '),");
    // The class refuses every format character the review named, each as an escape or inside an escaped range.
    const forbidden = (code: number) => [...NAME_FORBIDDEN.matchAll(/\\u([0-9a-f]{4})(?:-\\u([0-9a-f]{4}))?/g)]
      .some(match => code >= parseInt(match[1], 16) && code <= parseInt(match[2] ?? match[1], 16));
    for (const [from, to] of [[0x00ad, 0x00ad], [0x061c, 0x061c], [0x180e, 0x180e], [0x200b, 0x200f], [0x202a, 0x202e], [0x2060, 0x2064],
      [0x2066, 0x206f], [0xfeff, 0xfeff], [0x0001, 0x001f], [0x007f, 0x00a0]]) {
      for (let code = from; code <= to; code += 1) expect(forbidden(code), code.toString(16)).toBe(true);
    }
    // And still allows the plain space, Latin, Thai and the unassigned U+2065.
    for (const code of [0x0020, 0x0041, 0x00e9, 0x0e01, 0x0e4c, 0x2065]) expect(forbidden(code), code.toString(16)).toBe(false);
    expect(table('history_private.aliases')).toContain(" source_ref text not null check (source_ref ~ '^hst:[0-9a-f]{16}$'),");
    expect(table('history_private.aliases')).toContain(' unique (org_id, source_ref),');
    const classes = table('history_private.classes');
    expect(classes).toContain(" source_key text not null check (source_key ~ '^hc:[0-9a-f]{16}$'),");
    expect(classes).toContain(" code text check (code=btrim(code) and code=lower(code) and length(code) between 1 and 60 and code !~ '[[:cntrl:]]'),");
    expect(classes).toContain(' branch text check (branch=btrim(branch) and length(branch) between 1 and 60),');
    expect(classes).toContain(' constraint classes_current_or_code check (class_id is not null or code is not null),');
    expect(classes).toContain(' constraint classes_shape check ((class_id is not null and code is null and branch is null and starts_on is null and ends_on is null)\n'
      + '  or (class_id is null and code is not null and starts_on is not null and (ends_on is null or ends_on>=starts_on))),');
    expect(migration).toContain('create unique index classes_current on history_private.classes(org_id, class_id) where class_id is not null;');
    const meetings = table('history_private.meetings');
    expect(meetings).toContain(" source_key text not null check (source_key ~ '^hm:[0-9a-f]{16}$'),");
    expect(meetings).toContain(" kind text check (kind in ('private','group','weekly','intensive','intro','makeup','catchup')),");
    expect(strip(read('20260927020000_operations.sql'))).toContain(" kind text not null default 'weekly' check(kind in ('private','group','weekly','intensive','intro','makeup','catchup')),");
    expect(meetings).toContain(" constraint meetings_length check (ends_at>starts_at and ends_at-starts_at<=interval '8 hours'),");
    expect(meetings).toContain(" constraint meetings_whole_minutes check (date_trunc('minute', starts_at, 'UTC')=starts_at and date_trunc('minute', ends_at, 'UTC')=ends_at),");
    const reports = table('history_private.reports');
    expect(reports).toContain(" source_key text not null check (source_key ~ '^hr:[0-9a-f]{16}$'),");
    expect(reports).toContain(' author_erased boolean not null default false,');
    expect(reports).toContain(" submitted_at timestamptz check (date_trunc('second', submitted_at, 'UTC')=submitted_at),");
    expect(reports).toContain(' lessons text[] not null check (history_private.valid_lessons(lessons)),');
    expect(reports).toContain(' reported_present integer check (reported_present between 0 and 200),\n reported_total integer check (reported_total between 0 and 200),');
    expect(reports).toContain(" decision_sha256 text not null check (decision_sha256 ~ '^[0-9a-f]{64}$'),");
    expect(reports).toContain(' unique (meeting_id, author_person_id),');
    const lessons = definition(migration, 'history_private.valid_lessons');
    expect(lessons).toContain('pg_catalog.cardinality(p_lessons)<=20');
    expect(lessons).toContain('pg_catalog.char_length(t.token) not between 1 and 80 or t.token is not nfc normalized');
    expect(lessons).toContain(`or t.token ~ '^[${WHITESPACE}]'\n    or t.token ~ '[${WHITESPACE}]$')`);
    expect(table('history_private.attendance')).toContain(" status text not null check (status in ('present','absent','unknown')),");
    // A note body holds at least one character that is neither whitespace nor zero-width (U+200B-200D, U+2060).
    const notes = table('history_private.notes');
    expect(notes).toContain(" body text not null check (char_length(body) between 1 and 50000 and body is nfc normalized and body !~ '\\r'\n"
      + `  and body ~ '[^${NOT_CONTENT}]'),`);
    expect(NOT_CONTENT).toBe(WHITESPACE.replace(`${u('2000')}-${u('200a')}`, `${u('2000')}-${u('200d')}`).replace(u('205f'), u('205f') + u('2060')));
    expect(notes).toContain(' unique (report_id, person_id),');
    expect(migration).toContain('create unique index notes_class_note on history_private.notes(report_id) where person_id is null;');
    const batches = table('history_private.batches');
    expect(batches).toContain(' batch_no integer not null check (batch_no>=1),');
    expect(batches).toContain(" batch_sha256 text not null check (batch_sha256 ~ '^[0-9a-f]{64}$'),");
    // The key names, then the values: each count a non-negative whole JSON number (valid_counts, pinned whole above).
    expect(batches).toContain(" counts jsonb not null check (jsonb_typeof(counts)='object' and octet_length(counts::text)<=2048\n"
      + `  and counts ?& ${SEVEN}\n`
      + `  and counts-${SEVEN}='{}'::jsonb\n`
      + '  and history_private.valid_counts(counts)),');
    // Whitespace is always the explicit ECMAScript set, never a POSIX class, and the file is ASCII (every special
    // character is a regex escape).
    expect(migration).not.toMatch(/\[\[:space:\]\]|\\s/);
    expect(read(NAME)).toMatch(/^[\x09\x0a\x0d\x20-\x7e]*$/);
  });
});

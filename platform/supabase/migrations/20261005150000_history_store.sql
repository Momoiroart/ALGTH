-- History store, slice H0a (Claude; docs/proposals/HISTORY_FOUNDATION_H0.md revision 4: revision 3, a0486739, which the
-- Owner adopted with all 18 recommendations on 5 Oct 16:56, plus the H0a review fixes listed in its review baseline).
-- The write-once, admin-only store for the six months of class history, and the foundation pieces every later slice
-- needs. Nothing here writes a row: no function writes history (apply and the batch receipts' writer are H0b, undo H0c,
-- erasure and tombstone writes H0d, reads and their indexes H0e), and no statement touches a public table's rows.
-- Ordering: it needs 20261005120000_import_run_metadata installed first (parent_run_id, which the run-kind CHECK
-- names, and the receipts this builds on). It is independent of 20261005130000 and 20261005140000 (learning tables
-- only) and of GPT's 20261005174500 (the 'imported' teaching-log guard, decision 13: teaching_logs only): none of them
-- touches an object this file touches, and this file touches none of theirs.
--
-- 1. Schema history_private: people, aliases, classes, meetings, reports, attendance, notes and the batch receipts
--    (H0 2.2, 3, 4.2, 5, 6). No API role (anon, authenticated, service_role) may use the schema or any table in it:
--    schema and table privileges are revoked, RLS is on and there is no policy, as import_private and account_private.
--    Every link is a composite (org_id, x) foreign key, NO ACTION, so a cross-school id fails 23503 and no delete of a
--    profile, class, room, course or run can drop history without being counted (H0 4.2, 7). The one new FK to profiles
--    is people(org_id, profile_id): the staff allow-list of FKs that may block a delete grows from 15 to 16, and
--    purge_roster_pupil's catalog loop (20260930040000) covers it unchanged (a pupil linked from history stays 55000
--    'Purge blocked' until H0d). Six plain indexes support the foreign keys whose parent rows the later slices delete
--    (undo H0c, erasure H0d); the other link columns already lead a unique key.
-- 2. Final: a BEFORE UPDATE and a BEFORE TRUNCATE trigger on every history table refuse 55000 'History is final', the
--    pattern of the import receipts (20261005120000). Rows are deleted only by undo, erasure and purge_history_note
--    (later slices). The documented exceptions (H0 4.2):
--    - reports: the author erasure only. author_person_id non-NULL -> NULL together with author_erased false -> true,
--      every other column unchanged, and only while the transaction-local setting history.erasing_person equals the
--      old author_person_id. Only purge_history_person (H0d) sets it, and no API role can update the table at all.
--    - people: the link update of 2.6 exists only once link_history_person is built (Owner decision 2: with the
--      lifecycle slice). Until then people are final like the rest; that slice replaces the people trigger.
--    The UPDATE triggers are ENABLE ALWAYS, so they also fire under session_replication_role = replica. The TRUNCATE
--    triggers keep the default firing mode (origin and local): an existing QA test truncates in replica mode, and only
--    the database owner can set that role (a documented gap, H0 7).
-- 3. import_private.erased_refs: erasure tombstones (H0 7), created here, before any history run, so that every erasure
--    path can write them. No grants; RLS on; final (no update, delete or truncate: 55000 'Tombstones are final'). Its
--    UPDATE and DELETE triggers are ENABLE ALWAYS; its TRUNCATE trigger keeps the default mode, as above.
-- 4. migration_runs: kind ('load' default, or 'history'), the history window (Bangkok dates), as_of, and the parser and
--    mapping versions. A history run has all five, no parent and no go_live; a load run has none of them (H0 6). The
--    columns and constraints of 20260930030000 and 20261005120000 stay as they are, except that go_live may be NULL,
--    for history runs only. run_window stays NOT NULL for both kinds (begin_history_run, H0b, gives it a value).
-- 5. ops_settings.history_enabled, default false, changed by owner SQL only, like imports_enabled (H0 6, Owner decision
--    17). set_ops_settings (20260930020000) names its columns and never touches it, and no function writes it:
--      enable:  update public.ops_settings set history_enabled = true, updated_at = now() where org_id = '<school>';
--      disable: update public.ops_settings set history_enabled = false, updated_at = now() where org_id = '<school>';
--    A school with no ops_settings row has no cutover, so H0b's begin refuses it anyway ('Cutover not set').
--
-- Text rules in the CHECKs (H0 2.7, 6.1): a character is a code point (char_length); the ECMAScript whitespace set
-- (U+0009-000D, U+0020, U+00A0, U+1680, U+2000-200A, U+2028, U+2029, U+202F, U+205F, U+3000, U+FEFF) is spelled out
-- with \u escapes, never [[:space:]]; a normalised name holds no control, zero-width (U+200B-200D, U+2060, U+FEFF),
-- format (U+00AD, U+061C, U+180E, U+200E, U+200F, U+202A-202E, U+2061-2064, U+2066-206F) or non-space whitespace
-- character, no leading, trailing or double space, and is NFC. A note body needs one character that is neither
-- whitespace nor zero-width (U+200B-200D, U+2060; U+FEFF is whitespace already). Meeting times are whole minutes and
-- submitted_at whole seconds; the database checks them and never rounds. Error contract (K21): fixed messages, never a
-- row value.

-- 1. The schema. No API role may use it.
create schema history_private;
revoke all on schema history_private from public, anon, authenticated, service_role;

-- People (2.2): a former person (no profile, a display name, an hst: ref) or a linked person (an existing profile of the
-- school, no name: the name is always read from profiles). No role column, no login, no Auth user.
create table history_private.people (
 org_id uuid not null,
 id uuid primary key default gen_random_uuid(),
 run_id uuid not null,
 source_ref text check (source_ref ~ '^(reg|app|hst):[0-9a-f]{16}$'),
 profile_id uuid,
 display_name text check (char_length(display_name) between 1 and 100 and display_name is nfc normalized
  and display_name !~ '[\u0001-\u001f\u007f-\u009f\u00a0\u00ad\u061c\u1680\u180e\u2000-\u200f\u2028-\u202f\u205f\u2060-\u2064\u2066-\u206f\u3000\ufeff]'
  and display_name !~ '^ | $|  '),
 created_at timestamptz not null default now(),
 unique (org_id, id),
 unique (org_id, profile_id),
 constraint people_former_or_linked check ((profile_id is null) = (display_name is not null)),
 -- A former person always carries an hst: ref (Owner decision 15); a linked one reg:/app:, NULL, or the hst: it kept.
 constraint people_former_ref check (profile_id is not null or (source_ref is not null and source_ref ~ '^hst:')),
 foreign key (org_id, run_id) references import_private.migration_runs(org_id, id),
 foreign key (org_id, profile_id) references public.profiles(org_id, id)
);
create unique index people_source_ref on history_private.people(org_id, source_ref) where source_ref is not null;

-- Aliases (2.2, 2.7): the other hst: spellings merged into a person; run_id is the run that added the alias, which can be
-- later than the person's run. Apply (H0b) keeps an hst: ref unique across people and aliases together and at most 20
-- aliases per person over all runs; the table itself keeps an alias unique per school.
create table history_private.aliases (
 org_id uuid not null,
 id uuid primary key default gen_random_uuid(),
 run_id uuid not null,
 source_ref text not null check (source_ref ~ '^hst:[0-9a-f]{16}$'),
 person_id uuid not null,
 unique (org_id, id),
 unique (org_id, source_ref),
 foreign key (org_id, run_id) references import_private.migration_runs(org_id, id),
 foreign key (org_id, person_id) references history_private.people(org_id, id)
);

-- Classes (4.2, 4.3): a current class (class_id set; code, branch and dates NULL) or an ended class (no class_id; the
-- canonical code, the branch or NULL when unknown, never ''; starts_on is the admin-confirmed anchor; ends_on NULL or
-- confirmed). code and branch follow classes_code_check and classes_branch_check (20260930010000). Reused public rows
-- are referenced, never written.
create table history_private.classes (
 org_id uuid not null,
 id uuid primary key default gen_random_uuid(),
 run_id uuid not null,
 source_key text not null check (source_key ~ '^hc:[0-9a-f]{16}$'),
 class_id uuid,
 code text check (code=btrim(code) and code=lower(code) and length(code) between 1 and 60 and code !~ '[[:cntrl:]]'),
 branch text check (branch=btrim(branch) and length(branch) between 1 and 60),
 course_id uuid,
 starts_on date,
 ends_on date,
 unique (org_id, id),
 unique (org_id, source_key),
 constraint classes_current_or_code check (class_id is not null or code is not null),
 constraint classes_shape check ((class_id is not null and code is null and branch is null and starts_on is null and ends_on is null)
  or (class_id is null and code is not null and starts_on is not null and (ends_on is null or ends_on>=starts_on))),
 foreign key (org_id, run_id) references import_private.migration_runs(org_id, id),
 foreign key (org_id, class_id) references public.classes(org_id, id),
 foreign key (org_id, course_id) references public.operational_courses(org_id, id)
);
create unique index classes_current on history_private.classes(org_id, class_id) where class_id is not null;

-- Meetings (4.2): no status, teacher, pay kind, round or cancel reason, and no exclusion constraint (old overlaps are
-- history's to keep; the live tables keep theirs). At most 8 hours, the sessions cap; whole minutes. kind is NULL
-- (unknown) or a sessions.kind value (20260927020000).
create table history_private.meetings (
 org_id uuid not null,
 id uuid primary key default gen_random_uuid(),
 run_id uuid not null,
 source_key text not null check (source_key ~ '^hm:[0-9a-f]{16}$'),
 history_class_id uuid not null,
 starts_at timestamptz not null,
 ends_at timestamptz not null,
 room_id uuid,
 kind text check (kind in ('private','group','weekly','intensive','intro','makeup','catchup')),
 unique (org_id, id),
 unique (org_id, source_key),
 constraint meetings_length check (ends_at>starts_at and ends_at-starts_at<=interval '8 hours'),
 constraint meetings_whole_minutes check (date_trunc('minute', starts_at, 'UTC')=starts_at and date_trunc('minute', ends_at, 'UTC')=ends_at),
 foreign key (org_id, run_id) references import_private.migration_runs(org_id, id),
 foreign key (org_id, history_class_id) references history_private.classes(org_id, id),
 foreign key (org_id, room_id) references public.rooms(org_id, id)
);

-- Lesson tokens (4.2, 6.1): historical text, not lesson IDs. At most 20, each 1-80 characters, trimmed (no leading or
-- trailing ECMAScript whitespace), NFC, no control character; a one-dimensional array from 1, or empty. Used by the
-- reports CHECK only (a CHECK cannot hold a subquery).
create function history_private.valid_lessons(p_lessons text[]) returns boolean
language sql immutable set search_path=pg_catalog as $$
 select p_lessons is not null and pg_catalog.cardinality(p_lessons)<=20
  and (pg_catalog.cardinality(p_lessons)=0
   or (pg_catalog.array_ndims(p_lessons)=1 and pg_catalog.array_lower(p_lessons, 1)=1))
  and not exists(select 1 from pg_catalog.unnest(p_lessons) t(token)
   where t.token is null or pg_catalog.char_length(t.token) not between 1 and 80 or t.token is not nfc normalized
    or t.token ~ '[\u0001-\u001f\u007f-\u009f]'
    or t.token ~ '^[\u0009-\u000d\u0020\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]'
    or t.token ~ '[\u0009-\u000d\u0020\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]$')
$$;

-- Reports (2.5, 4.2): the author is a history person (a former teacher, or a linked current one), never a profile column,
-- so no log_read path opens. NULL only after an author erasure. Reported totals are kept as parsed and never forced to
-- agree with the matched attendance (3).
create table history_private.reports (
 org_id uuid not null,
 id uuid primary key default gen_random_uuid(),
 run_id uuid not null,
 source_key text not null check (source_key ~ '^hr:[0-9a-f]{16}$'),
 meeting_id uuid not null,
 author_person_id uuid,
 author_erased boolean not null default false,
 submitted_at timestamptz check (date_trunc('second', submitted_at, 'UTC')=submitted_at),
 lessons text[] not null check (history_private.valid_lessons(lessons)),
 reported_present integer check (reported_present between 0 and 200),
 reported_total integer check (reported_total between 0 and 200),
 decision_sha256 text not null check (decision_sha256 ~ '^[0-9a-f]{64}$'),
 unique (org_id, id),
 unique (org_id, source_key),
 unique (meeting_id, author_person_id),
 constraint reports_author check (author_person_id is not null or author_erased),
 constraint reports_author_erased check (author_person_id is null or not author_erased),
 foreign key (org_id, run_id) references import_private.migration_runs(org_id, id),
 foreign key (org_id, meeting_id) references history_private.meetings(org_id, id),
 foreign key (org_id, author_person_id) references history_private.people(org_id, id)
);

-- Attendance (3): independent of today's roster (no link to class_members). One confirmed person at most once per
-- report. Blank, unknown or conflicting source values are 'unknown', never 'absent'. The table has no id; its
-- (org_id, report_id, person_id) key is the school-scoped key a pupil's comment points at.
create table history_private.attendance (
 org_id uuid not null,
 report_id uuid not null,
 person_id uuid not null,
 status text not null check (status in ('present','absent','unknown')),
 primary key (report_id, person_id),
 unique (org_id, report_id, person_id),
 foreign key (org_id, report_id) references history_private.reports(org_id, id),
 foreign key (org_id, person_id) references history_private.people(org_id, id)
);

-- Notes (5): the report's class note (person_id NULL) or a pupil's comment (the attendance row must exist). Kept in full,
-- 1-50,000 characters, NFC; line ends are LF (CRLF and lone CR become LF before hashing, 6.1); never only whitespace
-- and zero-width characters (a blank cell is null, 6.1).
create table history_private.notes (
 org_id uuid not null,
 id uuid primary key default gen_random_uuid(),
 report_id uuid not null,
 person_id uuid,
 body text not null check (char_length(body) between 1 and 50000 and body is nfc normalized and body !~ '\r'
  and body ~ '[^\u0009-\u000d\u0020\u00a0\u1680\u2000-\u200d\u2028\u2029\u202f\u205f\u2060\u3000\ufeff]'),
 unique (org_id, id),
 unique (report_id, person_id),
 foreign key (org_id, report_id) references history_private.reports(org_id, id),
 foreign key (org_id, report_id, person_id) references history_private.attendance(org_id, report_id, person_id)
);
create unique index notes_class_note on history_private.notes(report_id) where person_id is null;

-- Batch receipts (6, 6.1): one per applied batch of a history run, written by apply_history_batch (H0b) only; a replay
-- returns the stored counts. Final, as the import receipts are. batch_no counts from 1 per run; counts is the 6.1
-- counts object, with exactly its seven keys. valid_counts checks the values: each of the seven is an object with
-- exactly its own 6.1 keys, and each of those is a JSON number written as a whole number from 0 to 999,999,999 (a
-- string, a fraction, a negative, null or a missing or extra key fails). It never raises: a value of another JSON type
-- is refused before any operator that would. Used by the batches CHECK only (a CHECK cannot hold a subquery).
create function history_private.valid_counts(p_counts jsonb) returns boolean
language sql immutable set search_path=pg_catalog as $$
 select p_counts is not null and not exists(select 1 from (values
    ('classes', array['created','existing']), ('meetings', array['created','existing']),
    ('people', array['created','linked','existing']), ('aliases', array['created','existing']),
    ('reports', array['created','existing']), ('attendance', array['present','absent','unknown']),
    ('notes', array['class','comment'])) g(name, keys)
   where case when pg_catalog.jsonb_typeof(p_counts)='object' and pg_catalog.jsonb_typeof(p_counts->g.name)='object'
    then (p_counts->g.name)-g.keys<>'{}'::pg_catalog.jsonb
     or exists(select 1 from pg_catalog.unnest(g.keys) k(key)
      where pg_catalog.jsonb_typeof((p_counts->g.name)->k.key) is distinct from 'number'
       or ((p_counts->g.name)->>k.key) !~ '^(0|[1-9][0-9]{0,8})$')
    else true end)
$$;

create table history_private.batches (
 org_id uuid not null,
 run_id uuid not null,
 batch_no integer not null check (batch_no>=1),
 batch_sha256 text not null check (batch_sha256 ~ '^[0-9a-f]{64}$'),
 counts jsonb not null check (jsonb_typeof(counts)='object' and octet_length(counts::text)<=2048
  and counts ?& array['classes','meetings','people','aliases','reports','attendance','notes']
  and counts-array['classes','meetings','people','aliases','reports','attendance','notes']='{}'::jsonb
  and history_private.valid_counts(counts)),
 primary key (run_id, batch_no),
 foreign key (org_id, run_id) references import_private.migration_runs(org_id, id)
);

alter table history_private.people enable row level security;
alter table history_private.aliases enable row level security;
alter table history_private.classes enable row level security;
alter table history_private.meetings enable row level security;
alter table history_private.reports enable row level security;
alter table history_private.attendance enable row level security;
alter table history_private.notes enable row level security;
alter table history_private.batches enable row level security;
revoke all on history_private.people, history_private.aliases, history_private.classes, history_private.meetings,
 history_private.reports, history_private.attendance, history_private.notes, history_private.batches
 from public, anon, authenticated, service_role;

-- Indexes for the foreign keys whose parent rows are deleted later (undo H0c, erasure H0d): without them each parent
-- delete scans the child table. An id is unique on its own, so the id column alone is enough. The other link columns
-- already lead a unique key or the primary key (reports.meeting_id, attendance and notes report_id, people.profile_id
-- and classes.class_id through their (org_id, x) keys); run_id is left to H0c, which deletes by run.
create index attendance_person on history_private.attendance(person_id);
create index reports_author_person on history_private.reports(author_person_id) where author_person_id is not null;
create index aliases_person on history_private.aliases(person_id);
create index meetings_history_class on history_private.meetings(history_class_id);
create index meetings_room on history_private.meetings(room_id) where room_id is not null;
create index classes_course on history_private.classes(course_id) where course_id is not null;

-- 2. Final. One refusal for every table; reports allow the one author-erasure transition (4.2).
create function history_private.reject_history_change() returns trigger
language plpgsql set search_path=pg_catalog as $$
begin
 raise exception 'History is final' using errcode='55000';
end $$;

create function history_private.guard_report_change() returns trigger
language plpgsql set search_path=pg_catalog as $$
begin
 -- Every column but the two is compared through the whole row, so a column added later is final too. An unset or
 -- empty setting never matches (NULL never grants).
 if old.author_person_id is not null and new.author_person_id is null and not old.author_erased and new.author_erased
    and pg_catalog.to_jsonb(new)-'author_person_id'::pg_catalog.text-'author_erased'::pg_catalog.text
     = pg_catalog.to_jsonb(old)-'author_person_id'::pg_catalog.text-'author_erased'::pg_catalog.text
    and pg_catalog.current_setting('history.erasing_person', true) collate pg_catalog."C" = old.author_person_id::pg_catalog.text then
  return new;
 end if;
 raise exception 'History is final' using errcode='55000';
end $$;

create trigger people_final before update on history_private.people
 for each row execute function history_private.reject_history_change();
create trigger people_no_truncate before truncate on history_private.people
 for each statement execute function history_private.reject_history_change();
create trigger aliases_final before update on history_private.aliases
 for each row execute function history_private.reject_history_change();
create trigger aliases_no_truncate before truncate on history_private.aliases
 for each statement execute function history_private.reject_history_change();
create trigger classes_final before update on history_private.classes
 for each row execute function history_private.reject_history_change();
create trigger classes_no_truncate before truncate on history_private.classes
 for each statement execute function history_private.reject_history_change();
create trigger meetings_final before update on history_private.meetings
 for each row execute function history_private.reject_history_change();
create trigger meetings_no_truncate before truncate on history_private.meetings
 for each statement execute function history_private.reject_history_change();
create trigger reports_final before update on history_private.reports
 for each row execute function history_private.guard_report_change();
create trigger reports_no_truncate before truncate on history_private.reports
 for each statement execute function history_private.reject_history_change();
create trigger attendance_final before update on history_private.attendance
 for each row execute function history_private.reject_history_change();
create trigger attendance_no_truncate before truncate on history_private.attendance
 for each statement execute function history_private.reject_history_change();
create trigger notes_final before update on history_private.notes
 for each row execute function history_private.reject_history_change();
create trigger notes_no_truncate before truncate on history_private.notes
 for each statement execute function history_private.reject_history_change();
create trigger batches_final before update on history_private.batches
 for each row execute function history_private.reject_history_change();
create trigger batches_no_truncate before truncate on history_private.batches
 for each statement execute function history_private.reject_history_change();
-- ENABLE ALWAYS: the UPDATE refusals also fire under session_replication_role = replica. The *_no_truncate triggers are
-- left at the default mode on purpose (an existing QA test truncates in replica mode; owner-only, a documented gap).
alter table history_private.people enable always trigger people_final;
alter table history_private.aliases enable always trigger aliases_final;
alter table history_private.classes enable always trigger classes_final;
alter table history_private.meetings enable always trigger meetings_final;
alter table history_private.reports enable always trigger reports_final;
alter table history_private.attendance enable always trigger attendance_final;
alter table history_private.notes enable always trigger notes_final;
alter table history_private.batches enable always trigger batches_final;
revoke all on function history_private.valid_lessons(text[]), history_private.valid_counts(jsonb),
 history_private.reject_history_change(), history_private.guard_report_change()
 from public, anon, authenticated, service_role;

-- 3. Erasure tombstones (7): the keyed refs of every erased person, so no later load or history run brings them back.
-- Written by purge_roster_pupil in request mode and by purge_history_person (H0d); read by apply (H0b) and, recommended,
-- by record_people_without_login and link_person_ref. A tombstone is never updated or deleted (a row trigger each).
create table import_private.erased_refs (
 org_id uuid not null references public.orgs(id),
 source_ref text not null check (source_ref ~ '^(reg|app|new|hst):[0-9a-f]{16}$'),
 request text not null check (request ~ '^DR-[0-9]{4}-[0-9]{3}$'),
 erased_at timestamptz not null default now(),
 primary key (org_id, source_ref)
);
alter table import_private.erased_refs enable row level security;
revoke all on import_private.erased_refs from public, anon, authenticated, service_role;

create function import_private.reject_erased_ref_change() returns trigger
language plpgsql set search_path=pg_catalog as $$
begin
 raise exception 'Tombstones are final' using errcode='55000';
end $$;
create trigger erased_refs_final before update on import_private.erased_refs
 for each row execute function import_private.reject_erased_ref_change();
create trigger erased_refs_no_delete before delete on import_private.erased_refs
 for each row execute function import_private.reject_erased_ref_change();
create trigger erased_refs_no_truncate before truncate on import_private.erased_refs
 for each statement execute function import_private.reject_erased_ref_change();
-- ENABLE ALWAYS for the row triggers, as for history; erased_refs_no_truncate keeps the default mode for the same reason.
alter table import_private.erased_refs enable always trigger erased_refs_final;
alter table import_private.erased_refs enable always trigger erased_refs_no_delete;
revoke all on function import_private.reject_erased_ref_change() from public, anon, authenticated, service_role;

-- 4. Run kind (6). The Phase 1 functions insert without naming kind, so every run they open stays 'load'. H0b teaches
-- them the kind ('History run' / 'Load run'); until then nothing opens a history run.
alter table import_private.migration_runs
 add column kind text not null default 'load' constraint migration_runs_kind_check check (kind in ('load','history')),
 add column history_from date,
 add column history_to date,
 add column as_of timestamptz,
 add column parser_version text constraint migration_runs_parser_version_check check (parser_version ~ '^[A-Za-z0-9._-]{1,40}$'),
 add column mapping_version text constraint migration_runs_mapping_version_check check (mapping_version ~ '^[A-Za-z0-9._-]{1,40}$'),
 alter column go_live drop not null,
 add constraint migration_run_kind_columns check (
  (kind='load' and go_live is not null and history_from is null and history_to is null and as_of is null
   and parser_version is null and mapping_version is null)
  or (kind='history' and go_live is null and parent_run_id is null and history_from is not null and history_to is not null
   and history_from<=history_to and as_of is not null and parser_version is not null and mapping_version is not null));

-- 5. History switch (6, Owner decision 17): owner SQL only, off by default.
alter table public.ops_settings add column history_enabled boolean not null default false;
comment on column public.ops_settings.history_enabled is
 'History import switch (H0 6, Owner decision 17). Owner SQL only; no function writes it. Default false. Begin and apply refuse while it is false; undo and erasure do not check it.';

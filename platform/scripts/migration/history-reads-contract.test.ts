import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Builder source contract for the history reads, slice H0e (20261024140000; docs/proposals/HISTORY_FOUNDATION_H0.md
// revision 6, sections 3, 5, 7, 9 and 10.1, and Claude's 24 Oct 12:33 START). It does not execute SQL: Relief owns the
// pgTAP cases (anon, service_role, student, parent, teacher, frozen, roster_only, other-school and aal1-admin callers
// denied; per-meeting counts; keysets stable under inserts) and the scale run. It pins the seven signatures, privileges,
// the gate before any argument, the refusal texts, the limits, previews only outside history_note, and no write.
const directory = new URL('../../supabase/migrations/', import.meta.url);
// Checkouts with core.autocrlf write CRLF; the contract is about the SQL, not the line ends.
const read = (name: string) => readFileSync(new URL(name, directory), 'utf8').replace(/\r\n/g, '\n');
const strip = (text: string) => text.replace(/--[^\n]*/g, '');
const code = (text: string) => strip(text).split('\n').filter(line => line.trim() !== '').join('\n');
const files = readdirSync(directory).filter(name => name.endsWith('.sql')).sort();
const NAME = '20261024140000_history_reads.sql';
const migration = code(read(NAME));
const fn = (name: string) => {
  const found = migration.match(new RegExp(`create function ${name.replace('.', '\\.')}\\([\\s\\S]*?(?:end )?\\$\\$;`))?.[0];
  if (!found) throw new Error(`Function missing: ${name}`);
  return found;
};
const raises = (source: string) => [...source.matchAll(/raise exception ([^;]*);/g)].map(match => match[1]);
const r = (message: string, state: string) => `'${message}' using errcode='${state}'`;
const INVALID = r('Invalid history read', '22023');
const DENIED = r('Admin access denied', '42501');

const READS: [string, string][] = [
  ['public.history_class_page', '(p_q text, p_branch text, p_after jsonb, p_limit integer) returns jsonb'],
  ['public.history_meeting_page', '(p_from date, p_to date, p_class uuid, p_branch text, p_after_starts timestamptz,\n p_after_id uuid, p_limit integer) returns jsonb'],
  ['public.history_meeting', '(p_meeting uuid) returns jsonb'],
  ['public.history_note', '(p_note uuid) returns jsonb'],
  ['public.history_person_page', '(p_q text, p_after jsonb, p_limit integer) returns jsonb'],
  ['public.history_person', '(p_person uuid, p_after_starts timestamptz, p_after_id uuid, p_limit integer) returns jsonb'],
  ['public.history_month_counts', '(p_from date, p_to date) returns jsonb'],
];
const SIGNATURES = 'public.history_class_page(text,text,jsonb,integer),\n public.history_meeting_page(date,date,uuid,text,timestamptz,uuid,integer), public.history_meeting(uuid),\n'
  + ' public.history_note(uuid), public.history_person_page(text,jsonb,integer),\n'
  + ' public.history_person(uuid,timestamptz,uuid,integer), public.history_month_counts(date,date)\n';
const HELPERS = ['history_private.require_reader()', 'history_private.valid_query(text)', 'history_private.valid_branch_filter(text)',
  'history_private.valid_range(date,date)', 'history_private.valid_cursor(jsonb,text)', 'history_private.note_preview(uuid,text)',
  'history_private.meeting_counts(uuid,uuid)', 'history_private.person_meetings(uuid,uuid)', 'history_private.class_item(uuid,uuid)',
  'history_private.meeting_item(uuid,uuid)', 'history_private.person_item(uuid,uuid)'];
const PAGES = ['public.history_class_page', 'public.history_meeting_page', 'public.history_person_page', 'public.history_person'];
const RANK = "case %s.status when 'present' then 3 when 'absent' then 2 else 1 end";

describe('history reads, H0e (static contract, not DB evidence)', () => {
  it('sorts after H0b and H0c, alone at its timestamp, in ASCII', () => {
    for (const earlier of ['20261005150000_history_store.sql', '20261024120000_history_apply.sql', '20261024130000_history_undo.sql']) {
      expect(files.indexOf(earlier), earlier).toBeGreaterThan(-1);
      expect(files.indexOf(NAME)).toBeGreaterThan(files.indexOf(earlier));
    }
    expect(files.filter(name => name.startsWith('20261024140000'))).toEqual([NAME]);
    expect(read(NAME)).toMatch(/^[\x09\x0a\x0d\x20-\x7e]*$/);
  });

  it('defines the seven reads with the START signatures, stable definers on pg_catalog, for authenticated only', () => {
    for (const [name, signature] of READS) {
      expect(fn(name).split('\n$$')[0].split('\nlanguage ')[0], name).toBe(`create function ${name}${signature}`);
      expect(fn(name), name).toContain('\nlanguage plpgsql stable security definer set search_path=pg_catalog as $$\n');
    }
    expect(migration).toContain(`revoke all on function ${SIGNATURES} from public, anon, authenticated, service_role;`);
    expect(migration).toContain(`grant execute on function ${SIGNATURES} to authenticated;`);
    expect([...migration.matchAll(/\bgrant\b/g)]).toHaveLength(1);
    expect(migration).not.toMatch(/grant [^;]*(?:schema|table|sequence)/);
    const revoked = migration.match(/revoke all on function history_private\.require_reader[\s\S]*?from public, anon, authenticated, service_role;/)?.[0] ?? '';
    for (const helper of HELPERS) expect(revoked.replace(/\s+/g, ' '), helper).toContain(helper);
    // Every function sets search_path=pg_catalog; only the gate and the seven reads are definers; nothing is volatile.
    const created = [...migration.matchAll(/create function ([a-z_.]+)\([^$]*?\n(language [^\n]*)/g)];
    expect(created.map(([, name]) => name).sort()).toEqual([...READS.map(([name]) => name), ...HELPERS.map(helper => helper.split('(')[0])].sort());
    for (const [, name, language] of created) expect(language, name).toMatch(/^language (?:sql|plpgsql) (?:immutable|stable) (?:security definer )?set search_path=pg_catalog as \$\$$/);
    expect(created.filter(([, , language]) => language.includes('security definer')).map(([, name]) => name))
      .toEqual(['history_private.require_reader', ...READS.map(([name]) => name)]);
    // No backslash anywhere, so no function needs standard_conforming_strings.
    expect(migration).not.toContain('\\');
  });

  it('checks an active admin of current_org() at aal2 first, before any argument, and never the switch', () => {
    expect(fn('history_private.require_reader')).toBe('create function history_private.require_reader() returns uuid\n'
      + 'language plpgsql stable security definer set search_path=pg_catalog as $$\n'
      + 'declare v_org pg_catalog.uuid := public.current_org();\nbegin\n'
      + " if (auth.uid() is not null and v_org is not null and public.has_role('admin', v_org)\n"
      + `     and (auth.jwt()->>'aal') collate pg_catalog."C" = 'aal2') is not true then\n  raise exception ${DENIED}; end if;\n`
      + ' return v_org;\nend $$;');
    // current_org() is the active profile's school (foundation): frozen and roster-only callers have none.
    expect(read('20260926010000_foundation.sql')).toContain("select p.org_id from public.profiles p where p.id=auth.uid() and p.status='active'");
    for (const [name] of READS) {
      expect(fn(name), name).toMatch(/\ndeclare(?:\n | )v_org pg_catalog\.uuid := history_private\.require_reader\(\);/);
      expect(raises(fn(name))[0], name).toBe(INVALID);
    }
    expect(migration).not.toMatch(/history_enabled|require_history_on|require_history_admin/);
  });

  it('refuses with exactly the two documented texts, arguments before ids, and no error carries a value', () => {
    expect(raises(fn('public.history_class_page'))).toEqual([INVALID]);
    expect(raises(fn('public.history_meeting_page'))).toEqual([INVALID, DENIED]);
    expect(raises(fn('public.history_meeting'))).toEqual([INVALID, DENIED]);
    expect(raises(fn('public.history_note'))).toEqual([INVALID, DENIED]);
    expect(raises(fn('public.history_person_page'))).toEqual([INVALID]);
    expect(raises(fn('public.history_person'))).toEqual([INVALID, DENIED]);
    expect(raises(fn('public.history_month_counts'))).toEqual([INVALID]);
    for (const raise of raises(migration)) expect([INVALID, DENIED]).toContain(raise);
    expect(migration).not.toMatch(/\braise (?:notice|warning|info|log|debug)\b|\bdetail\s*=|\bhint\s*=|%/);
  });

  it('bounds every call: limits 1-100, searches, branches, half cursors, ranges of at most 400 days', () => {
    for (const name of PAGES) {
      expect(fn(name), name).toContain('(p_limit between 1 and 100) is not true');
      expect(fn(name), name).toContain(' limit p_limit+1),');
      expect(fn(name), name).toContain('filter (where x.n<=p_limit)');
    }
    for (const name of ['public.history_class_page', 'public.history_person_page']) expect(fn(name)).toContain('history_private.valid_query(p_q) is not true');
    expect(fn('public.history_class_page')).toContain("history_private.valid_cursor(p_after, 'code') is not true");
    expect(fn('public.history_person_page')).toContain("history_private.valid_cursor(p_after, 'name') is not true");
    for (const name of ['public.history_meeting_page', 'public.history_person']) expect(fn(name)).toContain('(p_after_starts is null)<>(p_after_id is null)');
    for (const name of ['public.history_meeting_page', 'public.history_month_counts']) expect(fn(name)).toContain('history_private.valid_range(p_from, p_to) is not true');
    expect(fn('history_private.valid_query')).toContain("p_q is null or (pg_catalog.char_length(p_q)<=60 and p_q !~ '[[:cntrl:]]')");
    expect(fn('history_private.valid_branch_filter')).toContain('p_branch is null or coalesce(history_private.valid_branch(p_branch), false)');
    expect(fn('history_private.valid_range')).toContain(" select case when p_from is null or p_to is null then false\n"
      + "  when p_from<'2000-01-01'::pg_catalog.date or p_to>'2099-12-31'::pg_catalog.date then false\n"
      + '  else p_from<=p_to and p_to-p_from<400 end');
    expect(fn('history_private.valid_cursor')).toContain("when history_private.exact_keys(p_cursor, array[p_key, 'id']) is not true then false");
    expect(fn('history_private.valid_cursor')).toContain("pg_catalog.jsonb_typeof(p_cursor->'id')='string' and history_private.wire_uuid_or_null(p_cursor->'id')");
    // Bangkok dates: from 00:00+07 up to the start of the day after p_to.
    for (const name of ['public.history_meeting_page', 'public.history_month_counts']) {
      expect(fn(name)).toContain(" v_from := pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, p_from::pg_catalog.timestamp);\n"
        + " v_to := pg_catalog.timezone('Asia/Bangkok'::pg_catalog.text, (p_to+1)::pg_catalog.timestamp);");
      expect(fn(name)).toContain('m.starts_at>=v_from and m.starts_at<v_to');
    }
  });

  it('pages by stable keysets in "C" and returns {rows, next}', () => {
    expect(fn('public.history_class_page')).toContain("(coalesce(k.code, c.code, '') collate pg_catalog.\"C\", k.id)>(v_key collate pg_catalog.\"C\", v_id)");
    expect(fn('public.history_person_page')).toContain("(coalesce(p.display_name, pr.display_name, '') collate pg_catalog.\"C\", p.id)>(v_key collate pg_catalog.\"C\", v_id)");
    expect(fn('public.history_meeting_page')).toContain('(m.starts_at, m.id)>(p_after_starts, p_after_id)');
    expect(fn('public.history_person')).toContain('(m.starts_at, m.id)>(p_after_starts, p_after_id)');
    for (const [name, cursor] of [['public.history_class_page', "'code', x.key, 'id', x.id"], ['public.history_person_page', "'name', x.key, 'id', x.id"],
      ['public.history_meeting_page', "'starts_at', x.starts_at, 'id', x.id"], ['public.history_person', "'starts_at', x.starts_at, 'id', x.meeting_id"]]) {
      expect(fn(name), name).toContain(`'next', case when pg_catalog.max(x.n)>p_limit\n   then (pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(${cursor})) filter (where x.n=p_limit))->0 end)`);
      expect(fn(name), name).toContain("'rows', coalesce(pg_catalog.jsonb_agg(");
    }
  });

  it('shows notes as previews everywhere but history_note, the only read of a full body', () => {
    expect(fn('history_private.note_preview')).toContain("pg_catalog.jsonb_build_object('id', p_note,\n"
      + "  'preview', pg_catalog.substr(p_body, 1, 160), 'length', pg_catalog.char_length(p_body)) end");
    const bodies = (source: string) => [...source.replace(/history_private\.note_preview\(n\.id, n\.body\)/g, '').matchAll(/\bn\.body\b/g)].length;
    for (const [name] of READS.filter(([name]) => name !== 'public.history_note')) expect(bodies(fn(name)), name).toBe(0);
    for (const helper of HELPERS) expect(bodies(fn(helper.split('(')[0])), helper).toBe(0);
    expect(fn('public.history_note')).toContain("'kind', case when n.person_id is null then 'class' else 'comment' end, 'body', n.body)");
  });

  it('counts per meeting with one precedence everywhere: present, then absent, then unknown', () => {
    expect(fn('history_private.meeting_counts')).toContain(`pg_catalog.max(${RANK.replace('%s', 'att')}) as rank`);
    expect(fn('history_private.person_meetings')).toContain(`select t.meeting_id, ${RANK.replace('%s', 'a')} as rank, false as authored`);
    expect(fn('history_private.person_meetings')).toContain("case pg_catalog.max(x.rank) when 3 then 'present' when 2 then 'absent' when 1 then 'unknown' end");
    expect(fn('public.history_month_counts')).toContain(`a.person_id, ${RANK.replace('%s', 'a')} as rank`);
    expect(fn('public.history_month_counts')).toContain('group by att.month, att.meeting_id, att.person_id');
    expect(fn('history_private.meeting_counts')).toContain('(select pg_catalog.max(rep.reported_present) from rep)');
    expect(fn('history_private.meeting_counts')).toContain('(select pg_catalog.max(rep.reported_total) from rep)');
    // Every month of the range is listed, empty ones too.
    expect(fn('public.history_month_counts')).toContain("from pg_catalog.generate_series(pg_catalog.date_trunc('month', p_from::pg_catalog.timestamp), p_to::pg_catalog.timestamp,");
    expect(fn('public.history_month_counts')).toContain(' into v from months g;');
  });

  it('names linked people from their profile and erased authors not at all', () => {
    expect(fn('public.history_meeting')).toContain("'kind', case when t.author_erased then 'erased' when ap.profile_id is not null then 'linked' else 'former' end");
    for (const name of ['public.history_meeting', 'public.history_person', 'history_private.person_item']) {
      expect(fn(name), name).toContain('coalesce(p.display_name, pr.display_name)');
      expect(fn(name), name).toContain('left join public.profiles pr on pr.org_id=p.org_id and pr.id=p.profile_id');
    }
  });

  it('writes nothing: no DML, no audit, only the four indexes', () => {
    expect(migration).not.toMatch(/\b(?:insert into|update|delete from|truncate|merge into)\b|audit_log|set_config|for update|for share/);
    expect([...migration.matchAll(/create (?:unique )?index ([a-z_]+) on ([^;]+);/g)].map(match => `${match[1]} ${match[2]}`)).toEqual([
      'meetings_org_starts history_private.meetings(org_id, starts_at, id)',
      'meetings_org_class_starts history_private.meetings(org_id, history_class_id, starts_at)',
      'attendance_person_report history_private.attendance(person_id, report_id)',
      'classes_org_code history_private.classes(org_id, code, id)']);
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
      const kind = statement.match(/^[a-z]+ [a-z]+/)?.[0] ?? statement.slice(0, 40);
      kinds[kind] = (kinds[kind] ?? 0) + 1;
    }
    expect(kinds).toEqual({ 'create index': 4, 'create function': 18, 'revoke all': 2, 'grant execute': 1 });
  });
});

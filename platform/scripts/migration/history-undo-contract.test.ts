import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Builder source contract for the undo of a history run, slice H0c (20261024130000; docs/proposals/HISTORY_FOUNDATION_H0.md
// revision 6, sections 6 Undo and 10.1). It does not execute SQL: Relief owns the pgTAP cases (the LIFO refusal, a run's
// rows to 0, reused rows unchanged, tombstones kept, the repeat no-op, Phase 1 undo refused until history is undone,
// apply against undo). It pins the signature, privileges, check order, refusal texts, the delete order and that nothing
// outside history_private is written apart from the run's status and its audit row.
const directory = new URL('../../supabase/migrations/', import.meta.url);
// Checkouts with core.autocrlf write CRLF; the contract is about the SQL, not the line ends.
const read = (name: string) => readFileSync(new URL(name, directory), 'utf8').replace(/\r\n/g, '\n');
const strip = (text: string) => text.replace(/--[^\n]*/g, '');
const code = (text: string) => strip(text).split('\n').filter(line => line.trim() !== '').join('\n');
const files = readdirSync(directory).filter(name => name.endsWith('.sql')).sort();
const NAME = '20261024130000_history_undo.sql';
const migration = code(read(NAME));
const undo = migration.match(/create function public\.undo_history_run\([\s\S]*?end \$\$;/)?.[0] ?? '';
const raises = (source: string) => [...source.matchAll(/raise exception ([^;]*);/g)].map(match => match[1]);
const r = (message: string, state: string) => `'${message}' using errcode='${state}'`;
const ordered = (source: string, steps: string[]) => {
  let from = 0;
  for (const step of steps) {
    const at = source.indexOf(step, from);
    expect(at, `not found in order: ${step}`).toBeGreaterThanOrEqual(0);
    from = at + step.length;
  }
};
const TABLES = ['notes', 'attendance', 'reports', 'meetings', 'classes', 'aliases', 'people', 'batches'];
/** The tables that carry run_id, with their alias; notes and attendance go by their report. */
const BY_RUN = { reports: 't', meetings: 'm', classes: 'k', aliases: 'a', people: 'p', batches: 'b' };

describe('history run undo, H0c (static contract, not DB evidence)', () => {
  it('sorts after H0b, alone at its timestamp, in ASCII', () => {
    expect(files.indexOf('20261024120000_history_apply.sql')).toBeGreaterThan(-1);
    expect(files.indexOf(NAME)).toBeGreaterThan(files.indexOf('20261024120000_history_apply.sql'));
    expect(files.filter(name => name.startsWith('20261024130000'))).toEqual([NAME]);
    expect(read(NAME)).toMatch(/^[\x09\x0a\x0d\x20-\x7e]*$/);
  });

  it('defines undo_history_run with the START signature, a definer on pg_catalog, for authenticated only', () => {
    expect(undo.split('\n').slice(0, 2).join('\n')).toBe('create function public.undo_history_run(p_run uuid) returns jsonb\n'
      + 'language plpgsql security definer set search_path=pg_catalog as $$');
    expect(migration).toContain('revoke all on function public.undo_history_run(uuid) from public, anon, authenticated, service_role;\n'
      + 'grant execute on function public.undo_history_run(uuid) to authenticated;');
    expect([...migration.matchAll(/\bgrant\b/g)]).toHaveLength(1);
    expect([...migration.matchAll(/create (?:or replace )?function /g)]).toHaveLength(1);
    // No later file redefines it, or H0b's undo_migration_run (which still refuses a history run).
    for (const later of files.slice(files.indexOf(NAME) + 1)) {
      expect(code(read(later)), later).not.toMatch(/function public\.(?:undo_history_run|undo_migration_run)\(/);
    }
  });

  it('checks the admin at aal2 first, never the switch, then the run under the migration-run lock', () => {
    expect(undo).toMatch(/\ndeclare\n v_org pg_catalog\.uuid := import_private\.require_history_admin\(\); r import_private\.migration_runs;\n/);
    expect(undo).not.toMatch(/require_history_on|history_enabled/);
    ordered(undo, [
      `\nbegin\n if p_run is null then raise exception ${r('Run unavailable', '42501')}; end if;\n`,
      " perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_org::pg_catalog.text||':migration-run', 0));\n",
      ' select * into r from import_private.migration_runs m where m.id=p_run and m.org_id=v_org for update;\n',
      ` if r.id is null then raise exception ${r('Run unavailable', '42501')}; end if;\n`,
      ` if r.kind<>'history' then raise exception ${r('Load run', '55000')}; end if;\n`,
      " if r.status<>'undone' then\n",
      "  if exists(select 1 from import_private.migration_runs h where h.org_id=v_org and h.kind='history' and h.status<>'undone'\n"
        + '     and h.id<>r.id and (h.created_at, h.id)>(r.created_at, r.id)) then\n'
        + `   raise exception ${r('Later history run', '55000')}; end if;\n`,
    ]);
    // H0b's apply takes the same key, so an apply in flight finishes first.
    expect(read('20261024120000_history_apply.sql')).toContain(
      "perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_org::pg_catalog.text||':migration-run', 0));");
  });

  it('refuses with exactly the documented texts and SQLSTATEs, in order, and no error carries a value', () => {
    expect(raises(undo)).toEqual([r('Run unavailable', '42501'), r('Run unavailable', '42501'), r('Load run', '55000'),
      r('Later history run', '55000'), r('Undo blocked', '55000')]);
    expect(migration).not.toMatch(/\braise (?:notice|warning|info|log|debug)\b|\bdetail\s*=|\bhint\s*=|%/);
    expect(undo).toContain(`  exception when foreign_key_violation then\n   raise exception ${r('Undo blocked', '55000')};\n  end;`);
  });

  it('deletes children first, every table scoped to the school and the run, then marks the run and audits counts', () => {
    const deletes = [...undo.matchAll(/delete from history_private\.([a-z]+) /g)].map(match => match[1]);
    expect(deletes).toEqual(TABLES);
    ordered(undo, [
      '   delete from history_private.notes n using history_private.reports t\n'
        + '    where t.org_id=v_org and t.run_id=p_run and n.org_id=t.org_id and n.report_id=t.id;\n   get diagnostics v_notes = row_count;\n',
      '   delete from history_private.attendance a using history_private.reports t\n'
        + '    where t.org_id=v_org and t.run_id=p_run and a.org_id=t.org_id and a.report_id=t.id;\n   get diagnostics v_attendance = row_count;\n',
      ...Object.entries(BY_RUN).map(([table, alias]) => `   delete from history_private.${table} ${alias} where ${alias}.org_id=v_org`
        + ` and ${alias}.run_id=p_run;\n   get diagnostics v_${table} = row_count;\n`),
      "  update import_private.migration_runs m set status='undone', updated_at=pg_catalog.now() where m.id=p_run and m.org_id=v_org;\n",
      '  insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)\n'
        + "  values (v_org, auth.uid(), 'history.run_undone', 'migration_runs', p_run::pg_catalog.text, v_counts);\n",
    ]);
    // A repeat on an undone run skips the deletes, the status and the audit row, and returns the zero counts.
    expect([...undo.matchAll(/ if r\.status<>'undone' then\n/g)]).toHaveLength(2);
    expect(undo).toContain(" v_counts := pg_catalog.jsonb_build_object('notes', v_notes, 'attendance', v_attendance, 'reports', v_reports,\n"
      + "  'meetings', v_meetings, 'classes', v_classes, 'aliases', v_aliases, 'people', v_people, 'batches', v_batches);\n");
    expect(undo).toMatch(/ return v_counts;\nend \$\$;$/);
    for (const table of TABLES) expect(undo, table).toContain(`v_${table} pg_catalog.int4 := 0;`);
  });

  it('writes nothing outside history_private but the run status and one audit row: no public.* delete, no history update', () => {
    expect([...migration.matchAll(/\b(insert into|update|delete from|truncate)\s+(?:only\s+)?([a-z_]+\.[a-z_]+)/g)]
      .map(match => `${match[1]} ${match[2]}`)).toEqual([
      ...TABLES.map(table => `delete from history_private.${table}`),
      'update import_private.migration_runs', 'insert into public.audit_log']);
    expect(migration).not.toMatch(/\b(?:update|truncate)\s+(?:only\s+)?history_private\./);
    expect(migration).not.toMatch(/erased_refs|profiles|public\.classes|public\.rooms|operational_courses|set_config/);
  });

  it('holds exactly the expected statements', () => {
    const found: string[] = [];
    let current = '';
    let body = false;
    for (const part of migration.split(/(\$\$|;)/)) {
      if (part === '$$') body = !body;
      if (part === ';' && !body) { found.push(current.trim()); current = ''; } else current += part;
    }
    expect(found.map(statement => statement.match(/^[a-z]+ [a-z]+/)?.[0])).toEqual(['create function', 'revoke all', 'grant execute']);
  });
});

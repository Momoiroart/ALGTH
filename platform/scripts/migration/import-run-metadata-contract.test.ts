import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Builder source contract for the import run metadata foundation (20261005120000): receipts, top-up runs, the course
// and metadata pages, the run-scoped sessions step, and the close and undo extensions. It does not execute SQL: Relief
// owns the pgTAP cases, the races (a metadata page against undo, against an admin editing details or the course link,
// against close) and the synthetic R17 and top-up rehearsals.
const directory = new URL('../../supabase/migrations/', import.meta.url);
// Checkouts with core.autocrlf write CRLF; the contract is about the SQL, not the line ends.
const read = (name: string) => readFileSync(new URL(name, directory), 'utf8').replace(/\r\n/g, '\n');
const strip = (text: string) => text.replace(/--[^\n]*/g, '');
const files = readdirSync(directory).filter(name => name.endsWith('.sql')).sort();
const all = strip(files.map(read).join('\n'));
const NAME = '20261005120000_import_run_metadata.sql';
const migration = strip(read(NAME));
/** One definition in a given source (schema-qualified name), up to its closing "end $$;". */
const definition = (source: string, name: string) => {
  const found = [...source.matchAll(new RegExp(`create (?:or replace )?function ${name.replace('.', '\\.')}\\([\\s\\S]*?end \\$\\$;`, 'g'))].at(-1)?.[0];
  if (!found) throw new Error(`Function missing: ${name}`);
  return found;
};
/** The latest definition across every migration, as the database ends up with it. */
const latest = (name: string) => definition(all, name);
const bodyOf = (fn: string) => fn.match(/as \$\$\n([\s\S]*)end \$\$;$/)?.[1] ?? '';
/** Each step is found after the end of the previous one. */
const ordered = (source: string, steps: string[]) => {
  let from = 0;
  for (const step of steps) {
    const at = source.indexOf(step, from);
    expect(at, `not found in order: ${step}`).toBeGreaterThanOrEqual(0);
    from = at + step.length;
  }
};
const metadata = definition(migration, 'public.import_class_metadata');
const courses = definition(migration, 'public.import_operational_courses');
const sessions = definition(migration, 'public.import_class_sessions');
const topup = definition(migration, 'public.begin_migration_topup');
const close = definition(migration, 'public.close_migration_run');
const undo = definition(migration, 'public.undo_migration_run');
const openAny = definition(migration, 'import_private.open_run_or_topup');
const openRun = definition(migration, 'import_private.open_run');
const NEW_RPCS = ['begin_migration_topup(uuid,text,text)', 'import_operational_courses(uuid,jsonb)', 'import_class_metadata(uuid,jsonb)',
  'import_class_sessions(uuid,uuid,date,date,text,text,text[],date[],boolean)'];

describe('import run metadata migration (static contract, not DB evidence)', () => {
  it('sorts after the run, catalog, details, round-review and W5 migrations, and defines exactly the agreed functions', () => {
    for (const before of ['20260930030000_migration_runs.sql', '20261004112500_operational_course_review_guards.sql',
      '20261004120000_class_operations_details.sql', '20261004133000_course_pay_default_choice.sql',
      '20261004153000_class_round_review.sql', '20261004170000_bulk_lesson_access.sql']) {
      expect(files.indexOf(before), before).toBeGreaterThan(-1);
      expect(files.indexOf(NAME)).toBeGreaterThan(files.indexOf(before));
    }
    expect([...migration.matchAll(/create function ([a-z_]+\.[a-z_]+)\(/g)].map(match => match[1])).toEqual([
      'import_private.reject_step_change', 'import_private.guard_topup_item', 'import_private.open_run_or_topup',
      'public.begin_migration_topup', 'public.import_operational_courses', 'public.import_class_metadata', 'public.import_class_sessions']);
    expect([...migration.matchAll(/create or replace function ([a-z_]+\.[a-z_]+)\(/g)].map(match => match[1])).toEqual([
      'import_private.open_run', 'public.close_migration_run', 'public.undo_migration_run']);
    // The ordinary booking functions are not redefined here: generate_class_sessions stays as 133000 left it.
    expect(migration).not.toMatch(/function public\.(?:generate_class_sessions|generate_class_sessions_record|set_class_operational_course|set_class_operations_details|save_operational_course|begin_migration_run)\(/);
    expect(latest('public.generate_class_sessions')).toBe(definition(strip(read('20261004133000_course_pay_default_choice.sql')), 'public.generate_class_sessions'));
  });

  it('never writes meetings, people, rooms, classes, refs or accounts directly, and never touches an existing meeting', () => {
    const writes = [...migration.matchAll(/\b(insert into|update|delete from|truncate)\s+(?:only\s+)?([a-z_]+\.[a-z_]+)/g)].map(match => `${match[1]} ${match[2]}`);
    expect([...new Set(writes)].sort()).toEqual([
      'delete from public.classes', 'delete from public.operational_courses', 'delete from public.person_refs', 'delete from public.rooms',
      'insert into import_private.migration_run_items', 'insert into import_private.migration_run_steps', 'insert into import_private.migration_runs',
      'insert into public.audit_log', 'update import_private.migration_runs',
    ]);
    // The three deletes of classes, rooms and refs are undo's existing ones (153000), unchanged.
    const previous = strip(read('20261004153000_class_round_review.sql'));
    for (const statement of ['delete from public.classes c using import_private.migration_run_items i', 'delete from public.rooms rm using import_private.migration_run_items i',
      'delete from public.person_refs pr using import_private.migration_run_items i']) {
      expect(previous).toContain(statement);
      expect(undo).toContain(statement);
    }
    // Only the session wrapper may create meetings, through generate_class_sessions_record; nothing calls the people,
    // account or class creators.
    expect(migration).not.toMatch(/public\.sessions\s+set|update public\.sessions|round_number|upsert_class_records|link_person_ref|provision|add_class_members|schedule_sessions\(/);
    expect([...migration.matchAll(/public\.generate_class_sessions_record\(/g)]).toHaveLength(1);
  });

  it('keeps receipts private, bounded and insert-only', () => {
    expect(migration).toContain(' primary key (run_id, step, class_id),\n foreign key (org_id, run_id) references import_private.migration_runs(org_id, id) on delete cascade\n);');
    expect(migration).toContain("step text not null check (step in ('course','details'))");
    expect(migration).toContain("decision_sha256 text not null check (decision_sha256 ~ '^[0-9a-f]{64}$')");
    expect(migration).toContain("outcome text not null check (outcome in ('applied','unmapped','reused'))");
    // IDs, revisions, rounds and colours only (no name can be stored), at most 1 KiB.
    expect(migration).toContain("result jsonb not null check (jsonb_typeof(result)='object' and octet_length(result::text)<=1024\n"
      + "  and result-array['course_before','course_after','revision_before','revision_after','room_before','room_after',\n"
      + "   'round_before','round_after','colour_before','colour_after']='{}'::jsonb)");
    expect(migration).toContain('alter table import_private.migration_run_steps enable row level security;\n'
      + 'revoke all on import_private.migration_run_steps from public, anon, authenticated, service_role;');
    expect(migration).toContain('create trigger migration_run_steps_final before update on import_private.migration_run_steps\n for each row execute function import_private.reject_step_change();');
    expect(migration).toContain('create trigger migration_run_steps_no_truncate before truncate on import_private.migration_run_steps\n for each statement execute function import_private.reject_step_change();');
    expect(bodyOf(definition(migration, 'import_private.reject_step_change'))).toBe("begin\n raise exception 'Receipts are final' using errcode='55000';\n");
    // No function anywhere updates or deletes a receipt.
    expect(all).not.toMatch(/(?:update|delete from)\s+import_private\.migration_run_steps/);
  });

  it('runs every function on a fixed path, as definer where it reads or writes for the caller, with the agreed grants', () => {
    for (const fn of [metadata, courses, sessions, topup, close, undo, openAny, openRun]) {
      expect(fn).toMatch(/\nlanguage plpgsql security definer set search_path=pg_catalog as \$\$\n|\nreturns jsonb language plpgsql security definer set search_path=pg_catalog as \$\$\n/);
    }
    for (const name of ['import_private.reject_step_change', 'import_private.guard_topup_item']) {
      expect(definition(migration, name)).toContain('returns trigger\nlanguage plpgsql set search_path=pg_catalog as $$');
    }
    expect(migration).toContain('revoke all on function import_private.reject_step_change(), import_private.guard_topup_item(),\n'
      + ' import_private.open_run_or_topup(uuid,uuid) from public, anon, authenticated, service_role;');
    const tail = migration.slice(migration.lastIndexOf('end $$;') + 'end $$;'.length).trim();
    expect(tail).toBe(`revoke all on function public.${NEW_RPCS[0]}, public.${NEW_RPCS[1]},\n public.${NEW_RPCS[2]}, public.${NEW_RPCS[3]}\n`
      + ' from public, anon, authenticated, service_role;\n'
      + `grant execute on function public.${NEW_RPCS[0]}, public.${NEW_RPCS[1]},\n public.${NEW_RPCS[2]}, public.${NEW_RPCS[3]}\n to authenticated;`);
    // Admin-only, with the actor from the JWT; the role check is never current_user (the owner inside a definer).
    for (const fn of [metadata, courses, sessions, topup, close, undo]) expect(fn).toContain(':= import_private.require_admin();');
    expect(migration).not.toMatch(/\bcurrent_user\b|session_user|p_actor/);
    expect(sessions).toContain('return public.generate_class_sessions_record(auth.uid(), p_class, p_from, p_to, p_kind, p_pay_kind, p_course_levels, p_skip_dates, p_dry_run);');
  });

  it('never puts a value in an error: fixed messages, row errors as {row, sqlstate, constraint}', () => {
    const raises = [...migration.matchAll(/raise exception ([^;]*);/g)].map(match => match[1]);
    expect(raises.length).toBeGreaterThan(0);
    for (const raise of raises) expect(raise).toMatch(/^'[A-Za-z -]+' using errcode='[0-9A-Z]{5}'$/);
    expect(migration).not.toMatch(/\b(?:message|detail|hint)\s*=/);
    expect(new Set(raises.map(raise => raise.split("'")[1]))).toEqual(new Set([
      'Receipts are final', 'Top-up run', 'Run unavailable', 'Parent run unavailable', 'Invalid run', 'Ref key changed', 'Run open',
      'Invalid course rows', 'Invalid course row', 'Invalid metadata rows', 'Invalid metadata row', 'Class unavailable',
      'Decision changed', 'Mapping pending', 'Run has top-ups', 'Run has later labels', 'Run has reports',
    ]));
    for (const fn of [metadata, courses]) {
      expect(fn).toContain("exception when others then\n   get stacked diagnostics v_state = returned_sqlstate, v_constraint = constraint_name;\n"
        + "   v_errors := v_errors||jsonb_build_object('row', (v_row->>'row')::integer, 'sqlstate', v_state, 'constraint', nullif(v_constraint,''));");
    }
  });

  it('takes the room schedule first, then the run row, then calls the guarded writers (the order of import_rooms and undo)', () => {
    ordered(metadata, ['perform public.lock_room_schedule(v_org);', 'from import_private.open_run_or_topup(v_org, p_run);',
      "perform import_private.check_page(p_rows, array['class_id','decision_sha256','course','details']);",
      'perform public.set_class_operational_course(', 'from public.set_class_operations_details(']);
    ordered(courses, ['perform public.lock_room_schedule(v_org);', 'perform import_private.open_run_or_topup(v_org, p_run);',
      "perform import_private.check_page(p_rows, array['course_id','name','kind','restrict_teachers','teachers']);",
      'perform public.save_operational_course(']);
    ordered(sessions, ['perform public.lock_room_schedule(v_org);', 'perform import_private.open_run(v_org, p_run);', "raise exception 'Mapping pending'",
      'public.generate_class_sessions_record(']);
    // Undo: run-created classes, then the receipt restores, then the run's rooms (a restore may release one), then
    // its refs, then its catalog courses.
    ordered(undo, ['perform public.lock_room_schedule(v_org);', 'from import_private.migration_runs where id=p_run and org_id=v_org for update;',
      'delete from public.classes c', 'perform public.set_class_operational_course(', 'perform public.set_class_operations_details(',
      'end loop;\n  delete from public.rooms rm', 'delete from public.person_refs pr', 'delete from public.operational_courses']);
    // The run row is locked FOR UPDATE by the helpers, never before the room schedule, and no class row is locked.
    expect(openAny).toContain('select * into r from import_private.migration_runs where id=p_run and org_id=p_org for update;');
    for (const fn of [metadata, courses, sessions]) {
      expect(fn.indexOf('lock_room_schedule(')).toBeLessThan(fn.search(/open_run(?:_or_topup)?\(/));
      expect(fn).not.toMatch(/for (?:share|update|no key update|key share)/);
    }
    // begin_migration_topup: the school's migration-run lock, then the parent FOR SHARE (begin_migration_run's lock).
    // The same key value as begin_migration_run's (030000), so a top-up and a run never start together.
    expect(latest('public.begin_migration_run')).toContain("perform pg_advisory_xact_lock(hashtextextended(v_org::text||':migration-run', 0));");
    ordered(topup, ["perform pg_advisory_xact_lock(hashtextextended(v_org::pg_catalog.text||':migration-run', 0));", "raise exception 'Ref key changed'",
      'where id=p_parent and org_id=v_org for share;', "if v_parent.status<>'applied' or v_parent.parent_run_id is not null then",
      "raise exception 'Parent run unavailable' using errcode='55000'", 'insert into import_private.migration_runs(']);
  });

  it('keeps top-ups metadata-only: open_run refuses them, their items can only be courses, they copy the parent load', () => {
    ordered(openRun, ['select * into r from import_private.open_run_or_topup(p_org, p_run);',
      "if r.parent_run_id is not null then raise exception 'Top-up run' using errcode='55000'; end if;"]);
    // Every creating step of 030000 opens its run through open_run, so each refuses a top-up.
    for (const name of ['import_rooms', 'import_link_teachers', 'import_classes', 'record_migration_run_items']) {
      expect(latest(`public.${name}`)).toMatch(/import_private\.open_run\(v_org, p_run\)/);
    }
    expect(migration).toContain('create trigger migration_run_items_topup before insert on import_private.migration_run_items\n for each row execute function import_private.guard_topup_item();');
    expect(definition(migration, 'import_private.guard_topup_item')).toContain("if new.entity<>'course' and exists(select 1 from import_private.migration_runs t where t.id=new.run_id and t.parent_run_id is not null) then\n  raise exception 'Top-up run' using errcode='55000'; end if;");
    expect(migration).toContain("check (entity in ('room','class','link','person','course'))");
    expect(migration).toContain('add constraint migration_run_parent foreign key (org_id, parent_run_id) references import_private.migration_runs(org_id, id);');
    expect(topup).toContain('values (v_org, auth.uid(), p_plan_sha256, p_key_fingerprint, v_parent.files, v_parent.go_live, v_parent.run_window, p_parent)');
    // A top-up resumes only for its own plan and parent; any other open run is 55000.
    expect(topup).toContain("if v_open.plan_sha256=p_plan_sha256 and v_open.parent_run_id is not distinct from p_parent then return v_open.id; end if;\n  raise exception 'Run open' using errcode='55000';");
    expect(openAny).toContain("if r.parent_run_id is not null and not exists(select 1 from import_private.migration_runs p\n   where p.org_id=p_org and p.id=r.parent_run_id and p.status='applied') then");
  });

  it('labels only the run’s own classes: its items, an applied or failed run’s for an ordinary run, the parent’s for a top-up', () => {
    expect(metadata).toContain("where i.org_id=v_org and i.entity='class' and i.entity_id=v_class\n"
      + '        and ((r.parent_run_id is not null and i.run_id=r.parent_run_id)\n'
      + "         or (r.parent_run_id is null and (i.run_id=p_run or o.status in ('applied','failed')))))");
    expect(metadata).toContain("raise exception 'Class unavailable' using errcode='42501';");
    // One page never names a class (or a course) twice, compared case-blind like the row check's ~*.
    expect(metadata).toContain(" if (select count(distinct lower(x.value->>'class_id')) from jsonb_array_elements(p_rows) x where x.value ? 'class_id')\n"
      + "    <> (select count(*) from jsonb_array_elements(p_rows) x where x.value ? 'class_id') then\n"
      + "  raise exception 'Invalid metadata rows' using errcode='22023';");
    expect(courses).toContain(" if (select count(distinct lower(x.value->>'course_id')) from jsonb_array_elements(p_rows) x where x.value ? 'course_id')\n"
      + "    <> (select count(*) from jsonb_array_elements(p_rows) x where x.value ? 'course_id') then\n"
      + "  raise exception 'Invalid course rows' using errcode='22023';");
    // Malformed objects never pass through NULL: each structural check ends "is not true".
    expect([...metadata.matchAll(/\) is not true then\n    raise exception 'Invalid metadata row' using errcode='22023';/g)]).toHaveLength(2);
    expect(metadata).toContain("v_course<>'{\"action\":\"unmapped\"}'::pg_catalog.jsonb");
    expect(metadata).toContain("v_details-array['action','room_id','round','colour','expected_revision']='{}'::pg_catalog.jsonb");
    expect(metadata).toContain("(v_details->>'round') ~ '^[1-9][0-9]{0,3}$'");
  });

  it('replays the same decision, refuses a changed one, and records the receipt after the guarded write', () => {
    for (const step of ['course', 'details']) {
      ordered(metadata, [
        `select * into v_done from import_private.migration_run_steps s where s.run_id=p_run and s.step='${step}' and s.class_id=v_class;`,
        'if v_done.run_id is not null then',
        "if v_done.decision_sha256<>v_hash then raise exception 'Decision changed' using errcode='22023'; end if;",
        `v_out := v_out||jsonb_build_object('${step}', v_done.result||jsonb_build_object('outcome', v_done.outcome, 'replayed', true));`,
        'else',
        step === 'course' ? 'perform public.set_class_operational_course(v_class,' : 'from public.set_class_operations_details(v_class,',
        `values (v_org, p_run, '${step}', v_class, v_hash, v_outcome, v_result);`,
        `'replayed', false));`,
      ]);
    }
    // The guards keep their own 40001 checks: the expected link and the expected details revision go through untouched.
    expect(metadata).toContain("perform public.set_class_operational_course(v_class, (v_course->>'course_id')::pg_catalog.uuid, (v_course->>'expected_course')::pg_catalog.uuid);");
    expect(metadata).toContain("from public.set_class_operations_details(v_class, (v_details->>'expected_revision')::bigint,");
    // A replay writes nothing: no write between the replay branch and its "else".
    let from = 0;
    for (let n = 0; n < 2; n++) {
      const start = metadata.indexOf('if v_done.run_id is not null then', from);
      const end = metadata.indexOf('\n    else\n', start);
      expect(start).toBeGreaterThan(-1);
      expect(end).toBeGreaterThan(start);
      expect(metadata.slice(start, end)).not.toMatch(/insert into|perform public\.set_|from public\.set_|update /);
      from = end;
    }
    // Counts are added only after both steps of the row stand (a refused second step rolls back the first one's write and
    // receipt, but not PL/pgSQL variables).
    expect(metadata).not.toMatch(/v_(?:applied|reused|unmapped|replayed) := v_(?:applied|reused|unmapped|replayed)\+1/);
    ordered(metadata, ["   v_tally := '{}';", "if v_course is not null then", "if v_details is not null then",
      "v_applied := v_applied+coalesce(cardinality(array_positions(v_tally, 'applied')), 0);",
      "v_replayed := v_replayed+coalesce(cardinality(array_positions(v_tally, 'replayed')), 0);",
      'v_classes := v_classes||v_out;', 'exception when others then']);
    // Courses: create only (revision 0), recorded as a 'course' item in the same row transaction when this call created it.
    // "created" is "a course item of this run", so a resend after a lost reply answers as the first reply did.
    ordered(courses, ['v_existed := exists(select 1 from public.operational_courses c where c.org_id=v_org and c.id=v_id);',
      "perform public.save_operational_course(v_id, 0, v_row->>'name', v_row->>'kind', 'active', (v_row->>'restrict_teachers')::boolean, v_teachers);",
      'if not v_existed then', "values (v_org, p_run, 'course', v_id);",
      "v_mine := exists(select 1 from import_private.migration_run_items i where i.run_id=p_run and i.entity='course' and i.entity_id=v_id);",
      'if v_mine then\n    v_created := v_created+1;\n   else\n    v_existing := v_existing+1;',
      "'created', v_mine, 'replayed', v_mine and v_existed);"]);
  });

  it('records exactly what the receipt proves: the outcome branches write nothing, and before/after come from the rows', () => {
    // unmapped and reused set only the outcome; the guarded writer is the last branch, and only it says 'applied'.
    expect(metadata).toContain("     v_after := v_before;\n"
      + "     if v_course->>'action'='unmapped' then\n      v_outcome := 'unmapped';\n"
      + "     elsif v_before is not distinct from (v_course->>'course_id')::pg_catalog.uuid then\n      v_outcome := 'reused';\n     else\n");
    expect(metadata).toContain("     v_new := v_old;\n"
      + "     if v_details->>'action'='unmapped' then\n      v_outcome := 'unmapped';\n"
      + "     elsif v_old.default_room_id is not distinct from (v_details->>'room_id')::pg_catalog.uuid\n"
      + "       and v_old.current_round is not distinct from (v_details->>'round')::integer\n"
      + "       and v_old.colour is not distinct from lower(v_details->>'colour') then\n      v_outcome := 'reused';\n     else\n");
    expect([...metadata.matchAll(/v_outcome := 'applied';/g)]).toHaveLength(2);
    ordered(metadata, ["perform public.set_class_operational_course(v_class, (v_course->>'course_id')::pg_catalog.uuid, (v_course->>'expected_course')::pg_catalog.uuid);\n"
      + "      v_after := (v_course->>'course_id')::pg_catalog.uuid;\n      v_outcome := 'applied';\n     end if;\n"
      + "     v_result := jsonb_build_object('course_before', v_before, 'course_after', v_after);\n"
      + '     insert into import_private.migration_run_steps(org_id, run_id, step, class_id, decision_sha256, outcome, result)\n'
      + "     values (v_org, p_run, 'course', v_class, v_hash, v_outcome, v_result);",
      "(v_details->>'round')::integer, v_details->>'colour');\n      v_outcome := 'applied';\n     end if;\n"
      + "     v_result := jsonb_build_object('revision_before', coalesce(v_old.revision, 0), 'room_before', v_old.default_room_id,\n"
      + "      'round_before', v_old.current_round, 'colour_before', v_old.colour,\n"
      + "      'revision_after', coalesce(v_new.revision, 0), 'room_after', v_new.default_room_id,\n"
      + "      'round_after', v_new.current_round, 'colour_after', v_new.colour);\n"
      + '     insert into import_private.migration_run_steps(org_id, run_id, step, class_id, decision_sha256, outcome, result)\n'
      + "     values (v_org, p_run, 'details', v_class, v_hash, v_outcome, v_result);"]);
    // Before values are read before the writer runs; the after values of details come from the writer's returned row.
    ordered(metadata, ['select cc.course_id into v_before from public.class_operational_courses cc where cc.org_id=v_org and cc.class_id=v_class;',
      'perform public.set_class_operational_course(', 'select * into v_old from public.class_operations_details d where d.org_id=v_org and d.class_id=v_class;',
      'select * into v_new from public.set_class_operations_details(']);
    // A top-up uses the same ref key as every run of the school that was not undone.
    expect(topup).toContain("if exists(select 1 from import_private.migration_runs where org_id=v_org and status<>'undone' and ref_key_fingerprint<>p_key_fingerprint) then\n"
      + "  raise exception 'Ref key changed' using errcode='22023'; end if;");
  });

  it('gates sessions and close on both receipts; failed close stays allowed', () => {
    for (const fn of [sessions, close]) {
      expect(fn).toContain("not exists(select 1 from import_private.migration_run_steps s where s.run_id=p_run and s.step='course' and s.class_id=");
      expect(fn).toContain("not exists(select 1 from import_private.migration_run_steps s where s.run_id=p_run and s.step='details' and s.class_id=");
      expect(fn).toContain("raise exception 'Mapping pending' using errcode='55000'");
    }
    // Either receipt missing refuses (OR, never AND).
    expect(sessions).toContain("if not exists(select 1 from import_private.migration_run_steps s where s.run_id=p_run and s.step='course' and s.class_id=p_class)\n"
      + "    or not exists(select 1 from import_private.migration_run_steps s where s.run_id=p_run and s.step='details' and s.class_id=p_class) then\n"
      + "  raise exception 'Mapping pending' using errcode='55000';");
    expect(close).toContain("and (not exists(select 1 from import_private.migration_run_steps s where s.run_id=p_run and s.step='course' and s.class_id=k.class_id)\n"
      + "      or not exists(select 1 from import_private.migration_run_steps s where s.run_id=p_run and s.step='details' and s.class_id=k.class_id))) then\n"
      + "  raise exception 'Mapping pending' using errcode='55000'; end if;");
    // Only a run on the labelled path (at least one receipt) is held, so today's CLI and runs opened before this
    // migration close as before (review P2).
    expect(close).toContain("if p_status='applied' and exists(select 1 from import_private.migration_run_steps l where l.run_id=p_run) and exists(select 1 from (\n"
      + "     select i.entity_id as class_id from import_private.migration_run_items i where i.run_id=p_run and i.entity='class'\n"
      + '     union select s.class_id from import_private.migration_run_steps s where s.run_id=p_run) k\n'
      + '    where exists(select 1 from public.classes c where c.org_id=v_org and c.id=k.class_id)');
    // The rest of close is 030000's body, line for line, with the run opened by the top-up-aware helper.
    const original = bodyOf(definition(strip(read('20260930030000_migration_runs.sql')), 'public.close_migration_run'))
      .replace('perform import_private.open_run(v_org, p_run);', 'perform import_private.open_run_or_topup(v_org, p_run);');
    ordered(bodyOf(close), original.split('\n').filter(line => line.trim()));
  });

  it('extends undo without changing what it did: top-ups and later labels first, then the old steps, then guarded restores from post-write state', () => {
    const original = bodyOf(definition(strip(read('20261004153000_class_round_review.sql')), 'public.undo_migration_run')).split('\n')
      .filter(line => line.trim() && !line.includes("jsonb_build_object('classes'"));
    ordered(bodyOf(undo), original);
    ordered(undo, ["if r.status<>'undone' then",
      "if exists(select 1 from import_private.migration_runs t where t.org_id=v_org and t.parent_run_id=p_run and t.status<>'undone') then\n   raise exception 'Run has top-ups' using errcode='55000'; end if;",
      // A newer applied receipt of another run that is not undone, on the same class and step, is undone first.
      'if exists(select 1 from import_private.migration_run_steps s\n'
        + '     join import_private.migration_run_steps l on l.org_id=s.org_id and l.class_id=s.class_id and l.step=s.step\n'
        + "      and l.run_id<>s.run_id and l.outcome='applied' and l.created_at>s.created_at\n"
        + "     join import_private.migration_runs o on o.id=l.run_id and o.org_id=l.org_id and o.status<>'undone'\n"
        + "     where s.run_id=p_run and s.org_id=v_org and s.outcome='applied') then\n"
        + "   raise exception 'Run has later labels' using errcode='55000'; end if;",
      "raise exception 'Run has reports' using errcode='42501'; end if;", 'delete from public.classes c', 'get diagnostics v_classes = row_count;',
      "where s.run_id=p_run and s.org_id=v_org and s.outcome='applied'\n     and exists(select 1 from public.classes c where c.org_id=v_org and c.id=s.class_id)",
      // Course link: restored only while it is still the receipt's "after".
      "if v_link is distinct from (v_step.result->>'course_after')::pg_catalog.uuid then\n     v_kept_changed := v_kept_changed+1;\n     continue;",
      // Details: restored at the receipt's post-write revision, or while still holding exactly its after values (undo
      // of a newer run bumped the revision); NULLs compare with "is distinct from", never "<>".
      "if v_details.class_id is null or (v_details.revision<>(v_step.result->>'revision_after')::bigint\n"
        + "       and (v_details.default_room_id is distinct from (v_step.result->>'room_after')::pg_catalog.uuid\n"
        + "        or v_details.current_round is distinct from (v_step.result->>'round_after')::integer\n"
        + "        or v_details.colour is distinct from v_step.result->>'colour_after')) then\n     v_kept_changed := v_kept_changed+1;\n     continue;",
      // A meeting booked on the class since the receipt depends on the after value: never restored under it.
      'if exists(select 1 from public.sessions m where m.org_id=v_org and m.class_id=v_step.class_id and m.created_at>=v_step.created_at) then\n'
        + '    v_kept_dependent := v_kept_dependent+1;\n    continue;',
      // The restores put back the receipt's before values, through the guarded writers, expecting the current state.
      "perform public.set_class_operational_course(v_step.class_id, (v_step.result->>'course_before')::pg_catalog.uuid, v_link);",
      "perform public.set_class_operations_details(v_step.class_id, v_details.revision, (v_step.result->>'room_before')::pg_catalog.uuid,\n"
        + "      (v_step.result->>'round_before')::integer, v_step.result->>'colour_before');",
      'v_restored := v_restored+1;',
      // Then the run's own rooms (a restore may have released one), refs and catalog courses.
      'end loop;\n  delete from public.rooms rm using import_private.migration_run_items i', 'get diagnostics v_rooms = row_count;',
      'get diagnostics v_links = row_count;',
      // Run-created courses: this run's items only, unchanged since creation and unused.
      "for v_course in select i.entity_id from import_private.migration_run_items i where i.run_id=p_run and i.entity='course' order by i.entity_id loop",
      'delete from public.operational_courses oc where oc.org_id=v_org and oc.id=v_course and oc.revision=1\n'
        + '     and not exists(select 1 from public.class_operational_courses cc where cc.org_id=v_org and cc.course_id=v_course)\n'
        + '     and not exists(select 1 from public.sessions s where s.org_id=v_org and s.course_pay_source_id=v_course);',
      "update import_private.migration_runs set status='undone'"]);
    // Restores read only receipts of this run that this run applied.
    expect([...undo.matchAll(/v_step\.result->>'(?:course|room|round|colour)_after'/g)]).toHaveLength(4);
    expect([...undo.matchAll(/v_step\.result->>'(?:course|room|round|colour)_before'/g)]).toHaveLength(4);
    // A guard's refusal keeps the value (counted), it never aborts or forces the undo.
    expect([...undo.matchAll(/exception when invalid_parameter_value or object_not_in_prerequisite_state or insufficient_privilege or serialization_failure then\n    v_kept_blocked := v_kept_blocked\+1;/g)]).toHaveLength(1);
    expect(undo).toContain('exception when foreign_key_violation then\n    v_courses_kept := v_courses_kept+1;');
    // Result and audit: counts and ids only.
    for (const key of ['restored', 'kept_changed', 'kept_dependent', 'kept_blocked', 'courses', 'courses_kept']) {
      expect([...undo.matchAll(new RegExp(`'${key}', v_${key}\\b`, 'g'))].length, key).toBe(2);
    }
  });
});

import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Builder source contract for the W5 foundation RPC (20261004170000): set_class_lesson_access_bulk opens or hides many
// lessons of one class's course atomically. It does not execute SQL: Relief owns the pgTAP cases (roles, Algonova,
// scope, stale selections, retries, progress untouched) and the two-session races with single-lesson writes.
const directory = new URL('../../supabase/migrations/', import.meta.url);
// Checkouts with core.autocrlf write CRLF; the contract is about the SQL, not the line ends.
const read = (name: string) => readFileSync(new URL(name, directory), 'utf8').replace(/\r\n/g, '\n');
const strip = (text: string) => text.replace(/--[^\n]*/g, '');
const files = readdirSync(directory).filter(name => name.endsWith('.sql')).sort();
const all = strip(files.map(read).join('\n'));
const NAME = '20261004170000_bulk_lesson_access.sql';
const migration = strip(read(NAME));
const SIGNATURE = 'set_class_lesson_access_bulk(uuid, uuid, uuid, text, jsonb, uuid)';
const fn = migration.match(/create function public\.set_class_lesson_access_bulk\([\s\S]*?end \$\$;/)?.[0] ?? '';
const body = fn.match(/as \$\$([\s\S]*)end \$\$;/)?.[1] ?? '';
/** The latest definition of a function across every migration (plpgsql or sql), as the database ends up with it. */
const latest = (name: string) => {
  const found = [...all.matchAll(new RegExp(`create (?:or replace )?function public\\.${name}\\([\\s\\S]*?\\$\\$;`, 'g'))].at(-1)?.[0];
  if (!found) throw new Error(`Function missing: ${name}`);
  return found;
};
/** Each step is found after the end of the previous one (repeated lines such as "get diagnostics" count in turn). */
const ordered = (source: string, steps: string[]) => {
  let from = 0;
  for (const step of steps) {
    const at = source.indexOf(step, from);
    expect(at, `not found in order: ${step}`).toBeGreaterThanOrEqual(0);
    from = at + step.length;
  }
};
/** Every statement of the body that writes a table, as "<verb> <table>". */
const writes = (source: string) => [...source.matchAll(/\b(insert into|update|delete from|truncate)\s+(?:only\s+)?([a-z_]+\.[a-z_]+)/g)]
  .map(match => `${match[1]} ${match[2]}`);

describe('bulk lesson access migration (static contract, not DB evidence)', () => {
  it('sorts after GPT’s installed W1-W4/W6 chain and the W1/W3 companions, and defines one function and its private request table', () => {
    for (const before of ['20261004112600_class_teacher_course_guard.sql', '20261004115900_nullable_class_teacher.sql']) {
      expect(files.indexOf(before), before).toBeGreaterThan(-1);
      expect(files.indexOf(NAME)).toBeGreaterThan(files.indexOf(before));
    }
    // The demo already has 101500..160000 (Relief 23:52); this file must sort after the last of them.
    expect(NAME > '20261004160000_batch_open_pay_period.sql').toBe(true);
    const lastChainFile = files.indexOf('20261004160000_batch_open_pay_period.sql');
    if (lastChainFile >= 0) expect(files.indexOf(NAME)).toBeGreaterThan(lastChainFile);
    expect([...migration.matchAll(/create (?:or replace )?function public\.([a-z_]+)/g)].map(match => match[1])).toEqual(['set_class_lesson_access_bulk']);
    expect([...all.matchAll(/create (?:or replace )?function public\.set_class_lesson_access_bulk\(/g)]).toHaveLength(1);
    // The only table: the applied requests (review, 5 Oct: the ABA retry). RLS on, no API role can touch it.
    expect([...migration.matchAll(/create table public\.([a-z_]+)/g)].map(match => match[1])).toEqual(['lesson_access_requests']);
    expect(migration).toContain('primary key(org_id, request_id),\n foreign key(org_id, class_id) references public.classes(org_id, id) on delete cascade\n);');
    expect(migration).toContain('alter table public.lesson_access_requests enable row level security;\nrevoke all on table public.lesson_access_requests from public, anon, authenticated, service_role;');
    expect(migration).not.toMatch(/create trigger|create policy|drop |create or replace|grant [a-z, ]+ on table/i);
  });

  it('has the agreed signature and return type, runs as definer on pg_catalog, and is executable by authenticated only', () => {
    expect(fn.startsWith('create function public.set_class_lesson_access_bulk(p_class uuid, p_course uuid, p_version uuid, p_target text, p_items jsonb, p_request uuid)\n'
      + 'returns jsonb language plpgsql volatile security definer set search_path=pg_catalog as $$')).toBe(true);
    const grants = migration.slice(migration.lastIndexOf('end $$;') + 'end $$;'.length).trim().split('\n');
    expect(grants).toEqual([
      `revoke all on function public.${SIGNATURE} from public, anon, authenticated, service_role;`,
      `grant execute on function public.${SIGNATURE} to authenticated;`,
    ]);
    // Types in the body are schema-qualified (a caller's temporary type cannot shadow them).
    expect(body).not.toMatch(/::(?:uuid|text|timestamptz|jsonb|int4)\b|\b(?:v_[a-z_]+|c) (?:uuid|text|jsonb|int4|timestamptz)\b/);
  });

  it('checks the caller, then the arguments, then the isolation level, all before the first lock', () => {
    ordered(body, [
      'if v_me is null or v_org is null',
      "or not (public.has_role('admin', v_org) or public.teacher_manages_roster(p_class)) then\n  raise exception 'Class access denied' using errcode='42501'; end if;",
      'p_request is null',
      "p_target not in ('open','hidden')",
      'pg_catalog.jsonb_array_length(p_items) not between 1 and 500\n',
      "not v_item ?& array['lesson_id','expected_status','expected_open_at']",
      "(v_item->>'expected_status') not in ('hidden','locked','open')",
      "pg_catalog.jsonb_typeof(v_item->'expected_open_at') not in ('null','string')",
      'exception when data_exception then',
      '(select pg_catalog.count(distinct x) from pg_catalog.unnest(v_ids) x)<>pg_catalog.cardinality(v_ids)',
      "pg_catalog.current_setting('transaction_isolation') collate pg_catalog.\"C\" is distinct from 'read committed'",
      "raise exception 'Lesson access change blocked' using errcode='55000'",
      'from public.classes where id=p_class and org_id=v_org for share;',
    ]);
    // Five argument checks, and a request id reused for another class or caller.
    expect(body.match(/raise exception 'Invalid lesson access selection' using errcode='22023'/g)).toHaveLength(6);
    // Every item check fails closed: a NULL anywhere in the condition still raises.
    expect(body).toContain("if coalesce((select pg_catalog.count(*) from pg_catalog.jsonb_object_keys(v_item))<>3");
    expect(body).toMatch(/\$'\), true\) then\n {3}raise exception 'Invalid lesson access selection'/);
  });

  it('locks class -> advisory key -> class course -> lessons -> access rows, re-checking authority and the class under the class lock', () => {
    ordered(body, [
      'from public.classes where id=p_class and org_id=v_org for share;',
      "if c.id is null then raise exception 'Class access denied' using errcode='42501'; end if;",
      "if v_org is distinct from public.current_org()\n  or not (public.has_role('admin', v_org) or public.teacher_manages_roster(c.id)) then",
      "if c.declined_at is not null then raise exception 'Declined class is closed' using errcode='55000'; end if;",
      "if c.learning_platform<>'ours' then raise exception 'Class learns on another platform' using errcode='42501'; end if;",
      "pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('algorithmics:lesson-access:'||c.id::pg_catalog.text,0));",
      'where cc.org_id=v_org and cc.class_id=c.id and cc.course_id=p_course for share;',
      "if v_version is null or v_version<>p_version then\n  raise exception 'Lesson selection changed' using errcode='40001'; end if;",
      'where l.org_id=v_org and l.course_id=p_course and l.id=any(v_ids)\n  order by l.id for key share of l',
      "if v_lessons<>pg_catalog.cardinality(v_ids) then\n  raise exception 'Lesson selection changed' using errcode='40001'; end if;",
      'order by a.lesson_id for update;',
      // The rows are locked before they are read for the check (review, 5 Oct).
      'filter (where s.done)',
    ]);
    expect(body).toContain('where a.org_id=v_org and a.class_id=c.id and a.lesson_id=any(v_ids)\n  order by a.lesson_id for update;');
    // The same authority rule as the single-lesson path (081000's access_manage policy).
    const policy = all.match(/create policy access_manage on public\.class_lesson_access for all to authenticated[\s\S]*?;/g)?.at(-1) ?? '';
    expect(policy).toContain("(public.has_role('admin') or public.teacher_manages_roster(class_id))");
    expect(latest('teacher_manages_roster')).toContain('select public.teaches_class(p_class) and exists(');
    // No org schedule lock: lesson access is not scheduling (no wait behind the scheduling RPCs or the W1 guard).
    expect(body).not.toMatch(/lock_room_schedule|nowait|for update of c|for no key update|lock_timeout/);
    expect(body.match(/pg_advisory_xact_lock/g)).toHaveLength(1);
    // The provisioning refusal's code and message for a class on another platform; the UI already maps that message.
    expect(latest('provision_student_record')).toContain("raise exception 'Class learns on another platform' using errcode='42501'");
  });

  it('checks every item before the first write and refuses the whole call with 40001 when one is stale', () => {
    const firstWrite = body.search(/\b(?:insert into|update|delete from) public\./);
    const check = body.indexOf("if v_unchanged+v_changed<>pg_catalog.cardinality(v_ids) then\n  raise exception 'Lesson access changed' using errcode='40001'; end if;");
    expect(check).toBeGreaterThan(-1);
    expect(firstWrite).toBeGreaterThan(check);
    // A missing row is ('locked', NULL); done = already the target with no open_at; change = still what the screen showed.
    expect(body).toContain("coalesce(a.state,'locked')=p_target and a.open_at is null as done");
    expect(body).toContain("and coalesce(a.state,'locked')=i.expected_status and a.open_at is not distinct from i.expected_open_at as change");
    expect(body).toContain('left join public.class_lesson_access a on a.org_id=v_org and a.class_id=c.id and a.lesson_id=i.lesson_id');
    // PostgreSQL expands a multi-argument unnest in FROM only when the name is unqualified; ROWS FROM is explicit.
    const zipped = 'rows from (pg_catalog.unnest(v_ids), pg_catalog.unnest(v_states), pg_catalog.unnest(v_opens)) i(lesson_id, expected_status, expected_open_at)';
    expect(body.split(zipped)).toHaveLength(3);
    expect(body).not.toMatch(/unnest\([a-z_]+,/);
    expect(body.match(/raise exception 'Lesson access changed' using errcode='40001'/g)).toHaveLength(3);
    expect(body.match(/raise exception 'Lesson selection changed' using errcode='40001'/g)).toHaveLength(2);
  });

  it('writes with compare-and-set and counted inserts, clearing open_at for both targets', () => {
    ordered(body, [
      'update public.class_lesson_access a set state=p_target, open_at=null',
      'and a.state=i.expected_status and a.open_at is not distinct from i.expected_open_at;',
      'get diagnostics v_written=row_count;',
      "if v_written<>pg_catalog.cardinality(v_update_ids) then\n  raise exception 'Lesson access changed' using errcode='40001'; end if;",
      'insert into public.class_lesson_access(org_id, class_id, course_id, lesson_id, state, open_at)',
      'select v_org, c.id, p_course, x, p_target, null from pg_catalog.unnest(v_insert_ids) x order by x',
      'on conflict (org_id, class_id, lesson_id) do nothing;',
      'get diagnostics v_written=row_count;',
      "if v_written<>pg_catalog.cardinality(v_insert_ids) then\n  raise exception 'Lesson access changed' using errcode='40001'; end if;",
    ]);
    expect(body).not.toMatch(/open_at\s*=\s*(?!null)[a-z]/);
  });

  it('writes only the access rows and one audit row with ids and counts, and never progress, snapshots, XP or classes', () => {
    expect(writes(body)).toEqual(['update public.class_lesson_access', 'insert into public.class_lesson_access', 'insert into public.audit_log', 'insert into public.lesson_access_requests']);
    for (const table of ['lesson_progress', 'code_snapshots', 'xp_ledger', 'predictions', 'notebook_entries', 'activity_events',
      'student_achievements', 'inventory', 'class_members', 'classes set', 'class_courses set', 'teaching_logs', 'sessions']) {
      expect(body, table).not.toMatch(new RegExp(`(?:insert into|update|delete from) public\\.${table.replace(' set', '')}\\b`));
    }
    ordered(body, [
      'if v_changed>0 then',
      'insert into public.audit_log(org_id, actor_id, action, entity, entity_id, detail)',
      "values (v_org, v_me, 'class.lesson_access_bulk_set', 'classes', c.id::pg_catalog.text,",
      "pg_catalog.jsonb_build_object('course_id', p_course, 'version_id', p_version, 'target', p_target,",
      "'lesson_ids', pg_catalog.to_jsonb(array(select x from pg_catalog.unnest(v_update_ids||v_insert_ids) x order by x)),",
      "'changed', v_changed, 'unchanged', v_unchanged, 'total', pg_catalog.cardinality(v_ids)));",
      'end if;',
      "v_result := pg_catalog.jsonb_build_object('class_id', c.id, 'course_id', p_course, 'version_id', p_version, 'target', p_target,",
      "'changed', v_changed, 'unchanged', v_unchanged, 'total', pg_catalog.cardinality(v_ids));",
      'insert into public.lesson_access_requests(org_id, request_id, class_id, actor_id, course_id, version_id, target, items_hash, result)',
      'values (v_org, p_request, c.id, v_me, p_course, p_version, p_target, v_hash, v_result);',
      "return v_result || pg_catalog.jsonb_build_object('replayed', false);",
    ]);
    // Ids and counts only: no lesson title, class name or person in the audit detail.
    const audit = body.slice(body.indexOf('insert into public.audit_log'), body.indexOf('v_result := '));
    expect(audit).not.toMatch(/title|name|display|username|reason/);
    // 500 uuids fit the audit detail's 32 KiB limit with room to spare.
    expect(body).toContain('pg_catalog.jsonb_array_length(p_items) not between 1 and 500\n');
    expect(strip(read('20260927010000_audit.sql'))).toContain('octet_length(detail::text)<=32768');
  });

  it('keeps the single-lesson model it relies on: a missing row is locked, the key and the foreign keys it locks', () => {
    const foundation = strip(read('20260926010000_foundation.sql'));
    expect(foundation).toContain("state text not null default 'locked' check(state in ('hidden','locked','open')), open_at timestamptz,");
    expect(foundation).toContain('primary key(org_id,class_id,lesson_id),');
    expect(foundation).toContain('foreign key(org_id,class_id,course_id) references public.class_courses(org_id,class_id,course_id) on delete cascade,');
    expect(foundation).toContain('foreign key(org_id,course_id,lesson_id) references public.lessons(org_id,course_id,id) on delete cascade');
    // No trigger on class_lesson_access takes other locks behind the RPC's back. The only ones allowed are the history-gap
    // audit triggers (19 Oct), statement-level, whose functions do nothing but append audit_log rows.
    const triggers = [...all.matchAll(/create trigger ([a-z_]+) [^;]*? on public\.class_lesson_access[^;]*?execute function public\.([a-z_]+)\(\)/g)];
    expect(triggers.map(t => t[1]).sort()).toEqual(['audit_lesson_access_added', 'audit_lesson_access_changed', 'audit_lesson_access_removed']);
    const gaps = strip(read('20261019160000_history_gaps.sql'));
    for (const [, , fn] of triggers) {
      const body = gaps.slice(gaps.indexOf(`create function public.${fn}()`), gaps.indexOf('end $$;', gaps.indexOf(`create function public.${fn}()`)));
      expect(body).toContain('perform public.audit_lesson_access_rows(');
      expect(body).not.toMatch(/\b(update|delete|lock|for update|insert into public\.(?!audit_log))/);
    }
    const rows = gaps.slice(gaps.indexOf('create function public.audit_lesson_access_rows('), gaps.indexOf('end $$;', gaps.indexOf('create function public.audit_lesson_access_rows(')));
    expect(rows.match(/insert into [a-z_.]+/g)).toEqual(['insert into public.audit_log']);
    expect(rows).not.toMatch(/\b(update|delete|lock)\b/);
    // The class screen shows a missing row as locked, the same default the RPC uses.
    const screen = readFileSync(new URL('../../apps/web/src/features/operations/ClassesTab.tsx', import.meta.url), 'utf8');
    expect(screen).toContain("defaultValue={access?.state ?? 'locked'}");
  });

  // Review, 5 Oct (the ABA case): a retry after a lost reply must not re-apply over a later change that set a lesson
  // back to what the screen showed. The request id makes the second call return the first's stored result.
  it('replays an applied request id with its stored result, before any check of the rows and with no write', () => {
    ordered(body, [
      "pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('algorithmics:lesson-access:'||c.id::pg_catalog.text,0));",
      'select * into v_done from public.lesson_access_requests r where r.org_id=v_org and r.request_id=p_request;',
      'if v_done.request_id is not null then',
      // Relief, 5 Oct 01:30: the id replays only the same action (course, version, target and the items' hash too).
      "if v_done.class_id<>c.id or v_done.actor_id<>v_me or v_done.course_id<>p_course or v_done.version_id<>p_version\n     or v_done.target<>p_target or v_done.items_hash<>v_hash then\n   raise exception 'Invalid lesson access selection' using errcode='22023'; end if;",
      "return v_done.result || pg_catalog.jsonb_build_object('replayed', true);",
      'where cc.org_id=v_org and cc.class_id=c.id and cc.course_id=p_course for share;',
    ]);
    // The record is written last, in the same transaction as the access rows, and only on success.
    expect(body.lastIndexOf('insert into public.lesson_access_requests')).toBeGreaterThan(body.lastIndexOf('insert into public.audit_log'));
  });

  // Relief, 5 Oct 01:30 (P1): PL/pgSQL ends an IF condition at its first THEN, so a CASE inside it must be in brackets.
  // A text contract cannot parse SQL; this pins the one place, and Relief applies the file in one transaction.
  it('brackets the CASE in the argument check, hashes the items for replay and indexes the cascading key', () => {
    expect(body).toContain("or (case when pg_catalog.jsonb_typeof(p_items)='array' then pg_catalog.jsonb_array_length(p_items) not between 1 and 500\n     else true end) then");
    // The body's only CASE is that bracketed one.
    expect(body.match(/\bcase when\b/g)).toHaveLength(1);
    ordered(body, [
      "v_hash := pg_catalog.md5((select pg_catalog.string_agg(e.value::pg_catalog.text, ',' order by (e.value->>'lesson_id')::pg_catalog.uuid)",
      'from public.lesson_access_requests r where r.org_id=v_org and r.request_id=p_request;',
    ]);
    expect(migration).toContain('create index lesson_access_requests_class on public.lesson_access_requests(org_id, class_id);');
  });
});
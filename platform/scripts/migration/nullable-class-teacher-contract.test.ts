import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Builder source contract for the W3 foundation companion (20261004115900): classes.teacher_id may be NULL for an
// admin-managed, name-only class. It does not execute SQL: Relief owns the pgTAP cases (name-only insert and update by
// an admin, a NULL-teacher class invisible to teachers, pupils and parents, the booking refusals, setting a teacher
// later through the existing guards, existing classes unchanged).
const directory = new URL('../../supabase/migrations/', import.meta.url);
// Checkouts with core.autocrlf write CRLF; the contract is about the SQL, not the line ends.
const read = (name: string) => readFileSync(new URL(name, directory), 'utf8').replace(/\r\n/g, '\n');
const strip = (text: string) => text.replace(/--[^\n]*/g, '');
const files = readdirSync(directory).filter(name => name.endsWith('.sql')).sort();
const all = strip(files.map(read).join('\n'));
const NAME = '20261004115900_nullable_class_teacher.sql';
const migration = strip(read(NAME));
/** The latest definition of a function across every migration (plpgsql or sql), as the database ends up with it. */
const latest = (name: string) => {
  const found = [...all.matchAll(new RegExp(`create (?:or replace )?function public\\.${name}\\([\\s\\S]*?\\$\\$;`, 'g'))].at(-1)?.[0];
  if (!found) throw new Error(`Function missing: ${name}`);
  return found;
};
const ordered = (source: string, steps: string[]) => {
  const positions = steps.map(step => source.indexOf(step));
  expect(positions.every(position => position >= 0), steps.filter((_, i) => positions[i] < 0).join(' | ')).toBe(true);
  expect(positions).toEqual([...positions].sort((a, b) => a - b));
};
const statements = (source: string) => source.split(';').map(statement => statement.trim()).filter(Boolean);
const policies = [...all.matchAll(/create policy [a-z_]+ on public\.[a-z_]+[^;]*;/g)].map(match => match[0]);

describe('nullable class teacher migration (static contract, not DB evidence)', () => {
  it('sorts after the W1 class-teacher guard and before GPT’s W3 operations migration', () => {
    expect(files.indexOf('20261004112600_class_teacher_course_guard.sql')).toBeGreaterThan(-1);
    expect(files.indexOf(NAME)).toBeGreaterThan(files.indexOf('20261004112600_class_teacher_course_guard.sql'));
    expect(NAME < '20261004120000_class_operations_details.sql').toBe(true);
    // After the W3 merge the operations file is in the same directory and must still sort after this one.
    const w3 = files.indexOf('20261004120000_class_operations_details.sql');
    if (w3 >= 0) expect(w3).toBeGreaterThan(files.indexOf(NAME));
  });

  it('drops NOT NULL on classes.teacher_id, documents it, and lets the preflight skip a NULL teacher: no data, policy, key or grant change', () => {
    const [drop, comment] = statements(migration);
    expect(drop).toBe('alter table public.classes alter column teacher_id drop not null');
    expect(comment.startsWith('comment on column public.classes.teacher_id is\n \'Default teacher, or NULL for an admin-managed class')).toBe(true);
    expect(comment).toContain('NULL matches no one: it grants no teacher, pupil or parent access, and booking from the class default refuses it.');
    // The one function redefined: assert_class_teachers_valid, which pgTAP calls again on any database (review, 4 Oct).
    expect([...migration.matchAll(/create (?:or replace )?function public\.([a-z_]+)/g)].map(match => match[1])).toEqual(['assert_class_teachers_valid']);
    const before = strip(read('20260930010000_ops_first_core.sql')).match(/create function public\.assert_class_teachers_valid\(\)[\s\S]*?\$\$;/)![0];
    const after = migration.match(/create or replace function public\.assert_class_teachers_valid\(\)[\s\S]*?\$\$;/)![0];
    expect(after.replace('create or replace function', 'create function').replace(" and c.teacher_id is not null and not exists(", ' and not exists(')).toBe(before);
    expect(migration).toContain('revoke all on function public.assert_class_teachers_valid() from public, anon, authenticated, service_role;');
    expect(migration).not.toMatch(/insert into|update public\.|delete from|truncate|grant |policy|set not null|constraint|create trigger/i);
  });

  it('is the only nullability change of the column, and nothing later makes it NOT NULL again or drops its school key', () => {
    expect([...all.matchAll(/alter table (?:only )?public\.classes[^;]*alter column teacher_id[^;]*;/g)].map(match => match[0]))
      .toEqual(['alter table public.classes alter column teacher_id drop not null;']);
    expect(all).not.toMatch(/alter column teacher_id set not null/);
    const foundation = strip(read('20260926010000_foundation.sql'));
    expect(foundation).toMatch(/create table public\.classes \([\s\S]*? teacher_id uuid not null,[\s\S]*?foreign key\(org_id,teacher_id\) references public\.profiles\(org_id,id\)\n\);/);
    expect(all).not.toContain('classes_org_id_teacher_id_fkey');
    // Every meeting keeps its own teacher: booking needs one.
    expect(strip(read('20260927020000_operations.sql'))).toMatch(/create table public\.sessions \([\s\S]*?teacher_id uuid not null,/);
    expect(all).not.toMatch(/alter table (?:only )?public\.sessions[^;]*teacher_id[^;]*not null/);
  });

  it('keeps every check on a non-NULL teacher: the teacher-role guard and the W1 eligibility guard', () => {
    ordered(latest('guard_class_state'), [
      "if tg_op='INSERT' or new.teacher_id is distinct from old.teacher_id or (old.status='archived' and new.status<>'archived') then",
      'where p.id=new.teacher_id and p.org_id=new.org_id for share;',
      "if found and (v_status not in ('active','frozen') or not exists(select 1 from public.user_roles r",
      "where r.user_id=new.teacher_id and r.org_id=new.org_id and r.role='teacher')) then",
      "raise exception 'Class teacher not allowed' using errcode='42501';",
    ]);
    expect(all).toContain('create trigger guard_class_state before insert or update of teacher_id, status on public.classes');
    expect(all).toContain('create trigger guard_class_teacher_course before update of teacher_id on public.classes\n'
      + ' for each row when (new.teacher_id is not null and new.teacher_id is distinct from old.teacher_id)');
    ordered(latest('guard_class_teacher_course'), [
      'public.try_lock_room_schedule(new.org_id)',
      't.teacher_id=new.teacher_id',
      "raise exception 'Teacher not eligible for course' using errcode='22023'",
    ]);
  });

  it('grants nothing through NULL teachers and binds date-effective access to the active same-school caller', () => {
    const teaches = latest('teaches_class');
    expect(teaches).toContain('public.class_teacher_access_internal(p_class,auth.uid())');
    expect(teaches).toContain('c.org_id=public.current_org()');
    const access=latest('class_teacher_access_internal');
    expect(access).toContain("p.org_id=c.org_id and p.status='active'");
    expect(access).toContain("r.role='teacher'");
    expect(access).toContain("c.status in ('active','paused')");
    expect(access).toContain('p_actor=c.teacher_id');
    expect(access).toContain('c.teacher_effective_from>public.bangkok_date(now()) and p_actor=c.previous_teacher_id');
    expect(access).not.toMatch(/coalesce|is not distinct/);
    expect(all).toContain('revoke all on function public.class_teacher_access_internal(uuid,uuid) from public,anon,authenticated,service_role;');
    expect(all).toContain('grant execute on function public.class_teacher_access(uuid,uuid) to service_role;');
    expect(teaches).not.toMatch(/coalesce|is null|is not distinct/);
    expect(latest('teacher_manages_roster')).toContain('select public.teaches_class(p_class) and exists(');
    for (const helper of ['can_view_class', 'can_view_student', 'can_view_course', 'can_view_lesson', 'can_read_operational_class']) {
      expect(latest(helper), helper).not.toMatch(/coalesce\([^)]*teacher_id|teacher_id is null|teacher_id is not distinct/);
    }
    // Each policy that names a teacher column names it only as "= auth.uid()".
    for (const policy of policies) {
      const uses = policy.match(/\bteacher_id\b/g)?.length ?? 0;
      expect(policy.match(/\bteacher_id\s*=\s*auth\.uid\(\)/g)?.length ?? 0, policy).toBe(uses);
    }
    const classRead = policies.filter(policy => policy.startsWith('create policy class_read on public.classes')).at(-1) ?? '';
    expect(classRead.replace(/\s+/g, ' ')).toContain(
      "public.can_view_class(id) or (declined_at is not null and teacher_id = auth.uid() and public.has_role('teacher'))");
    expect(latest('accept_parent_token')).toContain('join public.classes c on c.org_id=p.org_id and public.class_teacher_access(c.id,p.id)');
    const handler = readFileSync(new URL('../../supabase/functions/_shared/handler.mjs', import.meta.url), 'utf8');
    expect(handler).toContain("client.rpc('class_teacher_access',{p_class:membership.class_id,p_actor:user.id})");
  });

  it('refuses a booking from a teacherless class default before any meeting is inserted (operations, as they stand)', () => {
    ordered(latest('schedule_sessions'), [
      't:=coalesce(p_teacher,public.effective_class_teacher(c.id,public.bangkok_date(p_first_start)));',
      "where r.user_id=t and r.org_id=c.org_id and r.role='teacher' and p.status='active') then raise exception 'Teacher unavailable' using errcode='22023';",
      'insert into public.sessions',
    ]);
    ordered(latest('generate_class_sessions_record'), [
      'v_teacher:=public.effective_class_teacher(c.id,d);',
      "where r.user_id=v_teacher and r.org_id=c.org_id and r.role='teacher' and p.status='active') then raise exception 'Teacher unavailable' using errcode='22023';",
      'insert into public.sessions',
    ]);
    for (const extra of ['create_unscheduled_session', 'schedule_extra_session']) {
      ordered(latest(extra), [
        "if c.id is null or not public.class_teacher_access_internal(c.id,me) then raise exception 'Class access denied' using errcode='42501';",
        'insert into public.sessions',
      ]);
    }
  });

  it('keeps the import and the teacher’s urgent class on a real teacher, and the NOT NULL preflight before this file', () => {
    const upsert = latest('upsert_class_records');
    expect(upsert).toContain("or (v_row ? 'teacher_ref')=(v_row ? 'teacher_id')");
    ordered(upsert, ["raise exception 'Class teacher not allowed' using errcode='42501';", 'insert into public.classes']);
    expect(latest('create_urgent_class_for_current_teacher')).toContain("values (v_org, v_name, v_me, 'active', true)");
    // The preflight runs once inside 20260930010000; from this file on it counts only a set teacher that may not teach.
    const calls = files.filter(file => strip(read(file)).includes('select public.assert_class_teachers_valid();'));
    expect(calls).toEqual(['20260930010000_ops_first_core.sql']);
    expect(latest('assert_class_teachers_valid')).toContain("where c.status<>'archived' and assigned.teacher is not null and not exists(");
    expect(latest('assert_class_teachers_valid')).toContain('array[c.teacher_id,case when c.teacher_effective_from>public.bangkok_date(now()) then c.previous_teacher_id end]');
    expect(latest('assert_class_teachers_valid')).toContain("p.id=assigned.teacher and p.org_id=c.org_id and p.status in ('active','frozen')");
  });

  // Review, 4 Oct: three-valued logic is how a NULL teacher would slip through (not (NULL = me) is NULL, so a
  // plpgsql IF skips its raise). No function that reads classes may compare a teacher column that way.
  it('no latest function that reads classes compares a teacher column with <>, !=, not (… =), not in or is not distinct', () => {
    const names = [...new Set([...all.matchAll(/create (?:or replace )?function public\.([a-z_]+)\(/g)].map(match => match[1]))];
    const risky = [/teacher_id\s*(?:<>|!=)/, /(?:<>|!=)\s*[a-z_.]*teacher_id/, /not\s*\(\s*[a-z_]*\.?teacher_id\s*=/, /teacher_id\s+not\s+in\b/, /teacher_id\s+is\s+not\s+distinct/];
    // Known safe: teaching_log_evidence and save_operational_course's meeting check compare sessions' NOT NULL teacher;
    // save_operational_course's class check tests is not null first.
    // find_visitors (T2 P7) checks the meeting's NOT NULL teacher (s is a sessions row) after has_role('teacher'),
    // so a missing auth.uid() already raised; it reads classes only to list other classes' pupils.
    const allowed = ['s.teacher_id<>l.author_id', 'not (s.teacher_id=any(ids))', 'c.teacher_id is not null and not (c.teacher_id=any(ids))',
      "not public.has_role('teacher') or not (s.teacher_id=auth.uid() or public.teaches_class(s.class_id))"];
    const hits = names.flatMap(name => {
      const body = latest(name);
      if (!/public\.classes\b/.test(body)) return [];
      const cleaned = allowed.reduce((text, safe) => text.split(safe).join(''), body);
      return risky.filter(pattern => pattern.test(cleaned)).map(pattern => `${name}: ${pattern}`);
    });
    expect(hits).toEqual([]);
  });
});

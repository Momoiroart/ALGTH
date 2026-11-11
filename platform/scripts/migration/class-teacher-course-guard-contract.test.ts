import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Builder source contract for the W1 foundation companion (20261004112600). It does not execute SQL: Relief owns
// the pgTAP cases, the purge pins and the concurrent races (assignment or restriction versus a class-teacher change).
const directory = new URL('../../supabase/migrations/', import.meta.url);
// Checkouts with core.autocrlf write CRLF; the contract is about the SQL, not the line ends.
const read = (name: string) => readFileSync(new URL(name, directory), 'utf8').replace(/\r\n/g, '\n');
const strip = (text: string) => text.replace(/--[^\n]*/g, '');
const files = readdirSync(directory).filter(name => name.endsWith('.sql')).sort();
const all = strip(files.map(read).join('\n'));
const guard = strip(read('20261004112600_class_teacher_course_guard.sql'));
/** The latest definition of a function across every migration, as the database ends up with it. */
const latest = (name: string) =>
  [...all.matchAll(new RegExp(`create (?:or replace )?function public\\.${name}\\([\\s\\S]*?end \\$\\$;`, 'g'))].at(-1)?.[0] ?? '';
const body = (source: string, name: string) => {
  const match = source.match(new RegExp(`create function public\\.${name}\\([\\s\\S]*?as \\$\\$([\\s\\S]*?)end \\$\\$;`));
  if (!match) throw new Error(`Function missing: ${name}`);
  return match[1];
};
const ordered = (source: string, steps: string[]) => {
  const positions = steps.map(step => source.indexOf(step));
  expect(positions.every(position => position >= 0), steps.filter((_, i) => positions[i] < 0).join(' | ')).toBe(true);
  expect(positions).toEqual([...positions].sort((a, b) => a - b));
};
const tryLock = body(guard, 'try_lock_room_schedule');
const trigger = body(guard, 'guard_class_teacher_course');

describe('class-teacher course guard migration (static contract, not DB evidence)', () => {
  it('sorts after both W1 migrations and adds only the two private functions and the trigger, writing no data', () => {
    expect(files.indexOf('20261004112600_class_teacher_course_guard.sql')).toBeGreaterThan(files.indexOf('20261004112500_operational_course_review_guards.sql'));
    expect([...guard.matchAll(/create function public\.([a-z_]+)\(/g)].map(match => match[1])).toEqual(['try_lock_room_schedule', 'guard_class_teacher_course']);
    expect(guard).not.toMatch(/create or replace|alter table|drop |grant |insert into|update public\.|delete from|truncate/i);
    expect(guard.match(/language plpgsql volatile security definer set search_path=pg_catalog as/g)).toHaveLength(2);
    expect(guard).toContain('revoke all on function public.try_lock_room_schedule(uuid) from public,anon,authenticated,service_role;');
    expect(guard).toContain('revoke all on function public.guard_class_teacher_course() from public,anon,authenticated,service_role;');
  });

  it('tries the very lock set_class_operational_course and save_operational_course wait for, never waiting itself', () => {
    const key = latest('lock_room_schedule').match(/hashtextextended\('([^']+)'\|\|p_org::text,0\)/)?.[1];
    expect(key).toBe('algorithmics:room-schedule:');
    expect(tryLock).toContain(`pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('${key}'||p_org::pg_catalog.text,0))`);
    expect(tryLock).toContain("if p_org is null then raise exception 'Organization required' using errcode='42501'; end if;");
    for (const rpc of ['set_class_operational_course', 'save_operational_course']) {
      expect(latest(rpc)).toContain('perform public.lock_room_schedule(org);');
    }
    // A wait while the class row is held would invert every scheduling RPC's org-then-class order.
    expect(trigger).not.toMatch(/(?<!try_)lock_room_schedule\(|pg_advisory_xact_lock|lock_timeout|for (?:share|update)/);
    expect(trigger).toContain("if not public.try_lock_room_schedule(new.org_id) then\n  raise exception 'Schedule busy' using errcode='55P03'; end if;");
  });

  it('refuses outside READ COMMITTED, then locks, then reads the course and its list, then refuses an ineligible teacher', () => {
    ordered(trigger, [
      "pg_catalog.current_setting('transaction_isolation') collate pg_catalog.\"C\" is distinct from 'read committed'",
      "raise exception 'Class teacher change blocked' using errcode='55000'",
      'public.try_lock_room_schedule(new.org_id)',
      'from public.class_operational_courses cc join public.operational_courses c',
      'cc.class_id=new.id and c.restrict_teachers',
      'from public.operational_course_teachers t',
      't.teacher_id=new.teacher_id',
      "raise exception 'Teacher not eligible for course' using errcode='22023'",
      'return new;',
    ]);
  });

  it('uses the meeting guard’s refusal, which the operations UI already explains, and 55P03 as its busy code', () => {
    expect(latest('guard_session_course_teacher')).toContain("raise exception 'Teacher not eligible for course' using errcode='22023'");
    const ops = readFileSync(new URL('../../apps/web/src/features/operations/useOps.ts', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(ops).toContain("if (message === 'Teacher not eligible for course') return copy.courseTeacherIneligible;");
    expect(ops).toMatch(/case '40001': case '40P01': case '55P03': return copy\.errors\.busy;/);
  });

  it('fires on an update of teacher_id to a different non-NULL teacher only, after the decline and teacher-role guards', () => {
    expect(guard).toContain('create trigger guard_class_teacher_course before update of teacher_id on public.classes\n'
      + ' for each row when (new.teacher_id is not null and new.teacher_id is distinct from old.teacher_id)\n'
      + ' execute function public.guard_class_teacher_course();');
    // BEFORE row triggers on one table fire in name order (C collation).
    const names = [...all.matchAll(/create trigger ([a-z_]+) before [^;]*? on public\.classes/g)].map(match => match[1]).sort();
    expect(names).toEqual(['guard_class_decline', 'guard_class_source_ref', 'guard_class_state', 'guard_class_teacher_course', 'guard_class_teacher_handover', 'normalize_class_pattern']);
    const handover=latest('guard_class_teacher_handover');
    expect(handover).toContain("p.org_id=new.org_id and p.status in ('active','frozen') and r.role='teacher'");
    expect(handover).toContain('t.teacher_id=new.previous_teacher_id');
    expect(handover).toContain("raise exception 'Teacher not eligible for course' using errcode='22023'");
    expect(all).toContain('revoke all on function public.guard_class_teacher_handover() from public,anon,authenticated,service_role;');
  });

  it('leaves the purge to its catalog-driven staff-reference refusal, which covers the eligibility list before any delete', () => {
    // Defined in 20260930040000, replaced in 20261023213000 (fee records) and 20261110090000 (pupil leaves); the latest keeps the order below.
    expect([...all.matchAll(/create (?:or replace )?function public\.purge_roster_pupil\(/g)]).toHaveLength(3);
    const purge = latest('purge_roster_pupil');
    ordered(purge, [
      "where c.contype='f' and c.confrelid='public.profiles'::pg_catalog.regclass and c.confdeltype<>'c'",
      "if v_hit then raise exception 'Purge blocked' using errcode='55000'; end if;",
      'delete from public.person_refs',
    ]);
    // The eligibility list's profile key is NO ACTION (no ON DELETE clause), so the loop above includes it.
    const catalog = strip(read('20261004101500_operational_courses.sql'));
    expect(catalog).toMatch(/create table public\.operational_course_teachers \([\s\S]*?foreign key \(org_id,teacher_id\) references public\.profiles\(org_id,id\)\n\);/);
    // ...and no later migration redefines that key.
    expect(all).not.toMatch(/alter table (?:only )?public\.operational_course_teachers[^;]*(?:constraint|foreign key)/);
  });

  // With the try-lock either shape is deadlock-free (a class FOR SHARE after the org lock only makes a concurrent
  // teacher edit 55P03), so only the order is pinned: the org lock before the class read (review, 4 Oct).
  it('the W1 assignment RPC takes the org lock before it reads the class', () => {
    const assign = latest('set_class_operational_course');
    const lock = assign.indexOf('lock_room_schedule('); const read = assign.indexOf('from public.classes');
    expect(lock).toBeGreaterThan(-1);
    expect(read).toBeGreaterThan(lock);
  });
});

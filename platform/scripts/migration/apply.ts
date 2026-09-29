import type { Code } from './codes.ts';
import { MigrationError } from './errors.ts';
import { Counts } from './output.ts';
import { addDays, isCodeShape, isoWeekday, type IsoDate } from './parse.ts';
import { holdsContact } from './screen.ts';
import type { LoadPlan, PlanClass, Slot } from './project.ts';
import type { TabKey } from './tabs.ts';

/**
 * R8 `apply` steps (MIGRATION_PLAN 7.7, 8.3, 8.4). Names and values come from the load plan, which `project` wrote
 * from the originals; only validated decisions come from the workbook (the admin-typed nickname is the one typed
 * value). Every step is idempotent on the server, so a step can be re-run after an interruption. The state file
 * keeps IDs only (the run, and the room and class IDs by row ID).
 */
export type Decisions = Readonly<Partial<Record<TabKey, ReadonlyMap<string, Readonly<Record<string, string>>>>>>;
export type ApplyState = {
  version: 1; run_id: string; rooms: Record<string, string>; classes: Record<string, string>; counts: Record<string, number>;
  /** The plan and the target this state belongs to (SHA-256 of the load plan; first 16 hex of the target URL's SHA-256). */
  plan_sha256: string; target: string;
};
/** A meeting the sessions step could not place: the class row ID, the date, the start, the kind of clash, the other class's code. */
export type Clash = { row_id: string; date: string; start: string; type: 'teacher' | 'room' | 'room_unavailable'; other_code: string | null };
/** A class code as the clash file shows it: plain and not contact-like, else '?' (rule 12; the server's K2 codes may be odd). */
// A code of the observed shape (pw12, id101) cannot hold a contact and shows as it is (Claude 05:17 P3 #3).
const clashCode = (code: unknown) => code === null || code === undefined ? null
  : typeof code === 'string' && (isCodeShape(code) || (/^[^\p{Cc}\p{Cf}]{1,60}$/u.test(code) && !holdsContact(code))) ? code : '?';
/** A row the server refused or could not match: its row ID and a code (a SQLSTATE or 'missing'), never a value. */
export type Issue = { step: Step; row_id: string; code: string };
export type Remote = {
  rpc<T>(name: string, args: Record<string, unknown>): Promise<T>;
  edge<T>(name: string, body: Record<string, unknown>): Promise<T>;
};
export type Step = 'teachers' | 'rooms' | 'classes' | 'pupils' | 'sessions' | 'close';
export const STEPS: readonly Step[] = ['teachers', 'rooms', 'classes', 'pupils', 'sessions', 'close'];
export type StepContext = {
  remote: Remote; plan: LoadPlan; decisions: Decisions; state: ApplyState; counts: Counts; issues: Issue[];
  /** 'real-data' dry runs create teacher logins (cards dropped in memory); production only links logins made in the app. */
  targetKind: 'real-data' | 'production' | 'synthetic';
  today: IsoDate; closureDays: readonly IsoDate[];
  /** sessions only: count and list what would be created, change nothing (runbook 8.4 step 9). */
  dryRun: boolean; clashes: Clash[];
  /** Each room's sharing as the server keeps it, by room ID: the dry run reads it (Claude 04:22 R8 P3 #1). */
  roomShared?: ReadonlyMap<string, boolean>;
  /** Keeps the state (IDs so far) after each page, so an interrupted step resumes from the last page (review P3). */
  save?: () => Promise<void>;
};
type PageResult = { created?: number; existing?: number; linked?: number; missing?: unknown[]; errors?: { row: number; sqlstate: string }[] };

const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** What classRow needs: verify builds class names with it too, without a remote. */
export type PlanView = Pick<StepContext, 'plan' | 'decisions' | 'state'>;
const decision = (context: PlanView, tab: TabKey, rowId: string) => context.decisions[tab]?.get(rowId) ?? {};
const pages = <T>(items: readonly T[], size: number) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size));
/** Page results into counts, and refused or missing rows into issues by row ID (codes only, never values). */
function tally(context: StepContext, step: Step, rowIds: readonly string[], result: PageResult) {
  for (const key of ['created', 'existing', 'linked'] as const) if (typeof result[key] === 'number') context.counts.add(`${step}.${key}`, result[key]!);
  const rowId = (row: unknown) => typeof row === 'number' && rowIds[row - 1] ? rowIds[row - 1] : 'unknown';
  if (Array.isArray(result.missing)) {
    context.counts.add(`${step}.missing`, result.missing.length);
    for (const entry of result.missing) context.issues.push({ step, row_id: rowId((entry as { row?: unknown })?.row), code: 'missing' });
  }
  if (Array.isArray(result.errors)) {
    context.counts.add(`${step}.errors`, result.errors.length);
    for (const entry of result.errors) {
      const code = typeof entry?.sqlstate === 'string' && /^[0-9A-Z]{5}$/.test(entry.sqlstate) ? entry.sqlstate : 'error';
      context.issues.push({ step, row_id: rowId(entry?.row), code });
    }
  }
}

/** A class the admin runs: 'run' on the running tab, or on the codes tab with a code fix. */
const runs = (context: PlanView, plan: PlanClass) => {
  const chosen = plan.code ? decision(context, 'running', plan.row_id) : decision(context, 'codes', plan.row_id);
  return chosen.decision === 'run' && Boolean(plan.code || chosen.code_fix);
};
/**
 * The teachers the admin kept who teach at least one class the admin runs, with a login email and an application ref
 * (rule 14; D6: the others stay on the old sheet).
 */
const keptTeachers = (context: PlanView) => context.plan.teachers.filter(teacher =>
  decision(context, 'teachers', teacher.row_id).decision === 'load' && teacher.email !== null && teacher.ref !== null
  && context.plan.classes.some(plan => plan.teacher_row === teacher.row_id && wouldLoad(context, plan)));
/** A class the admin runs whose schedule is complete once the admin's fixes apply (the checks classRow makes first). */
function wouldLoad(context: PlanView, plan: PlanClass) {
  if (!runs(context, plan)) return false;
  const fix = decision(context, 'schedule', plan.row_id);
  const days = fix.days_fix ? fix.days_fix.split('+') : plan.parts.days;
  return days.length > 0 && Boolean(fix.start_fix ?? plan.parts.start) && Boolean(fix.minutes_fix ?? plan.parts.minutes);
}

async function teachers(context: StepContext) {
  const kept = keptTeachers(context);
  if (context.targetKind !== 'production') {
    // Dry runs make the logins here; the cards come back and are dropped at once (8.3 makes the real ones in the app).
    for (const teacher of kept) {
      // A label the projection withheld (rule 12) cannot name a login: counted apart and listed by row ID, not sent,
      // so it no longer counts as 'existing' (Claude 04:22 R4 P3 #8). The link below then finds it missing.
      if (!teacher.label) {
        context.counts.add('teachers.label_missing');
        context.issues.push({ step: 'teachers', row_id: teacher.row_id, code: 'label_missing' });
        continue;
      }
      try {
        await context.remote.edge('provision-teacher', { email: teacher.email, display_name: teacher.label });
        context.counts.add('teachers.provisioned');
      } catch (error) {
        if (!(error instanceof MigrationError) || error.code !== 'edge_failed') throw error;
        context.counts.add('teachers.existing');   // most often the login already exists; the link below checks
      }
    }
  }
  for (const page of pages(kept, 100)) {
    const rows = page.map((teacher, index) => ({ row: index + 1, email: teacher.email, ref: teacher.ref }));
    tally(context, 'teachers', page.map(teacher => teacher.row_id), await context.remote.rpc<PageResult>('import_link_teachers', { p_run: context.state.run_id, p_rows: rows }));
  }
}

async function rooms(context: StepContext) {
  const wanted = context.plan.rooms.flatMap(room => {
    const chosen = decision(context, 'rooms', room.row_id);
    if (!chosen.room) { context.counts.add('rooms.skipped'); return []; }
    const branch = room.branch_row ? decision(context, 'branches', room.branch_row).branch ?? '' : '';
    return [{ rowId: room.row_id, name: chosen.room, branch, shared: chosen.shared === 'yes' }];
  });
  for (const page of pages(wanted, 100)) {
    const result = await context.remote.rpc<PageResult & { rooms: { row: number; id: string }[] }>('import_rooms', {
      p_run: context.state.run_id, p_rows: page.map((room, index) => ({ row: index + 1, name: room.name, branch: room.branch, shared: room.shared })),
    });
    for (const done of result.rooms ?? []) context.state.rooms[page[done.row - 1].rowId] = done.id;
    await context.save?.();
    tally(context, 'rooms', page.map(room => room.rowId), result);
  }
}

/** A class's final code: its own, or the admin's code fix on the codes tab. */
const finalCode = (context: PlanView, plan: PlanClass) => plan.code || decision(context, 'codes', plan.row_id).code_fix;

/** The class as loaded: its code (or the admin's fix), the pattern with the admin's schedule fixes and room, and the name. */
export function classRow(context: PlanView, plan: PlanClass) {
  const running = plan.code ? decision(context, 'running', plan.row_id) : decision(context, 'codes', plan.row_id);
  if (running.decision !== 'run') return { skip: null };
  const code = finalCode(context, plan);
  if (!code) return { skip: 'missing_code' as Code };
  // The admin's schedule fixes (running and codes-tab rows alike) complete the readable parts field by field.
  const fix = decision(context, 'schedule', plan.row_id);
  const days = fix.days_fix ? fix.days_fix.split('+').map(Number) : plan.parts.days;
  const start = fix.start_fix ?? plan.parts.start, minutes = fix.minutes_fix ? Number(fix.minutes_fix) : plan.parts.minutes;
  // A class still without a full weekly slot is not loaded (review P2 #4): an empty pattern would never get meetings.
  // Checked before the teacher, whose own check (wouldLoad) already leaves such a class out.
  if (!days.length || !start || !minutes) return { skip: 'pattern_missing' as Code };
  const teacher = context.plan.teachers.find(entry => entry.row_id === plan.teacher_row);
  if (!teacher || !keptTeachers(context).includes(teacher)) return { skip: 'teacher_unmatched' as Code };
  const room = plan.room_row ? context.state.rooms[plan.room_row] : undefined;
  // A room the admin named but the rooms step did not create stops the class: it would load without its room for good.
  if (plan.room_row && !room && decision(context, 'rooms', plan.room_row).room) return { skip: 'room_missing' as Code };
  const pattern: (Slot & { room_id?: string })[] = days.map(day => ({ day, start, minutes, ...(room ? { room_id: room } : {}) }));
  const course = plan.course_row ? decision(context, 'courses', plan.course_row).course ?? '' : '';
  const when = pattern.length ? `${pattern.map(slot => DAY[slot.day - 1]).join('+')} ${pattern[0].start}` : '';
  const name = [code, course, when].filter(Boolean).join(' · ').slice(0, 120);
  const branch = plan.branch_row ? decision(context, 'branches', plan.branch_row).branch ?? '' : '';
  // A suspect end date is loaded open unless the admin keeps it; 'clear' always opens it.
  const ends = fix.end_date === 'clear' ? null : fix.end_date === 'keep' ? plan.ends_on : plan.end_suspect ? null : plan.ends_on;
  return {
    skip: null, code, row: {
      source_ref: `classdb:${code}`, name, teacher_ref: teacher.ref, learning_platform: 'algonova', code, branch,
      weekly_pattern: pattern, starts_on: plan.starts_on, ends_on: ends,
    },
  };
}

async function classes(context: StepContext) {
  const wanted = context.plan.classes.flatMap(plan => {
    const built = classRow(context, plan);
    if (built.skip) context.counts.add(`classes.${built.skip}`);
    return built.row ? [{ rowId: plan.row_id, row: built.row }] : [];
  });
  for (const page of pages(wanted, 100)) {
    const result = await context.remote.rpc<PageResult & { classes: { row: number; id: string }[] }>('import_classes', {
      p_run: context.state.run_id, p_rows: page.map((entry, index) => ({ row: index + 1, ...entry.row })),
    });
    for (const done of result.classes ?? []) context.state.classes[page[done.row - 1].rowId] = done.id;
    await context.save?.();
    tally(context, 'classes', page.map(entry => entry.rowId), result);
  }
}

async function pupils(context: StepContext) {
  const loaded = context.plan.classes.filter(plan => context.state.classes[plan.row_id]);
  const people = context.plan.pupils.flatMap(pupil => {
    const chosen = decision(context, 'roster', pupil.row_id);
    const name = chosen.nickname ?? pupil.display_name;
    if (chosen.decision !== 'load' || !name || !loaded.some(plan => plan.members.includes(pupil.row_id))) { context.counts.add('pupils.skipped'); return []; }
    return [{ source_ref: pupil.row_id, display_name: name }];
  });
  for (const page of pages(people, 25)) {
    const members = loaded.flatMap(plan => {
      const code = finalCode(context, plan);
      // A member counts from the class start, or from today when the class starts later (K14: never in the future).
      const joined = plan.starts_on && plan.starts_on <= context.today ? plan.starts_on : context.today;
      return plan.members.filter(ref => page.some(person => person.source_ref === ref))
        .map(ref => ({ class_ref: `classdb:${code}`, person_ref: ref, joined_at: joined }));
    });
    const result = await context.remote.edge<{ created: number; existing: number; members_added: number }>('bulk-people', {
      people: page, members, run_id: context.state.run_id,
    });
    context.counts.add('pupils.created', result.created);
    context.counts.add('pupils.existing', result.existing);
    context.counts.add('pupils.members_added', result.members_added);
  }
}

async function sessions(context: StepContext) {
  for (const plan of context.plan.classes) {
    const id = context.state.classes[plan.row_id];
    if (!id) continue;
    const course = plan.course_row ? decision(context, 'courses', plan.course_row) : {};
    let result: { created: number; skipped: number; clash_count: number; closed_days: number; clashes?: unknown };
    try {
      result = await context.remote.rpc('generate_class_sessions', {
        p_class: id, p_from: context.plan.go_live, p_to: addDays(context.plan.go_live, 27), p_kind: 'weekly',
        p_pay_kind: course.kind ?? 'regular', p_course_levels: course.pay_level && course.pay_level !== 'none' ? [course.pay_level] : [],
        p_skip_dates: context.closureDays, p_dry_run: context.dryRun,
      });
    } catch (error) {
      // A class the server refuses (its teacher frozen, the class paused) is an issue by row ID, and the other
      // classes still get their meetings (review R15a F4). Anything else (sign-in, network, a Node error) stops the step.
      const { code, rpc } = (error ?? {}) as { code?: unknown; rpc?: unknown };
      if (rpc !== true || typeof code !== 'string' || !/^[0-9A-Z]{5}$/.test(code)) throw error;
      context.counts.add('sessions.errors');
      context.issues.push({ step: 'sessions', row_id: plan.row_id, code });
      continue;
    }
    for (const key of ['created', 'skipped', 'clash_count', 'closed_days'] as const) context.counts.add(`sessions.${key}`, result[key]);
    // The clash list for the admin to settle (rule 18): shapes checked, so only dates, times, kinds and codes are kept.
    for (const clash of Array.isArray(result.clashes) ? result.clashes as Record<string, unknown>[] : []) {
      const { date, start, type, other_code: other } = clash ?? {};
      if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || typeof start !== 'string' || !/^\d{2}:\d{2}$/.test(start)
        || (type !== 'teacher' && type !== 'room' && type !== 'room_unavailable')) {
        context.counts.add('sessions.errors');
        continue;
      }
      context.clashes.push({ row_id: plan.row_id, date, start, type, other_code: clashCode(other) });
    }
  }
  // A dry run makes no meetings, so the server cannot see two classes of this run clash with each other: they are
  // checked here from the weekly slots (the same teacher, or the same room unless the admin made it shared).
  if (context.dryRun) for (const clash of runClashes(context)) { context.counts.add('sessions.clash_count'); context.clashes.push(clash); }
}

const minutesOf = (start: string) => Number(start.slice(0, 2)) * 60 + Number(start.slice(3, 5));
/** Clashes between the loaded classes of this run over the four weeks from go-live, closure days left out. */
export function runClashes(context: PlanView & Pick<StepContext, 'closureDays' | 'roomShared'>): Clash[] {
  const loaded = context.plan.classes.filter(plan => context.state.classes[plan.row_id])
    .map(plan => ({ plan, built: classRow(context, plan) })).filter(entry => entry.built.row);
  // What the server compares (Claude 02:18 R8 P3): one teacher, and one room by the ID the rooms step created (two room
  // rows it merged are one room) unless the room is shared, on the dates each class meets, clipped as
  // generate_class_sessions clips them (go-live to 4 weeks later, within the class's dates). A room is shared as the
  // server keeps it (an existing room keeps its own flag, merged rows the first row's; Claude 04:22 R8 P3 #1), or,
  // when that was not read, as the admin chose.
  const shared = (plan: PlanClass, room: string) =>
    context.roomShared?.get(room) ?? (plan.room_row !== null && decision(context, 'rooms', plan.room_row).shared === 'yes');
  // One person may have two refs (two applications, one email), which the server links to one login: the teacher is
  // compared by email when there is one (Claude 04:22 R8 P3 #5).
  const teacherOf = (ref: string | null) => {
    const email = ref === null ? null : context.plan.teachers.find(entry => entry.ref === ref)?.email?.toLowerCase();
    return email ? `email:${email}` : `ref:${ref}`;
  };
  const last = addDays(context.plan.go_live, 27);
  // The server's placement (Claude 06:21 R8 P3): the sessions step runs the classes in plan order, each over its dates
  // and then its slots, and a meeting that clashes with one already placed is refused and never made. So each meeting
  // is checked against the meetings placed before it, listed on its own class when it clashes (once), and placed only
  // when it does not: in a chain (Z, A over Z, B over A only), B meets, as on the server.
  const placed: { teacher: string; room: string | undefined; roomShared: boolean; date: string; from: number; to: number; code: string }[] = [];
  const clashes: Clash[] = [];
  for (const { plan, built } of loaded) {
    const row = built.row!, teacher = teacherOf(row.teacher_ref);
    const from = [context.plan.go_live, row.starts_on].filter((date): date is string => Boolean(date)).sort().at(-1)!;
    const to = [last, row.ends_on].filter((date): date is string => Boolean(date)).sort()[0];
    for (let date = from; date <= to; date = addDays(date, 1)) {
      if (context.closureDays.includes(date)) continue;
      for (const slot of row.weekly_pattern) {
        if (isoWeekday(date) !== slot.day) continue;
        const start = minutesOf(slot.start), end = start + slot.minutes;
        const room = slot.room_id, roomShared = room !== undefined && shared(plan, room);
        const hit = placed.find(meeting => meeting.date === date && start < meeting.to && meeting.from < end
          && (meeting.teacher === teacher || (room !== undefined && meeting.room === room && !roomShared && !meeting.roomShared)));
        if (hit) {
          clashes.push({ row_id: plan.row_id, date, start: slot.start, type: hit.teacher === teacher ? 'teacher' : 'room', other_code: clashCode(hit.code) });
          continue;
        }
        placed.push({ teacher, room, roomShared, date, from: start, to: end, code: built.code ?? '' });
      }
    }
  }
  return clashes;
}

/** Closes the run as applied, with the counts every step has added to the state file. */
async function close(context: StepContext) {
  await context.remote.rpc('close_migration_run', { p_run: context.state.run_id, p_status: 'applied', p_counts: context.state.counts });
}

export async function runStep(step: Step, context: StepContext) {
  if (step === 'teachers') return teachers(context);
  if (step === 'rooms') return rooms(context);
  if (step === 'classes') return classes(context);
  if (step === 'pupils') return pupils(context);
  if (step === 'sessions') return sessions(context);
  return close(context);
}


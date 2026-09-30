import { existsSync } from 'node:fs';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { freshFirstLoginStudent } from '../support/first-login-student';
import { freshLearner, pinPosn, posnLesson } from '../support/learner';
import { demoOrg, fixtureId, readLocalSql, removeFixtureSql, runLocalSql, runner, seedPassword, studentAccountSql } from '../support/local-db';
import { capture } from './support';

// User manual pack (Relief, for the Owner's request of 30 Sep 21:54): every function of the current build, for the
// Owner's user manual, on a PC (1440×900) and a phone (390×844), in Thai and English. The tablet project is skipped.
//
// WHEN: only after W4 (Thu 1 Oct), once the 11 new migrations (20260930010000-110000) are installed on the demo DB and
// this checkout holds master after W4. The review server serves THIS checkout's web app (PW_PORT, default 5176), so
// merge master into this branch after W4 first. The sign-in, student and parent tests (01-21) run at any time; every
// teacher and admin test skips, saying what is missing, while a W4 migration is not installed or this checkout's web
// app is from before W4.
// Run it only inside a DB/browser window posted in docs/TEAM_CHAT.md: it adds synthetic fixtures to the demo DB and
// removes them after each test.
//
// RUN, from platform/ (about half an hour):
//   Git Bash:    REVIEW_TOPIC=user-manual pnpm review manual.review
//   PowerShell:  $env:REVIEW_TOPIC='user-manual'; pnpm review manual.review
// The last word keeps the run to this file. Without it every *.review.ts pack runs into the same folder, and the
// showcase's 01-login pictures would overwrite these. The tests also skip unless REVIEW_TOPIC is user-manual, so the
// pack always lands in D:/prototype1/review/<date>_<time>_user-manual/.
//
// PICTURES: <pack>/<desktop|phone>/<id>-<th|en>.png, exactly one file per id, language and device (the phone picture
// is the screen that holds the function, never a stitched page), listed in the pack's index.html with what to check.
//
// SAFETY: synthetic fixtures only (…@example.test accounts and demo-school rows with this spec's own id prefixes
// ca55/5e55/5d55/a055/7e55), made per test and removed in afterEach, pass or fail; leftovers of a stopped run (this
// runner only) are swept before each test, which is safe because the review config runs one test at a time (keep
// workers at 1). The shared demo accounts are only signed in to and looked at: no New card, pause, reset or password
// change on them. The forced first password change uses a flagged teacher made for the run (never
// demo.teacher.first). Card passwords are blurred in the pictures.
//
// CHECK BY HAND (Owner test-handoff rule): http://127.0.0.1:5175/login, password LocalDemo!2026 for every account.
//   Student choice: demo.student.ready
//   Parent, teacher or admin choice: demo.parent.a@example.test, demo.teacher.a@example.test, demo.admin.a@example.test
//   Forced first change: as the admin, Classes > Create a teacher account, then sign in with that card.
//
// PICTURE IDS (titles in Thai and English, and what each must show: SHOTS below)
//   Sign-in    01-login, 02-login-adult, 03-first-password, 04-first-explorer
//   Student    10-student-home, 11-student-lessons, 12-student-luau-lesson, 13-student-posn-lesson, 14-student-me,
//              15-student-world
//   Parent     20-parent-home, 21-parent-class-details
//   Teacher    30-teacher-classes, 31-teacher-home, 32-teacher-calendar, 33-teacher-meeting,
//              34-teacher-report-comments, 35-teacher-income
//   W4 staff   40-admin-classes-details, 41-admin-add-pupil-nologin, 42-admin-teacher-accounts, 43-admin-new-card,
//              44-admin-calendar-change-session, 45-teacher-move-session, 46-admin-report-review-comments,
//              47-staff-change-password, 48-staff-forced-first-change, 49-staff-forced-saved
//   Admin      50-admin-home, 51-admin-class-filters, 52-admin-create-teacher, 53-admin-teacher-paused,
//              54-admin-calendar, 55-admin-session-type, 56-admin-approvals, 57-admin-pay, 58-admin-audit,
//              59-admin-class-tools
const SHOTS = {
  '01-login': { th: 'หน้าเข้าสู่ระบบ', en: 'Sign-in page',
    check: 'The story world with Beep and the mission card, and the sign-in card: "Student" is chosen, with Username, Password (with a show button) and Sign in. The language switch is at the top right. Phone: the sign-in card is on the first screen.' },
  '02-login-adult': { th: 'เข้าสู่ระบบแบบผู้ปกครอง ครู หรือผู้ดูแล', en: 'Sign-in for parents, teachers and admins',
    check: '"Parent, teacher or admin" is chosen: the first box asks for an email, and the line under the form says to use the account the school gave.' },
  '03-first-password': { th: 'นักเรียนเข้าระบบครั้งแรก: ตั้งรหัสผ่านเอง', en: 'A pupil’s first sign-in: choose a password',
    check: 'A new sample pupil signed in with the login-card password and was sent here: "Make this password yours", a new password typed (hidden) with the length bar under it (10 characters or more), "Type it again" and "Save my password".' },
  '04-first-explorer': { th: 'นักเรียนเข้าระบบครั้งแรก: สร้างนักสำรวจ', en: 'A pupil’s first sign-in: make the explorer',
    check: 'Right after the password is saved: "Make your explorer", step 1 of 5, a big preview, the shape and skin choices, Back and Next.' },
  '10-student-home': { th: 'หน้าแรกของนักเรียน', en: 'Student home',
    check: 'A sample learner with two finished Luau lessons: the welcome banner with the explorer, level and XP; Next up with the progress ring; the highlights; Your path and My discoveries.' },
  '11-student-lessons': { th: 'บทเรียนของฉัน', en: 'My lessons',
    check: 'The units (chips on the phone) and the lesson cards with their state and one action each: done, ready to start, or locked with a note that the teacher opens it.' },
  '12-student-luau-lesson': { th: 'บทเรียน Luau', en: 'A Luau lesson',
    check: 'The lesson workspace: the mission and steps, the code editor with Run, and the 3D world (stacked on the phone). Run checks the code in the browser.' },
  '13-student-posn-lesson': { th: 'บทเรียน สอวน. (ข้อสอบเขียน)', en: 'A POSN lesson (written test)',
    check: 'The POSN practice sheet: the printed C code, the working table, Predict first, the answer box and Hand in.' },
  '14-student-me': { th: 'ฉัน: นักสำรวจและสีของฉัน', en: 'Me: my explorer and colours',
    check: 'The explorer maker, and the colour and light or dark choices: side by side on a PC, stacked on the phone.' },
  '15-student-world': { th: 'โลกของฉัน', en: 'My world',
    check: 'The explorer, the world name and a way back to the lessons.' },
  '20-parent-home': { th: 'หน้าแรกของผู้ปกครอง', en: 'Parent home',
    check: 'A sample parent and child: the status line, four shortcut tiles, the note the teacher shared, course progress, and the class calendar with this month’s classes. Phone: the first screen.' },
  '21-parent-class-details': { th: 'รายละเอียดคาบเรียนสำหรับผู้ปกครอง', en: 'A class meeting, for parents',
    check: 'The pop-up for one class meeting: date and time, length, room, type and status.' },
  '30-teacher-classes': { th: 'ชั้นเรียนและรายชื่อนักเรียน (ครู)', en: 'Teacher: classes and roster',
    check: 'Demo Class A for its teacher: the class facts with links to its reports and calendar, the roster with Reset password and Parent invite, the progress grid, and Lesson access.' },
  '31-teacher-home': { th: 'หน้าแรกของครู', en: 'Teacher home',
    check: 'The task cards (write a class report, classes, calendar, income), the counts of reports to write and waiting, today’s classes and the class tools.' },
  '32-teacher-calendar': { th: 'ตารางเรียนของครู', en: 'Teacher calendar',
    check: 'The month with the teacher’s own meetings, the filters, Export, and the list for the next day that has a class.' },
  '33-teacher-meeting': { th: 'รายละเอียดคาบเรียน (ครู)', en: 'Teacher: a meeting',
    check: 'A sample meeting of the teacher’s own, in two days: class, time, teacher, room, branch, course, minutes, type and pay type, status, and the closed "Move this session" panel.' },
  '34-teacher-report-comments': { th: 'รายงานการสอนและความเห็นรายบุคคล', en: 'Class report with comments on pupils',
    check: 'The report for a sample meeting that has just ended: lessons covered, who was present, "Comments on pupils" open with a sample comment and its privacy help (only the teacher and admins see it), the note to the school, Save draft and Submit for approval. Phone: the comments box.' },
  '35-teacher-income': { th: 'รายได้ของครู', en: 'Teacher income',
    check: 'The pay period, estimated and confirmed pay, classes logged against scheduled, the note that the school confirms the final amount, then the reports by class and the pay rates.' },
  '40-admin-classes-details': { th: 'รายละเอียดชั้นเรียน (ผู้ดูแล)', en: 'Admin: class details',
    check: 'A sample class that learns on learn.algonova.id: the badge "Learns on learn.algonova.id" and its help line; code, branch (Online), the weekly time (Sat 09:00–10:30), dates, teacher and number of pupils; links to its reports and calendar; the roster with the pupil just added, marked "No login". Phone: from the class heading.' },
  '41-admin-add-pupil-nologin': { th: 'เพิ่มนักเรียน (ไม่มีบัญชีเข้าระบบ)', en: 'Add pupil (no login)',
    check: 'The "Add pupil (no login)" panel of the sample class, open, with a sample nickname typed. The help says: one pupil at a time, a nickname or first name only, never a surname or contact details.' },
  '42-admin-teacher-accounts': { th: 'บัญชีครู', en: 'Teacher accounts',
    check: 'The Teacher accounts panel: the help for a teacher who leaves and for a lost phone; "Still to change the card password (N)" listing the new sample teacher; every teacher with an Active or Paused badge, New card and Pause account. An admin’s row has an Admin badge and no buttons.' },
  '43-admin-new-card': { th: 'ออกบัตรใหม่ให้ครู', en: 'New card for a teacher',
    check: 'After New card on the sample teacher (the confirm names the teacher): the card with the email and the password on the card (blurred in this picture only), the help to print it at the branch and seal it, Print card and Clear card.' },
  '44-admin-calendar-change-session': { th: 'แก้ไขคาบเรียน (ผู้ดูแล)', en: 'Admin: Change this session',
    check: 'A sample meeting tomorrow, with "Change this session" open: Starts, Ends, Room, Teacher and Save changes. Nothing is saved.' },
  '45-teacher-move-session': { th: 'ครูย้ายคาบเรียนของตัวเอง', en: 'Teacher: Move this session',
    check: 'The teacher’s own sample meeting with "Move this session" open: the help (within 7 days of the planned time, the length stays the same), Starts with a time one day later typed, and Save changes. Nothing is saved.' },
  '46-admin-report-review-comments': { th: 'ตรวจรายงานและความเห็นรายบุคคล', en: 'Admin: review a report with comments on pupils',
    check: 'Waiting for review, for the sample class only: the report card with its time and teacher, present count, lessons and note; "Comments on pupils (1)" open with the sample comment; the evidence check; Approve and Send back. Nothing is approved.' },
  '47-staff-change-password': { th: 'เปลี่ยนรหัสผ่าน (ครูและผู้ดูแล)', en: 'Change my password (teachers and admins)',
    check: '"Change my password" from the top bar (a key icon on the phone): Current password, New password, Type the new password again, the note that other devices are signed out, Save new password and Cancel, and the tips beside (below on the phone). Nothing is saved.' },
  '48-staff-forced-first-change': { th: 'ครูเข้าระบบครั้งแรก: ตั้งรหัสผ่านใหม่', en: 'A teacher’s first sign-in: choose a new password',
    check: 'A new sample teacher signed in with the card password and was sent here: "Choose a new password", Password on the card, the new password twice (hidden), no menu and no Cancel. The tips say to destroy the card.' },
  '49-staff-forced-saved': { th: 'บันทึกรหัสผ่านใหม่แล้ว', en: 'New password saved',
    check: '"New password saved. Please destroy the card now." and Continue, which opens the teacher home.' },
  '50-admin-home': { th: 'หน้าแรกของผู้ดูแล', en: 'Admin home',
    check: 'The task cards (review class reports, classes, calendar, reports and pay), the live counts (classes, pupils, available teachers, reports waiting), today’s classes and the class tools.' },
  '51-admin-class-filters': { th: 'ค้นหาและกรองชั้นเรียน', en: 'Find and filter classes',
    check: 'The class search with the sample class code typed and "Where pupils learn" set to learn.algonova.id: "Showing 1 of N classes", and that class opened below.' },
  '52-admin-create-teacher': { th: 'สร้างบัญชีครู', en: 'Create a teacher account',
    check: 'After Create teacher for a sample teacher: "Teacher account created", the email and the initial password (blurred in this picture only), Print card and Clear login details.' },
  '53-admin-teacher-paused': { th: 'พักบัญชีครู', en: 'Pause a teacher account',
    check: 'After Pause account on the sample teacher (the confirm names the teacher): the row shows Paused, Resume account, and Pause again with its help. The test then resumes the account.' },
  '54-admin-calendar': { th: 'ตารางเรียนของทั้งโรงเรียน', en: 'Admin calendar',
    check: 'The month for the whole school with the filters (class, course, teacher, account status, class and session status), the day list with the sample meeting, Schedule weekly sessions and Rooms. Phone: from the calendar.' },
  '55-admin-session-type': { th: 'เปลี่ยนประเภทคาบ', en: 'Change the session type',
    check: 'The same meeting with "Change the session type" open: its help, Session type set to Make-up, Pay type, and Save the session type. Nothing is saved.' },
  '56-admin-approvals': { th: 'รายงานที่รอตรวจ', en: 'Reports waiting for review',
    check: 'The admin’s Class logs page at "Waiting for review": every submitted report, the sample one included.' },
  '57-admin-pay': { th: 'รายงานและค่าสอน (ผู้ดูแล)', en: 'Admin: reports and pay',
    check: 'The report totals by status and the approved pay, the reports by class with the class and status filters, the pay rates, Export approved logs (.csv) and the locked totals. Locking a period stays hidden while pay locks are off.' },
  '58-admin-audit': { th: 'ประวัติการเปลี่ยนแปลง', en: 'Audit history',
    check: 'The newest changes first: when, who and what (IDs and statuses, never passwords).' },
  '59-admin-class-tools': { th: 'เครื่องมือจัดการชั้นเรียน (ผู้ดูแล)', en: 'Admin: class tools',
    check: 'Demo Class A as the admin sees it: "Teacher and student assignments" open (teacher, class status, code, branch, where pupils learn, add an existing pupil), the roster with Reset password, Parent invite, Pause account and Remove, Create students and print login cards, and Lesson access. Phone: from the class heading.' },
} as const;
type ShotId = keyof typeof SHOTS;

const locales = ['th', 'en'] as const;
type Locale = (typeof locales)[number];

// What the steps press or wait for, copied from the W4 web app (i18n ops, calendar, teacherAccounts, family, auth).
type Labels = {
  nextMonth: string; manageClass: string; addNoLogin: string; pupilAdded: string; noLogin: string; oneClass: RegExp;
  staffAccounts: string; clearLogin: string; newCard: string; clearCard: string; pause: string; resume: string; pauseAgain: string;
  manage: string; changeType: string; moveMine: string; saved: string; reviewQueue: string; loading: string;
  forcedTitle: string; changePassword: string;
};
const L: Record<Locale, Labels> = {
  th: {
    nextMonth: 'เดือนถัดไป', manageClass: 'มอบหมายครูและนักเรียน', addNoLogin: 'เพิ่มนักเรียน (ไม่มีบัญชีเข้าระบบ)',
    pupilAdded: 'เพิ่มนักเรียนในชั้นเรียนนี้แล้ว', noLogin: 'ไม่มีบัญชีเข้าระบบ', oneClass: /^แสดง 1 จาก \d+ ชั้นเรียน$/,
    staffAccounts: 'บัญชีครู', clearLogin: 'ล้างข้อมูลเข้าสู่ระบบ', newCard: 'ออกบัตรใหม่', clearCard: 'ล้างบัตร',
    pause: 'พักบัญชี', resume: 'เปิดบัญชีอีกครั้ง', pauseAgain: 'พักบัญชีอีกครั้ง',
    manage: 'แก้ไขคาบเรียนนี้', changeType: 'เปลี่ยนประเภทคาบ', moveMine: 'ย้ายคาบเรียนนี้',
    saved: 'บันทึกแล้ว', reviewQueue: 'รอตรวจ', loading: 'กำลังโหลดข้อมูลโรงเรียน…',
    forcedTitle: 'ตั้งรหัสผ่านใหม่', changePassword: 'เปลี่ยนรหัสผ่าน',
  },
  en: {
    nextMonth: 'Next month', manageClass: 'Teacher and student assignments', addNoLogin: 'Add pupil (no login)',
    pupilAdded: 'Pupil added to this class', noLogin: 'No login', oneClass: /^Showing 1 of \d+ classes$/,
    staffAccounts: 'Teacher accounts', clearLogin: 'Clear login details', newCard: 'New card', clearCard: 'Clear card',
    pause: 'Pause account', resume: 'Resume account', pauseAgain: 'Pause again',
    manage: 'Change this session', changeType: 'Change the session type', moveMine: 'Move this session',
    saved: 'Saved', reviewQueue: 'Waiting for review', loading: 'Loading school operations…',
    forcedTitle: 'Choose a new password', changePassword: 'Change my password',
  },
};

// Sample names and words in each language, so the Thai pictures read as Thai. Clearly samples; never a real name.
type Sample = {
  explorer: string; world: string; learnerClass: string; parent: string; parentNote: string; meetingClass: string;
  reportClass: string; calendarClass: string; algonovaClass: string; pupil: string; comment: string; note: string;
  nickname: string; teacher: string; newTeacher: string;
};
const SAMPLE: Record<Locale, Sample> = {
  th: {
    explorer: 'นักสำรวจตัวอย่าง', world: 'สวนตัวอย่าง', learnerClass: 'ชั้นเรียนตัวอย่าง', parent: 'ผู้ปกครองตัวอย่าง',
    parentNote: 'วันนี้ตั้งใจมาก สร้างเส้นทางได้เองทั้งหมดและอธิบายลูปให้เพื่อนฟังได้',
    meetingClass: 'Coding Knight (ตัวอย่าง)', reportClass: 'Game Design (ตัวอย่าง)', calendarClass: 'Front-end (ตัวอย่าง)',
    algonovaClass: 'Python Start (ตัวอย่าง)', pupil: 'นักเรียนตัวอย่าง',
    comment: 'ตั้งใจเรียนดีมาก วันนี้เขียนลูปได้เองและช่วยเพื่อนแก้บั๊ก', note: 'สอนตามแผน ทุกคนรันโค้ดได้ครบ',
    nickname: 'น้องตัวอย่าง', teacher: 'ครูตัวอย่าง', newTeacher: 'ครูใหม่ตัวอย่าง',
  },
  en: {
    explorer: 'Sample Explorer', world: 'Sample Garden', learnerClass: 'Sample class', parent: 'Sample Parent',
    parentNote: 'Great focus today: built the whole route without help and explained the loop to a friend.',
    meetingClass: 'Coding Knight (sample)', reportClass: 'Game Design (sample)', calendarClass: 'Front-end (sample)',
    algonovaClass: 'Python Start (sample)', pupil: 'Sample Pupil',
    comment: 'Worked with great focus: wrote a loop without help and helped a friend fix a bug.', note: 'Taught as planned; everyone ran the code.',
    nickname: 'Sample Kid', teacher: 'Sample Teacher', newTeacher: 'Sample New Teacher',
  },
};

const demoTeacher = 'demo.teacher.a@example.test';
const demoAdmin = 'demo.admin.a@example.test';
const teacherA = '00000000-0000-4000-8000-000000000002'; // demo.teacher.a
const teacherOther = '00000000-0000-4000-8000-000000000003'; // Demo Teacher Other: the teacher of freshLearner's class
const demoClassA = 'c1000000-0000-4000-8000-000000000001';
const luauCourse = 'd1000000-0000-4000-8000-000000000001';
const luauLesson = 'f1100000-0000-4000-8000-000000000003'; // module 1: open for freshLearner, and its "Next up"

// The 11 W4 migrations, each checked by what it creates (to_regclass / to_regprocedure). 070000 and 090000 only
// replace functions, so their check reads the new line in the function body.
const bodyHas = (fn: string, text: string) =>
  `coalesce((select position('${text}' in p.prosrc)>0 from pg_catalog.pg_proc p where p.oid=to_regprocedure('${fn}')),false)`;
const W4_MIGRATIONS: [string, string][] = [
  ['20260930010000 ops_first_core', `to_regclass('public.person_refs') is not null`],
  ['20260930020000 ops_settings_switches', `to_regclass('public.ops_settings') is not null`],
  ['20260930030000 migration_runs', `to_regprocedure('public.begin_migration_run(text,jsonb,date,text,text)') is not null`],
  ['20260930040000 roster_pupil_purge', `to_regprocedure('public.purge_roster_pupil(uuid,uuid,text,text)') is not null`],
  ['20260930050000 staff_first_password (C4)', `to_regprocedure('public.staff_password_pending()') is not null`],
  ['20260930060000 ops_health', `to_regprocedure('public.ops_health()') is not null`],
  ['20260930070000 update_session_cutover', bodyHas('public.update_session(uuid,timestamptz,timestamptz,uuid,uuid)', 'require_after_cutover')],
  ['20260930080000 set_session_type', `to_regprocedure('public.set_session_type(uuid,text,text)') is not null`],
  ['20260930090000 schedule_sessions_cutover', bodyHas('public.schedule_sessions(uuid,uuid,uuid,timestamptz,integer,integer,text,text,text[])', 'require_after_cutover')],
  ['20260930100000 move_my_session', `to_regprocedure('public.move_my_session(uuid,timestamptz)') is not null`],
  ['20260930110000 roster_pupils_without_class', `to_regprocedure('public.roster_pupils_without_class(integer)') is not null`],
];
const w4MissingSql = `select coalesce(string_agg(name, ', ' order by name), '') from (values ${W4_MIGRATIONS.map(([name, check]) => `('${name}', ${check})`).join(', ')}) v(name, ok) where not ok;`;
let w4Missing: string | undefined;

/** The W4 web app is in this checkout: ops-ui-min (New card) and C4 (the staff password page). */
const appHas = (path: string) => existsSync(new URL(`../../apps/web/src/${path}`, import.meta.url));
function webBeforeW4() {
  const parts = [['features/operations/StaffCard.tsx', 'New card (ops-ui-min)'], ['features/auth/StaffPasswordPage.tsx', 'the staff password page (C4)']] as const;
  const missing = parts.filter(([path]) => !appHas(path)).map(([, what]) => what);
  return missing.length ? `This checkout's web app is from before W4 (no ${missing.join(', no ')}). Merge master into this branch after W4, then run again.` : '';
}
/** Skips a staff test, saying what is missing, until W4 is in: the 11 migrations on the demo DB and the W4 web app here. */
function requireW4() {
  w4Missing ??= readLocalSql(w4MissingSql);
  test.skip(w4Missing !== '', `W4 is not installed on the demo database yet (missing: ${w4Missing}). Run this pack after W4.`);
  const web = webBeforeW4();
  test.skip(web !== '', web);
}

const q = (text: string) => text.replaceAll("'", "''");
/** A LIKE pattern for this runner's ids of this spec with one prefix (fixtureId suffixes 900-999). */
const mine = (prefix: string) => `'${prefix}-0000-4000-8000-${String(runner * 1000 + 900).padStart(12, '0').slice(0, 10)}%'`;
/**
 * Leftovers of a stopped run (any device or language, this runner only), removed before each test so no picture shows
 * a sample twice. The review config runs one test at a time (workers: 1), so a running test's rows are never swept.
 */
const sweepSql = () => `delete from public.teaching_logs where session_id::text like ${mine('5e550000')};
delete from public.sessions where id::text like ${mine('5e550000')};
delete from public.classes where id::text like ${mine('ca550000')};
delete from auth.refresh_tokens where user_id like ${mine('5d550000')} or user_id like ${mine('a0550000')} or user_id like ${mine('7e550000')};
delete from auth.users where id::text like ${mine('5d550000')} or id::text like ${mine('a0550000')} or id::text like ${mine('7e550000')}
 or email like 'manual.teacher.${runner}.%@example.test' or email like 'manual.first.${runner}.%@example.test'
 or id in (select p.id from public.profiles p where p.org_id='${demoOrg}' and p.status='roster_only' and p.display_name in ('${q(SAMPLE.th.nickname)}','${q(SAMPLE.en.nickname)}'));`;

// Fixtures: removed after every test, pass or fail, even when one cleanup fails.
const cleanups: (() => void)[] = [];
test.beforeEach(({}, info) => {
  test.skip(info.project.name === 'tablet', 'The user manual shows PC and phone pictures; the tablet project is skipped.');
  test.skip(process.env.REVIEW_TOPIC !== 'user-manual', 'The user manual pack runs only with REVIEW_TOPIC=user-manual (see the top of this file).');
  runLocalSql(sweepSql());
});
test.afterEach(() => {
  const failed: unknown[] = [];
  while (cleanups.length) { try { cleanups.pop()!(); } catch (error) { failed.push(error); } }
  if (failed.length) throw failed[0];
});
/** Runs a cleanup now and again after the test, pass or fail. */
function fixture(cleanupSql: string) {
  runLocalSql(cleanupSql);
  cleanups.push(() => runLocalSql(cleanupSql));
}
/** 0-3: one fixture slot per device and language, so no two runs of a test share a row. */
const slotOf = (info: TestInfo, locale: Locale) => (info.project.name === 'phone' ? 2 : 0) + (locale === 'en' ? 1 : 0);
const expectOne = (sql: string, what: string) => expect(readLocalSql(sql), what).toBe('1');

/** A synthetic adult account (parent or teacher) with the public demo password; `cardPassword` flags it for the forced change (C4). */
function adultSql(id: string, email: string, name: string, role: 'parent' | 'teacher', cardPassword = false) {
  return `delete from auth.refresh_tokens where user_id='${id}';
delete from auth.users where id='${id}';
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
values('00000000-0000-0000-0000-000000000000','${id}','authenticated','authenticated','${email}',extensions.crypt('${seedPassword}',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}',jsonb_build_object('display_name','${q(name)}'),now(),now(),'','','','');
insert into auth.identities(id,user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
values('${id}','${id}',jsonb_build_object('sub','${id}','email','${email}','email_verified',true),'email','${id}',now(),now(),now());
insert into public.profiles(id,org_id,display_name,status${cardPassword ? ',must_change_password' : ''}) values('${id}','${demoOrg}','${q(name)}','active'${cardPassword ? ',true' : ''});
insert into public.user_roles(user_id,org_id,role) values('${id}','${demoOrg}','${role}');`;
}
/** A 60-minute meeting at the first slot in `slots` where the teacher has no other meeting (no double booking). */
function meetingSql(id: string, classId: string, teacher: string, slots: string, order: 'asc' | 'desc') {
  return `insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at)
select '${id}','${demoOrg}','${classId}','${teacher}',slot.t,slot.t+interval '60 minutes' from (${slots}) slot
where not exists(select 1 from public.sessions x where x.teacher_id='${teacher}' and x.status<>'cancelled' and x.starts_at<slot.t+interval '60 minutes' and x.ends_at>slot.t)
order by slot.t ${order} limit 1;`;
}
/** `days` days ahead, on the first free whole hour from 07:00 to 20:00 Bangkok time. */
const futureMeetingSql = (id: string, classId: string, teacher: string, days: number) => meetingSql(id, classId, teacher,
  `select (date_trunc('day',now() at time zone 'Asia/Bangkok')+interval '${days} days'+h*interval '1 hour') at time zone 'Asia/Bangkok' as t from generate_series(7,20) h`, 'asc');
/** The latest free whole hour that ended at least an hour ago (within the last 30 hours), so it can be reported. */
const pastMeetingSql = (id: string, classId: string, teacher: string) => meetingSql(id, classId, teacher,
  `select date_trunc('hour',now())-h*interval '1 hour' as t from generate_series(2,30) h`, 'desc');
/** Sample names for a fresh learner (and its class), so the pictures read naturally in each language. */
const renameLearnerSql = (learner: { id: string; classId: string }, s: Sample) => `update public.profiles set display_name='${q(s.explorer)}' where id='${learner.id}';
update public.student_profiles set world_name='${q(s.world)}' where user_id='${learner.id}';
update public.classes set name='${q(s.learnerClass)}' where id='${learner.classId}';`;
/** Two finished Luau lessons with their XP, a few code runs and the first-lesson badge, `daysAgo` days ago. */
function progressSql(student: string, daysAgo: number) {
  const lessons = `from public.lessons l where l.course_id='${luauCourse}' and l.slug in ('find-the-platform','use-a-variable')`;
  return `insert into public.lesson_progress(org_id,student_id,lesson_id,content_version,status,completed_at,time_spent_seconds)
select '${demoOrg}','${student}',l.id,l.content_version,'completed',now()-interval '${daysAgo} days',900 ${lessons};
insert into public.xp_ledger(org_id,student_id,lesson_id,amount) select '${demoOrg}','${student}',l.id,50 ${lessons};
insert into public.activity_events(org_id,student_id,lesson_id,kind,created_at)
select '${demoOrg}','${student}',l.id,'run',now()-interval '${daysAgo} days 1 hour' from public.lessons l cross join generate_series(1,2) g
where l.course_id='${luauCourse}' and l.slug in ('find-the-platform','use-a-variable');
insert into public.student_achievements(org_id,student_id,achievement_id) values('${demoOrg}','${student}','first-lesson');`;
}

async function signIn(page: Page, locale: Locale, user: string, adult = true) {
  await page.goto('/login');
  await page.locator('.language-switch select').selectOption(locale);
  if (adult) await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).not.toHaveURL(/\/login$/);
}
async function signOut(page: Page) {
  await page.locator('.account-signout').click();
  await expect(page).toHaveURL(/\/login$/);
}
const meetingDay = (sessionId: string) => readLocalSql(`select to_char(starts_at at time zone 'Asia/Bangkok','YYYY-MM-DD') from public.sessions where id='${sessionId}';`);
/** Shows a day in the calendar: its month, then the day (as ops-first-w4.spec.ts and workflow.spec.ts do). */
async function showDay(page: Page, day: string) {
  await page.locator('input[type=month]').fill(day.slice(0, 7));
  await page.locator(`.calendar-date time[datetime="${day}"]`).click();
}
/** Opens a meeting's dialog in the calendar: its month, its day, then the meeting. */
async function openMeeting(page: Page, base: '/teach' | '/admin', classId: string, sessionId: string, title: string) {
  await page.goto(`${base}/calendar?class=${classId}`);
  await showDay(page, meetingDay(sessionId));
  await page.locator('.dense-day-session:visible').filter({ hasText: title }).first().click();
  const dialog = page.locator('.calendar-dialog');
  await expect(dialog).toBeVisible();
  return dialog;
}
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exactly = (text: string) => new RegExp(`^\\s*${escapeRegExp(text)}\\s*$`);
/** The <details> panel whose summary reads exactly `summary`, inside `scope`. */
const panel = (page: Page, summary: string, scope: Page | Locator = page) =>
  scope.locator('details').filter({ has: page.locator('summary').filter({ hasText: exactly(summary) }) });
/** Card passwords stay on screen as the app shows them, but are blurred in the pictures (never photograph a card). */
const blurPasswords = (page: Page) => page.addStyleTag({ content: '.ops-cards code { filter: blur(6px); }' });

async function settle(page: Page) {
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => undefined)));
  });
  await page.waitForTimeout(250);
}
type ShotOptions = { focus?: Locator; phoneFocus?: Locator; block?: ScrollLogicalPosition; desktop?: 'page' | 'screen' };
/**
 * One picture per id, language and device. PC: the whole page, or the screen around `focus`. Phone: always one screen
 * (predictable file names for the manual), scrolled to `phoneFocus ?? focus`, else the top of the page.
 */
async function shot(page: Page, info: TestInfo, locale: Locale, id: ShotId, options: ShotOptions = {}) {
  const phone = info.project.name === 'phone';
  const target = phone ? options.phoneFocus ?? options.focus : options.focus;
  const fullPage = !phone && !target && options.desktop !== 'screen';
  if (target) {
    await target.evaluate((element, block) => {
      element.scrollIntoView({ block, behavior: 'instant' });
      if (block === 'start') window.scrollBy({ top: -12, behavior: 'instant' });
    }, options.block ?? 'start');
  } else await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await settle(page);
  const { th, en, check } = SHOTS[id];
  await capture(page, info, { id: `${id}-${locale}`, title: `${th} · ${en} (${locale === 'th' ? 'ไทย' : 'English'})`, check, fullPage });
}

for (const locale of locales) {
  const t = L[locale], s = SAMPLE[locale];

  test(`${locale} · sign-in and a pupil's first sign-in (01-04)`, async ({ page }, info) => {
    const n = slotOf(info, locale);
    await page.goto('/login');
    await page.locator('.language-switch select').selectOption(locale);
    await expect(page.locator('#login-identifier')).toBeVisible();
    await page.waitForTimeout(600); // the story world settles, as in the showcase pack
    await shot(page, info, locale, '01-login', { desktop: 'screen' });
    await page.locator('.auth-kind button').nth(1).click();
    await expect(page.locator('#login-identifier')).toHaveAttribute('type', 'email');
    await shot(page, info, locale, '02-login-adult', { desktop: 'screen', phoneFocus: page.locator('.auth-card'), block: 'center' });

    const first = freshFirstLoginStudent(26 + n); cleanups.push(first.remove);
    const chosen = `Explorer-garden-${n}`;
    await signIn(page, locale, first.username, false);
    await expect(page).toHaveURL(/\/first-password$/);
    await page.locator('#new-password').fill(chosen);
    await shot(page, info, locale, '03-first-password');
    await page.locator('#confirm-password').fill(chosen);
    await page.locator('form .auth-primary').click();
    await expect(page).toHaveURL(/\/onboarding$/);
    await shot(page, info, locale, '04-first-explorer');
  });

  test(`${locale} · student: home, lessons, Luau, POSN, Me and My world (10-15)`, async ({ page }, info) => {
    test.setTimeout(240_000);
    const n = slotOf(info, locale);
    const learner = freshLearner(380 + n); cleanups.push(learner.remove);
    pinPosn(learner.classId);
    runLocalSql(`update public.class_lesson_access set state='open',open_at=null where class_id='${learner.classId}' and lesson_id='${posnLesson}';
${renameLearnerSql(learner, s)}
${progressSql(learner.id, 0)}`);
    await signIn(page, locale, learner.username, false);
    await expect(page).toHaveURL(/\/learn$/);
    await expect(page.locator('.path-card')).toBeVisible();
    await shot(page, info, locale, '10-student-home');
    await page.goto('/learn/courses');
    await expect(page.locator('.unit-tabs')).toBeVisible();
    await shot(page, info, locale, '11-student-lessons');
    await page.goto(`/learn/lesson/${luauLesson}`);
    await expect(page.locator('.cm-content')).toBeVisible({ timeout: 30_000 });
    await shot(page, info, locale, '12-student-luau-lesson');
    await page.goto(`/learn/lesson/${posnLesson}`);
    await expect(page.locator('.trace-player')).toBeVisible({ timeout: 30_000 });
    await shot(page, info, locale, '13-student-posn-lesson');
    await page.goto('/learn/me');
    await expect(page.locator('.onboarding-intro')).toBeVisible();
    await shot(page, info, locale, '14-student-me');
    await page.goto('/learn/world');
    await expect(page.locator('.world-preview')).toBeVisible();
    await shot(page, info, locale, '15-student-world');
  });

  test(`${locale} · parent: the child at a glance and a class meeting (20-21)`, async ({ page }, info) => {
    test.setTimeout(180_000);
    const n = slotOf(info, locale);
    const parent = fixtureId('a0550000', 900 + n), email = `manual.parent.${runner}.${n}@example.test`;
    fixture(`delete from auth.refresh_tokens where user_id='${parent}'; delete from auth.users where id='${parent}';`);
    // The child's class, meetings, note and progress go with the child (freshLearner's remove; meetings cascade).
    const child = freshLearner(384 + n); cleanups.push(child.remove);
    const first = fixtureId('5e550000', 900 + n * 10 + 5), second = fixtureId('5e550000', 900 + n * 10 + 6);
    runLocalSql(`${adultSql(parent, email, s.parent, 'parent')}
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values('${demoOrg}','${parent}','${child.id}',now());
${renameLearnerSql(child, s)}
${progressSql(child.id, 2)}
insert into public.teacher_notes(org_id,student_id,author_id,body,share_with_parents) values('${demoOrg}','${child.id}','${teacherOther}','${q(s.parentNote)}',true);
${futureMeetingSql(first, child.classId, teacherOther, 2)}
${futureMeetingSql(second, child.classId, teacherOther, 9)}`);
    expect(readLocalSql(`select count(*) from public.sessions where class_id='${child.classId}';`), 'two sample meetings on free hours').toBe('2');

    await signIn(page, locale, email);
    await expect(page).toHaveURL(/\/family$/);
    await expect(page.locator('.family-status')).toBeVisible();
    const calendar = page.locator('.family-calendar');
    const listed = calendar.locator('.fam-calendar-list button');
    const monthShown = listed.or(calendar.locator('.fam-calendar-empty')).first();
    await expect(monthShown).toBeVisible();
    await shot(page, info, locale, '20-parent-home');
    for (let i = 0; i < 3 && (await listed.count()) === 0; i++) {
      await calendar.getByRole('button', { name: t.nextMonth, exact: true }).click();
      await page.waitForTimeout(500);
      await expect(monthShown).toBeVisible();
    }
    await listed.first().click();
    await expect(page.locator('.fam-calendar-dialog')).toBeVisible();
    await shot(page, info, locale, '21-parent-class-details', { desktop: 'screen' });
  });

  test(`${locale} · teacher: home, classes, calendar, income and Change my password (30-32, 35, 47)`, async ({ page }, info) => {
    test.setTimeout(240_000);
    requireW4();
    await signIn(page, locale, demoTeacher);
    await expect(page).toHaveURL(/\/teach$/);
    await expect(page.locator('.ops-home')).toBeVisible();
    await shot(page, info, locale, '31-teacher-home');
    await page.goto(`/teach/classes?class=${demoClassA}`);
    await expect(page.locator('.ops-class-heading h2')).toHaveText('Demo Class A');
    await shot(page, info, locale, '30-teacher-classes', { phoneFocus: page.locator('.ops-class-heading') });
    const day = readLocalSql(`select coalesce(to_char(min(starts_at) at time zone 'Asia/Bangkok','YYYY-MM-DD'),'') from public.sessions where teacher_id='${teacherA}' and status='scheduled' and starts_at>now();`);
    await page.goto('/teach/calendar');
    await expect(page.locator('.ops-calendar-layout')).toBeVisible();
    if (day) await showDay(page, day);
    await shot(page, info, locale, '32-teacher-calendar', { phoneFocus: page.locator('.ops-calendar-layout') });
    await page.goto('/teach/income');
    await expect(page.locator('.ops-workspace')).toBeVisible();
    await shot(page, info, locale, '35-teacher-income');
    // Only looked at: the demo teacher's password is never changed.
    await page.locator('.account-password').click();
    await expect(page).toHaveURL(/\/account\/password$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t.changePassword);
    await shot(page, info, locale, '47-staff-change-password');
    await page.locator('.staff-password-cancel').click();
    await expect(page).not.toHaveURL(/\/account\/password$/);
  });

  test(`${locale} · teacher: a meeting and Move this session (33, 45)`, async ({ page }, info) => {
    test.setTimeout(180_000);
    requireW4();
    const n = slotOf(info, locale);
    const klass = fixtureId('ca550000', 900 + n * 10 + 1), meeting = fixtureId('5e550000', 900 + n * 10 + 1);
    fixture(`delete from public.sessions where id='${meeting}'; delete from public.classes where id='${klass}';`);
    runLocalSql(`insert into public.classes(id,org_id,name,teacher_id) values('${klass}','${demoOrg}','${q(s.meetingClass)}','${teacherA}');
${futureMeetingSql(meeting, klass, teacherA, 2)}`);
    expectOne(`select count(*) from public.sessions where id='${meeting}';`, 'a free hour for the sample meeting');
    const later = readLocalSql(`select to_char(starts_at at time zone 'Asia/Bangkok'+interval '1 day','YYYY-MM-DD"T"HH24:MI') from public.sessions where id='${meeting}';`);

    await signIn(page, locale, demoTeacher);
    await expect(page).toHaveURL(/\/teach$/);
    const dialog = await openMeeting(page, '/teach', klass, meeting, s.meetingClass);
    const move = panel(page, t.moveMine, dialog);
    await expect(move).toBeVisible(); // the report check has finished: nothing is reported yet
    await shot(page, info, locale, '33-teacher-meeting', { desktop: 'screen' });
    await move.locator('summary').click();
    await move.locator('input[name="start"]').fill(later);
    await shot(page, info, locale, '45-teacher-move-session', { focus: move.locator('button[type="submit"]'), block: 'end' });
    // Not saved: the test ends with the form open.
  });

  test(`${locale} · class report with comments on pupils, then the admin's review (34, 46, 56)`, async ({ page }, info) => {
    test.setTimeout(240_000);
    requireW4();
    const n = slotOf(info, locale);
    const klass = fixtureId('ca550000', 900 + n * 10 + 2), meeting = fixtureId('5e550000', 900 + n * 10 + 2);
    const pupil = fixtureId('5d550000', 900 + n * 10 + 2);
    fixture(`delete from public.teaching_logs where session_id='${meeting}'; delete from public.sessions where id='${meeting}';
${removeFixtureSql(pupil, klass)}`);
    runLocalSql(`${studentAccountSql(pupil, `manual.pupil.${runner}.${n}`, s.pupil, false)}
insert into public.classes(id,org_id,name,teacher_id) values('${klass}','${demoOrg}','${q(s.reportClass)}','${teacherA}');
insert into public.class_members(org_id,class_id,student_id,joined_at) values('${demoOrg}','${klass}','${pupil}','2026-01-01T00:00:00Z');
${pastMeetingSql(meeting, klass, teacherA)}`);
    expectOne(`select count(*) from public.sessions where id='${meeting}';`, 'a free past hour for the sample meeting');
    test.skip(readLocalSql(`select coalesce((select o.cutover_at>x.starts_at from public.ops_settings o join public.sessions x on x.id='${meeting}' where o.org_id='${demoOrg}'),false);`) === 't',
      'The demo school’s cutover line is after the sample meeting, so no report can be written for it.');

    await signIn(page, locale, demoTeacher);
    await expect(page).toHaveURL(/\/teach$/);
    await page.goto(`/teach/logs?class=${klass}`);
    const form = page.locator(`details[data-session-id="${meeting}"]`);
    await expect(form).toBeVisible();
    await form.locator('input[name="lessons"]').fill('M1L2, M1L3');
    const comments = form.locator('details.report-comments');
    await comments.locator('summary').click();
    await comments.locator(`textarea[name="comment-${pupil}"]`).fill(s.comment);
    await form.locator('textarea[name="note"]').fill(s.note);
    await shot(page, info, locale, '34-teacher-report-comments', { focus: form, phoneFocus: comments });
    await form.locator('button[value="submit"]').click();
    await expect(page.locator('.ops-message')).toHaveText(t.saved);
    await signOut(page);

    await signIn(page, locale, demoAdmin);
    await page.goto('/admin/logs');
    await expect(page.locator('.ops-review').filter({ hasText: s.reportClass }).first()).toBeVisible();
    await shot(page, info, locale, '56-admin-approvals', { focus: page.getByRole('heading', { name: t.reviewQueue, exact: true }) });
    await page.goto(`/admin/logs?class=${klass}`);
    const review = page.locator('.ops-review').filter({ hasText: s.reportClass });
    await review.locator('.report-comments-review summary').click();
    await expect(review).toContainText(`${s.pupil}: ${s.comment}`);
    await expect(review.locator('.ops-evidence')).not.toContainText(t.loading);
    await shot(page, info, locale, '46-admin-report-review-comments', { focus: review });
  });

  test(`${locale} · admin: home, class tools, filters, class details and Add pupil (no login) (40, 41, 50, 51, 59)`, async ({ page }, info) => {
    test.setTimeout(240_000);
    requireW4();
    const n = slotOf(info, locale);
    const klass = fixtureId('ca550000', 900 + n * 10 + 3), code = `sample-${runner}-${n + 1}`;
    // The pupil added without a login lives only in this class; a pupil recorded but not added is found by its sample name.
    fixture(`delete from auth.users where id in (select m.student_id from public.class_members m join public.profiles p on p.id=m.student_id where m.class_id='${klass}' and p.status='roster_only')
 or id in (select p.id from public.profiles p where p.org_id='${demoOrg}' and p.status='roster_only' and p.display_name in ('${q(SAMPLE.th.nickname)}','${q(SAMPLE.en.nickname)}'));
delete from public.classes where id='${klass}';`);
    runLocalSql(`insert into public.classes(id,org_id,name,teacher_id,learning_platform,code,branch,weekly_pattern,starts_on,ends_on)
values('${klass}','${demoOrg}','${q(s.algonovaClass)}','${teacherA}','algonova','${code}','Online','[{"day":6,"start":"09:00","minutes":90}]',current_date,current_date+84);`);

    await signIn(page, locale, demoAdmin);
    await page.goto('/admin');
    await expect(page.locator('.ops-home')).toBeVisible();
    await shot(page, info, locale, '50-admin-home');

    await page.goto(`/admin/classes?class=${demoClassA}`);
    await expect(page.locator('.ops-class-heading h2')).toHaveText('Demo Class A');
    await panel(page, t.manageClass).locator('summary').click(); // looked at only: nothing is saved
    await shot(page, info, locale, '59-admin-class-tools', { phoneFocus: page.locator('.ops-class-heading') });

    await page.goto('/admin/classes');
    const finder = page.getByRole('search');
    await finder.locator('input[type="search"]').fill(code);
    await finder.locator('select:has(option[value="algonova"])').selectOption('algonova');
    await expect(finder.locator('.ops-class-count')).toHaveText(t.oneClass);
    await expect(page.locator('.ops-class-heading h2')).toHaveText(s.algonovaClass);
    await expect(page.locator('.ops-class-heading .ops-badge[data-status="algonova"]')).toBeVisible();
    await shot(page, info, locale, '51-admin-class-filters', { focus: finder });

    const add = panel(page, t.addNoLogin);
    await add.locator('summary').click();
    await add.locator('input[name="display_name"]').fill(s.nickname);
    await shot(page, info, locale, '41-admin-add-pupil-nologin', { focus: add });
    await add.locator('form button').click();
    await expect(add.locator('.ops-form-note')).toHaveText(t.pupilAdded);
    const roster = page.locator('#accounts');
    await expect(roster).toContainText(s.nickname);
    await expect(roster).toContainText(t.noLogin);
    await shot(page, info, locale, '40-admin-classes-details', { phoneFocus: page.locator('.ops-class-heading') });
  });

  test(`${locale} · admin: Create a teacher account, Teacher accounts, New card, Pause and Resume (42, 43, 52, 53)`, async ({ page }, info) => {
    test.setTimeout(240_000);
    requireW4();
    const n = slotOf(info, locale);
    const email = `manual.teacher.${runner}.${n}@example.test`, made = `manual.teacher.${runner}.%@example.test`;
    // Only this spec's sample teachers (made with 'Create a teacher account') ever get New card, Pause or Resume.
    fixture(`delete from auth.refresh_tokens where user_id in (select id::text from auth.users where email like '${made}');
delete from auth.users where email like '${made}';`);
    page.on('dialog', (dialog) => { void dialog.accept(); });

    await signIn(page, locale, demoAdmin);
    await page.goto('/admin/classes');
    const create = page.locator('details.teacher-accounts');
    await create.locator('summary').click();
    await create.locator('input[name="name"]').fill(s.teacher);
    await create.locator('input[name="email"]').fill(email);
    await create.locator('button[type="submit"]').click();
    const created = create.locator('.staff-card');
    await expect(created).toBeVisible();
    await blurPasswords(page);
    await shot(page, info, locale, '52-admin-create-teacher', { focus: create });
    await created.getByRole('button', { name: t.clearLogin, exact: true }).click();
    await expect(created).toHaveCount(0);

    const staff = panel(page, t.staffAccounts);
    await staff.locator('summary').click();
    const row = staff.locator('ul.ops-staff-list > li').filter({ hasText: s.teacher });
    await expect(row).toHaveCount(1);
    await expect(staff.locator('section.ops-staff-pending')).toContainText(s.teacher);
    await shot(page, info, locale, '42-admin-teacher-accounts', { focus: staff });

    await row.getByRole('button', { name: t.newCard, exact: true }).click();
    const card = staff.locator('.staff-card');
    await expect(card).toBeVisible();
    await blurPasswords(page);
    await shot(page, info, locale, '43-admin-new-card', { focus: card, block: 'center' });
    await card.getByRole('button', { name: t.clearCard, exact: true }).click();
    await expect(card).toHaveCount(0);

    await row.getByRole('button', { name: t.pause, exact: true }).click();
    await expect(row.getByRole('button', { name: t.resume, exact: true })).toBeVisible();
    await expect(row.getByRole('button', { name: t.pauseAgain, exact: true })).toBeVisible();
    await shot(page, info, locale, '53-admin-teacher-paused', { focus: row, block: 'center' });
    await row.getByRole('button', { name: t.resume, exact: true }).click();
    await expect(row.getByRole('button', { name: t.pause, exact: true })).toBeVisible();
  });

  test(`${locale} · admin: calendar, Change this session and the session type (44, 54, 55)`, async ({ page }, info) => {
    test.setTimeout(180_000);
    requireW4();
    const n = slotOf(info, locale);
    const klass = fixtureId('ca550000', 900 + n * 10 + 4), meeting = fixtureId('5e550000', 900 + n * 10 + 4);
    fixture(`delete from public.sessions where id='${meeting}'; delete from public.classes where id='${klass}';`);
    runLocalSql(`insert into public.classes(id,org_id,name,teacher_id) values('${klass}','${demoOrg}','${q(s.calendarClass)}','${teacherA}');
${futureMeetingSql(meeting, klass, teacherA, 1)}`);
    expectOne(`select count(*) from public.sessions where id='${meeting}';`, 'a free hour tomorrow for the sample meeting');

    await signIn(page, locale, demoAdmin);
    await page.goto('/admin/calendar');
    await expect(page.locator('.ops-calendar-layout')).toBeVisible();
    await showDay(page, meetingDay(meeting));
    await expect(page.locator('.dense-day-session:visible').filter({ hasText: s.calendarClass })).toHaveCount(1);
    await shot(page, info, locale, '54-admin-calendar', { phoneFocus: page.locator('.ops-calendar-layout') });

    const dialog = await openMeeting(page, '/admin', klass, meeting, s.calendarClass);
    const change = panel(page, t.manage, dialog);
    await change.locator('summary').click();
    await expect(change.locator('input[name="start"]')).toBeVisible();
    await shot(page, info, locale, '44-admin-calendar-change-session', { focus: change.locator('button[type="submit"]'), block: 'end' });
    await change.locator('summary').click();
    const type = panel(page, t.changeType, dialog);
    await type.locator('summary').click();
    await type.locator('select[name="kind"]').selectOption('makeup');
    await shot(page, info, locale, '55-admin-session-type', { focus: type.locator('button[type="submit"]'), block: 'end' });
    // Not saved: the test ends with the form open.
  });

  test(`${locale} · admin: reports and pay, audit history (57, 58)`, async ({ page }, info) => {
    requireW4();
    await signIn(page, locale, demoAdmin);
    await page.goto('/admin/pay');
    await expect(page.locator('.ops-workspace')).toBeVisible();
    await shot(page, info, locale, '57-admin-pay');
    await page.goto('/admin/audit');
    await expect(page.locator('.ops-workspace')).toBeVisible();
    await shot(page, info, locale, '58-admin-audit', { desktop: 'screen' });
  });

  test(`${locale} · a teacher's first sign-in with the card password (48, 49)`, async ({ page }, info) => {
    requireW4();
    const n = slotOf(info, locale);
    const id = fixtureId('7e550000', 900 + n), email = `manual.first.${runner}.${n}@example.test`, chosen = `Sample-${n}-river-lamp`;
    fixture(`delete from auth.refresh_tokens where user_id='${id}';
delete from auth.users where id='${id}' or email like 'manual.first.${runner}.%@example.test';`);
    runLocalSql(adultSql(id, email, s.newTeacher, 'teacher', true));

    await signIn(page, locale, email);
    await expect(page).toHaveURL(/\/account\/password$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t.forcedTitle);
    await page.locator('#current-password').fill(seedPassword);
    await page.locator('#new-password').fill(chosen);
    await page.locator('#confirm-password').fill(chosen);
    await shot(page, info, locale, '48-staff-forced-first-change');
    await page.locator('.staff-password-actions .auth-primary').click();
    await expect(page.locator('.staff-password-done[role="status"]')).toBeVisible();
    await shot(page, info, locale, '49-staff-forced-saved');
    await page.locator('.staff-password-done .auth-primary').click();
    await expect(page).toHaveURL(/\/teach$/);
  });
}

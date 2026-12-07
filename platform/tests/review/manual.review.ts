import { openSignIn } from '../support/sign-in';
import { randomUUID } from 'node:crypto';
import { parentLinkEn, parentLinkTh } from '../../apps/web/src/features/operations/admin-v2/parent-link.i18n';
import { existsSync, readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { assertDemoTarget, parseDemoConfig } from '../../scripts/demo-target.mjs';
import { freshFirstLoginStudent } from '../support/first-login-student';
import { freshLearner, pinPosn, posnLesson } from '../support/learner';
import { demoOrg, fixtureId, readLocalSql, removeFixtureSql, runLocalSql, runner, seedPassword, studentAccountSql } from '../support/local-db';
import { capture } from './support';
import { pinAdminLook } from '../support/admin-look';
// The older shots keep their original admin look; the parent-link QA flow uses the new Families page.
test.beforeEach(({ page }, info) => pinAdminLook(page, info.title.includes('(parent-link-child)') ? 'on' : 'off'));

// Current-build pack (Relief, for the Owner's request of 30 Sep 21:54): every function of the build after W4, on a PC
// (1440×900) and a phone (390×844), in Thai and English. The review site lists it as <date>_<time>_current-build, and
// the user manual takes its planned pictures from it (MAPPING below). The tablet project is skipped.
//
// WHEN: only after W4 (Thu 1 Oct): the 11 new migrations (20260930010000-110000) are installed on the demo DB, the
// restarted stack serves the W4 Edge functions, and master holds the W4 merges. The review server serves THIS
// checkout's web app (PW_PORT, default 5176), so RUN step 1 brings master in first. A test that needs W4 skips, saying
// what is missing, while a W4 migration is not installed, the stack does not serve reset-staff-password or
// change-own-password (an unsigned POST answers 404 instead of 401), or this checkout's web app is from before W4.
// The sign-in, student and parent tests run at any time, except the learn.algonova.id one.
// Not run yet: every picture and check below is unverified until the first run after W4.
//
// RUN (about 40 minutes) only inside a DB/browser window posted in docs/TEAM_CHAT.md: the tests add synthetic
// fixtures to the demo DB and remove them after each test.
//   1. Bring W4 into this branch (relief/review-manual):  git -C C:/prototype1/.worktrees/relief-review merge master
//   2. Install packages offline, in C:/prototype1/.worktrees/relief-review/platform:
//        pnpm install --offline --frozen-lockfile
//   3. Run only this file, from the same folder:
//        Git Bash:    REVIEW_TOPIC=current-build pnpm review manual.review.ts
//        PowerShell:  $env:REVIEW_TOPIC='current-build'; pnpm review manual.review.ts; Remove-Item Env:REVIEW_TOPIC
// The file name at the end is the filter. Without it every *.review.ts pack runs into the same folder, and the
// showcase's 01-login pictures would overwrite these. The tests also skip unless REVIEW_TOPIC is current-build, so the
// pack always lands in C:/prototype1/review/<date>_<time>_current-build/.
//
// PICTURES: <pack>/<desktop|phone>/<id>-<th|en>.png, exactly one file per id, language and device (the phone picture
// is the screen that holds the function, never a stitched page), listed in the pack's index.html with what to check.
//
// MAPPING to the user manual (D:/prototype1/review/2026-09-30_2215_user-manual, build-manual.py):
//   1. Every id in its planned-pictures.json is a picture id here, unchanged (MANUAL_PLANNED below). Each one goes
//      into AFTER_W4 as
//        '<id>': [shot(PACK, 'desktop/<id>-th.png', 'desktop/<id>-en.png'),
//                 shot(PACK, 'phone/<id>-th.png', 'phone/<id>-en.png', device='phone')]
//      with PACK = this run's folder name, <date>_<time>_current-build.
//   2. A numbered id is a newer picture of a function the manual already shows. Its files follow the same rule, and
//      it may replace a picture in that function's pics (the function id after the arrow):
//        01-login, 02-login-adult -> start-signin; 04 -> student-explorer; 10 -> student-home; 11 -> student-lessons;
//        12 -> student-luau; 13 -> student-posn; 14 -> student-me; 20 -> parent-glance; 21 -> parent-calendar;
//        30 -> teacher-classes; 31 -> teacher-home; 32, 33 -> teacher-calendar; 35 -> teacher-income;
//        44 -> admin-change-session; 47 -> teacher-password; 48, 49 -> teacher-first-password; 50 -> admin-home;
//        52 -> admin-create-teacher; 54 -> admin-calendar; 56 -> admin-review; 57 -> admin-pay; 58 -> admin-audit;
//        59 -> admin-assign.
//
// SAFETY: synthetic fixtures only (…@example.test accounts and demo-school rows with this spec's own id prefixes
// ca55/5e55/5d55/a055/7e55), made per test and removed in afterEach, pass or fail, by the ids the test made, never by a
// sample name. A pupil added in the app (Add pupil (no login)) goes by the id the bulk-people reply names, and by its
// place in this run's sample class. Leftovers of a stopped run (this runner only) are swept before each test by the
// same ids, which is safe because the review config runs one test at a time (keep workers at 1). The shared demo
// accounts are only signed in to and looked at: no New card, pause, reset or password change on them. The forced first
// password change uses a flagged teacher made for the run (never demo.teacher.first), and the sample invitation is for
// a sample child and parent made for the run. Card passwords are blurred in the pictures.
//
// CHECK BY HAND (Owner test-handoff rule): http://127.0.0.1:5175/login, password LocalDemo!2026 for every account.
//   Student choice: demo.student.ready
//   Parent, teacher or admin choice: demo.parent.a@example.test, demo.teacher.a@example.test, demo.admin.a@example.test
//   Forced first change: as the admin, Classes > Create a teacher account, then sign in with that card.
//   Then open the pack's index.html and read each Check.
//
// PICTURE IDS (titles in Thai and English, and what each must show: SHOTS below)
//   Sign-in    01-login, 02-login-adult, student-first-password, 04-first-explorer
//   Student    10-student-home, 11-student-lessons, 12-student-luau-lesson, 13-student-posn-lesson, 14-student-me,
//              student-world, student-learns-elsewhere
//   Parent     20-parent-home, 21-parent-class-details, parent-link-child, parent-learns-elsewhere
//   Teacher    30-teacher-classes, 31-teacher-home, 32-teacher-calendar, 33-teacher-meeting,
//              teacher-calendar-move-session, teacher-report-pupil-comments, 35-teacher-income
//   Staff      47-staff-change-password, 48-staff-forced-first-change, 49-staff-forced-saved
//   Admin      50-admin-home, 59-admin-class-tools, admin-classes-filters, admin-classes-add-pupil-nologin,
//              admin-classes-details, admin-classes-create-class, 52-admin-create-teacher,
//              admin-teacher-accounts-help, admin-teacher-accounts-new-card, admin-teacher-accounts, 54-admin-calendar,
//              44-admin-calendar-change-session, admin-calendar-session-type, 56-admin-approvals,
//              admin-report-review-comments, 57-admin-pay, 58-admin-audit
const SHOTS = {
  '01-login': { th: 'หน้าเข้าสู่ระบบ', en: 'Sign-in page',
    check: 'The story world with Beep and the mission card, and the sign-in card: "Student" is chosen, with Username, Password (with a show button) and Sign in. The language switch is at the top right. Phone: the sign-in card is on the first screen.' },
  '02-login-adult': { th: 'เข้าสู่ระบบแบบผู้ปกครอง ครู หรือผู้ดูแล', en: 'Sign-in for parents, teachers and admins',
    check: '"Parent, teacher or admin" is chosen: the first box asks for an email, and the line under the form says to use the account the school gave.' },
  'student-first-password': { th: 'นักเรียนเข้าระบบครั้งแรก: ตั้งรหัสผ่านเอง', en: 'A pupil’s first sign-in: choose a password',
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
  'student-world': { th: 'โลกของฉัน', en: 'My world',
    check: 'The explorer, the world name and a way back to the lessons.' },
  'student-learns-elsewhere': { th: 'หน้าแรกของนักเรียนที่เรียนบน learn.algonova.id', en: 'Home of a pupil who learns on learn.algonova.id',
    check: 'A sample pupil whose only class learns on learn.algonova.id, on Home: the welcome banner, then "Your class learns on learn.algonova.id", "Your lessons are on that site, so none appear here." and "Open learn.algonova.id" (it opens a new tab). No lesson cards. Phone: the note in the middle of the screen.' },
  '20-parent-home': { th: 'หน้าแรกของผู้ปกครอง', en: 'Parent home',
    check: 'A sample parent and child: the status line, four shortcut tiles, the note the teacher shared, course progress, and the class calendar with this month’s classes. Phone: the first screen.' },
  '21-parent-class-details': { th: 'รายละเอียดคาบเรียนสำหรับผู้ปกครอง', en: 'A class meeting, for parents',
    check: 'The pop-up for one class meeting: date and time, length, room, type and status.' },
  'parent-link-child': { th: 'ผู้ปกครองดูข้อมูลบุตรหลานหลังเชื่อมบัญชี', en: 'Parent sees the linked child after sign-in',
    check: 'The new sample parent opens /family immediately after signing in, with the linked child shown and no invite form.' },
  'parent-learns-elsewhere': { th: 'บุตรหลานที่เรียนบน learn.algonova.id', en: 'A child who learns on learn.algonova.id',
    check: 'A sample parent whose child’s only class learns on learn.algonova.id: the status line "Learns on learn.algonova.id", the Course progress tile "On learn.algonova.id", Next class with a sample meeting in two days, and "Open learn.algonova.id" under Course status. Phone: from the status line.' },
  '30-teacher-classes': { th: 'ชั้นเรียนและรายชื่อนักเรียน (ครู)', en: 'Teacher: classes and roster',
    check: 'Demo Class A for its teacher: the class facts with links to its reports and calendar, the roster with Reset password (parent accounts are managed by admins), the progress grid, and Lesson access.' },
  '31-teacher-home': { th: 'หน้าแรกของครู', en: 'Teacher home',
    check: 'The task cards (write a class report, classes, calendar, income), the counts of reports to write and waiting, today’s classes and the class tools.' },
  '32-teacher-calendar': { th: 'ตารางเรียนของครู', en: 'Teacher calendar',
    check: 'The month with the teacher’s own meetings, the filters, Export, and the list for the next day that has a class.' },
  '33-teacher-meeting': { th: 'รายละเอียดคาบเรียน (ครู)', en: 'Teacher: a meeting',
    check: 'A sample meeting of the teacher’s own, in two days: class, time, teacher, room, branch, course, minutes, type and pay type, status, and the closed "Move this session" panel.' },
  'teacher-calendar-move-session': { th: 'ครูย้ายคาบเรียนของตัวเอง', en: 'Teacher: Move this session',
    check: 'The teacher’s own sample meeting with "Move this session" open: the help (within 7 days of the planned time, the length stays the same), Starts with a time one day later typed, and Save changes. Nothing is saved.' },
  'teacher-report-pupil-comments': { th: 'รายงานการสอนและความเห็นรายบุคคล', en: 'Class report with comments on pupils',
    check: 'The report for a sample meeting that has just ended: lessons covered, who was present, "Comments on pupils" open with a sample comment and its privacy help (only the teacher and admins see it), the note to the school, Save draft and Submit for approval. Phone: the comments box.' },
  '35-teacher-income': { th: 'รายได้ของครู', en: 'Teacher income',
    check: 'The pay period, estimated and confirmed pay, classes logged against scheduled, the note that the school confirms the final amount, then the reports by class and the pay rates.' },
  '47-staff-change-password': { th: 'เปลี่ยนรหัสผ่าน (ครูและผู้ดูแล)', en: 'Change my password (teachers and admins)',
    check: '"Change my password" from the top bar (a padlock icon on the phone): Current password, New password, Type the new password again, the note that other devices are signed out, Save new password and Cancel, and the tips beside (below on the phone). Nothing is saved.' },
  '48-staff-forced-first-change': { th: 'ครูเข้าระบบครั้งแรก: ตั้งรหัสผ่านใหม่', en: 'A teacher’s first sign-in: choose a new password',
    check: 'A new sample teacher signed in with the card password and was sent here: "Choose a new password", Password on the card, the new password twice (hidden), no menu and no Cancel. The tips say to destroy the card.' },
  '49-staff-forced-saved': { th: 'บันทึกรหัสผ่านใหม่แล้ว', en: 'New password saved',
    check: '"New password saved. Please destroy the card now." and Continue, which opens the teacher home.' },
  '50-admin-home': { th: 'หน้าแรกของผู้ดูแล', en: 'Admin home',
    check: 'The task cards (review class reports, classes, calendar, reports and pay), the live counts (classes, pupils, available teachers, reports waiting), today’s classes and the class tools.' },
  '59-admin-class-tools': { th: 'เครื่องมือจัดการชั้นเรียน (ผู้ดูแล)', en: 'Admin: class tools',
    check: 'Demo Class A as the admin sees it: "Teacher and student assignments" open (teacher, class status, code, branch, where pupils learn, add an existing pupil), the roster with Reset password, Create and link parent account, Pause account and Remove, Create students and print login cards, and Lesson access. Phone: from the class heading.' },
  'admin-classes-filters': { th: 'ค้นหาและกรองชั้นเรียน', en: 'Find and filter classes',
    check: 'The visual class browser with the sample code typed and "Where pupils learn" set to learn.algonova.id: one matching row (1–1 of 1 classes), with branch totals unchanged. Open the row separately to reach its roster and tools.' },
  'admin-classes-add-pupil-nologin': { th: 'เพิ่มนักเรียน (ไม่มีบัญชีเข้าระบบ)', en: 'Add pupil (no login)',
    check: 'After a sample nickname was added to the sample class: the "Add pupil (no login)" panel with its help (one pupil at a time, a nickname or first name only, never a surname or contact details), the empty name box and "Pupil added to this class". Below it, the roster with that pupil marked "No login".' },
  'admin-classes-details': { th: 'รายละเอียดชั้นเรียน (ผู้ดูแล)', en: 'Admin: class details',
    check: 'From the class heading of a sample class that learns on learn.algonova.id: the badge "Learns on learn.algonova.id" and its help line; code, branch (Online), the weekly time (Sat 09:00–10:30), dates, teacher and number of pupils; links to its reports and calendar. Lower on the PC screen: the roster with the pupil just added, marked "No login".' },
  'admin-classes-create-class': { th: 'สร้างชั้นเรียน', en: 'Create a class',
    check: '"Create a class" open and filled in with a sample: Class name (the course and time, never a pupil’s name) with its help, Teacher (Demo Teacher A), Code with its help, Branch (Online), Where pupils learn ("Learns on learn.algonova.id"), then Create class. Nothing is saved.' },
  '52-admin-create-teacher': { th: 'สร้างบัญชีครู', en: 'Create a teacher account',
    check: 'After Create teacher for a sample teacher: "Teacher account created", the email and the initial password (blurred in this picture only), Print card and Clear login details.' },
  'admin-teacher-accounts-help': { th: 'บัญชีครู: ครูลาออก และโทรศัพท์หาย', en: 'Teacher accounts: a teacher leaves, or loses a phone',
    check: 'Teacher accounts open, from its heading: the help for a teacher who leaves and for a lost phone; "Still to change the card password (N)" naming the new sample teacher; then the teachers with Active or Paused badges, New card and Pause account. An admin’s row has an Admin badge and no buttons.' },
  'admin-teacher-accounts-new-card': { th: 'ออกบัตรใหม่ให้ครู', en: 'New card for a teacher',
    check: 'After New card on the sample teacher (the confirm names the teacher). PC: from "Still to change the card password (N)", which names the sample teacher, through the teacher list to the new card. The card: the email and the password on the card (blurred in this picture only), the help to print it at the branch and seal it, Print card and Clear card. Phone: the card.' },
  'admin-teacher-accounts': { th: 'บัญชีครู: พักบัญชีและเปิดบัญชีอีกครั้ง', en: 'Teacher accounts: pause and resume',
    check: 'After Pause account on the sample teacher (the confirm names the teacher). PC: the whole teacher list, each teacher with an Active, Paused or Admin badge; the sample teacher shows Paused, Resume account, and Pause again with its help. Phone: the sample teacher’s row. The test then resumes the account.' },
  '54-admin-calendar': { th: 'ตารางเรียนของทั้งโรงเรียน', en: 'Admin calendar',
    check: 'The month for the whole school with the filters (class, course, teacher, account status, class and session status), the day list with the sample meeting, Schedule weekly sessions and Rooms. Phone: from the calendar.' },
  '44-admin-calendar-change-session': { th: 'แก้ไขคาบเรียน (ผู้ดูแล)', en: 'Admin: Change this session',
    check: 'A sample meeting tomorrow, with "Change this session" open: Starts, Ends, Room, Teacher and Save changes. Nothing is saved.' },
  'admin-calendar-session-type': { th: 'เปลี่ยนประเภทคาบ', en: 'Change the session type',
    check: 'The sample meeting of 44, with "Change the session type" open: its help, Session type set to Make-up, Pay type, and Save the session type. Nothing is saved.' },
  '56-admin-approvals': { th: 'รายงานที่รอตรวจ', en: 'Reports waiting for review',
    check: 'The admin’s Class logs page at "Waiting for review": every submitted report, the sample one included.' },
  'admin-report-review-comments': { th: 'ตรวจรายงานและความเห็นรายบุคคล', en: 'Admin: review a report with comments on pupils',
    check: 'Waiting for review, for the sample class only: the report card with its time and teacher, present count, lessons and note; "Comments on pupils (1)" open with the sample comment; the evidence check; Approve and Send back. Nothing is approved.' },
  '57-admin-pay': { th: 'รายงานและค่าสอน (ผู้ดูแล)', en: 'Admin: reports and pay',
    check: 'The report totals by status and approved pay; Payroll export with teaching-date selection, payable/not-payable preview and Download payroll CSV; reports by class with independent class/status filters; pay rates and locked totals. Locking stays hidden while pay locks are off.' },
  '58-admin-audit': { th: 'ประวัติการเปลี่ยนแปลง', en: 'Audit history',
    check: 'The newest changes first: when, who and what (IDs and statuses, never passwords).' },
} as const;
type ShotId = keyof typeof SHOTS;

/** The user manual's planned picture ids (planned-pictures.json): each one is a picture id above (MAPPING at the top). */
export const MANUAL_PLANNED = [
  'student-first-password', 'student-world', 'student-learns-elsewhere', 'parent-link-child', 'parent-learns-elsewhere',
  'teacher-calendar-move-session', 'teacher-report-pupil-comments', 'admin-classes-create-class', 'admin-classes-filters',
  'admin-classes-details', 'admin-classes-add-pupil-nologin', 'admin-teacher-accounts', 'admin-teacher-accounts-new-card',
  'admin-teacher-accounts-help', 'admin-calendar-session-type', 'admin-report-review-comments',
] as const satisfies readonly ShotId[];

const locales = ['th', 'en'] as const;
type Locale = (typeof locales)[number];

// What the steps press or wait for, copied from the W4 web app (i18n ops, calendar, teacherAccounts, family, auth).
type Labels = {
  nextMonth: string; manageClass: string; addNoLogin: string; pupilAdded: string; noLogin: string; oneClass: RegExp;
  staffAccounts: string; clearLogin: string; newCard: string; clearCard: string; pause: string; resume: string; pauseAgain: string;
  manage: string; changeType: string; moveMine: string; saved: string; reviewQueue: string; loading: string;
  forcedTitle: string; changePassword: string; linked: string; newClass: string;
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
    linked: 'เชื่อมโยงสำเร็จ ดูการเรียนรู้ได้ด้านบน', newClass: 'สร้างชั้นเรียน',
  },
  en: {
    nextMonth: 'Next month', manageClass: 'Teacher and student assignments', addNoLogin: 'Add pupil (no login)',
    pupilAdded: 'Pupil added to this class', noLogin: 'No login', oneClass: /^Showing 1 of \d+ classes$/,
    staffAccounts: 'Teacher accounts', clearLogin: 'Clear login details', newCard: 'New card', clearCard: 'Clear card',
    pause: 'Pause account', resume: 'Resume account', pauseAgain: 'Pause again',
    manage: 'Change this session', changeType: 'Change the session type', moveMine: 'Move this session',
    saved: 'Saved', reviewQueue: 'Waiting for review', loading: 'Loading school operations…',
    forcedTitle: 'Choose a new password', changePassword: 'Change my password',
    linked: 'Child linked. Their learning is now available above.', newClass: 'Create a class',
  },
};

// Sample names and words in each language, so the Thai pictures read as Thai. Clearly samples; never a real name.
type Sample = {
  explorer: string; world: string; learnerClass: string; parent: string; parentNote: string; meetingClass: string;
  reportClass: string; calendarClass: string; algonovaClass: string; newClass: string; pupil: string; comment: string;
  note: string; nickname: string; teacher: string; newTeacher: string;
};
const SAMPLE: Record<Locale, Sample> = {
  th: {
    explorer: 'นักสำรวจตัวอย่าง', world: 'สวนตัวอย่าง', learnerClass: 'ชั้นเรียนตัวอย่าง', parent: 'ผู้ปกครองตัวอย่าง',
    parentNote: 'วันนี้ตั้งใจมาก สร้างเส้นทางได้เองทั้งหมดและอธิบายลูปให้เพื่อนฟังได้',
    meetingClass: 'Coding Knight (ตัวอย่าง)', reportClass: 'Game Design (ตัวอย่าง)', calendarClass: 'Front-end (ตัวอย่าง)',
    algonovaClass: 'Python Start (ตัวอย่าง)', newClass: 'Python Start เสาร์ 09:00 (ตัวอย่าง)', pupil: 'นักเรียนตัวอย่าง',
    comment: 'ตั้งใจเรียนดีมาก วันนี้เขียนลูปได้เองและช่วยเพื่อนแก้บั๊ก', note: 'สอนตามแผน ทุกคนรันโค้ดได้ครบ',
    nickname: 'น้องตัวอย่าง', teacher: 'ครูตัวอย่าง', newTeacher: 'ครูใหม่ตัวอย่าง',
  },
  en: {
    explorer: 'Sample Explorer', world: 'Sample Garden', learnerClass: 'Sample class', parent: 'Sample Parent',
    parentNote: 'Great focus today: built the whole route without help and explained the loop to a friend.',
    meetingClass: 'Coding Knight (sample)', reportClass: 'Game Design (sample)', calendarClass: 'Front-end (sample)',
    algonovaClass: 'Python Start (sample)', newClass: 'Python Start Sat 09:00 (sample)', pupil: 'Sample Pupil',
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

// The W4 Edge functions (C4), served once W4 restarts the stack. An unsigned POST touches no account: a served function
// answers 401 (authentication_required), and a stack from before W4 answers 404.
const W4_FUNCTIONS = ['reset-staff-password', 'change-own-password'] as const;
let edgeMissing: Promise<string> | undefined;
/** The W4 Edge functions the demo stack does not serve yet, each with what it answered ('' when both are served). */
async function edgeBeforeW4() {
  const { apiPort } = parseDemoConfig(readFileSync(new URL('../../supabase/config.toml', import.meta.url), 'utf8'));
  const api = `http://127.0.0.1:${apiPort}`;
  assertDemoTarget({ apiUrl: api });
  const missing: string[] = [];
  for (const name of W4_FUNCTIONS) {
    const status = await fetch(`${api}/functions/v1/${name}`, { method: 'POST', signal: AbortSignal.timeout(30_000) })
      .then(async response => { await response.arrayBuffer().catch(() => undefined); return response.status; }, () => 0);
    if (status !== 401) missing.push(`${name} (${status ? `answers ${status}` : 'no answer'})`);
  }
  return missing.join(', ');
}

/**
 * Skips a test that needs W4, saying what is missing: the 11 migrations on the demo DB, the W4 Edge functions on the
 * demo stack, and the W4 web app in this checkout.
 */
async function requireW4() {
  w4Missing ??= readLocalSql(w4MissingSql);
  test.skip(w4Missing !== '', `W4 is not installed on the demo database yet (missing: ${w4Missing}). Run this pack after W4.`);
  edgeMissing ??= edgeBeforeW4();
  const edge = await edgeMissing;
  test.skip(edge !== '', `The demo stack does not serve the W4 Edge functions yet (an unsigned POST must answer 401): ${edge}. Run this pack after W4 has restarted the stack.`);
  const web = webBeforeW4();
  test.skip(web !== '', web);
}

const q = (text: string) => text.replaceAll("'", "''");
/** A LIKE pattern for this runner's ids of this spec with one prefix (fixtureId suffixes 900-999). */
const mine = (prefix: string) => `'${prefix}-0000-4000-8000-${String(runner * 1000 + 900).padStart(12, '0').slice(0, 10)}%'`;
/**
 * Leftovers of a stopped run (any device or language, this runner only), removed before each test by this spec's own
 * ids, so no picture shows a sample twice: its rows and accounts, and the pupils without a login in its sample classes
 * (a pupil added in the app). Never by a sample name. The review config runs one test at a time (workers: 1), so a
 * running test's rows are never swept.
 */
const sweepSql = () => `delete from public.teaching_logs where session_id::text like ${mine('5e550000')};
delete from public.sessions where id::text like ${mine('5e550000')};
delete from auth.users where id in (select m.student_id from public.class_members m join public.profiles p on p.id=m.student_id
 where m.class_id::text like ${mine('ca550000')} and p.status='roster_only');
delete from public.classes where id::text like ${mine('ca550000')};
delete from auth.refresh_tokens where user_id like ${mine('5d550000')} or user_id like ${mine('a0550000')} or user_id like ${mine('7e550000')};
delete from auth.users where id::text like ${mine('5d550000')} or id::text like ${mine('a0550000')} or id::text like ${mine('7e550000')}
 or email like 'manual.teacher.${runner}.%@example.test' or email like 'manual.first.${runner}.%@example.test';`;

// Fixtures: removed after every test, pass or fail, even when one cleanup fails.
const cleanups: (() => void)[] = [];
test.beforeEach(({}, info) => {
  test.skip(info.project.name === 'tablet', 'This pack shows PC and phone pictures, as the user manual does; the tablet project is skipped.');
  test.skip(!info.title.includes('(parent-link-child)') && process.env.REVIEW_TOPIC !== 'current-build', 'The current-build pack runs only with REVIEW_TOPIC=current-build (see the top of this file).');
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

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Removes one pupil this test added in the app, only while it is a pupil without a login (roster_only) of the demo school. */
const removeAddedPupilSql = (id: string) =>
  `delete from auth.users where id='${id}' and exists(select 1 from public.profiles p where p.id='${id}' and p.org_id='${demoOrg}' and p.status='roster_only');`;
/** After the test, removes each pupil that the app's bulk-people reply names (Add pupil (no login)): the ids this test made. */
function forgetAddedPupils(reply: unknown) {
  const people = (reply as { people?: unknown } | null)?.people;
  for (const row of Array.isArray(people) ? people : []) {
    const id = (row as { person_id?: unknown } | null)?.person_id;
    if (typeof id === 'string' && uuidPattern.test(id)) cleanups.push(() => runLocalSql(removeAddedPupilSql(id)));
  }
}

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

async function signIn(page: Page, locale: Locale, user: string, adult = true, password = seedPassword) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  if (adult) await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(password);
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

  test(`${locale} · sign-in and a pupil's first sign-in (01, 02, student-first-password, 04)`, async ({ page }, info) => {
    const n = slotOf(info, locale);
    await openSignIn(page);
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
    await shot(page, info, locale, 'student-first-password');
    await page.locator('#confirm-password').fill(chosen);
    await page.locator('form .auth-primary').click();
    await expect(page).toHaveURL(/\/onboarding$/);
    await shot(page, info, locale, '04-first-explorer');
  });

  test(`${locale} · student: home, lessons, Luau, POSN, Me and My world (10-14, student-world)`, async ({ page }, info) => {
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
    await shot(page, info, locale, 'student-world');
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

  test(`${locale}: creates, links, and opens the child in /family (parent-link-child)`, async ({ page }, info) => {
      test.setTimeout(180_000);
      const n = slotOf(info, locale), copy = locale === 'en' ? parentLinkEn : parentLinkTh;
      const email = `manual.link.${runner}.${randomUUID()}@example.test`;
      const savedName = `Khun Synthada ${runner}`;
      const child = freshLearner(388 + n);
      cleanups.push(child.remove);
      cleanups.push(() => runLocalSql(`delete from public.parent_link_consents where student_id='${child.id}'; delete from auth.users where email='${email}';`));
      runLocalSql(`${renameLearnerSql(child, s)}
update public.class_members set joined_at = '2000-01-01T00:00:00Z' where class_id='${child.classId}' and student_id='${child.id}';`);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript(() => {
        Object.defineProperty(navigator.clipboard, 'writeText', { value: async (value: string) => sessionStorage.setItem('test-parent-copy', value) });
        window.print = () => {
          sessionStorage.setItem('test-parent-print', String(!!document.querySelector('.admin-parent-link[data-print]')));
          window.dispatchEvent(new Event('afterprint'));
        };
      });
      const evidence = async (label: string, focus: Locator) => {
        if (!process.env.PARENT_LINK_REVIEW_DIR) return;
        await focus.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        const size = page.viewportSize()!;
        await page.screenshot({ path: `${process.env.PARENT_LINK_REVIEW_DIR}/${label}-${locale}-${size.width}x${size.height}.png`, animations: 'disabled', mask: [page.locator('.admin-parent-link code')] });
      };
      const closeAddPanel = async () => {
        const close = page.locator('.admin-class-overview button').filter({ hasText: /^(Close|ปิด)$/ }).first();
        if (await close.count()) await close.click();
      };
      await signIn(page, locale, demoAdmin);
      await page.goto('/admin/families');
      const cta = page.locator(`.admin-families [data-kind="no_parent"] a[href$="link-parent=${child.id}"]`);
      await expect(cta).toHaveCount(1);
      await evidence('families-action', cta);
      // The last action in the list must be fully reachable above the phone navigation bar.
      const lastAction = page.locator('.admin-families .school-today-band .school-today-issues').first().locator('a, button').last();
      await lastAction.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await expect(lastAction).toBeInViewport();
      await page.setViewportSize({ width: 375, height: 812 });
      await lastAction.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const nav = page.locator('.admin-v2-navigation');
      const [lastBox, navBox] = await Promise.all([lastAction.boundingBox(), nav.boundingBox()]);
      expect(lastBox!.y + lastBox!.height).toBeLessThanOrEqual(navBox!.y);
      await evidence('families-band-375', page.locator('.admin-families .school-today-band').first());
      await evidence('families-last-action', lastAction);
      const desktopSize = info.project.use.viewport;
      if (desktopSize) await page.setViewportSize(desktopSize);
      await cta.click({ trial: true });
      await cta.click();
      const row = page.locator(`#pupil-${child.id}`);
      const form = row.getByRole('form', { name: copy.title(s.explorer) });
      await expect(form).toBeVisible();
      await form.getByLabel(copy.email, { exact: true }).fill(email);
      await form.getByLabel(copy.name, { exact: true }).fill(savedName);
      const submit = form.getByRole('button', { name: copy.submit, exact: true });
      await evidence('form', form.getByLabel(copy.email, { exact: true }));
      await submit.click({ trial: true });
      await submit.click();
      await expect(form.getByLabel(copy.consent, { exact: true })).toBeFocused();
      await evidence('consent', submit);
      await form.getByLabel(copy.consent, { exact: true }).check();
      await submit.click();
      const card = row.locator('.admin-parent-link[data-state="done"]');
      await expect(card.getByRole('heading')).toHaveText(copy.doneNew(s.explorer));
      const password = await card.locator('code').innerText();
      const cardEmail = card.getByText(email, { exact: true });
      await expect(cardEmail).toBeVisible();
      expect(await cardEmail.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      await evidence('card', cardEmail);
      await card.getByRole('button', { name: copy.copy, exact: true }).click();
      await expect(card.getByRole('status')).toHaveText(copy.copied);
      expect(await page.evaluate(({ email, password }) => {
        const value = sessionStorage.getItem('test-parent-copy') ?? '';
        sessionStorage.removeItem('test-parent-copy');
        return value.includes(email) && value.includes(password) && value.includes('/login');
      }, { email, password })).toBe(true);
      await card.getByRole('button', { name: copy.print, exact: true }).click();
      expect(await page.evaluate(() => sessionStorage.getItem('test-parent-print'))).toBe('true');
      await expect(card).not.toHaveAttribute('data-print', '');
      await expect(row.getByRole('button', { name: copy.open, exact: true })).toHaveCount(0);
      await expect(row.getByRole('button', { name: copy.openAnother, exact: true })).toBeVisible();
      await card.getByRole('button', { name: copy.clear, exact: true }).click();
      await expect(card).toHaveCount(0);
      await expect(row.getByRole('button', { name: copy.openAnother, exact: true })).toBeVisible();
      await page.reload();
      await expect(row.getByRole('button', { name: copy.openAnother, exact: true })).toBeVisible();
      await expect(row.getByRole('button', { name: copy.open, exact: true })).toHaveCount(0);
      await expect(row).toContainText(savedName);
      // #accounts opens the add-pupil panel by itself; close it so the row fills the frame.
      await closeAddPanel();
      await evidence('linked-row', row);
      await page.goto('/admin/families');
      const parentRow = page.locator('.admin-families-list li').filter({ hasText: savedName });
      await parentRow.locator('button[aria-expanded]').click();
      const familyRecord = page.locator('.admin-family-record');
      const contact = familyRecord.locator('.admin-family-contact');
      await expect(contact.getByText(savedName, { exact: true })).toBeVisible();
      await expect(familyRecord.locator('[aria-busy="true"]')).toHaveCount(0);
      await evidence('families-record', contact);
      await page.goto(`/admin/classes?class=${child.classId}#accounts`);
      await expect(row.getByRole('button', { name: copy.openAnother, exact: true })).toBeVisible();
      await expect(row.locator('.kit-cp-parent-text .kit-cp-pill')).toHaveText(locale === 'en' ? 'Linked' : 'เชื่อมแล้ว');
      await closeAddPanel();
      await evidence('linked-reloaded', row);
      await page.setViewportSize({ width: 375, height: 812 });
      await evidence('linked-reloaded-375', row);
      const restoredSize = info.project.use.viewport;
      if (restoredSize) await page.setViewportSize(restoredSize);
      await signOut(page);
      await signIn(page, locale, email, true, password);
      await expect(page).toHaveURL(/\/family$/);
      const hero = page.locator('.family-child-hero');
      await expect(hero.locator('h2')).toHaveText(s.explorer);
      await expect(page.locator('.family-accept, .family-invite')).toHaveCount(0);
      await shot(page, info, locale, 'parent-link-child', { focus: hero, block: 'center' });
      await signOut(page);
      await signIn(page, locale, 'demo.teacher.other@example.test');
      await page.goto(`/teach/classes?class=${child.classId}#accounts`);
      const teacherRow = page.locator(`#account-${child.id}`);
      await expect(teacherRow.locator('[data-parent-status]')).toHaveText(copy.teacherLinked);
      await expect(teacherRow.getByRole('button', { name: copy.openAnother, exact: true })).toHaveCount(0);
      await expect(teacherRow).not.toContainText(savedName);
      await expect(teacherRow).not.toContainText(email);
      await teacherRow.scrollIntoViewIfNeeded();
      await evidence('teacher-people', teacherRow);
      await signOut(page);
      await signIn(page, locale, demoAdmin);
      const otherChild = freshLearner(396 + n);
      cleanups.push(otherChild.remove);
      await page.goto(`/admin/classes?class=${otherChild.classId}&link-parent=${otherChild.id}#accounts`);
      const otherRow = page.locator(`#pupil-${otherChild.id}`);
      const reuse = otherRow.locator('form.admin-parent-link');
      await reuse.getByLabel(copy.email, { exact: true }).fill(email);
      await reuse.getByLabel(copy.consent, { exact: true }).check();
      await reuse.getByRole('button', { name: copy.submit, exact: true }).click();
      const reused = otherRow.locator('.admin-parent-link[data-state="done"]');
      await expect(reused.getByText(/same password|รหัสผ่านเดิม/)).toBeVisible();
      await expect(reused.locator('code')).toHaveCount(0);
      await evidence('reuse', reused);
      await signOut(page);
      await signIn(page, locale, email, true, password);
      await expect(page).toHaveURL(/\/family$/);
    });

  test(`${locale} · a class on learn.algonova.id: the pupil's home and the family page (student-learns-elsewhere, parent-learns-elsewhere)`, async ({ page }, info) => {
    test.setTimeout(180_000);
    await requireW4();
    const n = slotOf(info, locale);
    const klass = fixtureId('ca550000', 900 + n * 10 + 7), meeting = fixtureId('5e550000', 900 + n * 10 + 7);
    const pupil = fixtureId('5d550000', 900 + n * 10 + 7), parent = fixtureId('a0550000', 900 + n * 10 + 7);
    const username = `manual.away.${runner}.${n}`, email = `manual.away.${runner}.${n}@example.test`;
    fixture(`delete from public.sessions where id='${meeting}';
delete from auth.refresh_tokens where user_id in ('${pupil}','${parent}');
delete from auth.users where id in ('${pupil}','${parent}');
delete from public.classes where id='${klass}';`);
    // The pupil's only class learns on learn.algonova.id, so it has no course or lesson here; its schedule stays.
    runLocalSql(`${studentAccountSql(pupil, username, s.explorer, false)}
update public.student_profiles set world_name='${q(s.world)}' where user_id='${pupil}';
insert into public.classes(id,org_id,name,teacher_id,learning_platform,code,branch,weekly_pattern,starts_on,ends_on)
values('${klass}','${demoOrg}','${q(s.algonovaClass)}','${teacherA}','algonova','away-${runner}-${n + 1}','Online','[{"day":6,"start":"09:00","minutes":90}]',current_date,current_date+84);
insert into public.class_members(org_id,class_id,student_id) values('${demoOrg}','${klass}','${pupil}');
${adultSql(parent, email, s.parent, 'parent')}
insert into public.guardian_links(org_id,guardian_id,student_id,verified_at) values('${demoOrg}','${parent}','${pupil}',now());
${futureMeetingSql(meeting, klass, teacherA, 2)}`);
    expectOne(`select count(*) from public.sessions where id='${meeting}';`, 'a free hour for the sample meeting');

    await signIn(page, locale, username, false);
    await expect(page).toHaveURL(/\/learn$/);
    const away = page.locator('.learns-elsewhere');
    await expect(away).toBeVisible();
    await shot(page, info, locale, 'student-learns-elsewhere', { phoneFocus: away, block: 'center' });
    await signOut(page);

    await signIn(page, locale, email);
    await expect(page).toHaveURL(/\/family$/);
    await expect(page.locator('.family-status[data-status="elsewhere"]')).toBeVisible();
    await expect(page.locator('.family-courses .algonova-link')).toBeVisible();
    await shot(page, info, locale, 'parent-learns-elsewhere', { phoneFocus: page.locator('.family-status') });
  });

  test(`${locale} · teacher: home, classes, calendar, income and Change my password (30-32, 35, 47)`, async ({ page }, info) => {
    test.setTimeout(240_000);
    await requireW4();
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

  test(`${locale} · teacher: a meeting and Move this session (33, teacher-calendar-move-session)`, async ({ page }, info) => {
    test.setTimeout(180_000);
    await requireW4();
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
    await shot(page, info, locale, 'teacher-calendar-move-session', { focus: move.locator('button[type="submit"]'), block: 'end' });
    // Not saved: the test ends with the form open.
  });

  test(`${locale} · class report with comments on pupils, then the admin's review (teacher-report-pupil-comments, 56, admin-report-review-comments)`, async ({ page }, info) => {
    test.setTimeout(240_000);
    await requireW4();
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
    await shot(page, info, locale, 'teacher-report-pupil-comments', { focus: form, phoneFocus: comments });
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
    await shot(page, info, locale, 'admin-report-review-comments', { focus: review });
  });

  test(`${locale} · admin: home, class tools, filters, Add pupil (no login) and class details (50, 59, admin-classes-filters, admin-classes-add-pupil-nologin, admin-classes-details)`, async ({ page }, info) => {
    test.setTimeout(240_000);
    await requireW4();
    const n = slotOf(info, locale);
    const klass = fixtureId('ca550000', 900 + n * 10 + 3), code = `sample-${runner}-${n + 1}`;
    // The pupil added without a login lives only in this class. It goes by the id the app's reply names (below) and,
    // should that reply be lost, by its place in this class: never by its sample name.
    fixture(`delete from auth.users where id in (select m.student_id from public.class_members m join public.profiles p on p.id=m.student_id where m.class_id='${klass}' and p.status='roster_only');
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
    await expect(page.locator('.class-browser-row')).toHaveCount(1);
    await shot(page, info, locale, 'admin-classes-filters', { focus: finder });
    await page.locator('.class-browser-row button[data-class-id]').click();
    await expect(page.locator('.ops-class-heading h2')).toHaveText(s.algonovaClass);
    await expect(page.locator('.ops-class-heading .ops-badge[data-status="algonova"]')).toBeVisible();

    const add = panel(page, t.addNoLogin);
    await add.locator('summary').click();
    await add.locator('input[name="display_name"]').fill(s.nickname);
    const reply = page.waitForResponse(response => response.url().endsWith('/functions/v1/bulk-people') && response.request().method() === 'POST');
    await add.locator('form button').click();
    forgetAddedPupils(await (await reply).json().catch(() => null));
    await expect(add.locator('.ops-form-note')).toHaveText(t.pupilAdded);
    const roster = page.locator('#accounts');
    await expect(roster).toContainText(s.nickname);
    await expect(roster).toContainText(t.noLogin);
    await shot(page, info, locale, 'admin-classes-add-pupil-nologin', { focus: add });
    await shot(page, info, locale, 'admin-classes-details', { focus: page.locator('.ops-class-heading') });
  });

  test(`${locale} · admin: Create a class (admin-classes-create-class)`, async ({ page }, info) => {
    await requireW4();
    await signIn(page, locale, demoAdmin);
    await page.goto('/admin/classes');
    const create = panel(page, t.newClass);
    await create.locator('summary').click();
    await create.locator('input[name="name"]').fill(s.newClass);
    await create.locator('select[name="teacher"]').selectOption(teacherA);
    await create.locator('input[name="code"]').fill('sample-new');
    await create.locator('select[name="branch"]').selectOption('Online');
    await create.locator('select[name="learning_platform"]').selectOption('algonova');
    await shot(page, info, locale, 'admin-classes-create-class', { focus: create });
    // Not saved: the test ends with the form filled in.
  });

  test(`${locale} · admin: Create a teacher account, Teacher accounts, New card, Pause and Resume (52, admin-teacher-accounts-help, admin-teacher-accounts-new-card, admin-teacher-accounts)`, async ({ page }, info) => {
    test.setTimeout(240_000);
    await requireW4();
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
    const pending = staff.locator('section.ops-staff-pending');
    await expect(pending).toContainText(s.teacher);
    await shot(page, info, locale, 'admin-teacher-accounts-help', { focus: staff });

    await row.getByRole('button', { name: t.newCard, exact: true }).click();
    const card = staff.locator('.staff-card');
    await expect(card).toBeVisible();
    await expect(pending).toContainText(s.teacher); // read again after New card
    await blurPasswords(page);
    await shot(page, info, locale, 'admin-teacher-accounts-new-card', { focus: pending, phoneFocus: card });
    await card.getByRole('button', { name: t.clearCard, exact: true }).click();
    await expect(card).toHaveCount(0);

    await row.getByRole('button', { name: t.pause, exact: true }).click();
    await expect(row.getByRole('button', { name: t.resume, exact: true })).toBeVisible();
    await expect(row.getByRole('button', { name: t.pauseAgain, exact: true })).toBeVisible();
    await shot(page, info, locale, 'admin-teacher-accounts', { focus: staff.locator('ul.ops-staff-list'), phoneFocus: row, block: 'center' });
    await row.getByRole('button', { name: t.resume, exact: true }).click();
    await expect(row.getByRole('button', { name: t.pause, exact: true })).toBeVisible();
  });

  test(`${locale} · admin: calendar, Change this session and the session type (54, 44, admin-calendar-session-type)`, async ({ page }, info) => {
    test.setTimeout(180_000);
    await requireW4();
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
    await shot(page, info, locale, 'admin-calendar-session-type', { focus: type.locator('button[type="submit"]'), block: 'end' });
    // Not saved: the test ends with the form open.
  });

  test(`${locale} · admin: reports and pay, audit history (57, 58)`, async ({ page }, info) => {
    await requireW4();
    await signIn(page, locale, demoAdmin);
    await page.goto('/admin/pay');
    await expect(page.locator('.ops-workspace')).toBeVisible();
    await shot(page, info, locale, '57-admin-pay');
    await page.goto('/admin/audit');
    await expect(page.locator('.ops-workspace')).toBeVisible();
    await shot(page, info, locale, '58-admin-audit', { desktop: 'screen' });
  });

  test(`${locale} · a teacher's first sign-in with the card password (48, 49)`, async ({ page }, info) => {
    await requireW4();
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

// Hosted boss-preview review deck: the target guard, fixture facts, request allow-list, redaction and the pack's
// account card. Pure functions (no network, browser or database); used by playwright.hosted-review.config.ts,
// tests/review/boss-preview-hosted.review.ts and its teardown. Never reads a .env file or a password.
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import { authEn } from '../../apps/web/src/i18n/auth.en';
import { authTh } from '../../apps/web/src/i18n/auth.th';

export const HOSTED_URL_PATTERN = /^https:\/\/[a-z0-9-]+\.netlify\.app$/;
/** The local demo preview: the only other target, and only for a dry run of the harness. */
export const DRY_RUN_URL = 'http://127.0.0.1:5175';
export const DEFAULT_TOPIC = 'boss-preview-hosted';

/** A refusal before any test runs. Messages are fixed text: nothing from the environment is echoed. */
export class HostedTargetError extends Error {
  constructor(message: string) { super(message); this.name = 'HostedTargetError'; }
}
const URL_RULE = 'HOSTED_URL must be exactly https://<site>.netlify.app (no path, port, query or trailing slash), '
  + 'or http://127.0.0.1:5175 together with HOSTED_DRY_RUN=1. Nothing was run.';

export type HostedTarget = {
  mode: 'hosted' | 'dry-run'; dryRun: boolean; writes: boolean;
  /** The site origin, e.g. https://example.netlify.app (no trailing slash). */
  url: string; host: string; releaseSha: string | null;
};

function flag(env: Record<string, string | undefined>, name: 'HOSTED_DRY_RUN' | 'HOSTED_WRITES') {
  const value = env[name];
  if (value === undefined || value === '' || value === '0') return false;
  if (value === '1') return true;
  throw new HostedTargetError(`${name} must be 1 or unset. Nothing was run.`);
}

/**
 * The one target this run may open. A hosted run needs a default Netlify address; a dry run only the local demo.
 * A dry run never reaches a hosted site (it fills the public local password itself), and the opt-in writes are
 * never allowed against the local demo.
 */
export function hostedTarget(env: Record<string, string | undefined>): HostedTarget {
  const dryRun = flag(env, 'HOSTED_DRY_RUN'), writes = flag(env, 'HOSTED_WRITES');
  const url = env.HOSTED_URL ?? '';
  if (dryRun ? url !== DRY_RUN_URL : !HOSTED_URL_PATTERN.test(url)) throw new HostedTargetError(URL_RULE);
  if (dryRun && writes) throw new HostedTargetError('HOSTED_WRITES=1 is not allowed in a dry run: the local demo stays read-only. Nothing was run.');
  const sha = (env.RELEASE_SHA ?? '').trim();
  if (sha && !/^[0-9a-f]{40}$/.test(sha)) throw new HostedTargetError('RELEASE_SHA must be the full 40-character lower-case commit SHA, or unset. Nothing was run.');
  return { mode: dryRun ? 'dry-run' : 'hosted', dryRun, writes, url, host: new URL(url).host, releaseSha: sha || null };
}

/** The pack topic: REVIEW_TOPIC (default boss-preview-hosted), always ending in -dry-run for a dry run. */
export function reviewTopic(topicEnv: string | undefined, dryRun: boolean) {
  const base = (topicEnv || DEFAULT_TOPIC).replace(/[^a-z0-9-]+/gi, '-').toLowerCase().replace(/^-+|-+$/g, '') || DEFAULT_TOPIC;
  if (base.endsWith('-dry-run') && !dryRun) throw new HostedTargetError('REVIEW_TOPIC ends with -dry-run, but this is not a dry run. Nothing was run.');
  return dryRun && !base.endsWith('-dry-run') ? `${base}-dry-run` : base;
}
/** YYYY-MM-DD_HHMM in Bangkok time, as playwright.review.config.ts names packs. */
export const bangkokStamp = (now: Date) => new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 16).replace('T', '_').replace(':', '');
export const reviewFolderName = (now: Date, topicEnv: string | undefined, dryRun: boolean) => `${bangkokStamp(now)}_${reviewTopic(topicEnv, dryRun)}`;
/** An explicit REVIEW_DIR must still be a dated folder for this topic (and say dry-run for a dry run). */
export function checkReviewDir(dir: string, topicEnv: string | undefined, dryRun: boolean) {
  const name = basename(dir);
  if (!/^\d{4}-\d{2}-\d{2}_\d{4}_[a-z0-9-]+$/.test(name) || !name.endsWith(`_${reviewTopic(topicEnv, dryRun)}`))
    throw new HostedTargetError('REVIEW_DIR must be a dated folder for this topic (YYYY-MM-DD_HHMM_<topic>, ending in -dry-run for a dry run). Nothing was run.');
}

/**
 * Removes private project values from anything recorded or printed: the Supabase project reference stays in the
 * Owner's private setup (boss-preview.md section 3), so hosts, CSP values, URLs and messages show <project>.supabase.co.
 */
export function redact(text: unknown): string {
  return String(text ?? '')
    .replace(/\b[a-z0-9-]+\.supabase\.co\b/gi, '<project>.supabase.co')
    .replace(/sb_(publishable|secret)_[A-Za-z0-9_-]+/g, 'sb_$1_<redacted>')
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, '<jwt>')
    .replace(/([?&](?:apikey|access_token|refresh_token|token)=)[^&#\s"']+/gi, '$1<redacted>');
}

export type HostKind = 'site' | 'backend' | 'other';
/** The site itself, its backend (hosted: a *.supabase.co project; dry run: the loopback API), or anything else. */
export function classifyHost(host: string, target: Pick<HostedTarget, 'host' | 'dryRun'>): HostKind {
  const value = host.toLowerCase();
  if (value === target.host) return 'site';
  if (target.dryRun ? /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(value) : /^[a-z0-9-]+\.supabase\.co$/.test(value)) return 'backend';
  return 'other';
}

/** Read-only RPCs the four role pages call on load (apps/web/src: useOps, calendarData, courseMap, PayTab, LogsTab, backend.ts,
 * imports/api.ts: the admin Import page lists its batches, blocked on 2 Oct). */
export const READ_RPCS: readonly string[] = ['get_my_course_map', 'get_teaching_context', 'get_teaching_calendar_context',
  'get_calendar_sessions', 'my_pay_summary', 'staff_password_pending', 'teaching_log_evidence', 'platform_health',
  'list_import_batches',
  // Added 29 Oct (integration dry run): role pages call these on load; all five are STABLE, so Postgres refuses any write in them.
  'my_fee_access', 'my_report_ask', 'my_schedule_changes', 'child_attendance', 'family_report_feedback'];
/** RPCs the admin pages call on load that do write (list_parent_registrations purges expired requests and adds an
 * audit_log row). They stay blocked (403) and are recorded, not counted as an unexpected write. */
export const KNOWN_LOAD_WRITES: readonly string[] = ['list_parent_registrations'];
/** Only with HOSTED_WRITES=1, and only during that step: the lesson page's own draft save and its time counter. */
export const DRAFT_RPCS: readonly string[] = ['save_lesson_draft', 'record_learning_time'];
/**
 * The backend requests the harness lets through: reads, the sign-in/refresh/sign-out of the Auth session and the
 * read-only RPCs. Everything else (table writes, other RPCs, Edge Functions, Storage, GraphQL) gets a 403 from the
 * harness and never reaches the backend. The request body is never read here (a sign-in body holds the password).
 */
export function backendRequestAllowed(method: string, url: URL, writes: boolean): boolean {
  const path = url.pathname;
  if (method === 'OPTIONS') return true;
  if (path.startsWith('/auth/v1/')) {
    if (method === 'GET') return path === '/auth/v1/user' || path === '/auth/v1/settings';
    if (method === 'POST' && path === '/auth/v1/token') return ['password', 'refresh_token'].includes(url.searchParams.get('grant_type') ?? '');
    return method === 'POST' && path === '/auth/v1/logout';
  }
  const rpc = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(path)?.[1];
  if (rpc) return method === 'POST' && (READ_RPCS.includes(rpc) || (writes && DRAFT_RPCS.includes(rpc)));
  return path.startsWith('/rest/v1/') && (method === 'GET' || method === 'HEAD');
}

export const ROLES = ['admin', 'teacher', 'parent', 'student'] as const;
export type Role = typeof ROLES[number];
export type Account = { role: Role; choice: 'student' | 'adult'; identifier: string; home: string; inspect: string };
export const ROLE_NAMES: Record<Role, { en: string; th: string }> = {
  admin: { en: 'Admin', th: 'ผู้ดูแล' }, teacher: { en: 'Teacher', th: 'ครู' },
  parent: { en: 'Parent', th: 'ผู้ปกครอง' }, student: { en: 'Student', th: 'นักเรียน' },
};
export const LOGIN_CHOICES = { student: { en: authEn.student, th: authTh.student }, adult: { en: authEn.adult, th: authTh.adult } } as const;

/** An optional fixture override (display names and sign-in names only, never a password); blank means the default. */
const fixtureValue = (name: string, fallback: string) => {
  const value = typeof process === 'undefined' ? undefined : process.env[name]?.trim();
  return value ? value : fallback;
};
/** The names the Owner actually gave the preview (2 Oct): HOSTED_CLASS_NAME, HOSTED_TEACHER_NAME, HOSTED_STUDENT_NAME,
 * HOSTED_ADMIN_NAME. Defaults are GPT's boss-preview-accounts.md fixture. */
const NAMES = {
  className: fixtureValue('HOSTED_CLASS_NAME', 'preview01 · Luau + POSN'),
  teacher: fixtureValue('HOSTED_TEACHER_NAME', 'Preview Teacher'),
  student: fixtureValue('HOSTED_STUDENT_NAME', 'Preview Explorer'),
  admin: fixtureValue('HOSTED_ADMIN_NAME', 'Preview Admin'),
};
/** HOSTED_TEACHER_PRIVATE=1: the teacher account is the Owner's own real address. It is never passed to the harness:
 * the banner asks for "your own teacher email" and the pack, notes and accounts card show only this label. */
export const TEACHER_PRIVATE_LABEL = 'the Owner\'s own teacher email (typed by the Owner; not recorded)';
const TEACHER_PRIVATE = typeof process !== 'undefined' && process.env.HOSTED_TEACHER_PRIVATE === '1';
export const isPrivateIdentifier = (account: Account) => account.identifier === TEACHER_PRIVATE_LABEL;
/** GPT's boss-preview-accounts.md fixture identities (fictional), or the Owner's sign-in names from HOSTED_ADMIN_ID,
 * HOSTED_TEACHER_ID, HOSTED_PARENT_ID and HOSTED_STUDENT_ID. Their passwords are Owner-private and never handled here. */
export const HOSTED_ACCOUNTS: Record<Role, Account> = {
  admin: { role: 'admin', choice: 'adult', identifier: fixtureValue('HOSTED_ADMIN_ID', 'preview.admin@example.test'), home: '/admin',
    inspect: `Classes: ${NAMES.className} (code preview01); Class logs: nothing left waiting once the reports are approved; Income & pay: Payroll export panel and Reports by class (each approved report with its recorded pay or the reason it is not payable). No download.` },
  teacher: { role: 'teacher', choice: 'adult', identifier: TEACHER_PRIVATE ? TEACHER_PRIVATE_LABEL : fixtureValue('HOSTED_TEACHER_ID', 'preview.teacher@example.test'), home: '/teach',
    inspect: `Classes: preview01 with ${NAMES.student}; Class logs: My logs shows the report Approved; no Income & pay tab and /teach/income returns to /teach on the hosted site; /admin is refused.` },
  parent: { role: 'parent', choice: 'adult', identifier: fixtureValue('HOSTED_PARENT_ID', 'preview.parent@example.test'), home: '/family',
    inspect: `Only ${NAMES.student}, the learning summary and course status, and the class calendar with the preview01 meetings; /admin and /teach are refused.` },
  student: { role: 'student', choice: 'student', identifier: fixtureValue('HOSTED_STUDENT_ID', 'preview.student'), home: '/learn',
    inspect: 'Home and My lessons: Luau 1–5 and all 37 POSN open, Luau 6–18 locked from Choose with if, lesson 1 Find the missing platform completed; a locked lesson link is refused; /admin, /teach and /family are refused.' },
};
/** The public synthetic local demo accounts (REVIEW_DECK_STANDARD). Local only: never valid on the hosted site. */
export const LOCAL_DEMO_URL = DRY_RUN_URL;
export const LOCAL_PASSWORD = 'LocalDemo!2026';
export const LOCAL_ACCOUNTS: Record<Role, Account> = {
  admin: { role: 'admin', choice: 'adult', identifier: 'demo.admin.a@example.test', home: '/admin', inspect: 'Branch class browser, approvals and Income & pay (local data).' },
  teacher: { role: 'teacher', choice: 'adult', identifier: 'demo.teacher.a@example.test', home: '/teach', inspect: 'Classes, class logs and local My income (shown on a loopback backend only).' },
  parent: { role: 'parent', choice: 'adult', identifier: 'demo.parent.a@example.test', home: '/family', inspect: 'Linked child and class calendar.' },
  student: { role: 'student', choice: 'student', identifier: 'demo.student.ready', home: '/learn', inspect: 'Home and course map; reads only, shared progress is preserved.' },
};
export const OWNER_PRIVATE = 'Owner-private hosted credential; not published';

/** The hosted fixture (boss-preview-accounts.md, boss-preview-learner.md sections 1b, 1c and 3, Claude's reviewed
 * content.sql): after the access setup, 18 Luau + 37 POSN = 55 lessons, 42 open and 13 locked (4 Oct). */
export const HOSTED_FIXTURE = {
  classCode: 'preview01', className: NAMES.className, student: NAMES.student,
  admin: NAMES.admin, teacher: NAMES.teacher,
  luauOpen: 5, luauLocked: 13, posnOpen: 37, total: 55,
  firstLocked: { en: 'Choose with if', th: 'เลือกด้วย if' },
  lessonOne: { en: 'Find the missing platform', th: 'ค้นหาแพลตฟอร์มที่หายไป' },
  luauCourse: { en: 'Luau Lab', th: 'Luau Lab' },
  /** Luau lesson 6 (if-solid): the same id in content.sql and the local seed 20_learning.sql. */
  lockedLessonId: 'f1100000-0000-4000-8000-000000000006',
} as const;
/** POSN lesson titles begin with the paper name ('POSN 2560 · …', 'สอวน. 2560 …'); Luau titles never do. */
export const isPosnTitle = (title: string) => /^(POSN |สอวน\. )/.test(title.trim());

export const DEVICE_SIZES = { desktop: { width: 1440, height: 900 }, tablet: { width: 834, height: 1112 }, phone: { width: 390, height: 844 } } as const;
export type Device = keyof typeof DEVICE_SIZES;
export const DEVICES = Object.keys(DEVICE_SIZES) as Device[];

/** Width and height from a PNG's IHDR chunk, or null when the bytes are not a PNG. */
export function pngSize(bytes: Uint8Array): { width: number; height: number } | null {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (bytes.length < 24 || !signature.every((value, index) => bytes[index] === value)) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}
export const sha256 = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex');

/** The four-part explanation every step carries (REVIEW_DECK_STANDARD: Location, Inspect, Expected, Evidence scope). */
export const checkText = (parts: { location: string; inspect: string; expected: string; scope: string }) =>
  `Location: ${parts.location} Inspect: ${parts.inspect} Expected: ${parts.expected} Evidence scope: ${parts.scope}`;

export function evidenceLimits(target: Pick<HostedTarget, 'dryRun' | 'writes'>): string[] {
  return [
    target.dryRun
      ? `DRY RUN of the capture harness on the local demo (${DRY_RUN_URL}) with the public local synthetic accounts, filled by the harness. Assertions check structure only because the local demo data differs from the hosted fixture. Not hosted evidence.`
      : 'Hosted preview with Owner-signed-in fictional accounts. The Owner typed every password; the harness never read, filled, logged or captured a password field, and took no screenshot on the sign-in page of the signed-in run.',
    'Signed-out pages use Playwright tablet and phone emulation (mobile viewport and touch). Signed-in tablet and phone images come from one desktop browser context resized to 834×1112 and 390×844, without touch or mobile emulation. None of this certifies a physical iPhone, iPad or Android device.',
    `Read-only: the harness answered every backend write with its own 403 (only sign-in, token refresh and sign-out reached Auth)${target.writes ? ', except one POSN draft save during the HOSTED_WRITES=1 step' : ''}. No CSV was downloaded; the payroll panel is inspected on an unpriced fictional report and is not payroll acceptance.`,
    'Access refusals are observed through the app for these four fictional accounts; they are not a database-level RLS test. Not load, capacity or security testing. Captures use prefers-reduced-motion.',
    'The Supabase project reference is redacted from all recorded output (<project>.supabase.co).',
  ];
}

const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

export type CardSummary = { tests: number; testsPassed: number; checksPassed: number; checksFailed: number; images: number; imagesOk: boolean };
/** The pack's account card: the hosted URL and fixture identities (no password), then the separate local demo card. */
export function renderAccountsHtml(input: { target: HostedTarget; pack: string; generatedAt: string; summary: CardSummary | null }) {
  const { target, pack, generatedAt, summary } = input;
  const card = (account: Account, password: string, local: boolean) => {
    const names = ROLE_NAMES[account.role], choice = LOGIN_CHOICES[account.choice];
    return `<section class="card${local ? ' local' : ''}"><h3>${escapeHtml(names.en)} <span lang="th">· ${escapeHtml(names.th)}</span></h3>`
      + `<p>Login choice: <b>${escapeHtml(choice.en)}</b> <span lang="th">(${escapeHtml(choice.th)})</span></p>`
      + `<p>${account.choice === 'student' ? 'Username' : 'Email'}: <strong class="value">${escapeHtml(account.identifier)}</strong></p>`
      + `<p>Password: <strong class="value${local ? '' : ' private'}">${escapeHtml(password)}</strong></p>`
      + `<p class="inspect">${escapeHtml(account.inspect)}</p></section>`;
  };
  const hostedLink = target.dryRun
    ? '<p class="warn"><b>Dry run:</b> no hosted site was opened. The hosted URL is set by the morning run (HOSTED_URL).</p>'
    : `<p><a class="button" href="${escapeHtml(target.url)}/login" target="_blank" rel="noopener">Open ${escapeHtml(target.url)}/login</a></p>`;
  const result = summary
    ? `<p>This run: ${summary.testsPassed} of ${summary.tests} tests passed · checks ${summary.checksPassed} passed, ${summary.checksFailed} failed · ${summary.images} viewport images${summary.imagesOk ? ', every one at its stated size' : ' (see verification.json: an image check failed)'}.</p>`
    : '<p>Results: see verification.json.</p>';
  const limits = evidenceLimits(target).map(line => `<li>${escapeHtml(line)}</li>`).join('');
  const title = target.dryRun ? 'Boss preview hosted deck · DRY RUN on the local demo' : 'Boss preview (hosted) · live URL and accounts';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><style>
:root{font:16px/1.6 system-ui,"Noto Sans Thai",sans-serif;--ink:#231438;--muted:#6b6180;--line:#e4def0;--soft:#f3effb;--accent:#663bc4;--warn:#fff4d6;color:var(--ink);background:#faf8fe}*{box-sizing:border-box}body{margin:0}
main{max-width:1100px;margin:auto;padding:24px 16px 64px}h1{font-size:clamp(24px,4vw,34px);line-height:1.25;margin:8px 0}h2{margin:28px 0 8px}h3{margin:0 0 10px}a{color:var(--accent);overflow-wrap:anywhere}
a:focus-visible{outline:3px solid var(--accent);outline-offset:4px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:16px}
.card,.note{background:#fff;border:1px solid var(--line);border-radius:20px;padding:18px;min-width:0}.card.local{background:#f6f9ff;border-style:dashed}.card p{margin:6px 0}.inspect{color:var(--muted)}
.value,code{overflow-wrap:break-word;word-break:break-word}.private{font-weight:600;color:#7a2e0e}.note{margin:20px 0;background:var(--soft)}.warn{background:var(--warn);border-radius:14px;padding:12px 16px}
.button{display:inline-block;min-height:48px;padding:10px 18px;border-radius:14px;background:var(--accent);color:#fff;font-weight:700;text-decoration:none}.local-head{border-top:3px dashed var(--line);padding-top:16px}small{color:var(--muted)}
</style></head><body><main><p><a href="index.html">${escapeHtml(pack)}</a> · <a href="verification.json">Verification</a> · <a href="../index.html">All review packs</a></p>
<h1>${escapeHtml(title)}</h1>${hostedLink}
${target.releaseSha ? `<p>Release: <code>${escapeHtml(target.releaseSha)}</code></p>` : '<p>Release SHA: not given for this run.</p>'}${result}
<h2>Hosted preview accounts <span lang="th">· บัญชีบนเว็บทดลอง</span></h2>
<p>Fictional identities from the boss-preview account guide. Use a separate browser session per role. Passwords are Owner-private and are never published in a review pack.</p>
<div class="cards">${ROLES.map(role => card(HOSTED_ACCOUNTS[role], OWNER_PRIVATE, false)).join('')}</div>
<h2 class="local-head">Local demo only <span lang="th">· เฉพาะเครื่องนี้</span></h2>
<p>Public synthetic accounts for the retained local demo at <a href="${LOCAL_DEMO_URL}/login">${LOCAL_DEMO_URL}/login</a>. They do <b>not</b> work on the hosted site and are not hosted evidence.${target.dryRun ? ' This dry run signed in with these accounts.' : ''}</p>
<div class="cards">${ROLES.map(role => card(LOCAL_ACCOUNTS[role], LOCAL_PASSWORD, true)).join('')}</div>
<section class="note"><h2>Evidence limits</h2><ul>${limits}</ul></section>
<small>Generated ${escapeHtml(generatedAt)} by tests/review/boss-preview-hosted.teardown.ts.</small></main></body></html>
`;
}

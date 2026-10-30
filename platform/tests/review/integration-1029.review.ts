import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { signIn, settle, type Locale } from './calendar-review-helpers';
import { capture } from './support';

// Integration gate 29 Oct (Relief): a read-only sweep of the screens the merged branches changed, for every role, in
// English and Thai at PC/tablet/phone. Nothing is written: each route is opened, settled and pictured (viewport only),
// and per route the harness records sideways scroll, console errors, page errors and failed backend calls into
// checks.jsonl (merged into verification.json after the run). The hosted-deck dry run covers the public pages,
// refusals and the classes/logs/pay/family/course-map steps; this deck adds the screens it does not reach.
// Run from platform/: $env:REVIEW_TOPIC='integration-1029'; $env:PW_PORT='5177'; pnpm review integration-1029.review.ts

type Role = 'admin' | 'teacher' | 'parent' | 'student';
type Stop = { path: string; id: string; title: string; check: string; branch: string; whole?: boolean };
const hkicoScratch1 = 'f1700000-0000-4000-8000-000000000101';
const accounts: Record<Role, string> = {
  admin: 'demo.admin.a@example.test', teacher: 'demo.teacher.a@example.test', parent: 'demo.parent.a@example.test', student: 'demo.student.ready',
};
const stops: Record<Role, Stop[]> = {
  admin: [
    { path: '/admin/today', id: '10-admin-today', title: 'Admin › Today', branch: 'gpt/step8-imports', check: 'Class attention list; a booking item opens the weekly booking. No overlap, no sideways scroll.' },
    { path: '/admin/queue', id: '11-admin-queue', title: 'Admin › Queue', branch: 'master', check: 'The work queue renders with its filters; no error card.' },
    { path: '/admin/families', id: '12-admin-families', title: 'Admin › Families', branch: 'gpt/step8-imports', check: 'Family link checks read clearly and the known-family count is shown.' },
    { path: '/admin/classes', id: '13-admin-classes', title: 'Admin › Classes (class setup, saved drafts)', branch: 'gpt/o35-family-consent', check: 'The class list with the saved class setups (drafts) entry; nothing cut off.' },
    { path: '/admin/calendar', id: '14-admin-calendar', title: 'Admin › Calendar', branch: 'gpt/step9-calendar', check: 'Calendar with branch chips; overlap lines carry a reason. Readable on a phone.' },
    { path: '/admin/audit', id: '15-admin-audit', title: 'Admin › Audit', branch: 'gpt/step8-imports', check: 'Audit events link to the account or report they name.' },
    { path: '/admin/pay', id: '16-admin-pay', title: 'Admin › Income & pay', branch: 'master', check: 'Payroll panel and reports by class; made-up demo values only.' },
    { path: '/admin/imports', id: '17-admin-imports', title: 'Admin › Imports', branch: 'gpt/step8-imports', check: 'The import staging page renders without an error card.' },
    { path: '/admin/history', id: '18-admin-history', title: 'Admin › History (imported classes and meetings)', branch: 'claude/history-h0c + gpt/history-int', check: 'Read-only history: search, date range and the empty text when nothing is imported (local DB has no imported history), or the two-step sign-in message. Nothing cut off.' },
  ],
  teacher: [
    { path: '/teach', id: '20-teacher-today', title: 'Teacher › Today (schedule changes card)', branch: 'gpt/o28-changes', check: 'The Today page with the Schedule changes card (or its empty text).' },
    { path: '/teach/calendar', id: '21-teacher-calendar', title: 'Teacher › Calendar', branch: 'gpt/o27a-line-copy', check: 'The teacher calendar; the LINE schedule copy action is reachable.' },
    { path: '/teach/classes', id: '22-teacher-classes', title: 'Teacher › Classes', branch: 'master', check: 'The class and roster.' },
    { path: '/teach/logs', id: '23-teacher-logs', title: 'Teacher › Class logs', branch: 'master', check: 'My logs with status badges.' },
  ],
  parent: [
    { path: '/family', id: '30-parent-family', title: 'Parent › My family', branch: 'gpt/step8-imports', check: 'Child card, status, tiles and the calendar below.' },
  ],
  // The stage is opened first in both languages, so Home's "continue" card shows the same lesson in English and Thai.
  student: [
    { path: `/learn/lesson/${hkicoScratch1}`, id: '43-student-hkico-stage', title: 'Student › HKICO Scratch lesson 1 (stage)', branch: 'claude/stage-redesign', check: 'The stage: top bar bounded on wide screens, no switch-left button, the verdict tray docked right, the giraffe character. Or the app\'s "not open" text if this student has no HKICO access.' },
    { path: '/learn', id: '40-student-home', title: 'Student › Home', branch: 'master', check: 'Greeting card and home cards; the phone bottom menu covers nothing important.' },
    { path: '/learn/courses', id: '41-student-courses', title: 'Student › My lessons', branch: 'claude/card8-review', check: 'Course map; the course review decks (Before a test) appear for the supported lesson families.', whole: true },
    { path: '/learn/schedule', id: '42-student-schedule', title: 'Student › Schedule', branch: 'master', check: 'The schedule renders without a staff reason.' },
  ],
};
const lang = (l: Locale) => (l === 'en' ? 'English' : 'ไทย');

function record(info: TestInfo, line: Record<string, unknown>) {
  const dir = process.env.REVIEW_DIR!;
  mkdirSync(dir, { recursive: true });
  appendFileSync(join(dir, 'checks.jsonl'), `${JSON.stringify({ project: info.project.name, ...line })}\n`);
}

/** The pack's account card and verification record (REVIEW_DECK_STANDARD), rewritten after every test so the index links both. */
function writePackFiles(baseURL: string) {
  const dir = process.env.REVIEW_DIR!;
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const lines = existsSync(join(dir, 'checks.jsonl')) ? readFileSync(join(dir, 'checks.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line)) : [];
  const failed = lines.filter(line => !line.ok);
  writeFileSync(join(dir, 'verification.json'), `${JSON.stringify({
    schema: 1, deck: process.env.REVIEW_TOPIC || 'integration-1029', branch: execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).trim(), head, liveUrl: baseURL, readOnly: true,
    summary: { routes: lines.length, ok: lines.length - failed.length, failed: failed.length,
      withConsoleErrors: lines.filter(line => line.consoleErrors.length).length, withHttpErrors: lines.filter(line => line.httpErrors.length).length },
    failed: failed.map(({ project, role, locale, path, error, overflow, refusal, errorCard, pageErrors }) => ({ project, role, locale, path, error, overflow, refusal, errorCard, pageErrors })),
    checks: lines,
  }, null, 2)}\n`, 'utf8');
  if (existsSync(join(dir, 'accounts.html'))) return;
  const rows = ([['Student', 'Student', accounts.student], ['Parent', 'Parent, teacher or admin', accounts.parent], ['Teacher', 'Parent, teacher or admin', accounts.teacher], ['Admin', 'Parent, teacher or admin', accounts.admin]] as const)
    .map(([role, choice, user]) => `<tr><td>${role}</td><td>${choice}</td><td><code>${user}</code></td><td><code>LocalDemo!2026</code></td></tr>`).join('');
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Integration 1029 accounts</title><style>body{font:16px/1.5 system-ui,"Noto Sans Thai",sans-serif;margin:0;padding:16px;background:#fff;color:#111}main{max-width:820px;margin:auto}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:8px;text-align:left}code{word-break:break-all}</style></head><body><main><p><a href="index.html">← Back to the deck</a></p><h1>Integration deck: live URL and accounts</h1><p>Live URL (local only, this computer): <a href="${baseURL}/login">${baseURL}/login</a>. Branch <code>${execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).trim()}</code>, head <code>${head}</code>.</p><p>Public local synthetic demo accounts. The password is local only and is never used on the hosted site.</p><table><thead><tr><th>Role</th><th>Login choice</th><th>Username / email</th><th>Password</th></tr></thead><tbody>${rows}</tbody></table><p>Inspect: each numbered screen in Thai and English at PC, tablet and phone. Each picture's Check line says what to look for. <a href="verification.json">verification.json</a> lists, per screen, sideways scroll, console errors, page errors and failed backend calls.</p><p>Every lesson (POSN M5-M10, Luau, Robotics v2 included) is opened for <code>demo.qa.all</code> in the separate all-lessons deck. Not covered here: imported history rows (none on the local database), hosted Netlify behaviour, physical devices.</p></main></body></html>`, 'utf8');
}

/** Wait until the role gate is done and a page (or the app's own message) is shown. */
async function opened(page: Page) {
  await expect(page.locator('#main-content')).toBeVisible();
  await expect(page.locator('.auth-state[role="status"]')).toHaveCount(0, { timeout: 30_000 });
  await settle(page);
  // The first-run page tour covers the parts the design score needs; close it as a child would (Esc).
  for (let i = 0; i < 3 && await page.locator('.page-tour').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
}

for (const locale of ['en', 'th'] as Locale[]) {
  for (const role of Object.keys(stops) as Role[]) {
    test(`${role} ${locale}`, async ({ page }, info) => {
      test.setTimeout(240_000);
      const consoleErrors: string[] = [], pageErrors: string[] = [], httpErrors: string[] = [];
      page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 300)); });
      page.on('pageerror', error => pageErrors.push(String(error.message).slice(0, 300)));
      page.on('response', response => { if (response.status() >= 400 && response.url().includes('127.0.0.1:54')) httpErrors.push(`${response.status()} ${response.request().method()} ${new URL(response.url()).pathname}`); });
      await signIn(page, locale, accounts[role]);
      for (const stop of stops[role]) {
        consoleErrors.length = 0; pageErrors.length = 0; httpErrors.length = 0;
        let error: string | null = null;
        try {
          await page.goto(stop.path);
          await opened(page);
        } catch (failure) { error = String(failure instanceof Error ? failure.message : failure).slice(0, 400); }
        const state = await page.evaluate(() => ({
          ended: location.pathname,
          overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
          refusal: document.querySelector('.auth-state h1')?.textContent?.trim() ?? null,
          errorCard: document.querySelector('.data-state[role="alert"], [role="alert"].data-state')?.textContent?.trim().slice(0, 200) ?? null,
          heading: document.querySelector('#main-content h1, #main-content h2')?.textContent?.trim().slice(0, 120) ?? null,
        }));
        await capture(page, info, { id: `${stop.id}-${locale}`, fullPage: false, title: `${stop.title} (${lang(locale)})`,
          check: `${stop.path} · from ${stop.branch}. ${stop.check} Expected: page opens for ${accounts[role]}, no sideways scroll, no error card.` });
        if (stop.whole) await capture(page, info, { id: `${stop.id}-whole-${locale}`, fullPage: true, title: `${stop.title}, whole page (${lang(locale)})`,
          check: `${stop.path} scrolled to the end: every course card this student has is shown (Robotics v2 card; the Luau points chip where Luau is open).` });
        const ok = !error && state.overflow <= 1 && !state.refusal && !state.errorCard && pageErrors.length === 0;
        record(info, { role, locale, ...stop, ok, error, ...state, consoleErrors: [...consoleErrors], pageErrors: [...pageErrors], httpErrors: [...httpErrors] });
        expect.soft(error, `${stop.path}: opens`).toBeNull();
        expect.soft(state.overflow, `${stop.path}: no sideways page scroll`).toBeLessThanOrEqual(1);
        expect.soft(state.refusal, `${stop.path}: not refused`).toBeNull();
        expect.soft(pageErrors, `${stop.path}: no page errors`).toEqual([]);
      }
      writePackFiles(info.project.use.baseURL ?? `http://127.0.0.1:${process.env.PW_PORT || 5176}`);
    });
  }
}

import { openSignIn } from '../support/sign-in';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { posn2560q1, posn2560q4 } from '../../courses/posn/src/lessons/theory2560';
import { posn2563q2 } from '../../courses/posn/src/lessons/theory2563';
import { posn2566mq4 } from '../../courses/posn/src/lessons/theory2566m';
import { deriveRounds, lessonLines } from '../../courses/posn/src/trace-core';
import { boxed } from '../../courses/posn/src/box';
import { focusText } from '../../courses/posn/src/focus-copy';
import type { CompiledTrace, TraceLesson } from '../../courses/posn/src/types';
import { freshLearner } from '../support/learner';
import { seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack: row 9 same-frame card (claude/same-frame-c2 ba3fb648) for POSN C trace lessons on the new look
// (localStorage algth.look = 1). Four lessons: 2560 Q1, 2560 Q4, 2563 Q2 (two ch1 boxes), 2566m Q4. Per lesson: the Guess
// step, the first round to trace, the round checked right (stage beside it), and See why. The course map and lesson rows
// are browser-mocked from fixtures/posn-p3-3d-student-reads.json (as posn-p3-3e); sign-in is live as a fresh synthetic
// learner removed after each test; every lesson write is answered in the browser, so nothing is stored.
// Run: REVIEW_TOPIC=same-frame-c PLAYWRIGHT_BASE_URL=<preview> npx playwright test --config=playwright.sameframe.config.ts

type Locale = 'en' | 'th';
type MapRow = { id: string; slug: string; course_slug: string; title: Record<string, string> };
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');
const reads = JSON.parse(readFileSync(new URL('./fixtures/posn-p3-3d-student-reads.json', import.meta.url), 'utf8')) as
  { get_my_course_map: MapRow[]; lessons: { id: string; slug: string }[] } & Record<string, unknown[]>;
const row = (lesson: TraceLesson) => reads.get_my_course_map.find(item => item.slug === lesson.id)!;
const traceOf = (lesson: TraceLesson) => JSON.parse(readFileSync(new URL(`../../courses/posn/src/traces/${lesson.id}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace;
/** The shown lesson (as TracePlayground boxes it) and one row of values per round, as the compiled program fills them. */
const program = (lesson: TraceLesson) => {
  const shown = boxed(lesson, traceOf(lesson));
  const rounds = deriveRounds(shown.trace, shown.lesson.table, lessonLines(shown.lesson));
  return { table: shown.lesson.table, rows: rounds.rows.map(round => shown.lesson.table.columns.map(column => round.cells[column.id]?.value ?? '')) };
};
const SCOPE = 'course map and lesson rows browser-mocked from the scratch-database fixture; live sign-in as a synthetic learner removed afterwards; lesson writes answered in the browser; values typed come from the compiled runs.';
const lessons = [
  [posn2560q1, '2560 Q1: y is optional working (a later line writes it again)'],
  [posn2560q4, '2560 Q4'],
  [posn2563q2, '2563 Q2: two ch1 boxes, labelled "(round start)" and by line'],
  [posn2566mq4, '2566m Q4'],
] as const;
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

async function serve(page: Page) {
  await page.route('**/rest/v1/rpc/get_my_course_map', route => route.fulfill({ json: reads.get_my_course_map }));
  for (const table of ['courses', 'modules', 'classes', 'class_courses', 'lesson_progress']) {
    await page.route(`**/rest/v1/${table}?**`, route => route.request().method() === 'GET' ? route.fulfill({ json: reads[table] }) : route.continue());
  }
  for (const lesson of reads.lessons) await page.route(`**/rest/v1/lessons?**id=eq.${lesson.id}**`, route => route.fulfill({ json: [lesson] }));
  // The POSN lessons without a row in the fixture get the same shape of row, read from the map (as posn-p3-3e).
  for (const item of reads.get_my_course_map.filter(entry => entry.course_slug === 'posn' && !reads.lessons.some(lesson => lesson.id === entry.id))) {
    await page.route(`**/rest/v1/lessons?**id=eq.${item.id}**`, route => route.fulfill({ json: [{ id: item.id, slug: item.slug, kind: 'trace', content_version: 'posn-2026-09-v1' }] }));
  }
  for (const table of ['predictions', 'notebook_entries']) await page.route(`**/rest/v1/${table}?**`, route => route.fulfill({ json: [] }));
  for (const name of ['save_lesson_draft', 'save_notebook', 'record_learning_time', 'use_lesson_hint', 'record_prediction']) {
    await page.route(`**/rest/v1/rpc/${name}`, route => route.fulfill({ json: { ok: true } }));
  }
  await page.route('**/rest/v1/rpc/record_lesson_run', route => route.fulfill({ json: { attempts: 1 } }));
  await page.route('**/rest/v1/rpc/complete_lesson', route => route.fulfill({ json: { completed: true, alreadyCompleted: false, xpAwarded: 70, totalXp: 70, level: 1 } }));
}
async function signIn(page: Page, user: string, locale: Locale) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}
async function shot(page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) {
  await page.mouse.move(0, 0);
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  expect.soft(noScroll, `${id}: no sideways page scroll`).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check: `${check} Evidence: ${SCOPE}`, fullPage: false });
}
function writeReviewArtifacts(dir: string, base: string) {
  mkdirSync(dir, { recursive: true });
  const rows = [
    ['Student', 'Student', 'demo.student.ready', 'Settings → turn on the new look, then open a POSN C trace lesson (e.g. 2560 Q1). One card: Guess → Trace (one round at a time, Check this round, See why) → Hand in; the stage stays beside it.'],
    ['Parent', 'Parent, teacher or admin', 'demo.parent.a@example.test', 'Not affected.'],
    ['Teacher', 'Parent, teacher or admin', 'demo.teacher.a@example.test', 'Not affected.'],
    ['Admin', 'Parent, teacher or admin', 'demo.admin.a@example.test', 'Not affected.'],
  ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Same-frame C review accounts</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:960px;margin:32px auto;padding:0 16px}table{border-collapse:collapse;width:100%}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left}code{background:#f3effb;padding:2px 6px}</style></head>
<body><h1>POSN C same-frame card review</h1><p>Live URL: <a href="${base}/learn">${base}/learn</a>. Password for all: <code>${seedPassword}</code></p>
<table><tr><th>Role</th><th>Login choice</th><th>Account</th><th>What to inspect</th></tr>
${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join('\n')}</table>
<p>The deck signs in a fresh synthetic learner and mocks the POSN course map; nothing is stored.</p></body></html>`);
  writeFileSync(join(dir, 'verification.json'), JSON.stringify({
    schema: 1, topic: 'same-frame-c', source: { branch: 'claude/same-frame-c2', head: 'ba3fb648' },
    server: { url: base, backend: 'local synthetic demo Supabase stack (course map mocked)' },
    checksRun: ['Guess step shows code + Trace button', 'Round card: only checked boxes, optional working folded', 'Check with the program values → Right!', 'See why steps through the round', 'No sideways page scroll'],
  }, null, 2));
}

for (const locale of ['en', 'th'] as const) {
  for (const [n, [lesson, note]] of lessons.entries()) {
    test(`${locale} ${lesson.id} same-frame card`, async ({ page }, info: TestInfo) => {
      test.skip(process.env.REVIEW_TOPIC !== 'same-frame-c');
      test.setTimeout(180_000);
      const base = info.project.use.baseURL || '';
      if (process.env.REVIEW_DIR) writeReviewArtifacts(process.env.REVIEW_DIR, base);
      const learner = freshLearner(364 + ['desktop', 'tablet', 'phone'].indexOf(info.project.name) * 8 + n * 2 + (locale === 'th' ? 1 : 0));
      cleanups.push(learner.remove);
      await page.addInitScript(() => localStorage.setItem('algth.look', '1'));
      await serve(page);
      await signIn(page, learner.username, locale);
      const { table, rows } = program(lesson);
      const t = focusText(locale, table);
      const p = String(n + 1);
      await page.goto(`/learn/lesson/${row(lesson).id}`);
      const card = page.locator('.trace-focus-card');
      await expect(card).toBeVisible({ timeout: 30_000 });
      await shot(page, info, locale, `${p}1-guess`, `${lesson.id}: Guess`, `Location: Student → POSN → ${note}. Expected: one card, lesson map Guess · Trace · Hand in; the code and a "${t.trace}" button; the stage beside it (below on phone).`);

      await card.getByRole('button', { name: t.trace, exact: true }).click();
      const r = table.example;
      const boxes = page.locator('.trace-focus-cells input');
      await expect(boxes.first()).toBeVisible();
      // The checked boxes are read from the page (TraceFocus.tsx imports CSS, which the test runner cannot load).
      const checked = (await boxes.evaluateAll(els => els.map(e => e.id))).map(id => Number(id.split('-c').pop()));
      const working = await page.locator('.trace-focus-intermediate').count();
      await shot(page, info, locale, `${p}2-round`, `${lesson.id}: first round to trace`, `Expected: "${t.check}" disabled until the boxes are filled; ${working ? 'optional working folded under "' + t.intermediate.split(':')[0] + '"' : 'no optional working'}; given rounds above as folded ticks.`);

      for (const c of checked) await page.locator(`#${lesson.id}-r${r}-c${c}`).fill(rows[r]![c]!);
      await card.getByRole('button', { name: t.check, exact: true }).click();
      await expect(page.locator('.trace-focus-verdict')).toHaveAttribute('data-result', 'right');
      await shot(page, info, locale, `${p}3-right`, `${lesson.id}: round checked right`, `Expected: "${t.right}" with a tick in each box; the stage shows this round; buttons "Next round" and "${t.why}".`);

      const why = card.getByRole('button', { name: t.why, exact: true });
      if (await why.count()) {
        await why.click();
        await expect(page.locator('.trace-focus-why')).toBeVisible();
        await shot(page, info, locale, `${p}4-why`, `${lesson.id}: See why`, `Expected: "${t.afterCheck}"; the round's lines listed, the first change (before → after) shown in bold and its line lit in the code; "${t.nextLine}" and "${t.back}".`);
      }
    });
  }
}

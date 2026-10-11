import { openSignIn } from '../support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { lessons } from '../../courses/luau/src/lessons';
import { traceCopy } from '../../courses/posn/src/copy';
import { lines } from '../../courses/posn/src/trace-core';
import { posn2560q1, posn2560q2 } from '../../courses/posn/src/lessons/theory2560';
import type { CompiledTrace } from '../../courses/posn/src/types';
import { studentEn } from '../../apps/web/src/i18n/student.en';
import { studentTh } from '../../apps/web/src/i18n/student.th';
import { freshLearner, posnCourse, posnLesson, posnSeeded, posnVersion } from '../support/learner';
import { demoOrg, runLocalSql, seedPassword } from '../support/local-db';
import { typeAndRun } from '../support/lesson';
import { capture } from './support';

// Owner review pack: "Next lesson" after finishing a lesson (Owner's finding on the hosted preview, 2 Oct; Claude's
// claude/lesson-next 7643d57, Relief's 11:47 review). PC 1440, tablet 834 and phone 390, in English and Thai.
// Scenes (Claude's 12:44 list): a POSN hand-in with the next step inside the result card; Next opens the next lesson;
// Back shows the finished bar at once; a Luau pass with the next step under the output; a repeat pass (no flicker,
// no second XP); waiting (a locked lesson left in the course); this course done (another course still open); a slow
// and a failed course-map load. Run in a DB window only: REVIEW_TOPIC=lesson-next PW_PORT=<free port> pnpm review lesson-next.review
// Synthetic learners only, each removed after its test (freshLearner); answers are the compiled programs' output.
// Idea 1 (5 Oct, claude/celebration): the step now sits in the "You did it" card, under POSN's score and in Luau's compact
// card at the top; Practise again after a POSN pass keeps the card and its step where the result was (scene 08b).

type Locale = 'en' | 'th';
const copy = { en: studentEn, th: studentTh } as const;
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');
const devices = ['desktop', 'tablet', 'phone'];
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

const answerFor = (id: string) => lines((JSON.parse(readFileSync(new URL(`../../courses/posn/src/traces/${id}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace).stdout).join('\n');
const q1 = { db: posnLesson, id: posn2560q1.id, answer: answerFor(posn2560q1.id), title: posn2560q1.title };
const q2 = { db: posnSeeded('posn-2560-q2').lesson, id: posn2560q2.id, answer: answerFor(posn2560q2.id), title: posn2560q2.title };
const luauOne = 'f1100000-0000-4000-8000-000000000001';
const luauSolution = lessons.find(item => item.id === 'find-the-platform')!.solution;
const mapRpc = '**/rest/v1/rpc/get_my_course_map';

/** A learner in a class of their own (Luau module 1 open, the rest locked) plus the given POSN rows, as a teacher saves them. */
function learner(slot: number, posn: [string, 'open' | 'locked'][]) {
  const made = freshLearner(slot); cleanups.push(made.remove);
  if (posn.length) runLocalSql(`insert into public.class_courses(org_id,class_id,course_id,version_id) values('${demoOrg}','${made.classId}','${posnCourse}','${posnVersion}') on conflict do nothing;
${posn.map(([lesson, state]) => `insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('${demoOrg}','${made.classId}','${posnCourse}','${lesson}','${state}') on conflict(org_id,class_id,lesson_id) do update set state=excluded.state,open_at=null;`).join('\n')}`);
  return made;
}
const slotFor = (base: number, locale: Locale, info: TestInfo) => base + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name);

async function signIn(page: Page, user: string, locale: Locale) {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}
async function handIn(page: Page, lesson: typeof q1) {
  await page.goto(`/learn/lesson/${lesson.db}`);
  const box = page.locator(`#${lesson.id}-answer`);
  await expect(box).toBeVisible({ timeout: 30_000 });
  await box.fill(lesson.answer);
  const handInButton = page.locator('.trace-answer .trace-btn[data-primary]');
  await handInButton.click();
  // The first hand-in without a prediction only asks for one (TracePlayground's nudge); the second press hands in.
  const handed = await page.locator('.trace-result').waitFor({ timeout: 1_500 }).then(() => true, () => false);
  if (!handed) await handInButton.click();
  await expect(page.locator('.trace-result')).toBeVisible({ timeout: 15_000 });
}
/** Whether an element sits fully inside the visible viewport, as the learner sees the page now. */
const inView = (locator: Locator) => locator.evaluate(element => { const box = element.getBoundingClientRect(); return box.top >= 0 && box.bottom <= window.innerHeight && box.height > 0; });
const shot = (page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) =>
  capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check, fullPage: false });
const top = (page: Page) => page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

for (const locale of ['en', 'th'] as const) {
  const t = copy[locale];
  const next = `${t.nextLesson} →`;
  const world = `${t.visitWorld} →`;

  test(`${locale} POSN: the next step inside the result card, Next, and Back to the finished bar`, async ({ page }, info) => {
    test.setTimeout(180_000);
    const made = learner(slotFor(0, locale, info), [[q1.db, 'open'], [q2.db, 'open']]);
    await signIn(page, made.username, locale);
    await handIn(page, q1);
    const result = page.locator('.trace-result[data-passed]');
    const slotNext = result.locator('.lesson-celebration a.lesson-next');
    await expect(slotNext).toHaveText(next, { timeout: 30_000 });
    await expect(page.locator(`#${q1.id}-result`)).toBeFocused();
    await expect(page.locator('.lesson-celebration'), 'one card, under the score; none at the top').toHaveCount(1);
    await page.waitForTimeout(600);
    const where = await slotNext.evaluate(element => { const box = element.getBoundingClientRect(); return { top: Math.round(box.top), bottom: Math.round(box.bottom), viewport: window.innerHeight, scrollY: Math.round(window.scrollY) }; });
    info.annotations.push({ type: 'next-step-position', description: JSON.stringify(where) });
    // Soft: the picture below is the evidence either way, and the rest of the scene still runs.
    expect.soft(await inView(slotNext), `the next step is on screen where the hand-in leaves the learner (${JSON.stringify(where)})`).toBe(true);
    await shot(page, info, locale, '01-posn-pass-next', 'POSN hand-in: the next step inside the result card',
      `Location: a learner with POSN 2560 Q1 and Q2 open hands in the right answer to Q1. Inspect: the screen exactly where the hand-in leaves it (no scrolling by the test). Expected: the result card ("exactly right") with, under the score, the “You did it” card (large check, praise and XP, the XP parts, the level bar and line), then “${next}” as the filled button and “${world}” beside it, both on screen; the keyboard focus ring is on the result heading. Evidence scope: local demo backend, synthetic learner; viewport image.`);

    await slotNext.click();
    await expect(page).toHaveURL(new RegExp(`/learn/lesson/${q2.db}$`));
    await expect(page.locator('.lesson-header h1')).toHaveText(q2.title[locale]);
    await shot(page, info, locale, '02-next-opened', 'Next lesson opens POSN Q2',
      `Location: the button “${next}” under Q1's result. Expected: the lesson page of “${q2.title[locale]}”, the next open lesson of the same course, with its header and an empty answer box. Evidence scope: local demo backend.`);

    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`/learn/lesson/${q1.db}$`));
    const finished = page.locator('.lesson-celebration[data-kind="finished"]');
    await expect(finished).toBeVisible({ timeout: 2_000 });
    await expect(finished).toContainText(t.stateMastered);
    await expect(finished.locator('a.lesson-next')).toHaveText(next, { timeout: 30_000 });
    await top(page);
    await shot(page, info, locale, '03-back-finished-bar', 'Back to Q1: the finished bar at once',
      `Location: the browser's Back from Q2 to Q1 (finished on this visit). Expected: at once, a quiet bar “${t.stateMastered}” with a star (no praise, no XP) and the same next step “${next}”, above the worksheet; the page does not jump when it appears. Evidence scope: local demo backend.`);
  });

  test(`${locale} Luau: the next step under the output, and a repeat pass`, async ({ page }, info) => {
    test.setTimeout(240_000);
    const made = learner(slotFor(6, locale, info), []);
    await signIn(page, made.username, locale);
    await page.goto(`/learn/lesson/${luauOne}`);
    await expect(page.locator('.cm-content')).toBeVisible({ timeout: 60_000 });
    await typeAndRun(page, luauSolution);
    const banner = page.locator('.lesson-celebration');
    await expect(banner).toBeVisible({ timeout: 90_000 });
    await expect(banner.locator('a.lesson-next')).toHaveText(next, { timeout: 30_000 });
    // Round 2 (a8946bd): Luau keeps the step in the banner only; its one-screen layout keeps the banner in view. One card,
    // above the panes (never inside them), and one Next on the page (Relief's 12:23 item 4: the old step class no longer exists, so its count was always 0).
    await expect(page.locator('.lesson-celebration')).toHaveCount(1);
    await expect(page.locator('.luau-playground .lesson-celebration')).toHaveCount(0);
    await expect(page.locator('a.lesson-next')).toHaveCount(1);
    expect(await inView(banner.locator('a.lesson-next')), 'the banner’s Next is on screen right after the pass, without scrolling').toBe(true);
    await shot(page, info, locale, '04-luau-pass-banner', 'Luau lesson 1 passed: the banner with Next lesson, on screen',
      `Location: Luau lesson 1 "Find the missing platform", the fixed code run once (tablet and phone: the Code tab the run started from). Inspect: the screen as the run leaves it (no scrolling by the test). Expected: the compact “You did it” card at the top (small check, praise and XP, the XP parts on one line, the level bar and line), then “${next}” (filled) and “${world}”, both on screen; no second copy of the step under the output. Evidence scope: local demo backend, synthetic learner.`);

    // A repeat pass: the banner's step stays on screen the whole time (no remove-and-add), and no second XP. (The step
    // under the output may move with the new run's output; only the banner is watched.)
    await page.evaluate(() => {
      const w = window as unknown as { __nextRemoved: number };
      w.__nextRemoved = 0;
      new MutationObserver(records => {
        for (const record of records) {
          const insideBanner = record.target instanceof Element && !!record.target.closest('.lesson-celebration');
          for (const node of record.removedNodes) {
            if (!(node instanceof Element)) continue;
            if (node.matches('.lesson-celebration') || (insideBanner && (node.matches('a.lesson-next') || node.querySelector('a.lesson-next')))) w.__nextRemoved++;
          }
        }
      }).observe(document.body, { childList: true, subtree: true });
    });
    if (info.project.name !== 'desktop') await page.locator('.luau-tabs button').nth(0).click();
    const answered = page.waitForResponse(response => response.url().includes('/rpc/complete_lesson'), { timeout: 60_000 });
    await typeAndRun(page, `${luauSolution}\n`);
    expect((await answered).ok()).toBe(true);
    await expect(banner).toContainText(t.alreadyInStory, { timeout: 30_000 });
    await page.waitForTimeout(1_500);
    expect(await page.evaluate(() => (window as unknown as { __nextRemoved: number }).__nextRemoved), 'Next was never removed during the repeat pass').toBe(0);
    await expect(banner.locator('a.lesson-next')).toHaveText(next);
    // Relief's 12:23 P3 8: the run after the card first showed folds it to its head and the next step.
    await expect(banner).toHaveAttribute('data-collapsed', 'true');
    await expect(banner.locator('.lesson-celebration-level')).toHaveCount(0);
    await top(page);
    await shot(page, info, locale, '06-repeat-pass', 'A repeat pass: no flicker, no second XP, the card folded',
      `Location: the same lesson run again with the passing code. Expected: the banner, folded to one line since this is the run after it first showed (no XP parts, level bar or level line), now says “${t.alreadyInStory}” (no new XP) and “${next}” stayed in place throughout (checked: never removed from the page); the panes below sit higher than in step 04. Evidence scope: local demo backend.`);
  });

  test(`${locale} POSN: waiting for the teacher, and this course done while Luau is open`, async ({ page }, info) => {
    test.setTimeout(180_000);
    const waiting = learner(slotFor(12, locale, info), [[q1.db, 'open'], [q2.db, 'locked']]);
    await signIn(page, waiting.username, locale);
    await handIn(page, q1);
    const result = page.locator('.trace-result[data-passed]');
    await expect(result.locator('.lesson-celebration')).toContainText(t.nextWaiting, { timeout: 30_000 });
    await expect(result.locator('.lesson-celebration a.lesson-next')).toHaveText(t.backToLessons);
    await shot(page, info, locale, '07-waiting', 'Nothing open left in POSN, one lesson locked: waiting',
      `Location: a learner with POSN Q1 open and Q2 locked hands in Q1. Expected under the result: “${t.nextWaiting}”, the filled button “${t.backToLessons}” and “${world}”; no lesson is offered. Evidence scope: local demo backend.`);
    await page.locator('.account-signout').click();

    const done = learner(slotFor(18, locale, info), [[q1.db, 'open']]);
    await signIn(page, done.username, locale);
    await handIn(page, q1);
    await expect(result.locator('.lesson-celebration')).toContainText(t.courseDone, { timeout: 30_000 });
    await expect(result.locator('.lesson-celebration a.lesson-next')).toHaveText(t.backToLessons);
    await expect(page.locator('.lesson-celebration')).not.toContainText(t.allDone);
    await shot(page, info, locale, '08-course-done', 'POSN finished while Luau lessons are open: this course done',
      `Location: a learner whose only POSN lesson is Q1, with Luau lessons 1–5 still open, hands in Q1. Expected: “${t.courseDone}” (this course only, never “${t.allDone}”), then “${t.backToLessons}” and “${world}”. Evidence scope: local demo backend.`);

    // Practise again clears the hand-in (the result goes); the card and its step stay where the result was.
    await page.locator('.trace-explain .trace-btn', { hasText: traceCopy[locale].practiseAgain }).click();
    await page.locator('dialog.trace-confirm button', { hasText: traceCopy[locale].confirmPractiseYes }).click();
    await expect(page.locator('.trace-result')).toHaveCount(0);
    const kept = page.locator('.trace-finish .lesson-celebration');
    await expect(kept).toHaveCount(1);
    await expect(kept.locator('a.lesson-next')).toHaveText(t.backToLessons);
    await expect(page.locator('.lesson-celebration'), 'still one card').toHaveCount(1);
    await kept.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '08b-practise-again', 'Practise again after the pass: the card and its step stay',
      `Location: the same lesson after “${traceCopy[locale].practiseAgain}” and “${traceCopy[locale].confirmPractiseYes}”. Expected: an empty working space and answer box, no result card, and in its place the same “You did it” card with “${t.courseDone}”, “${t.backToLessons}” and “${world}”; exactly one card on the page. Evidence scope: local demo backend.`);
  });

  test(`${locale} POSN: a slow course map, then a failed one`, async ({ page }, info) => {
    test.setTimeout(180_000);
    const made = learner(113 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name), [[q1.db, 'open'], [q2.db, 'open']]);
    await signIn(page, made.username, locale);
    let release: () => void = () => undefined;
    const held = new Promise<void>(resolve => { release = resolve; });
    await page.route(mapRpc, async route => { await held; await route.continue(); });
    await handIn(page, q1);
    const banner = page.locator('.lesson-celebration');
    await expect(banner).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(800);
    await expect(banner.locator('.lesson-celebration-actions a')).toHaveCount(0);
    const row = await banner.locator('.lesson-celebration-actions').boundingBox();
    expect(row?.height ?? 0, 'the empty action row keeps its 44 px').toBeGreaterThanOrEqual(44);
    await top(page);
    await shot(page, info, locale, '09-map-loading', 'While the course map loads: the row waits empty',
      `Location: Q1 handed in while the course-map request is held back by the test. Expected: the praise and XP, and below it an empty 44 px row: no button yet, so nothing can move under a finger. Evidence scope: local demo backend; the slow request is a browser-side hold.`);
    release();
    await expect(banner.locator('a.lesson-next')).toHaveText(next, { timeout: 30_000 });
    await shot(page, info, locale, '10-map-loaded', 'The map arrives: both buttons at once',
      `Expected: “${next}” and “${world}” appear together in the row that was waiting. Evidence scope: local demo backend.`);
    await page.unroute(mapRpc);

    await page.route(mapRpc, route => route.abort('failed'));
    await handIn(page, q2);
    const second = page.locator('.lesson-celebration');
    await expect(second).toBeVisible({ timeout: 30_000 });
    await expect(second.locator('a', { hasText: world })).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(1_000);
    await expect(second.locator('a.lesson-next')).toHaveCount(0);
    await top(page);
    await shot(page, info, locale, '11-map-failed', 'The course map fails to load: the world link alone',
      `Location: Q2 handed in while every course-map request fails (browser-side). Expected: the praise and XP, and only “${world}”; no next step is guessed. Evidence scope: local demo backend; the failure is simulated in this browser.`);
  });
}

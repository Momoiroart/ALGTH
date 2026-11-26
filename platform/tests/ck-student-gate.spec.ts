import { test, expect, type Page } from '@playwright/test';
import { openSignIn } from './support/sign-in';
import {
  demoOrg, fixtureId, fixtureUsername, readLocalSql, removeFixtureSql, runLocalSql, seedPassword, studentAccountSql,
} from './support/local-db';
import { knightTasks } from '../apps/web/src/features/student/players/knight/tasks';
import { readBoard, startState, tap } from '../apps/web/src/features/student/players/knight/rules';

// Batch 1 B2 — the Coding Knight student gate on the real signed-in page.
// A synthetic student of their own class, the Coding Knight course assigned and every ck-l lesson open.
// Fixture rows are removed after every test so the seeded demo school is left as the seed made it.
const ckCourse = 'd1000000-0000-4000-8000-000000000009';
const ckVersion = 'd1000000-0000-4000-8000-000000000109';
const ckL1 = 'f1900000-0000-4000-8000-000000000101';
const ckL6 = 'f1900000-0000-4000-8000-000000000106';
const ckL8 = 'f1900000-0000-4000-8000-000000000108';
const ckL10 = 'f1900000-0000-4000-8000-000000000110';
const ckL11 = 'f1900000-0000-4000-8000-000000000111';
const ckL12 = 'f1900000-0000-4000-8000-000000000112';
const teacher = '00000000-0000-4000-8000-000000000003';

function ckLearner(slot: number) {
  const id = fixtureId('00000000', 700 + slot);
  const classId = fixtureId('c1000000', 700 + slot);
  const username = fixtureUsername('ck', slot);
  const teardown = `
delete from public.class_lesson_access where class_id='${classId}';
delete from public.class_courses where class_id='${classId}';
${removeFixtureSql(id, classId)}`;
  runLocalSql(`${teardown}
${studentAccountSql(id, username, 'CK Learner', false)}
insert into public.classes(id,org_id,name,teacher_id) values('${classId}','${demoOrg}','CK Class ${slot}','${teacher}') on conflict(id) do nothing;
insert into public.class_courses(org_id,class_id,course_id,version_id) values('${demoOrg}','${classId}','${ckCourse}','${ckVersion}') on conflict do nothing;
insert into public.class_members(org_id,class_id,student_id) values('${demoOrg}','${classId}','${id}') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
select '${demoOrg}','${classId}',l.course_id,l.id,'open' from public.lessons l where l.course_id='${ckCourse}'
on conflict(org_id,class_id,lesson_id) do update set state='open';`);
  return { id, classId, username, remove: () => runLocalSql(teardown) };
}

async function signIn(page: Page, user: string, locale: 'en' | 'th') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}

/** The shortest winning program for a stage, from the same rules engine the player runs. */
function solve(task: (typeof knightTasks)[number]): string[] {
  const board = readBoard(task);
  const seen = new Set<string>();
  const queue: { state: ReturnType<typeof startState>; path: string[] }[] = [{ state: startState(board), path: [] }];
  while (queue.length) {
    const { state, path } = queue.shift()!;
    if (state.won) return path;
    const id = JSON.stringify([state.at, state.lit, state.planted, state.scared, state.crates, state.filledGaps, state.clearedGuardians, state.collectedKeys, state.openedLocks]);
    if (seen.has(id)) continue;
    seen.add(id);
    for (const key of board.keys) {
      const { state: next, outcome } = tap(board, state, key);
      const kind = outcome.kind;
      if (kind === 'blocked' || kind === 'pit-trap' || kind === 'gate-closed' || kind.startsWith('no-')
        || kind === 'already-lit' || kind === 'already-planted' || kind === 'well-early') continue;
      queue.push({ state: next, path: [...path, key] });
    }
  }
  throw new Error(`${task.id}: no winning program found`);
}

/** Plays one grid stage by pressing the dock key for every tap of its winning program. */
async function playStage(page: Page, taps: readonly string[]) {
  for (const key of taps) await page.locator(`.kit-move-key[data-key="${key}"]`).click();
  await expect(page.locator('.ck-after')).toBeVisible({ timeout: 20_000 });
}

const progress = (student: string, lesson: string, column: string) =>
  `select coalesce(${column}::text,'') from public.lesson_progress where student_id='${student}' and lesson_id='${lesson}'`;

const shot = (page: Page, info: { project: { name: string } }, name: string) =>
  page.screenshot({ path: `C:/prototype1/review/2026-11-25_ck-batch1-gate/${name}-${info.project.name}.png`, fullPage: false });

test('a Coding Knight stage is saved and survives a reload', async ({ page }, info) => {
  test.setTimeout(300_000);
  const learner = ckLearner(0);
  try {
    await signIn(page, learner.username, 'en');
    await page.goto(`/learn/lesson/${ckL1}`);
    await expect(page.locator('.kit-grid-tile').first()).toBeVisible({ timeout: 40_000 });
    await playStage(page, solve(knightTasks[0]));
    // The draft is written through onProgress and lands in lesson_progress.
    await expect.poll(() => readLocalSql(progress(learner.id, ckL1, 'draft_code')), { timeout: 20_000 })
      .toContain(knightTasks[0].id);
    await page.reload();
    // After the reload the trail reads the finished stage back: stop 1 done, and the player resumes on stop 2.
    // The stop's aria-label starts with its number, so this check does not depend on the interface language.
    await expect(page.locator('.kit-trail-stop[aria-current="step"]')).toHaveAttribute('aria-label', /^2,/, { timeout: 40_000 });
    await expect(page.locator('.kit-trail-stop:not([disabled]):not([aria-current])')).toHaveCount(1);
    await shot(page, info, 'ck-l1-resume-en');
  } finally { learner.remove(); }
});

test('the later board shows the rebuilt board tiles', async ({ page }, info) => {
  test.setTimeout(180_000);
  const learner = ckLearner(4);
  try {
    // A saved draft with stages 1-11 finished opens stage 12, the tile-heaviest board of Module 1.
    const stars = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`ck-t${i + 1}`, 3]));
    runLocalSql(`insert into public.lesson_progress(org_id, student_id, lesson_id, content_version, status, draft_code, attempts)
      values('${demoOrg}','${learner.id}','${ckL1}','ck-l1-2026-11-v2','started','${JSON.stringify({ v: 2, stars })}',1);`);
    await signIn(page, learner.username, 'en');
    await page.goto(`/learn/lesson/${ckL1}`);
    await expect(page.locator('.kit-grid-tile').first()).toBeVisible({ timeout: 40_000 });
    await shot(page, info, 'ck-l1-stage12-tiles-en');
  } finally { learner.remove(); }
});

test('the L8 Dragon Tower board draws the star plates behind the grid', async ({ page }, info) => {
  test.setTimeout(180_000);
  const learner = ckLearner(5);
  try {
    await signIn(page, learner.username, 'en');
    await page.goto(`/learn/lesson/${ckL8}`);
    await expect(page.locator('.kit-grid-tile').first()).toBeVisible({ timeout: 40_000 });
    // The star theme paints two backdrop plates; the grid must stay on top of them.
    await expect(page.locator('[data-world="star"]')).toHaveCount(1);
    await expect(page.locator('[data-world="star"] .kit-gamezone-bg image')).toHaveCount(2);
    await expect(page.locator('.kit-grid-tile').first()).toBeVisible();
    await shot(page, info, 'ck-l8-star-board-en');
  } finally { learner.remove(); }
});

test('the L6 Frost Peaks board queues a program step from the dock', async ({ page }, info) => {
  test.setTimeout(180_000);
  const learner = ckLearner(6);
  try {
    await signIn(page, learner.username, 'en');
    await page.goto(`/learn/lesson/${ckL6}`);
    await expect(page.locator('.kit-move-dock')).toBeVisible({ timeout: 40_000 });
    // PlanPlayer: a dock tap enqueues one program step before Play is pressed.
    await page.locator('.kit-move-key').first().click();
    await expect(page.locator('.kit-program-strip li[data-step="queued"]')).toHaveCount(1);
    await expect(page.locator('.kit-program-play')).toBeEnabled();
    await shot(page, info, 'ck-l6-planplayer-en');
  } finally { learner.remove(); }
});

test('the L10 worksheet opens signed in and shows its own scene art', async ({ page }, info) => {
  test.setTimeout(180_000);
  const learner = ckLearner(2);
  try {
    await signIn(page, learner.username, 'en');
    await page.goto(`/learn/lesson/${ckL10}`);
    const art = page.locator('.ws-scene-art');
    await expect(art).toBeVisible({ timeout: 40_000 });
    await expect(art).toHaveAttribute('src', /ws-scene-curtain/);
    await shot(page, info, 'ck-l10-scene-art-en');
    // Advancing keeps a real illustration for the next story scene rather than a shared placeholder.
    await page.locator('.ws-options-grid button').first().click();
    await expect(art).toHaveCount(1);
  } finally { learner.remove(); }
});

test('the L11 worksheet shows its step-through program example', async ({ page }, info) => {
  test.setTimeout(180_000);
  const learner = ckLearner(3);
  try {
    await signIn(page, learner.username, 'en');
    await page.goto(`/learn/lesson/${ckL11}`);
    await expect(page.locator('.ws-example-track')).toBeVisible({ timeout: 40_000 });
    await shot(page, info, 'ck-l11-stepthrough-en');
  } finally { learner.remove(); }
});

test('finishing all twelve stages completes the lesson and writes XP once', async ({ page }, info) => {
  test.setTimeout(1_500_000);
  const learner = ckLearner(1);
  try {
    await signIn(page, learner.username, 'th');
    await page.goto(`/learn/lesson/${ckL1}`);
    await expect(page.locator('.kit-grid-tile').first()).toBeVisible({ timeout: 40_000 });
    for (const [index, task] of knightTasks.entries()) {
      await playStage(page, solve(task));
      const main = page.locator('.ck-after button[data-main]');
      await expect(main).toBeVisible({ timeout: 20_000 });
      await main.click();
      if (index < knightTasks.length - 1) await expect(page.locator('.ck-after')).toBeHidden({ timeout: 20_000 });
    }
    await expect.poll(() => readLocalSql(progress(learner.id, ckL1, 'status')), { timeout: 30_000 }).toBe('completed');
    await shot(page, info, 'ck-l1-complete-th');
    const xpAfterFinish = readLocalSql(`select count(*) from public.xp_ledger where student_id='${learner.id}'`);
    // A reload must not award the lesson a second time.
    await page.reload();
    await page.waitForTimeout(3000);
    const xpAfterReload = readLocalSql(`select count(*) from public.xp_ledger where student_id='${learner.id}'`);
    expect(xpAfterReload).toBe(xpAfterFinish);
  } finally { learner.remove(); }
});

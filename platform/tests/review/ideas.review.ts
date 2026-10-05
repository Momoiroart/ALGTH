import { readFileSync } from 'node:fs';
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { lessons as luauLessons } from '../../courses/luau/src/lessons';
import { playgroundCopy } from '../../courses/luau/src/copy';
import { replayNote } from '../../courses/luau/src/lib/replay';
import { WORLD_UPGRADES } from '../../courses/luau/src/lib/world';
import { practicePapers, practiceQuestions, trapCardSlugs } from '../../courses/posn/src/catalog';
import { traceCopy } from '../../courses/posn/src/copy';
import { fill, lines } from '../../courses/posn/src/trace-core';
import { posn2560q1, posn2560q2 } from '../../courses/posn/src/lessons/theory2560';
import { posn2563q3 } from '../../courses/posn/src/lessons/theory2563';
import { posn2566mq5 } from '../../courses/posn/src/lessons/theory2566m';
import type { CompiledTrace, TraceLesson } from '../../courses/posn/src/types';
import { studentEn } from '../../apps/web/src/i18n/student.en';
import { studentTh } from '../../apps/web/src/i18n/student.th';
import { freshLearner, posnCourse, posnLesson, posnSeeded, posnVersion } from '../support/learner';
import { demoOrg, readLocalSql, runLocalSql, seedPassword } from '../support/local-db';
import { typeAndRun } from '../support/lesson';
import { capture } from './support';

// Owner review pack: Claude's lesson ideas 1-7 and the fixes after Relief's 12:23 review (head 33e1f32b, composed on
// relief/ideas). PC 1440, tablet 834 and phone 390, in English and Thai.
// Scenes: (1) the "You did it" card with its XP parts and level bar; "See my world" only when the award crosses a
// WORLD_UPGRADES threshold (40→110, 150→230, 340→420) and not for a level alone (550→630); (2) My World's places after
// 100, 200 and 400 XP; (3) POSN "Draw it" in Computer's turn for 2566m Q5 (fits) and 2563 Q3 (only the Screen scrolls
// sideways), plus a 320 px phone check; (4) Luau "watch it build" with Skip, the ticks waiting for the replay; (5) the
// POSN practice scorecard (full, then half after "Show one answer"); (6) the trap card after a pass and the Trap deck;
// (7) Luau "Try a change" Done only after an edit on this visit. Fixes: "Show one answer" after a pass with 0, 1 and 2
// hints (POSN and Luau) keeps the course map's star; POSN Practise again keeps a card that is no live region; the
// compact Luau card folds at the next run.
// Run in a DB window only: REVIEW_TOPIC=ideas PW_PORT=<free port> pnpm review ideas.review
// Synthetic learners only (freshLearner slots 212-235 and 362-373), each removed after its test; their XP is seeded in
// xp_ledger as the database owner (runLocalSql), as fun/polish/showcase do. POSN answers are the compiled programs' output
// (traces/*.trace.json); Luau code is the lesson's own solution (the replay scene adds fading steps before its last line,
// the adapt scene changes only its last value).

type Locale = 'en' | 'th';
const copy = { en: studentEn, th: studentTh } as const;
const lang = (locale: Locale) => (locale === 'en' ? 'English' : 'ไทย');
const devices = ['desktop', 'tablet', 'phone'];
const SCOPE = 'Evidence scope: local demo backend, synthetic learner.';
const cleanups: (() => void)[] = [];
test.afterEach(() => { while (cleanups.length) cleanups.pop()!(); });

// Slots: six per test kind (en/th x desktop/tablet/phone). 212-235 and 362-373 are used by no other spec (git grep
// "freshLearner(" -- platform/tests, 5 Oct).
const slotBase = { cardA: 212, cardB: 218, draw: 224, posn: 230, luauBuild: 362, luauAdapt: 368 } as const;
const slotFor = (kind: keyof typeof slotBase, locale: Locale, info: TestInfo) => slotBase[kind] + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name);

const traceOf = (lesson: TraceLesson) => JSON.parse(readFileSync(new URL(`../../courses/posn/src/traces/${lesson.id}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace;
/** What the learner writes: the compiled program's printed lines, with the lesson's own spacing rule. */
const answerFor = (lesson: TraceLesson) => lines(traceOf(lesson).stdout, lesson.spacing).join('\n');
type Posn = { db: string; id: string; lesson: TraceLesson; answer: string };
const posn = (lesson: TraceLesson, db = posnSeeded(lesson.id).lesson): Posn => ({ db, id: lesson.id, lesson, answer: answerFor(lesson) });
const q1 = posn(posn2560q1, posnLesson);
const q2 = posn(posn2560q2);
const q5m = posn(posn2566mq5);
const q3s = posn(posn2563q3);

const luauCourse = 'd1000000-0000-4000-8000-000000000001';
const luauOne = 'f1100000-0000-4000-8000-000000000001';
const luauLesson = luauLessons.find(item => item.id === 'find-the-platform')!;
const luauSolution = luauLesson.solution;

/** A learner in a class of their own (Luau module 1 open, the rest locked) plus the given POSN rows, as a teacher saves them. */
function learner(slot: number, posnRows: [string, 'open' | 'locked'][]) {
  const made = freshLearner(slot); cleanups.push(made.remove);
  if (posnRows.length) runLocalSql(`insert into public.class_courses(org_id,class_id,course_id,version_id) values('${demoOrg}','${made.classId}','${posnCourse}','${posnVersion}') on conflict do nothing;
${posnRows.map(([lesson, state]) => `insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('${demoOrg}','${made.classId}','${posnCourse}','${lesson}','${state}') on conflict(org_id,class_id,lesson_id) do update set state=excluded.state,open_at=null;`).join('\n')}`);
  return made;
}
const xpOf = (studentId: string) => Number(readLocalSql(`select coalesce(sum(amount),0) from public.xp_ledger where student_id='${studentId}';`));
/**
 * Tops the learner's XP up to `target` with xp_ledger rows (each 0-80, one per lesson: the table's own check and unique
 * key) on Luau lessons the learner has no row for yet. These lessons are not finished on the map (no progress row), so
 * only the XP total changes; removeFixtureSql deletes the rows with the learner.
 */
function seedXp(studentId: string, target: number) {
  let rest = target - xpOf(studentId);
  if (rest < 0) throw new Error(`the learner already has more than ${target} XP`);
  const amounts: number[] = [];
  while (rest > 0) { const amount = Math.min(80, rest); amounts.push(amount); rest -= amount; }
  if (amounts.length) runLocalSql(`insert into public.xp_ledger(org_id,student_id,lesson_id,amount)
select '${demoOrg}','${studentId}',l.id,v.amount from (select id,row_number() over(order by id) as n from public.lessons where course_id='${luauCourse}' and id not in (select lesson_id from public.xp_ledger where student_id='${studentId}')) l
join (values ${amounts.map((amount, i) => `(${i + 1},${amount})`).join(',')}) v(n,amount) on v.n=l.n;`);
  expect(xpOf(studentId), `seeded XP total`).toBe(target);
}

async function signIn(page: Page, user: string, locale: Locale) {
  await page.goto('/login');
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}
async function openPosn(page: Page, lesson: Posn) {
  await page.goto(`/learn/lesson/${lesson.db}`);
  await expect(page.locator(`#${lesson.id}-answer`)).toBeVisible({ timeout: 30_000 });
}
/**
 * Hands in the compiled answer on the open POSN lesson. predict: "Yes, first try" first (a right prediction, +10 XP);
 * without it the first press only asks for a prediction (the nudge) and the second hands in.
 */
async function handIn(page: Page, lesson: Posn, predict: boolean) {
  if (predict) {
    const choice = page.locator('.trace-predict button[data-choice="pass"]');
    await choice.click();
    await expect(choice).toHaveAttribute('aria-pressed', 'true');
  }
  await page.locator(`#${lesson.id}-answer`).fill(lesson.answer);
  const button = page.locator('.trace-answer .trace-btn[data-primary]');
  const completed = page.waitForResponse(response => response.url().includes('/rpc/complete_lesson'), { timeout: 60_000 });
  await button.click();
  if (!predict) { await expect(page.locator(`#${lesson.id}-nudge`)).toBeVisible(); await button.click(); }
  expect((await completed).ok(), `complete_lesson for ${lesson.id}`).toBe(true);
  await expect(page.locator('.trace-result[data-passed]')).toBeVisible({ timeout: 15_000 });
}
const shot = (page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string) =>
  capture(page, info, { id: `${id}-${locale}`, title: `${title} (${lang(locale)})`, check: `${check} ${SCOPE}`, fullPage: false });
const top = (page: Page) => page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
const escapeRe = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---------------------------------------------------------------------------------------------------------------------
// Idea 1 and 2: the "You did it" card and My World. complete_lesson's rules (20260926020000_learning.sql): 50 for the
// lesson, +20 with no hint and no shown answer, +10 for a right locked prediction; a level every 200 XP.
const XP_PER_LEVEL = 200;
function award(from: number, xp: 70 | 80) {
  const to = from + xp; const level = Math.floor(to / XP_PER_LEVEL) + 1;
  const place = [...WORLD_UPGRADES].reverse().find(item => from < item.xp && to >= item.xp) ?? null;
  return { from, xp, to, level, toNext: XP_PER_LEVEL - (to % XP_PER_LEVEL), levelUp: level > Math.floor(from / XP_PER_LEVEL) + 1, place };
}
type Award = ReturnType<typeof award>;

/** The card under the passed result, checked against the award's own numbers; returns the card. */
async function expectCard(page: Page, locale: Locale, a: Award) {
  const t = copy[locale];
  const card = page.locator('.trace-result[data-passed] .lesson-celebration');
  await expect(card).toHaveCount(1);
  await expect(card.locator('a.lesson-next')).toBeVisible({ timeout: 30_000 }); // the next step: the course map has loaded
  await expect(card.locator('.lesson-celebration-head')).toContainText(`+${a.xp} XP`);
  const parts = card.locator('.lesson-celebration-xp li');
  await expect(parts).toHaveCount(a.xp === 80 ? 3 : 2);
  await expect(parts.nth(0)).toContainText(t.xpLesson); await expect(parts.nth(0)).toContainText('+50 XP');
  await expect(parts.nth(1)).toContainText(t.xpNoHints); await expect(parts.nth(1)).toContainText('+20 XP');
  if (a.xp === 80) { await expect(parts.nth(2)).toContainText(t.xpPrediction); await expect(parts.nth(2)).toContainText('+10 XP'); }
  await expect(card.locator('.lesson-celebration-level')).toContainText(t.levelToNext(a.level, a.toNext, a.level + 1));
  const levelUp = card.locator('.lesson-celebration-levelup');
  await expect(levelUp).toHaveCount(a.levelUp || a.place ? 1 : 0);
  if (a.levelUp) await expect(levelUp).toContainText(t.levelUp(a.level));
  if (a.place) await expect(levelUp).toContainText(t.placeOpened(a.place.name));
  // Relief's 12:23 P3 7: "See my world" only when a place opened; otherwise the next step's own "Visit my world".
  await expect(card.locator('.lesson-celebration-levelup a[href="/learn/world"]')).toHaveCount(a.place ? 1 : 0);
  if (a.place) await expect(levelUp.locator('a')).toHaveText(`${t.levelUpWorld} →`);
  await expect(card.locator('.lesson-celebration-actions a[href="/learn/world"]')).toHaveCount(a.place ? 0 : 1);
  // The card under POSN's result is no live region; LessonPage's hidden status says the award once.
  if (a.place) expect.soft(await page.locator('.lesson-sr-only[role=status]').textContent(), 'the hidden status names the new place').toContain(t.placeOpened(a.place.name));
  await card.scrollIntoViewIfNeeded();
  return card;
}
const parts = (t: typeof studentEn | typeof studentTh, xp: 70 | 80) =>
  [`“${t.xpLesson} +50 XP”`, `“${t.xpNoHints} +20 XP”`, ...(xp === 80 ? [`“${t.xpPrediction} +10 XP”`] : [])].join(', ');
function cardExpected(locale: Locale, a: Award) {
  const t = copy[locale];
  const levelLine = [a.levelUp ? `“${t.levelUp(a.level)} ${t.levelUpBody}”` : '', a.place ? `“${t.placeOpened(a.place.name)}”` : ''].filter(Boolean).join(' and ');
  return `the “You did it” card under the score: “+${a.xp} XP” in its head; the XP parts ${parts(t, a.xp)}; the star line “${t.mastered}”; the level bar filling from ${a.from} to ${a.to} XP and “${t.levelToNext(a.level, a.toNext, a.level + 1)}”; `
    + (levelLine ? `the party card with ${levelLine}` : 'no party card')
    + (a.place ? ` and the link “${t.levelUpWorld} →” in it; the next step's row has no second world link.` : `, with NO world link in it; the next step's row keeps “${t.visitWorld} →”.`);
}
/** My World after the award: the XP total and each place's state, from worldPlaces' rules. */
async function expectWorld(page: Page, locale: Locale, xp: number) {
  const t = copy[locale];
  await expect(page).toHaveURL(/\/learn\/world$/);
  const allOpen = WORLD_UPGRADES.every(place => xp >= place.xp);
  await expect(page.locator('.world-xp')).toHaveText(allOpen ? `${t.worldXp(xp)} · ${t.worldAllOpen}` : t.worldXp(xp), { timeout: 30_000 });
  const next = WORLD_UPGRADES.findIndex(place => xp < place.xp);
  const states = WORLD_UPGRADES.map((_, i) => (next === -1 || i < next ? 'unlocked' : i === next ? 'next' : 'later'));
  const places = page.locator('.world-place');
  await expect(places).toHaveCount(WORLD_UPGRADES.length);
  for (const [i, state] of states.entries()) await expect(places.nth(i)).toHaveAttribute('data-state', state);
  if (next !== -1) await expect(places.nth(next)).toContainText(t.placeToGo(WORLD_UPGRADES[next]!.xp - xp));
  await page.locator('.world-places').scrollIntoViewIfNeeded();
  return WORLD_UPGRADES.map((place, i) => `${place.name[locale]}: ${states[i] === 'unlocked' ? `“${t.placeUnlocked}”` : states[i] === 'next' ? `“${t.placeToGo(place.xp - xp)}” with a bar` : `“${t.placeAt(place.xp)}”`}`).join('; ')
    + ` and “${allOpen ? `${t.worldXp(xp)} · ${t.worldAllOpen}` : t.worldXp(xp)}” at the top`;
}

for (const locale of ['en', 'th'] as const) {
  const t = copy[locale];
  const tc = traceCopy[locale];
  const lt = playgroundCopy[locale];

  test(`${locale} idea 1-2: the card opens a place (40→110, 150→230) and My World grows`, async ({ page }, info) => {
    test.setTimeout(300_000);
    const made = learner(slotFor('cardA', locale, info), [[q1.db, 'open'], [q2.db, 'open']]);
    seedXp(made.id, 40);
    await signIn(page, made.username, locale);

    const garden = award(40, 70);
    expect(garden.place?.id).toBe('garden'); expect(garden.levelUp).toBe(false);
    await openPosn(page, q1);
    await handIn(page, q1, false);
    await expectCard(page, locale, garden);
    await shot(page, info, locale, '01-card-garden', '40 → 110 XP: the card opens the garden island',
      `Location: student (seeded with 40 XP) → POSN 2560 Q1 → the compiled output handed in without a prediction (the nudge, then Hand in again) and without hints. Inspect: ${cardExpected(locale, garden)} Expected: no “${t.levelUp(1)}” (still Level 1); the 70 XP are exactly 50 + 20 (no prediction part).`);
    await page.locator('.trace-result[data-passed] .lesson-celebration-levelup a').click();
    const gardenWorld = await expectWorld(page, locale, garden.to);
    await shot(page, info, locale, '02-world-garden', 'My World at 110 XP: the garden island unlocked',
      `Location: “${t.levelUpWorld} →” on the card of step 01. Inspect: the “Places in my world” list and the XP line at the top. Expected: My World with “${t.worldPlaces}”: ${gardenWorld}. Each state is a word with its icon, never colour alone.`);

    seedXp(made.id, 150);
    const pond = award(150, 80);
    expect(pond.place?.id).toBe('pond'); expect(pond.levelUp).toBe(true);
    await openPosn(page, q2);
    await handIn(page, q2, true);
    await expectCard(page, locale, pond);
    await shot(page, info, locale, '03-card-pond', '150 → 230 XP: Level 2 and the blossom pond',
      `Location: the same learner topped up to 150 XP (xp_ledger) → POSN 2560 Q2 → “${tc.pass}” chosen, then the compiled output handed in. Inspect: the “You did it” card under the score. Expected: ${cardExpected(locale, pond)}`);
    await page.locator('.trace-result[data-passed] .lesson-celebration-levelup a').click();
    const pondWorld = await expectWorld(page, locale, pond.to);
    await shot(page, info, locale, '04-world-pond', 'My World at 230 XP: the pond unlocked too',
      `Location: “${t.levelUpWorld} →” on the card of step 03. Inspect: the “Places in my world” list and the XP line at the top. Expected: ${pondWorld}.`);
  });

  test(`${locale} idea 1-2: the tower (340→420), then a level with no place (550→630)`, async ({ page }, info) => {
    test.setTimeout(300_000);
    const made = learner(slotFor('cardB', locale, info), [[q1.db, 'open'], [q2.db, 'open']]);
    seedXp(made.id, 340);
    await signIn(page, made.username, locale);

    const tower = award(340, 80);
    expect(tower.place?.id).toBe('lookout'); expect(tower.levelUp).toBe(true);
    await openPosn(page, q1);
    await handIn(page, q1, true);
    await expectCard(page, locale, tower);
    await shot(page, info, locale, '05-card-tower', '340 → 420 XP: Level 3 and the stargazer tower',
      `Location: student (seeded with 340 XP) → POSN 2560 Q1 → “${tc.pass}”, then the compiled output handed in. Inspect: the “You did it” card under the score. Expected: ${cardExpected(locale, tower)}`);
    await page.locator('.trace-result[data-passed] .lesson-celebration-levelup a').click();
    const towerWorld = await expectWorld(page, locale, tower.to);
    await shot(page, info, locale, '06-world-all-open', 'My World at 420 XP: every place unlocked',
      `Location: “${t.levelUpWorld} →” on the card of step 05. Inspect: the “Places in my world” list and the XP line at the top. Expected: ${towerWorld}.`);

    seedXp(made.id, 550);
    const levelOnly = award(550, 80);
    expect(levelOnly.place).toBeNull(); expect(levelOnly.levelUp).toBe(true);
    await openPosn(page, q2);
    await handIn(page, q2, true);
    const card = await expectCard(page, locale, levelOnly);
    await expect(card.locator('.lesson-celebration-actions a[href="/learn/world"]')).toHaveText(`${t.visitWorld} →`);
    await shot(page, info, locale, '07-card-level-only', '550 → 630 XP: Level 4, no new place, no “See my world”',
      `Location: the same learner topped up to 550 XP → POSN 2560 Q2 → “${tc.pass}”, then the compiled output handed in. Inspect: ${cardExpected(locale, levelOnly)} Expected: the party card says “${t.levelUp(levelOnly.level)} ${t.levelUpBody}” only (Relief's 12:23 P3 7: a level alone opens no place).`);
  });

  // -------------------------------------------------------------------------------------------------------------------
  // Idea 3: "Draw it" in Computer's turn, opened from “Watch the computer trace it” after the pass (gate: all), at the end.
  test(`${locale} idea 3: Draw it on squared paper (2566m Q5 fits, 2563 Q3 scrolls only the Screen)`, async ({ page }, info) => {
    test.setTimeout(300_000);
    const phone = info.project.name === 'phone';
    const made = learner(slotFor('draw', locale, info), [[q5m.db, 'open'], [q3s.db, 'open']]);
    await signIn(page, made.username, locale);

    const measure = () => page.evaluate(() => {
      const dialog = document.querySelector('dialog.trace-replay');
      const size = (element: Element | null | undefined) => (element ? { scroll: element.scrollWidth, client: element.clientWidth } : null);
      return { width: innerWidth, page: { scroll: document.documentElement.scrollWidth, client: innerWidth }, dialog: size(dialog), body: size(dialog?.querySelector('.trace-replay-body')), screen: size(dialog?.querySelector('.trace-screen')) };
    });
    type Sizes = Awaited<ReturnType<typeof measure>>;
    const noSideways = (sizes: Sizes, where: string) => {
      expect.soft(sizes.page.scroll, `${where}: the page does not scroll sideways (${JSON.stringify(sizes)})`).toBeLessThanOrEqual(sizes.page.client);
      expect.soft(sizes.body!.scroll, `${where}: the replay body does not scroll sideways (${JSON.stringify(sizes)})`).toBeLessThanOrEqual(sizes.body!.client);
      expect.soft(sizes.dialog!.scroll, `${where}: the replay dialog does not scroll sideways (${JSON.stringify(sizes)})`).toBeLessThanOrEqual(sizes.dialog!.client);
    };
    /** Hands the lesson in, opens the whole replay at its end and turns Draw it on. */
    async function drawn(lesson: Posn) {
      await openPosn(page, lesson);
      await handIn(page, lesson, true);
      await page.locator('.trace-explain .trace-btn[data-primary]').click();
      const dialog = page.locator('dialog.trace-replay');
      await expect(dialog).toBeVisible();
      await dialog.locator('.trace-controls .trace-ctl').nth(5).click(); // End (after a pass the gate is the whole run)
      await expect(dialog.locator('.trace-replay-status')).toContainText(fill(tc.stepNofM, { n: traceOf(lesson.lesson).steps.length, m: traceOf(lesson.lesson).steps.length }));
      const toggle = dialog.locator('.trace-screen-head button');
      await expect(toggle).toHaveText(tc.drawIt);
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');
      await expect(dialog.locator('.trace-screen[data-drawn] .trace-draw')).toBeVisible();
      await expect(dialog.locator('.trace-screen-box > p.trace-help')).toHaveText(tc.drawLegend);
      // One drawn mark per printed character that is not a space or a line break (from the compiled run's stdout).
      const marks = [...traceOf(lesson.lesson).stdout].filter(ch => !/\s/.test(ch) && ch.charCodeAt(0) >= 32).length;
      expect.soft(await dialog.locator('.trace-draw-cell[data-kind=mark]').count(), `${lesson.id}: one mark per printed character`).toBe(marks);
      await dialog.locator('.trace-screen-box').scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      return dialog;
    }
    const drawExpected = (lesson: Posn) => `the Screen box drawn on squared paper (numbered rows and columns, one printed character per square, “${tc.drawIt}” pressed), the whole output of the compiled run (${lines(traceOf(lesson.lesson).stdout, lesson.lesson.spacing).length} lines), and under it the legend “${tc.drawLegend}”`;

    await drawn(q5m);
    const q5Sizes = await measure();
    info.annotations.push({ type: 'draw-2566m-q5', description: JSON.stringify(q5Sizes) });
    noSideways(q5Sizes, `2566m Q5 at ${q5Sizes.width}`);
    expect.soft(q5Sizes.screen!.scroll, `2566m Q5 fits its Screen at ${q5Sizes.width} px (${JSON.stringify(q5Sizes)})`).toBeLessThanOrEqual(q5Sizes.screen!.client);
    await shot(page, info, locale, '08-draw-2566m-q5', 'Draw it: POSN 2566 midterm Q5 fits the Screen',
      `Location: student → POSN 2566m Q5 → the compiled output handed in → “${tc.watchComputer}” (after the pass the whole run plays) → “${tc.end}” → “${tc.drawIt}”. Inspect: ${drawExpected(q5m)}. Expected: the paper fits inside the Screen at this width (checked: the Screen, the replay body and the page do not scroll sideways).`);
    if (phone) {
      await page.setViewportSize({ width: 320, height: 844 });
      await page.waitForTimeout(400);
      const narrow = await measure();
      info.annotations.push({ type: 'draw-2566m-q5-320', description: JSON.stringify(narrow) });
      noSideways(narrow, '2566m Q5 at 320');
      await page.locator('dialog.trace-replay .trace-screen-box').scrollIntoViewIfNeeded();
      await shot(page, info, locale, '09-draw-2566m-q5-320', 'Draw it at 320 px (this image is 320 wide on purpose): 2566m Q5',
        `Location: the replay of step 08 with the phone narrowed to 320 × 844 by the test (the smallest phone width we support). Inspect: the drawn Screen and its legend. Expected: the page and the replay body do not scroll sideways; if the paper is wider than the Screen, only the Screen scrolls sideways (measured: ${narrow.screen!.scroll} px of paper in a ${narrow.screen!.client} px Screen).`);
      await page.setViewportSize({ width: 390, height: 844 });
    }
    await page.locator('dialog.trace-replay header .trace-btn').click();

    await drawn(q3s);
    const q3Sizes = await measure();
    info.annotations.push({ type: 'draw-2563-q3', description: JSON.stringify(q3Sizes) });
    noSideways(q3Sizes, `2563 Q3 at ${q3Sizes.width}`);
    await shot(page, info, locale, '10-draw-2563-q3', 'Draw it: POSN 2563 Q3 (a wide pattern)',
      `Location: student → POSN 2563 Q3 → the compiled output handed in → “${tc.watchComputer}” → “${tc.end}” → “${tc.drawIt}”. Inspect: ${drawExpected(q3s)}; the dotted squares are the leading spaces this exact-spacing question counts. Expected: the replay body and the page do not scroll sideways (checked); on a narrow screen only the Screen does (measured here: ${q3Sizes.screen!.scroll} px of paper in a ${q3Sizes.screen!.client} px Screen).`);
    if (phone) {
      await page.setViewportSize({ width: 320, height: 844 });
      await page.waitForTimeout(400);
      const narrow = await measure();
      info.annotations.push({ type: 'draw-2563-q3-320', description: JSON.stringify(narrow) });
      noSideways(narrow, '2563 Q3 at 320');
      expect.soft(narrow.screen!.scroll, `2563 Q3 at 320: the Screen itself scrolls sideways (${JSON.stringify(narrow)})`).toBeGreaterThan(narrow.screen!.client);
      await page.locator('dialog.trace-replay .trace-screen-box').scrollIntoViewIfNeeded();
      await shot(page, info, locale, '11-draw-2563-q3-320', 'Draw it at 320 px (this image is 320 wide on purpose): only the Screen scrolls',
        `Location: the replay of step 10 with the phone narrowed to 320 × 844 by the test. Inspect: the drawn Screen. Expected: the paper is cut at the Screen's right edge and the Screen alone scrolls sideways (checked: ${narrow.screen!.scroll} > ${narrow.screen!.client} px), while the replay body and the page do not (checked); the legend stays readable under it.`);
      await page.setViewportSize({ width: 390, height: 844 });
    }
  });

  // -------------------------------------------------------------------------------------------------------------------
  // Idea 5 and 6 with the fixes: "Show one answer" after a pass (0, 1, 2 hints), the trap card, Practise again, the
  // course map's star after a reload, the practice scorecard (full, then half) and the Trap deck.
  test(`${locale} POSN: Show one answer after a pass, the trap card, Practise again, the scorecard and the Trap deck`, async ({ page }, info) => {
    test.setTimeout(360_000);
    const made = learner(slotFor('posn', locale, info), [[q1.db, 'open'], [q2.db, 'open']]);
    await signIn(page, made.username, locale);
    await openPosn(page, q1);
    await handIn(page, q1, true);
    await expect(page.locator('.trace-result[data-passed] .lesson-celebration')).toBeVisible();

    const helpRow = page.locator('.trace-hints > .trace-row');
    const showAnswer = helpRow.locator('.trace-btn', { hasText: tc.showAnswer });
    const revealHint = (n: number) => helpRow.locator('.trace-btn', { hasText: fill(tc.revealHint, { n }) });
    const locked = page.locator(`#${q1.id}-answer-locked`);
    await expect(showAnswer).toHaveAttribute('aria-disabled', 'true');
    await expect(locked).toHaveText(tc.showAnswerLocked);
    await page.locator('.trace-hints').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '12-posn-answer-locked-0', 'After a pass, 0 hints: “Show one answer” stays locked',
      `Location: student → POSN 2560 Q1 → passed first time (“${tc.pass}”, no hints) → the Hints panel. Inspect: the “${tc.showAnswer}” button. Expected: “${fill(tc.hintsUsed, { n: 0 })}”, the button shown as locked (aria-disabled) with “${tc.showAnswerLocked}” under it, and “${fill(tc.revealHint, { n: 1 })}” beside it.`);

    await revealHint(1).click();
    await expect(page.locator('.trace-hints .trace-hint')).toHaveCount(1);
    await expect(showAnswer).toHaveAttribute('aria-disabled', 'true');
    await page.locator('.trace-hints').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '13-posn-answer-locked-1', 'After a pass, 1 hint: still locked',
      `Location: the same panel after “${fill(tc.revealHint, { n: 1 })}”. Inspect: the help panel under the answer box. Expected: hint 1 open (“${fill(tc.hintsUsed, { n: 1 })}”), “${tc.showAnswer}” still locked with “${tc.showAnswerLocked}”, and “${fill(tc.revealHint, { n: 2 })}” offered.`);

    await revealHint(2).click();
    await expect(page.locator('.trace-hints .trace-hint')).toHaveCount(2);
    await expect(showAnswer).not.toHaveAttribute('aria-disabled', 'true');
    await showAnswer.click();
    await expect(page.locator('.trace-worked')).toBeVisible();
    await expect(page.locator('dialog.trace-confirm'), 'after a saved pass the worked answer opens without the confirm').toHaveCount(0);
    expect.soft(readLocalSql(`select answer_revealed from public.lesson_progress where student_id='${made.id}' and lesson_id='${q1.db}';`), 'the answer opened after the pass is not recorded').toBe('f');
    await page.locator('.trace-worked').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '14-posn-answer-open-2', 'After a pass, 2 hints: the worked answer opens at once',
      `Location: the same panel after “${fill(tc.revealHint, { n: 2 })}”, then “${tc.showAnswer}”. Inspect: the help panel and the worked answer. Expected: the “${tc.workedTitle}” section opens directly, with no confirm dialog (“${tc.confirmYes}” / “${tc.confirmNo}” never shows); the server keeps the lesson mastered (checked: answer_revealed stays false).`);

    const trap = page.locator('.trace-explain .trace-trap');
    await expect(trap.locator('h3')).toHaveText(tc.trapTitle);
    await expect(trap.locator('.trace-trap-tile')).toHaveCount(2);
    await trap.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '15-posn-trap-card', 'The trap card after the pass',
      `Location: POSN 2560 Q1 after the pass → the section under the sheet. Inspect: the explanation section under the result. Expected: “${tc.trapTitle}” with two tiles: “${tc.trapLabel}” (a warning icon, “${fill(tc.trapLine, { n: '…' })}”, the printed line in code and what happens there) and “${tc.trapRuleLabel}” (a shield icon and the rule); the habit used as the rule is not listed again below it.`);

    const spoken = page.locator('.lesson-sr-only[role=status]');
    const said = await spoken.textContent();
    await page.locator('.trace-explain .trace-btn', { hasText: tc.practiseAgain }).click();
    await page.locator('dialog.trace-confirm button', { hasText: tc.confirmPractiseYes }).click();
    await expect(page.locator('.trace-result')).toHaveCount(0);
    const kept = page.locator('.trace-finish .lesson-celebration');
    await expect(kept).toHaveCount(1);
    // Relief's 12:23 P3 5: the full card is no live region (no role, no aria-live), nor inside one, so it is not read out again.
    const live = await kept.evaluate(element => ({ role: element.getAttribute('role'), live: element.getAttribute('aria-live'), inside: element.parentElement?.closest('[aria-live],[role=status],[role=alert],[role=log]')?.className ?? null }));
    expect.soft(live, 'the full card after Practise again is no live region').toEqual({ role: null, live: null, inside: null });
    expect.soft(await spoken.textContent(), 'the hidden award status is not set again').toBe(said);
    await kept.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '16-posn-practise-again', 'Practise again: the card stays, quietly',
      `Location: “${tc.practiseAgain}” → “${tc.confirmPractiseYes}” on the same lesson. Inspect: the place where the result card was. Expected: the result card is gone and the empty answer box is back; in its place the same “You did it” card with its next step, exactly one card; it has no role="status" or aria-live and sits in no live region (checked), and the page's hidden award status is unchanged, so nothing is read out again.`);

    const paper = practicePapers.find(item => item.id === practiceQuestions[q1.id]!.paper)!;
    const points = (value: number) => String(Math.round(value * 100) / 100);
    const possible = practiceQuestions[q1.id]!.points + practiceQuestions[q2.id]!.points;
    const trapTotal = [q1.id, q2.id].filter(slug => trapCardSlugs.has(slug)).length;
    await page.goto('/learn/courses');
    const tile = (lesson: Posn) => page.locator(`a.lesson-tile[href^="/learn/lesson/${lesson.db}"]`);
    await expect(tile(q1)).toHaveAttribute('data-state', 'mastered', { timeout: 30_000 });
    await expect(tile(q1)).toContainText(t.stateMastered);
    const card = page.locator('.practice-paper', { hasText: paper.short[locale] });
    await expect(card.locator('.practice-paper-count')).toHaveText(t.practicePassed(1, 2));
    await expect(card.locator('.practice-paper-points')).toHaveText(t.practiceScore(points(practiceQuestions[q1.id]!.points), points(possible)));
    await expect(card.locator('.practice-paper-stamp')).toHaveCount(0);
    await page.locator('.practice-papers').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '17-scorecard-full', 'After a reload: the star stays, and the clean pass earns full practice points',
      `Location: student → My lessons (a fresh page load after steps 12-16). Inspect: the Q1 tile and “${t.practiceTitle}”. Expected: Q1 “${posn2560q1.title[locale]}” still shows the star and “${t.stateMastered}”; the “${paper.short[locale]}” card says “${t.practicePassed(1, 2)}” and “${t.practiceScore(points(practiceQuestions[q1.id]!.points), points(possible))}” (full points: the answer was opened only after the pass), with no “${t.practiceComplete}” stamp yet; the note above explains the half-points rule.`);

    await openPosn(page, q2);
    const q2Row = page.locator('.trace-hints > .trace-row');
    await q2Row.locator('.trace-btn', { hasText: fill(tc.revealHint, { n: 1 }) }).click();
    await q2Row.locator('.trace-btn', { hasText: fill(tc.revealHint, { n: 2 }) }).click();
    await q2Row.locator('.trace-btn', { hasText: tc.showAnswer }).click();
    const confirm = page.locator('dialog.trace-confirm');
    await expect(confirm, 'before a pass, Show one answer asks first').toBeVisible();
    await confirm.locator('button[data-primary]').click();
    await expect(page.locator('.trace-worked')).toBeVisible();
    await handIn(page, q2, true);
    expect.soft(readLocalSql(`select answer_revealed from public.lesson_progress where student_id='${made.id}' and lesson_id='${q2.db}';`), 'the answer opened before the pass is recorded').toBe('t');

    await page.goto('/learn/courses');
    await expect(tile(q2)).toHaveAttribute('data-state', 'completed', { timeout: 30_000 });
    await expect(tile(q1)).toHaveAttribute('data-state', 'mastered');
    const earned = practiceQuestions[q1.id]!.points + practiceQuestions[q2.id]!.points / 2;
    await expect(card.locator('.practice-paper-count')).toHaveText(t.practicePassed(2, 2));
    await expect(card.locator('.practice-paper-points')).toHaveText(t.practiceScore(points(earned), points(possible)));
    await expect(card.locator('.practice-paper-stamp')).toHaveText(t.practiceComplete);
    await page.locator('.practice-papers').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '18-scorecard-half', 'A pass after “Show one answer” earns half its points',
      `Location: POSN 2560 Q2 with hints 1 and 2, “${tc.showAnswer}” → “${tc.confirmYes}” (before the pass), then the compiled output handed in → My lessons. Inspect: the Q2 tile and the practice scorecard. Expected: Q2 “${posn2560q2.title[locale]}” shows “${t.stateCompleted}” (no star) and Q1 keeps its star; the “${paper.short[locale]}” card says “${t.practicePassed(2, 2)}” and “${t.practiceScore(points(earned), points(possible))}” (Q2's ${points(practiceQuestions[q2.id]!.points)} point counted as half) and shows the stamp “${t.practiceComplete}”.`);

    const deck = page.locator('.trap-deck');
    await expect(deck.locator('.trap-deck-count')).toHaveText(t.trapDeckCount(trapTotal, trapTotal));
    const toggle = deck.locator('.trap-deck-toggle');
    await expect(toggle).toContainText(t.trapDeckShow);
    await toggle.click();
    await expect(deck.locator('.trap-deck-list > li')).toHaveCount(trapTotal, { timeout: 30_000 });
    await expect(toggle).toContainText(t.trapDeckHide);
    await expect(deck.locator('.trap-deck-list > li').first().locator('h3 a')).toContainText(posn2560q1.title[locale]);
    await deck.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '19-trap-deck', 'The Trap deck: one card per passed lesson',
      `Location: My lessons → “${t.trapDeckTitle}” → “${t.trapDeckShow}”. Inspect: the Trap deck section on My lessons. Expected: “${t.trapDeckCount(trapTotal, trapTotal)}”, the button now “${t.trapDeckHide}”, and ${trapTotal} cards, each headed by its lesson as a link (first “${posn2560q1.title[locale]}”) with the tiles “${tc.trapLabel}” and “${tc.trapRuleLabel}”.`);
  });

  // -------------------------------------------------------------------------------------------------------------------
  // Idea 4 and the Luau fixes: watch it build with Skip, the ticks after the replay, the fold, Show one answer after a
  // pass with 0, 1 and 2 hints, and the course map's star after a reload.
  test(`${locale} Luau: watch it build, Skip, the fold, and Show one answer after a pass`, async ({ page }, info) => {
    test.setTimeout(360_000);
    const narrow = info.project.name !== 'desktop';
    const made = learner(slotFor('luauBuild', locale, info), []);
    let dialogs = 0;
    page.on('dialog', dialog => { dialogs++; void dialog.dismiss(); });
    await signIn(page, made.username, locale);
    await page.goto(`/learn/lesson/${luauOne}`);
    await expect(page.locator('.cm-content')).toBeVisible({ timeout: 60_000 });

    // The lesson's solution with fading steps before its last line: every assignment is one change, so the replay has
    // enough steps (400 ms each) to be seen. The final scene is the solution's.
    const [path, ...rest] = luauSolution.split('\n');
    const name = /^local (\w+) =/.exec(path!)![1];
    const fades = Array.from({ length: 19 }, (_, i) => `${name}.Transparency = ${((19 - i) / 20).toFixed(2)}`);
    const build = [path, ...fades, ...rest].join('\n');
    const total = fades.length + rest.length;
    const tab = (index: number) => page.locator('.luau-tabs button').nth(index);
    const runButton = page.locator('.luau-editor-actions > button:first-child, .luau-mobile-run').filter({ visible: true }).first();
    const checks = page.locator(`section[aria-label="${lt.checks}"]`);
    const replay = page.locator('.luau-replay');
    const skip = page.getByRole('button', { name: lt.skipLabel });

    const completed = page.waitForResponse(response => response.url().includes('/rpc/complete_lesson'), { timeout: 90_000 });
    await typeAndRun(page, build);
    if (narrow) await tab(1).click();
    await expect(replay.locator('> div')).toBeVisible({ timeout: 60_000 }); // .luau-replay itself is height:0 (its bar is absolute)
    const stepRe = new RegExp(escapeRe(lt.replayStep).replace('\\{n\\}', '\\d+').replace('\\{total\\}', String(total)));
    await expect(replay.locator('p')).toHaveText(stepRe);
    // The Owner (11:44): no tick and no status while the world is still building.
    await expect(checks.locator('li', { hasText: '✓' })).toHaveCount(0);
    await expect(checks.locator('[role=status]')).toHaveCount(0);
    await shot(page, info, locale, '20-luau-replay-running', 'Watch it build: the world takes the changes one by one',
      `Location: student → Luau lesson 1 “${luauLesson.title[locale]}” → the solution with ${fades.length} fading steps before its last line, Run${narrow ? ' (then the World tab)' : ''}. Inspect: the bar over the world and “${lt.checks}”. Expected: the bar “${lt.replayStep.replace('{n}', 'n').replace('{total}', String(total))}: Platform.Transparency = …” with “${lt.skip}”, the code line of that change highlighted, and NO ✓ and no status line under “${lt.checks}” while the replay runs.`);

    const running = await skip.isVisible();
    expect.soft(running, 'the replay was still running when Skip was pressed').toBe(true);
    if (running) await skip.click();
    await expect(replay).toHaveCount(0);
    expect((await completed).ok()).toBe(true);
    await expect(checks.locator('li', { hasText: '✓' })).toHaveCount(luauLesson.checks.length);
    await expect(checks.locator('[role=status]')).toHaveText(lt.passed);
    await expect(page.locator('.luau-replay-status')).toHaveText(replayNote(locale, 'replayDone', total));
    const banner = page.locator('.lesson-celebration');
    await expect(banner).toHaveAttribute('data-compact', 'true');
    await expect(banner).toHaveAttribute('role', 'status');
    await top(page);
    await shot(page, info, locale, '21-luau-replay-skipped', 'After Skip: the final world, then the ticks',
      `Location: “${lt.skip}” (“${lt.skipLabel}”) pressed during the replay. Inspect: the world, “Mission checks” and the card at the top. Expected: the bar is gone and the world shows the final scene; every check under “${lt.checks}” now has its ✓ and the line “${lt.passed}”; the compact “You did it” card is at the top; the hidden status says “${replayNote(locale, 'replayDone', total)}”.`);

    if (narrow) await tab(0).click();
    const again = page.waitForResponse(response => response.url().includes('/rpc/complete_lesson'), { timeout: 90_000 });
    await runButton.click();
    expect((await again).ok()).toBe(true);
    await expect(banner).toHaveAttribute('data-collapsed', 'true');
    await expect(banner.locator('.lesson-celebration-level')).toHaveCount(0);
    await expect(banner.locator('.lesson-celebration-xp')).toHaveCount(0);
    if (await skip.isVisible()) await skip.click();
    await top(page);
    await shot(page, info, locale, '22-luau-card-folded', 'The next run folds the compact card',
      `Location: Run again with the same code. Inspect: the compact card at the top and the panes below it. Expected: the card at the top folded to one line (Relief's 12:23 P3 8: no XP parts, no level bar or level line), now “${t.alreadyInStory}”, with its next step still there; the panes below move up.`);

    if (narrow) await tab(2).click();
    const guide = page.locator('.luau-guide-pane');
    const answer = guide.getByRole('button', { name: lt.answer, exact: true });
    const hint = guide.locator('button', { hasText: lt.hint });
    await expect(answer).toBeDisabled();
    await answer.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '23-luau-answer-locked-0', 'Luau after a pass, 0 hints: “Show one answer” stays locked',
      `Location: the Guide pane of the passed lesson. Inspect: the Hints section. Expected: “${lt.hint} (0/${luauLesson.hints.length})” and “${lt.answer}” disabled until every hint is open.`);
    await hint.click();
    await expect(answer).toBeDisabled();
    await answer.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '24-luau-answer-locked-1', 'Luau after a pass, 1 hint: still locked',
      `Location: “${lt.hint}” pressed once. Inspect: the help panel beside the code. Expected: hint 1 shown, “${lt.hint} (1/${luauLesson.hints.length})”, and “${lt.answer}” still disabled.`);
    for (let n = 1; n < luauLesson.hints.length; n++) await hint.click();
    await expect(answer).toBeEnabled();
    await answer.click();
    await expect(guide.locator('pre')).toContainText(path!);
    expect(dialogs, 'after a saved pass the answer opens with no confirm').toBe(0);
    expect.soft(readLocalSql(`select answer_revealed from public.lesson_progress where student_id='${made.id}' and lesson_id='${luauOne}';`), 'the answer opened after the pass is not recorded').toBe('f');
    await guide.locator('pre').scrollIntoViewIfNeeded();
    await shot(page, info, locale, '25-luau-answer-open-2', `Luau after a pass, ${luauLesson.hints.length} hints: the answer opens at once`,
      `Location: every hint open (“${lt.hint} (${luauLesson.hints.length}/${luauLesson.hints.length})”), then “${lt.answer}”. Inspect: the help panel and the worked answer. Expected: the worked code shows right away under the hints, with no “${lt.confirmAnswer}” confirm (checked: no browser dialog); the server keeps the lesson mastered (checked: answer_revealed stays false).`);

    await page.goto('/learn/courses');
    const tile = page.locator(`a.lesson-tile[href^="/learn/lesson/${luauOne}"]`);
    await expect(tile).toHaveAttribute('data-state', 'mastered', { timeout: 30_000 });
    await expect(tile).toContainText(t.stateMastered);
    await tile.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '26-luau-map-star', 'After a reload the course map keeps the star',
      `Location: student → My lessons (a fresh page load). Inspect: the lesson 1 tile on the course map. Expected: lesson 1 “${luauLesson.title[locale]}” still shows the star and “${t.stateMastered}”: opening the answer after the pass did not cost it.`);
  });

  // -------------------------------------------------------------------------------------------------------------------
  // Idea 7: "Try a change". Done only after an edit on this visit; a reload with one unchanged Run says nothing.
  test(`${locale} Luau: Try a change is Done only after an edit on this visit`, async ({ page }, info) => {
    test.setTimeout(300_000);
    const narrow = info.project.name !== 'desktop';
    const made = learner(slotFor('luauAdapt', locale, info), []);
    await signIn(page, made.username, locale);
    await page.goto(`/learn/lesson/${luauOne}`);
    await expect(page.locator('.cm-content')).toBeVisible({ timeout: 60_000 });
    const adapt = luauLesson.adapt!;
    const success = adapt.success[locale].replace('{learner}', '').trim();
    const tab = (index: number) => page.locator('.luau-tabs button').nth(index);
    const card = page.locator('.luau-adapt');
    const done = card.locator('.luau-adapt-done');
    const checks = page.locator(`section[aria-label="${lt.checks}"]`);

    const passed = page.waitForResponse(response => response.url().includes('/rpc/complete_lesson'), { timeout: 90_000 });
    await typeAndRun(page, luauSolution);
    expect((await passed).ok()).toBe(true);
    if (narrow) await tab(2).click();
    await expect(card).toBeVisible({ timeout: 30_000 });
    await expect(card.locator('h2')).toHaveText(lt.adapt);
    await expect(done).toHaveCount(0);
    await card.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '27-luau-adapt-open', '“Try a change” after the pass, not done yet',
      `Location: student → Luau lesson 1 → the solution run once (a pass)${narrow ? ' → the Guide tab' : ''}. Inspect: the “${lt.adapt}” card in the Guide pane. Expected: the goal “${adapt.goal[locale]}”, the line “${lt.adaptKeep}” and the button “${lt.adaptHintShow}”; NO “${lt.adaptDone}” yet (the passing code is not the change).`);

    // The adapt goal: the same code with only its last value changed (Transparency 0 → 1, the challenge's own goal text).
    const changed = luauSolution.replace(/= 0$/, '= 1');
    expect(changed).not.toBe(luauSolution);
    if (narrow) await tab(0).click();
    const ran = page.waitForResponse(response => response.url().includes('/rpc/record_lesson_run'), { timeout: 90_000 });
    await typeAndRun(page, changed);
    expect((await ran).ok()).toBe(true);
    await expect(checks.locator('[role=status]')).toHaveText(lt.adaptChecks, { timeout: 30_000 });
    if (narrow) await tab(2).click();
    await expect(done).toContainText(lt.adaptDone);
    await expect(done).toContainText(success);
    await expect(page.locator('.luau-adapt-status')).toContainText(lt.adaptNote.split('{success}')[0]!.trim());
    await card.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '28-luau-adapt-done', '“Try a change”: Done after an edit and a Run',
      `Location: the code edited to the goal (the last value 0 → 1) and Run. Inspect: the “Try a change” card and “Mission checks”. Expected: the card shows “✓ ${lt.adaptDone}” with “${success}”; the Mission checks line says “${lt.adaptChecks}” (checked) and the lesson stays finished.`);

    await page.reload();
    await expect(page.locator('.cm-content')).toBeVisible({ timeout: 60_000 });
    if (narrow) await tab(0).click();
    const unchanged = page.waitForResponse(response => response.url().includes('/rpc/record_lesson_run'), { timeout: 90_000 });
    await page.locator('.luau-editor-actions > button:first-child, .luau-mobile-run').filter({ visible: true }).first().click();
    expect((await unchanged).ok()).toBe(true);
    await expect(checks.locator('[role=status]')).toHaveText(lt.failed, { timeout: 30_000 });
    if (narrow) await tab(2).click();
    await expect(card).toBeVisible();
    await page.waitForTimeout(800);
    await expect(done, 'no Done after a reload and one unchanged Run').toHaveCount(0);
    await expect(page.locator('.luau-adapt-status')).toHaveText('');
    await card.scrollIntoViewIfNeeded();
    await shot(page, info, locale, '29-luau-adapt-reload', 'After a reload, one unchanged Run: no Done',
      `Location: the browser's reload of the same lesson (the changed code comes back as the draft), then Run without any edit. Inspect: the “Try a change” card and “Mission checks”. Expected: the “${lt.adapt}” card is there at once (the lesson was passed before this visit) but WITHOUT “${lt.adaptDone}” (Relief's 12:23 P3 6: only an edit on this visit counts); the Mission checks line says “${lt.failed}”, nothing is announced.`);
  });
}


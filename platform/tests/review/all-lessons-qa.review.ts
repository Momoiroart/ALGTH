import { test, expect } from '@playwright/test';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { signIn, settle } from './calendar-review-helpers';
import { readLocalSql } from '../support/local-db';
import { capture } from './support';

// Owner QC prep 29 Oct (Relief): every lesson in the demo org opens for the local QA student demo.qa.all, whose class
// has all courses with every lesson open (D:/prototype1/tools/qa-all-lessons.sql, local only, rerun after db:reset).
// Read-only: each lesson is opened, settled and pictured at PC size in English; nothing is answered or saved.
// Per lesson, checks.jsonl records whether the player opened, the app's "not open" text, error cards and page errors.
// Run from platform/: $env:REVIEW_TOPIC='all-lessons-qa'; $env:PW_PORT='5177'; pnpm review all-lessons-qa.review.ts --project=desktop

type Lesson = { id: string; course: string; sort: number; slug: string };

test('every lesson opens for demo.qa.all', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'PC only: this deck checks access, the screen decks check layout');
  test.setTimeout(60 * 60_000);
  const raw = readLocalSql(`select string_agg(l.id || '|' || c.slug || '|' || l.sort_order || '|' || l.slug, ';' order by c.slug, l.sort_order)
    from public.class_lesson_access a join public.lessons l on l.id = a.lesson_id join public.courses c on c.id = l.course_id
    where a.class_id = 'c1000000-0000-4000-8000-000000000099' and a.state = 'open'`);
  const lessons: Lesson[] = raw.split(';').filter(Boolean).map(row => { const [id, course, sort, slug] = row.split('|'); return { id, course, sort: Number(sort), slug }; });
  expect(lessons.length, 'the QA class has its lessons open (run tools/qa-all-lessons.sql after a reset)').toBeGreaterThan(100);
  const dir = process.env.REVIEW_DIR!;
  mkdirSync(dir, { recursive: true });
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(String(error.message).slice(0, 300)));
  await signIn(page, 'en', 'demo.qa.all');
  let n = 0;
  for (const lesson of lessons) {
    n += 1; pageErrors.length = 0;
    let error: string | null = null;
    try {
      await page.goto(`/learn/lesson/${lesson.id}`);
      await expect(page.locator('#main-content')).toBeVisible();
      await expect(page.locator('.data-state[data-loading]')).toHaveCount(0, { timeout: 30_000 });
      await settle(page);
    } catch (failure) { error = String(failure instanceof Error ? failure.message : failure).slice(0, 300); }
    const state = await page.evaluate(() => ({
      ended: location.pathname,
      notOpen: document.querySelector('.data-state[role="status"]')?.textContent?.trim().slice(0, 160) ?? null,
      errorCard: document.querySelector('.data-state[role="alert"]')?.textContent?.trim().slice(0, 160) ?? null,
      heading: document.querySelector('#main-content h1, #main-content h2')?.textContent?.trim().slice(0, 120) ?? null,
      overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
    }));
    const ok = !error && !state.notOpen && !state.errorCard && pageErrors.length === 0 && state.ended === `/learn/lesson/${lesson.id}`;
    const num = String(n).padStart(3, '0');
    await capture(page, info, { id: `${num}-${lesson.course}-${lesson.sort}`, fullPage: false, title: `${num} · ${lesson.course} · lesson ${lesson.sort + 1} (${lesson.slug})`,
      check: `/learn/lesson/${lesson.id}. Expected: the lesson opens for demo.qa.all (no "not open" text, no error card). Result: ${ok ? 'opens' : `PROBLEM ${JSON.stringify({ error, ...state, pageErrors })}`}` });
    appendFileSync(join(dir, 'checks.jsonl'), `${JSON.stringify({ n, ...lesson, ok, error, ...state, pageErrors: [...pageErrors] })}\n`);
    expect.soft(ok, `${lesson.course} ${lesson.slug} opens`).toBe(true);
  }
});

import { readdirSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { studentEn } from '../../i18n/student.en';
import { studentTh } from '../../i18n/student.th';
import { WORLD_UPGRADES } from '@algorithmics/luau/world';
import { fillLearner } from '@algorithmics/course-sdk';
import { LESSON_XP, levelProgress, NO_HINTS_XP, PREDICTION_XP, placeOpened, xpSplit } from './celebration';
import { XP_PER_LEVEL } from './highlights';
import { awardSpoken, LessonCelebration, type Award } from './LessonCelebration';
import type { FinishNext } from './courseMapModel';

// The "You did it" card (the Owner's idea 1, 5 Oct). Synthetic values only. complete_lesson's rules
// (supabase/migrations/20260926020000_learning.sql): 50 for the lesson, +20 with no hint and no shown answer, +10 for a
// right locked prediction; level = floor(total / 200) + 1.
const award = (xpAwarded: number, totalXp: number, alreadyCompleted = false): Award => ({ completed: true, alreadyCompleted, xpAwarded, totalXp, level: Math.floor(totalXp / 200) + 1 });
const card = (t: typeof studentEn, value: Award, extra: { name?: string | null; mastered?: boolean; compact?: boolean; collapsed?: boolean; next?: FinishNext } = {}) =>
  renderToStaticMarkup(createElement(MemoryRouter, null, createElement(LessonCelebration, { award: value, t, ...extra })));
const items = (html: string) => [...html.matchAll(/<li><svg[^>]*>.*?<\/svg><span>([^<]*)<\/span><b>([^<]*)<\/b><\/li>/g)].map(([, label, xp]) => `${label} ${xp}`);
const hrefs = (html: string) => [...html.matchAll(/href="([^"]*)"/g)].map(([, href]) => href);
const locales = [['en', studentEn], ['th', studentTh]] as const;

describe('the XP split, from xpAwarded alone', () => {
  it('splits each of the four totals complete_lesson gives', () => {
    expect(xpSplit(50)).toEqual([{ part: 'lesson', xp: 50 }]);
    expect(xpSplit(60)).toEqual([{ part: 'lesson', xp: 50 }, { part: 'prediction', xp: 10 }]);
    expect(xpSplit(70)).toEqual([{ part: 'lesson', xp: 50 }, { part: 'noHints', xp: 20 }]);
    expect(xpSplit(80)).toEqual([{ part: 'lesson', xp: 50 }, { part: 'noHints', xp: 20 }, { part: 'prediction', xp: 10 }]);
  });
  it('invents nothing for a total no rule gives: no split at all', () => {
    for (const xp of [0, -10, 40, 55, 65, 90, 100, 52.5, Number.NaN]) expect(xpSplit(xp), String(xp)).toEqual([]);
  });
});

// Relief's 12:23 item 4: celebration.ts restates complete_lesson's numbers, so they are read back from the SQL that the
// database ends up with (the latest definition across every migration), not from a comment.
describe('the numbers, pinned to complete_lesson', () => {
  const directory = new URL('../../../../../supabase/migrations/', import.meta.url);
  const files = readdirSync(directory).filter(name => name.endsWith('.sql')).sort();
  const sql = files.map(name => readFileSync(new URL(name, directory), 'utf8').replace(/\r\n/g, '\n').replace(/--[^\n]*/g, '')).join('\n');
  const complete = [...sql.matchAll(/create (?:or replace )?function public\.complete_lesson\([\s\S]*?end \$\$;/g)].at(-1)?.[0] ?? '';
  it('50 for the lesson, +20 with no hint and no shown answer, +10 for a right locked prediction', () => {
    const rule = complete.match(/award:=(\d+)\+case when r\.hints_used=0 and not r\.answer_revealed then (\d+) else 0 end\+case when exists\(select 1 from public\.predictions where student_id=auth\.uid\(\) and lesson_id=l\.id and correct and locked_at is not null\) then (\d+) else 0 end;/);
    expect(rule, 'complete_lesson’s award line').not.toBeNull();
    expect(rule!.slice(1).map(Number)).toEqual([LESSON_XP, NO_HINTS_XP, PREDICTION_XP]);
    // xp_ledger's own bound is the largest award.
    expect(sql).toContain(`amount integer not null check(amount between 0 and ${LESSON_XP + NO_HINTS_XP + PREDICTION_XP})`);
  });
  it('a level every 200 XP, as complete_lesson counts it', () => {
    const levels = complete.match(/floor\((?:total|oldtotal)\/(\d+(?:\.\d+)?)\)/g)!;
    expect(levels.length).toBeGreaterThanOrEqual(3);
    for (const level of levels) expect(Number(level.match(/\/([\d.]+)\)/)![1]), level).toBe(XP_PER_LEVEL);
  });
});

describe('the level bar, by the real level rule', () => {
  it('matches complete_lesson’s level for every total from 0 to 1,000', () => {
    for (let total = 0; total <= 1000; total += 10) expect(levelProgress(total, 0).level, String(total)).toBe(Math.floor(total / 200) + 1);
  });
  it('fills from the total before to the total now, and says what the next level needs', () => {
    expect(levelProgress(50, 50)).toEqual({ level: 1, from: 0, to: 0.25, toNext: 150, levelUp: false });
    expect(levelProgress(190, 70)).toEqual({ level: 1, from: 0.6, to: 0.95, toNext: 10, levelUp: false });
    expect(levelProgress(120, 0), 'a repeat finish: nothing moves').toEqual({ level: 1, from: 0.6, to: 0.6, toNext: 80, levelUp: false });
  });
  it('the total before never goes below 0, and a negative award counts as none', () => {
    expect(levelProgress(30, 50), 'an award larger than the total').toEqual({ level: 1, from: 0, to: 0.15, toNext: 170, levelUp: false });
    expect(levelProgress(120, -20)).toEqual({ level: 1, from: 0.6, to: 0.6, toNext: 80, levelUp: false });
  });
  it('a new level: from the old place in the old level to the new place in the new one', () => {
    expect(levelProgress(230, 80)).toEqual({ level: 2, from: 0.75, to: 0.15, toNext: 170, levelUp: true });
    expect(levelProgress(200, 50), 'landing exactly on 200').toEqual({ level: 2, from: 0.75, to: 0, toNext: 200, levelUp: true });
    expect(levelProgress(450, 60)).toEqual({ level: 3, from: 0.95, to: 0.25, toNext: 150, levelUp: true });
  });
});

describe('the card, in both languages', () => {
  it('the praise with the large check, the total, the labelled parts, the level line', () => {
    const en = card(studentEn, award(80, 80), { name: 'Mew' });
    expect(en).toContain('<span class="lesson-celebration-text">You did it! +80 XP</span>');
    expect(en, 'English keeps "you" (the Owner, 28 Sep)').not.toContain('Mew');
    expect(en, 'the large check, 40 px').toMatch(/<p class="lesson-celebration-head"><svg[^>]*width="40"[^>]*class="lucide lucide-circle-check [^"]*lesson-celebration-check" aria-hidden="true">/);
    expect(items(en)).toEqual(['Lesson finished +50 XP', 'No hints used +20 XP', 'Prediction right +10 XP']);
    expect(en).toContain('<ul class="lesson-celebration-xp" aria-label="XP earned">');
    expect(en).toContain('<span>Level 1 · 120 XP to Level 2</span>');
    const th = card(studentTh, award(60, 260), { name: 'น้องมิว' });
    expect(th).toContain('<span class="lesson-celebration-text">ทำได้แล้ว <span class="learner-name" translate="no">น้องมิว</span>! +60 XP</span>');
    expect(items(th)).toEqual(['เรียนจบบทนี้ +50 XP', 'ทายผลถูก +10 XP']);
    expect(th).toContain('<span>เลเวล 2 · อีก 140 XP ถึงเลเวล 3</span>');
    expect(card(studentTh, award(70, 70), { name: null })).toContain('<span class="lesson-celebration-text">ทำได้แล้ว! +70 XP</span>');
  });
  it('R2: a star for each XP part earned and the lantern line, on a first award only', () => {
    const en = card(studentEn, award(80, 80));
    expect(en.match(/lesson-celebration-part-star/g)).toHaveLength(3);
    expect(en).toContain('Your lantern on the island is lit</p>');
    expect(card(studentTh, award(60, 260)).match(/lesson-celebration-part-star/g)).toHaveLength(2);
    expect(card(studentTh, award(60, 260))).toContain('โคมบนเกาะสว่างแล้ว</p>');
    expect(card(studentEn, award(0, 80))).not.toContain('lesson-celebration-lantern');
  });
  it('a total with no split shows the total alone, with no list', () => {
    const html = card(studentEn, award(55, 55));
    expect(html).toContain('You did it! +55 XP');
    expect(html).not.toContain('lesson-celebration-xp');
  });
  it('the star, with its word, only when the lesson is mastered', () => {
    for (const [, t] of locales) {
      const star = card(t, award(70, 70), { mastered: true });
      expect(star).toMatch(new RegExp(`<p class="lesson-celebration-star"><svg[^>]*aria-hidden="true"[^>]*>.*?</svg>${t.mastered}</p>`));
      expect(card(t, award(50, 50), { mastered: false })).not.toContain('lesson-celebration-star');
      expect(card(t, award(50, 50))).not.toContain('lesson-celebration-star');
    }
  });
  it('the bar starts at the total before and rests at the total now (its still, final state)', () => {
    expect(card(studentEn, award(80, 230))).toContain('<span class="lesson-celebration-bar" aria-hidden="true"><span style="--from:0.75;--to:0.15" data-level-up="true"></span></span>');
    expect(card(studentEn, award(50, 100))).toContain('<span class="lesson-celebration-bar" aria-hidden="true"><span style="--from:0.25;--to:0.5"></span></span>');
  });
  it('a new level that opens a place: a "Level N!" card naming the place and linking to My world, which then leaves the next step’s own world link out', () => {
    for (const [locale, t] of locales) {
      const html = card(t, award(80, 230), { next: { kind: 'courseDone' } });
      const pond = WORLD_UPGRADES.find(place => place.id === 'pond')!.name;
      expect(html).toContain(`<strong>${t.levelUp(2)}</strong> ${t.levelUpBody} ${t.placeOpened(pond)}</span><a href="/learn/world" data-discover="true">${t.levelUpWorld} →</a></p>`);
      expect(html).toContain(pond[locale]);
      expect(hrefs(html)).toEqual(['/learn/world', '/learn/courses']);
      expect(card(t, award(80, 180))).not.toContain('lesson-celebration-levelup');
    }
    expect(studentEn.levelUp(2)).toBe('Level 2!');
    expect(studentTh.levelUp(2)).toBe('เลเวล 2!');
    expect(studentEn.placeOpened({ en: 'Blossom pond', th: 'สระดอกไม้' })).toBe('New place unlocked: Blossom pond.');
    // สถานที่, as My world says it (worldPlaces), not a bare ที่ that also reads as "at" or "that".
    expect(studentTh.placeOpened({ en: 'Blossom pond', th: 'สระดอกไม้' })).toBe('ปลดล็อกสถานที่ใหม่แล้ว: สระดอกไม้');
    expect(studentTh.worldPlaces).toContain('สถานที่');
  });
  // Relief's 12:23 P3 7: the places open at 100, 200 and 400 XP, not every 200, so "See my world" comes only with one.
  it('a new level that opens no place (600, 800 …): the "Level N!" card with no link; the next step keeps its world link', () => {
    for (const [, t] of locales) {
      const html = card(t, award(80, 630), { next: { kind: 'courseDone' } });
      expect(html).toContain(`<p class="lesson-celebration-levelup"><svg`);
      expect(html).toMatch(new RegExp(`<span><strong>${t.levelUp(4)}</strong> ${t.levelUpBody}</span></p>`));
      expect(html).not.toContain(t.levelUpWorld);
      expect(hrefs(html)).toEqual(['/learn/courses', '/learn/world']);
    }
  });
  it('a place opened without a new level (the garden at 100): the card names it and links to My world', () => {
    for (const [, t] of locales) {
      const html = card(t, award(70, 110), { next: { kind: 'courseDone' } });
      const garden = WORLD_UPGRADES.find(place => place.id === 'garden')!.name;
      expect(html).toContain(`<span>${t.placeOpened(garden)}</span><a href="/learn/world" data-discover="true">${t.levelUpWorld} →</a></p>`);
      expect(html).not.toContain('<strong>');
      expect(hrefs(html)).toEqual(['/learn/world', '/learn/courses']);
    }
  });
  it('which place an award opens, from the total before and after it', () => {
    expect(WORLD_UPGRADES.map(place => place.xp)).toEqual([100, 200, 400]);
    const opened = (total: number, xp: number) => placeOpened(total, xp)?.id ?? null;
    expect([opened(100, 50), opened(149, 50), opened(150, 50), opened(99, 50)]).toEqual(['garden', 'garden', null, null]);
    expect([opened(200, 80), opened(230, 80), opened(280, 80), opened(400, 50), opened(450, 70)]).toEqual(['pond', 'pond', null, 'lookout', 'lookout']);
    expect([opened(630, 80), opened(800, 80), opened(1000, 80)], 'nothing new after 400').toEqual([null, null, null]);
    expect(opened(210, 160), 'two at once: the highest').toBe('pond');
    expect([opened(230, 0), opened(230, -5), opened(Number.NaN, 50)]).toEqual([null, null, null]);
    expect(card(studentEn, award(0, 230, true)), 'a repeat opens nothing').not.toContain('lesson-celebration-levelup');
  });
  it('a repeat finish is the quiet card: no XP, no bar, no star, no level-up card; the level line stays', () => {
    for (const [, t] of locales) {
      const html = card(t, award(0, 230, true), { mastered: true, next: { kind: 'courseDone' } });
      expect(html).toContain(`<div class="lesson-celebration" data-kind="repeat">`);
      expect(html).toContain(t.alreadyInStory);
      expect(html).toContain(`<span>${t.levelToNext(2, 170, 3)}</span>`);
      for (const part of ['XP</span>', 'lesson-celebration-xp', 'lesson-celebration-bar', 'lesson-celebration-star', 'lesson-celebration-levelup', 'data-level-up']) expect(html, part).not.toContain(part);
      expect(hrefs(html)).toEqual(['/learn/courses', '/learn/world']);
      // alreadyCompleted decides, even beside XP (complete_lesson sends 0 then): still quiet, no new level, no move.
      const odd = card(t, award(80, 230, true));
      expect(odd).toContain('data-kind="repeat"');
      expect(odd).toContain(`<span>${t.levelToNext(2, 170, 3)}</span>`);
      for (const part of ['lesson-celebration-levelup', 'lesson-celebration-bar', 'lesson-celebration-xp', 'XP</b>', '+80 XP']) expect(odd, part).not.toContain(part);
      // No XP is a repeat too, even when complete_lesson does not say alreadyCompleted.
      const none = card(t, award(0, 120));
      expect(none).toContain('data-kind="repeat"');
      expect(none).not.toContain('+0 XP');
    }
  });
  it('the compact card (above Luau’s one-screen layout): the same words and parts, a smaller check', () => {
    for (const [, t] of locales) {
      const full = card(t, award(80, 230), { mastered: true, next: { kind: 'courseDone' } });
      const compact = card(t, award(80, 230), { mastered: true, compact: true, next: { kind: 'courseDone' } });
      expect(compact.startsWith('<div class="lesson-celebration" data-kind="award" data-compact="true" role="status" aria-atomic="false">')).toBe(true);
      expect(compact).toMatch(/<p class="lesson-celebration-head"><svg[^>]*width="24"/);
      expect(compact.replace(' data-compact="true" role="status" aria-atomic="false"', '').replace(/width="24" height="24"/, 'width="40" height="40"'), 'nothing else differs').toBe(full);
      expect(full).not.toContain('data-compact');
    }
  });
  // Relief's 12:23 P3 8: after its first view, the compact card folds to its head and the next step.
  it('collapsed (the compact card only): the one-line head and the next step; parts, star, level and place card go', () => {
    const next: FinishNext = { kind: 'next', lesson: { id: 'lesson-2', slug: 'lesson-2', title: { en: 'Two', th: 'Two' }, courseId: 'luau', moduleId: 'unit-1', sortOrder: 2, state: 'ready' } };
    for (const [, t] of locales) {
      for (const value of [award(80, 230), award(80, 630), award(70, 70), award(0, 230, true)]) {
        const open = card(t, value, { mastered: true, compact: true, next });
        const folded = card(t, value, { mastered: true, compact: true, collapsed: true, next });
        expect(folded.startsWith(`<div class="lesson-celebration" data-kind="${value.xpAwarded ? 'award' : 'repeat'}" data-compact="true" data-collapsed="true" role="status" aria-atomic="false"><p class="lesson-celebration-head">`)).toBe(true);
        for (const part of ['lesson-celebration-xp', 'lesson-celebration-star', 'lesson-celebration-level', 'lesson-celebration-bar']) expect(folded, part).not.toContain(part);
        // The same head, and the next step's own row as it was: folding takes parts away (a live region reads none). The
        // one exception: when the award opened a place, the place card's world link goes, so the row gets its own
        // "Visit my world" back (the 12:23 re-review): a folded card always keeps a way to My world.
        const head = (html: string) => html.match(/<p class="lesson-celebration-head">[\s\S]*?<\/p>/)![0];
        const actions = (html: string) => html.match(/<span class="lesson-celebration-actions">[\s\S]*?<\/span>(?=<\/div>$)/)?.[0] ?? '';
        const opened = !value.alreadyCompleted && placeOpened(value.totalXp, value.xpAwarded) !== null;
        expect(head(folded)).toBe(head(open));
        expect(actions(folded)).toBe(opened ? actions(open).replace(/<\/span>$/, `<a href="/learn/world" data-discover="true">${t.visitWorld} →</a></span>`) : actions(open));
        expect(hrefs(folded)[0]).toBe('/learn/lesson/lesson-2?course=luau&amp;unit=unit-1');
        expect(hrefs(folded), 'a way to My world').toContain('/learn/world');
        for (const href of hrefs(folded)) expect(hrefs(open)).toContain(href);
      }
      // Inside POSN's result (not compact) it never folds.
      expect(card(t, award(80, 230), { collapsed: true, next })).toBe(card(t, award(80, 230), { next }));
    }
  });
  it('a level-up while the course map cannot be loaded: no empty row of actions under the level-up card', () => {
    for (const [, t] of locales) {
      expect(card(t, award(80, 230))).not.toContain('lesson-celebration-actions');
      expect(hrefs(card(t, award(80, 230)))).toEqual(['/learn/world']);
      expect(hrefs(card(t, award(80, 180))), 'no level-up: the world link alone, as before').toEqual(['/learn/world']);
      expect(card(t, award(80, 180))).toContain('lesson-celebration-actions');
    }
  });
});

describe('one polite announcement', () => {
  const next: FinishNext = { kind: 'next', lesson: { id: 'lesson-2', slug: 'lesson-2', title: { en: 'Two', th: 'Two' }, courseId: 'luau', moduleId: 'unit-1', sortOrder: 2, state: 'ready' } };
  it('the compact card (Luau, at the top): one live region, polite (status) and not atomic; nothing else in the card announces', () => {
    const html = card(studentEn, award(80, 230), { mastered: true, compact: true, next });
    expect(html.match(/role="/g)).toHaveLength(1);
    expect(html.startsWith('<div class="lesson-celebration" data-kind="award" data-compact="true" role="status" aria-atomic="false">')).toBe(true);
    expect(html).not.toMatch(/aria-live|role="alert"/);
  });
  it('the full card inside POSN’s result is no live region, so a result that comes back after Practise again is not read out again (Relief’s 12:23 P3 5)', () => {
    for (const value of [award(80, 230), award(0, 230, true)]) {
      const html = card(studentEn, value, { mastered: true, next });
      expect(html).not.toMatch(/role="|aria-live|aria-atomic/);
    }
  });
  // The 12:23 re-review: with the card silent inside POSN's result, LessonPage's hidden status says the first award once
  // (wired in lessonNext.test.ts). These are its words: the praise, the XP, a new level and a new place when there are.
  it('POSN’s one spoken line for a first award: the praise, +N XP, the new level and place; nothing for a repeat', () => {
    const pond = WORLD_UPGRADES.find(place => place.id === 'pond')!.name;
    expect(awardSpoken(award(80, 230), studentEn)).toBe(`You did it! +80 XP Level 2! A new level reached. ${studentEn.placeOpened(pond)}`);
    expect(awardSpoken(award(50, 50), studentEn)).toBe('You did it! +50 XP');
    expect(awardSpoken(award(80, 630), studentEn)).toBe('You did it! +80 XP Level 4! A new level reached.');
    expect(awardSpoken(award(70, 110), studentEn)).toBe(`You did it! +70 XP ${studentEn.placeOpened(WORLD_UPGRADES.find(place => place.id === 'garden')!.name)}`);
    // Thai: the name only through the {learner} slot, as the card's praise; without a name the sentence is written without it.
    expect(awardSpoken(award(80, 230), studentTh, 'Mew')).toBe('ทำได้แล้ว Mew! +80 XP เลเวล 2! ขึ้นเลเวลใหม่แล้ว ปลดล็อกสถานที่ใหม่แล้ว: สระดอกไม้');
    expect(awardSpoken(award(50, 50), studentTh)).toBe(`${fillLearner(studentTh.didIt, null)} +50 XP`);
    for (const value of [award(0, 230, true), award(80, 230, true), award(0, 120)]) expect(awardSpoken(value, studentEn)).toBe('');
  });
  it('every word is final from the first render, and the moving bar and the icons are hidden from assistive technology', () => {
    const html = card(studentTh, award(80, 230), { mastered: true });
    expect(html).toContain(studentTh.levelToNext(2, 170, 3));
    for (const svg of html.match(/<svg[^>]*>/g)!) expect(svg).toContain('aria-hidden="true"');
    expect(html).toContain('class="lesson-celebration-bar" aria-hidden="true"');
  });
});

describe('the card’s stylesheet', () => {
  const css = readFileSync(new URL('./student.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const block = css.slice(css.indexOf('/* The "You did it" card'), css.indexOf('/* Home: short greeting'));
  it('fills the bar over about 600 ms with transform, and rests on the final state', () => {
    expect(block).toContain('.lesson-celebration-bar span{display:block;height:100%;background:var(--color-primary);transform-origin:left center;transform:scaleX(var(--to));animation:celebration-fill .6s ease-out both}');
    expect(block).toContain('@keyframes celebration-fill{from{transform:scaleX(var(--from))}}');
    expect(block).toContain('@keyframes celebration-level-up{0%{transform:scaleX(var(--from))}50%{transform:scaleX(1)}50.1%{transform:scaleX(0)}100%{transform:scaleX(var(--to))}}');
    expect(block).not.toMatch(/width:var\(--/);
  });
  it('reduced motion: every animation of the card off, so the still final state shows', () => {
    const reduced = block.slice(block.lastIndexOf('@media(prefers-reduced-motion:reduce)'));
    expect(reduced).toContain('.lesson-celebration-actions a.lesson-next,.lesson-celebration-bar span,.lesson-celebration[data-kind=award] .lesson-celebration-check,.lesson-celebration-levelup{animation:none}');
    const animated = [...block.matchAll(/([^{}]+)\{[^{}]*animation:celebration/g)].map(([, selector]) => selector.trim());
    expect(animated).toEqual(['.lesson-celebration-bar span', '.lesson-celebration[data-kind=award] .lesson-celebration-check', '.lesson-celebration-levelup']);
  });
  it('theme tokens only (no raw colour but the shared on-primary fallback), 44 px links, no focus rule of its own', () => {
    expect(block.match(/#[0-9a-f]{3,8}\b/gi)).toEqual(['#fff']);
    expect(block).toContain('var(--color-on-primary,#fff)');
    expect(block).toContain('.lesson-celebration-levelup a{display:inline-flex;align-items:center;min-height:44px;');
    expect(block).not.toContain(':focus');
  });
  it('the compact card keeps the 44 px links and the reduced-motion rule; it only packs the parts closer', () => {
    const compact = [...block.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]*data-compact[^{}]*)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector!.trim(), body: body! }));
    expect(compact.length).toBeGreaterThan(0);
    for (const { selector, body } of compact) {
      expect(body, selector).not.toMatch(/animation|font-size:1[0-5]px/);
      if (/ a\b|actions/.test(selector)) expect(body, `${selector}: links keep 44 px`).not.toContain('min-height');
    }
    expect(compact.map(rule => rule.selector), 'nothing compact touches a link').not.toContainEqual(expect.stringMatching(/ a\b/));
  });
});

import { readFileSync } from 'node:fs';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as auth from '../auth/AuthProvider';
import { studentEn } from '../../i18n/student.en';
import { studentTh } from '../../i18n/student.th';
import * as courseMap from './courseMap';
import * as highlights from './highlights';
import { LessonCelebration, LessonFinished } from './LessonCelebration';
import { cleanRetryInCache, completedInCache, lessonProgress, openPendingRetry, openRetry, retryInCache, retryOpen, saveRun, type RetrySaves, type SavedState } from './LessonPage';
import type { Evidence } from './players';
import { StudentHome } from './StudentHome';
import type { CourseMap, FinishNext, LessonState, MapLesson } from './courseMapModel';
import { topBarNext } from './courseMapModel';

// The next step after a finished lesson (the Owner's finding on the preview, 2 Oct; Relief 10:46 and 11:47, GPT 10:48
// acceptance notes). The rule itself is in courseMapModel.test.ts. Synthetic values only.
const award = { completed: true, alreadyCompleted: false, xpAwarded: 50, totalXp: 50, level: 1 };
const lesson = (id: string, state: LessonState): MapLesson => ({ id, slug: id, title: { en: id, th: id }, courseId: 'luau', moduleId: 'unit-1', sortOrder: Number(id.slice(-1)), state });
const render = (element: ReactElement, url = '/learn/lesson/lesson-1') => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [url] }, element));
const banner = (t: typeof studentEn, next?: FinishNext, classId?: string) => render(createElement(LessonCelebration, { award, t, name: null, next, classId }));
const reopened = (state: 'mastered' | 'completed', t: typeof studentEn, next?: FinishNext) => render(createElement(LessonFinished, { state, t, next }));
const links = (html: string) => [...html.matchAll(/<a ([^>]*)>([^<]*)<\/a>/g)].map(([, attrs, text]) => ({ href: attrs!.match(/href="([^"]*)"/)?.[1], primary: /class="lesson-next"/.test(attrs!), text }));
const world = (t: typeof studentEn) => ({ href: '/learn/world', primary: false, text: `${t.visitWorld} →` });
const locales = [studentEn, studentTh] as const;

describe('the finish banner’s next step', () => {
  const next: FinishNext = { kind: 'next', lesson: lesson('lesson-2', 'ready') };
  it('the copy, word for word in both languages; it speaks of this course only (Relief 11:47 P2 #2)', () => {
    expect([studentEn.nextLesson, studentEn.nextWaiting, studentEn.courseDone, studentEn.backToLessons]).toEqual(['Next lesson', 'More lessons in this course open when your teacher is ready.', 'You finished every open lesson in this course!', 'Back to my lessons']);
    expect([studentTh.nextLesson, studentTh.nextWaiting, studentTh.courseDone, studentTh.backToLessons]).toEqual(['บทเรียนถัดไป', 'บทเรียนต่อไปในคอร์สนี้จะเปิดเมื่อคุณครูพร้อม', 'เรียนครบทุกบทที่เปิดในคอร์สนี้แล้ว!', 'กลับไปที่บทเรียนของฉัน']);
    expect([studentEn.allDone, studentTh.allDone], 'Home’s line for every course is unchanged').toEqual(['You finished every open lesson!', 'เรียนครบทุกบทที่เปิดแล้ว!']);
  });
  it('“Next lesson →” first, opening the next lesson; the world link stays, second', () => {
    for (const t of locales) {
      const html = banner(t, next);
      expect(links(html)).toEqual([{ href: '/learn/lesson/lesson-2?course=luau&amp;unit=unit-1', primary: true, text: `${t.nextLesson} →` }, world(t)]);
      expect(html).not.toContain('lesson-celebration-note');
    }
  });
  it('CP-B: with the locale the button names the next lesson, and "All lessons in this topic" opens the finished lesson\'s topic', () => {
    expect([studentEn.nextLessonNamed, studentEn.topicLessons, studentTh.nextLessonNamed, studentTh.topicLessons]).toEqual(['Next lesson: {title}', 'All lessons in this topic', 'บทเรียนถัดไป: {title}', 'บทเรียนทั้งหมดในหัวข้อนี้']);
    const named: FinishNext = { kind: 'next', lesson: { ...lesson('lesson-2', 'ready'), title: { en: 'Boxes and text', th: 'กล่องและข้อความ' } } };
    const topic = { courseId: 'posn-python', moduleId: 'py-values' };
    for (const [t, locale, title] of [[studentEn, 'en', 'Boxes and text'], [studentTh, 'th', 'กล่องและข้อความ']] as const) {
      const html = render(createElement(LessonCelebration, { award, t, name: null, next: named, classId: 'class-a', topic, locale }));
      expect(links(html)).toEqual([
        { href: '/learn/lesson/lesson-2?class=class-a&amp;course=luau&amp;unit=unit-1', primary: true, text: `${t.nextLessonNamed.replace('{title}', title)} →` },
        { href: '/learn/courses?course=posn-python&amp;unit=py-values&amp;class=class-a', primary: false, text: t.topicLessons }, world(t),
      ]);
      const done = render(createElement(LessonFinished, { state: 'completed', t, next: { kind: 'courseDone' }, topic, locale }));
      // The end of the course goes back to the finished lesson's own topic list, never the course choice (Owner 20 Oct 21:46).
      expect(links(done)).toEqual([{ href: '/learn/courses?course=posn-python&amp;unit=py-values', primary: true, text: t.backToLessons }, world(t)]);
    }
    expect(links(banner(studentEn, { kind: 'pending' })), 'no topic link before the map is there').toEqual([]);
  });
  it('with none open while a lesson of this course is still locked: says more are coming, and goes back to the lessons', () => {
    for (const t of locales) {
      const html = banner(t, { kind: 'waiting' });
      expect(html).toContain(`<span class="lesson-celebration-note">${t.nextWaiting}</span>`);
      expect(html).not.toContain(t.courseDone);
      expect(links(html)).toEqual([{ href: '/learn/courses', primary: true, text: t.backToLessons }, world(t)]);
    }
  });
  it('this course done: says so for this course, never "every open lesson" anywhere, and goes back to the lessons', () => {
    for (const t of locales) {
      const html = banner(t, { kind: 'courseDone' });
      expect(html).toContain(`<span class="lesson-celebration-note">${t.courseDone}</span>`);
      expect(html).not.toContain(t.allDone);
      expect(html).not.toContain(t.nextWaiting);
      expect(links(html)).toEqual([{ href: '/learn/courses', primary: true, text: t.backToLessons }, world(t)]);
    }
  });
  it('while the map loads, the row of actions is there and empty, so nothing moves under a finger when it fills (P3 #5)', () => {
    for (const t of locales) {
      const html = banner(t, { kind: 'pending' });
      expect(html).toContain('<span class="lesson-celebration-actions"></span>');
      expect(links(html)).toEqual([]);
      expect(html).not.toContain('lesson-celebration-note');
    }
  });
  it('when the map cannot be loaded: the world link alone, as before the next step existed', () => {
    for (const t of locales) for (const html of [banner(t), banner(t, { kind: 'unknown' })]) {
      expect(links(html)).toEqual([world(t)]);
      expect(html).not.toContain('lesson-celebration-note');
    }
  });
  it('keeps the class picked on the course map in its links', () => {
    expect(links(banner(studentEn, next, 'class-b'))[0]!.href).toBe('/learn/lesson/lesson-2?class=class-b&amp;course=luau&amp;unit=unit-1');
    expect(links(banner(studentEn, { kind: 'waiting' }, 'class-b'))[0]!.href).toBe('/learn/courses?class=class-b');
    expect(links(banner(studentEn, { kind: 'courseDone' }, 'class-b'))[0]!.href).toBe('/learn/courses?class=class-b');
  });
  it('the praise is one live region that is not atomic (the compact card at the top): the next step, arriving later, is read out without the praise again', () => {
    expect(render(createElement(LessonCelebration, { award, t: studentEn, name: null, next, compact: true }))).toContain('<div class="lesson-celebration" data-kind="award" data-compact="true" role="status" aria-atomic="false">');
    expect(banner(studentEn, next), 'inside POSN’s result: no live region (Relief’s 12:23 P3 5)').toContain('<div class="lesson-celebration" data-kind="award">');
  });
  it('a finished lesson opened again: its state and the same next step, with no praise, XP or live region', () => {
    for (const t of locales) {
      const mastered = reopened('mastered', t, next);
      expect(mastered).toContain(`<div class="lesson-celebration" data-kind="finished">`);
      expect(mastered).toContain(`<span class="lesson-celebration-text">${t.stateMastered}</span>`);
      expect(mastered).not.toContain('role="status"');
      expect(mastered).not.toContain('XP');
      expect(links(mastered)).toEqual([{ href: '/learn/lesson/lesson-2?course=luau&amp;unit=unit-1', primary: true, text: `${t.nextLesson} →` }, world(t)]);
      expect(reopened('completed', t, { kind: 'waiting' })).toContain(`<span class="lesson-celebration-text">${t.stateCompleted}</span><span class="lesson-celebration-note">${t.nextWaiting}</span>`);
      expect(links(reopened('completed', t))).toEqual([world(t)]);
    }
  });
});

describe('the course map keeps the picked class in the URL', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const map = (classCount: number): CourseMap => ({
    classes: [{ id: 'class-a', name: 'Synthetic class A', courseIds: ['luau'] }, { id: 'class-b', name: 'Synthetic class B', courseIds: ['luau'] }].slice(0, classCount),
    elsewhere: [], courses: [{ id: 'luau', slug: 'luau', title: { en: 'Luau' } }],
    modules: [{ id: 'unit-1', courseId: 'luau', title: { en: 'Unit 1' }, sortOrder: 1 }],
    lessons: [lesson('lesson-1', 'mastered'), lesson('lesson-2', 'ready')],
    byClass: new Map([['class-a', [lesson('lesson-1', 'mastered'), lesson('lesson-2', 'locked')]], ['class-b', [lesson('lesson-1', 'mastered'), lesson('lesson-2', 'ready')]]]),
  });
  const page = (url: string, classCount = 2, courseList = true) => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({ locale: 'en', status: 'ready', session: { user: { id: 'synthetic-student' } }, profile: { display_name: null }, student: null, roles: ['student'] } as unknown as ReturnType<typeof auth.useAuth>);
    vi.spyOn(courseMap, 'useCourseMap').mockReturnValue({ isPending: false, isError: false, data: map(classCount) } as unknown as ReturnType<typeof courseMap.useCourseMap>);
    vi.spyOn(highlights, 'useHighlights').mockReturnValue({ data: undefined } as unknown as ReturnType<typeof highlights.useHighlights>);
    const html = render(createElement(StudentHome, { courseList }), url);
    return { html, hrefs: [...html.matchAll(/<a\b[^>]*href="([^"]*)"/g)].map(([, href]) => href!.replaceAll('&amp;', '&')) };
  };
  /** A page's links, each once (a lesson can be both the next step and a stop on the path). */
  const unique = (url: string, classCount = 2) => [...new Set(page(url, classCount).hrefs)];
  it('a picked class (?class=) goes into its lesson links and unit tabs, so the lesson’s next step stays in that class', () => {
    // Course first, then its module, then the lessons (R15): the class rides along through every step.
    const { html, hrefs } = page('/learn/courses?class=class-b');
    expect(html).toContain('<option value="class-b" selected="">');
    // S1 Harbor selector (checkpoint 01): the story card owns the one Start/Continue (one primary action per screen); the
    // chart and the card both open the course's modules. Every link keeps the class.
    expect(hrefs.filter(href => href.startsWith('/learn/lesson/'))).toEqual(['/learn/lesson/lesson-2?class=class-b&course=luau&unit=unit-1']);
    expect([...new Set(hrefs)].sort()).toEqual(['/learn/courses?course=luau&class=class-b', '/learn/lesson/lesson-2?class=class-b&course=luau&unit=unit-1']);
    // The chosen course's chart (MAP part 2) adds its Next lesson button and its unit link, each keeping the class.
    expect(page('/learn/courses?course=luau&class=class-b&view=3d').hrefs).toEqual(['/learn/courses?class=class-b', '/learn/lesson/lesson-2?class=class-b&course=luau&unit=unit-1', '/learn/courses?course=luau&unit=unit-1&class=class-b']);
    expect(unique('/learn/courses?course=luau&unit=unit-1&class=class-b&view=3d')).toEqual(['/learn/courses?course=luau&class=class-b', '/learn/lesson/lesson-2?class=class-b&course=luau&unit=unit-1', '/learn/lesson/lesson-1?class=class-b&course=luau&unit=unit-1']);
  });
  it('Home keeps the picked class in next, path, recent and unit links, using only that class’s unlocks', () => {
    const { hrefs } = page('/learn?class=class-b', 2, false);
    const lessonLinks = hrefs.filter(href => href.startsWith('/learn/lesson/'));
    expect(lessonLinks.length).toBeGreaterThan(0);
    expect(lessonLinks.every(href => new URL(href, 'https://x').searchParams.get('class') === 'class-b')).toBe(true);
    // S1 Harbor (#8735): the story card's module link opens the chosen course's modules, keeping the class.
    expect(hrefs).toContain('/learn/courses?course=luau&class=class-b');
    expect(page('/learn?class=class-a', 2, false).hrefs).not.toContain('/learn/lesson/lesson-2?class=class-a');
    expect(page('/learn?class=class-z', 2, false).hrefs.some(href => href.includes('class-z'))).toBe(false);
  });
  it('the picked class’s own unlocks: a lesson locked in that class has no link', () => {
    expect(unique('/learn/courses?course=luau&unit=unit-1&class=class-a&view=3d')).toEqual(['/learn/courses?course=luau&class=class-a', '/learn/lesson/lesson-1?class=class-a&course=luau&unit=unit-1']);
  });
  it('no class in the links for every class, an unknown class, or a student with one class here', () => {
    for (const [query, classes] of [['', 2], ['&class=class-z', 2], ['&class=class-a', 1]] as const) {
      const selector = page(`/learn/courses?x=1${query}`, classes).hrefs;
      expect(selector.filter(href => href.startsWith('/learn/lesson/')), query).toEqual(['/learn/lesson/lesson-2?course=luau&unit=unit-1']);
      expect([...new Set(selector)].sort(), query).toEqual(['/learn/courses?course=luau', '/learn/lesson/lesson-2?course=luau&unit=unit-1']);
      expect(unique(`/learn/courses?course=luau&unit=unit-1${query}&view=3d`, classes), query).toEqual(['/learn/courses?course=luau', '/learn/lesson/lesson-2?course=luau&unit=unit-1', '/learn/lesson/lesson-1?course=luau&unit=unit-1']);
    }
  });
  it('picking a class replaces the URL (no new history entry), through withClass (courseMapModel.test.ts)', () => {
    expect(readFileSync(new URL('./StudentHome.tsx', import.meta.url), 'utf8')).toContain('const pickClass = (id: string) => setParams(current => withClass(current, id), { replace: true });');
  });
});

describe('Home with every lesson finished (Relief 15:03 P3 #5)', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  it('says allDone, which speaks of every course, and never the banner’s courseDone', () => {
    const finished: CourseMap = {
      classes: [{ id: 'class-a', name: 'Synthetic class A', courseIds: ['luau', 'posn'] }], elsewhere: [],
      courses: [{ id: 'luau', slug: 'luau', title: { en: 'Luau' } }, { id: 'posn', slug: 'posn', title: { en: 'POSN' } }],
      modules: [{ id: 'unit-1', courseId: 'luau', title: { en: 'Unit 1' }, sortOrder: 1 }, { id: 'posn-2560', courseId: 'posn', title: { en: 'POSN 2560' }, sortOrder: 2 }],
      lessons: [lesson('lesson-1', 'mastered'), lesson('lesson-2', 'completed'), { ...lesson('lesson-3', 'mastered'), courseId: 'posn', moduleId: 'posn-2560' }],
      byClass: new Map(),
    };
    for (const [locale, t] of [['en', studentEn], ['th', studentTh]] as const) {
      vi.spyOn(auth, 'useAuth').mockReturnValue({ locale, status: 'ready', session: { user: { id: 'synthetic-student' } }, profile: { display_name: null }, student: null, roles: ['student'] } as unknown as ReturnType<typeof auth.useAuth>);
      vi.spyOn(courseMap, 'useCourseMap').mockReturnValue({ isPending: false, isError: false, data: finished } as unknown as ReturnType<typeof courseMap.useCourseMap>);
      vi.spyOn(highlights, 'useHighlights').mockReturnValue({ data: undefined } as unknown as ReturnType<typeof highlights.useHighlights>);
      const html = render(createElement(StudentHome, {}), '/learn');
      expect(html, locale).toContain(t.allDone);
      expect(html, locale).not.toContain(t.courseDone);
      vi.restoreAllMocks();
    }
  });
});

describe('the Back cache write: completedInCache, through a real QueryClient (Relief 15:03 P3 #5)', () => {
  const evidence = { result: { error: null }, checks: [], passed: true, contentVersion: 'luau-v1', lessonId: 'lesson-1', code: 'print("synthetic")', attempts: 3, hintsUsed: 1, answerRevealed: false, prediction: null } as unknown as Evidence;
  const key = ['lesson', 'synthetic-student', 'lesson-1'];
  const cached = (progress: SavedState['progress']): SavedState => ({ id: 'lesson-1', slug: 'find-the-platform', kind: 'luau', content_version: 'luau-v1', progress, prediction: null, note: 'synthetic note' });
  const row = { draft_code: 'old draft', hints_used: 2, answer_revealed: true, attempts: 5, status: 'started' as const, content_version: 'luau-v1', updated_at: '2026-10-02T00:00:00.000Z' };
  it('a lesson cached with a progress row: marked completed, the rest of the row kept; a revealed answer stays revealed', () => {
    const client = new QueryClient();
    client.setQueryData(key, cached(row));
    client.setQueryData(key, (old: SavedState | undefined) => completedInCache(old, evidence, 'luau-v1'));
    expect(client.getQueryData(key)).toEqual(cached({ ...row, status: 'completed' }));
    client.setQueryData(key, cached({ ...row, answer_revealed: false }));
    client.setQueryData(key, (old: SavedState | undefined) => completedInCache(old, { ...evidence, answerRevealed: true } as Evidence, 'luau-v1'));
    expect((client.getQueryData(key) as SavedState).progress, 'revealed on this visit').toEqual({ ...row, status: 'completed', answer_revealed: true });
  });
  it('a lesson cached without a progress row: given one from the evidence, completed', () => {
    const client = new QueryClient();
    client.setQueryData(key, cached(null));
    client.setQueryData(key, (old: SavedState | undefined) => completedInCache(old, evidence, 'luau-v1', '2026-10-02T15:00:00.000Z'));
    expect(client.getQueryData(key)).toEqual(cached({ draft_code: 'print("synthetic")', hints_used: 1, answer_revealed: false, attempts: 3, status: 'completed', content_version: 'luau-v1', updated_at: '2026-10-02T15:00:00.000Z' }));
  });
  it('nothing cached stays nothing', () => {
    expect(completedInCache(undefined, evidence, 'luau-v1')).toBeUndefined();
    expect(completedInCache(null, evidence, 'luau-v1')).toBeNull();
    const client = new QueryClient();
    client.setQueryData(key, (old: SavedState | undefined) => completedInCache(old, evidence, 'luau-v1'));
    expect(client.getQueryData(key)).toBeUndefined();
  });
});

describe('the lesson top bar’s Next lesson (Relief 14 Nov 07:51 P1 #1)', () => {
  const lesson = { id: 'b' } as MapLesson;
  it('is locked before the finish whatever the map says, also with no map at all (a link with unit=)', () => {
    for (const next of [{ kind: 'pending' }, { kind: 'waiting' }, { kind: 'unknown' }, { kind: 'courseDone' }, { kind: 'next', lesson }] as FinishNext[]) expect(topBarNext(false, next)).toBe('locked');
  });
  it('opens after the finish on a next lesson, stays locked while the map loads or the next waits, and goes at the course end', () => {
    expect(topBarNext(true, { kind: 'next', lesson })).toBe('open');
    expect(topBarNext(true, { kind: 'pending' })).toBe('locked');
    expect(topBarNext(true, { kind: 'waiting' })).toBe('locked');
    expect(topBarNext(true, { kind: 'courseDone' })).toBeNull();
    expect(topBarNext(true, { kind: 'unknown' })).toBeNull();
  });
  it('the HKICO top bar uses it', () => {
    const page = readFileSync(new URL('./LessonPage.tsx', import.meta.url), 'utf8');
    expect(page).toContain('const barState = topBarNext(!!(award || finishedAs), next);');
    // D5: the save mark waits for a full test's content (contentReady), then sits first at the bar's end.
    expect(page).toContain('end={<>{contentReady && <SaveState');
    expect(page).toContain("const kitBar = saved.kind === 'trace' || saved.kind === 'grid';");
    expect(page).toContain("{error ? t.notSavedShort : saving || pending ? t.saving : t.saved}</SaveState>");
    expect(page).toContain('className={kitBar ? \'lf-btn kit-save-again\' : undefined}');
    // G2 item 6 (seen at 375/390): on a phone "Try saving again" left the step slot 58 px ("Step 1 c"). The button keeps
    // its words for screen readers and shows a 48 px icon on phones.
    expect(page).toContain('<RotateCw size={20} strokeWidth={2.25} aria-hidden="true"/><span className="kit-save-again-label">{t.trySaveAgain}</span>');
    const css = readFileSync(new URL('./student.css', import.meta.url), 'utf8');
    expect(css).toContain('@media (max-width:640px){.kit-save-again.kit-save-again{width:48px;min-width:48px;padding:0;justify-content:center}.kit-save-again .kit-save-again-label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}');
    expect(page).toContain('useState(() => !findRestrictedTest(saved.slug))');
    expect(page).toContain('backTo={back} onReady={setContentReady}');
    // One-class full test (OWNER APPROVAL 23:01): with no ?class= the map names the class; loading until it is known.
    expect(page).toContain('(fullTest && !picked)');
    expect(page).toContain('restrictedClass(picked, saved.id, map.data, map.isError && !map.isFetching)');
    expect(page).toContain("restrictedContext={{ lessonId: saved.id, classId: testClass ?? '', pending: testClass === undefined }}");
    expect(page).toMatch(/\{more\}\{barNext\}<\/>\}\/>/);
  });
});

describe('wiring by source: the lesson page (it needs a browser and a backend to click through; Relief’s deck shows it live)', () => {
  const page = readFileSync(new URL('./LessonPage.tsx', import.meta.url), 'utf8');
  const complete = page.slice(page.indexOf('const complete = async'), page.indexOf('return <div className="lesson-page">'));
  it('asks for the course map only once the lesson is finished, on this visit or before (the options: courseMapQuery.test.ts)', () => {
    expect(page).toContain("const finishedAs = saved.progress?.status === 'completed' ? (isMastered(saved.progress) ? 'mastered' : 'completed') : null;");
    // ...and for a full test with no ?class= (OWNER APPROVAL 23:01), whose class the map names.
    expect(page).toContain("const map = useCourseMap({ enabled: !!award || !!finishedAs || !params.get('unit') || (fullTest && !picked) });");
  });
  it('a first finish stamps doneAt and refreshes the map in the background; a repeat pass does neither, but a clean retry refreshes the map (P2 #3, P3 #4)', () => {
    expect(complete).toContain('const user=auth.session?.user.id; const first=!response.alreadyCompleted;');
    expect(complete).toContain('if(mounted.current){if(first){setDoneAt(Date.now());setMastered(!(saved.progress?.answer_revealed||evidence.answerRevealed));if(finishInResult)setSpoken(awardSpoken(response,t,auth.profile?.display_name));}setAward(response);}');
    expect(complete).toContain('if(first||clean)void queries.invalidateQueries({queryKey:courseMapKey(user)});');
    expect(complete.match(/invalidateQueries\(\{queryKey:courseMapKey/g)).toHaveLength(1);
    expect(page).not.toContain("queryKey:['student-lessons'");
  });
  it('the XP Home shows refreshes under its real key, and nothing after the finish holds the player (Relief 15:03 P3 #5)', () => {
    expect(complete).toContain("void queries.invalidateQueries({queryKey:['student-highlights',user]});");
    expect(readFileSync(new URL('./highlights.ts', import.meta.url), 'utf8')).toContain("queryKey: ['student-highlights', auth.session?.user.id]");
    expect(page, 'no query uses that key').not.toContain("['student-summary'");
    expect(complete).not.toMatch(/await queries/);
  });
  it('the cached lesson is marked completed through completedInCache (tested above), so coming straight back shows the finished bar at once', () => {
    expect(complete).toContain("queries.setQueryData(['lesson',user,saved.id],(old:SavedState|null|undefined)=>completedInCache(old,evidence,saved.content_version));");
  });
  it('the step comes from finishStep (courseMapModel.test.ts), in the picked class, whose links all keep it', () => {
    expect(page).toContain('const { next, classId, topic } = finishStep(map, doneAt, picked, saved.id);');
    // Back goes to the lesson's own topic list (backLink, courseMapModel.test.ts), from the map already in the cache.
    expect(page).toContain("<Link to={backLink(map.data, picked, saved.id, { course: params.get('course'), unit: params.get('unit') })}><ArrowLeft size={18} strokeWidth={2.25}/>{t.myLessons}</Link>");
  });
  it('the "You did it" card after a finish, once: under the passed result of a player that shows finishSlot (POSN), else at the top; the state for a lesson finished before', () => {
    expect(page).toContain('const celebration = award ? <LessonCelebration award={award} t={t} name={auth.profile?.display_name} mastered={mastered} compact={!finishInResult} collapsed={folded} next={next} classId={classId} topic={topic} locale={auth.locale}/> : undefined;');
    expect(page).toContain('{award ? !finishInResult && celebration : finishedAs && <LessonFinished state={finishedAs} t={t} next={next} classId={classId} topic={topic} locale={auth.locale}/>}');
    expect(page).toContain('finishSlot={finishInResult ? celebration : undefined}');
    expect(page).toContain('Player={player.data.Player} finishInResult={!!player.data.finishInResult}/>');
    expect(page.match(/<LessonCelebration /g), 'one card element, placed in one of the two spots').toHaveLength(1);
  });
  it('POSN shows finishSlot under its score and says so (finishInResult); Luau does not', () => {
    expect(readFileSync(new URL('./players/trace.tsx', import.meta.url), 'utf8')).toContain('Player: TracePlayer, finishInResult: true };');
    expect(readFileSync(new URL('./players/luau.tsx', import.meta.url), 'utf8')).not.toContain('finishInResult');
  });
  it('Luau leaves the step to the banner of its one-screen layout; only POSN shows it under the result (Relief 15:03 P3 #2)', () => {
    expect(readFileSync(new URL('./players/luau.tsx', import.meta.url), 'utf8')).toContain('function LuauPlayer({ slug, initialCompleted: _completed, finishSlot: _finish, initialCleanRetry: _clean, initialRetry: _open, onRetry: _retry, ...props }: PlayerProps) {');
  });
  // The 12:23 re-review: POSN's card is no live region (P3 5), so its first award is said once, by a hidden status that
  // never remounts. Only a first finish fills it (a repeat pass or Practise again leaves it as it is, so nothing is read
  // twice); awardSpoken's words are tested in celebration.test.ts.
  it('POSN: one hidden status, always there, filled once by the first award; Luau has its live card instead', () => {
    expect(page).toContain("const [spoken, setSpoken] = useState('');");
    expect(page.match(/setSpoken\(/g), 'one place fills it').toHaveLength(1);
    expect(complete).toContain('if(first){setDoneAt(Date.now());setMastered(!(saved.progress?.answer_revealed||evidence.answerRevealed));if(finishInResult)setSpoken(awardSpoken(response,t,auth.profile?.display_name));}');
    expect(page).toContain('{topbar && (wide || kitBar) && saved.kind === \'trace\' ? createPortal(header, topbar) : header}{burst}{finishInResult&&<p className="lesson-sr-only" role="status">{spoken}</p>}{award ?');
    expect(page.match(/role="status"/g), 'the save notice and this status').toHaveLength(2);
    const css = readFileSync(new URL('./student.css', import.meta.url), 'utf8');
    expect(css).toContain('.lesson-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}');
  });
  it('the compact card folds at the learner’s next run after it showed, never inside POSN’s result (Relief’s 12:23 P3 8)', () => {
    expect(page).toContain('const [folded, setFolded] = useState(false);');
    expect(page.replace(/\r\n/g, '\n')).toContain('const recordRun = async (evidence:Evidence) => {\n    if(award&&!finishInResult)setFolded(true);');
    expect(page.match(/setFolded\(/g)).toHaveLength(1);
  });
  it('the browser review checks the card that exists, not a class nothing renders (Relief’s 12:23 item 4)', () => {
    const review = readFileSync(new URL('../../../../../tests/review/lesson-next.review.ts', import.meta.url), 'utf8');
    const card = readFileSync(new URL('./LessonCelebration.tsx', import.meta.url), 'utf8');
    expect(review).not.toContain('lesson-next-step');
    expect(card).not.toContain('lesson-next-step');
    expect(review).toContain("await expect(page.locator('.lesson-celebration')).toHaveCount(1);");
    expect(review).toContain("await expect(page.locator('.luau-playground .lesson-celebration')).toHaveCount(0);");
    expect(review).toContain("await expect(page.locator('a.lesson-next')).toHaveCount(1);");
    for (const name of ['lesson-celebration', 'lesson-next']) expect(card, name).toContain(`className="${name}"`);
    expect(readFileSync(new URL('../../../../../courses/luau/src/LessonPlayground.tsx', import.meta.url), 'utf8')).toContain('<div className="luau-playground">');
  });
});

// The clean retry (the Owner, 5 Oct 14:24; migration 20261005140000): Practise again in POSN opens a retry on the server,
// and a repeat pass the server calls clean brings the star back without XP. The player's side: answer-after-pass.test.ts.
describe('the clean retry: the cache and the wiring', () => {
  const key = ['lesson', 'synthetic-student', 'lesson-1'];
  const row = { draft_code: 'synthetic', hints_used: 2, answer_revealed: true, attempts: 4, status: 'completed' as const, content_version: 'posn-v1', updated_at: '2026-10-05T14:00:00.000Z' };
  const cached = (progress: SavedState['progress']): SavedState => ({ id: 'lesson-1', slug: 'posn-2560-q1', kind: 'trace', content_version: 'posn-v1', progress, prediction: null, note: '' });
  it('cleanRetryInCache marks the cached lesson once and keeps the rest; nothing cached stays nothing', () => {
    const client = new QueryClient();
    client.setQueryData(key, cached(row));
    client.setQueryData(key, (old: SavedState | undefined) => cleanRetryInCache(old, '2026-10-05T14:30:00.000Z'));
    expect(client.getQueryData(key)).toEqual(cached({ ...row, clean_retry_at: '2026-10-05T14:30:00.000Z' }));
    client.setQueryData(key, (old: SavedState | undefined) => cleanRetryInCache(old, '2026-10-05T15:00:00.000Z'));
    expect((client.getQueryData(key) as SavedState).progress?.clean_retry_at, 'the first mark stays, as on the server').toBe('2026-10-05T14:30:00.000Z');
    expect(cleanRetryInCache(cached(null))).toEqual(cached(null));
    expect([cleanRetryInCache(undefined), cleanRetryInCache(null)]).toEqual([undefined, null]);
  });
  const page = readFileSync(new URL('./LessonPage.tsx', import.meta.url), 'utf8');
  const complete = page.slice(page.indexOf('const complete = async'), page.indexOf('const retry = () =>'));
  it('reads clean_retry_at with the lesson (lessonProgress, below), hands it to the player, and counts it in the finished state', () => {
    expect(page).toContain('      lessonProgress(client,user,lessonId),');
    expect(page).toContain('initialCleanRetry={saved.progress?.clean_retry_at!=null} initialRetry={retryOpen(saved.progress)}');
    expect(readFileSync(new URL('./courseMap.ts', import.meta.url), 'utf8')).toContain('        courseMapProgress(client, auth.session!.user.id),');
  });
  it('only a repeat pass the server calls clean counts; it marks the cache, refreshes the map and tells the player, with no XP of its own', () => {
    expect(complete).toContain('const clean=!first&&response.cleanRetry===true;');
    expect(complete).toContain("if(clean)queries.setQueryData(['lesson',user,saved.id],(old:SavedState|null|undefined)=>cleanRetryInCache(old));");
    expect(complete).toContain('return {cleanRetry:clean};');
    // The star of the "You did it" card is a first finish's only; a clean retry's card stays the quiet one.
    expect(complete.match(/setMastered\(/g)).toHaveLength(1);
  });
  // The wiring only; what the saves do is driven below (saveRun, openPendingRetry), with a fake rpc and a real cache.
  it('Practise again opens the retry through the save queue, for the POSN player only; a run’s job saves through saveRun', () => {
    const source = page.replace(/\r\n/g, '\n');
    expect(source).toContain("const saves: RetrySaves = { rpc, lessonId: saved.id, retryPending, cache: change => queries.setQueryData(['lesson',auth.session?.user.id,saved.id],change) };");
    expect(source).toContain('const retry = () => { retryPending.current=true; return enqueue(()=>openPendingRetry(saves)).catch(()=>true); };');
    expect(source).toContain('onComplete={complete} onRetry={retry} finishSlot=');
    expect(source.match(/rpc\('start_lesson_retry'/g), 'only openRetry calls it').toHaveLength(1);
    expect(source.match(/retryPending\.current=true/g), 'only Practise again makes a retry pending').toHaveLength(1);
    const run = source.slice(source.indexOf('const recordRun = async'), source.indexOf('const complete = async'));
    const job = run.indexOf('await enqueue(async()=>{'); const prediction = run.indexOf("await rpc('record_prediction',"); const saving = run.indexOf('await saveRun(saves,evidence);');
    expect([job > 0, prediction > job, saving > prediction]).toEqual([true, true, true]);
    expect(run.indexOf('\n    });\n  };'), 'all inside the run’s own queued job').toBeGreaterThan(saving);
    expect(source, 'a failed call keeps PostgREST’s code for openRetry').toContain("if(failure) throw Object.assign(new Error('save'),{code:failure.code}); return data;");
  });
  // A run's saves, driven (the 16:10 review of fix 1, P3 on the tests): a fake rpc that logs every call and fails the
  // ones named, the flag Practise again sets, and a real QueryClient as the cache.
  const failing = (code?: string) => Object.assign(new Error('save'), code === undefined ? {} : { code });
  const server = (fails: Record<string, Error> = {}) => {
    const calls: [string, Record<string, unknown>][] = [];
    const rpc = (name: string, args: Record<string, unknown>) => { calls.push([name, args]); const failure = fails[name]; return failure ? Promise.reject(failure) : Promise.resolve({}); };
    return { calls, rpc, names: () => calls.map(([name]) => name) };
  };
  const saves = (rpc: RetrySaves['rpc'], progress: SavedState['progress'], pending = true) => {
    const client = new QueryClient(); client.setQueryData(key, cached(progress));
    const value: RetrySaves = { rpc, lessonId: 'lesson-1', retryPending: { current: pending }, cache: change => client.setQueryData(key, change) };
    return { value, progress: () => (client.getQueryData(key) as SavedState).progress };
  };
  const evidence = (hintsUsed: number, answerRevealed: boolean): Evidence => ({ result: { error: null }, checks: [{ id: 'line-1', passed: true }] as Evidence['checks'], passed: true, contentVersion: 'posn-v1', lessonId: 'lesson-1', code: 'synthetic', attempts: 5, hintsUsed, answerRevealed, prediction: null });
  const recorded = ['record_lesson_run', { p_lesson_id: 'lesson-1', p_code: 'synthetic', p_result: { checks: [{ id: 'line-1', passed: true }], runtimeError: null }, p_content_version: 'posn-v1' }];
  // The review's P3 2/4: opened first, then the reconcile, then the run; opened after the reconcile it would clear a mark.
  it('saveRun: a pending retry is opened first, then the help is reconciled and the run recorded; the cache has the open retry', async () => {
    const online = server(); const state = saves(online.rpc, row);
    await saveRun(state.value, evidence(1, false));
    expect(online.calls).toEqual([['start_lesson_retry', { p_lesson_id: 'lesson-1' }], ['use_lesson_hint', { p_lesson_id: 'lesson-1', p_hint_index: 1 }], recorded]);
    expect(state.value.retryPending.current).toBe(false);
    expect(retryOpen(state.progress())).toBe(true);
    const later = server(); const again = saves(later.rpc, row, false);
    await saveRun(again.value, evidence(0, false));
    expect([later.calls, again.progress()], 'nothing pending: the run alone').toEqual([[recorded], row]);
  });
  // The 16:10 review, fix 1 (P2): before 20261005140000 start_lesson_retry does not exist (PGRST202). Practise again then
  // left the retry pending for good, and every later hand-in asked for it first and failed: no run or pass was saved.
  for (const code of ['PGRST202', '42883'])
    it(`saveRun: on a backend without the retry (${code}) the opening ends, and the help and the run are saved`, async () => {
      const older = server({ start_lesson_retry: failing(code) }); const state = saves(older.rpc, row);
      await saveRun(state.value, evidence(2, false));
      expect(older.names()).toEqual(['start_lesson_retry', 'use_lesson_hint', 'record_lesson_run']);
      expect([state.value.retryPending.current, state.progress()], 'no longer pending; the cache has no retry').toEqual([false, row]);
      await saveRun(state.value, evidence(2, false));
      expect(older.names().slice(3), 'the next run is not held back').toEqual(['use_lesson_hint', 'record_lesson_run']);
    });
  // The 16:10 review of fix 1 (P3): an opening that failed for the network alone was swallowed, and the run saved without
  // a retry on the server, so its pass got no clean line and no reason. It now fails the run, and the next run sends it.
  it('saveRun: an opening that fails (offline) fails the run and stays pending; the next run opens it ahead of its saves', async () => {
    const offline = failing(); let fails: Record<string, Error> = { start_lesson_retry: offline };
    const calls: string[] = [];
    const rpc = (name: string) => { calls.push(name); return fails[name] ? Promise.reject(fails[name]) : Promise.resolve({}); };
    const state = saves(rpc, row);
    await expect(saveRun(state.value, evidence(1, false))).rejects.toBe(offline);
    expect([calls, state.value.retryPending.current, state.progress()]).toEqual([['start_lesson_retry'], true, row]);
    fails = {};
    await saveRun(state.value, evidence(1, false));
    expect(calls.slice(1)).toEqual(['start_lesson_retry', 'use_lesson_hint', 'record_lesson_run']);
    expect([state.value.retryPending.current, retryOpen(state.progress())]).toEqual([false, true]);
  });
  // The 16:10 review's P3 2 and its later P3: Practise again offline, Show one answer, hand in online. The answer shown
  // spoils the retry before it opened, so it is not opened (that would clear the server's mark, and a reconcile failing
  // next would leave an open retry with nothing shown); the reconcile marks the server's older retry and the cache's.
  it('saveRun: an answer shown before the opening reached the server: no opening, and the cache no longer offers a fresh retry', async () => {
    const older = { ...row, clean_retry_at: null, retry_started_at: '2026-10-05T14:10:00.000Z', retry_revealed: false };
    for (const progress of [row, older]) {
      const online = server(); const state = saves(online.rpc, progress);
      await saveRun(state.value, evidence(2, true));
      expect(online.calls).toEqual([['use_lesson_hint', { p_lesson_id: 'lesson-1', p_hint_index: 3 }], recorded]);
      expect(state.value.retryPending.current).toBe(false);
      expect(retryOpen(state.progress()), 'no fresh retry offered from the cache').toBe(false);
    }
    // The reconcile failing after it: nothing was opened, so nothing open with nothing shown is left behind.
    const flaky = server({ use_lesson_hint: failing() }); const state = saves(flaky.rpc, row);
    await expect(saveRun(state.value, evidence(2, true))).rejects.toThrow('save');
    expect([flaky.names(), retryOpen(state.progress())]).toEqual([['use_lesson_hint'], false]);
  });
  it('openPendingRetry: open → the cache has it; no retry to open → false and no longer pending; offline → throws, still pending', async () => {
    const online = saves(server().rpc, row);
    expect(await openPendingRetry(online.value)).toBe(true);
    expect([online.value.retryPending.current, retryOpen(online.progress())]).toEqual([false, true]);
    for (const code of ['PGRST202', '22023']) {
      const none = saves(server({ start_lesson_retry: failing(code) }).rpc, row);
      expect(await openPendingRetry(none.value), code).toBe(false);
      expect([none.value.retryPending.current, none.progress()], code).toEqual([false, row]);
    }
    const offline = saves(server({ start_lesson_retry: failing() }).rpc, row);
    await expect(openPendingRetry(offline.value)).rejects.toThrow('save');
    expect([offline.value.retryPending.current, offline.progress()]).toEqual([true, row]);
  });
  it('a reveal after an opening marks the cached retry, so the cache no longer offers a fresh retry', () => {
    const client = new QueryClient();
    client.setQueryData(key, cached(row));
    client.setQueryData(key, (old: SavedState | undefined) => retryInCache(old, false, '2026-10-05T16:20:00.000Z'));
    client.setQueryData(key, (old: SavedState | undefined) => retryInCache(old, true));
    expect((client.getQueryData(key) as SavedState).progress).toEqual({ ...row, retry_started_at: '2026-10-05T16:20:00.000Z', retry_revealed: true });
    expect(retryOpen((client.getQueryData(key) as SavedState).progress)).toBe(false);
  });
  // In the queue's order: marked only after the server has the reveal, so a retry opening queued ahead of it (which
  // clears the mark in the cache) cannot land after it.
  it('a reveal recorded after the pass marks the cached retry once the server has it; every hint still goes to use_lesson_hint', () => {
    expect(page).toContain("const hint = (value:{count:number;answerRevealed:boolean}) => { void enqueue(async()=>{await rpc('use_lesson_hint',{p_lesson_id:saved.id,p_hint_index:value.answerRevealed?3:value.count});if(value.answerRevealed)queries.setQueryData(['lesson',auth.session?.user.id,saved.id],(old:SavedState|null|undefined)=>retryInCache(old,true));}).catch(()=>undefined); };");
    expect(page).toContain('onHint={hint}');
  });
  const opened = { ...row, clean_retry_at: null, retry_started_at: '2026-10-05T14:10:00.000Z', retry_revealed: false };
  it('retryOpen: a retry the server has open with nothing shown in it, for a lesson still at half its points', () => {
    expect(retryOpen(opened)).toBe(true);
    for (const [why, progress] of [
      ['no retry opened', { ...opened, retry_started_at: null }],
      ['an answer shown in it', { ...opened, retry_revealed: true }],
      ['points already back', { ...opened, clean_retry_at: '2026-10-05T14:20:00.000Z' }],
      ['passed on its own', { ...opened, answer_revealed: false }],
      ['not completed', { ...opened, status: 'started' as const }],
      ['a backend without the retry columns', row],
    ] as const) expect(retryOpen(progress), why).toBe(false);
    expect([retryOpen(null), retryOpen(undefined)]).toEqual([false, false]);
  });
  it('retryInCache: an opened retry and a reveal in it reach the cached lesson; a lesson not completed stays as it is', () => {
    const open = retryInCache(cached(row), false, '2026-10-05T14:10:00.000Z');
    expect(open).toEqual(cached({ ...row, retry_started_at: '2026-10-05T14:10:00.000Z', retry_revealed: false }));
    expect(retryOpen(open!.progress)).toBe(true);
    const shown = retryInCache(open, true);
    expect(shown).toEqual(cached({ ...row, retry_started_at: '2026-10-05T14:10:00.000Z', retry_revealed: true }));
    expect(retryOpen(shown!.progress)).toBe(false);
    const started = cached({ ...row, status: 'started' });
    expect([retryInCache(started, false), retryInCache(started, true)]).toEqual([started, started]);
    // As on the server (use_lesson_hint), a reveal after the pass marks only a retry that was opened: a run of a lesson
    // with the answer shown before its pass, with no retry, or on a backend without the retry columns, changes nothing.
    expect(retryInCache(cached(row), true)).toEqual(cached(row));
    expect(retryInCache(cached({ ...row, retry_started_at: null, retry_revealed: false }), true)).toEqual(cached({ ...row, retry_started_at: null, retry_revealed: false }));
    expect([retryInCache(cached(null), false), retryInCache(undefined, true), retryInCache(null, false)]).toEqual([cached(null), undefined, null]);
  });
  // The review's P2: a backend without 20261005140000 answers 42703 for the new columns; the lesson still loads.
  type Answer = { data: unknown; error: { code: string } | null };
  const fakeClient = (answers: Answer[]) => {
    const calls: unknown[][] = [];
    const client = { from: (table: string) => {
      calls.push(['from', table]);
      const chain: Record<string, unknown> = {};
      for (const name of ['select', 'eq']) chain[name] = (...args: unknown[]) => { calls.push([name, ...args]); return chain; };
      chain.maybeSingle = () => { calls.push(['maybeSingle']); return Promise.resolve(answers.shift() ?? { data: null, error: null }); };
      return chain;
    } };
    return { calls, client: client as never };
  };
  const asked = (columns: string) => [['from', 'lesson_progress'], ['select', columns], ['eq', 'student_id', 'synthetic-student'], ['eq', 'lesson_id', 'lesson-1'], ['maybeSingle']];
  const full = 'draft_code,hints_used,answer_revealed,clean_retry_at,retry_started_at,retry_revealed,attempts,status,content_version,updated_at';
  const older = 'draft_code,hints_used,answer_revealed,attempts,status,content_version,updated_at';
  it('lessonProgress reads the retry columns, and without them on a backend that has none (42703); any other error stays', async () => {
    const now = fakeClient([{ data: opened, error: null }]);
    expect(await lessonProgress(now.client, 'synthetic-student', 'lesson-1')).toEqual({ data: opened, error: null });
    expect(now.calls).toEqual(asked(full));
    const before = fakeClient([{ data: null, error: { code: '42703' } }, { data: row, error: null }]);
    expect(await lessonProgress(before.client, 'synthetic-student', 'lesson-1')).toEqual({ data: row, error: null });
    expect(before.calls).toEqual([...asked(full), ...asked(older)]);
    const denied = fakeClient([{ data: null, error: { code: '42501' } }]);
    expect(await lessonProgress(denied.client, 'synthetic-student', 'lesson-1')).toEqual({ data: null, error: { code: '42501' } });
    expect(denied.calls).toEqual(asked(full));
  });
  // The 16:10 review, fix 1: start_lesson_retry is missing on that backend too (PGRST202 from PostgREST, 42883 from
  // Postgres). That is no retry, not a failed save, as is the function's own refusal (22023, 42501), which sending it
  // again cannot change (a run now waits on a pending opening). Anything else still fails, so the opening stays pending.
  it('openRetry: true once the server opened the retry, false when it has none to open, and any other failure throws', async () => {
    const failing = (code?: string) => Object.assign(new Error('save'), code === undefined ? {} : { code });
    const answer = (failure?: Error) => {
      const calls: unknown[][] = [];
      const rpc = (name: string, args: Record<string, unknown>) => { calls.push([name, args]); return failure ? Promise.reject(failure) : Promise.resolve({}); };
      return { calls, rpc };
    };
    const now = answer();
    expect(await openRetry(now.rpc, 'lesson-1')).toBe(true);
    expect(now.calls).toEqual([['start_lesson_retry', { p_lesson_id: 'lesson-1' }]]);
    for (const code of ['PGRST202', '42883', '22023', '42501']) expect(await openRetry(answer(failing(code)).rpc, 'lesson-1'), code).toBe(false);
    for (const code of ['PGRST301', '08006', '', undefined]) {
      const failure = failing(code);
      await expect(openRetry(answer(failure).rpc, 'lesson-1'), String(code)).rejects.toBe(failure);
    }
  });
});

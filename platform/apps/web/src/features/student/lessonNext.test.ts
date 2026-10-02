import { readFileSync } from 'node:fs';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as auth from '../auth/AuthProvider';
import { studentEn } from '../../i18n/student.en';
import { studentTh } from '../../i18n/student.th';
import * as courseMap from './courseMap';
import * as highlights from './highlights';
import { LessonCelebration, LessonFinished } from './LessonCelebration';
import { StudentHome } from './StudentHome';
import type { CourseMap, FinishNext, LessonState, MapLesson } from './courseMapModel';

// The next step after a finished lesson (the Owner's finding on the preview, 2 Oct; Relief 10:46, GPT 10:48 acceptance
// notes). The rule itself is in courseMapModel.test.ts. Synthetic values only.
const award = { completed: true, alreadyCompleted: false, xpAwarded: 50, totalXp: 50, level: 1 };
const lesson = (id: string, state: LessonState): MapLesson => ({ id, slug: id, title: { en: id, th: id }, courseId: 'luau', moduleId: 'unit-1', sortOrder: Number(id.slice(-1)), state });
const render = (element: ReactElement, url = '/learn/lesson/lesson-1') => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [url] }, element));
const banner = (t: typeof studentEn, next?: FinishNext, classId?: string) => render(createElement(LessonCelebration, { award, t, name: null, next, classId }));
const reopened = (state: 'mastered' | 'completed', t: typeof studentEn, next?: FinishNext) => render(createElement(LessonFinished, { state, t, next }));
const links = (html: string) => [...html.matchAll(/<a ([^>]*)>([^<]*)<\/a>/g)].map(([, attrs, text]) => ({ href: attrs!.match(/href="([^"]*)"/)?.[1], primary: /class="lesson-next"/.test(attrs!), text }));
const world = (t: typeof studentEn) => ({ href: '/learn/world', primary: false, text: `${t.visitWorld} →` });

describe('the finish banner’s next step', () => {
  const next: FinishNext = { kind: 'next', lesson: lesson('lesson-2', 'ready') };
  it('the copy, word for word in both languages', () => {
    expect([studentEn.nextLesson, studentEn.nextWaiting, studentEn.allDone, studentEn.backToLessons]).toEqual(['Next lesson', 'More lessons open when your teacher is ready.', 'You finished every open lesson!', 'Back to my lessons']);
    expect([studentTh.nextLesson, studentTh.nextWaiting, studentTh.allDone, studentTh.backToLessons]).toEqual(['บทเรียนถัดไป', 'บทเรียนต่อไปจะเปิดเมื่อคุณครูพร้อม', 'เรียนครบทุกบทที่เปิดแล้ว!', 'กลับไปที่บทเรียนของฉัน']);
  });
  it('“Next lesson →” first, opening the next lesson; the world link stays, second', () => {
    for (const t of [studentEn, studentTh]) {
      const html = banner(t, next);
      expect(links(html)).toEqual([{ href: '/learn/lesson/lesson-2', primary: true, text: `${t.nextLesson} →` }, world(t)]);
      expect(html).not.toContain('lesson-celebration-note');
    }
  });
  it('with none open while a lesson is still locked: says more are coming, and goes back to the lessons', () => {
    for (const t of [studentEn, studentTh]) {
      const html = banner(t, { kind: 'waiting' });
      expect(html).toContain(`<span class="lesson-celebration-note">${t.nextWaiting}</span>`);
      expect(html).not.toContain(t.allDone);
      expect(links(html)).toEqual([{ href: '/learn/courses', primary: true, text: t.backToLessons }, world(t)]);
    }
  });
  it('all done: the all-done line, and back to the lessons', () => {
    for (const t of [studentEn, studentTh]) {
      const html = banner(t, { kind: 'allDone' });
      expect(html).toContain(`<span class="lesson-celebration-note">${t.allDone}</span>`);
      expect(html).not.toContain(t.nextWaiting);
      expect(links(html)).toEqual([{ href: '/learn/courses', primary: true, text: t.backToLessons }, world(t)]);
    }
  });
  it('before the map is there: the world link only, as before', () => {
    for (const t of [studentEn, studentTh]) for (const html of [banner(t), banner(t, { kind: 'unknown' })]) {
      expect(links(html)).toEqual([world(t)]);
      expect(html).not.toContain('lesson-celebration-note');
    }
  });
  it('keeps the class picked on the course map in its links', () => {
    expect(links(banner(studentEn, next, 'class-b'))[0]!.href).toBe('/learn/lesson/lesson-2?class=class-b');
    expect(links(banner(studentEn, { kind: 'waiting' }, 'class-b'))[0]!.href).toBe('/learn/courses?class=class-b');
    expect(links(banner(studentEn, { kind: 'allDone' }, 'class-b'))[0]!.href).toBe('/learn/courses?class=class-b');
  });
  it('the praise is one live region that is not atomic: the next step, arriving later, is read out without the praise again', () => {
    expect(banner(studentEn, next)).toContain('<div class="lesson-celebration" role="status" aria-atomic="false">');
  });
  it('a finished lesson opened again: its state and the same next step, with no praise, XP or live region', () => {
    for (const t of [studentEn, studentTh]) {
      const mastered = reopened('mastered', t, next);
      expect(mastered).toContain(`<div class="lesson-celebration" data-kind="finished">`);
      expect(mastered).toContain(`<span class="lesson-celebration-text">${t.stateMastered}</span>`);
      expect(mastered).not.toContain('role="status"');
      expect(mastered).not.toContain('XP');
      expect(links(mastered)).toEqual([{ href: '/learn/lesson/lesson-2', primary: true, text: `${t.nextLesson} →` }, world(t)]);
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
  const page = (url: string, classCount = 2) => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({ locale: 'en', status: 'ready', session: { user: { id: 'synthetic-student' } }, profile: { display_name: null }, student: null, roles: ['student'] } as unknown as ReturnType<typeof auth.useAuth>);
    vi.spyOn(courseMap, 'useCourseMap').mockReturnValue({ isPending: false, isError: false, data: map(classCount) } as unknown as ReturnType<typeof courseMap.useCourseMap>);
    vi.spyOn(highlights, 'useHighlights').mockReturnValue({ data: undefined } as unknown as ReturnType<typeof highlights.useHighlights>);
    const html = render(createElement(StudentHome, { courseList: true }), url);
    return { html, hrefs: [...html.matchAll(/href="([^"]*)"/g)].map(([, href]) => href!.replaceAll('&amp;', '&')) };
  };
  it('a picked class (?class=) goes into its lesson links and unit tabs, so the lesson’s next step stays in that class', () => {
    const { html, hrefs } = page('/learn/courses?class=class-b');
    expect(html).toContain('<option value="class-b" selected="">');
    expect(hrefs).toEqual(['/learn/courses?class=class-b', '/learn/courses?unit=unit-1&class=class-b', '/learn/lesson/lesson-1?class=class-b', '/learn/lesson/lesson-2?class=class-b']);
  });
  it('the picked class’s own unlocks: a lesson locked in that class has no link', () => {
    expect(page('/learn/courses?class=class-a').hrefs).toEqual(['/learn/courses?class=class-a', '/learn/courses?unit=unit-1&class=class-a', '/learn/lesson/lesson-1?class=class-a']);
  });
  it('no class in the links for every class, an unknown class, or a student with one class here', () => {
    for (const [url, classes] of [['/learn/courses', 2], ['/learn/courses?class=class-z', 2], ['/learn/courses?class=class-a', 1]] as const) {
      expect(page(url, classes).hrefs, url).toEqual(['/learn/courses', '/learn/courses?unit=unit-1', '/learn/lesson/lesson-1', '/learn/lesson/lesson-2']);
    }
  });
});

describe('wiring by source: the lesson page (it needs a browser and a backend to click through; Relief’s deck shows it live)', () => {
  const page = readFileSync(new URL('./LessonPage.tsx', import.meta.url), 'utf8');
  it('asks for the course map only once the lesson is finished, on this visit or before', () => {
    expect(page).toContain("const finishedAs = saved.progress?.status === 'completed' ? (saved.progress.answer_revealed ? 'completed' : 'mastered') : null;");
    expect(page).toContain('const map = useCourseMap({ enabled: !!award || !!finishedAs });');
  });
  it('after a finish on this visit, uses only a map loaded since then, refreshed together with the summary', () => {
    expect(page).toContain('if(mounted.current){setDoneAt(Date.now());setAward(response);}');
    expect(page).toContain('const fresh = freshMap(map, award ? doneAt : 0);');
    expect(page).toContain("await Promise.all([queries.invalidateQueries({queryKey:['student-summary',user]}),queries.invalidateQueries({queryKey:['student-lessons',user]})]);");
  });
  it('looks in the picked class and keeps it in every link back to the map', () => {
    expect(page).toContain("const picked = params.get('class') ?? '';");
    expect(page).toContain("const scope = fresh ? finishScope(fresh, picked, saved.id) : { lessons: undefined, classId: '' };");
    expect(page).toContain('const next = finishNext(scope.lessons, saved.id);');
    expect(page).toContain('<Link to={mapLink(picked)}><ArrowLeft size={18}/>{t.myLessons}</Link>');
  });
  it('the praise and next step after a finish; the state and next step for a lesson finished before', () => {
    expect(page).toContain('{award ? <LessonCelebration award={award} t={t} name={auth.profile?.display_name} next={next} classId={scope.classId}/> : finishedAs && <LessonFinished state={finishedAs} t={t} next={next} classId={scope.classId}/>}');
  });
});

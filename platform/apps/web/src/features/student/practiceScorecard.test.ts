import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { practicePapers, practiceQuestions } from '@algorithmics/posn/catalog';
import * as auth from '../auth/AuthProvider';
import { studentEn } from '../../i18n/student.en';
import { studentTh } from '../../i18n/student.th';
import * as courseMap from './courseMap';
import type { CourseMap, LessonState, MapLesson } from './courseMapModel';
import * as highlights from './highlights';
import { PracticePapers } from './PracticePapers';
import { practicePoints, practiceScorecard, type PaperScore } from './practiceScorecard';
import { StudentHome } from './StudentHome';

// The POSN practice scorecard (the Owner's idea 5, 5 Oct): full practice points for a question passed without the
// answer shown, half after "Show one answer", none otherwise; totals from our own lessons on the map only. The lesson
// slugs are the real shipped ones (their points come from the catalog, which practice.test.ts checks against the
// lessons); every learner, class and state is synthetic.
const lesson = (slug: string, state: LessonState): MapLesson => ({ id: `id-${slug}`, slug, title: { en: slug, th: slug }, courseId: 'posn', moduleId: 'posn-loops', sortOrder: 1, state });
const row = (score: PaperScore) => `${score.paper.id} ${score.passed}/${score.questions} ${score.earned}/${score.possible}${score.complete ? ' complete' : ''}`;
const card = (slugs: [string, LessonState][]) => practiceScorecard(slugs.map(([slug, state]) => lesson(slug, state))).map(row);

describe('the practice points of a paper', () => {
  it('full points when passed on one’s own (mastered), half after the answer was shown (completed), none before a pass', () => {
    // 2560: Q1 1 point, Q2 1, Q3 1, Q4 4, Q9 2.
    expect(card([['posn-2560-q1', 'mastered'], ['posn-2560-q2', 'completed'], ['posn-2560-q3', 'current'], ['posn-2560-q4', 'locked'], ['posn-2560-q9', 'ready']]))
      .toEqual(['theory2560 2/5 1.5/9']);
    expect(card([['posn-2560-q4', 'mastered']])).toEqual(['theory2560 1/1 4/4 complete']);
    expect(card([['posn-2560-q4', 'completed']])).toEqual(['theory2560 1/1 2/4 complete']);
    for (const state of ['current', 'ready', 'locked'] as const) expect(card([['posn-2560-q4', state]]), state).toEqual(['theory2560 0/1 0/4']);
  });
  it('the official paper total never counts: only the points of our questions on the map', () => {
    // The 2561 paper is worth 30; its one question here (Q5) is worth 6.
    expect(card([['posn-2561-q5', 'mastered']])).toEqual(['theory2561 1/1 6/6 complete']);
  });
  it('a half stays a half, also of a half point (2565 Q3 is worth 3.5)', () => {
    expect(card([['posn-2565-q3', 'completed']])).toEqual(['theory2565 1/1 1.75/3.5 complete']);
    expect(card([['posn-2566m-q3', 'completed'], ['posn-2566m-q4', 'mastered']])).toEqual(['theory2566m 2/2 4.5/6 complete']);
  });
  it('complete only when every question of the paper on the map is passed, locked ones included', () => {
    expect(card([['posn-2562-q2', 'mastered'], ['posn-2562-q3', 'completed'], ['posn-2562-q8', 'locked']])).toEqual(['theory2562 2/3 7/12']);
    expect(card([['posn-2562-q2', 'mastered'], ['posn-2562-q3', 'completed'], ['posn-2562-q8', 'mastered']])).toEqual(['theory2562 3/3 9/12 complete']);
  });
  it('a lesson the catalog does not know is ignored (Luau, another course, an unknown POSN slug, an inherited key)', () => {
    expect(card([['luau-foundations-1', 'mastered'], ['posn-2599-q1', 'mastered'], ['toString', 'mastered'], ['__proto__', 'mastered']])).toEqual([]);
    expect(card([['luau-foundations-1', 'mastered'], ['posn-2563-q2', 'ready']])).toEqual(['theory2563 0/1 0/6']);
  });
  it('a paper with no question on the map is not shown; a slug listed twice counts once, at its best state', () => {
    expect(card([])).toEqual([]);
    expect(card([['posn-2563-q3', 'ready']]).map(text => text.split(' ')[0])).toEqual(['theory2563']);
    expect(card([['posn-2563-q3', 'completed'], ['posn-2563-q3', 'mastered'], ['posn-2563-q3', 'locked']])).toEqual(['theory2563 1/1 6/6 complete']);
  });
  it('papers in year order, then by English name (end-of-camp 2566 before the 2566 midterm), whatever the map order', () => {
    const every = Object.keys(practiceQuestions).reverse().map(slug => lesson(slug, 'ready'));
    expect(practiceScorecard(every).map(score => score.paper.id))
      .toEqual(['theory2560', 'theory2561', 'theory2562', 'theory2563', 'theory2564', 'theory2565', 'endcamp2566', 'theory2566m', 'theory2567m', 'posn1-68']);
    expect(practiceScorecard(every).map(score => score.paper.id)).toEqual(practicePapers.map(paper => paper.id));
  });
  it('every shipped question passed on one’s own: each paper complete at its full total of our points', () => {
    const all = practiceScorecard(Object.keys(practiceQuestions).map(slug => lesson(slug, 'mastered')));
    expect(all.every(score => score.complete && score.earned === score.possible)).toBe(true);
    expect(all.reduce((sum, score) => sum + score.questions, 0)).toBe(38);
  });
  it('points are written as they are: whole numbers plain, halves and quarters as decimals, never rounded away', () => {
    expect([0, 4, 4.5, 1.75, 0.5, 12].map(practicePoints)).toEqual(['0', '4', '4.5', '1.75', '0.5', '12']);
  });
});

const render = (lessons: MapLesson[], t = studentEn, locale: 'en' | 'th' = 'en') => renderToStaticMarkup(createElement(PracticePapers, { lessons, t, locale }));
const cards = (html: string) => [...html.matchAll(/<li class="practice-paper"( data-complete="true")?><h3>([^<]*)<\/h3><p class="practice-paper-name">([^<]*)<\/p><p class="practice-paper-count">([^<]*)<\/p><p class="practice-paper-points">([^<]*)<\/p>[\s\S]*?<\/li>/g)]
  .map(([whole, complete, short, , count, points]) => `${short} | ${count} | ${points}${complete ? ' | stamp' : ''}${whole!.includes('practice-paper-stamp') ? ' (stamp shown)' : ''}`);
const sample = [lesson('posn-2561-q5', 'mastered'), lesson('posn-2566m-q3', 'completed'), lesson('posn-2566m-q4', 'mastered'), lesson('posn-2566m-q7', 'locked'), lesson('posn-2560-q1', 'completed'), lesson('luau-foundations-1', 'mastered')];

describe('the Practice papers section, in both languages', () => {
  it('one card per paper: its short name, questions passed and practice points (halves shown), the stamp when complete', () => {
    expect(cards(render(sample))).toEqual([
      'POSN 2560 | 1 of 1 question passed | 0.5 of 1 practice point | stamp (stamp shown)',
      'POSN 2561 | 1 of 1 question passed | 6 of 6 practice points | stamp (stamp shown)',
      'POSN 2566 midterm (unofficial translation) | 2 of 3 questions passed | 4.5 of 8 practice points',
    ]);
    expect(cards(render(sample, studentTh, 'th'))).toEqual([
      'สอวน. 2560 | ผ่าน 1 จาก 1 ข้อ | คะแนนฝึก 0.5 จาก 1 คะแนน | stamp (stamp shown)',
      'สอวน. 2561 | ผ่าน 1 จาก 1 ข้อ | คะแนนฝึก 6 จาก 6 คะแนน | stamp (stamp shown)',
      'สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ) | ผ่าน 2 จาก 3 ข้อ | คะแนนฝึก 4.5 จาก 8 คะแนน',
    ]);
  });
  it('the paper’s own name under the short one', () => {
    expect(render(sample)).toContain('<p class="practice-paper-name">POSN Computer Olympiad camp 1/2561 theory paper</p>');
    expect(render(sample, studentTh, 'th')).toContain('<p class="practice-paper-name">ข้อสอบภาคทฤษฎี คอมพิวเตอร์โอลิมปิก สอวน. ค่ายที่ 1/2561</p>');
  });
  it('the rule said once, above the cards: full points without “Show one answer” (hints are fine), half after it, what a card counts, not the official score', () => {
    for (const [t, locale] of [[studentEn, 'en'], [studentTh, 'th']] as const) {
      const html = render(sample, t, locale);
      expect(html.split(t.practiceNote)).toHaveLength(2);
      expect(html.indexOf(t.practiceNote)).toBeLessThan(html.indexOf('<ul>'));
      expect(html).toContain(`<section class="practice-papers" aria-labelledby="practice-papers-title"><header><h2 id="practice-papers-title">${t.practiceTitle}</h2>`);
    }
    // Relief's P3s: keyed to the one button that halves the points, as the lesson names it (posn copy.ts showAnswer), with
    // hints said to be free; and each card's scope (the lessons here, every unit), so a stamp never reads as the whole paper.
    expect(studentEn.practiceNote).toBe('Pass a question without pressing “Show one answer” to get full practice points. Hints are fine. Pass it after “Show one answer” and you get half. Each card counts only the questions from its own paper, from every unit here. Practice points are just for practice. They are not a real exam score.');
    expect(studentTh.practiceNote).toBe('ข้อไหนทำผ่านโดยไม่กด “ดูตัวอย่างคำตอบ” จะได้คะแนนฝึกเต็ม (ใช้คำใบ้ได้นะ) ถ้าผ่านหลังกด “ดูตัวอย่างคำตอบ” จะได้ครึ่งเดียว การ์ดแต่ละใบนับเฉพาะข้อจากชุดข้อสอบของการ์ดนั้น จากทุกหน่วยในนี้ คะแนนฝึกมีไว้ฝึกเท่านั้น ไม่ใช่คะแนนสอบจริง');
    expect(studentTh.practiceComplete, 'every question here, not the whole official paper').toBe('ฝึกครบทุกข้อที่มีแล้ว');
  });
  it('the stamp is an icon with its words; the bar is decoration at the share of points earned', () => {
    const html = render(sample);
    expect(html.match(/practice-paper-stamp/g)).toHaveLength(2);
    expect(html).toMatch(/<p class="practice-paper-stamp"><svg[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg>Practice paper complete<\/p>/);
    expect(render(sample, studentTh, 'th')).toContain('</svg>ฝึกครบทุกข้อที่มีแล้ว</p>');
    expect(html).toContain('<span class="practice-paper-bar" aria-hidden="true"><span style="--progress:0.5625"></span></span>');
    expect(html).toContain('<span class="practice-paper-bar" aria-hidden="true"><span style="--progress:1"></span></span>');
    for (const svg of html.match(/<svg[^>]*>/g)!) expect(svg).toContain('aria-hidden="true"');
  });
  it('nothing at all when the map has no POSN lesson', () => {
    expect(render([lesson('luau-foundations-1', 'mastered')])).toBe('');
    expect(render([])).toBe('');
  });
});

describe('the learner’s lessons page', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const map = (lessons: MapLesson[], byClass = new Map<string, MapLesson[]>()): CourseMap => ({
    classes: [{ id: 'class-a', name: 'Synthetic class A', courseIds: ['posn'] }, { id: 'class-b', name: 'Synthetic class B', courseIds: ['posn'] }],
    elsewhere: [], courses: [{ id: 'posn', slug: 'posn', title: { en: 'POSN' } }],
    modules: [{ id: 'posn-loops', courseId: 'posn', title: { en: 'Loops' }, sortOrder: 1 }, { id: 'posn-nested', courseId: 'posn', title: { en: 'Nested loops' }, sortOrder: 2 }],
    lessons, byClass,
  });
  const page = (query: Partial<ReturnType<typeof courseMap.useCourseMap>>, url = '/learn/courses', locale: 'en' | 'th' = 'en') => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({ locale, status: 'ready', session: { user: { id: 'synthetic-student' } }, profile: { display_name: null }, student: null, roles: ['student'] } as unknown as ReturnType<typeof auth.useAuth>);
    vi.spyOn(courseMap, 'useCourseMap').mockReturnValue(query as ReturnType<typeof courseMap.useCourseMap>);
    vi.spyOn(highlights, 'useHighlights').mockReturnValue({ data: undefined } as unknown as ReturnType<typeof highlights.useHighlights>);
    return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [url] }, createElement(StudentHome, { courseList: true })));
  };
  const nested = { ...lesson('posn-2561-q5', 'mastered'), moduleId: 'posn-nested' };
  it('the section under the lessons, counting every unit of the paper even when one unit is picked', () => {
    const html = page({ isPending: false, isError: false, data: map([lesson('posn-2560-q1', 'mastered'), nested]) }, '/learn/courses?unit=posn-loops&view=3d');
    expect(html.indexOf('lesson-grid')).toBeLessThan(html.indexOf('practice-papers'));
    expect(cards(html).map(text => text.split(' | ')[0])).toEqual(['POSN 2560', 'POSN 2561']);
    // Relief's P3: after the unit's region (labelled by the unit's name), not inside it, since it counts every unit.
    const unit = html.slice(html.indexOf('<section class="course-map-unit" aria-labelledby="unit-heading">'), html.indexOf('<section class="practice-papers"'));
    // The unit heading takes focus when a unit opens (tabindex -1).
    expect(unit).toContain('<h2 tabindex="-1" id="unit-heading">Loops</h2>');
    expect(unit.split('<section').length, 'the unit region is closed before the scorecard opens').toBe(unit.split('</section>').length);
    expect(html).toContain('<div class="course-map-main"><nav class="course-selection-bar"');
    expect(html.indexOf('class="island-chart"')).toBeLessThan(html.indexOf('class="course-map-unit"'));
  });
  it('the class picked on the map: only that class’s lessons count', () => {
    const data = map([lesson('posn-2560-q1', 'mastered'), lesson('posn-2560-q2', 'ready')], new Map([['class-a', [lesson('posn-2560-q1', 'locked')]], ['class-b', [lesson('posn-2560-q1', 'mastered'), lesson('posn-2560-q2', 'ready')]]]));
    expect(cards(page({ isPending: false, isError: false, data }, '/learn/courses?course=posn&class=class-a'))).toEqual(['POSN 2560 | 0 of 1 question passed | 0 of 1 practice point']);
    expect(cards(page({ isPending: false, isError: false, data }, '/learn/courses?course=posn&class=class-b'))).toEqual(['POSN 2560 | 1 of 2 questions passed | 1 of 2 practice points']);
  });
  it('in Thai too', () => {
    expect(cards(page({ isPending: false, isError: false, data: map([lesson('posn-2560-q1', 'completed')]) }, '/learn/courses?course=posn', 'th'))).toEqual(['สอวน. 2560 | ผ่าน 1 จาก 1 ข้อ | คะแนนฝึก 0.5 จาก 1 คะแนน | stamp (stamp shown)']);
  });
  it.each(['en', 'th'] as const)('while the map loads, and when it fails: loading and retry states, no guessed scorecard (%s)', locale => {
    const t = locale === 'en' ? studentEn : studentTh;
    const pending = page({ isPending: true, isError: false, data: undefined }, '/learn/courses', locale);
    expect(pending).toContain('role="status"'); expect(pending).toContain(t.loading);
    expect(pending).not.toContain('practice-papers'); expect(pending).not.toContain('island-chart');
    const failed = page({ isPending: false, isError: true, data: undefined, refetch: vi.fn() as never }, '/learn/courses', locale);
    expect(failed).toContain('role="alert"');
    expect(failed).toContain(t.loadError); expect(failed).toContain(`<button>${t.tryAgain}</button>`);
    expect(failed).not.toContain('practice-papers');
    expect(failed).not.toContain('island-chart');
  });
  it('a map with only Luau lessons shows no section', () => {
    const luau = { ...lesson('luau-foundations-1', 'mastered'), courseId: 'posn' };
    expect(page({ isPending: false, isError: false, data: map([luau]) })).not.toContain('practice-papers');
  });
});

describe('the scorecard stays light and in the theme', () => {
  it('the app reads the paper facts from the POSN catalog entry, never the lesson package', () => {
    for (const file of ['./practiceScorecard.ts', './PracticePapers.tsx']) {
      expect(readFileSync(new URL(file, import.meta.url), 'utf8'), file).not.toMatch(/from '@algorithmics\/posn'/);
    }
    expect(readFileSync(new URL('./practiceScorecard.ts', import.meta.url), 'utf8')).toContain("from '@algorithmics/posn/catalog';");
  });
  const css = readFileSync(new URL('./student.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const block = css.slice(css.indexOf('/* The POSN practice scorecard'), css.indexOf('/* Owner 28 Sep: more fun'));
  it('theme tokens only (no raw colour), no focus rule of its own, cards in a grid that stacks on a phone', () => {
    expect(block.length).toBeGreaterThan(200);
    expect(block.match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi)).toBeNull();
    expect(block).not.toContain(':focus');
    expect(block).toContain('.practice-papers ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:14px}');
    expect(block).toContain('.practice-paper{display:grid;gap:6px;align-content:start;min-width:0;');
    expect(block).toContain('.practice-paper-bar span{display:block;height:100%;background:var(--color-primary);transform-origin:left center;transform:scaleX(var(--progress))}');
  });
  it('the unit heading keeps its size now that the unit region sits inside the main column', () => {
    expect(css).toContain('.course-map-unit>h2{margin:0;font-size:clamp(22px,2.4vw,30px)}');
    expect(css).not.toContain('.course-map-main>h2');
  });
});

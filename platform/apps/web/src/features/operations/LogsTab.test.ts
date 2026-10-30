import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../auth/AuthProvider';
import { LogForm } from './LogsTab';
import type { OpsData } from './useOps';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';
import { reportsEn } from '../../i18n/reports.en';

// Tables the form reads beyond the roster; useOps always loads them, empty or not.
const tables = Object.fromEntries(['lessons', 'class_courses', 'courses', 'modules', 'sessions', 'teaching_logs'].map((t) => [t, []]));

// Exercise the actual form's initial render with persisted server records, not a replica model.
describe('saved teaching log form', () => {
  const existing = { id: 'log', updated_at: 'saved', status: 'draft', guests: 2, lessons: ['find-the-platform'], note: 'Synthetic note' };
  const data = {
    ...tables,
    classes: [{ id: 'class', needs_admin_review: false }],
    class_members: [{ class_id: 'class', student_id: 'present', joined_at: '1999-01-01T00:00:00Z' }, { class_id: 'class', student_id: 'absent', joined_at: '1999-01-01T00:00:00Z' }],
    attendance: [{ log_id: 'log', student_id: 'present', present: true }, { log_id: 'log', student_id: 'absent', present: false }],
    profiles: [{ id: 'present', display_name: 'Demo Present' }, { id: 'absent', display_name: 'Demo Absent' }],
  } as unknown as OpsData;
  const render = (log = existing) => renderToStaticMarkup(createElement(AuthProvider, { locale: 'en', children:
    createElement(LogForm, { session: { id: 'session', class_id: 'class', ends_at: '1999-01-02T04:00:00Z' }, data, existing: log, title: 'Synthetic class', run: async () => true }) }));
  it('restores each saved attendance state rather than clearing the roster', () => {
    const html = render();
    expect(html).toMatch(/name="present"[^>]*checked=""[^>]*value="present"/);
    const absent = html.match(/<input[^>]*value="absent"[^>]*>/)?.[0];
    expect(absent).toBeDefined();
    expect(absent).not.toContain('checked');
  });
  it('restores the explicit guest count and existing lesson/note content', () => {
    const html = render();
    expect(html).toMatch(/name="guests"[^>]*value="2"/);
    expect(html).toContain('find-the-platform');
    expect(html).toContain('Synthetic note');
    // Optional local Owner evidence uses markup from the actual component, with synthetic records.
    if (process.env.OPS_REVIEW_DIR) {
      mkdirSync(process.env.OPS_REVIEW_DIR,{recursive:true});
      const css=readFileSync(new URL('./operations.css',import.meta.url),'utf8');
      writeFileSync(join(process.env.OPS_REVIEW_DIR,'saved-draft.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Saved draft rendering</title><style>:root{--ink:#231438;--muted:#6b6180;--accent:#663bc4;--line:#e4def0;--paper:#fff;--soft:#f3effb;--surface:#fff;font:16px system-ui}body{margin:24px;background:#faf8fe}main{max-width:900px;margin:auto}button,input,textarea{font:inherit}input,textarea{box-sizing:border-box;max-width:100%}${css}</style><main><a href="index.html">Review results</a><h1>Saved teaching draft</h1><p>Actual form rendering with synthetic records. Open the summary below: Demo Present should be checked, Demo Absent unchecked, guests2. Preview only: saving requires the pending operations integration.</p>${html}</main></html>`);
    }
  });
});

describe('R10: per-pupil comments (MIGRATION_PLAN 7.6)', () => {
  const data = {
    ...tables,
    classes: [{ id: 'class', needs_admin_review: false }],
    class_members: [{ class_id: 'class', student_id: 'p1', joined_at: '1999-01-01T00:00:00Z' }, { class_id: 'class', student_id: 'p2', joined_at: '1999-01-01T00:00:00Z' }],
    attendance: [{ log_id: 'log', student_id: 'p1', present: true, comment: 'Synthetic comment one' }, { log_id: 'log', student_id: 'p2', present: true, comment: '' }],
    profiles: [{ id: 'p1', display_name: 'Demo One' }, { id: 'p2', display_name: 'Demo Two' }],
  } as unknown as OpsData;
  const render = (existing?: Record<string, unknown>) => renderToStaticMarkup(createElement(AuthProvider, { locale: 'en', children:
    createElement(LogForm, { session: { id: 'session', class_id: 'class', ends_at: '1999-01-02T04:00:00Z' }, data, existing, title: 'Synthetic class', run: async () => true }) }));
  it("gives each pupil a labelled comment box under the reminder, starting from the saved comment", () => {
    const html = render({ id: 'log', updated_at: 'saved', status: 'draft', guests: 0, lessons: [], note: '' });
    expect(html).toContain(opsEn.pupilComments);
    // The markup escapes the apostrophe of "school's".
    expect(html).toContain(opsEn.pupilCommentsHelp.replaceAll("'", '&#x27;'));
    expect(html).toMatch(/<details class="ops-panel report-comments" open="">/);
    // Each box is named 'Comment on {name}', apart from the pupil's attendance box (Claude 07:10 R10 P3).
    expect(html).toMatch(/Comment on Demo One<textarea name="comment-p1"[^>]*maxLength="1000"[^>]*>Synthetic comment one<\/textarea>/);
    expect(html).toMatch(/Comment on Demo Two<textarea name="comment-p2"[^>]*><\/textarea>/);
    const help = /<p class="ops-muted" id="([^"]+)">/.exec(html)?.[1];
    expect(help).toBeTruthy();
    expect(html).toContain(`aria-describedby="${help}"`);
  });
  it('gives the reminder and names the boxes in Thai too (Claude 09:04 P3 #7, #10)', () => {
    const html = renderToStaticMarkup(createElement(AuthProvider, { locale: 'th', children:
      createElement(LogForm, { session: { id: 'session', class_id: 'class', ends_at: '1999-01-02T04:00:00Z' }, data, existing: undefined, title: 'Synthetic class', run: async () => true }) }));
    expect(html).toContain(opsTh.pupilComments);
    expect(html).toContain(opsTh.pupilCommentsHelp);
    expect(html).toMatch(/ความเห็นเกี่ยวกับ Demo One<textarea name="comment-p1"/);
  });
  it('the reminder names who sees the comments and every kind of detail never to write, in both languages (Claude 09:04 P3 #10)', () => {
    for (const phrase of ["Only you and the school's admins", 'health', 'disability', 'family', 'surnames', 'phone numbers', 'LINE IDs', 'addresses'])
      expect(opsEn.pupilCommentsHelp, phrase).toContain(phrase);
    for (const phrase of ['เฉพาะคุณและผู้ดูแลระบบของโรงเรียน', 'สุขภาพ', 'ความพิการ', 'ครอบครัว', 'นามสกุล', 'เบอร์โทร', 'ไอดีไลน์', 'ที่อยู่'])
      expect(opsTh.pupilCommentsHelp, phrase).toContain(phrase);
  });
  it('keeps the comments closed for a new report', () => {
    const html = render();
    expect(html).toContain('<details class="ops-panel report-comments">');
    expect(html).toContain('name="comment-p1"');
  });
});

describe('step 1: attendance starts unticked and warns about an unpaid meeting', () => {
  const data = {
    ...tables,
    classes: [{ id: 'class', needs_admin_review: false }],
    class_members: [{ class_id: 'class', student_id: 'p1', joined_at: '1999-01-01T00:00:00Z' }],
    attendance: [{ log_id: 'log', student_id: 'p1', present: true }],
    profiles: [{ id: 'p1', display_name: 'Demo One' }],
  } as unknown as OpsData;
  const render = (existing?: Record<string, unknown>) => renderToStaticMarkup(createElement(AuthProvider, { locale: 'en', children:
    createElement(LogForm, { session: { id: 'session', class_id: 'class', ends_at: '1999-01-02T04:00:00Z' }, data, existing, title: 'Synthetic class', run: async () => true }) }));
  it('ticks nobody for a new report and says a meeting with nobody present is not paid', () => {
    const html = render();
    expect(html).not.toMatch(/name="present"[^>]*checked/);
    expect(html).toContain(reportsEn.nobodyPresent);
    expect(html).toContain(reportsEn.presentCount.replace('{n}', '0').replace('{total}', '1'));
    expect(html).toContain(`>${reportsEn.allPresent}</button>`);
  });
  it('drops the warning once a saved report has someone present', () => {
    const html = render({ id: 'log', updated_at: 'saved', status: 'draft', guests: 0, lessons: [], note: '' });
    expect(html).toMatch(/name="present"[^>]*checked/);
    expect(html).not.toContain(reportsEn.nobodyPresent);
  });
  it('keeps the staff note and the parent feedback in two separately labelled boxes', () => {
    const html = render({ id: 'log', updated_at: 'saved', status: 'draft', guests: 0, lessons: [], note: 'Synthetic staff note', parent_feedback: 'Synthetic class feedback' });
    expect(html).toMatch(/<textarea name="note"[^>]*>Synthetic staff note<\/textarea>/);
    expect(html).toMatch(/<textarea name="parent_feedback"[^>]*>Synthetic class feedback<\/textarea>/);
    expect(html).toContain(opsEn.note);
    expect(html).toContain(reportsEn.parentFeedback);
  });
});

describe('card 1: lessons taught as chips', () => {
  const lesson = (n: number) => ({ id: `id-${n}`, course_id: 'course', module_id: 'module', slug: `m1l${n}`, sort_order: n, title: { en: `Synthetic topic ${n}`, th: `หัวข้อสมมุติ ${n}` } });
  const data = {
    ...tables,
    classes: [{ id: 'class', needs_admin_review: false }], class_members: [], attendance: [], profiles: [],
    lessons: [lesson(1), lesson(2), lesson(3)], courses: [{ id: 'course', slug: 'course', title: { en: 'Synthetic course' } }], modules: [{ id: 'module', sort_order: 1 }],
    class_courses: [{ class_id: 'class', course_id: 'course' }],
    sessions: [{ id: 'before', class_id: 'class', starts_at: '1999-01-01T03:00:00Z' }, { id: 'session', class_id: 'class', starts_at: '1999-01-02T03:00:00Z' }],
    teaching_logs: [{ id: 'old', session_id: 'before', lessons: ['m1l1'] }],
  } as unknown as OpsData;
  const render = (existing?: Record<string, unknown>, patch: Record<string, unknown> = {}) => renderToStaticMarkup(createElement(AuthProvider, { locale: 'en', children:
    createElement(LogForm, { session: { id: 'session', class_id: 'class', starts_at: '1999-01-02T03:00:00Z', ends_at: '1999-01-02T04:00:00Z' }, data: { ...data, ...patch } as OpsData, existing, title: 'Synthetic class', run: async () => true }) }));
  const source = readFileSync(new URL('./LogsTab.tsx', import.meta.url), 'utf8');
  it('ticks the next lesson for a new report and keeps a free-text box for others', () => {
    const html = render();
    expect(html).toContain(`<legend>${reportsEn.lessonsLegend}</legend>`);
    expect(html).toContain(reportsEn.lessonsHelp);
    expect(html).toMatch(/name="lessons"[^>]*value="m1l2"[^>]*checked=""|name="lessons"[^>]*checked=""[^>]*value="m1l2"/);
    expect(html.match(/name="lessons"[^>]*checked/g)).toHaveLength(1);
    expect(html).toContain('Lesson 2</strong> Synthetic topic 2');
    expect(html).toMatch(/name="lessons-other"[^>]*value=""/);
  });
  it('restores a saved report: its chips ticked, unknown tokens in Other lessons', () => {
    const html = render({ id: 'log', updated_at: 'saved', status: 'draft', guests: 0, lessons: ['m1l3', 'M9L9'], note: '' });
    const box = (slug: string) => html.match(new RegExp(`<input[^>]*value="${slug}"[^>]*>`))?.[0] ?? '';
    expect(box('m1l3')).toContain('checked');
    expect(box('m1l2')).not.toContain('checked');
    expect(html).toMatch(/name="lessons-other"[^>]*value="M9L9"/);
    // Nothing was chosen for the teacher, so the "ticked for you" line is not shown.
    expect(html).not.toContain(reportsEn.lessonsHelp);
    expect(html).not.toContain('-lessons-help');
  });
  it('keeps the plain field for a class with no lessons linked and for an Algonova class', () => {
    for (const patch of [{ class_courses: [] }, { classes: [{ id: 'class', learning_platform: 'algonova' }] }]) {
      const html = render(undefined, patch);
      expect(html).not.toContain('report-lesson-chips');
      expect(html).toContain(opsEn.lessonsCovered);
      expect(html).toMatch(/name="lessons-other"/);
    }
  });
  it('labels each course group when the class has more than one course', () => {
    const html = render(undefined, {
      lessons: [lesson(1), { ...lesson(1), id: 'other-1', course_id: 'course2', module_id: 'module2' }],
      courses: [{ id: 'course', slug: 'course', title: { en: 'Synthetic course' } }, { id: 'course2', slug: 'course2', title: { en: 'Synthetic course two' } }],
      modules: [{ id: 'module', sort_order: 1 }, { id: 'module2', sort_order: 1 }],
      class_courses: [{ class_id: 'class', course_id: 'course' }, { class_id: 'class', course_id: 'course2' }],
    });
    expect(html.match(/role="group" aria-labelledby="[^"]+-course-\d"/g)).toHaveLength(2);
    expect(html).toMatch(/<p id="[^"]+-course-1" class="report-lesson-course">Synthetic course two<\/p>/);
    // Both courses use slug m1l1, so each chip saves its lesson id.
    expect(html).toMatch(/value="id-1"/);
    expect(html).toMatch(/value="other-1"/);
  });
  it('shows 7 lessons of a long course with "Show all", which moves focus to the first lesson it reveals', () => {
    const html = render(undefined, { lessons: Array.from({ length: 12 }, (_, i) => lesson(i + 1)) });
    expect(html.match(/name="lessons"/g)).toHaveLength(7);
    expect(html).toContain(reportsEn.showAllLessons.replace('{n}', '12'));
    expect(source).toMatch(/const first = chips\.find\(\(c\) => !shown\.has\(c\.token\)\)\?\.token;\s*setShowAll\(true\);/);
    expect(source).toContain('.find((box) => box.value === first)?.focus()');
  });
  it('re-suggests an untouched new report after a refetch, and keeps the teacher\'s own ticks', () => {
    expect(source).toContain('const chipsKey = heldKey ?? saved.ticked.join(\',\');');
    expect(source).toMatch(/<fieldset key=\{chipsKey\}[^>]*\s+onChange=\{\(\) => \{ if \(heldKey === null\) setHeldKey\(chipsKey\); \}\}>/);
  });
  it('stops a report naming more than 20 lessons before it reaches the server, with a message by the field', () => {
    const save = source.slice(source.indexOf('async function save('), source.indexOf('await action.perform('));
    expect(save).toContain('setTooMany(lessons.length > MAX_LESSONS);');
    expect(save).toContain('if (lessons.length > MAX_LESSONS) return;');
    expect(source.match(/\{tooMany && <(p|span) className="ops-flag" role="alert">\{reportCopy\.tooManyLessons/g)).toHaveLength(2);
    expect(reportsEn.tooManyLessons).toContain('{n}');
  });
});

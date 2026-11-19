import { describe, expect, it } from 'vitest';
import { classTime, lessonsFinished, nameInitial, summarizeChildren } from './childSummary';

// Synthetic rows only: two made-up children, no real names.
const kidA = { id: 'child-a', display_name: 'Demo Ready' };
const kidB = { id: 'child-b', display_name: ' ' };
const now = Date.parse('2026-11-14T08:00:00Z');

describe('child side summary', () => {
  it('counts finished lessons once each and picks the latest by finish time', () => {
    const progress = [
      { student_id: 'child-a', lesson_id: 'l1', status: 'completed', completed_at: '2026-11-01T10:00:00Z' },
      { student_id: 'child-a', lesson_id: 'l2', status: 'completed', completed_at: '2026-11-10T10:00:00Z' },
      { student_id: 'child-a', lesson_id: 'l2', status: 'completed', completed_at: '2026-11-03T10:00:00Z' },
      { student_id: 'child-a', lesson_id: 'l3', status: 'in_progress', completed_at: null },
      { student_id: 'child-b', lesson_id: 'l9', status: 'completed', completed_at: '2026-11-12T10:00:00Z' },
    ];
    expect(lessonsFinished(progress, 'child-a')).toEqual({ count: 2, latestLessonId: 'l2' });
    expect(lessonsFinished(progress, 'child-c')).toEqual({ count: 0, latestLessonId: null });
  });

  it('gives each child lessons done, the latest lesson in the parent’s language and the next class still to come', () => {
    const [a, b] = summarizeChildren({
      children: [kidA, kidB],
      progress: [{ student_id: 'child-a', lesson_id: 'l2', status: 'completed', completed_at: '2026-11-10T10:00:00Z' }],
      members: [{ student_id: 'child-a', class_id: 'c1' }, { student_id: 'child-a', class_id: 'c2' }, { student_id: 'child-b', class_id: 'c3' }],
      lessons: [{ id: 'l2', title: { en: 'Loops on the island', th: 'วนซ้ำบนเกาะ' } }],
      classes: [{ id: 'c1', name: 'HKICO Level 1' }, { id: 'c2', name: 'Python Sat' }],
      sessions: [
        { class_id: 'c1', starts_at: '2026-11-14T07:00:00Z' },  // already started: not next
        { class_id: 'c2', starts_at: '2026-11-21T03:00:00Z' },
        { class_id: 'c1', starts_at: '2026-11-15T03:00:00Z' },
        { class_id: 'c9', starts_at: '2026-11-14T09:00:00Z' },  // not this child's class
      ],
      locale: 'th',
      now,
    });
    expect(a).toEqual({ id: 'child-a', name: 'Demo Ready', initial: 'D', lessonsDone: 1, latestLesson: 'วนซ้ำบนเกาะ',
      nextClass: { className: 'HKICO Level 1', startsAt: '2026-11-15T03:00:00Z' } });
    expect(b).toEqual({ id: 'child-b', name: '', initial: '?', lessonsDone: 0, latestLesson: null, nextClass: null });
  });

  it('falls back to English, then to no title, when a lesson has no title in the parent’s language', () => {
    const base = { children: [kidA], members: [], classes: [], sessions: [], now,
      progress: [{ student_id: 'child-a', lesson_id: 'l1', status: 'completed', completed_at: '2026-11-10T10:00:00Z' }] };
    expect(summarizeChildren({ ...base, lessons: [{ id: 'l1', title: { en: 'Start here' } }], locale: 'th' })[0].latestLesson).toBe('Start here');
    expect(summarizeChildren({ ...base, lessons: [], locale: 'en' })[0].latestLesson).toBeNull();
  });

  it('takes the first letter a reader sees', () => {
    expect(nameInitial('demo')).toBe('D');
    expect(nameInitial('ใจดี')).toBe('ใ');
    expect(nameInitial('  ')).toBe('?');
  });

  it('writes the class time on the school’s clock (Bangkok), in each language', () => {
    const en = classTime('2026-11-21T03:00:00Z', 'en');
    expect(en).toContain('Sat');
    expect(en).toContain('21');
    expect(en).toContain('10:00');
    const th = classTime('2026-11-21T03:00:00Z', 'th');
    expect(th).toContain('10:00');
    expect(th).toMatch(/[฀-๿]/);
  });
});

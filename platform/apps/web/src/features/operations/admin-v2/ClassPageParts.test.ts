import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { opsEn } from '../../../i18n/ops.en';
import { opsTh } from '../../../i18n/ops.th';
import { changedAccess, LessonAccessList, MeetingsList, slotText, usualSlot } from './ClassPageParts';
import { classPageEn, classPageTh } from './class-page.i18n';

// Saturday 31 Oct 2026, 10:30 in Bangkok (UTC+7), and the same slot a week later.
const meeting = (id: string, starts: string, minutes = 90, extra = {}) =>
  ({ id, starts_at: starts, ends_at: new Date(Date.parse(starts) + minutes * 60_000).toISOString(), status: 'scheduled', ...extra });

describe('usualSlot (a4-classpage)', () => {
  it('reads the Bangkok weekday and time and picks the most used room', () => {
    const slot = usualSlot([
      meeting('a', '2026-10-31T03:30:00Z', 90, { room_id: 'pk3' }),
      meeting('b', '2026-11-07T03:30:00Z', 90, { room_id: 'pk3' }),
      meeting('c', '2026-11-14T03:30:00Z', 90, { room_id: 'pk1' }),
    ]);
    expect(slot).toMatchObject({ day: 6, start: '10:30', minutes: 90, room_id: 'pk3' });
    expect(slotText(slot!, [{ id: 'pk3', name: 'PK3' }], 'en')).toBe('Sat 10:30 · PK3');
  });
  it('takes the most common slot and skips cancelled meetings and impossible lengths', () => {
    const slot = usualSlot([
      meeting('a', '2026-10-31T03:30:00Z'),
      meeting('b', '2026-11-02T11:00:00Z', 60),
      meeting('c', '2026-11-09T11:00:00Z', 60),
      meeting('d', '2026-11-16T11:00:00Z', 60, { status: 'cancelled' }),
      meeting('e', '2026-11-16T11:00:00Z', 600),
      meeting('f', '2026-11-16T11:00:00Z', 600),
      meeting('g', '2026-11-16T11:00:00Z', 600),
    ]);
    expect(slot).toMatchObject({ day: 1, start: '18:00', minutes: 60 });
    expect(slot).not.toHaveProperty('room_id');
  });
  it('is null without a usable meeting', () => {
    expect(usualSlot([])).toBeNull();
    expect(usualSlot([meeting('a', '2026-10-31T03:30:00Z', 90, { status: 'cancelled' })])).toBeNull();
  });
});

describe('changedAccess', () => {
  it('lists only lessons whose chosen state differs from the saved one (no row means locked)', () => {
    const saved = (id: string) => (id === 'l1' ? 'open' : 'locked') as 'open' | 'locked';
    expect(changedAccess(new Map([['l1', 'open'], ['l2', 'locked'], ['l3', 'hidden'], ['l4', 'open']]), saved)).toEqual(['l3', 'l4']);
  });
});

// G9: the class page's empty states, in English and Thai.
describe('class page empty states (G9)', () => {
  const html = (node: ReactElement) => renderToStaticMarkup(createElement(MemoryRouter, null, node));
  const none = { sessions: [], teaching_logs: [], rooms: [], profiles: [] };
  it('says there are no meetings ahead and none in the past three months', () => {
    for (const [locale, pc] of [['en', classPageEn], ['th', classPageTh]] as const) {
      const out = html(createElement(MeetingsList, { data: none, classId: 'k1', admin: true, locale, now: Date.parse('2026-11-10T03:00:00Z') }));
      expect(out).toContain(pc.noComing);
      expect(out).toContain(pc.noPast);
      expect(out).not.toContain('<li');
    }
  });
  it("leaves out another class's meetings and a cancelled one, so the list still says none", () => {
    const sessions = [
      { id: 's1', class_id: 'other', status: 'scheduled', starts_at: '2026-11-14T03:30:00Z', ends_at: '2026-11-14T05:00:00Z' },
      { id: 's2', class_id: 'k1', status: 'cancelled', starts_at: '2026-11-14T03:30:00Z', ends_at: '2026-11-14T05:00:00Z' },
    ];
    const out = html(createElement(MeetingsList, { data: { ...none, sessions }, classId: 'k1', admin: true, locale: 'en', now: Date.parse('2026-11-10T03:00:00Z') }));
    expect(out).toContain(classPageEn.noComing);
  });
  it('says the class has no lessons yet instead of an empty picker and a Save that does nothing', () => {
    for (const [locale, pc, copy] of [['en', classPageEn, opsEn], ['th', classPageTh, opsTh]] as const) {
      const out = html(createElement(LessonAccessList, { lessons: [], access: [], locale, copy, title: 'Lessons', save: async () => true }));
      expect(out).toContain(pc.noLessons);
      expect(out).not.toContain('<select');
      expect(out).not.toContain('<button');
    }
  });
  // P4·C review 2 (Relief 10:52): "Open up to lesson" and every lesson's Locked/Open were drop-downs; the plan says big
  // labelled buttons, never drop-downs. Each lesson has three pressed-state buttons, and one button per lesson count
  // opens lessons 1 to N. Thai and English words come from the copy files.
  it('gives lessons with labelled buttons, never a drop-down (EN + TH)', () => {
    const lessons = [{ id: 'l1', title: { en: 'Synthetic one', th: 'บทสังเคราะห์หนึ่ง' } }, { id: 'l2', title: { en: 'Synthetic two', th: 'บทสังเคราะห์สอง' } }];
    const access = [{ lesson_id: 'l1', state: 'open' }];
    for (const [locale, pc, copy] of [['en', classPageEn, opsEn], ['th', classPageTh, opsTh]] as const) {
      const out = html(createElement(LessonAccessList, { lessons, access, locale, copy, title: 'Lessons', save: async () => true }));
      expect(out).not.toContain('<select');
      // The stepper number field + an explicit "Open lessons 1 to N" action button (Relief review item 2).
      expect(out).toContain(`>${pc.openFirst(1)}</button>`);
      expect(out).toContain(`aria-label="${pc.lessLessons}"`);
      expect(out).toContain(`aria-label="${pc.moreLessons}"`);
      // Each lesson: a labelled group with Hidden / Locked / Open, the saved state pressed.
      expect(out.match(/role="group"/g)?.length).toBeGreaterThanOrEqual(2);
      for (const state of ['hidden', 'locked', 'open'] as const) expect(out).toContain(`>${copy.accessStates[state]}</button>`);
      expect(out).toMatch(new RegExp(`aria-pressed="true"[^>]*data-s="open"[^>]*>${copy.accessStates.open}</button>`));
      expect(out).toMatch(new RegExp(`aria-pressed="true"[^>]*data-s="locked"[^>]*>${copy.accessStates.locked}</button>`));
    }
  });
  it('still lists lessons with one Save when the course has them', () => {
    const out = html(createElement(LessonAccessList, { lessons: [{ id: 'l1', title: { en: 'Synthetic lesson', th: 'บทเรียนสังเคราะห์' } }], access: [], locale: 'en', copy: opsEn, title: 'Lessons', save: async () => true }));
    expect(out).not.toContain(classPageEn.noLessons);
    expect(out).toContain('Synthetic lesson');
    expect(out).toContain(classPageEn.save(0));
  });
});
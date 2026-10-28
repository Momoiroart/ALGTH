import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { ClassAttentionBand } from './ClassAttentionBand';
import type { OpsData } from '../useOps';
import { classAttention, longEnded } from './classAttention';

const today = '2026-10-27';
const classes = [
  { id: 'ok', status: 'active', teacher_id: 't1', starts_on: '2026-11-01' },
  { id: 'late', status: 'active', starts_on: '2026-12-01' },
  { id: 'early', status: 'active', teacher_id: 't1', starts_on: '2026-10-01' },
  { id: 'review', status: 'paused', teacher_id: 't1', needs_admin_review: true, starts_on: '2027-01-01' },
  { id: 'gone', status: 'active', declined_at: '2026-10-01T00:00:00Z' },
  { id: 'old', status: 'archived' },
  { id: 'ended', status: 'active', ends_on: '2026-10-26' },
];
const data = (catalog: boolean) => ({
  class_members: [{ class_id: 'ok' }, { class_id: 'review' }],
  courses: [], class_courses: [],
  class_operational_courses: [{ class_id: 'ok', course_id: 'c1' }, { class_id: 'review', course_id: 'c1' }, { class_id: 'early', course_id: 'c1' }],
  ...(catalog ? { operational_courses: [{ id: 'c1', name: 'Demo course' }] } : {}),
}) as unknown as OpsData;

describe('classAttention', () => {
  it('opens weekly scheduling for Set times in both languages, not chosen dates', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(ClassAttentionBand, {
        items: classAttention([classes[0]], data(true), today, new Map()), today, locale, id: 'attention', onOpen: () => {},
      })));
      expect(html).toContain('/admin/calendar?class=ok&amp;booking=weekly#weekly-booking');
      expect(html).not.toContain('booking=chosen-dates');
    }
  });
  it('puts review first, then start date, and skips declined, archived, ended and complete classes', () => {
    expect(classAttention(classes, data(true), today).map(a => [a.row.id, a.problems]))
      .toEqual([['review', ['review']], ['early', ['pupils']], ['late', ['teacher', 'course', 'pupils']]]);
  });
  it('does not claim "no course" without the course catalog', () => {
    expect(classAttention(classes, data(false), today).find(a => a.row.id === 'late')?.problems).toEqual(['teacher', 'pupils']);
  });
  it('flags a class with no weekly time and no next meeting, once meeting dates are loaded', () => {
    const meetings = new Map([['ok', { first_at: null, last_at: null, next_at: '2026-11-01T03:00:00Z' }]]);
    const weekly = { ...classes[2], weekly_pattern: [{ day: 1, start: '10:00', minutes: 60 }] };
    const found = classAttention([classes[0], weekly], data(true), today, meetings);
    expect(found.map(a => [a.row.id, a.problems])).toEqual([['early', ['pupils']]]);
    expect(classAttention([classes[0]], data(true), today, new Map())[0].problems).toEqual(['times']);
  });
  it('flags a used course with pay columns but no pay type or no confirmed rate today', () => {
    const paid = (course: Record<string, unknown>, rates: unknown[]) => classAttention([classes[0]], { ...data(true),
      operational_courses: [{ id: 'c1', name: 'Demo course', revision: 1, ...course }], pay_rates: rates } as unknown as OpsData, today)[0]?.problems;
    const rate = { id: 'r', pay_kind: 'IL', course_level: '', amount: 1, per_minutes: 60, valid_from: '2026-01-01', confirmed_at: '2026-01-01T00:00:00Z' };
    expect(paid({ default_pay_kind: null }, [rate])).toEqual(['pay']);
    expect(paid({ default_pay_kind: 'IL' }, [])).toEqual(['pay']);
    expect(paid({ default_pay_kind: 'IL' }, [{ ...rate, valid_from: '2026-12-01' }])).toEqual(['pay']);
    expect(paid({ default_pay_kind: 'IL' }, [rate])).toBeUndefined();
  });
});

describe('longEnded', () => {
  it('is true only past 90 days after the end date', () => {
    expect(longEnded({ ends_on: '2026-07-29' }, today)).toBe(false);
    expect(longEnded({ ends_on: '2026-07-28' }, today)).toBe(true);
    expect(longEnded({ status: 'archived' }, today)).toBe(false);
  });
});

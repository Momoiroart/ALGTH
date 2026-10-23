import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { SchoolClassSummary } from '../ClassDetailsPanel';
import { schoolClassEn, schoolClassTh } from './school-class.i18n';

for (const locale of ['en', 'th'] as const) it(`${locale}: names the actual class and meeting teacher without inventing roster or capacity`, () => {
  const copy = locale === 'en' ? schoolClassEn : schoolClassTh;
  const html = renderToStaticMarkup(createElement(SchoolClassSummary, { code: 'C094', course: 'Roblox Luau', teacher: 'Demo Cover Teacher', status: 'Active', locale,
    meeting: { starts_at: '2026-10-24T01:30:00Z', ends_at: '2026-10-24T03:30:00Z' } }));
  for (const text of ['C094', 'Roblox Luau', 'Demo Cover Teacher', 'Active', copy.meetingTeacher, '08:30', '10:30']) expect(html).toContain(text);
  expect(html).not.toContain('enrolled');
  expect(html).not.toContain('seats');
});
it('distinguishes class default teacher and missing course without a fabricated meeting', () => {
  const html = renderToStaticMarkup(createElement(SchoolClassSummary, { code: 'C001', course: '', teacher: 'Not assigned yet', status: '', locale: 'en' }));
  expect(html).toContain(schoolClassEn.teacher);
  expect(html).toContain(schoolClassEn.missingCourse);
  expect(html).not.toContain('<time');
});
it('keeps an unassigned meeting separate from its class default', () => {
  const html = renderToStaticMarkup(createElement(SchoolClassSummary, { code: 'C001', course: '', teacher: schoolClassEn.noTeacher,
    defaultTeacher: 'Demo Class Teacher', status: '', locale: 'en', meeting: { teacher_id: null, starts_at: '2026-10-24T01:30:00Z', ends_at: '2026-10-24T03:30:00Z' } }));
  expect(html).toContain('<dt>Meeting teacher</dt><dd>No teacher</dd>');
  expect(html).toContain('<dt>Class teacher</dt><dd>Demo Class Teacher</dd>');
});

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { FamilyClassRows, FamilyError, FamilyLinkHelp } from './FamilyRecordView';
import { MemoryRouter } from 'react-router';
import { readFileSync } from 'node:fs';
import { familyRecordEn, familyRecordTh } from './family-record.i18n';

it.each(['en', 'th'] as const)('distinguishes permission, unavailable and retryable errors in %s', locale => {
  const copy = locale === 'th' ? familyRecordTh : familyRecordEn;
  for (const [reason, message] of [['permission', copy.permissionError], ['unavailable', copy.unavailableError], ['load', copy.error]]) {
    const html = renderToStaticMarkup(createElement(FamilyError, { error: new Error(reason), copy, retry() {} }));
    expect(html).toContain(message);
    expect(html.includes('<button')).toBe(reason === 'load');
  }
});

it.each(['en', 'th'] as const)('labels missing historical records without inventing a class or teacher in %s', locale => {
  const copy = locale === 'th' ? familyRecordTh : familyRecordEn;
  const html = renderToStaticMarkup(createElement(FamilyClassRows, { locale, classes: [{
    id: 'membership', name: null, status: null, teacher: null, joined: '2026-01-01T00:00:00Z', left: '2026-02-01T00:00:00Z',
  }] }));
  for (const value of [copy.unknownClass, copy.noTeacher, copy.unavailable, copy.joined, copy.left]) expect(html).toContain(value);
  expect(html).not.toContain('<a');
});
it.each(['en', 'th'] as const)('explains the existing invite verification path and read-only limits in %s', locale => {
  const copy = locale === 'th' ? familyRecordTh : familyRecordEn;
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(FamilyLinkHelp, { locale })));
  expect(html).toContain(copy.checkHelp);
  expect(html).toContain(copy.checkLimit);
  expect(html).toContain('href="/admin/classes"');
  expect(html).toContain(copy.openClass);
  expect(html).not.toContain('<button');
});
it('renders explicit history scope and instructions for unchecked links', () => {
  const source = readFileSync(new URL('./FamilyRecordView.tsx', import.meta.url), 'utf8');
  expect(source).toContain('{copy.linkScope}');
  expect(source).toContain('query.data.children.some(row => !row.checked) && <FamilyLinkHelp');
  expect(familyRecordEn.linkScope).toContain('not past family links');
  expect(familyRecordTh.linkScope).toContain('ไม่ใช่ประวัติการเชื่อมครอบครัว');
});
it('escapes record text and keeps departed membership dates separate', () => {
  const html = renderToStaticMarkup(createElement(FamilyClassRows, { locale: 'en', classes: [{
    id: 'membership', name: '<script>class</script>', status: 'archived', teacher: 'Demo Teacher', joined: 'invalid', left: null,
  }] }));
  expect(html).toContain('&lt;script&gt;class&lt;/script&gt;');
  expect(html).toContain('Archived');
  expect(html).toContain('Date unavailable');
  expect(html).not.toContain('<dt>Left</dt>');
});

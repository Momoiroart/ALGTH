import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AuditChanges } from './audit-changes';
import { AuditEventDetails } from '../AuditHistoryPanel';
import { historyEn } from '../../../i18n/history.en';
import { historyTh } from '../../../i18n/history.th';
import { auditChangesEn, auditChangesTh } from './audit-changes.i18n';

describe('audit comparison rendering', () => {
  it.each(['en', 'th'] as const)('keeps explicit accessible headers in %s', locale => {
    const copy = locale === 'en' ? auditChangesEn : auditChangesTh;
    const history = locale === 'en' ? historyEn : historyTh;
    const html = renderToStaticMarkup(createElement(AuditChanges, { locale, changes: [{ label: 'Room', before: 'A', after: 'B' }] }));
    expect(html).toContain(`role="region" aria-label="${copy.title}" tabindex="0"`);
    expect(html).toContain(`<caption>${copy.title}</caption>`);
    for (const label of [copy.field, history.before, history.after]) expect(html).toContain(`<th role="columnheader" scope="col">${label}</th>`);
    expect(html).toContain(`<th role="rowheader" scope="row">Room</th><td role="cell" data-label="${history.before}">A</td><td role="cell" data-label="${history.after}">B</td>`);
  });

  it('names separate records even when the action and values are identical', () => {
    const render = (id: string) => renderToStaticMarkup(createElement(AuditEventDetails, { event: {...event, id}, data, locale: 'en', preview: true }));
    expect(render('record-1')).toContain('Record reference: record-1');
    expect(render('record-2')).toContain('Record reference: record-2');
    expect(render('record-1')).not.toContain('Record reference: record-2');
  });

  it('does not create an empty table or keyboard stop', () => {
    expect(renderToStaticMarkup(createElement(AuditChanges, { locale: 'en', changes: [] }))).toBe('');
  });

  it('renders recorded values as escaped text', () => {
    const html = renderToStaticMarkup(createElement(AuditChanges, { locale: 'en', changes: [{ label: '<Field>', before: '<script>alert(1)</script>', after: 'A & B' }] }));
    expect(html).toContain('&lt;Field&gt;');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('A &amp; B');
    expect(html).not.toContain('<script>');
  });

  const event = { id: 'event', entity: 'sessions', entity_id: 'meeting', action: 'session.edited', detail: { from: { room_id: 'a' }, to: { room_id: 'b' }, reason: 'Room maintenance' } };
  const data = { profiles: [], rooms: [{ id: 'a', name: 'Room A' }, { id: 'b', name: 'Room B' }] };

  it('preserves the default history and dossier paragraphs', () => {
    const html = renderToStaticMarkup(createElement(AuditEventDetails, { event, data, locale: 'en' }));
    expect(html).not.toContain('<table role="table"');
    expect(html).toContain(`${historyEn.before}: Room A → ${historyEn.after}: Room B`);
    expect(html).toContain('Room maintenance');
    expect(html).toContain('<details>');
  });

  it('shows readable comparison values in preview while keeping reason and raw details', () => {
    const html = renderToStaticMarkup(createElement(AuditEventDetails, { event, data, locale: 'en', preview: true }));
    expect(html).toContain('<table role="table"');
    expect(html).toContain('<td role="cell" data-label="Before">Room A</td><td role="cell" data-label="After">Room B</td>');
    expect(html).toContain('Room maintenance');
    expect(html).toContain('<details>');
    expect(html).toContain(historyEn.reference);
  });
});

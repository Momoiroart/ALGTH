import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { FamilyAttentionBand } from './FamilyAttentionBand';
import { familyRecordEn, familyRecordTh } from './family-record.i18n';
import type { FamilyAttention, FamilyIssue } from './familyAttention';

// Synthetic values only.
const issue = (kind: FamilyIssue['kind'], n: number): FamilyIssue => ({ kind, since: '2026-10-20T03:00:00Z',
  parent_id: `parent-${n}`, parent_name: `Demo Parent ${n}`, student_id: `child-${n}`, student_name: `Demo Student ${n}`, class_id: `class-${n}`, class_name: `Demo Class ${n}` });
const now = new Date('2026-10-27T02:00:00Z');
const render = (attention: FamilyAttention | undefined, { failed = false, locale = 'en' as 'en' | 'th' } = {}) =>
  renderToStaticMarkup(createElement(MemoryRouter, null, createElement(FamilyAttentionBand,
    { attention, failed, locale, id: 'f', now, onParent: () => {}, retry: () => {} })));

describe('families need you band (a7-families)', () => {
  it('shows loading, then a retry on error', () => {
    expect(render(undefined)).toContain(`<p role="status">${familyRecordEn.bandLoading}</p>`);
    const failed = render(undefined, { failed: true });
    expect(failed).toContain(familyRecordEn.bandError);
    expect(failed).toContain(`>${familyRecordEn.retry}</button>`);
  });
  it('says all clear when nothing needs the admin', () => {
    const html = render({ total: 0, items: [], signed_in: [] }, { locale: 'th' });
    expect(html).toContain(familyRecordTh.allClear);
    expect(html).toContain('data-state="clear"');
  });
  it('lists four oldest issues with one fix each and folds the rest', () => {
    const items = [issue('invite', 1), issue('no_parent', 2), issue('no_child', 3), issue('unchecked', 4), issue('invite', 5)];
    const html = render({ total: 7, items, signed_in: ['parent-3'] });
    expect(html).toContain(`>${familyRecordEn.needYou(7)}</h2>`);
    expect(html).toContain(`${familyRecordEn.oldestFirst} · ${familyRecordEn.showingOldest(5)}`);
    expect(html).toContain(familyRecordEn.inviteOpen(6));
    expect(html).toContain('Demo Student 1 · Demo Class 1');
    expect(html).toContain(`Demo Parent 3 · ${familyRecordEn.seesNothing}`);
    expect(html).toContain(familyRecordEn.pair('Demo Parent 4', 'Demo Student 4'));
    expect(html).toMatch(/<a aria-label="Open class: Demo Student 1" href="\/admin\/classes\?class=class-1"[^>]*>Open class<\/a>/);
    expect(html).toContain(`aria-label="${familyRecordEn.fixFor(familyRecordEn.linkChild, 'Demo Parent 3')}">${familyRecordEn.linkChild}</button>`);
    expect(html).toContain(`aria-label="${familyRecordEn.fixFor(familyRecordEn.checkLink, 'Demo Parent 4')}">${familyRecordEn.checkLink}</button>`);
    expect(html).toContain(`<summary>${familyRecordEn.moreIssues(1)}</summary>`);
    expect(html.match(/class="school-today-issue"/g)).toHaveLength(5);
  });
  it('names a parent who never signed in', () => {
    expect(render({ total: 1, items: [issue('no_child', 3)], signed_in: [] })).toContain(`Demo Parent 3 · ${familyRecordEn.neverSignedIn}`);
  });
});

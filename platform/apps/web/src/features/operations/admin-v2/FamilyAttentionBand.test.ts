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
    expect(html).toContain(`>${familyRecordEn.issuesNeedYou(7)}</h2>`);
    expect(html).toContain(`${familyRecordEn.oldestFirst} · ${familyRecordEn.showingOldest(5)}`);
    expect(html).toContain(familyRecordEn.inviteOpen(6));
    expect(html).toContain('Demo Student 1 · Demo Class 1');
    expect(html).toContain(`Demo Parent 3 · ${familyRecordEn.seesNothing}`);
    expect(html).toContain(familyRecordEn.pair('Demo Parent 4', 'Demo Student 4'));
    expect(html).toMatch(/<a aria-label="Open class: Demo Student 1" href="\/admin\/classes\?class=class-1"[^>]*>Open class<\/a>/);
    expect(html).toContain(`aria-label="${familyRecordEn.fixFor(familyRecordEn.linkChild, 'Demo Parent 3')}">${familyRecordEn.linkChild}</button>`);
    expect(html).toContain(`aria-label="${familyRecordEn.fixFor(familyRecordEn.checkLink, 'Demo Parent 4')}">${familyRecordEn.checkLink}</button>`);
    expect(html).toMatch(/<a [^>]*href="\/admin\/classes\?class=class-2&amp;link-parent=child-2"[^>]*>/);
    expect(html).toContain(`<summary>${familyRecordEn.moreIssues(1)}</summary>`);
    expect(html.match(/class="school-today-issue"/g)).toHaveLength(5);
  });
  it.each(['en', 'th'] as const)('counts one parent with two unchecked children once in %s', locale => {
    const copy = locale === 'th' ? familyRecordTh : familyRecordEn;
    const items = Array.from({ length: 5 }, (_, n) => ({ ...issue('unchecked', n), parent_id: 'same-parent' }));
    const two = render({ total: 2, items: items.slice(0, 2), signed_in: [] }, { locale });
    expect(two).toContain(`>${copy.needYou(1)}</h2>`);
    const five = render({ total: 5, items, signed_in: [] }, { locale });
    expect(five).toContain(`>${copy.needYou(1)}</h2>`);
    expect(five).toContain(`<summary>${copy.moreIssues(1)}</summary>`);
  });
  it.each(['en', 'th'] as const)('does not invent family identities from invitations or a limited page in %s', locale => {
    const copy = locale === 'th' ? familyRecordTh : familyRecordEn;
    const items = [1, 2].map(n => ({ ...issue('invite', n), parent_id: null, parent_name: null }));
    const html = render({ total: 2, items, signed_in: [] }, { locale });
    expect(html).toContain(`>${copy.issuesNeedYou(2)}</h2>`);
    expect(html).toContain(copy.identifiedScope(0, 2));
    const limited = render({ total: 21, items: [issue('unchecked', 1)], signed_in: [] }, { locale });
    expect(limited).toContain(`>${copy.issuesNeedYou(21)}</h2>`);
    expect(limited).toContain(copy.identifiedScope(1, 0));
    const clear = render({ total: 0, items: [], signed_in: [] }, { locale });
    expect(clear).toContain(copy.allClearHint);
    expect(clear).not.toContain('Every invite is answered');
    expect(clear).not.toContain('ทุกคำเชิญได้รับการตอบรับ');
  });
  it('names a parent who never signed in', () => {
    expect(render({ total: 1, items: [issue('no_child', 3)], signed_in: [] })).toContain(`Demo Parent 3 · ${familyRecordEn.neverSignedIn}`);
  });
});

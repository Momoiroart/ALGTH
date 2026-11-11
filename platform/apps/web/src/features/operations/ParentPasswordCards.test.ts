import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import type { OpsData } from './useOps';
import { opsEn } from '../../i18n/ops.en';
import { familyRecordEn } from './admin-v2/family-record.i18n';
import { parentPasswordEn } from '../../i18n/parent-password';

const view = vi.hoisted(() => ({ preview: false }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', roles: ['admin'], session: { user: { id: 'synthetic-admin' } }, profile: { org_id: 'org' } }) }));
vi.mock('./admin-v2/useAdminWorkspace', () => ({ useSharedAdminWorkspace: () => ({ enabled: view.preview }) }));
const { ParentPasswordCards, matchesParent } = await import('./ParentPasswordCards');

// Synthetic values only.
const data = {
  profiles: [{ id: 'parent-0001', display_name: 'Demo Parent A', status: 'active', org_id: 'org' }, { id: 'parent-0002', display_name: 'Demo Parent B', status: 'active', org_id: 'org' }],
  user_roles: [{ user_id: 'parent-0001', role: 'parent', org_id: 'org' }, { user_id: 'parent-0002', role: 'parent', org_id: 'org' }],
  class_members: [], classes: [],
} as unknown as OpsData;
const render = (preview: boolean, value: OpsData = data) => {
  view.preview = preview;
  return renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(ParentPasswordCards, { data: value })));
};

describe('admin Families page (M6)', () => {
  it('G9: with no parent accounts the new page says so under its help line; the old panel stays away', () => {
    const none = { ...data, profiles: [], user_roles: [] } as unknown as OpsData;
    const html = render(true, none);
    expect(html).toContain(`<header><p class="ops-muted">${familyRecordEn.pageHelp}</p></header>`);
    expect(html).toContain(`<p>${familyRecordEn.noParents}</p>`);
    expect(html).not.toContain('<li>');
    expect(render(false, none)).toBe('');
  });  it('keeps the fold-away parent card panel with the workspace off', () => {
    const html = render(false);
    expect(html).toMatch(/^<details class="ops-panel"><summary>/);
    expect(html).toContain(parentPasswordEn.title);
    expect(html).not.toContain('admin-families');
    expect(html).not.toContain(familyRecordEn.open);
    expect(html).not.toContain(familyRecordEn.bandLoading);
  });
  it('opens as a page with a count, a labelled find field and both row actions in the workspace', () => {
    const html = render(true);
    expect(html).toMatch(new RegExp(`^<section id="families" tabindex="-1" class="admin-v2 admin-families" aria-label="${familyRecordEn.pageTitle}"`));
    // Card a7-families: the page title is the shell's heading; the "families need you" box loads first.
    expect(html).not.toContain('<h2>' + familyRecordEn.pageTitle);
    expect(html).toContain(familyRecordEn.bandLoading);
    expect(html).toContain(familyRecordEn.count(2));
    expect(html).toMatch(new RegExp(`<label class="ops-field">${familyRecordEn.find}<input[^>]*type="search"`));
    expect(html.match(/<li>/g)).toHaveLength(2);
    expect(html).toContain(familyRecordEn.openFor('Demo Parent A'));
    expect(html).toContain(`>${opsEn.newCard}</button>`);
    // Relief 23:44: the page says what it is for, and each row's New card names its parent.
    expect(html).toContain(`<header><p class="ops-muted">${familyRecordEn.pageHelp}</p>`);
    for (const name of ['Demo Parent A', 'Demo Parent B']) expect(html).toContain(`aria-label="${familyRecordEn.newCardFor(name)}"`);
    expect(html).not.toContain('<details');
  });
  it('finds a parent by name or linked child, in any case', () => {
    expect(matchesParent('', 'Demo Parent A', null)).toBe(true);
    expect(matchesParent('  parent a ', 'Demo Parent A', null)).toBe(true);
    expect(matchesParent('syn-01', 'Demo Parent A', 'Demo Pupil (SYN-01)')).toBe(true);
    expect(matchesParent('pupil', 'Demo Parent A', null)).toBe(false);
  });
});

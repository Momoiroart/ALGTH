import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ClassBrowser } from '../ClassBrowser';
import { NO_BROWSER_FILTER } from '../classBrowserModel';
import type { OpsData } from '../useOps';
import { bangkokToday } from '../domain';
import { registerPageEn } from './catalog-pages.i18n';
import { classPageEn } from './class-page.i18n';
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en' }) }));
vi.mock('../CourseCatalogWorkspace', () => ({ useCourseCopy: () => ({ courseSearch: 'Search', courseSearchPlaceholder: 'Search classes' }) }));
// 'c' ended 10 days ago (a past group); 'b' ended long ago, so only the old list shows it.
const recent = new Date(Date.parse(bangkokToday()) - 10 * 864e5).toISOString().slice(0, 10);
const classes = [{ id:'a', code:'ALG-1', name:'Demo active', status:'active' },
  { id:'b', code:'ALG-2', name:'Demo archive', status:'archived', ends_on:'2025-10-01' },
  { id:'c', code:'ALG-3', name:'Demo ended', status:'active', ends_on:recent }];
const data = { profiles:[], class_members:[], courses:[], class_courses:[] } as unknown as OpsData;
const render = (preview: boolean) => renderToStaticMarkup(createElement(ClassBrowser, { preview, classes, data, filter:NO_BROWSER_FILTER,
  onFilter:()=>{}, browsing:true, onOpen:()=>{}, searchRef:{current:null} }));
describe('admin class table opt-in', () => {
  it('keeps archive groups and record targets in the native table', () => {
    const html = render(true);
    expect(html).toContain('<table');
    expect(html).toContain('scope="col"');
    expect(html).toContain('scope="row"');
    expect(html).toContain('data-class-id="a"');
    expect(html).toContain('data-class-id="c"');
    expect(html).not.toContain('data-class-id="b"');
    expect(html).toContain(classPageEn.listNote);
    expect(html).toContain('Past classes');
    expect(html).toContain('No teacher assigned');
    expect(html).toContain('aria-label="Class results: Current and upcoming"');
    expect(html).toContain('aria-label="Class results: Past classes: ');
    expect(html).not.toContain('Class results: ALG-1');
    // Card a3-classes: branch and search only, five columns.
    expect(html).not.toContain('<select');
    expect(html).not.toContain('class-browser-more');
    expect(html).not.toContain('admin-class-statuses');
    for (const label of Object.values(registerPageEn.columns)) expect(html).toContain(`>${label}</th>`);
    expect(html).toContain('data-label="Status"');
  });
  it('retains the original list when preview is off', () => {
    const html = render(false);
    expect(html).not.toContain('<table');
    expect(html).not.toContain('admin-class-statuses');
    expect(html).toContain('class-browser-list');
    expect(html).toContain('data-class-id="b"');
    expect(html.match(/<select/g)).toHaveLength(3);
    expect(html).not.toContain('class-browser-more');
  });
});

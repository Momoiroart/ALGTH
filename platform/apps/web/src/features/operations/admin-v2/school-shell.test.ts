import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import PlatformApp, { adminPhoneMoreRoute, adminSecondaryRoute } from '../../../PlatformApp';
import * as auth from '../../auth/AuthProvider';
import { authEn } from '../../../i18n/auth.en';
import { authTh } from '../../../i18n/auth.th';
import { schoolShellEn, schoolShellTh } from './school-shell.i18n';
import { preferenceKey } from './preference';
import { tabFromPath } from '../OperationsPage';
import { TWO_STEP_PATH } from '../../auth/totp';

const site = vi.hoisted(() => ({ hosted: false, phone: false }));
vi.mock('../classFacts', async (importOriginal) => ({ ...(await importOriginal<typeof import('../classFacts')>()), teacherIncomeShown: () => !site.hosted }));
vi.mock('./usePhone', () => ({ usePhone: () => site.phone }));

function render({ preview = true, role = 'admin', locale = 'en', hash = '', saving = false, forced = false, page = 'classes' }: {
  preview?: boolean; role?: 'admin' | 'teacher'; locale?: 'en' | 'th'; hash?: string; saving?: boolean; forced?: boolean; page?: string;
} = {}) {
  const storage = { getItem: (key: string) => key === 'algorithmics.language' ? locale : key === preferenceKey('synthetic-admin') ? (preview ? 'on' : 'off') : null };
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('window', { localStorage: storage });
  vi.spyOn(auth, 'useAuth').mockReturnValue({
    status: 'ready', locale, student: null, roles: [role], passwordSaving: saving, passwordSavingForced: forced,
    passwordChangeAvailable: true, ownPasswordDone: null, ownPasswordDoneSeen: () => {},
    session: { user: { id: 'synthetic-admin', email: 'synthetic.admin@example.test' } },
    profile: { id: 'synthetic-admin', org_id: 'synthetic-org', display_name: 'Demo Admin', locale, status: 'active', must_change_password: false },
    refresh: async () => {}, signOut: async () => {}, changeOwnPassword: async () => ({ othersSignedOut: true, earlier: false }),
  } as unknown as ReturnType<typeof auth.useAuth>);
  vi.spyOn(auth, 'useAuthCopy').mockReturnValue((locale === 'en' ? authEn : authTh) as ReturnType<typeof auth.useAuthCopy>);
  return renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() },
    createElement(MemoryRouter, { initialEntries: [`/${role === 'admin' ? 'admin' : 'teach'}/${page}${hash}`] }, createElement(PlatformApp))));
}
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); site.hosted = false; site.phone = false; });

// Relief 30 Oct, mock redesign-admin-2026-10-25 shell(): on a phone the admin menu is four bottom tabs.
for (const locale of ['en', 'th'] as const) it(`${locale}: admin phone has Today, Schedule, Classes and More, with the rest and the account links in a closed sheet`, () => {
  site.phone = true;
  const copy = locale === 'en' ? schoolShellEn : schoolShellTh, authCopy = locale === 'en' ? authEn : authTh;
  const html = render({ locale, page: 'history' });
  expect(html).toContain('admin-v2-frame admin-v2-admin');
  const primary = html.match(/<div class="admin-v2-primary-links">(.*?)<\/div>/s)?.[1] ?? '';
  expect([...primary.matchAll(/href="([^"]+)"/g)].map(match => match[1])).toEqual(['/admin/today', '/admin/calendar', '/admin/classes']);
  expect(primary).not.toContain('aria-current="page"');
  // More is the current tab on a page outside the three, and its sheet starts closed even on a More tools page.
  expect(html).toContain(`<button type="button" class="admin-v2-menu-toggle active" aria-expanded="false" aria-controls="admin-v2-links">`);
  expect(html).toContain(`<span>${copy.moreShort}</span></button>`);
  expect(html).toContain('id="admin-v2-links" class="admin-v2-nav-links" hidden=""');
  const start = html.indexOf('id="admin-v2-links"'), sheet = html.slice(start, html.indexOf('</nav>', start));
  expect([...sheet.matchAll(/href="([^"]+)"/g)].map(match => match[1])).toEqual(['/admin/families', '/admin/classes#staff-accounts', '/admin/logs', '/admin/pay',
    '/admin/queue', '/admin/courses', '/admin/audit', '/admin/imports', '/admin/classes#accounts', '/admin/history', auth.STAFF_PASSWORD_PATH, TWO_STEP_PATH]);
  expect(sheet).toContain(`role="group" aria-label="${copy.account}"`);
  for (const text of [authCopy.changePassword, authCopy.twoStep.link, authCopy.adminLook.toOld.short]) expect(sheet).toContain(`<span>${text}</span>`);
  expect(sheet).toContain('lucide-undo-2');
  // The sheet's Old look is described by the same note as the top bar's switch.
  const describedBy = /class="admin-v2-sheet-look"[^>]*aria-describedby="([^"]+)"/.exec(sheet)?.[1];
  expect(describedBy).toBeTruthy();
  expect(sheet).toContain(`<span id="${describedBy}" hidden="">${authCopy.adminLook.note.replaceAll("'", '&#x27;')}</span>`);
  // On Today the first tab is current, not More.
  expect(render({ locale, page: 'today' })).toContain('<button type="button" class="admin-v2-menu-toggle" aria-expanded="false"');
});

it('admin phone CSS: one 56 px top bar with the wordmark, account links moved to the sheet, a fixed 68 px tab bar', () => {
  const css = readFileSync(new URL('./workspace.css', import.meta.url), 'utf8');
  for (const rule of ['.app-frame.admin-v2-admin .app-topbar { min-height: 56px;', '.app-frame.admin-v2-admin .app-topbar .account-controls > .account-password, .app-frame.admin-v2-admin .app-topbar .admin-look-switch { display: none; }',
    '.app-frame.admin-v2-admin .admin-v2-navigation { position: fixed;', 'grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; min-height: 68px;',
    '.app-frame.admin-v2-admin .app-content { padding: 16px 16px calc(92px + env(safe-area-inset-bottom)); }',
    '.app-frame.admin-v2-admin .app-topbar .brand b { position: static;',
    '.app-frame.admin-v2-admin .booking-action-bar { bottom: calc(68px + env(safe-area-inset-bottom)); }',
    '.app-frame.admin-v2-admin .admin-fees-status { bottom: calc(84px + env(safe-area-inset-bottom)); }']) expect(css).toContain(rule);
  // The sticky Save bar and the Fees status are lifted inside the phone block only.
  const phone = css.slice(css.indexOf('@media (max-width: 639px) {'), css.indexOf('@media (min-width: 360px) and (max-width: 639px)'));
  expect(phone).toContain('.booking-action-bar { bottom: calc(68px');
  expect(phone).toContain('.admin-fees-status { bottom: calc(84px');
  expect(adminPhoneMoreRoute('/admin/today', '')).toBe(false);
  expect(adminPhoneMoreRoute('/admin/calendar', '')).toBe(false);
  expect(adminPhoneMoreRoute('/admin/classes', '')).toBe(false);
  for (const [path, hash] of [['/admin/classes', '#accounts'], ['/admin/classes', '#staff-accounts'], ['/admin/families', ''], ['/admin/history', ''], ['/admin', '']]) expect(adminPhoneMoreRoute(path, hash)).toBe(true);
});

it('A2b N3: the new admin desktop top bar keeps one row by showing only the short Old look text up to 1679 px', () => {
  const css = readFileSync(new URL('./workspace.css', import.meta.url), 'utf8');
  const block = css.slice(css.indexOf('@media (max-width: 1679px) {'));
  expect(block).toMatch(/^@media \(max-width: 1679px\) \{\s*\.app-frame\.admin-v2-admin \.app-topbar \.account-controls \.admin-look-rest \{ position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset\(50%\); white-space: nowrap; \}\s*\}/);
  // Visually hidden, not display:none: the rest of the words stays in the button (its name and tooltip carry it too).
  expect(block.slice(0, block.indexOf('}'))).not.toContain('display: none');
});

it('opens More tools for its current destinations including account anchors', () => {
  for (const path of ['/admin', '/admin/courses', '/admin/audit', '/admin/imports', '/admin/fees', '/admin/history']) expect(adminSecondaryRoute(path, '')).toBe(true);
  expect(adminSecondaryRoute('/admin/classes', '#accounts')).toBe(true);
  for (const path of ['/admin/calendar', '/admin/classes', '/admin/families', '/admin/logs', '/admin/pay', '/admin/queue', '/admin/registrations', '/teach/pay']) expect(adminSecondaryRoute(path, '')).toBe(false);
  expect(adminSecondaryRoute('/admin/classes', '#staff-accounts')).toBe(false);
  expect(render({ hash: '#accounts' })).toContain('aria-expanded="true" aria-controls="admin-v2-links"');
});

// Card a7-families: Families gets its own page; Teachers, Reports and Pay move up; the rest stay in More tools.
for (const locale of ['en', 'th'] as const) it(`${locale}: preview has eight primary destinations in the plan's order and the rest in More tools`, () => {
  const html = render({ locale, page: 'families' });
  const copy = locale === 'en' ? schoolShellEn : schoolShellTh;
  const primary = html.match(/<div class="admin-v2-primary-links">(.*?)<\/div>/s)?.[1] ?? '';
  expect([...primary.matchAll(/href="([^"]+)"/g)].map(match => match[1])).toEqual(['/admin/today', '/admin/calendar', '/admin/classes', '/admin/families',
    '/admin/classes#staff-accounts', '/admin/logs', '/admin/pay', '/admin/queue']);
  for (const label of [copy.today, copy.schedule, copy.classes, copy.families, copy.teachers, copy.reports, copy.pay, copy.queue]) expect(primary).toContain(`<span>${label}</span>`);
  expect(primary).toMatch(/aria-current="page"[^>]*href="\/admin\/families"/);
  expect(primary.match(/aria-current="page"/g)).toHaveLength(1);
  expect(html).toContain('aria-expanded="false" aria-controls="admin-v2-links"');
  expect(html).toContain('id="admin-v2-links" class="admin-v2-nav-links" hidden=""');
  expect(html).not.toContain('>' + copy.overview + '<');
  const more = html.match(/<div id="admin-v2-links"[^>]*>(.*?)<\/div>/s)?.[1] ?? '';
  expect([...more.matchAll(/href="([^"]+)"/g)].map(match => match[1])).toEqual(['/admin/courses', '/admin/audit', '/admin/imports', '/admin/classes#accounts', '/admin/history']);
});

it('routes the Families page as its own admin tab', () => {
  expect(tabFromPath('/admin/families')).toBe('families');
  expect(tabFromPath('/admin/classes')).toBe('classes');
});

it('marks Teachers, not Classes, on the teacher accounts view', () => {
  const primary = render({ hash: '#staff-accounts' }).match(/<div class="admin-v2-primary-links">(.*?)<\/div>/s)?.[1] ?? '';
  expect(primary).toMatch(/aria-current="page"[^>]*href="\/admin\/classes#staff-accounts"/);
  expect(primary.match(/aria-current="page"/g)).toHaveLength(1);
});

it('keeps the legacy shell when preview is off', () => {
  const html = render({ preview: false });
  expect(html).not.toContain('admin-v2-frame');
  expect(html).not.toContain('admin-v2-primary-links');
  expect(html).toContain('class="app-navigation"');
});

for (const locale of ['en', 'th'] as const) it(`${locale}: teachers always have the school look with their own menu and no More tools`, () => {
  const html = render({ role: 'teacher', locale });
  const copy = locale === 'en' ? schoolShellEn : schoolShellTh;
  expect(html).toContain('admin-v2-frame');
  expect(html).toContain(`<p class="admin-v2-school-title">${copy.teaching}</p>`);
  const primary = html.match(/<div class="admin-v2-primary-links">(.*?)<\/div>/s)?.[1] ?? '';
  const hrefs = [...primary.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
  expect(hrefs).toEqual(['/teach', '/teach/calendar', '/teach/classes', '/teach/logs', '/teach/income', '/teach/classes#accounts']);
  site.hosted = true;
  expect(render({ role: 'teacher', locale })).not.toContain('href="/teach/income"');
  expect(primary).toMatch(/aria-current="page"[^>]*href="\/teach\/classes"/);
  expect(primary.match(/aria-current="page"/g)).toHaveLength(1);
  expect(html).not.toContain('admin-v2-menu-toggle');
  expect(html).not.toContain('/admin/');
});

it('holds every preview destination while a password is saving and hides navigation during a forced change', () => {
  const html = render({ saving: true });
  const nav = html.match(/<nav class="app-navigation admin-v2-navigation"[^>]*>(.*?)<\/nav>/s)?.[1] ?? '';
  expect(nav.match(/<a /g)?.length).toBe(13);
  expect(nav.match(/aria-disabled="true"/g)?.length).toBe(13);
  expect(render({ saving: true, forced: true })).not.toContain('class="app-navigation');
});

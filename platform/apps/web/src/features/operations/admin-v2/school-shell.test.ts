import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import PlatformApp, { adminSecondaryRoute } from '../../../PlatformApp';
import * as auth from '../../auth/AuthProvider';
import { authEn } from '../../../i18n/auth.en';
import { authTh } from '../../../i18n/auth.th';
import { schoolShellEn, schoolShellTh } from './school-shell.i18n';
import { preferenceKey } from './preference';

function render({ preview = true, role = 'admin', locale = 'en', hash = '', saving = false, forced = false }: {
  preview?: boolean; role?: 'admin' | 'teacher'; locale?: 'en' | 'th'; hash?: string; saving?: boolean; forced?: boolean;
} = {}) {
  const storage = { getItem: (key: string) => key === 'algorithmics.language' ? locale : key === preferenceKey('synthetic-admin') && preview ? 'on' : null };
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
    createElement(MemoryRouter, { initialEntries: [`/${role === 'admin' ? 'admin' : 'teach'}/classes${hash}`] }, createElement(PlatformApp))));
}
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('opens More tools for its current destinations including account anchors', () => {
  for (const path of ['/admin', '/admin/courses', '/admin/logs', '/admin/pay', '/admin/audit', '/admin/imports', '/admin/fees', '/admin/history']) expect(adminSecondaryRoute(path, '')).toBe(true);
  expect(adminSecondaryRoute('/admin/classes', '#accounts')).toBe(true);
  for (const path of ['/admin/calendar', '/admin/classes', '/admin/queue', '/admin/registrations', '/teach/pay']) expect(adminSecondaryRoute(path, '')).toBe(false);
  expect(adminSecondaryRoute('/admin/classes', '#families')).toBe(false);
  expect(render({ hash: '#accounts' })).toContain('aria-expanded="true" aria-controls="admin-v2-links"');
});

for (const locale of ['en', 'th'] as const) it(`${locale}: preview has five primary destinations, Today first and retains operations in More tools`, () => {
  const html = render({ locale, hash: '#families' });
  const copy = locale === 'en' ? schoolShellEn : schoolShellTh;
  const primary = html.match(/<div class="admin-v2-primary-links">(.*?)<\/div>/s)?.[1] ?? '';
  expect(primary.match(/<a /g)).toHaveLength(5);
  expect(primary.indexOf('href="/admin/today"')).toBe(primary.indexOf('href='));
  for (const label of [copy.today, copy.schedule, copy.classes, copy.families, copy.queue]) expect(primary).toContain(label);
  expect(primary).toMatch(/aria-current="page"[^>]*href="\/admin\/classes#families"/);
  expect(primary.match(/aria-current="page"/g)).toHaveLength(1);
  expect(html).toContain('aria-expanded="false" aria-controls="admin-v2-links"');
  expect(html).toContain('id="admin-v2-links" class="admin-v2-nav-links" hidden=""');
  expect(html).not.toContain('>' + copy.overview + '<');
  for (const path of ['/admin/classes#accounts', '/admin/courses', '/admin/logs', '/admin/pay', '/admin/audit', '/admin/imports', '/admin/history']) expect(html).toContain(`href="${path}"`);
});

it('keeps the legacy shell when preview is off and excludes teacher routes even with a saved preference', () => {
  for (const options of [{ preview: false }, { role: 'teacher' as const }]) {
    const html = render(options);
    expect(html).not.toContain('admin-v2-frame');
    expect(html).not.toContain('admin-v2-primary-links');
    expect(html).toContain('class="app-navigation"');
  }
});

it('holds every preview destination while a password is saving and hides navigation during a forced change', () => {
  const html = render({ saving: true });
  const nav = html.match(/<nav class="app-navigation admin-v2-navigation"[^>]*>(.*?)<\/nav>/s)?.[1] ?? '';
  expect(nav.match(/<a /g)?.length).toBe(12);
  expect(nav.match(/aria-disabled="true"/g)?.length).toBe(12);
  expect(render({ saving: true, forced: true })).not.toContain('class="app-navigation');
});

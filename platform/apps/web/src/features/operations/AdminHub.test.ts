import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { AdminHub } from './AdminHub';
import { AdminWorkspaceContext } from './admin-v2/useAdminWorkspace';
const auth = vi.hoisted(() => ({ locale: 'en', roles: ['admin'], session: { user: { id: 'admin-demo' } } }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => auth }));
const wrap = (node: ReturnType<typeof createElement>, client = new QueryClient()) =>
  renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, null, node)));
const render = (classes: { id: string; name: string; learning_platform?: string }[] = []) => wrap(createElement(AdminHub, { classes }));
// The workspace on, with a fee-access answer already read by the side menu (synthetic, no fee values).
const inWorkspace = (finance: boolean | null) => {
  const client = new QueryClient();
  if (finance !== null) client.setQueryData(['fee-access', 'admin-demo'], { finance, can_correct: false });
  return wrap(createElement(AdminWorkspaceContext.Provider, { value: { enabled: true, toggle() {}, setEnabled() {} } }, createElement(AdminHub, { classes: [] })), client);
};

describe('admin tool hub', () => {
  it('offers returning to the current workspace when preview is already on', () => {
    const html = inWorkspace(null);
    expect(html).toContain('Return to the current workspace');
    expect(html).not.toContain('Try the new admin workspace');
  });
  it('offers the preview only to an admin account', () => {
    expect(render()).toContain('Try the new admin workspace');
    auth.roles = ['teacher'];
    expect(render()).not.toContain('Try the new admin workspace');
    auth.roles = ['admin'];
  });
  it('exposes every existing admin workspace and specific nested tool', () => {
    const html = render();
    for (const path of ['/admin/classes', '/admin/classes#class-setup', '/admin/calendar', '/admin/calendar#chosen-booking', '/admin/calendar#rooms', '/admin/courses', '/admin/classes#staff-accounts', '/admin/classes?view=register', '/admin/imports', '/admin/logs', '/admin/pay', '/admin/audit'])
      expect(html).toContain(`href="${path}"`);
    expect(html).not.toContain('#lesson-access');
    expect(html).toContain('No platform classes are available yet.');
  });
  it('links Fees for a finance admin in the new workspace only, as the side menu does', () => {
    expect(inWorkspace(true)).toContain('href="/admin/fees"');
    expect(inWorkspace(true)).toMatch(/href="\/admin\/pay".*Class fees.*href="\/admin\/audit"/s);
    expect(inWorkspace(false)).not.toContain('/admin/fees');
    expect(inWorkspace(null)).not.toContain('/admin/fees');
    // Without the workspace /admin/fees sends the admin elsewhere, so no link even with finance access.
    const client = new QueryClient();
    client.setQueryData(['fee-access', 'admin-demo'], { finance: true, can_correct: true });
    expect(wrap(createElement(AdminHub, { classes: [] }), client)).not.toContain('/admin/fees');
  });
  it('targets lesson access for a platform class, excluding external-platform classes', () => {
    const html = render([{ id: 'external', name: 'External class', learning_platform: 'algonova' }, { id: 'local', name: 'Synthetic local class', learning_platform: 'ours' }]);
    expect(html).toContain('/admin/classes?class=local#lesson-access');
    expect(html).not.toContain('External class');
  });
  it('renders Thai navigation with the same destination contracts', () => {
    auth.locale = 'th';
    const html = render(), fees = inWorkspace(true);
    auth.locale = 'en';
    expect(html).toContain('เครื่องมือจัดการโรงเรียน');
    expect(html).toContain('href="/admin/calendar#rooms"');
    expect(fees).toContain('ค่าเรียน');
  });
});

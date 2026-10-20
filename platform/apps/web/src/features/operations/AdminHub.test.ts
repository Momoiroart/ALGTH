import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AdminHub } from './AdminHub';
import { AdminWorkspaceContext } from './admin-v2/useAdminWorkspace';
const auth = vi.hoisted(() => ({ locale: 'en', roles: ['admin'], session: { user: { id: 'admin-demo' } } }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => auth }));
const render = (classes: { id: string; name: string; learning_platform?: string }[] = []) =>
  renderToStaticMarkup(createElement(MemoryRouter, null, createElement(AdminHub, { classes })));

describe('admin tool hub', () => {
  it('offers returning to the current workspace when preview is already on', () => {
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(AdminWorkspaceContext.Provider,
      { value: { enabled: true, toggle() {}, setEnabled() {} } }, createElement(AdminHub, { classes: [] }))));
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
  it('targets lesson access for a platform class, excluding external-platform classes', () => {
    const html = render([{ id: 'external', name: 'External class', learning_platform: 'algonova' }, { id: 'local', name: 'Synthetic local class', learning_platform: 'ours' }]);
    expect(html).toContain('/admin/classes?class=local#lesson-access');
    expect(html).not.toContain('External class');
  });
  it('renders Thai navigation with the same destination contracts', () => {
    auth.locale = 'th';
    const html = render();
    auth.locale = 'en';
    expect(html).toContain('เครื่องมือจัดการโรงเรียน');
    expect(html).toContain('href="/admin/calendar#rooms"');
  });
});

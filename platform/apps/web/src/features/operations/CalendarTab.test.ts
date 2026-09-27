import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CalendarTab } from './CalendarTab';
import type { OpsData } from './useOps';

// RLS legitimately returns all school sessions to a user who holds both roles.
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({
  locale: 'en', roles: ['teacher', 'admin'], session: { user: { id: 'me' } },
}) }));

describe('calendar role-view scope', () => {
  const starts_at = new Date(Date.now() + 86400000).toISOString();
  const ends_at = new Date(Date.now() + 90000000).toISOString();
  const data = {
    classes: [{ id: 'mine', name: 'My synthetic class' }, { id: 'other', name: 'Other synthetic class' }],
    profiles: [], user_roles: [], rooms: [],
    sessions: [
      { id: 'own-session', class_id: 'mine', teacher_id: 'me', starts_at, ends_at, status: 'scheduled' },
      { id: 'other-session', class_id: 'other', teacher_id: 'other-teacher', starts_at, ends_at, status: 'scheduled' },
    ],
  } as unknown as OpsData;
  const render = (admin: boolean) => renderToStaticMarkup(createElement(CalendarTab, { data, admin, run: async () => true }));
  it('shows only assigned sessions in the teacher view of a dual-role user', () => {
    const html = render(false);
    expect(html).toContain('My synthetic class');
    expect(html).not.toContain('Other synthetic class');
  });
  it('retains all sessions in the admin view', () => {
    const html = render(true);
    expect(html).toContain('My synthetic class');
    expect(html).toContain('Other synthetic class');
  });
});

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { inboxEn, inboxTh } from './copy';
import { schoolInboxEn, schoolInboxTh } from '../admin-v2/school-inbox.i18n';
import type { MatchResult, RegistrationRow } from './api';

const view = vi.hoisted(() => ({ locale: 'en' as 'en' | 'th', preview: false }));
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => ({ locale: view.locale, session: { user: { id: 'synthetic-admin' } }, roles: ['admin'] }) }));
vi.mock('../admin-v2/useAdminWorkspace', () => ({ useSharedAdminWorkspace: () => ({ enabled: view.preview }) }));
const rpc = vi.hoisted(() => vi.fn(async (..._args: unknown[]) => ({ data: null as unknown, error: null as unknown })));
vi.mock('../../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc }) }));
const { RegistrationInbox, MatchView, formatDay } = await import('./RegistrationInbox');
const { inboxError, registrationApi } = await import('./api');
const { tabFromPath } = await import('../OperationsPage');

// Synthetic values only (rule 38i).
const row: RegistrationRow = { id: 'r1', created_at: '2026-10-19T03:00:00Z', status: 'new', email: 'parent@example.test', course_id: 'c1', course: 'Python Start', weekdays: [1, 6], time_band: 'any', delete_after: '2027-04-17T03:00:00Z', linked_parent_id: null, known_parent: true, children: [{ position: 1, nickname: 'Mali', birth_year: 2017, linked_student_id: null }] };

describe('registration inbox', () => {
  afterEach(() => { view.locale = 'en'; view.preview = false; });
  it.each(['en', 'th'] as const)('keeps invalid dates readable in %s with preview on and off', locale => {
    view.locale = locale;
    const unknown = (locale === 'en' ? schoolInboxEn : schoolInboxTh).unknownDate;
    for (const value of ['invalid', '']) expect(formatDay(value, locale)).toBe(unknown);
    for (const preview of [false, true]) {
      view.preview = preview;
      const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
      client.setQueryData(['parent-registrations', 'synthetic-admin', 'new'], [{ ...row, created_at: 'invalid' }]);
      const html = renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(RegistrationInbox)));
      expect(html).toContain(unknown);
      if (preview) expect(html).toContain(`title="${unknown}"`);
      expect(html).not.toContain('Invalid Date');
    }
  });
  it('lists requests with date, email, course, children and the known-parent badge', () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    client.setQueryData(['parent-registrations', 'synthetic-admin', 'new'], [row]);
    const html = renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(RegistrationInbox)));
    for (const text of ['parent@example.test', 'Python Start', 'Mali (born 2017)', inboxEn.known, '19 Oct 2026', inboxEn.pick]) expect(html).toContain(text);
    for (const status of Object.values(inboxEn.statuses)) expect(html).toContain(`>${status}</option>`);
  });
  it('shows the matched parent with active and returning pupils, candidates and earlier requests', () => {
    const match: MatchResult = {
      parent: { id: 'p1', display_name: 'Test Parent', status: 'active', returning: false, last_class_ended: '2026-03-01', children: [
        { student_id: 's1', display_name: 'Mali', active: false, last_class_ended: '2026-03-01' }, { student_id: 's2', display_name: 'Test Pupil 2', active: true, last_class_ended: null }] },
      children: [{ position: 1, candidates: ['s1'] }], earlier_entries: [{ id: 'r0', created_at: '2026-05-01T03:00:00Z', status: 'declined', same_email: false }],
    };
    const html = renderToStaticMarkup(createElement(MatchView, { match, row, copy: inboxEn, locale: 'en' }));
    for (const text of ['Test Parent', inboxEn.returning('1 Mar 2026'), inboxEn.active, `${inboxEn.candidates}: Mali`, inboxEn.samePhone, 'Declined']) expect(html).toContain(text);
    expect(renderToStaticMarkup(createElement(MatchView, { match: { parent: null, children: [], earlier_entries: [] }, row, copy: inboxEn, locale: 'en' }))).toContain(inboxEn.matchNone);
  });
  it('turns server error codes into plain messages', () => {
    expect(['42501', 'P0002', '40001', '22023', 'XX000'].map(code => inboxError({ code }))).toEqual(['denied', 'missing', 'changed', 'invalid', 'failed']);
  });
  it('calls each admin RPC with its migration argument names and throws server errors', async () => {
    await registrationApi.list('new'); await registrationApi.reveal('r1'); await registrationApi.match('r1');
    await registrationApi.setStatus('r1', 'spam'); await registrationApi.link('r1', 'p1', [{ position: 1, student_id: 's1' }]); await registrationApi.remove('r1');
    expect(rpc.mock.calls).toEqual([
      ['list_parent_registrations', { p_status: 'new' }], ['reveal_parent_registration_contact', { p_id: 'r1' }], ['match_parent_registration', { p_id: 'r1' }],
      ['set_parent_registration_status', { p_id: 'r1', p_status: 'spam' }], ['link_parent_registration', { p_id: 'r1', p_parent: 'p1', p_children: [{ position: 1, student_id: 's1' }] }],
      ['delete_parent_registration', { p_id: 'r1' }]]);
    rpc.mockResolvedValueOnce({ data: null, error: { code: 'P0002' } });
    await expect(registrationApi.reveal('gone')).rejects.toMatchObject({ code: 'P0002' });
  });
  it('is an admin-only operations tab', () => {
    expect(tabFromPath('/admin/registrations')).toBe('registrations');
    expect(Object.keys(inboxTh).sort()).toEqual(Object.keys(inboxEn).sort());
    expect(formatDay('2026-03-01', 'en')).toBe('1 Mar 2026');
  });
});

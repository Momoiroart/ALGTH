import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PupilLeavePanel, SessionVisitors } from './PupilLeavePanel';
import { pupilLeaveEn, pupilLeaveTh } from './pupilLeave.i18n';
import { opsEn } from '../../../i18n/ops.en';
import { opsTh } from '../../../i18n/ops.th';
import type { ClassReplacements, PupilLeave } from './replacementModel';

vi.mock('../../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc: vi.fn() }) }));

const now = Date.parse('2026-11-10T00:00:00Z');
const lesson = { id: 'o', class_id: 'k', round_number: 1, kind: 'weekly', status: 'scheduled', unscheduled: false,
  starts_at: '2026-11-10T02:00:00Z', ends_at: '2026-11-10T03:00:00Z' };
const makeup = { ...lesson, id: 'm', kind: 'makeup', starts_at: '2026-11-12T02:00:00Z', ends_at: '2026-11-12T03:00:00Z' };
const other = { ...lesson, id: 'x', class_id: 'z', starts_at: '2026-11-11T02:00:00Z', ends_at: '2026-11-11T03:00:00Z' };
const members = [{ class_id: 'k', student_id: 's1' }, { class_id: 'k', student_id: 's2' }];
const profiles = [{ id: 's1', display_name: 'Pupil A' }, { id: 's2', display_name: 'Pupil B' }];
const leave: PupilLeave = { id: 'l1', student_id: 's1', display_name: 'Pupil A', original_id: 'o', host_id: null, state: 'pending', marked_present: false };
const labels: Record<string, string> = { k: 'Class K', z: 'Class Z' };

function view(replacements: ClassReplacements | undefined, locale: 'en' | 'th' = 'en', session: Record<string, unknown> = lesson) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (replacements) client.setQueryData(['class-replacements', 'org', 'k'], replacements);
  return renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(PupilLeavePanel, {
    session, sessions: [lesson, makeup, other], members, profiles, classLabel: (id: string) => labels[id] ?? '—', orgId: 'org', locale,
    copy: locale === 'en' ? pupilLeaveEn : pupilLeaveTh, opsCopy: locale === 'en' ? opsEn : opsTh, run: vi.fn(), disabled: false, now })));
}
const none: ClassReplacements = { links: [], closures: [], leaves: [] };

describe('15c (L5): the Pupil leave and make-up section of a booked class lesson', () => {
  it('says it is checking while the leaves load, and shows nothing for a lesson that cannot take leave', () => {
    const html = view(undefined);
    expect(html).toContain(pupilLeaveEn.title); expect(html).toContain(pupilLeaveEn.loading);
    expect(view(none, 'en', { ...lesson, kind: 'makeup' })).toBe('');
    expect(view(none, 'en', { ...lesson, status: 'cancelled' })).toBe('');
  });

  it.each(['en', 'th'] as const)('no leave yet in %s: says so and offers every pupil, by name', locale => {
    const copy = locale === 'en' ? pupilLeaveEn : pupilLeaveTh;
    const html = view(none, locale);
    expect(html).toContain('data-leave-empty'); expect(html).toContain(copy.empty); expect(html).toContain(copy.help);
    expect(html).toContain('<option value="s1">Pupil A</option>'); expect(html).toContain('<option value="s2">Pupil B</option>');
    expect(html).toContain(`>${copy.record}</button>`);
    expect(html).toContain('<p role="status" class="admin-replacement-done"></p>');
  });

  it('pending: offers own-class make-ups first and another class’s lessons, with Close and Withdraw but no question yet', () => {
    const html = view({ ...none, leaves: [leave] });
    expect(html).toContain('data-leave="pending"'); expect(html).toContain(pupilLeaveEn.states.pending);
    expect(html.indexOf('<option value="m">')).toBeGreaterThan(-1);
    expect(html.indexOf('<option value="m">')).toBeLessThan(html.indexOf('<option value="x">'));
    expect(html).toContain(`label="${pupilLeaveEn.ownClass} · Class K"`); expect(html).toContain('label="Class Z"');
    expect(html).toContain(`>${pupilLeaveEn.book}</button>`); expect(html).toContain(`>${pupilLeaveEn.close}</button>`);
    expect(html).toContain(`>${pupilLeaveEn.withdraw}</button>`); expect(html).not.toContain('admin-inline-ask');
    expect(html).not.toContain('<option value="s1">'); expect(html).toContain('<option value="s2">Pupil B</option>');
  });

  it('pending after its make-up meeting was cancelled: explains, and still offers Unbook', () => {
    const html = view({ ...none, leaves: [{ ...leave, host_id: 'gone' }] });
    expect(html).toContain(pupilLeaveEn.hostCancelled); expect(html).toContain(`>${pupilLeaveEn.unbook}</button>`);
  });

  it('booked in another class: names the class and the meeting, and offers Unbook', () => {
    const html = view({ ...none, leaves: [{ ...leave, host_id: 'x', state: 'booked' }] });
    expect(html).toContain('data-leave="booked"'); expect(html).toContain('data-host="x"'); expect(html).toContain('Class Z · ');
    expect(html).toContain(`>${pupilLeaveEn.unbook}</button>`); expect(html).not.toContain(`>${pupilLeaveEn.book}</button>`);
  });

  it('closed: offers Reopen; marked present is flagged; superseded leaves are hidden', () => {
    const html = view({ ...none, leaves: [{ ...leave, state: 'closed', marked_present: true }, { ...leave, id: 'l2', student_id: 's2', state: 'superseded' }] });
    expect(html).toContain('data-leave="closed"'); expect(html).toContain(`>${pupilLeaveEn.reopen}</button>`);
    expect(html).toContain(pupilLeaveEn.present); expect(html).not.toContain('data-leave-id="l2"');
  });

  it('every pupil on leave: says no one is left to record', () => {
    const html = view({ ...none, leaves: [leave, { ...leave, id: 'l2', student_id: 's2', display_name: 'Pupil B' }] });
    expect(html).toContain(pupilLeaveEn.noPupils); expect(html).not.toContain(`>${pupilLeaveEn.record}</button>`);
  });
});

describe('15c (L6): the make-up visitors line', () => {
  function visitors(data: unknown, session: Record<string, unknown> = makeup) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    if (data !== undefined) client.setQueryData(['session-visitors', 'org', session.id], data);
    return renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(SessionVisitors, { session, orgId: 'org', copy: pupilLeaveEn })));
  }
  it('names the visitors with the Guests hint, and shows nothing when no one visits', () => {
    const html = visitors([{ student_id: 's1', display_name: 'Pupil A' }, { student_id: 's3', display_name: null }]);
    expect(html).toContain(pupilLeaveEn.visitors); expect(html).toContain('<li>Pupil A</li>');
    expect(html).toContain(`<li>${pupilLeaveEn.unnamed}</li>`); expect(html).toContain(pupilLeaveEn.visitorsHint);
    expect(visitors([])).toBe(''); expect(visitors(undefined)).toBe('');
    expect(visitors([{ student_id: 's1', display_name: 'Pupil A' }], { ...makeup, status: 'cancelled' })).toBe('');
  });
});

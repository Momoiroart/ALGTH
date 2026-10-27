import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import { AuthProvider } from '../auth/AuthProvider';
import { formatBangkok } from './domain';
import { LogForm, ReviewCard } from './LogsTab';
import { reportEndError, reportEndState } from './reportEnd';
import { friendlyError, type OpsData } from './useOps';

const end = '2026-10-02T05:30:00.000Z';
const endMs = Date.parse(end);
const locales = [
  { locale: 'en', copy: opsEn, reportCopy: reportsEn },
  { locale: 'th', copy: opsTh, reportCopy: reportsTh },
] as const;
const clients: QueryClient[] = [];

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(endMs - 1); });
afterEach(() => { clients.splice(0).forEach(client => client.clear()); vi.useRealTimers(); });

describe('reportEndState', () => {
  it.each([
    ['one millisecond before', endMs - 1, false],
    ['at the exact end', endMs, true],
    ['one millisecond after', endMs + 1, true],
  ] as const)('allows reporting %s only if the boundary has been reached', (_name, now, ended) => {
    expect(reportEndState(end, now)).toEqual({ ended, endsAt: endMs });
  });

  it('compares the same Bangkok instant correctly even when the supplied date uses an offset', () => {
    expect(reportEndState('2026-10-02T12:30:00+07:00', endMs)).toEqual({ ended: true, endsAt: endMs });
  });

  it('uses the current clock when no explicit clock is supplied', () => {
    expect(reportEndState(end).ended).toBe(false);
    vi.setSystemTime(endMs);
    expect(reportEndState(end).ended).toBe(true);
  });

  it.each([undefined, null, '', 'not-a-date', '2026-99-99T00:00:00Z', 0, endMs, new Date(end), {}, [], true])('fails closed for an absent or invalid end: %j', value => {
    expect(reportEndState(value, endMs)).toEqual({ ended: false, endsAt: null });
  });

  it.each([NaN, Infinity, -Infinity])('fails closed for an invalid current clock: %j', now => {
    expect(reportEndState(end, now).ended).toBe(false);
  });

  it('rechecks an updated meeting end instead of retaining eligibility from its old time', () => {
    expect(reportEndState(end, endMs).ended).toBe(true);
    expect(reportEndState('2026-10-02T06:30:00Z', endMs).ended).toBe(false);
  });
});

const report = { id: 'synthetic-report', session_id: 'synthetic-session', updated_at: 'version-one', author_id: 'synthetic-teacher', status: 'submitted', present: 1, total: 1, lessons: ['synthetic-lesson'], guests: 0 };
const session = (endsAt: unknown) => ({ id: 'synthetic-session', class_id: 'synthetic-class', starts_at: '2026-10-02T04:30:00Z', ends_at: endsAt, status: 'scheduled' });
const data = (endsAt: unknown, missingSession = false): OpsData => ({
  classes: [{ id: 'synthetic-class', name: 'Synthetic class', needs_admin_review: false }],
  sessions: missingSession ? [] : [session(endsAt)],
  class_members: [], attendance: [], profiles: [{ id: 'synthetic-teacher', display_name: 'Synthetic teacher' }],
  lessons: [], class_courses: [], courses: [], modules: [],
} as unknown as OpsData);

function render(node: ReactNode, locale: 'en' | 'th') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(['evidence', report.id, report.updated_at], { matches: true, flags: [] });
  clients.push(client);
  return renderToStaticMarkup(createElement(QueryClientProvider, { client,
    children: createElement(AuthProvider, { locale, children: node }),
  }));
}
function button(html: string, label: string) {
  const result = html.match(/<button\b[^>]*>.*?<\/button>/g)?.find(markup => markup.endsWith(`>${label}</button>`));
  expect(result, `Expected a visible button labelled ${label}`).toBeDefined();
  return result!;
}
function helpIsConnected(html: string, control: string) {
  const id = /aria-describedby="([^"]+)"/.exec(control)?.[1];
  expect(id).toBeTruthy();
  const openingTag = html.match(new RegExp(`<p\\b[^>]*id="${id}"[^>]*>`))?.[0];
  expect(openingTag).toContain('role="status"');
}

describe('teacher report form end boundary', () => {
  const form = (endsAt: unknown) => createElement(LogForm, {
    session: session(endsAt), data: data(endsAt), title: 'Synthetic class', initiallyOpen: true,
    existing: { ...report, status: 'draft' }, run: async () => true,
  });

  // Step 1 (Owner deck a1): Submit is hidden until the class has ended; the end time says why. The server still checks.
  it.each(locales)('hides Submit before the meeting ends and shows the end time instead in $locale', ({ locale, copy, reportCopy }) => {
    const html = render(form(end), locale);
    expect(button(html, copy.saveDraft)).not.toContain('disabled');
    expect(html).not.toContain(`>${copy.submit}</button>`);
    expect(html).toMatch(new RegExp(`<p\\b[^>]*role="status"[^>]*>${reportCopy.reportEndWait.split('{time}')[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
    expect(html).toContain(reportCopy.reportEndWait.replace('{time}', formatBangkok(end, locale)));
    expect(html).toContain(locale === 'en' ? '(Bangkok time)' : '(เวลาไทย)');
  });

  it.each(locales)('enables Submit at the exact end and afterward in $locale', ({ locale, copy, reportCopy }) => {
    for (const now of [endMs, endMs + 1]) {
      vi.setSystemTime(now);
      const html = render(form(end), locale);
      expect(button(html, copy.submit)).not.toContain('disabled');
      expect(button(html, copy.submit)).not.toContain('aria-describedby');
      expect(button(html, copy.saveDraft)).not.toContain('disabled');
      expect(html).not.toContain(reportCopy.reportEndUnknown);
      expect(html).not.toContain(reportCopy.reportEndWait.replace('{time}', formatBangkok(end, locale)));
    }
  });

  it.each(locales)('hides Submit but preserves Draft for missing or invalid end times in $locale', ({ locale, copy, reportCopy }) => {
    for (const endsAt of [undefined, 'invalid']) {
      const html = render(form(endsAt), locale);
      expect(html).not.toContain(`>${copy.submit}</button>`);
      expect(button(html, copy.saveDraft)).not.toContain('disabled');
      expect(html).toContain(reportCopy.reportEndUnknown);
    }
  });
});

describe('admin report review end boundary', () => {
  const card = (endsAt: unknown, missingSession = false) => createElement(ReviewCard, {
    log: report, data: data(endsAt, missingSession), run: async () => true,
  });

  it.each(locales)('lets the server decide Approve even when the device clock is before the end in $locale', ({ locale, copy, reportCopy }) => {
    const html = render(card(end), locale);
    expect(html).toContain(copy.evidenceOk);
    const approve = button(html, copy.approve);
    expect(approve).not.toContain('disabled');
    helpIsConnected(html, approve);
    expect(button(html, copy.reject)).not.toContain('disabled');
    expect(html).toContain(reportCopy.reviewEndWait.replace('{time}', formatBangkok(end, locale)));
    expect(html).not.toContain(locale === 'en' ? 'You can save a draft during class.' : 'ระหว่างคาบบันทึกฉบับร่างได้');
  });

  it.each(locales)('enables Approve at the exact end and afterward in $locale', ({ locale, copy, reportCopy }) => {
    for (const now of [endMs, endMs + 1]) {
      vi.setSystemTime(now);
      const html = render(card(end), locale);
      expect(button(html, copy.approve)).not.toContain('disabled');
      expect(button(html, copy.reject)).not.toContain('disabled');
      expect(html).not.toContain(reportCopy.reviewEndUnknown);
      expect(html).not.toContain(reportCopy.reviewEndWait.replace('{time}', formatBangkok(end, locale)));
    }
  });

  it.each(locales)('fails closed when the session or its end is unavailable in $locale', ({ locale, copy, reportCopy }) => {
    for (const [endsAt, missingSession] of [[end, true], [undefined, false], ['invalid', false]] as const) {
      const html = render(card(endsAt, missingSession), locale);
      expect(button(html, copy.approve)).toContain('disabled=""');
      expect(button(html, copy.reject)).not.toContain('disabled');
      expect(html).toContain(reportCopy.reviewEndUnknown);
    }
  });
});

it.each(locales)('maps only the known server refusal to safe end-boundary guidance in $locale', ({ copy }) => {
  expect(friendlyError({ code: 'P0001', message: 'Session has not ended', details: 'private row contents' }, copy)).toBe(copy.errors.sessionNotEnded);
  expect(friendlyError({ code: 'P0001', message: 'Unexpected private server text' }, copy)).toBe(copy.saveError);
  expect(friendlyError({ code: '42501', message: 'Session has not ended' }, copy)).toBe(copy.errors.denied);
  expect(friendlyError({ message: 'Session has not ended' }, copy)).toBe(copy.saveError);
});

it.each(locales)('gives teacher and admin distinct server-refusal guidance in $locale', ({ reportCopy }) => {
  const error = { code: 'P0001', message: 'Session has not ended', details: 'private row' };
  expect(reportEndError(error, 'submit', reportCopy)).toBe(reportCopy.submitBeforeEnd);
  expect(reportEndError(error, 'approve', reportCopy)).toBe(reportCopy.approveBeforeEnd);
  expect(reportCopy.approveBeforeEnd).not.toBe(reportCopy.submitBeforeEnd);
  expect(reportEndError({ ...error, code: '42501' }, 'approve', reportCopy)).toBeNull();
  expect(reportEndError({ ...error, message: 'private unknown message' }, 'approve', reportCopy)).toBeNull();
});

describe('admin send-back and resent history (rework row 4)', () => {
  it.each(locales)('opens the reason form inline instead of a browser prompt in $locale', ({ locale, copy, reportCopy }) => {
    const html = render(createElement(ReviewCard, { log: report, data: data(end), run: async () => true }), locale);
    expect(button(html, copy.reject)).toContain('aria-expanded="false"');
    expect(html).not.toContain(reportCopy.sendBackConfirm);
  });

  it.each(locales)('shows the round, the earlier reason, the reply and what changed in $locale', ({ locale, reportCopy }) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    client.setQueryData(['evidence', report.id, report.updated_at], { matches: true, flags: [] });
    client.setQueryData(['log-reviews', report.id, report.updated_at], [
      { round: 1, reason: 'Synthetic reason', reply: 'Synthetic reply', seen: { lessons: ['synthetic-lesson'], present: 0, total: 1, guests: 0, note: '' } },
    ]);
    clients.push(client);
    const html = renderToStaticMarkup(createElement(QueryClientProvider, { client,
      children: createElement(AuthProvider, { locale, children: createElement(ReviewCard, { log: report, data: data(end), run: async () => true }) }),
    }));
    expect(html).toContain(reportCopy.resentRound.replace('{n}', '2'));
    expect(html).toContain('Synthetic reason');
    expect(html).toContain('Synthetic reply');
    expect(html).toContain(`${reportCopy.changeFields.attendance}: 0/1 → 1/1`);
  });
});

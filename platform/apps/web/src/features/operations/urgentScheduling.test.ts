import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import { CustomClassDialog } from './LogsTab';
import { urgentClassError } from './reportModel';
import { nextExtraTime, urgentRpc, urgentStart, type UrgentPurpose } from './urgentScheduling';
import { rpc } from './useOps';

vi.mock('./useOps', () => ({ rpc: vi.fn() }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en' }) }));
const now = Date.parse('2026-10-02T03:00:00Z'); // 10:00 Bangkok.
const locales = [{ locale: 'en', copy: reportsEn }, { locale: 'th', copy: reportsTh }] as const;
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(now); });
afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); });

describe('urgentStart', () => {
  it.each([
    ['schedule', '09:59', 'today'], ['schedule', '10:00', null], ['schedule', '10:01', null],
    ['report', '09:59', null], ['report', '10:00', null], ['report', '10:01', 'future'],
  ] as const)('keeps %s separate at %s', (purpose, time, error) => {
    const result = urgentStart('2026-10-02', time, purpose, now);
    expect(result.error).toBe(error);
    if (error) expect(result.startsAt).toBeNull();
    else expect(result.startsAt).toBe(`2026-10-02T0${Number(time.slice(0, 2)) - 7}:${time.slice(3)}:00.000Z`);
  });

  it('uses the default current clock and emits an unambiguous UTC instant', () => {
    expect(urgentStart('2026-10-02', '12:45', 'schedule')).toEqual({ startsAt: '2026-10-02T05:45:00.000Z', error: null });
  });

  it('does not round a start minute forward past a clock that is already inside that minute', () => {
    expect(urgentStart('2026-10-02', '10:00', 'schedule', now + 1)).toEqual({ startsAt: null, error: 'today' });
    expect(urgentStart('2026-10-02', '10:00', 'report', now + 1).error).toBeNull();
  });

  it('rejects planning tomorrow or yesterday while retrospective reporting still allows yesterday', () => {
    expect(urgentStart('2026-10-03', '10:00', 'schedule', now).error).toBe('today');
    expect(urgentStart('2026-10-01', '10:00', 'schedule', now).error).toBe('today');
    expect(urgentStart('2026-10-01', '10:00', 'report', now).error).toBeNull();
    expect(urgentStart('2026-10-03', '10:00', 'report', now).error).toBe('future');
  });

  it('uses the new Bangkok day while UTC is still yesterday', () => {
    const afterMidnight = Date.parse('2026-10-01T17:05:00Z'); // 2 October, 00:05 Bangkok.
    expect(urgentStart('2026-10-02', '00:15', 'schedule', afterMidnight)).toEqual({ startsAt: '2026-10-01T17:15:00.000Z', error: null });
    expect(urgentStart('2026-10-01', '23:59', 'schedule', afterMidnight).error).toBe('today');
    expect(urgentStart('2026-10-02', '00:15', 'report', afterMidnight).error).toBe('future');
    expect(urgentStart('2026-10-01', '23:59', 'report', afterMidnight).error).toBeNull();
  });

  it('does not allow the next Bangkok day merely because it has the same UTC date', () => {
    const beforeMidnight = Date.parse('2026-10-02T16:59:00Z');
    expect(urgentStart('2026-10-02', '23:59', 'schedule', beforeMidnight).error).toBeNull();
    expect(urgentStart('2026-10-03', '00:00', 'schedule', beforeMidnight).error).toBe('today');
  });

  it.each(['', '2026-1-02', ' 2026-10-02', '2026-10-02 ', '2026-00-02', '2026-13-02', '2026-01-00', '2026-01-32', '2026-04-31', '2026-02-29', '2100-02-29', '1969-12-31', '2101-01-01'])('rejects invalid, normalized or out-of-range dates: %s', date => {
    expect(urgentStart(date, '10:00', 'report', now)).toEqual({ startsAt: null, error: 'date' });
    expect(urgentStart(date, '10:00', 'schedule', now)).toEqual({ startsAt: null, error: 'date' });
  });

  it.each(['', '9:30', '24:00', '10:60', '10:00:00', ' 10:00', '10:00 ', '-1:00'])('rejects malformed times instead of normalizing them: %s', time => {
    expect(urgentStart('2026-10-02', time, 'schedule', now)).toEqual({ startsAt: null, error: 'time' });
  });

  it('allows real leap days and the documented date-range boundaries', () => {
    expect(urgentStart('2024-02-29', '00:00', 'report', now)).toEqual({ startsAt: '2024-02-28T17:00:00.000Z', error: null });
    expect(urgentStart('2000-02-29', '00:00', 'report', now).error).toBeNull();
    expect(urgentStart('1970-01-01', '00:00', 'report', now)).toEqual({ startsAt: '1969-12-31T17:00:00.000Z', error: null });
    const lastDay = Date.parse('2100-12-31T00:00:00+07:00');
    expect(urgentStart('2100-12-31', '23:59', 'schedule', lastDay).error).toBeNull();
  });

  it.each([NaN, Infinity, -Infinity])('fails closed when the current clock is invalid: %j', clock => {
    expect(urgentStart('2026-10-02', '10:00', 'schedule', clock)).toEqual({ startsAt: null, error: 'date' });
  });
});

it.each([
  ['schedule', false, 'schedule_extra_session'], ['schedule', true, 'schedule_extra_class_session'],
  ['report', false, 'create_unscheduled_session'], ['report', true, 'create_unscheduled_class_session'],
] as const)('routes %s with newClass=%s to %s', (purpose, newClass, expected) => {
  expect(urgentRpc(purpose, newClass)).toBe(expected);
});

describe('nextExtraTime', () => {
  it.each([
    ['2026-10-02T10:00:00+07:00', '10:15'], ['2026-10-02T10:13:59+07:00', '10:15'],
    ['2026-10-02T10:14:00+07:00', '10:15'], ['2026-10-02T10:14:01+07:00', '10:30'],
    ['2026-10-02T10:15:00+07:00', '10:30'], ['2026-10-02T23:30:00+07:00', '23:45'],
    ['2026-10-02T23:45:00+07:00', '23:59'], ['2026-10-02T23:59:30+07:00', '23:59'],
    ['2026-10-01T17:00:00Z', '00:15'],
  ])('suggests a Bangkok quarter-hour or same-day cap for %s', (clock, expected) => {
    expect(nextExtraTime(Date.parse(clock))).toBe(expected);
  });

  it('uses the default clock without suggesting midnight on a different day', () => {
    expect(nextExtraTime()).toBe('10:15');
    vi.setSystemTime(Date.parse('2026-10-02T23:59:30+07:00'));
    const time = nextExtraTime();
    expect(time).toBe('23:59');
    expect(urgentStart('2026-10-02', time, 'schedule').error).toBe('today');
  });
});

describe('real urgent-class dialog modes', () => {
  const modeCases = locales.flatMap(({ locale, copy }) => (['schedule', 'report'] as const).flatMap(purpose =>
    [false, true].map(hasClasses => ({ locale, copy, purpose, hasClasses }))));
  it.each(modeCases)('renders $locale $purpose with current classes=$hasClasses, without submitting anything', ({ copy, purpose, hasClasses }) => {
    // The UTC date is still 1 October. Both form bounds must use Bangkok's 2 October.
    vi.setSystemTime(Date.parse('2026-10-01T17:05:00Z'));
    const run = vi.fn(async () => true), onClose = vi.fn(), onCreated = vi.fn();
    const html = renderToStaticMarkup(createElement(CustomClassDialog, {
      purpose, open: true, classes: hasClasses ? [{ id: 'synthetic-class', name: 'Synthetic class <A>' }] : [],
      sessions: [], rooms: [], defaultClass: '', defaultDay: '2026-09-01', copy, run, onClose, onCreated,
    }));
    const scheduling = purpose === 'schedule';
    expect(html).toContain(`<h2 id="report-custom-title">${scheduling ? copy.extraOpen : copy.customTitle}</h2>`);
    expect(html).toContain(scheduling ? copy.extraHelp : copy.customHelp);
    expect(html).toContain(`>${scheduling ? copy.extraCreate : copy.customCreate}</button>`);
    expect(html).not.toContain(`>${scheduling ? copy.customCreate : copy.extraCreate}</button>`);
    expect(html).toContain(copy.cancel);
    const date = html.match(/<input\b[^>]*id="report-custom-date"[^>]*>/)?.[0];
    expect(date).toContain(`min="${scheduling ? '2026-10-02' : '1970-01-01'}"`);
    expect(date).toContain('max="2026-10-02"');
    const existing = html.match(/<input\b[^>]*name="class-mode"[^>]*value="existing"[^>]*>/)?.[0];
    const newClass = html.match(/<input\b[^>]*name="class-mode"[^>]*value="new"[^>]*>/)?.[0];
    expect(existing).toBeDefined(); expect(newClass).toBeDefined();
    if (hasClasses) {
      expect(existing).toContain('checked=""'); expect(existing).not.toContain('disabled');
      expect(newClass).not.toContain('checked');
      expect(html).toContain('Synthetic class &lt;A&gt;');
      expect(html).toContain(copy.customExistingHelp);
      expect(html).not.toContain('id="report-custom-class-name"');
    } else {
      expect(existing).toContain('disabled=""'); expect(existing).not.toContain('checked');
      expect(newClass).toContain('checked=""');
      expect(html).toContain(copy.customNoClasses);
      expect(html).toContain(scheduling ? copy.extraNewHelp : copy.customNewHelp);
      expect(html).not.toContain(scheduling ? copy.customNewHelp : copy.extraNewHelp);
      expect(html).toContain('id="report-custom-class-name"');
    }
    expect(run).not.toHaveBeenCalled(); expect(rpc).not.toHaveBeenCalled();
    expect(onCreated).not.toHaveBeenCalled(); expect(onClose).not.toHaveBeenCalled();
  });

  it.each(['schedule', 'report'] as const)('renders no creation form when the %s dialog is closed', (purpose: UrgentPurpose) => {
    const html = renderToStaticMarkup(createElement(CustomClassDialog, {
      purpose, open: false, classes: [], sessions: [], rooms: [], defaultClass: '', defaultDay: '', copy: reportsEn,
      run: async () => true, onClose: () => {}, onCreated: () => {},
    }));
    expect(html).not.toContain('<form');
    expect(html).not.toContain('id="report-custom-date"');
    expect(rpc).not.toHaveBeenCalled();
  });
});

it.each(locales)('maps the known scheduling refusal to safe localized guidance in $locale', ({ copy }) => {
  expect(urgentClassError({ code: '22023', message: 'Extra session must start today at or after now' }, copy)).toBe(copy.extraTimeError);
  expect(urgentClassError({ code: '22023', message: 'private raw database detail' }, copy)).toBe(copy.customError);
  expect(urgentClassError({ code: '23P01', message: 'private teacher overlap detail' }, copy)).toBe(copy.customConflict);
});

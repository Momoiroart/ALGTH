import { describe, expect, it } from 'vitest';
import { bangkokInputToIso, exportICS, formatMeetingSpan, toCSV } from './domain';

describe('operations helpers', () => {
  it('compacts same-day meeting ranges and retains both dates across Bangkok midnight', () => {
    const same = formatMeetingSpan('2026-11-13T22:30:00Z', '2026-11-14T00:00:00Z', 'en');
    expect(same.match(/Sat/g)).toHaveLength(1);
    expect(same.match(/14 Nov/g)).toHaveLength(1);
    expect(same).toContain('05:30'); expect(same).toContain('07:00');
    expect(same).not.toContain('2026'); expect(same.length).toBeLessThanOrEqual(32);
    const crossing = formatMeetingSpan('2026-11-14T16:30:00Z', '2026-11-14T18:00:00Z', 'en');
    expect(crossing).toContain('14 Nov'); expect(crossing).toContain('15 Nov');
    expect(crossing).toContain('23:30'); expect(crossing).toContain('01:00');
    const thai = formatMeetingSpan('2026-11-13T22:30:00Z', '2026-11-14T00:00:00Z', 'th');
    expect(thai).toContain('05:30'); expect(thai).toContain('07:00');
    expect(formatMeetingSpan('2026-11-13T22:30:00Z', '2026-11-14T00:00:00Z', 'en', true)).toContain('2026');
    expect(formatMeetingSpan('2026-11-13T22:30:00Z', '2026-11-14T00:00:00Z', 'th', true)).toContain('2569');
    const yearBoundary = formatMeetingSpan('2026-12-31T16:30:00Z', '2026-12-31T18:00:00Z', 'en');
    expect(yearBoundary).toContain('2026'); expect(yearBoundary).toContain('2027');
  });
  it('exports escaped events with a previous-day 08:00 Bangkok reminder', () => {
    const text = exportICS([{ id: 'test', starts_at: '2026-09-26T03:00:00Z', ends_at: '2026-09-26T04:30:00Z', name: 'A, B\nX', room: 'R;1' }]);
    expect(text).toContain('TRIGGER;VALUE=DATE-TIME:20260925T010000Z');
    expect(text).toContain('SUMMARY:A\\, B\\nX');
    expect(text).toContain('LOCATION:R\\;1');
    expect(text).toContain('DTEND:20260926T043000Z');
  });
  it('reminds on the Bangkok previous day for early-morning UTC classes', () => {
    // 2026-09-26 06:00 Bangkok is 2026-09-25 23:00 UTC.
    expect(exportICS([{ id: 'x', starts_at: '2026-09-25T23:00:00Z', ends_at: '2026-09-26T00:30:00Z', name: 'n', room: '' }])).toContain('TRIGGER;VALUE=DATE-TIME:20260925T010000Z');
  });
  it('writes CSV with quoting and formula protection', () => {
    expect(toCSV([['a,b', 'say "hi"', '=SUM(A1)', 600, null]])).toBe('﻿"a,b","say ""hi""",\'=SUM(A1),600,\r\n');
  });
  it('reads datetime-local input as Bangkok time', () => {
    expect(bangkokInputToIso('2026-09-26T10:30')).toBe('2026-09-26T03:30:00.000Z');
    expect(() => bangkokInputToIso('tomorrow')).toThrow();
  });
});

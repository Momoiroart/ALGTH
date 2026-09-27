import { describe, expect, it } from 'vitest';
import { bangkokInputToIso, exportICS, toCSV } from './domain';

describe('operations helpers', () => {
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

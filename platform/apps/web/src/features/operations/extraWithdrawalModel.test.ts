import { describe, expect, it } from 'vitest';
import { reportsEn } from '../../i18n/reports.en';
import { reportsTh } from '../../i18n/reports.th';
import { canWithdrawExtra, withdrawalError } from './extraWithdrawalModel';

const session = { id: 'meeting', unscheduled: true, status: 'scheduled', created_by: 'teacher', starts_at: '2099-10-02T05:00:00Z' };
describe('extra withdrawal availability', () => {
  it.each([null, 'draft', 'rejected'])('allows the creating teacher before the start with report %s', status => {
    expect(canWithdrawExtra(session, 'teacher', true, status)).toBe(true);
  });
  it.each(['submitted', 'approved', 'imported', undefined, 'unknown'])('blocks report status %s or an unknown report check', status => {
    expect(canWithdrawExtra(session, 'teacher', true, status)).toBe(false);
  });
  it('needs an authenticated teacher, the creator, a scheduled session and the extra marker', () => {
    expect(canWithdrawExtra(session, undefined, true, null)).toBe(false);
    expect(canWithdrawExtra(session, 'teacher', false, null)).toBe(false);
    expect(canWithdrawExtra(session, 'other', true, null)).toBe(false);
    expect(canWithdrawExtra({ ...session, status: 'cancelled' }, 'teacher', true, null)).toBe(false);
    expect(canWithdrawExtra({ ...session, unscheduled: false }, 'teacher', true, null)).toBe(false);
  });
  it('does not use the device clock to limit the existing before/after-start withdrawal right', () => {
    expect(canWithdrawExtra({ ...session, starts_at: '2000-01-01T00:00:00Z' }, 'teacher', true, null)).toBe(true);
  });
});

it.each([reportsEn, reportsTh])('maps only known server refusals and never leaks a private message', copy => {
  expect(withdrawalError({ code: '42501', message: 'Pay period is locked' }, copy)).toBe(copy.withdrawLocked);
  expect(withdrawalError({ code: '42501', message: 'Session has a submitted log' }, copy)).toBe(copy.withdrawReported);
  expect(withdrawalError({ code: '42501', message: 'Session unavailable' }, copy)).toBe(copy.withdrawUnavailable);
  expect(withdrawalError({ code: 'P0001', message: 'Session unavailable' }, copy)).toBe(copy.withdrawError);
  expect(withdrawalError({ code: '42501', message: 'private row contents' }, copy)).toBe(copy.withdrawError);
  expect(withdrawalError(null, copy)).toBe(copy.withdrawError);
});

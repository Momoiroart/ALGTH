import { describe, expect, it, vi } from 'vitest';
import { CodeError, adminCodeNeeded, cleanCode, codeFailure, deviceFailure, groupedKey, leftoverFactors, nextDeviceName, verifyAdminCode, type CodeMfa } from './totp';

describe('adminCodeNeeded: who is asked for a code (O52, optional)', () => {
  it('asks an admin who added a device and has not typed its code yet', () => {
    expect(adminCodeNeeded(['admin'], { currentLevel: 'aal1', nextLevel: 'aal2' })).toBe(true);
    expect(adminCodeNeeded(['admin', 'teacher'], { currentLevel: 'aal1', nextLevel: 'aal2' })).toBe(true);
  });
  it('lets an admin with no device in exactly as before', () => {
    expect(adminCodeNeeded(['admin'], { currentLevel: 'aal1', nextLevel: 'aal1' })).toBe(false);
  });
  it('does not ask again once the code was typed', () => {
    expect(adminCodeNeeded(['admin'], { currentLevel: 'aal2', nextLevel: 'aal2' })).toBe(false);
  });
  it('never asks students, parents or teachers, even with a device', () => {
    for (const role of ['student', 'parent', 'teacher'] as const) expect(adminCodeNeeded([role], { currentLevel: 'aal1', nextLevel: 'aal2' })).toBe(false);
  });
  it('asks nobody when the levels are missing (no session yet)', () => {
    expect(adminCodeNeeded(['admin'], { currentLevel: null, nextLevel: null })).toBe(false);
  });
});

describe('code helpers', () => {
  it('keeps digits only, so pasted spaces and dashes still work', () => {
    expect(cleanCode(' 123 456 ')).toBe('123456');
    expect(cleanCode('123-456')).toBe('123456');
  });
  it('reads statuses as the sign-in page does', () => {
    expect(codeFailure(429)).toBe('locked');
    expect(codeFailure(422)).toBe('wrong');
    expect(codeFailure(400)).toBe('wrong');
    expect(codeFailure(0)).toBe('network');
    expect(codeFailure(undefined)).toBe('network');
    expect(codeFailure(503)).toBe('network');
  });
  it('names a new device phone, then backup, and stops at 2', () => {
    expect(nextDeviceName([])).toBe('phone');
    expect(nextDeviceName([{ id: 'a', friendly_name: 'phone', factor_type: 'totp', status: 'verified' }])).toBe('backup');
    expect(nextDeviceName([{ id: 'b', friendly_name: 'backup', factor_type: 'totp', status: 'verified' }])).toBe('phone');
    expect(nextDeviceName([{ id: 'a', friendly_name: 'phone', factor_type: 'totp', status: 'verified' }, { id: 'b', friendly_name: 'backup', factor_type: 'totp', status: 'verified' }])).toBeNull();
  });
  it('finds unfinished enrolments only', () => {
    expect(leftoverFactors([
      { id: 'a', factor_type: 'totp', status: 'verified' }, { id: 'b', factor_type: 'totp', status: 'unverified' }, { id: 'c', factor_type: 'phone', status: 'unverified' },
    ]).map(factor => factor.id)).toEqual(['b']);
  });
  it('reads a device change failure as a refusal or the connection', () => {
    expect(deviceFailure({ status: 403 })).toBe('failed');
    expect(deviceFailure({ status: 0 })).toBe('network');
    expect(deviceFailure({ status: 500 })).toBe('network');
    expect(deviceFailure(new Error('offline'))).toBe('network');
  });
  it('groups the setup key by 4', () => { expect(groupedKey('ABCDEFGHIJ')).toBe('ABCD EFGH IJ'); });
});

const mfa = (devices: string[], answers: Record<string, number | null>, listStatus?: number): CodeMfa & { tried: string[] } => {
  const tried: string[] = [];
  return {
    tried,
    listFactors: vi.fn(async () => listStatus === undefined ? { data: { totp: devices.map(id => ({ id })) }, error: null } : { data: null, error: { status: listStatus } }),
    challengeAndVerify: vi.fn(async ({ factorId }: { factorId: string; code: string }) => { tried.push(factorId); const status = answers[factorId]; return { error: status === null ? null : { status } }; }),
  };
};
const problem = async (promise: Promise<void>) => { try { await promise; return 'ok'; } catch (error) { return error instanceof CodeError ? error.problem : 'other'; } };

describe('verifyAdminCode', () => {
  it('accepts a code from either device', async () => {
    const two = mfa(['phone', 'backup'], { phone: 422, backup: null });
    expect(await problem(verifyAdminCode(two, '123 456'))).toBe('ok');
    expect(two.tried).toEqual(['phone', 'backup']);
    expect(two.challengeAndVerify).toHaveBeenLastCalledWith({ factorId: 'backup', code: '123456' });
  });
  it('says wrong when no device accepts it', async () => {
    expect(await problem(verifyAdminCode(mfa(['phone', 'backup'], { phone: 422, backup: 422 }), '123456'))).toBe('wrong');
  });
  it('stops at too many tries or no connection', async () => {
    const locked = mfa(['phone', 'backup'], { phone: 429, backup: null });
    expect(await problem(verifyAdminCode(locked, '123456'))).toBe('locked');
    expect(locked.tried).toEqual(['phone']);
    expect(await problem(verifyAdminCode(mfa(['phone'], { phone: 0 }), '123456'))).toBe('network');
    expect(await problem(verifyAdminCode(mfa(['phone'], {}, 0), '123456'))).toBe('network');
  });
  it('does not send a short code', async () => {
    const one = mfa(['phone'], { phone: null });
    expect(await problem(verifyAdminCode(one, '12 34'))).toBe('short');
    expect(one.listFactors).not.toHaveBeenCalled();
  });
});

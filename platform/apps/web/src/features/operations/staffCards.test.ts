import { describe, expect, it } from 'vitest';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';
import { canGiveNewCard, isMissingFunction, isStaffCard, newCardErrorText, pendingRows, pendingView, requestNewCard } from './staffCards';

describe('New card and the pending list (C4; Claude 30 Sep 07:46 REQUEST)', () => {
  it('takes a card only whole, and pending rows only as ID and name', () => {
    expect(isStaffCard({ user_id: 't2', email: 'synthetic.teacher@example.test', temporary_password: 'SYNTHCARD234' })).toBe(true);
    for (const bad of [null, {}, { user_id: 't2', email: 'x@example.test' }, { user_id: 't2', email: 'x@example.test', temporary_password: '' }, 'card'])
      expect(isStaffCard(bad)).toBe(false);
    expect(pendingRows([{ user_id: 't2', display_name: 'Synthetic Active' }, { user_id: 7 }, null, { display_name: 'x' }]))
      .toEqual([{ user_id: 't2', display_name: 'Synthetic Active' }]);
    expect(pendingRows({ rows: [] })).toEqual([]);
  });
  it('shows nothing before C4 is installed, the check, its Retry after another failure, or the list', () => {
    const missing = { code: 'PGRST202', message: 'Could not find the function' };
    expect(isMissingFunction(missing)).toBe(true);
    expect(isMissingFunction({ code: '42883' })).toBe(true);
    expect(isMissingFunction({ code: '42501' })).toBe(false);
    expect(pendingView({ isPending: false, isError: true, error: missing })).toBe('hidden');
    expect(pendingView({ isPending: false, isError: true, error: { code: '42501' } })).toBe('retry');
    expect(pendingView({ isPending: true, isError: false, error: null })).toBe('loading');
    expect(pendingView({ isPending: false, isError: false, error: null, data: [] })).toBe('list');
  });
  it('offers New card once C4 is installed, on every teacher row but the own and other admins\' (paused ones too)', () => {
    expect(canGiveNewCard(true, { self: false, isAdmin: false })).toBe(true);
    expect(canGiveNewCard(false, { self: false, isAdmin: false })).toBe(false);
    expect(canGiveNewCard(true, { self: true, isAdmin: false })).toBe(false);
    expect(canGiveNewCard(true, { self: false, isAdmin: true })).toBe(false);
  });
  it('asks with the ID only, and takes only a whole card for that teacher', async () => {
    const card = { user_id: 't2', email: 'synthetic.teacher@example.test', temporary_password: 'SYNTHCARD234' };
    const calls: unknown[] = [];
    const answer = (value: unknown) => async (name: string, body: Record<string, unknown>) => { calls.push([name, body]); return value; };
    expect(await requestNewCard(answer({ ok: true, card }), 't2', opsEn)).toEqual({ card });
    expect(calls).toEqual([['reset-staff-password', { user_id: 't2' }]]);
    for (const odd of [{ ok: true, card: { ...card, user_id: 't3' } }, { ok: true }, null, { ok: true, card: { ...card, temporary_password: '' } }])
      expect(await requestNewCard(answer(odd), 't2', opsEn)).toEqual({ error: opsEn.newCardErrors.notConfirmed });
    const refused = (code: string) => async () => { throw Object.assign(new Error('account'), { code }); };
    expect(await requestNewCard(refused('try_again'), 't2', opsTh)).toEqual({ error: opsTh.newCardErrors.tryAgain });
    expect(await requestNewCard(refused('account_not_eligible'), 't2', opsEn)).toEqual({ error: opsEn.newCardErrors.notEligible });
  });
  it('the lost-phone help: an incident, the Owner told at once, paused until a new password (Claude 08:22)', () => {
    expect(opsEn.staffLostPhoneHelp).toMatch(/incident \(rule 36\).*tell the Owner at once.*paused until the teacher has a new password/);
    expect(opsTh.staffLostPhoneHelp).toMatch(/แจ้งเจ้าของโรงเรียนทันที.*กฎข้อ 36.*พักบัญชีไว้จนกว่าครูจะได้รหัสผ่านใหม่/);
  });
  it("words each of reset-staff-password's refusals in both languages, and never passes the server's text on", () => {
    for (const copy of [opsEn, opsTh]) {
      expect(newCardErrorText('account_not_eligible', copy)).toBe(copy.newCardErrors.notEligible);
      expect(newCardErrorText('operation_failed', copy)).toBe(copy.newCardErrors.notConfirmed);
      expect(newCardErrorText('edge_failed', copy)).toBe(copy.newCardErrors.notConfirmed);
      expect(newCardErrorText('try_again', copy)).toBe(copy.newCardErrors.tryAgain);
      expect(newCardErrorText('admin_required', copy)).toBe(copy.newCardErrors.adminOnly);
      expect(newCardErrorText('mfa_required', copy)).toBe(copy.newCardErrors.mfa);
      for (const other of ['invalid_request', 'authentication_required', 'server_configuration', undefined, 'Synthetic provider text'])
        expect(newCardErrorText(other, copy)).toBe(copy.newCardErrors.failed);
    }
    expect(opsEn.newCardConfirm('Synthetic Active')).toBe('Give Synthetic Active a new card? The old password stops working and Synthetic Active is signed out on every device.');
    expect(opsTh.newCardConfirm('Synthetic Active')).toBe('ออกบัตรใหม่ให้ Synthetic Active? รหัสผ่านเดิมจะใช้ไม่ได้ และจะออกจากระบบทุกอุปกรณ์');
  });
});

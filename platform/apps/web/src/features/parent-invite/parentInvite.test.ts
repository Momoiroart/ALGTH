import { describe, expect, it } from 'vitest';
import { FAMILY_HOME, cleanInviteSearch, firstInviteStep, inviteStep, linkChild, newPasswordProblem, readInviteLink, savePassword, verifyInviteLink, type InviteAuth, type InviteState } from './parentInvite';

// P3 parent path (GPT, logic only; the screen waits for the kit). The school's email opens
// /invite?code=<48 hex>&token_hash=<one-time hash>&type=invite (supabase/templates/invite.html).
const code = 'a'.repeat(48);
const hash = 'b1'.repeat(28);

describe('reading the invite link', () => {
  it('reads the code and the one-time sign-in hash from the email link', () => {
    expect(readInviteLink(`?code=${code}&token_hash=${hash}&type=invite`)).toEqual({ code, tokenHash: hash });
  });
  it('reads a code typed or pasted in any case, and ignores anything that is not a code', () => {
    expect(readInviteLink(`?code=${code.toUpperCase()}`)).toEqual({ code, tokenHash: null });
    for (const bad of ['', '?code=abc', `?code=${'g'.repeat(48)}`, `?code=${code}0`]) expect(readInviteLink(bad).code).toBeNull();
  });
  it('uses the sign-in hash only for an invite link, never for another kind of Auth link', () => {
    for (const type of ['', 'signup', 'recovery', 'magiclink', 'email_change', 'INVITE']) {
      expect(readInviteLink(`?code=${code}&token_hash=${hash}&type=${type}`).tokenHash).toBeNull();
    }
    expect(readInviteLink(`?token_hash=${'x'.repeat(8)}&type=invite`).tokenHash).toBeNull();
    expect(readInviteLink(`?token_hash=${'x'.repeat(300)}&type=invite`).tokenHash).toBeNull();
    expect(readInviteLink(`?token_hash=${encodeURIComponent('<script>')}aaaaaaaaaaaaaaaa&type=invite`).tokenHash).toBeNull();
  });
  it('takes the code and the hash out of the address bar once read, keeping anything else', () => {
    expect(cleanInviteSearch(`?code=${code}&token_hash=${hash}&type=invite`)).toBe('');
    expect(cleanInviteSearch(`?lang=th&code=${code}`)).toBe('?lang=th');
    expect(cleanInviteSearch('')).toBe('');
  });
});

describe('where the invite page starts', () => {
  const link = (tokenHash: string | null, linkCode: string | null = code) => ({ code: linkCode, tokenHash });
  it('waits while the account is still being checked, so nothing flashes', () => {
    expect(firstInviteStep({ authLoading: true, signedIn: false, staff: false, link: link(hash) })).toBe('checking');
  });
  it('signs the parent in from the email link first, whoever was signed in before', () => {
    expect(firstInviteStep({ authLoading: false, signedIn: false, staff: false, link: link(hash) })).toBe('verifying');
    expect(firstInviteStep({ authLoading: false, signedIn: true, staff: true, link: link(hash) })).toBe('verifying');
  });
  it('shows the welcome side (the three lines) to anyone signed out without a link, and no child data', () => {
    expect(firstInviteStep({ authLoading: false, signedIn: false, staff: false, link: link(null) })).toBe('welcome');
    expect(firstInviteStep({ authLoading: false, signedIn: false, staff: false, link: link(null, null) })).toBe('welcome');
  });
  it('tells a staff account it cannot be a parent before any try', () => {
    expect(firstInviteStep({ authLoading: false, signedIn: true, staff: true, link: link(null) })).toBe('staff');
  });
  it('links a signed-in parent who came back with a code straight away', () => {
    expect(firstInviteStep({ authLoading: false, signedIn: true, staff: false, link: link(null) })).toBe('linking');
    expect(firstInviteStep({ authLoading: false, signedIn: true, staff: false, link: link(null, null) })).toBe('enterCode');
  });
});

describe('the invite steps', () => {
  const at = (step: InviteState['step'], hasCode = true): InviteState => ({ step, problem: null, hasCode });
  it('runs link -> set your password -> link the child -> the child progress page', () => {
    let state = at('verifying');
    state = inviteStep(state, { type: 'verified' }); expect(state.step).toBe('setPassword');
    state = inviteStep(state, { type: 'save' }); expect(state.step).toBe('saving');
    state = inviteStep(state, { type: 'saved' }); expect(state.step).toBe('linking');
    state = inviteStep(state, { type: 'linked' }); expect(state).toEqual({ step: 'done', problem: null, hasCode: true });
    expect(FAMILY_HOME).toBe('/family');
  });
  it('sets the password before linking, so a parent who stops half-way can still sign in later', () => {
    expect(inviteStep(at('verifying'), { type: 'verified' }).step).toBe('setPassword');
    expect(inviteStep(at('setPassword'), { type: 'linked' }).step).toBe('setPassword');
  });
  it('without a code the password is still set, and the parent is asked for the code next', () => {
    expect(inviteStep(at('saving', false), { type: 'saved' }).step).toBe('enterCode');
  });
  it('keeps the parent on the password step with the reason when the password is refused', () => {
    expect(inviteStep(at('saving'), { type: 'saveFailed', problem: 'weak' })).toEqual({ step: 'setPassword', problem: 'weak', hasCode: true });
    expect(inviteStep(at('saving'), { type: 'saveFailed', problem: 'failed' })).toEqual({ step: 'setPassword', problem: 'failed', hasCode: true });
    expect(inviteStep(inviteStep(at('saving'), { type: 'saveFailed', problem: 'weak' }), { type: 'save' }).problem).toBeNull();
  });
  it('an old or used link, or a lost sign-in, ends on "ask for a new link"', () => {
    expect(inviteStep(at('verifying'), { type: 'verifyFailed' }).step).toBe('linkExpired');
    expect(inviteStep(at('saving'), { type: 'saveFailed', problem: 'session' }).step).toBe('linkExpired');
  });
  it('a refused code ends on its own message, a staff account on the staff note', () => {
    expect(inviteStep(at('linking'), { type: 'linkFailed', staff: false }).step).toBe('linkFailed');
    expect(inviteStep(at('linking'), { type: 'linkFailed', staff: true }).step).toBe('staff');
  });
  it('ignores events that do not belong to the current step (a double press, a late reply)', () => {
    expect(inviteStep(at('done'), { type: 'save' }).step).toBe('done');
    expect(inviteStep(at('saving'), { type: 'save' }).step).toBe('saving');
    expect(inviteStep(at('welcome'), { type: 'verified' }).step).toBe('welcome');
  });
});

describe('the new password', () => {
  it('asks for at least 10 characters, Thai letters included', () => {
    expect(newPasswordProblem('short', 'short')).toBe('length');
    expect(newPasswordProblem('ก'.repeat(10), 'ก'.repeat(10))).toBeNull();
    expect(newPasswordProblem('LocalDemo!2026', 'LocalDemo!2026')).toBeNull();
  });
  it('refuses more than 72 bytes (24 Thai letters) and control characters, like the server', () => {
    expect(newPasswordProblem('ก'.repeat(25), 'ก'.repeat(25))).toBe('tooLong');
    expect(newPasswordProblem('x'.repeat(73), 'x'.repeat(73))).toBe('tooLong');
    expect(newPasswordProblem('abcdefghij\n', 'abcdefghij\n')).toBe('characters');
  });
  it('asks for the same password twice', () => {
    expect(newPasswordProblem('abcdefghij', 'abcdefghik')).toBe('mismatch');
  });
});

describe('talking to Auth', () => {
  const fake = (over: Partial<InviteAuth> = {}) => {
    const calls: unknown[][] = [];
    const auth: InviteAuth = {
      verifyOtp: async value => { calls.push(['verify', value]); return { error: null }; },
      updateUser: async value => { calls.push(['update', value]); return { error: null }; },
      acceptCode: async value => { calls.push(['accept', value]); return { ok: true }; },
      ...over,
    };
    return { auth, calls };
  };
  it('signs in once with the hash as an invite, never another type', async () => {
    const f = fake();
    expect(await verifyInviteLink(f.auth, hash)).toEqual({ type: 'verified' });
    expect(f.calls).toEqual([['verify', { token_hash: hash, type: 'invite' }]]);
  });
  it('turns any sign-in failure (old, used, network) into verifyFailed', async () => {
    expect(await verifyInviteLink(fake({ verifyOtp: async () => ({ error: { code: 'otp_expired' } }) }).auth, hash)).toEqual({ type: 'verifyFailed' });
    expect(await verifyInviteLink(fake({ verifyOtp: async () => { throw new Error('network'); } }).auth, hash)).toEqual({ type: 'verifyFailed' });
  });
  it('saves the password on the fresh session and maps refusals to plain reasons', async () => {
    const f = fake();
    expect(await savePassword(f.auth, 'LocalDemo!2026')).toEqual({ type: 'saved' });
    expect(f.calls).toEqual([['update', { password: 'LocalDemo!2026' }]]);
    const reply = (error: Record<string, unknown>) => fake({ updateUser: async () => ({ error }) }).auth;
    expect(await savePassword(reply({ code: 'weak_password' }), 'abcdefghij')).toEqual({ type: 'saveFailed', problem: 'weak' });
    expect(await savePassword(reply({ name: 'AuthWeakPasswordError' }), 'abcdefghij')).toEqual({ type: 'saveFailed', problem: 'weak' });
    expect(await savePassword(reply({ code: 'same_password' }), 'abcdefghij')).toEqual({ type: 'saved' });
    for (const error of [{ code: 'session_not_found' }, { code: 'reauthentication_needed' }, { name: 'AuthSessionMissingError' }, { status: 401 }]) {
      expect(await savePassword(reply(error), 'abcdefghij')).toEqual({ type: 'saveFailed', problem: 'session' });
    }
    expect(await savePassword(reply({ status: 500 }), 'abcdefghij')).toEqual({ type: 'saveFailed', problem: 'failed' });
    expect(await savePassword(fake({ updateUser: async () => { throw new Error('network'); } }).auth, 'abcdefghij')).toEqual({ type: 'saveFailed', problem: 'failed' });
  });
  it('never sends a password the page would refuse', async () => {
    const f = fake();
    expect(await savePassword(f.auth, 'short')).toEqual({ type: 'saveFailed', problem: 'weak' });
    expect(f.calls).toEqual([]);
  });
  it('links the child with the code, and says when the account is a staff account', async () => {
    const f = fake();
    expect(await linkChild(f.auth, code)).toEqual({ type: 'linked' });
    expect(f.calls).toEqual([['accept', code]]);
    expect(await linkChild(fake({ acceptCode: async () => ({ ok: false, body: { error: 'staff_account' } }) }).auth, code)).toEqual({ type: 'linkFailed', staff: true });
    expect(await linkChild(fake({ acceptCode: async () => ({ ok: false, body: { error: 'operation_failed' } }) }).auth, code)).toEqual({ type: 'linkFailed', staff: false });
    expect(await linkChild(fake({ acceptCode: async () => { throw new Error('network'); } }).auth, code)).toEqual({ type: 'linkFailed', staff: false });
  });
});

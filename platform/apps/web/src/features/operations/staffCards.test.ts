import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';
import { canGiveNewCard, focusStillOnRetry, isMissingFunction, isStaffCard, newCardErrorText, newCardReducer, NO_NEW_CARD, pendingRows, pendingView, requestNewCard,
  runNewCard, runPendingRetry, saveLastDay, type NewCardAction } from './staffCards';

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
  it("Retry moves focus once, after its own read: the list's heading when it loaded, else the Retry block (Claude 09:59 P3 #4)", async () => {
    const focus: string[] = [];
    const busyLog: string[] = [];
    let answer: 'loaded' | 'failed' | 'throws' = 'failed';
    const reads: string[] = [];
    const refetch = async () => {
      reads.push(answer);
      if (answer === 'throws') throw new Error('synthetic offline');
      return { isSuccess: answer === 'loaded' };
    };
    const retry = (read: () => Promise<{ isSuccess: boolean }>) =>
      runPendingRetry({ refetch: read, busy: (on) => busyLog.push(`busy ${on}`), focusFree: () => true, focus: (target) => focus.push(target) });
    // Focus waits for the read: nothing moves while it runs.
    let release: (value: { isSuccess: boolean }) => void = () => undefined;
    const running = retry(() => new Promise((resolve) => { release = resolve; }));
    await Promise.resolve();
    expect(focus).toEqual([]);
    release({ isSuccess: false });
    await running;
    expect(focus).toEqual(['retry']);
    // A failed Retry leaves nothing waiting: the list that later loads after New card (its own read, not a Retry)
    // does not pull focus off the new card.
    await retry(refetch);
    answer = 'loaded';
    await refetch();
    expect(focus).toEqual(['retry', 'retry']);
    // A Retry that loads goes to the heading; a read that throws is a failed Retry, and it ends the busy state too, so
    // the Retry button is not left disabled (Claude 19:04 P3 #5).
    await retry(refetch);
    answer = 'throws';
    busyLog.length = 0;
    await retry(refetch);
    expect(busyLog).toEqual(['busy true', 'busy false']);
    expect(focus).toEqual(['retry', 'retry', 'heading', 'retry']);
    expect(reads).toEqual(['failed', 'loaded', 'loaded', 'throws']);
  });
  it('Retry is busy only while its read runs, and moves focus only if focus is still free after it (Claude 12:03 P3 #9, #10)', async () => {
    const log: string[] = [];
    let free = true;
    let release: (value: { isSuccess: boolean }) => void = () => undefined;
    const retry = () => runPendingRetry({ refetch: () => { log.push('read'); return new Promise((resolve) => { release = resolve; }); },
      busy: (on) => log.push(`busy ${on}`), focusFree: () => { log.push(`free? ${free}`); return free; }, focus: (target) => log.push(`focus ${target}`) });
    // Busy from the press to the read's end; the focus check comes after the read, never before it.
    let running = retry();
    await Promise.resolve();
    expect(log).toEqual(['busy true', 'read']);
    release({ isSuccess: true });
    await running;
    expect(log).toEqual(['busy true', 'read', 'busy false', 'free? true', 'focus heading']);
    // A new card took focus during a slow read: the Retry, loaded or failed, leaves focus where it is.
    for (const isSuccess of [true, false]) {
      log.length = 0;
      running = retry();
      free = false;
      release({ isSuccess });
      await running;
      expect(log).toEqual(['busy true', 'read', 'busy false', 'free? false']);
      free = true;
    }
  });
  it("counts focus as free on the Retry button, its block or the body, and nowhere else (Claude 12:03 P3 #9)", () => {
    const node = (parent: object | null = null) => ({ parent });
    const body = node(), block = node(body), button = node(block), card = node(body);
    const contains = (outer: object) => ({ contains: (inner: unknown) => {
      for (let at = inner as { parent: object | null } | null; at; at = at.parent as typeof at) if (at === outer) return true;
      return false;
    } });
    const doc = (activeElement: object | null) => ({ activeElement, body }) as unknown as Pick<Document, 'activeElement' | 'body'>;
    const retryBlock = contains(block) as Pick<Node, 'contains'>;
    expect(focusStillOnRetry(doc(button), retryBlock)).toBe(true);
    expect(focusStillOnRetry(doc(block), retryBlock)).toBe(true);
    expect(focusStillOnRetry(doc(body), retryBlock)).toBe(true);
    expect(focusStillOnRetry(doc(null), retryBlock)).toBe(true);
    // The list loaded and the block left the page: only the body still counts.
    expect(focusStillOnRetry(doc(body), null)).toBe(true);
    expect(focusStillOnRetry(doc(button), null)).toBe(false);
    // A new card (or anything else) that has focus keeps it.
    expect(focusStillOnRetry(doc(card), retryBlock)).toBe(false);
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
    expect(await requestNewCard(answer({ ok: true, card }), 't2', opsEn, 'Synthetic Active')).toEqual({ card });
    expect(calls).toEqual([['reset-staff-password', { user_id: 't2' }]]);
    for (const odd of [{ ok: true, card: { ...card, user_id: 't3' } }, { ok: true }, null, { ok: true, card: { ...card, temporary_password: '' } }])
      expect(await requestNewCard(answer(odd), 't2', opsEn, 'Synthetic Active')).toEqual({ error: opsEn.newCardErrors.notConfirmed('Synthetic Active') });
    const refused = (code: string) => async () => { throw Object.assign(new Error('account'), { code }); };
    expect(await requestNewCard(refused('try_again'), 't2', opsTh, 'Synthetic Active')).toEqual({ error: opsTh.newCardErrors.tryAgain });
    expect(await requestNewCard(refused('account_not_eligible'), 't2', opsEn, 'Synthetic Active')).toEqual({ error: opsEn.newCardErrors.notEligible });
  });
  it('keeps one card at most, forgets it on a new request, on Clear and when another admin signs in (Claude 08:39 P3 #1)', () => {
    const card = { user_id: 't2', email: 'synthetic.teacher@example.test', temporary_password: 'SYNTHCARD234' };
    const shown = newCardReducer(NO_NEW_CARD, { type: 'finish', result: { card }, name: 'Synthetic Active' });
    expect(shown).toEqual({ busy: null, card: { ...card, name: 'Synthetic Active' }, error: '' });
    expect(newCardReducer(shown, { type: 'start', userId: 't3' })).toEqual({ busy: 't3', card: null, error: '' });
    expect(newCardReducer({ ...NO_NEW_CARD, error: 'old' }, { type: 'start', userId: 't3' })).toEqual({ busy: 't3', card: null, error: '' });
    expect(newCardReducer({ busy: 't3', card: null, error: '' }, { type: 'finish', result: { error: 'refused' }, name: 'x' })).toEqual({ busy: null, card: null, error: 'refused' });
    expect(newCardReducer(shown, { type: 'clear' })).toEqual({ busy: null, card: null, error: '' });
    expect(newCardReducer({ busy: 't3', card: shown.card, error: 'e' }, { type: 'actorChanged' })).toEqual(NO_NEW_CARD);
  });
  it('runs one New card: not while another runs or when the confirm is declined; kept only for the same admin; the list read again (08:39 P3 #1)', async () => {
    const card = { user_id: 't2', email: 'synthetic.teacher@example.test', temporary_password: 'SYNTHCARD234' };
    const run = async (over: Partial<Parameters<typeof runNewCard>[0]> = {}) => {
      const log: unknown[] = [];
      let actor = 'admin-1';
      await runNewCard({ state: NO_NEW_CARD, confirm: (text) => { log.push(['confirm', text]); return true; },
        call: async (name, body) => { log.push(['call', name, body]); return { ok: true, card }; },
        dispatch: (action: NewCardAction) => { log.push([action.type]); }, refetch: () => { log.push(['refetch']); }, actorNow: () => actor, copy: opsEn,
        ...over, ...(over.actorNow ? {} : { actorNow: () => actor }) }, 't2', 'Synthetic Active');
      actor = 'admin-1';
      return log;
    };
    expect(await run()).toEqual([['confirm', opsEn.newCardConfirm('Synthetic Active')], ['start'], ['call', 'reset-staff-password', { user_id: 't2' }], ['finish'], ['refetch']]);
    expect(await run({ confirm: () => false })).toEqual([]);
    expect(await run({ state: { busy: 't9', card: null, error: '' } })).toEqual([]);
    // Another admin signed in during the call: the card is not kept.
    let turns = 0;
    expect(await run({ actorNow: () => (turns++ === 0 ? 'admin-1' : 'admin-2') })).toEqual([['confirm', opsEn.newCardConfirm('Synthetic Active')], ['start'],
      ['call', 'reset-staff-password', { user_id: 't2' }], ['actorChanged'], ['refetch']]);
    // A refusal still reads the list again.
    const refused = await run({ call: async () => { throw Object.assign(new Error('account'), { code: 'try_again' }); } });
    expect(refused.slice(-2)).toEqual([['finish'], ['refetch']]);
  });
  it('prints only the card whose Print was pressed, never every card on the page (Claude 08:39 P2)', () => {
    const css = readFileSync(new URL('./staffCard.css', import.meta.url), 'utf8');
    const print = css.slice(css.indexOf('@media print'));
    // Every print selector names the marked card; an unmarked card never changes what the page prints.
    expect(print.match(/\.staff-card(?!\[data-print\])(?![\w-])/g) ?? []).toEqual([]);
    expect(print).toContain('body:has(.staff-card[data-print])');
    expect(print).not.toMatch(/body:has\(\.staff-card\)/);
  });
  it("gives the pending list's heading and its Retry alert a visible focus ring, as the card's heading (Claude 12:03 P3 #10)", () => {
    const css = readFileSync(new URL('./staffCard.css', import.meta.url), 'utf8');
    const ring = 'outline: 3px solid var(--color-primary); outline-offset: 4px;';
    expect(css).toContain(`.staff-card h3:focus { ${ring} }`);
    expect(css).toContain(`.ops-staff-pending h3:focus, .ops-staff-pending[role='alert']:focus { ${ring} }`);
    // The Retry that is reading looks disabled, not like the enabled .ops-page button.
    expect(css).toContain('.ops-staff-pending button:disabled { opacity: .58; cursor: progress; }');
  });
  it('the lost-phone help: an incident, the Owner told at once and what to say, this account paused until it has a new password, the class teacher kept for now (Claude 08:22, 09:59 P3 #6, 12:03 P3 #5)', () => {
    expect(opsEn.staffLostPhoneHelp).toBe('A lost phone is an incident (rule 36): pause the account and tell the Owner at once (when it was lost, when you '
      + 'paused it, and whether the phone had a screen lock). Keep it paused until this account has a new password, and for at least an hour after '
      + 'that (see the admin guide). Keep the class teacher for now.');
    // Thai: what to tell the Owner follows 'แจ้ง…ว่า' (Claude's words, 09:59); the ending in Claude's words (12:03).
    expect(opsTh.staffLostPhoneHelp).toBe('โทรศัพท์หาย (เหตุการณ์ตามกฎข้อ 36): พักบัญชีและแจ้งเจ้าของโรงเรียนทันทีว่า หายเมื่อไร พักบัญชีเมื่อไร '
      + 'และโทรศัพท์ตั้งล็อกหน้าจอไว้หรือไม่ พักบัญชีไว้จนกว่าบัญชีนี้จะมีรหัสผ่านใหม่ และพักต่ออีกอย่างน้อย 1 ชั่วโมงหลังจากนั้น (ดูคู่มือผู้ดูแล) '
      + 'ตอนนี้ยังไม่ต้องเปลี่ยนครูของชั้นเรียน');
  });
  it('saves a staff last day with its own busy state, never the workspace run that disables Save (Relief 13:57 medium + minor)', async () => {
    const save = async (call: () => Promise<{ error: unknown }>) => {
      const log: string[] = [];
      await saveLastDay({ call: async () => { log.push('call'); return call(); }, busy: (on) => log.push(`busy ${on}`),
        refetch: () => { log.push('refetch'); }, done: (error) => log.push(error ? `done ${(error as { code?: string }).code}` : 'done ok') });
      return log;
    };
    expect(await save(async () => ({ error: null }))).toEqual(['busy true', 'call', 'refetch', 'busy false', 'done ok']);
    expect(await save(async () => ({ error: { code: '42501' } }))).toEqual(['busy true', 'call', 'busy false', 'done 42501']);
    expect(await save(async () => { throw { code: 'net' }; })).toEqual(['busy true', 'call', 'busy false', 'done net']);
    // The disabled workspace fieldset is what faded Save and sent focus to the page; the form must not use it.
    const src = readFileSync(new URL('./ClassesTab.tsx', import.meta.url), 'utf8');
    const form = src.slice(src.indexOf('className="ops-staff-last-day"'), src.indexOf('</form>', src.indexOf('className="ops-staff-last-day"')));
    expect(form).toContain('saveLastDay(');
    expect(form).not.toMatch(/\brun\(/);
    expect(form).not.toMatch(/<button[^>]*\sdisabled=/);
  });
  it("the staff 'Pause again' help: after a pause that reported a failure, or while the teacher can still sign in (Claude 12:03 P3 #7)", () => {
    expect(opsEn.pauseAgainStaffHelp).toBe('Use if the pause reported a failure, or the teacher can still sign in.');
    expect(opsTh.pauseAgainStaffHelp).toBe('ใช้เมื่อพักบัญชีแล้วแจ้งว่าไม่สำเร็จ หรือครูยังเข้าระบบได้อยู่');
  });
  it("words each of reset-staff-password's refusals in both languages, and never passes the server's text on", () => {
    for (const copy of [opsEn, opsTh]) {
      const name = 'Synthetic Active';
      expect(newCardErrorText('account_not_eligible', copy, name)).toBe(copy.newCardErrors.notEligible);
      expect(newCardErrorText('operation_failed', copy, name)).toBe(copy.newCardErrors.notConfirmed(name));
      expect(newCardErrorText('edge_failed', copy, name)).toBe(copy.newCardErrors.notConfirmed(name));
      expect(newCardErrorText('try_again', copy, name)).toBe(copy.newCardErrors.tryAgain);
      expect(newCardErrorText('admin_required', copy, name)).toBe(copy.newCardErrors.adminOnly);
      expect(newCardErrorText('mfa_required', copy, name)).toBe(copy.newCardErrors.mfa);
      for (const other of ['invalid_request', 'authentication_required', 'server_configuration', undefined, 'Synthetic provider text'])
        expect(newCardErrorText(other, copy, name)).toBe(copy.newCardErrors.failed);
    }
    expect(opsEn.newCardConfirm('Synthetic Active')).toBe('Issue a replacement password card for Synthetic Active? The old password stops working and Synthetic Active is signed out on every device.');
    // Thai names who is signed out (Claude 08:39 P3 #3), and 'not confirmed' names the teacher (#2).
    expect(opsTh.newCardConfirm('Synthetic Active')).toBe('ออกบัตรพิมพ์รหัสผ่านใหม่ให้ Synthetic Active? รหัสผ่านเดิมจะใช้ไม่ได้ และ Synthetic Active จะออกจากระบบในทุกอุปกรณ์');
    expect(opsEn.newCardErrors.notConfirmed('Synthetic Active')).toBe('Not confirmed for Synthetic Active. The old password may still work. Press Issue Replacement Password Card again.');
    expect(opsTh.newCardErrors.notConfirmed('Synthetic Active')).toBe('ยังไม่ยืนยันว่าออกบัตรพิมพ์รหัสผ่านใหม่ให้ Synthetic Active แล้ว รหัสผ่านเดิมอาจยังใช้ได้ กด "ออกบัตรพิมพ์รหัสผ่านใหม่" อีกครั้ง');
  });
});

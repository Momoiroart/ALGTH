import { describe, expect, it } from 'vitest';
import { payCorrectionEn } from '../../i18n/payCorrection.en';
import { payCorrectionTh } from '../../i18n/payCorrection.th';
import { correctionError, parsePayPreview, validCorrectionReason, type PayPreview } from './payCorrectionModel';

const logId = '11111111-1111-4111-8111-111111111111';
const preview = (): PayPreview => ({
  log_id: logId, changed: true, token: '0123456789abcdef0123456789abcdef',
  before: { payable: false, amount: '0.00', detail: { reasons: ['no-rate'], rate_id: null } },
  after: { payable: true, amount: '125.35', detail: { reasons: [], rate_id: 'synthetic-rate', rate: '250.70', per_minutes: 120 } },
  context: { reviewed_at: '2026-10-01T07:00:00Z', starts_at: '2026-10-01T03:00:00Z', ends_at: '2026-10-01T04:00:00Z' },
});

describe('parsePayPreview', () => {
  it('preserves the entire server object, token and unknown snapshot context for expected-state confirmation', () => {
    const original = preview();
    original.context.revision = { meeting: 4, rate: 'opaque-server-value' };
    original.after.detail!.rounding = { strategy: 'server-only', audit_inputs: ['kept', 2] };
    const frozen = Object.freeze({ ...original, extra_server_guard: ['do-not-reconstruct', { version: 3 }] });
    const result = parsePayPreview(frozen, logId);
    expect(result).toBe(frozen);
    expect(result?.context).toBe(original.context);
    expect(result?.after.detail).toBe(original.after.detail);
    expect(result?.token).toBe(original.token);
    expect(result).toHaveProperty('extra_server_guard', frozen.extra_server_guard);
  });

  it.each([0, 125, 125.35, '0.00', '125', '125.35'])('accepts a finite non-negative amount with at most two decimals: %j', amount => {
    const value = preview();
    value.after.amount = amount;
    expect(parsePayPreview(value, logId)).toBe(value);
  });

  it('allows an explicitly unpaid null amount and nullable detail or original approval time', () => {
    const value = preview();
    value.before = { payable: false, amount: null, detail: null };
    value.context.reviewed_at = null;
    expect(parsePayPreview(value, logId)).toBe(value);
  });

  it('accepts an unchanged preview so the UI can explain there is nothing to confirm', () => {
    const value = preview();
    value.changed = false;
    expect(parsePayPreview(value, logId)).toBe(value);
  });

  it.each([undefined, null, false, 1, '', [], {}])('rejects a missing or non-preview reply: %j', value => {
    expect(parsePayPreview(value, logId)).toBeNull();
  });

  it.each([
    ['wrong report', { log_id: '22222222-2222-4222-8222-222222222222' }],
    ['missing report', { log_id: undefined }],
    ['missing change flag', { changed: undefined }],
    ['string change flag', { changed: 'true' }],
    ['missing token', { token: undefined }],
    ['short token', { token: '0123456789abcdef' }],
    ['non-hex token', { token: 'z'.repeat(32) }],
    ['padded token', { token: ' 0123456789abcdef0123456789abcdef ' }],
    ['missing original snapshot', { before: undefined }],
    ['missing corrected snapshot', { after: undefined }],
    ['missing context', { context: undefined }],
  ])('rejects %s instead of offering confirmation', (_name, patch) => {
    expect(parsePayPreview({ ...preview(), ...patch }, logId)).toBeNull();
  });

  const badSnapshots: Array<[string, unknown]> = [
    ['missing amount', { payable: false, detail: null }],
    ['payable with null amount', { payable: true, amount: null, detail: null }],
    ['missing payable flag', { amount: '125.35', detail: null }],
    ['string payable flag', { payable: 'true', amount: '125.35', detail: null }],
    ['missing detail', { payable: false, amount: 0 }],
    ['array detail', { payable: false, amount: 0, detail: [] }],
    ['string reasons', { payable: false, amount: 0, detail: { reasons: 'no-rate' } }],
    ['non-string reason', { payable: false, amount: 0, detail: { reasons: ['no-rate', 7] } }],
    ...[NaN, Infinity, -Infinity, -1, '-0.01', 1.001, '125.350', '1e2', '', ' ', '125.35 ', 'THB 125.35', {}, true]
      .map(amount => [`invalid amount ${String(amount)}`, { payable: true, amount, detail: null }] as [string, unknown]),
  ];
  it.each(badSnapshots)('rejects %s in either snapshot', (_name, value) => {
    expect(parsePayPreview({ ...preview(), before: value }, logId)).toBeNull();
    expect(parsePayPreview({ ...preview(), after: value }, logId)).toBeNull();
  });

  it.each([
    ['missing approval time', { reviewed_at: undefined }],
    ['invalid approval time', { reviewed_at: 'not-a-date' }],
    ['numeric approval time', { reviewed_at: 123 }],
    ['missing start', { starts_at: undefined }],
    ['invalid start', { starts_at: 'not-a-date' }],
    ['missing end', { ends_at: undefined }],
    ['invalid end', { ends_at: 'not-a-date' }],
    ['zero duration', { ends_at: '2026-10-01T03:00:00Z' }],
    ['reversed duration', { ends_at: '2026-10-01T02:00:00Z' }],
  ])('rejects incomplete or inconsistent context: %s', (_name, patch) => {
    const value = preview();
    expect(parsePayPreview({ ...value, context: { ...value.context, ...patch } }, logId)).toBeNull();
  });
});

describe('correctionError', () => {
  it.each([['en', payCorrectionEn], ['th', payCorrectionTh]] as const)('maps stable codes to local copy without rendering server details in %s', (_locale, copy) => {
    const cases = [['40001', copy.stale], ['55000', copy.closed], ['42501', copy.denied], ['22023', copy.invalidReason]];
    for (const [code, expected] of cases) {
      const failure = { code, message: '<script>private database detail</script>', details: 'other person', hint: 'raw server hint' };
      expect(correctionError(failure, copy)).toBe(expected);
      expect(correctionError(failure, copy, true)).toBe(expected);
    }
  });

  it.each([undefined, null, '55000', { code: 55000 }, { code: 'UNKNOWN' }, { message: '40001: private server text' }, new Error('raw network detail')])('uses a safe contextual fallback for %j', error => {
    expect(correctionError(error, payCorrectionEn)).toBe(payCorrectionEn.loadFailed);
    expect(correctionError(error, payCorrectionEn, true)).toBe(payCorrectionEn.failed);
    expect(correctionError(error, payCorrectionTh)).toBe(payCorrectionTh.loadFailed);
    expect(correctionError(error, payCorrectionTh, true)).toBe(payCorrectionTh.failed);
  });
});

describe('validCorrectionReason', () => {
  it.each(['', ' ', '\t\r\n', 'a'.repeat(501), `  ${'ก'.repeat(501)}  `])('rejects an empty or over-limit trimmed reason', reason => {
    expect(validCorrectionReason(reason)).toBe(false);
  });
  it.each(['a', '  a\n', 'ยืนยันอัตราค่าสอนแล้ว', 'a'.repeat(500), `\n${'ก'.repeat(500)}\t`])('allows 1–500 trimmed characters', reason => {
    expect(validCorrectionReason(reason)).toBe(true);
  });
});

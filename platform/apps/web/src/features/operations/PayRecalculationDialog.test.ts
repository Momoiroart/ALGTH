import { dom, find, reactProps, settle, resetDom, removeDom, type PageElement } from './payDialogTestDom';
import { act, createElement, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { payCorrectionEn } from '../../i18n/payCorrection.en';
import { payCorrectionTh } from '../../i18n/payCorrection.th';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';
import { PayComparison, PayRecalculationDialog } from './PayRecalculationDialog';
import { rpc } from './useOps';
import type { PaySnapshot } from './payCorrectionModel';

vi.mock('./useOps', () => ({ rpc: vi.fn() }));
let root: Root | null = null;
afterEach(async () => { await act(async () => { root?.unmount(); }); root = null; resetDom(); vi.resetAllMocks(); });
afterAll(removeDom);

const locales = [
  { locale: 'en', copy: payCorrectionEn, reasons: opsEn.reasons },
  { locale: 'th', copy: payCorrectionTh, reasons: opsTh.reasons },
] as const;

it.each(locales)('shows recorded and corrected amounts side by side in $locale', ({ locale, copy }) => {
  const before: PaySnapshot = { payable: true, amount: '125.35', detail: { reasons: [] } };
  const after: PaySnapshot = { payable: true, amount: 250.7, detail: null };
  const html = renderToStaticMarkup(createElement(PayComparison, { before, after, locale, copy }));
  expect(html.match(/<section>/g)).toHaveLength(2);
  expect(html.indexOf(copy.before)).toBeLessThan(html.indexOf(copy.after));
  expect(html).toContain(`<h3>${copy.before}</h3>`);
  expect(html).toContain(`<h3>${copy.after}</h3>`);
  const currency = new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'th-TH', { style: 'currency', currency: 'THB', currencyDisplay: 'narrowSymbol' });
  expect(html).toContain(`<strong>${currency.format(125.35)}</strong>`);
  expect(html).toContain(`<strong>${currency.format(250.7)}</strong>`);
  expect(html).toContain(`<p>${copy.payable}</p>`);
  expect(html).not.toContain(copy.notPayable);
});

it.each(locales)('shows zero payable money and translated reasons for an unpaid snapshot in $locale', ({ locale, copy, reasons }) => {
  const before: PaySnapshot = { payable: false, amount: '999.99', detail: { reasons: ['no-rate', 'no-attendance', 'not-taught'] } };
  const after: PaySnapshot = { payable: false, amount: null, detail: null };
  const html = renderToStaticMarkup(createElement(PayComparison, { before, after, locale, copy }));
  const currency = new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'th-TH', { style: 'currency', currency: 'THB', currencyDisplay: 'narrowSymbol' });
  expect(html.match(/<strong>.*?<\/strong>/g)).toEqual([`<strong>${currency.format(0)}</strong>`, `<strong>${currency.format(0)}</strong>`]);
  expect(html).not.toContain('999.99');
  expect(html.match(new RegExp(`<p>${copy.notPayable}</p>`, 'g'))).toHaveLength(2);
  for (const reason of ['no-rate', 'no-attendance', 'not-taught']) expect(html).toContain(`<li>${reasons[reason]}</li>`);
});

it('escapes an unknown server reason rather than treating it as markup', () => {
  const hostileReason = '<img src=x onerror="bad()"> & unexpected';
  const before: PaySnapshot = { payable: false, amount: 0, detail: { reasons: [hostileReason] } };
  const html = renderToStaticMarkup(createElement(PayComparison, { before, after: before, locale: 'en', copy: payCorrectionEn }));
  expect(html).toContain('&lt;img src=x onerror=&quot;bad()&quot;&gt; &amp; unexpected');
  expect(html).not.toContain('<img');
});

it.each(locales)('initially explains loading and permits closing without offering confirmation in $locale', ({ locale, copy }) => {
  const run = vi.fn(async () => true);
  const onClose = vi.fn();
  const html = renderToStaticMarkup(createElement(PayRecalculationDialog, {
    logId: 'synthetic-report', context: 'Synthetic class <A> & teacher', locale, run, onClose,
  }));
  expect(html).toContain('<dialog');
  expect(html).toContain('aria-labelledby="pay-correction-title"');
  expect(html).toContain('aria-describedby="pay-correction-help"');
  expect(html).toContain(copy.title);
  expect(html).toContain(copy.help);
  expect(html).toContain(`<p role="status">${copy.loading}</p>`);
  expect(html).toContain('Synthetic class &lt;A&gt; &amp; teacher');
  expect(html.match(/<button\b[^>]*>.*?<\/button>/g)).toEqual([`<button type="button">${copy.close}</button>`]);
  expect(html).not.toContain(copy.confirm);
  expect(html).not.toContain(copy.retry);
  expect(html).not.toContain('<form');
  expect(html).not.toContain('<textarea');
  expect(run).not.toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();
  expect(rpc).not.toHaveBeenCalled();
});

const preview = {
  log_id: 'synthetic-report', token: 'a'.repeat(32), changed: true,
  before: { payable: false, amount: 0, detail: { reasons: ['no-rate'] } },
  after: { payable: true, amount: 500, detail: null },
  context: { reviewed_at: '2026-10-01T04:00:00Z', starts_at: '2026-10-01T02:00:00Z', ends_at: '2026-10-01T03:30:00Z' },
};
async function mountDialog(changed = true, strict = false) {
  vi.mocked(rpc).mockResolvedValue({ data: { ...preview, changed }, error: null } as never);
  const trigger = dom.document.body.appendChild(dom.document.createElement('button')) as PageElement;
  trigger.textContent = 'Specific report Recalculate'; trigger.focus();
  const container = dom.document.body.appendChild(dom.document.createElement('div'));
  root = createRoot(container as unknown as HTMLElement);
  const onClose = vi.fn(() => root!.render(null));
  const run = vi.fn(async (fn: () => PromiseLike<{ error: unknown }>) => {
    try { return !(await fn()).error; } catch { return false; }
  });
  await act(async () => {
    const view = createElement(PayRecalculationDialog, { logId: preview.log_id, context: 'Synthetic report', locale: 'en', run, onClose });
    root!.render(strict ? createElement(StrictMode, null, view) : view); await settle();
  });
  const dialog = find(element => element.tagName === 'DIALOG')!;
  return { trigger, dialog, onClose, run };
}
async function press(text: string) {
  await act(async () => { const button = find(element => element.tagName === 'BUTTON' && element.textContent === text)!; button.focus(); button.dispatchEvent(dom.click()); await settle(); });
}
async function reason(value = '  Confirmed correct rate  ') {
  await act(async () => { reactProps(find(element => element.tagName === 'TEXTAREA')).onChange({ target: { value } }); });
}
async function submit() { await act(async () => { find(element => element.tagName === 'FORM')!.dispatchEvent(dom.event('submit')); await settle(); }); await act(settle); }

it.each([false, true])('focuses the title after opening and restores the original trigger on native Cancel (Strict Mode %s)', async strict => {
  const { dialog, trigger, onClose } = await mountDialog(true, strict);
  expect(dialog.showCalls).toBe(1);
  expect(dom.document.activeElement?.getAttribute('id')).toBe('pay-correction-title');
  await press(payCorrectionEn.cancel);
  expect(dialog.closeCalls).toBe(1);
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(dialog.isConnected).toBe(false);
  expect(dom.document.activeElement).toBe(trigger);
});
it('uses native Close on an unchanged preview and restores the trigger', async () => {
  const { dialog, trigger, onClose } = await mountDialog(false);
  await press(payCorrectionEn.close);
  expect(dialog.closeCalls).toBe(1); expect(onClose).toHaveBeenCalledTimes(1); expect(dom.document.activeElement).toBe(trigger);
});
it('lets native Escape close once and restores the trigger', async () => {
  const { dialog, trigger, onClose } = await mountDialog();
  await act(async () => { dialog.escape(); await settle(); });
  expect(dialog.closeCalls).toBe(1); expect(onClose).toHaveBeenCalledTimes(1); expect(dom.document.activeElement).toBe(trigger);
});
it('success closes natively; saves the exact preview and trimmed reason once despite repeated submit and Escape while busy', async () => {
  const { dialog, trigger, onClose, run } = await mountDialog();
  let complete!: (value: never) => void;
  vi.mocked(rpc).mockImplementationOnce(() => new Promise(resolve => { complete = resolve; }) as never);
  await reason(); await submit(); await submit();
  await act(async () => { dialog.escape(); await settle(); });
  expect(dialog.open).toBe(true); expect(onClose).not.toHaveBeenCalled(); expect(run).toHaveBeenCalledTimes(1);
  expect(rpc).toHaveBeenLastCalledWith('recalculate_teaching_pay', { p_log: preview.log_id, p_reason: 'Confirmed correct rate', p_expected: preview });
  await act(async () => { complete({ data: null, error: null } as never); await settle(); });
  expect(dialog.closeCalls).toBe(1); expect(onClose).toHaveBeenCalledTimes(1); expect(dom.document.activeElement).toBe(trigger);
});
it('a lost save response leaves the dialog open, focuses the error and requires a refreshed preview', async () => {
  const { dialog, onClose } = await mountDialog();
  vi.mocked(rpc).mockRejectedValueOnce(new Error('lost reply'));
  await reason(); await submit();
  expect(dialog.open).toBe(true); expect(dialog.closeCalls).toBe(0); expect(onClose).not.toHaveBeenCalled();
  expect(dom.document.activeElement?.getAttribute('role')).toBe('alert');
  expect(dom.document.activeElement?.textContent).toBe(payCorrectionEn.failed);
  expect(find(element => element.tagName === 'BUTTON' && element.textContent === payCorrectionEn.confirm)).toBeNull();
  expect(find(element => element.tagName === 'BUTTON' && element.textContent === payCorrectionEn.retry)).not.toBeNull();
});

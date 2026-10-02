import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { payCorrectionEn } from '../../i18n/payCorrection.en';
import { payCorrectionTh } from '../../i18n/payCorrection.th';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';
import { PayComparison, PayRecalculationDialog } from './PayRecalculationDialog';
import { rpc } from './useOps';
import type { PaySnapshot } from './payCorrectionModel';

vi.mock('./useOps', () => ({ rpc: vi.fn() }));
afterEach(() => vi.clearAllMocks());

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
  const currency = new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'th-TH', { style: 'currency', currency: 'THB' });
  expect(html).toContain(`<strong>${currency.format(125.35)}</strong>`);
  expect(html).toContain(`<strong>${currency.format(250.7)}</strong>`);
  expect(html).toContain(`<p>${copy.payable}</p>`);
  expect(html).not.toContain(copy.notPayable);
});

it.each(locales)('shows zero payable money and translated reasons for an unpaid snapshot in $locale', ({ locale, copy, reasons }) => {
  const before: PaySnapshot = { payable: false, amount: '999.99', detail: { reasons: ['no-rate', 'no-attendance', 'not-taught'] } };
  const after: PaySnapshot = { payable: false, amount: null, detail: null };
  const html = renderToStaticMarkup(createElement(PayComparison, { before, after, locale, copy }));
  const currency = new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'th-TH', { style: 'currency', currency: 'THB' });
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

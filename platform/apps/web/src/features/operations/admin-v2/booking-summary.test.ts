import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BookingSummary } from './booking-summary';
import { bookingSummaryEn as copy } from '../../../i18n/admin-booking-summary';

const defaults: ComponentProps<typeof BookingSummary> = {
  locale: 'en', days: ['2026-10-24'], setupReady: true, checked: false,
  hasIssues: false, uncertain: false, saved: 0, busy: null,
  stages: ['Setup', 'Dates', 'Review'], workflowTitle: 'Booking',
};
const render = (props: Partial<typeof defaults> = {}) => renderToStaticMarkup(createElement(BookingSummary, { ...defaults, ...props }));

describe('booking summary status', () => {
  it('uses supplied stage numbers once and English day-month dates', () => {
    const html = render({ stages: ['1. Setup', '2. Dates', '3. Review'] });
    expect(html).toContain('24 Oct 2026');
    expect(html).toContain('<li>1. Setup</li>');
    expect(html).not.toContain('aria-hidden');
  });

  it('shows uncertain outcome instead of a successful check', () => {
    const html = render({ checked: true, uncertain: true, hasIssues: true });
    expect(html).toContain(copy.uncertain);
    expect(html).not.toContain(copy.checked);
    expect(html).not.toContain(copy.issues);
  });

  it('shows issues instead of a successful check', () => {
    const html = render({ checked: true, hasIssues: true });
    expect(html).toContain(copy.issues);
    expect(html).not.toContain(copy.checked);
  });

  it.each(['check', 'book'] as const)('shows the current %s operation while busy', busy => {
    const html = render({ busy, checked: true, uncertain: true, hasIssues: true });
    expect(html).toContain(busy === 'check' ? copy.checking : copy.booking);
    expect(html).not.toContain(copy.checked);
    expect(html).not.toContain(copy.uncertain);
  });

  it('shows the receipt count and no current step after saving', () => {
    const html = render({ saved: 2, checked: true, uncertain: true, hasIssues: true, busy: 'book' });
    expect(html).toContain(copy.saved(2));
    expect(html).not.toContain(copy.booking);
    expect(html).not.toContain('aria-current');
  });

  it('keeps an empty selection a draft and identifies the dates step when setup is ready', () => {
    const html = render({ days: [] });
    expect(html).toContain(copy.selected(0));
    expect(html).toContain(copy.noDates);
    expect(html).toContain(copy.draft);
    expect(html).toContain('<li aria-current="step">Dates</li>');
    expect(html).not.toContain(copy.checked);
  });

  it('identifies setup before its data is ready and review only after checking', () => {
    expect(render({ days: [], setupReady: false })).toContain('<li aria-current="step">Setup</li>');
    const html = render({ checked: true });
    expect(html).toContain('<li aria-current="step">Review</li>');
    expect(html).toContain(copy.checked);
  });
});
